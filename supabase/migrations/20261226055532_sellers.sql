-- Sellers, their shops, items and stock.
--
-- The site talks to this database straight from the browser, so the rules live here:
--   * Reading is limited by row level security.
--   * Nobody can write to a table directly. Every change goes through a function below,
--     and each function checks who is asking.

create extension if not exists pg_net;

-- Holds what the browser must never reach. The API does not expose this schema.
create schema private;

create table private.admins (
  user_id uuid primary key references auth.users on delete cascade
);

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins where user_id = (select auth.uid()));
$$;

create type public.shop_status as enum ('pending', 'approved', 'refused', 'paused');

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null unique references auth.users on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 40),
  name text not null check (length(name) between 2 and 40),
  category text not null check (category in ('Phones & tech', 'Shoes', 'Fashion', 'Bags', 'Beauty', 'Accessories', 'Household')),
  area text check (length(area) between 2 and 40),
  city text not null check (length(city) between 2 and 40),
  platform text not null check (platform in ('Facebook', 'Instagram', 'TikTok')),
  -- Only links to the three apps, because the admin opens this link to check the seller.
  live_url text not null check (
    length(live_url) <= 300
    and live_url ~* '^https://([a-z0-9-]+\.)*(tiktok\.com|instagram\.com|facebook\.com|fb\.com)/\S+$'
  ),
  about text not null default '' check (length(about) <= 160),
  status public.shop_status not null default 'pending',
  -- Why a shop was refused or paused. The seller sees it.
  note text check (length(note) <= 300),
  created_at timestamptz not null default now()
);

-- What only the seller and the admin may see.
create table public.sellers (
  user_id uuid primary key references auth.users on delete cascade,
  name text not null check (length(name) between 2 and 60),
  phone text not null,
  -- The share of each sale Beavance keeps, as shown to the seller when they joined.
  commission_percent numeric(4, 2) not null default 8,
  joined_at timestamptz not null default now()
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  -- The item's own link: beavance.online/product/<slug>.
  slug text not null unique,
  name text not null check (length(name) between 2 and 60),
  category text not null check (category in ('Phones & tech', 'Shoes', 'Fashion', 'Bags', 'Beauty', 'Accessories', 'Household')),
  price numeric(9, 2) not null check (price >= 1),
  description text not null default '' check (length(description) <= 600),
  -- Names in the photos bucket, without the size: <seller>/<photo>.
  photos text[] not null check (cardinality(photos) between 1 and 6),
  -- What the choices are, such as Size. Empty when there is nothing to choose.
  option_label text check (length(option_label) between 2 and 20),
  hidden boolean not null default false,
  -- Taken down by the admin. The seller cannot undo it.
  blocked boolean not null default false,
  created_at timestamptz not null default now()
);

create index on public.items (shop_id);

-- How many are left of each choice. An item without choices has one row, with an empty option.
create table public.item_stock (
  item_id uuid not null references public.items on delete cascade,
  option text not null default '' check (length(option) <= 20),
  position smallint not null,
  quantity integer not null check (quantity between 0 and 9999),
  primary key (item_id, option)
);

-- Reading ----------------------------------------------------------------------------------

alter table private.admins enable row level security;
alter table public.shops enable row level security;
alter table public.sellers enable row level security;
alter table public.items enable row level security;
alter table public.item_stock enable row level security;

revoke all on public.shops, public.sellers, public.items, public.item_stock from anon, authenticated;
grant select on public.shops, public.items, public.item_stock to anon, authenticated;
grant select on public.sellers to authenticated;

grant usage on schema private to anon, authenticated;
revoke all on all functions in schema private from public;
grant execute on function private.is_admin() to anon, authenticated;

create policy "Approved shops are public" on public.shops for select
  using (status = 'approved' or owner = (select auth.uid()) or (select private.is_admin()));

create policy "Sellers see their own details" on public.sellers for select
  using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy "Items of approved shops are public" on public.items for select
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.shops
      where shops.id = shop_id
        and (shops.owner = (select auth.uid()) or (shops.status = 'approved' and not hidden and not blocked))
    )
  );

create policy "Stock follows its item" on public.item_stock for select
  using (exists (select 1 from public.items where items.id = item_id));

-- Changing ---------------------------------------------------------------------------------

