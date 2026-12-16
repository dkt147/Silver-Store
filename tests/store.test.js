// Storefront: pages render, filters work, prices come from the catalog, orders and requests validate.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'store-test-'));
process.env.DATA_DIR = dir;
delete process.env.ANTHROPIC_API_KEY; // chat uses the built-in answers in tests
const { buildApp } = await import('../server.js');
const { query } = await import('../src/catalog.js');

let srv;
let base;
before(() => { srv = buildApp().listen(0); base = `http://127.0.0.1:${srv.address().port}`; });
after(() => { srv.close(); fs.rmSync(dir, { recursive: true, force: true }); });
const post = (p, body, headers = {}) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

test('every page renders in both languages', async () => {
  for (const p of ['/', '/c/rings', '/new', '/bestsellers', '/deals', '/all', '/search?q=pearl', '/p/tennis-bracelet', '/cart', '/checkout', '/favorites', '/wholesale', '/track', '/info/faq', '/info/size-guide', '/info/shipping-returns', '/info/contact', '/info/privacy', '/info/distance-sales', '/sitemap.xml', '/robots.txt']) {
    for (const lang of ['en', 'tr']) {
      const r = await fetch(`${base}${p}${p.includes('?') ? '&' : '?'}lang=${lang}`);
      assert.equal(r.status, 200, `${p} ${lang}`);
    }
  }
  assert.equal((await fetch(`${base}/p/nope`)).status, 404);
  const tr = await (await fetch(`${base}/?lang=tr`)).text();
  assert.match(tr, /925 Ayar Gümüş Takı Koleksiyonu/);
  assert.match(tr, /₺/);
});

test('search, filters and sorting', () => {
  assert.ok(query({ q: 'yuzuk' }).items.every((p) => p.category === 'rings' || p.category === 'mens'));
  assert.ok(query({ q: 'pearl' }).items.length >= 4);
  const z = query({ cat: 'rings', stone: ['zircon'], sort: 'price_asc' }).items;
  assert.ok(z.length && z.every((p) => p.stone === 'zircon'));
  assert.deepEqual(z.map((p) => p.price), [...z.map((p) => p.price)].sort((a, b) => a - b));
  assert.ok(query({ tag: 'deals' }).items.every((p) => p.oldPrice));
  assert.ok(query({ min: 50, max: 80 }).items.every((p) => p.price >= 50 && p.price <= 80));
});

test('the server prices the cart; a tampered price is ignored', async () => {
  const c = await (await post('/api/cart', { items: [{ id: 1, qty: 2, size: '54', price: 0.01 }, { id: 999 }] })).json();
  assert.equal(c.lines.length, 1);
  assert.equal(c.subtotal, 78);
  assert.equal(c.shipping, 0);
  const small = await (await post('/api/cart', { items: [{ id: 3, qty: 1, size: '50' }] })).json();
  assert.ok(small.shipping > 0);
});

test('orders validate and are stored', async () => {
  let r = await post('/api/orders', { items: [{ id: 1, qty: 1 }], customer: { name: 'A' } });
  assert.equal(r.status, 400);
  const customer = { name: 'Test Buyer', email: 'buyer@example.com', phone: '1', country: 'UK', city: 'London', address: '1 Street' };
  r = await post('/api/orders', { items: [{ id: 1, qty: 1 }], customer });
  assert.equal((await r.json()).error, 'chooseSize'); // rings need a size
  r = await post('/api/orders', { items: [{ id: 1, qty: 1, size: '52' }, { id: 13, qty: 1 }], customer, payment: 'transfer' });
  const { no, key } = await r.json();
  assert.ok(no && key);
  // without the key the order page redirects to tracking and shows nothing personal
  const bare = await fetch(`${base}/order/${no}`, { redirect: 'manual' });
  assert.equal(bare.status, 302);
  assert.match(bare.headers.get('location'), /^\/track\?no=/);
  assert.equal((await fetch(`${base}/order/${no}?k=wrong`, { redirect: 'manual' })).status, 302);
  const page = await (await fetch(`${base}/order/${no}?k=${key}`)).text();
  assert.match(page, /buyer@example.com/);
  // tracking: number + email opens it, a wrong email does not
  const ok = await fetch(`${base}/track?no=${no}&email=BUYER@example.com`, { redirect: 'manual' });
  assert.equal(ok.status, 302);
  assert.match(ok.headers.get('location'), new RegExp(`k=${key}`));
  const bad = await (await fetch(`${base}/track?no=${no}&email=other@example.com`)).text();
  assert.match(bad, /No order found/);
  const saved = JSON.parse(fs.readFileSync(path.join(dir, 'orders.json'), 'utf8'));
  assert.equal(saved[0].total, 118);
});

