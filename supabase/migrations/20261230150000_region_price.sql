-- Sellers pick what they charge to other regions, inside a range the admin sets.
-- It is still the most anyone pays, so a near town across the border costs no more than a far one.

alter table public.delivery_rate
  add column lowest numeric(7, 2) not null default 60 check (lowest >= 0),
  add column highest numeric(7, 2) not null default 120;
update public.delivery_rate set most = 80;
-- What the owner asked for on 2026-12-30. The test site already has it.
update public.delivery_rate set start = 20, per_km = 1.5 where start = 10 and per_km = 2;
alter table public.delivery_rate add constraint most_in_range check (most between lowest and highest);

-- A seller can pick their price for other regions and leave the nearby prices alone.
alter table public.shops drop constraint whole_rate,
  add constraint nearby_rate check (num_nulls(fee_start, fee_per_km) in (0, 2));

create or replace function private.delivery_fee(shop uuid, to_place text) returns numeric
language sql stable security definer set search_path = '' as $$
  select round(least(
    coalesce(shops.fee_start, rate.start) + coalesce(shops.fee_per_km, rate.per_km) * km,
    -- The range may have changed since the seller picked.
    least(greatest(coalesce(shops.fee_most, rate.most), rate.lowest), rate.highest)
  ))
  from public.shops, public.delivery_rate as rate, private.road_km(shops.place, to_place) as km
  -- least() skips an empty distance, so it is left out here.
  where shops.id = shop and km is not null;
$$;

-- An empty number follows the usual rate.
create or replace function public.save_delivery_rate(new_start numeric, new_per_km numeric, new_most numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare
  shop uuid := private.my_shop();
begin
  if exists (select 1 from public.delivery_rate where new_most not between lowest and highest) then raise exception 'out_of_range'; end if;
  update public.shops set fee_start = new_start, fee_per_km = new_per_km, fee_most = new_most where id = shop;
end;
$$;

drop function public.save_usual_rate;
create function public.save_usual_rate(new_start numeric, new_per_km numeric, new_most numeric, new_lowest numeric, new_highest numeric) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_admin();
  update public.delivery_rate set
    start = new_start, per_km = new_per_km, most = new_most, lowest = new_lowest, highest = new_highest
  where only_row;
end;
$$;
revoke execute on function public.save_usual_rate from public, anon, authenticated;
grant execute on function public.save_usual_rate to authenticated;
