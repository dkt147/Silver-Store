// Orders, wholesale requests and newsletter sign-ups. Stored as JSON files for now so the site runs
// anywhere; swap for a database (PostgreSQL) before going live with real traffic.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { byId } from './catalog.js';
import { config } from './config.js';

const dataDir = process.env.DATA_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const fileOf = (name) => path.join(dataDir, `${name}.json`);

function readAll(name) {
  try { return JSON.parse(fs.readFileSync(fileOf(name), 'utf8')); } catch { return []; }
}
function append(name, row) {
  fs.mkdirSync(dataDir, { recursive: true });
  const rows = readAll(name);
  rows.push(row);
  const tmp = `${fileOf(name)}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(rows, null, 2));
  fs.renameSync(tmp, fileOf(name)); // atomic replace, so a crash never leaves half a file
  return row;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (v, max = 300) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

/** Cart lines priced from the catalog (the browser only sends ids, sizes and quantities). */
export function priceCart(items = []) {
  const lines = [];
  for (const it of Array.isArray(items) ? items.slice(0, 50) : []) {
    const p = byId(it?.id);
    if (!p) continue;
    const qty = Math.max(1, Math.min(Number.parseInt(it.qty, 10) || 1, 20, p.stock || 20));
    const size = p.sizes ? (p.sizes.includes(String(it.size)) ? String(it.size) : null) : null;
    lines.push({ id: p.id, slug: p.slug, sku: p.sku, name: p.name, art: p.art, finish: p.finish, images: p.images, price: p.price, oldPrice: p.oldPrice, size, needsSize: !!p.sizes && !size, qty, lineTotal: Math.round(p.price * qty * 100) / 100, stock: p.stock });
  }
  const subtotal = Math.round(lines.reduce((s, l) => s + l.lineTotal, 0) * 100) / 100;
  const shipping = !lines.length || subtotal >= config.freeShippingFrom ? 0 : config.shippingFee;
  return { lines, subtotal, shipping, total: Math.round((subtotal + shipping) * 100) / 100, freeShippingFrom: config.freeShippingFrom };
}

export function createOrder(body = {}, { currency = 'USD', lang = 'en' } = {}) {
  const c = body.customer || {};
  const customer = {
    name: clean(c.name, 120), email: clean(c.email, 160).toLowerCase(), phone: clean(c.phone, 40),
    country: clean(c.country, 80), city: clean(c.city, 80), zip: clean(c.zip, 20), address: clean(c.address, 400),
  };
  const missing = ['name', 'email', 'phone', 'country', 'city', 'address'].filter((k) => !customer[k]);
  if (missing.length) return { error: 'required', fields: missing };
  if (!EMAIL_RE.test(customer.email)) return { error: 'invalidEmail', fields: ['email'] };
  const cart = priceCart(body.items);
  if (!cart.lines.length) return { error: 'emptyCart' };
  if (cart.lines.some((l) => l.needsSize)) return { error: 'chooseSize' };
  const payment = body.payment ? String(body.payment) : 'transfer';
  if (!config.livePayments.includes(payment)) return { error: payment === 'card' ? 'cardNotReady' : 'paymentUnavailable', fields: [] };
  const d = new Date();
  const no = `${d.getFullYear() % 100}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${crypto.randomInt(1000, 9999)}`;
  const rate = config.currencies[currency]?.rate || 1;
  return append('orders', {
    no, key: crypto.randomBytes(12).toString('hex'), created_at: d.toISOString(), status: 'awaiting_payment', payment, lang, currency, rate,
    customer, note: clean(body.note, 1000),
    lines: cart.lines.map(({ id, sku, name, size, qty, price, lineTotal }) => ({ id, sku, name: name.en, size, qty, price, lineTotal })),
    subtotal: cart.subtotal, shipping: cart.shipping, total: cart.total,
  });
}

export const findOrder = (no) => readAll('orders').find((o) => o.no === no) || null;

const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
/** An order is shown only with its secret link key, or with its number plus the customer's email. */
export function orderFor(no, { key = '', email = '' } = {}) {
  const o = findOrder(String(no || '').trim());
  if (!o) return null;
  if (key && o.key && same(key, o.key)) return o;
  if (email && same(clean(email, 160).toLowerCase(), o.customer.email)) return o;
  return null;
}

export function createWholesaleRequest(body = {}) {
  const r = {
    company: clean(body.company, 160), name: clean(body.name, 120), email: clean(body.email, 160).toLowerCase(), phone: clean(body.phone, 40),
    country: clean(body.country, 80), website: clean(body.website, 200), interest: clean(body.interest, 300), quantity: clean(body.quantity, 60), message: clean(body.message, 2000),
  };
  const missing = ['company', 'name', 'email', 'country'].filter((k) => !r[k]);
  if (missing.length) return { error: 'required', fields: missing };
  if (!EMAIL_RE.test(r.email)) return { error: 'invalidEmail', fields: ['email'] };
  return append('requests', { id: crypto.randomUUID(), type: 'wholesale', created_at: new Date().toISOString(), ...r });
}

export function subscribe(email) {
  const e = clean(email, 160).toLowerCase();
  if (!EMAIL_RE.test(e)) return { error: 'invalidEmail' };
  if (readAll('requests').some((r) => r.type === 'newsletter' && r.email === e)) return { ok: true };
  append('requests', { id: crypto.randomUUID(), type: 'newsletter', created_at: new Date().toISOString(), email: e });
  return { ok: true };
}

/** Live-support request from the chat widget: who to contact, their message and the chat so far. */
export function createSupportTicket(body = {}, { lang = 'en' } = {}) {
  const r = { name: clean(body.name, 120), contact: clean(body.contact, 160), message: clean(body.message, 2000), page: clean(body.page, 200) };
  const missing = ['name', 'contact'].filter((k) => !r[k]);
  if (missing.length) return { error: 'required', fields: missing };
  const isEmail = r.contact.includes('@');
  if (isEmail ? !EMAIL_RE.test(r.contact) : r.contact.replace(/\D/g, '').length < 7) return { error: isEmail ? 'invalidEmail' : 'invalidContact', fields: ['contact'] };
  const transcript = (Array.isArray(body.transcript) ? body.transcript : []).slice(-20)
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant'))
    .map((m) => ({ role: m.role, content: clean(m.content, 1000) }));
  const no = `S${Date.now().toString(36).toUpperCase().slice(-6)}`;
  return append('support', { id: crypto.randomUUID(), no, created_at: new Date().toISOString(), status: 'open', lang, ...r, transcript });
}
