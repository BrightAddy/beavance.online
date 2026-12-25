# Beavance

The shop at [beavance.online](https://beavance.online), a marketplace for vendors in Ghana who sell live on Facebook, Instagram and TikTok.

Built with Next.js, TypeScript and Tailwind CSS, and exported as static files.

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build      # writes the finished site to out/
```

- `src/lib/catalogue.ts` holds the sample stores, their items and prices, in Ghana cedi.
- `src/views/` holds the pages: home, shop (search and filters), stores, a store and an item. Each store lives at `/<store-name>`.
- `src/components/shop-context.tsx` holds the cart, which is kept in the shopper's browser.
- `src/lib/lives.ts` holds the sample lives.
- `src/lib/picks.ts` holds the six items at the top of the homepage and the "Under GH₵200" row.
- `src/lib/ads.ts` holds the sample ads: the homepage banners and which items are sponsored.
- `public/photos/` holds the photographs, each in three widths plus a JPEG for link previews of products. Sources are in `PHOTO-CREDITS.md`.
- `src/app/globals.css` holds the brand colours.
- `netlify.toml` holds the hosting settings. Netlify reads it automatically.

The stores and products are samples. Vendor sign-up and checkout are not built yet.
