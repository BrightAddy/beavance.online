-- What sellers are owed, and a record of what they were paid. The admin sends the money by hand.

create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references public.shops on delete set null,
  shop_name text not null,
  amount numeric(11, 2) not null check (amount > 0),
  -- Where it went, as it was then.
  network text not null,
  number text not null,
  holder text not null,
  test boolean not null,
  paid_at timestamptz not null default now()
);
create index on public.payouts (shop_id);
alter table public.payouts enable row level security;
revoke all on public.payouts from anon, authenticated;

alter table public.order_shops add column payout_id uuid references public.payouts on delete set null;
create index on public.order_shops (payout_id);

-- What a seller gets for one order, whether or not it is time yet.
create function private.seller_share(part public.order_shops) returns numeric
language sql immutable set search_path = '' as $$
  select case
    when part.stage = 'cancelled' or part.decision = 'refund_all' then 0
    -- The trip was made, so the delivery fee stays with the seller.
    when part.stage = 'refused' or part.decision = 'refund_items' then part.delivery_fee
    else part.items_total - part.commission + part.delivery_fee
  end;
$$;

-- Ready 24 hours after the delivery ended, unless something is still open.
create function private.ready_to_pay(part public.order_shops) returns boolean
language sql stable set search_path = '' as $$
  select part.payout_id is null and part.finished_at <= now() - interval '24 hours'
    and part.stage <> 'no_code' and (part.problem_at is null or part.decided_at is not null)
    and private.seller_share(part) > 0;
$$;

create function public.payouts_due() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.check_admin();
  return jsonb_build_object(
    'due', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'shop', due.shop_id, 'name', shops.name, 'seller', sellers.name, 'phone', sellers.phone, 'test', due.test, 'amount', due.amount,
        'orders', due.orders,
        'account', (select jsonb_build_object('network', network, 'number', number, 'holder', holder) from private.payout_account(due.shop_id))
      ) order by due.test, due.amount desc), '[]')
      from (
        select part.shop_id, orders.test, sum(private.seller_share(part)) as amount,
          jsonb_agg(jsonb_build_object('id', part.id, 'reference', orders.reference, 'amount', private.seller_share(part)) order by part.finished_at) as orders
        from public.order_shops as part join public.orders on orders.id = part.order_id
        where orders.status = 'paid' and private.ready_to_pay(part)
        group by part.shop_id, orders.test
      ) as due
      join public.shops on shops.id = due.shop_id join public.sellers on sellers.user_id = shops.owner
    ),
    'paid', (
      select coalesce(jsonb_agg(to_jsonb(recent) order by recent.paid_at desc), '[]')
      from (select id, shop_name, amount, network, number, holder, test, paid_at from public.payouts order by paid_at desc limit 50) as recent
    )
  );
end;
$$;

-- Records money the admin has sent. expected and sent_to are what the page showed, so nothing is recorded that differs from it.
create function public.record_payout(parts uuid[], expected numeric, sent_to text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  found record;
  account record;
  made uuid;
begin
  perform private.check_admin();
  perform 1 from public.order_shops where id = any (parts) order by id for update;
  select count(*) as orders, sum(private.seller_share(part)) as amount, min(part.shop_id::text)::uuid as shop, min(part.shop_name) as name,
    count(distinct part.shop_id) as shops, count(distinct orders.test) as kinds, bool_or(orders.test) as test
  into found
  from public.order_shops as part join public.orders on orders.id = part.order_id
  where part.id = any (parts) and orders.status = 'paid' and private.ready_to_pay(part);
  if found.orders is distinct from cardinality(parts) or found.amount is distinct from expected or found.shops <> 1 or found.kinds <> 1 then
    raise exception 'amount_changed';
  end if;
  select * into account from private.payout_account(found.shop);
  if account.number is distinct from sent_to or sent_to is null then raise exception 'account_changed'; end if;

  insert into public.payouts (shop_id, shop_name, amount, network, number, holder, test)
  values (found.shop, found.name, found.amount, account.network, account.number, account.holder, found.test) returning id into made;
  update public.order_shops set payout_id = made where id = any (parts);
end;
$$;

-- What the signed-in seller has coming.
create function public.my_earnings() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  shop uuid := private.my_shop();
begin
  return (
    select jsonb_build_object(
      'ready', coalesce(sum(private.seller_share(part)) filter (where private.ready_to_pay(part)), 0),
      'coming', coalesce(sum(private.seller_share(part)) filter (where part.payout_id is null and not coalesce(private.ready_to_pay(part), false)), 0),
      'paid', (
        select coalesce(jsonb_agg(jsonb_build_object('id', id, 'amount', amount, 'number', number, 'paid_at', paid_at) order by paid_at desc), '[]')
        from public.payouts where shop_id = shop
      )
    )
    from public.order_shops as part join public.orders on orders.id = part.order_id
    where part.shop_id = shop and orders.status = 'paid'
  );
end;
$$;

revoke execute on function private.seller_share, private.ready_to_pay from public;
revoke execute on function public.payouts_due, public.record_payout, public.my_earnings from public, anon, authenticated;
grant execute on function public.payouts_due, public.record_payout, public.my_earnings to authenticated;
