-- Sellers without a TikTok, Instagram or Facebook page can open a shop too.
alter table public.shops
  alter column platform drop not null,
  alter column live_url drop not null,
  add constraint shops_page_check check ((platform is null) = (live_url is null));
