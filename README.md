# Beavance

The shop at [beavance.online](https://beavance.online), a marketplace for vendors in Ghana who sell live on Facebook, Instagram and TikTok.

Built with Next.js, TypeScript and Tailwind CSS. Sellers, items and stock are kept in Supabase.

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
```

- `src/lib/samples.ts` holds the sample stores, their items and prices, in Ghana cedi.
- `src/lib/load-catalogue.ts` picks between real stores and the samples, and `src/lib/catalogue.ts` holds what they share.
- `src/app/(shop)/` holds the shopping pages. `src/app/(desk)/` and `src/components/desk/` hold the seller pages at `/sell` and the control page at `/admin`.
- `src/views/` holds the pages: home, shop (search and filters), stores, a store and an item. Each store lives at `/<store-name>`.
- `src/components/shop-context.tsx` holds the cart, which is kept in the shopper's browser.
- `src/lib/lives.ts` holds the sample lives.
- `src/lib/picks.ts` holds the items at the top of the homepage and the "Under GH₵200" row.
- `src/lib/ads.ts` holds the sample ads: the homepage banners and which items are sponsored.
- `public/photos/` holds the photographs, each in three widths plus a JPEG for link previews of products. Sources are in `PHOTO-CREDITS.md`.
- `src/app/globals.css` holds the brand colours.
- `netlify.toml` holds the hosting settings. Netlify reads it automatically.

## The database

Without a database the site shows sample stores, and `/sell` and `/admin` do not exist. With one, only real, approved stores show, and pages pick up changes about every 30 seconds. An open item checks its stock every 10 seconds.

The rules are in `supabase/migrations/`. Nobody can write to a table directly: every change goes through a function that checks who is asking.

To run it on your own computer, with Docker running:

```bash
npm run db:start
npm run db:reset   # empties it and sets it up again
npm run test:db    # checks who can see and change what
```

Then put `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321` and `NEXT_PUBLIC_SUPABASE_KEY=` with the publishable key it prints in `.env.local`, and run `npm run dev`. Sign in with 020 000 0001 and the code 123456. The other test numbers are in `supabase/config.jsonc`.

The live project is `beavance` in Supabase (`bseoxioawtnqxaprzmmd`, Ireland), and the migrations are already applied there. To set up another one, or finish that one from step 2:

1. Create a Supabase project, then run `npx supabase link` and `npx supabase db push`.
2. Under Authentication, turn on phone sign-in with phone confirmations, turn off email sign-in, and set the "Send SMS" hook to the Postgres function `private.send_sms`.
3. In the Vault, add `arkesel_api_key` and `arkesel_sender`. Until then, only test numbers listed under phone sign-in can get in.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_KEY` (the publishable key) in Netlify.
5. Sign in once at `/admin`, then make yourself the admin in the SQL editor: `insert into private.admins select id from auth.users where phone = '233...';`

The Netlify project `beavance-test` (https://beavance-test.netlify.app) is a copy for trying this out. It uses the live project's database.

## Checkout

Shoppers pay on Paystack's own page. Only test keys work for now: a live key does not open checkout (`src/lib/server/paystack.ts`). That file is the only one that talks to Paystack, so another payment company can take its place.

1. `/api/checkout` makes the order and sets its items aside for 10 minutes. A job in the database puts them back on sale if nobody pays.
2. The shopper pays and comes back to `/order/<token>`. Paystack also calls `/api/paystack`, in case they close the page.
3. Both ask Paystack itself whether the money arrived before the order counts as paid. Money that arrives after the items are gone is sent back.

Shoppers find their orders again at `/orders`. It lists the orders made in that browser, and after logging in, every order made with their phone number.

Logging in takes a texted code and a password, chosen the first time. For 12 hours after a code (`private.code_lasts()`), the same phone needs only the password. Five wrong passwords lock it for an hour, and a forgotten one is replaced with a new code. Any new function that shows a shopper's own things must check `private.is_logged_in()`: a session alone only means that they had a code. A seller who has given their PIN needs no password.

To turn it on, set these in Netlify as secrets, then deploy again:

- `CHECKOUT_KEY`: a long random text. Put its fingerprint in the database: `insert into private.checkout_key values (encode(sha256('the text'), 'hex'));`
- `PAYSTACK_SECRET_KEY`: from Paystack, under Settings, API Keys & Webhooks. It starts with `sk_test_`. On the same page, set the webhook URL to `https://<the site>/api/paystack`.

Orders paid with test money are marked `test` in the `orders` table. Delete them before launch.

## Delivery fees

Nobody types in fees for places. A seller picks the area they send from once, the shopper picks theirs at checkout, and the database works out the fee: a starting price, plus an amount per km, up to the seller's price for other regions (`private.delivery_fee`). The seller picks that price from a range. The distance is the straight line plus 30% for the road. One order has one fee per store, however many items.

- The usual rate and the range are in `delivery_rate`. The admin changes them at `/admin/delivery`. A seller picks their own prices at `/sell/delivery`.
- The list of places (`places`) comes from [Overture Maps](https://overturemaps.org), which uses OpenStreetMap. Its licence (ODbL) is why the footer names OpenStreetMap.

## Delivery

Each store's part of an order has its own 4-digit code and its own rider link.

1. The seller packs at `/sell/orders` and takes a photo. The order is then on its way, the shopper sees the code, and the seller gets a private link (`/rider/<token>`) to send to the rider.
2. At the door the shopper checks the package and gives the code. The rider or seller types it, which ends the delivery and the link. Five wrong codes lock it until the shopper makes a new one.
3. Without a code, the seller either reports that the shopper refused, or that it was handed over anyway, with a photo and the rider's name and number.

The seller never sees the code. Package photos are in the private `proof` store, open only to the seller and the admin.

## Problems and refunds

A shopper can report a problem on their order page for 24 hours after delivery, or once a package is 3 days late. The admin settles it at `/admin/problems`: refund everything, refund the items only, or no refund. A refused code refunds the items by itself.

The database decides what to refund and `/api/refunds` sends it through Paystack. A refund that fails, or that Paystack never answered about, waits on the admin's page. Shoppers' photos are in the database, in `private.problem_photos`.

## Keeping sellers' money safe

- Sellers and the admin give a 6-number PIN once on every new sign-in. `private.my_shop()` and `private.is_admin()` refuse without it, so any new seller or admin function must use them.
- Pay sellers only through `private.payout_account(shop)`, read at the moment of paying. It gives no row until the admin has approved both the Ghana Card and the name on the number. A changed number starts after 24 hours.
- The alert about a changed number shows in the seller's store at once. It is also texted once texts are set up.
- Card photos are in the private `ids` bucket. Only the admin can open them, and they are deleted when the admin answers.
- Before real sellers send cards: register with the Data Protection Commission, then remove the "Testing only" notice in `src/components/desk/payout.tsx`.

## Paying sellers

`/admin/payouts` lists what each seller is owed once 24 hours have passed since delivery and no problem is open: the items less commission, plus the delivery fee. After a refused code or an items-only refund they get the delivery fee alone. The admin sends the money by hand and records it, and `record_payout` refuses if the amount or the seller's number has changed since. Nothing is sent automatically.

## Not built yet

Automatic payouts, which wait for Paystack to confirm its rules. Beavance keeps 8% of the items in each sale, not of the delivery fee (`src/lib/seller/commission.ts`).
