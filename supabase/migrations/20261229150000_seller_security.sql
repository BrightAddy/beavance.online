-- Stronger protection for sellers, because money goes to them.
--
--   * A secret PIN as well as the texted code, once on every new sign-in. The admin needs one too.
--   * Changing the payout number takes the PIN and a fresh code, waits 24 hours, and alerts the seller.
--   * Nobody is paid before the admin has checked their Ghana Card, and that the network gives the
--     same name for their mobile money number. A seller could type any name, so a new number is
--     checked too.

create extension if not exists pgcrypto with schema extensions;

-- The PIN ----------------------------------------------------------------------------------

create table private.pins (
  user_id uuid primary key references auth.users on delete cascade,
  -- Scrambled, so nobody can read a PIN back, not even here.
  hash text not null,
  wrong_tries smallint not null default 0,
  locked_until timestamptz
);

-- The sign-ins that have given the PIN.
create table private.unlocked (
  session_id uuid primary key,
  user_id uuid not null references auth.users on delete cascade
);

create index on private.unlocked (user_id);

alter table private.pins enable row level security;
alter table private.unlocked enable row level security;

create function private.this_session() returns uuid
language sql stable set search_path = '' as $$
  select (auth.jwt() ->> 'session_id')::uuid;
$$;

create function private.is_unlocked() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.unlocked where session_id = private.this_session() and user_id = auth.uid());
$$;

create function private.unlock() returns void
language sql security definer set search_path = '' as $$
  insert into private.unlocked values (private.this_session(), auth.uid()) on conflict do nothing;
$$;

create function private.scramble_pin(pin text) returns text
language plpgsql set search_path = '' as $$
begin
  if pin is null or pin !~ '^[0-9]{6}$' then raise exception 'bad_pin'; end if;
  -- 111111, 123456 and the like are the first a thief would try.
  if pin ~ '^(.)\1+$' or strpos('01234567890', pin) > 0 or strpos('09876543210', pin) > 0 then raise exception 'weak_pin'; end if;
  return extensions.crypt(pin, extensions.gen_salt('bf', 10));
end;
$$;

