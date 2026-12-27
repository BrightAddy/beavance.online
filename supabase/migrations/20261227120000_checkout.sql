-- Delivery fees, orders, and holding items while a shopper pays.
--
-- Orders are made and marked as paid only by the site's own server, which proves itself with
-- CHECKOUT_KEY. A shopper can read or cancel an order only with its secret token.

create extension if not exists pg_cron;

-- Where a shop delivers, and for how much.
create table public.shop_delivery (
  shop_id uuid not null references public.shops on delete cascade,
  area text not null check (length(area) between 2 and 40),
  fee numeric(7, 2) not null check (fee >= 0),
  position smallint not null,
  primary key (shop_id, area)
);

alter table public.shop_delivery enable row level security;
revoke all on public.shop_delivery from anon, authenticated;
grant select on public.shop_delivery to anon, authenticated;

create policy "Delivery follows its shop" on public.shop_delivery for select
  using (exists (select 1 from public.shops where shops.id = shop_id));

-- areas is a list of {"area": "Osu", "fee": 20}, in the order to show them. It replaces the old list.
create function public.save_delivery(areas jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  shop uuid := private.my_shop();
begin
  if jsonb_typeof(areas) is distinct from 'array' or jsonb_array_length(areas) > 30 then raise exception 'bad_areas'; end if;
  if (select count(*) <> count(distinct lower(trim(row ->> 'area'))) from jsonb_array_elements(areas) as row) then
    raise exception 'same_area';
  end if;
  delete from public.shop_delivery where shop_id = shop;
  insert into public.shop_delivery (shop_id, area, fee, position)
  select shop, trim(row ->> 'area'), (row ->> 'fee')::numeric, place
  from jsonb_array_elements(areas) with ordinality as rows (row, place);
end;
$$;

-- held: items are set aside while the shopper pays.   paid: the money arrived.
-- expired: not paid in time, or cancelled.            refund_due, refunded: paid too late to get the items.
create type public.order_status as enum ('held', 'paid', 'expired', 'refund_due', 'refunded');

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  -- The shopper's private link: beavance.online/order/<token>.
  token uuid not null unique default gen_random_uuid(),
  -- What Paystack knows the payment by.
  reference text not null unique default 'BV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16)),
  status public.order_status not null default 'held',
  -- Paid with Paystack's test money. Not a real sale.
  test boolean not null,
  buyer_name text not null check (length(buyer_name) between 2 and 60),
  buyer_phone text not null check (buyer_phone ~ '^233[235][0-9]{8}$'),
  buyer_email text check (length(buyer_email) <= 120),
  address text not null check (length(address) between 5 and 200),
  items_total numeric(11, 2) not null default 0,
  delivery_total numeric(9, 2) not null default 0,
  total numeric(11, 2) generated always as (items_total + delivery_total) stored,
  held_until timestamptz not null default now() + interval '10 minutes',
  -- The shopper cancelled or started again, so a payment that still arrives is always sent back.
  cancelled boolean not null default false,
  pay_url text,
  -- Scrambled, and only used to limit how many items one visitor can hold.
  visitor text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index on public.orders (held_until) where status = 'held';

-- One shop's part of an order.
create table public.order_shops (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders on delete cascade,
  shop_id uuid references public.shops on delete set null,
  shop_name text not null,
  area text not null,
  delivery_fee numeric(7, 2) not null,
  items_total numeric(11, 2) not null,
  -- Beavance's share, of the items only.
  commission numeric(11, 2) not null,
  unique (order_id, shop_id)
);

create index on public.order_shops (shop_id);

-- Copied from the item, so a later change of price or name does not change the order.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_shop_id uuid not null references public.order_shops on delete cascade,
  item_id uuid references public.items on delete set null,
  name text not null,
  photo text not null,
  option text not null,
  price numeric(9, 2) not null,
  quantity integer not null check (quantity between 1 and 10)
);

create index on public.order_items (order_shop_id);
create index on public.order_items (item_id);

-- No policies: nobody reads these tables directly.
alter table public.orders enable row level security;
alter table public.order_shops enable row level security;
alter table public.order_items enable row level security;
revoke all on public.orders, public.order_shops, public.order_items from anon, authenticated;

-- The fingerprint of CHECKOUT_KEY. The key itself is only on the site's server.
create table private.checkout_key (fingerprint text primary key);
alter table private.checkout_key enable row level security;

