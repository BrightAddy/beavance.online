-- The shopper's list of orders: those this browser kept the private links of, and, once signed in
-- with a code sent to their phone, every order made with that phone number.
create function public.my_orders(tokens uuid[]) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  own_phone text := (select phone from auth.users where id = auth.uid() and phone_confirmed_at is not null);
begin
  if cardinality(tokens) > 50 then raise exception 'too_many_orders'; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'token', orders.token, 'reference', orders.reference, 'status', orders.status, 'cancelled', orders.cancelled,
      'total', orders.total, 'created_at', orders.created_at,
      'shops', (select jsonb_agg(part.shop_name order by part.shop_name) from public.order_shops as part where part.order_id = orders.id),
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

revoke execute on function public.my_orders from public;
grant execute on function public.my_orders to anon, authenticated;

create index on public.orders (buyer_phone);
