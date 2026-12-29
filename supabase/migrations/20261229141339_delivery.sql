-- Sending and handing over orders: packing photos, private rider links and 4-digit delivery codes.
--
-- Only the shopper sees the code. The rider or seller types it at the door, before letting go of the package.

create or replace function private.is_reserved(slug text) returns boolean
language sql immutable set search_path = '' as $$
  select slug = any (array[
    'about', 'account', 'admin', 'api', 'app', 'beavance', 'blog', 'cart', 'checkout', 'contact', 'delivery', 'fonts',
    'help', 'home', 'item', 'items', 'live', 'lives', 'login', 'logout', 'order', 'orders', 'pay', 'payment', 'payments',
    'photos', 'privacy', 'product', 'products', 'refund', 'refunds', 'rider', 'riders', 'search', 'sell', 'seller', 'sellers',
    'shop', 'shops', 'signin', 'signup', 'store', 'stores', 'support', 'terms', 'vendor', 'vendors'
  ]);
$$;

-- packing: the seller is getting it ready.   sent: packed, photographed and with the rider.
-- delivered: the code was entered.           no_code: the seller says it was handed over without the code.
-- refused: the shopper would not give the code, so the rider took the package back.
create type public.delivery_stage as enum ('packing', 'sent', 'delivered', 'no_code', 'refused');

-- A random UUID is safe to take digits from: nobody can guess the next one.
create function private.random_code() returns text
language sql volatile set search_path = '' as $$
  select lpad(((('x' || substr(md5(gen_random_uuid()::text), 1, 8))::bit(32)::bigint) % 10000)::text, 4, '0');
$$;

-- Nobody reads this table directly, so the code is safe here from the seller.
alter table public.order_shops
  add column stage public.delivery_stage not null default 'packing',
  add column code text not null default private.random_code(),
  add column wrong_codes smallint not null default 0,
  -- The rider's private link: beavance.online/rider/<token>.
  add column rider_token uuid not null unique default gen_random_uuid(),
  add column packing_photo text,
  add column handover_photo text,
  add column rider_name text check (length(rider_name) between 2 and 60),
  add column rider_phone text check (rider_phone ~ '^233[235][0-9]{8}$'),
  add column sent_at timestamptz,
  add column finished_at timestamptz;

-- Photos of packages can show a shopper's address, so unlike item photos they are private.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proof', 'proof', false, 1048576, array['image/jpeg']);

create function private.may_add_proof() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.sellers where user_id = auth.uid())
    and (select count(*) from storage.objects where bucket_id = 'proof' and owner_id = auth.uid()::text) < 5000;
$$;

create policy "Sellers add proof to their own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'proof' and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.may_add_proof()));

create policy "Sellers and the admin see proof" on storage.objects for select to authenticated
  using (bucket_id = 'proof' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin())));

-- One of the signed-in seller's paid orders, locked while it changes.
create function private.my_part(target uuid) returns public.order_shops
language plpgsql security definer set search_path = '' as $$
declare
  part public.order_shops;
begin
  select order_shops.* into part from public.order_shops join public.orders on orders.id = order_shops.order_id
  where order_shops.id = target and order_shops.shop_id = private.my_shop() and orders.status = 'paid'
  for update of order_shops;
  if part.id is null then raise exception 'no_order'; end if;
  return part;
end;
$$;

create function private.check_proof(photo text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from storage.objects where bucket_id = 'proof' and name = photo and (storage.foldername(name))[1] = auth.uid()::text
  ) then raise exception 'no_photo'; end if;
end;
$$;

create function private.part_items(part uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object('name', name, 'photo', photo, 'option', option, 'price', price, 'quantity', quantity) order by name, option)
  from public.order_items where order_shop_id = part;
$$;