-- Finds the caller's own shop, or stops.
create function private.my_shop() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  found_id uuid;
begin
  select id into found_id from public.shops where owner = auth.uid();
  if found_id is null then raise exception 'no_shop'; end if;
  return found_id;
end;
$$;

-- Links the site needs for its own pages, or that could pass for Beavance itself.
create function private.is_reserved(slug text) returns boolean
language sql immutable set search_path = '' as $$
  select slug = any (array[
    'about', 'account', 'admin', 'api', 'app', 'beavance', 'blog', 'cart', 'checkout', 'contact', 'delivery', 'fonts',
    'help', 'home', 'item', 'items', 'live', 'lives', 'login', 'logout', 'order', 'orders', 'pay', 'payment', 'payments',
    'photos', 'privacy', 'product', 'products', 'refund', 'refunds', 'search', 'sell', 'seller', 'sellers', 'shop', 'shops',
    'signin', 'signup', 'store', 'stores', 'support', 'terms', 'vendor', 'vendors'
  ]);
$$;

create function public.is_link_free(wanted text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not private.is_reserved(wanted) and not exists (select 1 from public.shops where slug = wanted);
$$;

create function public.open_shop(
  seller_name text, shop_name text, shop_slug text, shop_category text, shop_area text, shop_city text,
  shop_platform text, shop_live_url text, shop_about text
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  caller_phone text;
begin
  select phone into caller_phone from auth.users where id = auth.uid() and phone_confirmed_at is not null;
  if caller_phone is null then raise exception 'not_signed_in'; end if;
  if not public.is_link_free(shop_slug) then raise exception 'link_taken'; end if;

  insert into public.sellers (user_id, name, phone) values (auth.uid(), trim(seller_name), caller_phone);
  insert into public.shops (owner, slug, name, category, area, city, platform, live_url, about)
  values (
    auth.uid(), shop_slug, trim(shop_name), shop_category, nullif(trim(shop_area), ''), trim(shop_city),
    shop_platform, trim(shop_live_url), trim(shop_about)
  );
end;
$$;

-- The link cannot change, because sellers put it in their bio. A refused shop goes back in the queue.
create function public.update_shop(
  shop_name text, shop_category text, shop_area text, shop_city text, shop_platform text, shop_live_url text, shop_about text
) returns void
language sql security definer set search_path = '' as $$
  update public.shops set
    name = trim(shop_name), category = shop_category, area = nullif(trim(shop_area), ''), city = trim(shop_city),
    platform = shop_platform, live_url = trim(shop_live_url), about = trim(shop_about),
    note = case when status = 'refused' then null else note end,
    status = case when status = 'refused' then 'pending' else status end
  where id = private.my_shop();
$$;

-- Adds an item, or changes one when target is given.
--
-- stock is a list of {"option": "M", "quantity": 3, "was": 4}, in the order to show them. "was" is
-- the number the seller saw when they opened the form. Only the difference is applied, so an item
-- sold while the form was open stays sold.
create function public.save_item(
  target uuid, item_name text, item_category text, item_price numeric, item_description text, item_photos text[],
  item_option_label text, stock jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  shop uuid := private.my_shop();
  saved uuid := target;
begin
  if jsonb_typeof(stock) is distinct from 'array' or jsonb_array_length(stock) not between 1 and 30 then
    raise exception 'bad_stock';
  end if;
  if exists (select 1 from unnest(item_photos) as photo where photo !~ ('^' || auth.uid() || '/[a-z0-9-]+$')) then
    raise exception 'bad_photo';
  end if;

  if target is null then
    if (select count(*) from public.items where shop_id = shop) >= 200 then raise exception 'too_many_items'; end if;
    insert into public.items (shop_id, slug, name, category, price, description, photos, option_label)
    values (
      shop,
      concat_ws(
        '-',
        nullif(trim(both '-' from regexp_replace(lower(trim(item_name)), '[^a-z0-9]+', '-', 'g')), ''),
        substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)
      ),
      trim(item_name), item_category, item_price, trim(item_description), item_photos, nullif(trim(item_option_label), '')
    )
    returning id into saved;
  else
    update public.items set
      name = trim(item_name), category = item_category, price = item_price, description = trim(item_description),
      photos = item_photos, option_label = nullif(trim(item_option_label), '')
    where id = target and shop_id = shop;
    if not found then raise exception 'no_item'; end if;
  end if;

  delete from public.item_stock
  where item_id = saved and option not in (select trim(row ->> 'option') from jsonb_array_elements(stock) as row);

  insert into public.item_stock as current (item_id, option, position, quantity)
  select saved, trim(row ->> 'option'), place, (row ->> 'quantity')::integer
  from jsonb_array_elements(stock) with ordinality as rows (row, place)
  on conflict (item_id, option) do update set
    position = excluded.position,
    quantity = greatest(0, current.quantity + excluded.quantity - coalesce(
      (select (row ->> 'was')::integer from jsonb_array_elements(stock) as row where trim(row ->> 'option') = excluded.option),
      current.quantity
    ));

  return saved;
end;
$$;

create function public.set_item_hidden(target uuid, hide boolean) returns void
language sql security definer set search_path = '' as $$
  update public.items set hidden = hide where id = target and shop_id = private.my_shop();
$$;

create function public.delete_item(target uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.items where id = target and shop_id = private.my_shop();
$$;

-- The seller sold one outside Beavance, or is undoing that. Returns how many are left.
-- One statement does the check and the change, so two taps at once can never sell the same item twice.
create function public.change_stock(target uuid, choice text, change integer) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  remaining integer;
begin
  if change not in (-1, 1) then raise exception 'bad_change'; end if;
  update public.item_stock set quantity = quantity + change
  from public.items
  where items.id = item_stock.item_id and items.shop_id = private.my_shop()
    and item_stock.item_id = target and item_stock.option = choice and item_stock.quantity + change >= 0
  returning quantity into remaining;
  if remaining is null then raise exception 'none_left'; end if;
  return remaining;
end;
$$;

create function public.am_i_admin() returns boolean
language sql stable set search_path = '' as $$
  select private.is_admin();
$$;

create function public.review_shop(target uuid, new_status public.shop_status, new_note text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_admin'; end if;
  update public.shops set status = new_status, note = nullif(trim(new_note), '') where id = target;
end;
$$;

create function public.set_item_blocked(target uuid, block boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_admin'; end if;
  update public.items set blocked = block where id = target;
end;
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_link_free, public.am_i_admin to anon, authenticated;
grant execute on function
  public.open_shop, public.update_shop, public.save_item, public.set_item_hidden, public.delete_item, public.change_stock,
  public.review_shop, public.set_item_blocked
to authenticated;

-- Photos -----------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 1048576, array['image/jpeg']);

-- Stops one account from filling the storage. Each photo is saved in two sizes.
create function private.may_add_photo() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.sellers where user_id = auth.uid())
    and (select count(*) from storage.objects where bucket_id = 'photos' and owner_id = auth.uid()::text) < 1200;
$$;

revoke execute on function private.may_add_photo() from public;
grant execute on function private.may_add_photo() to authenticated;

create policy "Sellers add photos to their own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.may_add_photo()));

create policy "Sellers list their own photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Sellers remove their own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Sign-in codes ----------------------------------------------------------------------------

-- Supabase calls this to text a sign-in code. The Arkesel key and sender name are kept in the Vault.
create function private.send_sms(event jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  phone text := ltrim(event -> 'user' ->> 'phone', '+');
  api_key text;
  sender text;
begin
  -- Ghana numbers only, so nobody can run up the bill with texts abroad.
  if phone !~ '^233[0-9]{9}$' then
    return jsonb_build_object('error', jsonb_build_object('http_code', 400, 'message', 'Only Ghana numbers can sign in'));
  end if;

  select decrypted_secret into api_key from vault.decrypted_secrets where name = 'arkesel_api_key';
  select decrypted_secret into sender from vault.decrypted_secrets where name = 'arkesel_sender';
  if api_key is null or sender is null then
    return jsonb_build_object('error', jsonb_build_object('http_code', 503, 'message', 'Texts are not set up yet'));
  end if;

  perform net.http_post(
    url := 'https://sms.arkesel.com/api/v2/sms/send',
    headers := jsonb_build_object('Content-Type', 'application/json', 'api-key', api_key),
    body := jsonb_build_object(
      'sender', sender,
      'message', 'Your Beavance code is ' || (event -> 'sms' ->> 'otp') || '. Do not share it with anyone.',
      'recipients', jsonb_build_array(phone)
    )
  );
  return '{}'::jsonb;
end;
$$;

revoke execute on function private.send_sms(jsonb) from public;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.send_sms(jsonb) to supabase_auth_admin;