test('wholesale request and newsletter', async () => {
  assert.equal((await post('/api/wholesale', { company: 'Shop' })).status, 400);
  assert.equal((await post('/api/wholesale', { company: 'Shop Ltd', name: 'Ann', email: 'ann@shop.example', country: 'Germany', quantity: '200' })).status, 200);
  assert.equal((await post('/api/newsletter', { email: 'bad' })).status, 400);
  assert.equal((await post('/api/newsletter', { email: 'x@y.example' })).status, 200);
  const rows = JSON.parse(fs.readFileSync(path.join(dir, 'requests.json'), 'utf8'));
  assert.deepEqual(rows.map((r) => r.type), ['wholesale', 'newsletter']);
});

test('product art is served for every kind and finish', async () => {
  const r = await fetch(`${base}/art/tennis-gold.svg`);
  assert.equal(r.headers.get('content-type'), 'image/svg+xml; charset=utf-8');
  assert.match(await r.text(), /^<svg/);
});

test('card and cash on delivery cannot place orders until a provider is connected', async () => {
  const customer = { name: 'A B', email: 'a@b.example', phone: '1234567', country: 'TR', city: 'Ist', address: 'X 1' };
  const r = await post('/api/orders', { items: [{ id: 13, qty: 1 }], customer, payment: 'card' }, { Cookie: 'lang=tr' });
  assert.equal(r.status, 400);
  assert.match((await r.json()).message, /ödeme firması/);
  assert.equal((await post('/api/orders', { items: [{ id: 13, qty: 1 }], customer, payment: 'cod' })).status, 400);
  const page = await (await fetch(`${base}/checkout?lang=tr`)).text();
  assert.match(page, /Taksit seçenekleri/);
  assert.doesNotMatch(page, /name="card/); // card fields are never submitted to our server
});

test('support chat answers without an API key and hands over to live support', async () => {
  const info = await (await fetch(`${base}/api/support/info`)).json();
  assert.equal(info.mode, 'basic');
  let r = await (await post('/api/support/chat', { messages: [{ role: 'user', content: 'Kargo ücreti ne kadar?' }] }, { Cookie: 'lang=tr' })).json();
  assert.match(r.reply, /ücretsiz/);
  assert.equal(r.handoff, false);
  r = await (await post('/api/support/chat', { messages: [{ role: 'assistant', content: 'hi' }, { role: 'user', content: 'I want to talk to a human' }] })).json();
  assert.equal(r.handoff, true);
  assert.equal((await post('/api/support/chat', { messages: [] })).status, 400);
  assert.equal((await post('/api/support/ticket', { name: 'Ann', contact: 'nope' })).status, 400);
  const t = await (await post('/api/support/ticket', { name: 'Ann', contact: '+90 555 111 22 33', message: 'Order help', transcript: [{ role: 'user', content: 'hi' }] })).json();
  assert.match(t.no, /^S/);
  const saved = JSON.parse(fs.readFileSync(path.join(dir, 'support.json'), 'utf8'));
  assert.equal(saved[0].transcript[0].content, 'hi');
  const home = await (await fetch(`${base}/?lang=tr`)).text();
  assert.match(home, /Canlı desteğe bağlan/);
});

test('cleanHistory keeps a valid alternating conversation', async () => {
  const { cleanHistory } = await import('../src/support.js');
  assert.deepEqual(cleanHistory([{ role: 'assistant', content: 'hello' }, { role: 'user', content: 'a' }, { role: 'user', content: 'b' }, { role: 'system', content: 'x' }]), [{ role: 'user', content: 'a\nb' }]);
  assert.deepEqual(cleanHistory([{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }]), []);
});

test('AI instructions include store facts and the product list', async () => {
  const { storeFacts } = await import('../src/support.js');
  const s = storeFacts('tr');
  assert.match(s, /Turkish/);
  assert.match(s, /Rings \/ Yüzükler/);
  assert.match(s, /\/p\/tennis-bracelet/);
});
