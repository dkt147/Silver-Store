# Silver Store

An online store for 925 sterling silver jewelry. The layout follows big marketplaces: clear categories, filters, fast add-to-cart and a short checkout. It uses light, warm colors.

The store is in English and Turkish, and prices can be shown in USD, EUR, GBP or TRY.

> **Demo catalog.** Products, drawn product images, ratings and prices are placeholders until the real range is decided. Remove or replace the ratings before launch; they are not real reviews.

## Run

```bash
npm install
npm start          # http://localhost:3100
npm run dev        # restarts on file changes
npm test
```

## What is in it

| Page | Path |
|---|---|
| Home: slider, categories, trust strip, trending, deals, new in, wholesale banner | `/` |
| Category / listing with filters (finish, stone, price) and sorting | `/c/:category`, `/new`, `/bestsellers`, `/deals`, `/all` |
| Search with live suggestions | `/search?q=` |
| Product: gallery, ring sizes, quantity, add to cart / buy now, details, similar items | `/p/:slug` |
| Cart (free-shipping progress) and checkout (contact, address, payment) | `/cart`, `/checkout` |
| Order confirmation | `/order/:no` |
| Favorites | `/favorites` |
| Wholesale inquiry form | `/wholesale` |
| SEO: sitemap and robots | `/sitemap.xml`, `/robots.txt` |

- **Language:** `?lang=tr` / `?lang=en`. The choice is remembered. On the first visit it follows the browser language.
- **Currency:** the selector in the header, or `?cur=EUR`. Catalog prices are in USD and converted with the rates in `src/config.js`, which can also be set through env vars.
- **Prices:** the server always prices the cart and the order from the catalog. Prices sent by the browser are ignored.
- **Saved data:** orders, wholesale requests and newsletter sign-ups are stored in `data/*.json` (or `DATA_DIR`).

## Layout

```
server.js            routes and API
src/config.js        brand, contact, currencies, shipping (env overridable)
src/i18n.js          English / Turkish texts
src/catalog.js       categories, products, search / filter / sort
src/store.js         cart pricing, orders, wholesale requests, newsletter
src/art.js           drawn placeholder product images (/art/<kind>-<finish>.svg)
views/               EJS templates (partials + pages)
public/              CSS and browser JS (cart and favorites in localStorage)
```

## Before going live

1. Brand name, logo, contact details: set `BRAND_NAME`, `STORE_EMAIL` and `STORE_PHONE`, or edit `src/config.js`.
2. Real products and photos: put them in `data/products.json` (same shape as the seed in `src/catalog.js`, with photo URLs in `images`). Remove the demo ratings.
3. Card payments: add a payment provider (e.g. iyzico or PayTR for Türkiye, Stripe abroad). Until then, checkout takes bank-transfer orders.
4. Order emails to the customer and the shop.
5. Move storage from JSON files to PostgreSQL. Add an admin page for orders and products.
6. Legal pages: privacy, distance-sales contract, return policy. Add a cookie notice if analytics is added.
7. Domain + HTTPS. Shop email on the same domain, with SPF/DKIM/DMARC set.
