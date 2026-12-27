-- A shop can have a page on each of the three apps, where before it had one at most.
-- Only links to the app itself, because the admin opens them to check the seller.
alter table public.shops
  add column tiktok_url text check (length(tiktok_url) <= 300 and tiktok_url ~* '^https://([a-z0-9-]+\.)*tiktok\.com/\S+$'),
  add column instagram_url text check (length(instagram_url) <= 300 and instagram_url ~* '^https://([a-z0-9-]+\.)*instagram\.com/\S+$'),
  add column facebook_url text check (length(facebook_url) <= 300 and facebook_url ~* '^https://([a-z0-9-]+\.)*(facebook|fb)\.com/\S+$');

update public.shops set
  tiktok_url = case when platform = 'TikTok' then live_url end,
  instagram_url = case when platform = 'Instagram' then live_url end,
  facebook_url = case when platform = 'Facebook' then live_url end;

drop function public.open_shop;
drop function public.update_shop;
alter table public.shops drop column platform, drop column live_url;

create function public.open_shop(
  seller_name text, shop_name text, shop_slug text, shop_category text, shop_area text, shop_city text,
  shop_tiktok text, shop_instagram text, shop_facebook text, shop_about text
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  caller_phone text;
begin
  select phone into caller_phone from auth.users where id = auth.uid() and phone_confirmed_at is not null;
  if caller_phone is null then raise exception 'not_signed_in'; end if;
  if not public.is_link_free(shop_slug) then raise exception 'link_taken'; end if;

  insert into public.sellers (user_id, name, phone) values (auth.uid(), trim(seller_name), caller_phone);
  insert into public.shops (owner, slug, name, category, area, city, tiktok_url, instagram_url, facebook_url, about)
  values (
    auth.uid(), shop_slug, trim(shop_name), shop_category, nullif(trim(shop_area), ''), trim(shop_city),
    shop_tiktok, shop_instagram, shop_facebook, trim(shop_about)
  );
end;
$$;

-- The link cannot change, because sellers put it in their bio. A refused shop goes back in the queue.
create function public.update_shop(
  shop_name text, shop_category text, shop_area text, shop_city text,
  shop_tiktok text, shop_instagram text, shop_facebook text, shop_about text
) returns void
language sql security definer set search_path = '' as $$
  update public.shops set
    name = trim(shop_name), category = shop_category, area = nullif(trim(shop_area), ''), city = trim(shop_city),
    tiktok_url = shop_tiktok, instagram_url = shop_instagram, facebook_url = shop_facebook, about = trim(shop_about),
    note = case when status = 'refused' then null else note end,
    status = case when status = 'refused' then 'pending' else status end
  where id = private.my_shop();
$$;

revoke execute on function public.open_shop, public.update_shop from public, anon;
grant execute on function public.open_shop, public.update_shop to authenticated;