-- Answers ok, wrong, or locked. It must not raise an error, because that would undo the count of
-- wrong tries. The row is locked first, so many guesses at once are still counted one by one.
create function private.try_pin(pin text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  kept private.pins;
begin
  select * into kept from private.pins where user_id = auth.uid() for update;
  if kept.user_id is null then return 'wrong'; end if;
  if kept.locked_until > now() then return 'locked'; end if;
  if kept.hash = extensions.crypt(pin, kept.hash) then
    update private.pins set wrong_tries = 0, locked_until = null where user_id = kept.user_id;
    return 'ok';
  end if;
  if kept.wrong_tries >= 4 then
    update private.pins set wrong_tries = 0, locked_until = now() + interval '1 hour' where user_id = kept.user_id;
    return 'locked';
  end if;
  update private.pins set wrong_tries = wrong_tries + 1 where user_id = kept.user_id;
  return 'wrong';
end;
$$;

-- none: they have yet to make one. needed: this sign-in has yet to give it. ok: it has.
create function public.pin_state() returns text
language sql stable security definer set search_path = '' as $$
  select case
    when not exists (select 1 from private.pins where user_id = auth.uid()) then 'none'
    when private.is_unlocked() then 'ok'
    else 'needed'
  end;
$$;

create function public.set_pin(new_pin text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.pins (user_id, hash) values (auth.uid(), private.scramble_pin(new_pin)) on conflict do nothing;
  if not found then raise exception 'pin_exists'; end if;
  perform private.unlock();
end;
$$;

create function public.enter_pin(pin text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  answer text := private.try_pin(pin);
begin
  if answer = 'ok' then perform private.unlock(); end if;
  return answer;
end;
$$;

-- Every other phone that is signed in has to give the new PIN.
create function public.change_pin(old_pin text, new_pin text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  scrambled text := private.scramble_pin(new_pin);
  answer text := private.try_pin(old_pin);
begin
  if answer = 'ok' then
    update private.pins set hash = scrambled where user_id = auth.uid();
    delete from private.unlocked where user_id = auth.uid();
    perform private.unlock();
  end if;
  return answer;
end;
$$;

-- What the PIN protects --------------------------------------------------------------------

create function private.owned_shop() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  found_id uuid;
begin
  select id into found_id from public.shops where owner = auth.uid();
  if found_id is null then raise exception 'no_shop'; end if;
  return found_id;
end;
$$;

-- Every seller function finds its shop here, so none of them works without the PIN.
create or replace function private.my_shop() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  found_id uuid := private.owned_shop();
begin
  if not private.is_unlocked() then raise exception 'pin_needed'; end if;
  return found_id;
end;
$$;

create function private.on_admin_list() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins where user_id = (select auth.uid()));
$$;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.on_admin_list() and private.is_unlocked();
$$;

-- Asked before the PIN, to know whether to ask for it.
create or replace function public.am_i_admin() returns boolean
language sql stable set search_path = '' as $$
  select private.on_admin_list();
$$;

create or replace function private.may_add_photo() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_unlocked()
    and exists (select 1 from public.sellers where user_id = auth.uid())
    and (select count(*) from storage.objects where bucket_id = 'photos' and owner_id = auth.uid()::text) < 1200;
$$;

drop policy "Sellers remove their own photos" on storage.objects;
create policy "Sellers remove their own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.is_unlocked()));

-- Texts ------------------------------------------------------------------------------------

-- Sends one text. Answers false, and sends nothing, until texts are set up.
create function private.send_text(phone text, message text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  api_key text;
  sender text;
begin
  select decrypted_secret into api_key from vault.decrypted_secrets where name = 'arkesel_api_key';
  select decrypted_secret into sender from vault.decrypted_secrets where name = 'arkesel_sender';
  if api_key is null or sender is null then return false; end if;

  perform net.http_post(
    url := 'https://sms.arkesel.com/api/v2/sms/send',
    headers := jsonb_build_object('Content-Type', 'application/json', 'api-key', api_key),
    body := jsonb_build_object('sender', sender, 'message', message, 'recipients', jsonb_build_array(phone))
  );
  return true;
end;
$$;

create or replace function private.send_sms(event jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  phone text := ltrim(event -> 'user' ->> 'phone', '+');
begin
  -- Ghana numbers only, so nobody can run up the bill with texts abroad.
  if phone !~ '^233[0-9]{9}$' then
    return jsonb_build_object('error', jsonb_build_object('http_code', 400, 'message', 'Only Ghana numbers can sign in'));
  end if;
  if not private.send_text(phone, 'Your Beavance code is ' || (event -> 'sms' ->> 'otp') || '. Do not share it with anyone.') then
    return jsonb_build_object('error', jsonb_build_object('http_code', 503, 'message', 'Texts are not set up yet'));
  end if;
  return '{}'::jsonb;
end;
$$;

-- Where a seller is paid -------------------------------------------------------------------

-- Rows are kept, so there is a record of every number a shop has used.
create table private.payout_accounts (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  network text not null check (network in ('MTN', 'Telecel', 'AT')),
  number text not null check (number ~ '^233[235][0-9]{8}$'),
  -- The name the mobile money account is registered in.
  holder text not null check (length(holder) between 3 and 60),
  created_at timestamptz not null default clock_timestamp(),
  -- A changed number is not used before this.
  active_from timestamptz not null,
  -- When the admin saw that the network gives this name for this number.
  name_checked_at timestamptz,
  cancelled_at timestamptz
);

create index on private.payout_accounts (shop_id);

create table private.id_checks (
  shop_id uuid primary key references public.shops on delete cascade,
  card_name text not null check (length(card_name) between 3 and 60),
  card_number text not null check (card_number ~ '^GHA-[0-9]{9}-[0-9]$'),
  -- The photo in the ids bucket. It is deleted once checked, and this is then empty.
  photo text,
  status text not null default 'waiting' check (status in ('waiting', 'approved', 'refused')),
  -- Why it was refused. The seller sees it.
  note text check (length(note) <= 300),
  sent_at timestamptz not null default now(),
  checked_at timestamptz
);

alter table private.payout_accounts enable row level security;
alter table private.id_checks enable row level security;

-- Mobile money often leaves out a middle name and changes the order, so one name must hold every
-- word of the other, and at least two words.
create function private.names_match(one text, other text) returns boolean
language sql immutable set search_path = '' as $$
  with words as (
    select
      array(select distinct word from regexp_split_to_table(lower(one), '[^[:alpha:]]+') as word where word <> '') as a,
      array(select distinct word from regexp_split_to_table(lower(other), '[^[:alpha:]]+') as word where word <> '') as b
  )
  select least(cardinality(a), cardinality(b)) >= 2 and (a operator(pg_catalog.<@) b or b operator(pg_catalog.<@) a) from words;
$$;

create function private.account_now(shop uuid) returns private.payout_accounts
language sql stable security definer set search_path = '' as $$
  select * from private.payout_accounts
  where shop_id = shop and cancelled_at is null and active_from <= now()
  order by created_at desc limit 1;
$$;

create function private.account_waiting(shop uuid) returns private.payout_accounts
language sql stable security definer set search_path = '' as $$
  select * from private.payout_accounts
  where shop_id = shop and cancelled_at is null and active_from > now()
  order by created_at desc limit 1;
$$;

-- Where to send a shop's money right now. No row means it must not be paid yet.
create function private.payout_account(shop uuid) returns table (network text, number text, holder text)
language sql stable security definer set search_path = '' as $$
  select account.network, account.number, account.holder
  from private.account_now(shop) as account
  join private.id_checks on id_checks.shop_id = account.shop_id
  where id_checks.status = 'approved' and account.name_checked_at is not null and private.names_match(id_checks.card_name, account.holder);
$$;

-- Whether this sign-in began with a code texted in the last 10 minutes.
create function private.has_fresh_code() returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]')) as proof
    where proof ->> 'method' = 'otp' and (proof ->> 'timestamp')::bigint > extract(epoch from now()) - 600
  );
$$;

-- Answers ok, wrong or locked, about the PIN. The first number is used at once. A later one takes a
-- fresh code as well, and waits 24 hours, so a seller has time to stop a thief.
create function public.save_payout_account(pin text, account_network text, account_number text, account_holder text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  shop uuid := private.owned_shop();
  current private.payout_accounts;
  answer text;
  seller_phone text;
begin
  perform 1 from public.shops where id = shop for update;
  current := private.account_now(shop);
  if current.id is not null and not private.has_fresh_code() then raise exception 'code_needed'; end if;

  answer := private.try_pin(pin);
  if answer <> 'ok' then return answer; end if;
  -- A fresh code begins a new sign-in, and it has now given the PIN.
  perform private.unlock();
  if exists (
    select 1 from private.id_checks
    where shop_id = shop and status <> 'refused' and not private.names_match(card_name, account_holder)
  ) then raise exception 'name_differs'; end if;

  update private.payout_accounts set cancelled_at = now() where shop_id = shop and cancelled_at is null and active_from > now();
  if (current.network, current.number, current.holder) is not distinct from (account_network, account_number, trim(account_holder)) then
    return 'ok';
  end if;
  insert into private.payout_accounts (shop_id, network, number, holder, active_from)
  values (
    shop, account_network, account_number, trim(account_holder),
    case when current.id is null then now() else now() + interval '24 hours' end
  );

  if current.id is not null then
    select phone into seller_phone from public.sellers where user_id = auth.uid();
    -- Also to the old number, in case the thief has the seller's own.
    perform private.send_text(
      told, 'Beavance: your payout number will change in 24 hours to one ending ' || right(account_number, 3)
        || '. If this was not you, open beavance.online/sell now and press Stop.'
    ) from (select seller_phone union select current.number) as phones (told);
  end if;
  return 'ok';
end;
$$;

-- Stops a change that is still waiting. Any other phone then has to give the PIN again.
create function public.stop_payout_change() returns void
language plpgsql security definer set search_path = '' as $$
declare
  shop uuid := private.my_shop();
begin
  update private.payout_accounts set cancelled_at = now() where shop_id = shop and cancelled_at is null and active_from > now();
  delete from private.unlocked where user_id = auth.uid() and session_id <> private.this_session();
end;
$$;

create function private.describe_payout(shop uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'account', (
      select jsonb_build_object('id', id, 'network', network, 'number', number, 'holder', holder, 'checked', name_checked_at is not null)
      from private.account_now(shop) where id is not null
    ),
    'waiting', (
      select jsonb_build_object(
        'id', id, 'network', network, 'number', number, 'holder', holder, 'checked', name_checked_at is not null, 'active_from', active_from
      )
      from private.account_waiting(shop) where id is not null
    ),
    'card', (
      select jsonb_build_object('name', card_name, 'number', card_number, 'status', status, 'note', note, 'photo', photo)
      from private.id_checks where shop_id = shop
    )
  );
$$;

create function public.my_payout() returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.describe_payout(private.my_shop());
$$;

-- The Ghana Card ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ids', 'ids', false, 1048576, array['image/jpeg']);

create function private.may_add_id() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_unlocked()
    and exists (select 1 from public.sellers where user_id = auth.uid())
    and (select count(*) from storage.objects where bucket_id = 'ids' and owner_id = auth.uid()::text) < 5;
$$;

-- Sellers cannot open a card again once it is sent. Only the admin can.
create policy "Sellers send their own card" on storage.objects for insert to authenticated
  with check (bucket_id = 'ids' and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.may_add_id()));

create policy "The admin sees cards" on storage.objects for select to authenticated
  using (bucket_id = 'ids' and (select private.is_admin()));

create policy "The admin deletes cards" on storage.objects for delete to authenticated
  using (bucket_id = 'ids' and (select private.is_admin()));

create function public.send_id(card_name text, card_number text, card_photo text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  shop uuid := private.my_shop();
begin
  if not exists (select 1 from private.payout_accounts where shop_id = shop and cancelled_at is null) then raise exception 'account_first'; end if;
  if exists (
    select 1 from (select (private.account_now(shop)).holder union select (private.account_waiting(shop)).holder) as accounts (holder)
    where holder is not null and not private.names_match(send_id.card_name, holder)
  ) then raise exception 'name_differs'; end if;
  if split_part(card_photo, '/', 1) <> auth.uid()::text
    or not exists (select 1 from storage.objects where bucket_id = 'ids' and name = card_photo)
  then raise exception 'bad_photo'; end if;

  insert into private.id_checks as kept (shop_id, card_name, card_number, photo)
  values (shop, trim(send_id.card_name), send_id.card_number, card_photo)
  on conflict (shop_id) do update set
    card_name = excluded.card_name, card_number = excluded.card_number, photo = excluded.photo,
    status = 'waiting', note = null, sent_at = now(), checked_at = null
  where kept.status = 'refused';
  if not found then raise exception 'id_sent'; end if;
end;
$$;

-- For the admin ----------------------------------------------------------------------------

-- One entry for each shop: {"<shop>": {"account": ..., "waiting": ..., "card": ...}}.
create function public.all_payouts() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_admin'; end if;
  return (select coalesce(jsonb_object_agg(id, private.describe_payout(id)), '{}') from public.shops);
end;
$$;

-- Approves or cancels the number the admin was looking at, which the seller may since have changed.
create function public.review_account(target uuid, approve boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_admin'; end if;
  update private.payout_accounts set
    name_checked_at = case when approve then now() end, cancelled_at = case when not approve then now() end
  where id = target and cancelled_at is null;
  if not found then raise exception 'account_changed'; end if;
end;
$$;

-- Approving a card also approves the number, because the admin compares the two names.
create function public.review_id(target uuid, account uuid, approve boolean, new_note text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_admin'; end if;
  update private.id_checks set
    status = case when approve then 'approved' else 'refused' end, note = nullif(trim(new_note), ''), checked_at = now()
  where shop_id = target and status = 'waiting';
  if not found then raise exception 'account_changed'; end if;
  if approve then
    if not exists (select 1 from private.payout_accounts where id = account and shop_id = target) then raise exception 'account_changed'; end if;
    perform public.review_account(account, true);
  end if;
end;
$$;

-- Called once the files are gone, which only the storage service can do.
create function public.forget_id_photo(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_admin'; end if;
  if exists (
    select 1 from storage.objects join public.shops on shops.id = target
    where bucket_id = 'ids' and split_part(objects.name, '/', 1) = shops.owner::text
  ) then raise exception 'photo_left'; end if;
  update private.id_checks set photo = null where shop_id = target and status <> 'waiting';
end;
$$;

-- For a seller who forgot their PIN. Signs every phone out of the store, and they make a new one.
create function public.reset_pin(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  seller uuid := (select owner from public.shops where id = target);
begin
  if not private.is_admin() then raise exception 'not_admin'; end if;
  delete from private.pins where user_id = seller;
  delete from private.unlocked where user_id = seller;
end;
$$;

-- Who may call what ------------------------------------------------------------------------

revoke execute on all functions in schema private from public;
grant execute on function private.this_session, private.is_unlocked, private.on_admin_list to anon, authenticated;
grant execute on function private.may_add_id to authenticated;

revoke execute on function
  public.pin_state, public.set_pin, public.enter_pin, public.change_pin, public.save_payout_account, public.stop_payout_change,
  public.my_payout, public.send_id, public.all_payouts, public.review_id, public.forget_id_photo, public.review_account,
  public.reset_pin
from public, anon;
grant execute on function
  public.pin_state, public.set_pin, public.enter_pin, public.change_pin, public.save_payout_account, public.stop_payout_change,
  public.my_payout, public.send_id, public.all_payouts, public.review_id, public.forget_id_photo, public.review_account,
  public.reset_pin
to authenticated;