-- The signed-in seller's paid orders. Never includes the code or the shopper's private link.
create function public.seller_orders() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', part.id, 'reference', part.reference, 'test', part.test, 'paid_at', part.paid_at, 'stage', part.stage,
    'buyer', part.buyer_name, 'phone', part.buyer_phone, 'address', part.address, 'area', part.area,
    'items_total', part.items_total, 'delivery_fee', part.delivery_fee, 'commission', part.commission,
    'locked', part.wrong_codes >= 5, 'rider_token', case when part.stage = 'sent' then part.rider_token end,
    'finished_at', part.finished_at, 'items', private.part_items(part.id)
  ) order by part.paid_at desc), '[]')
  from (
    select order_shops.*, orders.reference, orders.test, orders.paid_at, orders.buyer_name, orders.buyer_phone, orders.address
    from public.order_shops join public.orders on orders.id = order_shops.order_id
    where order_shops.shop_id = private.my_shop() and orders.status = 'paid'
    -- Work still to do is never cut off by a long history.
    order by order_shops.finished_at is not null, orders.paid_at desc limit 200
  ) as part;
$$;

create function public.send_order(target uuid, photo text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  part public.order_shops := private.my_part(target);
begin
  if part.stage <> 'packing' then raise exception 'already_sent'; end if;
  perform private.check_proof(photo);
  update public.order_shops set stage = 'sent', packing_photo = photo, sent_at = now() where id = part.id;
end;
$$;

-- For a link that went to the wrong person. The old one stops working.
create function public.replace_rider_link(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  part public.order_shops := private.my_part(target);
begin
  if part.stage <> 'sent' then raise exception 'not_on_the_way'; end if;
  update public.order_shops set rider_token = gen_random_uuid() where id = part.id;
end;
$$;

-- Answers instead of failing when the code is wrong, because a failure would undo the count of wrong tries.
create function private.try_code(part public.order_shops, typed text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if part.stage = 'delivered' then return jsonb_build_object('result', 'delivered'); end if;
  if part.stage <> 'sent' then raise exception 'not_on_the_way'; end if;
  if part.wrong_codes >= 5 then return jsonb_build_object('result', 'locked'); end if;
  if typed is distinct from part.code then
    update public.order_shops set wrong_codes = wrong_codes + 1 where id = part.id;
    if part.wrong_codes = 4 then return jsonb_build_object('result', 'locked'); end if;
    return jsonb_build_object('result', 'wrong', 'left', 4 - part.wrong_codes);
  end if;
  update public.order_shops set stage = 'delivered', finished_at = now() where id = part.id;
  return jsonb_build_object('result', 'delivered');
end;
$$;

create function public.seller_deliver(target uuid, typed text) returns jsonb
language sql security definer set search_path = '' as $$
  select private.try_code(private.my_part(target), typed);
$$;

create function public.report_no_code(target uuid, photo text, rider text, phone text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  part public.order_shops := private.my_part(target);
begin
  if part.stage <> 'sent' then raise exception 'not_on_the_way'; end if;
  perform private.check_proof(photo);
  if rider is null or phone is null then raise exception 'no_rider'; end if;
  update public.order_shops
  set stage = 'no_code', handover_photo = photo, rider_name = trim(rider), rider_phone = phone, finished_at = now()
  where id = part.id;
end;
$$;

create function public.report_refused(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  part public.order_shops := private.my_part(target);
begin
  if part.stage <> 'sent' then raise exception 'not_on_the_way'; end if;
  update public.order_shops set stage = 'refused', finished_at = now() where id = part.id;
end;
$$;

-- What the rider sees. Once the package is handed over or back, the shopper's details are gone from it.
create function public.rider_order(link uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when part.stage = 'sent' then jsonb_build_object(
    'stage', part.stage, 'shop', part.shop_name, 'reference', orders.reference, 'test', orders.test, 'buyer', orders.buyer_name,
    'phone', orders.buyer_phone, 'address', orders.address, 'area', part.area, 'locked', part.wrong_codes >= 5,
    'items', (select jsonb_agg(jsonb_build_object('name', name, 'option', option, 'quantity', quantity) order by name, option) from public.order_items where order_shop_id = part.id)
  ) else jsonb_build_object('stage', part.stage) end
  from public.order_shops as part join public.orders on orders.id = part.order_id
  where part.rider_token = link and orders.status = 'paid' and part.stage <> 'packing';
$$;

create function public.rider_deliver(link uuid, typed text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  part public.order_shops;
begin
  select order_shops.* into part from public.order_shops join public.orders on orders.id = order_shops.order_id
  where order_shops.rider_token = link and orders.status = 'paid'
  for update of order_shops;
  if part.id is null then raise exception 'no_order'; end if;
  return private.try_code(part, typed);
end;
$$;

-- After 5 wrong tries only the shopper can start again, with a new code.
create function public.new_delivery_code(order_token uuid, target uuid) returns void
language sql security definer set search_path = '' as $$
  update public.order_shops set code = private.random_code(), wrong_codes = 0
  from public.orders
  where orders.id = order_shops.order_id and orders.token = order_token and orders.status = 'paid'
    and order_shops.id = target and order_shops.stage = 'sent' and order_shops.wrong_codes >= 5;
$$;

-- Adds each store's delivery. The code shows only while the package is on its way, so nobody can be pressed for it early.
create or replace function public.read_order(order_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'reference', orders.reference, 'status', orders.status, 'cancelled', orders.cancelled, 'test', orders.test,
    'name', orders.buyer_name, 'address', orders.address,
    'items_total', orders.items_total, 'delivery_total', orders.delivery_total, 'total', orders.total,
    'seconds_left', greatest(0, ceil(extract(epoch from orders.held_until - now()))),
    'pay_url', case when orders.status = 'held' then orders.pay_url end,
    'shops', (
      select jsonb_agg(jsonb_build_object(
        'id', part.id, 'name', part.shop_name, 'area', part.area, 'delivery_fee', part.delivery_fee,
        'stage', part.stage, 'locked', part.wrong_codes >= 5,
        'code', case when orders.status = 'paid' and part.stage = 'sent' and part.wrong_codes < 5 then part.code end,
        'items', (
          select jsonb_agg(jsonb_build_object(
            'id', line.item_id, 'name', line.name, 'photo', line.photo, 'option', line.option, 'price', line.price, 'quantity', line.quantity
          ) order by line.name, line.option)
          from public.order_items as line where line.order_shop_id = part.id
        )
      ) order by part.shop_name)
      from public.order_shops as part where part.order_id = orders.id
    )
  )
  from public.orders where orders.token = order_token;
$$;

create or replace function public.my_orders(tokens uuid[]) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  own_phone text := (select phone from auth.users where id = auth.uid() and phone_confirmed_at is not null);
begin
  if cardinality(tokens) > 50 then raise exception 'too_many_orders'; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'token', orders.token, 'reference', orders.reference, 'status', orders.status, 'cancelled', orders.cancelled,
      'total', orders.total, 'created_at', orders.created_at,
      'shops', (
        select jsonb_agg(jsonb_build_object('name', part.shop_name, 'stage', part.stage) order by part.shop_name)
        from public.order_shops as part where part.order_id = orders.id
      ),
      'items', (
        select jsonb_agg(jsonb_build_object('name', line.name, 'photo', line.photo, 'quantity', line.quantity) order by part.shop_name, line.name, line.option)
        from public.order_shops as part join public.order_items as line on line.order_shop_id = part.id
        where part.order_id = orders.id
      )
    ) order by orders.created_at desc), '[]')
    from (
      select * from public.orders where token = any (tokens) or buyer_phone = own_phone
      order by created_at desc limit 100
    ) as orders
  );
end;
$$;

revoke execute on all functions in schema private from public;
grant execute on function private.may_add_proof to authenticated;
revoke execute on function
  public.seller_orders, public.send_order, public.replace_rider_link, public.seller_deliver, public.report_no_code, public.report_refused,
  public.rider_order, public.rider_deliver, public.new_delivery_code
from public, anon, authenticated;
grant execute on function
  public.seller_orders, public.send_order, public.replace_rider_link, public.seller_deliver, public.report_no_code, public.report_refused
to authenticated;
-- Riders and shoppers have no account. Their private links are what lets them in.
grant execute on function public.rider_order, public.rider_deliver, public.new_delivery_code to anon, authenticated;
