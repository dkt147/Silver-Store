// Storefront server: server-rendered pages (good for search engines), a small JSON API for the cart,
// checkout, wholesale requests and newsletter.
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './src/config.js';
import { t } from './src/i18n.js';
import { CATEGORIES, STONES, FINISHES, allProducts, bySlug, category, query, similar, discountPct } from './src/catalog.js';
import { artSvg } from './src/art.js';
import { icon } from './src/icons.js';
import { priceCart, createOrder, orderFor, createWholesaleRequest, subscribe, createSupportTicket } from './src/store.js';
import { supportReply, supportMode } from './src/support.js';
import { INFO, infoPage } from './src/info.js';

// Small in-memory limit per visitor so the chat can't be used to run up AI costs.
const hits = new Map();
function limited(ip, max = 30, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return list.length > max;
}

const here = path.dirname(fileURLToPath(import.meta.url));
const LOCALES = { en: 'en-GB', tr: 'tr-TR' };

function cookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function buildApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // real visitor IPs behind the hosting proxy (used by the chat limit)
  app.set('view engine', 'ejs');
  app.set('views', path.join(here, 'views'));
  app.use(express.json({ limit: '100kb' }));
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' });
    next();
  });
  app.use(express.static(path.join(here, 'public'), { maxAge: '1h' }));

  // Language and currency: ?lang= / ?cur= switch and remember them in a cookie.
  app.use((req, res, next) => {
    const c = cookies(req);
    let lang = config.langs.includes(req.query.lang) ? req.query.lang : config.langs.includes(c.lang) ? c.lang : null;
    if (!lang) lang = /^tr\b/i.test(req.headers['accept-language'] || '') ? 'tr' : config.defaultLang;
    let cur = config.currencies[req.query.cur] ? req.query.cur : config.currencies[c.cur] ? c.cur : (lang === 'tr' ? 'TRY' : config.defaultCurrency);
    if (req.query.lang) res.cookie('lang', lang, { maxAge: 31536e6, sameSite: 'lax' });
    if (req.query.cur) res.cookie('cur', cur, { maxAge: 31536e6, sameSite: 'lax' });
    const C = config.currencies[cur];
    const fmt = new Intl.NumberFormat(LOCALES[lang], { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol', maximumFractionDigits: cur === 'TRY' ? 0 : 2 });
    Object.assign(res.locals, {
      lang, cur, rate: C.rate, config, icon, CATEGORIES, STONES, FINISHES, t: t(lang), discountPct,
      money: (usd) => fmt.format(usd * C.rate),
      name: (obj) => obj?.[lang] || obj?.en || '',
      path: req.path, query: req.query,
      // Same page in another language / currency.
      switchUrl: (k, v) => { const u = new URLSearchParams(req.query); u.set(k, v); return `${req.path}?${u}`; },
      img: (p) => p.images?.[0] || `/art/${p.art}-${p.finish}.svg`,
    });
    next();
  });

  const page = (res, view, data = {}) => res.render(`pages/${view}`, data);

  app.get('/', (req, res) => {
    const all = allProducts();
    page(res, 'home', {
      title: `${config.brand} · ${config.tagline[res.locals.lang]}`,
      trending: [...all].sort((a, b) => b.sold - a.sold).slice(0, 10),
      newIn: [...all].sort((a, b) => b.created - a.created || b.id - a.id).slice(0, 10),
      deals: all.filter((p) => p.oldPrice).sort((a, b) => discountPct(b) - discountPct(a)).slice(0, 4),
    });
  });

  function list(req, res, { cat = '', tag = '', heading }) {
    const arr = (v) => (Array.isArray(v) ? v : v ? String(v).split(',') : []).filter(Boolean);
    const num = (v) => (v === undefined || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) / res.locals.rate : null);
    const f = { cat, tag, q: String(req.query.q || '').slice(0, 80), stone: arr(req.query.stone).filter((s) => STONES.includes(s)), finish: arr(req.query.finish).filter((s) => FINISHES.includes(s)), min: num(req.query.min), max: num(req.query.max), sort: String(req.query.sort || 'popular') };
    const r = query(f);
    page(res, 'list', { title: `${heading} · ${config.brand}`, heading, f, ...r });
  }
  app.get('/c/:cat', (req, res, next) => {
    const c = category(req.params.cat);
    if (!c) return next();
    list(req, res, { cat: c.slug, heading: res.locals.name(c) });
  });
  app.get('/new', (req, res) => list(req, res, { tag: 'new', heading: res.locals.t('newArrivals') }));
  app.get('/bestsellers', (req, res) => list(req, res, { tag: 'bestsellers', heading: res.locals.t('bestSellers') }));
  app.get('/deals', (req, res) => list(req, res, { tag: 'deals', heading: res.locals.t('deals') }));
  app.get('/all', (req, res) => list(req, res, { heading: res.locals.t('allCategories') }));
  app.get('/search', (req, res) => list(req, res, { heading: req.query.q ? res.locals.t('searchFor', { q: String(req.query.q).slice(0, 80) }) : res.locals.t('allCategories') }));

  app.get('/p/:slug', (req, res, next) => {
    const p = bySlug(req.params.slug);
    if (!p) return next();
    page(res, 'product', { title: `${res.locals.name(p.name)} · ${config.brand}`, p, cat: category(p.category), similar: similar(p, 5), description: res.locals.name(p.description) });
  });

  app.get('/cart', (req, res) => page(res, 'cart', { title: `${res.locals.t('cartTitle')} · ${config.brand}` }));
  app.get('/checkout', (req, res) => page(res, 'checkout', { title: `${res.locals.t('checkout')} · ${config.brand}` }));
  // Orders open only with the secret key from the confirmation link, or via /track with number + email.
  app.get('/order/:no', (req, res) => {
    const order = orderFor(req.params.no, { key: String(req.query.k || '') });
    if (!order) return res.redirect(`/track?no=${encodeURIComponent(req.params.no)}`);
    page(res, 'order', { title: `${res.locals.t('thanks')} · ${config.brand}`, order });
  });
  app.get('/favorites', (req, res) => page(res, 'favorites', { title: `${res.locals.t('favTitle')} · ${config.brand}` }));
  app.get('/track', (req, res) => {
    const no = String(req.query.no || '').trim().slice(0, 20);
    const email = String(req.query.email || '').trim().slice(0, 160);
    let error = '';
    if (no && email) {
      if (limited(`track:${req.ip}`, 10)) error = res.locals.t('chatTooMany');
      else {
        const o = orderFor(no, { email });
        if (o) return res.redirect(`/order/${encodeURIComponent(o.no)}?k=${o.key}`);
        error = res.locals.t('trackNotFound');
      }
    }
    page(res, 'track', { title: `${res.locals.t('trackTitle')} · ${config.brand}`, no, email, error });
  });
  app.get('/info/:slug', (req, res, next) => {
    const p = infoPage(req.params.slug);
    if (!p) return next();
    page(res, 'info', { title: `${res.locals.t(p.key)} · ${config.brand}`, info: p, body: p[res.locals.lang](), INFO });
  });
  app.get('/wholesale', (req, res) => page(res, 'wholesale', { title: `${res.locals.t('wholesale')} · ${config.brand}` }));

  app.get('/art/:file', (req, res, next) => {
    const m = req.params.file.match(/^([a-z-]+?)-(silver|gold|rose)\.svg$/);
    if (!m) return next();
    res.type('image/svg+xml').set('Cache-Control', 'public, max-age=86400').send(artSvg(m[1], m[2]));
  });

  // ---- API ----
  app.post('/api/cart', (req, res) => res.json(priceCart(req.body?.items)));
  app.get('/api/products', (req, res) => {
    const ids = String(req.query.ids || '').split(',').map(Number).filter(Boolean).slice(0, 100);
    res.json(allProducts().filter((p) => ids.includes(p.id)).map((p) => ({ id: p.id, slug: p.slug, name: res.locals.name(p.name), price: p.price, oldPrice: p.oldPrice, img: res.locals.img(p), rating: p.rating, reviews: p.reviews })));
  });
  app.get('/api/suggest', (req, res) => {
    const q = String(req.query.q || '').slice(0, 60);
    if (q.trim().length < 2) return res.json([]);
    res.json(query({ q }).items.slice(0, 6).map((p) => ({ slug: p.slug, name: res.locals.name(p.name), price: res.locals.money(p.price), img: res.locals.img(p) })));
  });
  app.post('/api/orders', (req, res) => {
    const o = createOrder(req.body || {}, { currency: res.locals.cur, lang: res.locals.lang });
    if (o.error) return res.status(400).json({ ...o, message: res.locals.t(o.error === 'emptyCart' ? 'cartEmpty' : o.error) });
    console.log(`[order] ${o.no} ${o.customer.email} ${o.total} USD`);
    res.json({ no: o.no, key: o.key });
  });
  app.post('/api/wholesale', (req, res) => {
    const r = createWholesaleRequest(req.body || {});
    if (r.error) return res.status(400).json({ ...r, message: res.locals.t(r.error) });
    console.log(`[wholesale] ${r.company} ${r.email}`);
    res.json({ ok: true });
  });
  app.post('/api/newsletter', (req, res) => {
    const r = subscribe(req.body?.email);
    if (r.error) return res.status(400).json({ ...r, message: res.locals.t(r.error) });
    res.json({ ok: true });
  });

  app.get('/api/support/info', (req, res) => res.json({ mode: supportMode(), whatsapp: config.whatsapp ? config.whatsapp.replace(/\D/g, '') : '' }));
  app.post('/api/support/chat', async (req, res) => {
    if (limited(req.ip)) return res.status(429).json({ error: 'tooMany', message: res.locals.t('chatTooMany') });
    const out = await supportReply(req.body?.messages, res.locals.lang, res.locals.cur);
    if (!out.reply) return res.status(400).json({ error: 'empty' });
    res.json({ reply: out.reply, handoff: !!out.handoff });
  });
  app.post('/api/support/ticket', (req, res) => {
    if (limited(`t:${req.ip}`, 5)) return res.status(429).json({ error: 'tooMany', message: res.locals.t('chatTooMany') });
    const r = createSupportTicket(req.body || {}, { lang: res.locals.lang });
    if (r.error) return res.status(400).json({ ...r, message: res.locals.t(r.error) });
    console.log(`[support] ticket ${r.no} ${r.contact}`);
    if (process.env.SUPPORT_WEBHOOK_URL) {
      fetch(process.env.SUPPORT_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'support_ticket', ...r }) })
        .catch((e) => console.error('[support] webhook failed:', e.message));
    }
    res.json({ ok: true, no: r.no });
  });

  app.get('/healthz', (req, res) => res.json({ ok: true }));
  app.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nDisallow: /checkout\nDisallow: /order/\nDisallow: /api/\nSitemap: ${req.protocol}://${req.get('host')}/sitemap.xml\n`));
  app.get('/sitemap.xml', (req, res) => {
    const base = `${req.protocol}://${req.get('host')}`;
    const urls = ['/', '/new', '/bestsellers', '/deals', '/wholesale', '/track', ...INFO.map((p) => `/info/${p.slug}`), ...CATEGORIES.map((c) => `/c/${c.slug}`), ...allProducts().map((p) => `/p/${p.slug}`)];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${base}${u}</loc></url>`).join('')}</urlset>`);
  });

  app.use((req, res) => res.status(404).render('pages/notfound', { title: `${res.locals.t('notFound')} · ${config.brand}` }));
  app.use((err, req, res, _next) => {
    console.error(err);
    if (req.path.startsWith('/api/')) return res.status(400).json({ error: 'bad_request' });
    res.status(500).send('Something went wrong.');
  });
  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildApp().listen(config.port, () => console.log(`[store] http://localhost:${config.port}`));
}