create function private.check_server(server_key text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if server_key is null or not exists (
    select 1 from private.checkout_key where fingerprint = encode(sha256(convert_to(server_key, 'UTF8')), 'hex')
  ) then
    raise exception 'not_server';
  end if;
end;
$$;

-- Takes an order's items out of stock, or none of them if any has run out. Always goes in the same
-- order, so two shoppers buying the same things never wait for each other for ever.
create function private.take_stock(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  line record;
begin
  for line in
    select order_items.item_id, order_items.option, order_items.name, sum(order_items.quantity) as wanted
    from public.order_items join public.order_shops on order_shops.id = order_items.order_shop_id
    where order_shops.order_id = target
    group by order_items.item_id, order_items.option, order_items.name
    order by order_items.item_id, order_items.option
  loop
    update public.item_stock set quantity = quantity - line.wanted
    where item_id = line.item_id and option = line.option and quantity >= line.wanted;
    if not found then raise exception 'sold_out: %', line.name; end if;
  end loop;
end;
$$;

-- Ends a hold and puts its items back on sale. Does nothing to an order that is not held.
create function private.release(target uuid, by_shopper boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  line record;
begin
  update public.orders set status = 'expired', cancelled = by_shopper where id = target and status = 'held';
  if not found then
    -- Already timed out: remember that the shopper has given it up.
    if by_shopper then update public.orders set cancelled = true where id = target and status = 'expired'; end if;
    return;
  end if;
  for line in
    select order_items.item_id, order_items.option, order_items.quantity
    from public.order_items join public.order_shops on order_shops.id = order_items.order_shop_id
    where order_shops.order_id = target
    order by order_items.item_id, order_items.option
  loop
    update public.item_stock set quantity = least(9999, quantity + line.quantity)
    where item_id = line.item_id and option = line.option;
  end loop;
end;
$$;

create function private.release_expired() returns void
language plpgsql security definer set search_path = '' as $$
declare
  late record;
begin
  for late in select id from public.orders where status = 'held' and held_until < now() order by id for update skip locked loop
    perform private.release(late.id, false);
  end loop;
end;
$$;

select cron.schedule('release-holds', '* * * * *', 'select private.release_expired()');
select cron.schedule('tidy-cron-log', '0 3 * * *', $$delete from cron.job_run_details where end_time < now() - interval '2 days'$$);

-- Makes an order and sets its items aside for 10 minutes.
--
-- lines is a list of {"item": id, "option": "M", "quantity": 1}. areas is {"<shop link>": "Osu"}.
-- expected is the total the shopper saw, so nobody pays a price that changed while they were typing.
-- replaces is the token of an earlier unpaid order from the same browser, which is cancelled first.
create function public.start_order(
  server_key text, buyer jsonb, lines jsonb, areas jsonb, expected numeric, replaces uuid, visitor_id text, is_test boolean
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  made public.orders;
  shop record;
  part uuid;
  line record;
begin
  perform private.check_server(server_key);
  if jsonb_typeof(lines) is distinct from 'array' or jsonb_array_length(lines) not between 1 and 30 then raise exception 'bad_cart'; end if;

  if replaces is not null then
    perform private.release(id, true) from public.orders where token = replaces;
  end if;
  perform private.release_expired();

  -- Stops one person from keeping everything off sale without paying.
  if (select count(*) from public.orders where status = 'held' and buyer_phone = buyer ->> 'phone') >= 3
    or (select count(*) from public.orders where status = 'held' and visitor = visitor_id) >= 10
  then raise exception 'too_many_holds'; end if;

  insert into public.orders (test, buyer_name, buyer_phone, buyer_email, address, visitor)
  values (is_test, trim(buyer ->> 'name'), buyer ->> 'phone', nullif(trim(buyer ->> 'email'), ''), trim(buyer ->> 'address'), visitor_id)
  returning * into made;

  -- Every line must be an item that is on sale now.
  if exists (
    select 1 from jsonb_array_elements(lines) as row
    where not exists (
      select 1 from public.items join public.shops on shops.id = items.shop_id
      where items.id = (row ->> 'item')::uuid and shops.status = 'approved' and not items.hidden and not items.blocked
    )
  ) then raise exception 'item_gone'; end if;

  for shop in
    select distinct shops.id, shops.slug, shops.name, sellers.commission_percent
    from jsonb_array_elements(lines) as row
    join public.items on items.id = (row ->> 'item')::uuid
    join public.shops on shops.id = items.shop_id
    join public.sellers on sellers.user_id = shops.owner
  loop
    insert into public.order_shops (order_id, shop_id, shop_name, area, delivery_fee, items_total, commission)
    select made.id, shop.id, shop.name, delivery.area, delivery.fee, 0, 0
    from public.shop_delivery as delivery where delivery.shop_id = shop.id and delivery.area = areas ->> shop.slug
    returning id into part;
    if part is null then raise exception 'no_area: %', shop.name; end if;

    insert into public.order_items (order_shop_id, item_id, name, photo, option, price, quantity)
    select part, items.id, items.name, items.photos[1], coalesce(row ->> 'option', ''), items.price, sum((row ->> 'quantity')::integer)
    from jsonb_array_elements(lines) as row join public.items on items.id = (row ->> 'item')::uuid
    where items.shop_id = shop.id
    group by items.id, coalesce(row ->> 'option', '');

    update public.order_shops set items_total = sums.amount, commission = round(sums.amount * shop.commission_percent / 100, 2)
    from (select sum(price * quantity) as amount from public.order_items where order_shop_id = part) as sums
    where id = part;
    part := null;
  end loop;

  update public.orders set items_total = sums.items, delivery_total = sums.delivery
  from (select sum(items_total) as items, sum(delivery_fee) as delivery from public.order_shops where order_id = made.id) as sums
  where id = made.id
  returning * into made;
  if made.total is distinct from expected then raise exception 'price_changed'; end if;

  perform private.take_stock(made.id);
  return jsonb_build_object('token', made.token, 'reference', made.reference, 'total', made.total);
end;
$$;

create function public.set_pay_url(server_key text, order_reference text, url text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_server(server_key);
  update public.orders set pay_url = url where reference = order_reference;
end;
$$;

-- What the server needs to ask Paystack about an order.
create function public.find_order(server_key text, order_token uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.check_server(server_key);
  return (select jsonb_build_object('reference', reference, 'status', status, 'started', pay_url is not null) from public.orders where token = order_token);
end;
$$;

-- Records that Paystack has the money. Safe to call again for the same payment.
-- Answers with the order's status: refund_due means the server must send the money back.
create function public.settle_order(server_key text, order_reference text, amount numeric, is_test boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  found_order public.orders;
begin
  perform private.check_server(server_key);
  select * into found_order from public.orders where reference = order_reference for update;
  if found_order.id is null then return null; end if;
  if found_order.status not in ('held', 'expired') then return found_order.status; end if;
  if found_order.test is distinct from is_test then raise exception 'wrong_mode'; end if;

  if amount is distinct from found_order.total then
    perform private.release(found_order.id, false);
    found_order.status := 'refund_due';
  elsif found_order.status = 'held' then
    found_order.status := 'paid';
  elsif found_order.cancelled then
    found_order.status := 'refund_due';
  else
    -- Paid after the 10 minutes. The shopper still gets the items if nobody else took them.
    begin
      perform private.take_stock(found_order.id);
      found_order.status := 'paid';
    exception when raise_exception then
      found_order.status := 'refund_due';
    end;
  end if;

  update public.orders set status = found_order.status, paid_at = now() where id = found_order.id;
  return found_order.status;
end;
$$;

create function public.mark_refunded(server_key text, order_reference text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_server(server_key);
  update public.orders set status = 'refunded' where reference = order_reference and status = 'refund_due';
end;
$$;

-- What the shopper sees on their order page.
create function public.read_order(order_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'reference', orders.reference, 'status', orders.status, 'cancelled', orders.cancelled, 'test', orders.test,
    'name', orders.buyer_name, 'address', orders.address,
    'items_total', orders.items_total, 'delivery_total', orders.delivery_total, 'total', orders.total,
    'seconds_left', greatest(0, ceil(extract(epoch from orders.held_until - now()))),
    'pay_url', case when orders.status = 'held' then orders.pay_url end,
    'shops', (
      select jsonb_agg(jsonb_build_object(
        'name', part.shop_name, 'area', part.area, 'delivery_fee', part.delivery_fee,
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

create function public.cancel_order(order_token uuid) returns void
language sql security definer set search_path = '' as $$
  select private.release(id, true) from public.orders where token = order_token;
$$;

revoke execute on all functions in schema private from public;
revoke execute on function
  public.save_delivery, public.start_order, public.set_pay_url, public.find_order, public.settle_order, public.mark_refunded,
  public.read_order, public.cancel_order
from public, anon, authenticated;
grant execute on function public.save_delivery to authenticated;
-- The server calls these as a visitor. Without the server's key they refuse.
grant execute on function
  public.start_order, public.set_pay_url, public.find_order, public.settle_order, public.mark_refunded,
  public.read_order, public.cancel_order
to anon;
