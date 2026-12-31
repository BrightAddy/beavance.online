-- Shoppers choose a password when they sign up. A new phone asks for a texted code and the password.
-- A phone that had a code in the last 12 hours asks for the password alone. Someone who stays logged
-- in is not asked again.
--
-- A session that began with a texted code stays on the phone after logging out, but locked. So
-- having the phone number is never enough to see an account, and neither is having the phone.

create table private.passwords (
  user_id uuid primary key references auth.users on delete cascade,
  hash text not null,
  wrong_tries smallint not null default 0,
  locked_until timestamptz
);

-- The sessions that have given the password and not logged out since.
create table private.logged_in (
  session_id uuid primary key,
  user_id uuid not null references auth.users on delete cascade
);

create index on private.logged_in (user_id);

alter table private.passwords enable row level security;
alter table private.logged_in enable row level security;

-- A seller who has given their PIN has already proved more than a password does.
create function private.is_logged_in() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_unlocked()
    or exists (select 1 from private.logged_in where session_id = private.this_session() and user_id = auth.uid());
$$;

create function private.log_in() returns void
language sql security definer set search_path = '' as $$
  insert into private.logged_in values (private.this_session(), auth.uid()) on conflict do nothing;
$$;

-- How long a texted code counts on the phone that got it. Change it here.
create function private.code_lasts() returns interval
language sql immutable set search_path = '' as $$
  select interval '12 hours';
$$;

create function private.code_still_counts() returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]')) as proof
    where proof ->> 'method' = 'otp' and to_timestamp((proof ->> 'timestamp')::bigint) > now() - private.code_lasts()
  );
$$;

-- state is none when they have yet to choose a password, needed when this phone has to give it, and
-- ok otherwise. fresh_code says whether a forgotten one can be replaced without another text.
create function public.password_state() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'state', case
      when private.is_logged_in() then 'ok'
      when exists (select 1 from private.passwords where user_id = auth.uid()) then 'needed'
      else 'none'
    end,
    'fresh_code', private.has_fresh_code()
  );
$$;

-- Chooses the first password, or replaces a forgotten one after a fresh code. Every other phone then
-- has to give the new one.
create function public.set_password(new_password text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  own_phone text := (select phone from auth.users where id = auth.uid());
begin
  if exists (select 1 from private.passwords where user_id = auth.uid()) and not private.has_fresh_code() then
    raise exception 'code_needed';
  end if;
  -- The scrambling reads no more than 72 bytes.
  if new_password is null or length(new_password) < 8 or octet_length(new_password) > 72 then raise exception 'bad_password'; end if;
  if new_password ~ '^(.)\1+$'
    or strpos(new_password, right(own_phone, 9)) > 0
    or lower(new_password) ~ '^(password|passw0rd|qwerty|iloveyou|beavance|welcome|abc123|admin)[0-9!@#.]*$'
    or strpos('01234567890123456789', new_password) > 0
    or strpos('98765432109876543210', new_password) > 0
  then raise exception 'weak_password'; end if;

  insert into private.passwords (user_id, hash) values (auth.uid(), extensions.crypt(new_password, extensions.gen_salt('bf', 10)))
  on conflict (user_id) do update set hash = excluded.hash, wrong_tries = 0, locked_until = null;
  delete from private.logged_in where user_id = auth.uid();
  perform private.log_in();
end;
$$;

-- Answers ok, wrong, locked, or code_needed when the password is right but the last code is too old.
-- The shopper then types a new code, which begins a new session, and gives the password there. Like private.try_pin, it must not raise an error, because that would
-- undo the count of wrong tries, and it locks the row so many guesses at once are counted one by one.
create function public.enter_password(password text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  kept private.passwords;
begin
  select * into kept from private.passwords where user_id = auth.uid() for update;
  if kept.user_id is null then return 'wrong'; end if;
  if kept.locked_until > now() then return 'locked'; end if;
  if kept.hash = extensions.crypt(password, kept.hash) then
    update private.passwords set wrong_tries = 0, locked_until = null where user_id = kept.user_id;
    if not private.code_still_counts() then return 'code_needed'; end if;
    perform private.log_in();
    return 'ok';
  end if;
  if kept.wrong_tries >= 4 then
    update private.passwords set wrong_tries = 0, locked_until = now() + interval '1 hour' where user_id = kept.user_id;
    return 'locked';
  end if;
  update private.passwords set wrong_tries = wrong_tries + 1 where user_id = kept.user_id;
  return 'wrong';
end;
$$;

-- Logs this phone out, of the seller's side too. The next log-in needs no text while the last code still counts.
create function public.log_out() returns void
language sql security definer set search_path = '' as $$
  delete from private.logged_in where session_id = private.this_session();
  delete from private.unlocked where session_id = private.this_session();
$$;

-- Same as before, except that orders found by phone number now need the password.
create or replace function public.my_orders(tokens uuid[]) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  own_phone text := (select phone from auth.users where id = auth.uid() and phone_confirmed_at is not null and private.is_logged_in());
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

revoke execute on function private.is_logged_in, private.log_in, private.code_lasts, private.code_still_counts from public;
revoke execute on function public.password_state, public.set_password, public.enter_password, public.log_out from public, anon;
grant execute on function public.password_state, public.set_password, public.enter_password, public.log_out to authenticated;
