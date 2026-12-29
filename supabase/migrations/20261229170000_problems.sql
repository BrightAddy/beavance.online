-- Problem reports, the admin's decisions on them, and refunds of part of an order.

-- cancelled: the admin gave the money back before the package was handed over.
alter type public.delivery_stage add value 'cancelled';

create type public.problem_kind as enum ('not_arrived', 'faulty', 'wrong_item');
create type public.problem_decision as enum ('refund_all', 'refund_items', 'no_refund');

alter table public.order_shops
  add column problem public.problem_kind,
  add column problem_details text check (length(problem_details) <= 1000),
  add column problem_at timestamptz,
  add column decision public.problem_decision,
  add column decision_note text check (length(decision_note) <= 300),
  add column decided_at timestamptz;

create index on public.order_shops (problem_at) where problem_at is not null;

-- Shoppers have no account to store files with, so their few photos are kept here.
create table private.problem_photos (
  order_shop_id uuid not null references public.order_shops on delete cascade,
  position smallint not null,
  image bytea not null,
  primary key (order_shop_id, position)
);
alter table private.problem_photos enable row level security;

create table private.blocked_phones (phone text primary key, blocked_at timestamptz not null default now());
alter table private.blocked_phones enable row level security;

-- due: decided, not sent yet.   sending: the server is asking Paystack. If it stays here, nobody knows whether it went.
create type public.refund_status as enum ('due', 'sending', 'sent', 'failed');

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_shop_id uuid not null references public.order_shops on delete cascade,
  amount numeric(11, 2) not null check (amount > 0),
  status public.refund_status not null default 'due',
  problem text,
  created_at timestamptz not null default now()
);
create index on public.refunds (order_shop_id);
create index on public.refunds (status) where status <> 'sent';
alter table public.refunds enable row level security;
revoke all on public.refunds from anon, authenticated;

-- Package photos are behind the PIN too.
create or replace function private.may_add_proof() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_unlocked()
    and exists (select 1 from public.sellers where user_id = auth.uid())
    and (select count(*) from storage.objects where bucket_id = 'proof' and owner_id = auth.uid()::text) < 5000;
$$;

alter policy "Sellers and the admin see proof" on storage.objects using (
  bucket_id = 'proof'
  and (((storage.foldername(name))[1] = (select auth.uid())::text and (select private.is_unlocked())) or (select private.is_admin()))
);

create function private.check_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_admin'; end if;
end;
$$;

-- Brings what a shopper gets back for one store's part up to an amount. Never gives the same money twice.
create function private.refund_up_to(target uuid, wanted numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare
  missing numeric := wanted - (select coalesce(sum(amount), 0) from public.refunds where order_shop_id = target);
begin
  if missing > 0 then insert into public.refunds (order_shop_id, amount) values (target, missing); end if;
end;
$$;

create function private.refuse_blocked() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from private.blocked_phones where phone = new.buyer_phone) then raise exception 'blocked'; end if;
  return new;
end;
$$;
create trigger refuse_blocked before insert on public.orders for each row execute function private.refuse_blocked();

