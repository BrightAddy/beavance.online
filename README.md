# Beavance

The shop at [beavance.online](https://beavance.online), a marketplace for vendors in Ghana who sell live on Facebook, Instagram and TikTok.

Built with Next.js, TypeScript and Tailwind CSS, and exported as static files.

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build      # writes the finished site to out/
```

- `src/lib/products.ts` holds the sample products and prices, in Ghana cedi.
- `src/lib/lives.ts` holds the sample lives.
- `public/photos/` holds the photographs, each in three widths plus a JPEG for link previews of products. Sources are in `PHOTO-CREDITS.md`.
- `src/app/globals.css` holds the brand colours.
- `netlify.toml` holds the hosting settings. Netlify reads it automatically.

The products are samples. Vendor sign-up and checkout are not built yet.
