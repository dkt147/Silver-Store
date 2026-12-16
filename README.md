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
| Order confirmation (opens only with the secret link key) and order tracking (number + email) | `/order/:no?k=`, `/track` |
| Info and legal pages: shipping & returns, size guide, FAQ, contact, privacy (KVKK), distance sales contract | `/info/:slug` |
| Favorites | `/favorites` |
| Wholesale inquiry form | `/wholesale` |
| Support chat (bottom right on every page): AI assistant first, then live support | `/api/support/*` |
| SEO: sitemap and robots | `/sitemap.xml`, `/robots.txt` |

- **Language:** `?lang=tr` / `?lang=en`. The choice is remembered. On the first visit it follows the browser language.
- **Currency:** the selector in the header, or `?cur=EUR`. Catalog prices are in USD and converted with the rates in `src/config.js`, which can also be set through env vars.
- **Prices:** the server always prices the cart and the order from the catalog. Prices sent by the browser are ignored.
- **Saved data:** orders, wholesale requests, newsletter sign-ups and live-support requests are stored in `data/*.json` (or `DATA_DIR`).
- **Support chat:**
  - With `ANTHROPIC_API_KEY` set, Claude answers. It knows the store rules and the product list, and quotes prices in the visitor's currency. `SUPPORT_MODEL` changes the model; the default is `claude-opus-5-5`.
  - Without a key, built-in answers cover shipping, returns, payment, sizes and orders.
  - When the customer asks for a person, is upset, or the AI can't answer, the chat opens the live-support form. The request and the chat so far go to `data/support.json`. If `SUPPORT_WEBHOOK_URL` is set, they're also posted there (e.g. to Jarvis).
  - `STORE_WHATSAPP` adds a WhatsApp button.
  - Each visitor can send 30 messages per 10 minutes.
- **Payment:**
  - Only bank transfer places orders today (`livePayments` in `src/config.js`).
  - The card option is a design preview: card fields, installment table with example rates (`installmentRates`), 3D Secure note. The card fields have no `name`, so nothing is sent to the server.
  - Cash on delivery is shown as "soon".

## Layout

```
server.js            routes and API
src/config.js        brand, contact, currencies, shipping (env overridable)
src/i18n.js          English / Turkish texts
src/catalog.js       categories, products, search / filter / sort
src/store.js         cart pricing, orders, wholesale requests, newsletter, support requests
src/info.js          info and legal page texts (legal ones are drafts)
src/support.js       support chat: AI answers (Claude) or built-in answers, handoff to live support
src/art.js           drawn placeholder product images (/art/<kind>-<finish>.svg)
views/               EJS templates (partials + pages)
public/              CSS and browser JS (cart and favorites in localStorage)
```

## Deploy (Render)

`render.yaml` is a Render Blueprint: Dashboard → New → Blueprint → pick this repo. It runs on the free plan; set `ANTHROPIC_API_KEY` for the AI chat. The free plan sleeps after 15 minutes without visitors (the first visit then takes ~1 minute) and has no persistent disk, so `data/*.json` resets on each deploy.

## Before going live

1. Brand name, logo, contact and company details: set `BRAND_NAME`, `STORE_EMAIL`, `STORE_PHONE`, `COMPANY_NAME`, `COMPANY_ADDRESS`, `COMPANY_TAX_OFFICE`, `COMPANY_TAX_NO`, `COMPANY_MERSIS`, or edit `src/config.js`. Have the legal texts in `src/info.js` reviewed.
2. Real products and photos: put them in `data/products.json` (same shape as the seed in `src/catalog.js`, with photo URLs in `images`). Remove the demo ratings.
3. Card payments: pick a provider licensed in Türkiye (iyzico, PayTR, Param, Sipay…). Stripe and PayPal don't serve Turkish merchants. Use its hosted / iframe 3D Secure page, put the real installment rates in `installmentRates`, and add `card` to `livePayments`.
4. Support chat: set `ANTHROPIC_API_KEY`. Decide who answers live-support requests (email, WhatsApp, or Jarvis via `SUPPORT_WEBHOOK_URL`).
5. Order emails to the customer and the shop.
6. Move storage from JSON files to PostgreSQL. Add an admin page for orders and products.
7. Legal pages: privacy, distance-sales contract, return policy. Add a cookie notice if analytics is added.
8. Domain + HTTPS. Shop email on the same domain, with SPF/DKIM/DMARC set.