-- The rider took the package back: the shopper gets the items' price, and the seller keeps the delivery fee.
create or replace function public.report_refused(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  part public.order_shops := private.my_part(target);
begin
  if part.stage <> 'sent' then raise exception 'not_on_the_way'; end if;
  update public.order_shops set stage = 'refused', finished_at = now() where id = part.id;
  perform private.refund_up_to(part.id, part.items_total);
end;
$$;

-- 24 hours after the delivery ended, or once a package is 3 days late.
create function private.may_report(part public.order_shops, paid timestamptz) returns boolean
language sql stable set search_path = '' as $$
  select part.problem_at is null and part.decided_at is null and case
    when part.finished_at is null then paid < now() - interval '3 days'
    else part.finished_at > now() - interval '24 hours'
  end;
$$;

-- photos is a list of JPEGs in base64.
create function public.report_problem(order_token uuid, target uuid, what public.problem_kind, details text, photos text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  part public.order_shops;
  paid timestamptz;
begin
  select order_shops.* into part from public.order_shops join public.orders on orders.id = order_shops.order_id
  where order_shops.id = target and orders.token = order_token and orders.status = 'paid'
  for update of order_shops;
  if part.id is null then raise exception 'no_order'; end if;
  select paid_at into paid from public.orders where id = part.order_id;
  if not private.may_report(part, paid) then raise exception 'too_late'; end if;
  if what is null or (what <> 'not_arrived' and part.stage <> 'delivered') then raise exception 'bad_problem'; end if;
  if coalesce(cardinality(photos), 0) > 3 then raise exception 'too_many_photos'; end if;
  if what <> 'not_arrived' and coalesce(cardinality(photos), 0) = 0 then raise exception 'no_photo'; end if;
  if exists (select 1 from unnest(photos) as photo where photo is null or length(photo) > 1000000) then raise exception 'photo_too_big'; end if;

  insert into private.problem_photos (order_shop_id, position, image)
  select part.id, place, decode(photo, 'base64') from unnest(photos) with ordinality as rows (photo, place);
  if exists (select 1 from private.problem_photos where order_shop_id = part.id and substr(image, 1, 2) <> '\xffd8'::bytea) then
    raise exception 'bad_photo';
  end if;
  update public.order_shops set problem = what, problem_details = nullif(trim(details), ''), problem_at = now() where id = part.id;
end;
$$;

-- The shopper says a package handed over without the code did arrive.
create function public.confirm_received(order_token uuid, target uuid) returns void
language sql security definer set search_path = '' as $$
  update public.order_shops set stage = 'delivered'
  from public.orders
  where orders.id = order_shops.order_id and orders.token = order_token and orders.status = 'paid'
    and order_shops.id = target and order_shops.stage = 'no_code' and order_shops.problem_at is null and order_shops.decided_at is null;
$$;

-- Everything the admin has to settle, and what was settled lately.
create function public.problem_list() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.check_admin();
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', part.id, 'reference', part.reference, 'test', part.test, 'paid_at', part.paid_at, 'stage', part.stage,
      'sent_at', part.sent_at, 'finished_at', part.finished_at, 'area', part.area, 'address', part.address,
      'items_total', part.items_total, 'delivery_fee', part.delivery_fee, 'items', private.part_items(part.id),
      'problem', part.problem, 'details', part.problem_details, 'problem_at', part.problem_at,
      'photos', (select count(*) from private.problem_photos where order_shop_id = part.id),
      'packing_photo', part.packing_photo, 'handover_photo', part.handover_photo,
      'rider_name', part.rider_name, 'rider_phone', part.rider_phone,
      'decision', part.decision, 'note', part.decision_note, 'decided_at', part.decided_at, 'open', part.is_open,
      -- The shopper has 24 hours to say whether a package without a code arrived.
      'waiting', part.stage = 'no_code' and part.problem_at is null and part.finished_at > now() - interval '24 hours',
      'shop', part.shop_name, 'seller', sellers.name, 'seller_phone', sellers.phone,
      'buyer', part.buyer_name, 'buyer_phone', part.buyer_phone,
      'reports', (
        select count(*) from public.order_shops as other join public.orders on orders.id = other.order_id
        where orders.buyer_phone = part.buyer_phone and other.problem_at is not null
      ),
      'refusals', (
        select count(*) from public.order_shops as other join public.orders on orders.id = other.order_id
        where orders.buyer_phone = part.buyer_phone and other.stage = 'refused'
      ),
      'blocked', exists (select 1 from private.blocked_phones where phone = part.buyer_phone),
      'refunds', (
        select coalesce(jsonb_agg(jsonb_build_object('id', id, 'amount', amount, 'status', status, 'problem', problem) order by created_at), '[]')
        from public.refunds where order_shop_id = part.id
      )
    ) order by part.is_open desc, coalesce(part.problem_at, part.finished_at) desc), '[]')
    from (
      select order_shops.*, orders.reference, orders.test, orders.paid_at, orders.address, orders.buyer_name, orders.buyer_phone,
        order_shops.decided_at is null and (order_shops.problem_at is not null or order_shops.stage = 'no_code')
          or exists (select 1 from public.refunds where order_shop_id = order_shops.id and refunds.status in ('sending', 'failed')) as is_open
      from public.order_shops join public.orders on orders.id = order_shops.order_id
      where orders.status = 'paid' and (order_shops.problem_at is not null or order_shops.stage in ('no_code', 'refused') or order_shops.decided_at is not null)
      order by is_open desc, coalesce(order_shops.problem_at, order_shops.finished_at) desc limit 200
    ) as part
    left join public.shops on shops.id = part.shop_id
    left join public.sellers on sellers.user_id = shops.owner
  );
end;
$$;

create function public.problem_photos(target uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.check_admin();
  return (select coalesce(jsonb_agg(translate(encode(image, 'base64'), E'\n', '') order by position), '[]') from private.problem_photos where order_shop_id = target);
end;
$$;

create function public.decide_problem(target uuid, new_decision public.problem_decision, note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  part public.order_shops;
begin
  perform private.check_admin();
  select order_shops.* into part from public.order_shops join public.orders on orders.id = order_shops.order_id
  where order_shops.id = target and orders.status = 'paid' for update of order_shops;
  if part.id is null or new_decision is null then raise exception 'no_order'; end if;
  if part.decided_at is not null then raise exception 'already_decided'; end if;
  if part.problem_at is null and part.stage <> 'no_code' then raise exception 'no_problem'; end if;
  -- A package still on its way has only one end the admin can give it. Otherwise the report stays open.
  if part.stage in ('packing', 'sent') and new_decision <> 'refund_all' then raise exception 'not_delivered'; end if;

  update public.order_shops set
    decision = new_decision, decision_note = nullif(trim(note), ''), decided_at = now(),
    -- Nothing more can happen to a package whose money went back, and a handover the admin accepts counts as delivered.
    stage = case
      when stage in ('packing', 'sent') then 'cancelled'
      when stage = 'no_code' then case when new_decision = 'no_refund' then 'delivered'::public.delivery_stage else 'cancelled' end
      else stage
    end,
    finished_at = case when stage in ('packing', 'sent') then now() else finished_at end
  where id = part.id;
  if new_decision = 'refund_all' then
    perform private.refund_up_to(part.id, part.items_total + part.delivery_fee);
  elsif new_decision = 'refund_items' then
    perform private.refund_up_to(part.id, part.items_total);
  end if;
end;
$$;

create function public.block_shopper(shopper text, block boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_admin();
  if block then insert into private.blocked_phones (phone) values (shopper) on conflict do nothing;
  else delete from private.blocked_phones where phone = shopper; end if;
end;
$$;

-- For a refund that failed or got stuck, after looking at it in Paystack.
create function public.fix_refund(target uuid, was_sent boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_admin();
  update public.refunds set status = case when was_sent then 'sent'::public.refund_status else 'due' end, problem = null
  where id = target and status in ('sending', 'failed');
end;
$$;

-- Hands the server the refunds to send. Each is handed out once, however many ask at the same time.
create function public.claim_refunds(server_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  answer jsonb;
begin
  perform private.check_server(server_key);
  with claimed as (
    update public.refunds set status = 'sending'
    where id in (select id from public.refunds where status = 'due' order by created_at limit 10 for update skip locked)
    returning id, order_shop_id, amount
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', claimed.id, 'amount', claimed.amount, 'reference', orders.reference)), '[]') into answer
  from claimed join public.order_shops on order_shops.id = claimed.order_shop_id join public.orders on orders.id = order_shops.order_id;
  return answer;
end;
$$;

create function public.finish_refund(server_key text, target uuid, failure text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_server(server_key);
  update public.refunds set status = case when failure is null then 'sent'::public.refund_status else 'failed' end, problem = left(failure, 300)
  where id = target and status = 'sending';
end;
$$;

-- Adds problems, decisions and refunds.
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
        'can_report', orders.status = 'paid' and private.may_report(part, orders.paid_at),
        'reported', part.problem_at is not null, 'decision', part.decision, 'note', part.decision_note,
        'refunded', (select coalesce(sum(amount), 0) from public.refunds where order_shop_id = part.id),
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

create or replace function public.seller_orders() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', part.id, 'reference', part.reference, 'test', part.test, 'paid_at', part.paid_at, 'stage', part.stage,
    'buyer', part.buyer_name, 'phone', part.buyer_phone, 'address', part.address, 'area', part.area,
    'items_total', part.items_total, 'delivery_fee', part.delivery_fee, 'commission', part.commission,
    'locked', part.wrong_codes >= 5, 'rider_token', case when part.stage = 'sent' then part.rider_token end,
    'finished_at', part.finished_at, 'items', private.part_items(part.id),
    'problem', part.problem, 'details', part.problem_details, 'decision', part.decision, 'note', part.decision_note
  ) order by part.paid_at desc), '[]')
  from (
    select order_shops.*, orders.reference, orders.test, orders.paid_at, orders.buyer_name, orders.buyer_phone, orders.address
    from public.order_shops join public.orders on orders.id = order_shops.order_id
    where order_shops.shop_id = private.my_shop() and orders.status = 'paid'
    -- Work still to do is never cut off by a long history.
    order by order_shops.finished_at is not null, orders.paid_at desc limit 200
  ) as part;
$$;

revoke execute on function
  private.check_admin, private.refund_up_to, private.refuse_blocked, private.may_report
from public;
revoke execute on function
  public.report_problem, public.confirm_received, public.problem_list, public.problem_photos, public.decide_problem, public.block_shopper,
  public.fix_refund, public.claim_refunds, public.finish_refund
from public, anon, authenticated;
grant execute on function
  public.problem_list, public.problem_photos, public.decide_problem, public.block_shopper, public.fix_refund
to authenticated;
-- A shopper's private link, or the server's key, is what lets these in.
grant execute on function public.report_problem, public.confirm_received, public.claim_refunds, public.finish_refund to anon;
