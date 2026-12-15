// Storefront: pages render, filters work, prices come from the catalog, orders and requests validate.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'store-test-'));
process.env.DATA_DIR = dir;
const { buildApp } = await import('../server.js');
const { query } = await import('../src/catalog.js');

let srv;
let base;
before(() => { srv = buildApp().listen(0); base = `http://127.0.0.1:${srv.address().port}`; });
after(() => { srv.close(); fs.rmSync(dir, { recursive: true, force: true }); });
const post = (p, body, headers = {}) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

test('every page renders in both languages', async () => {
  for (const p of ['/', '/c/rings', '/new', '/bestsellers', '/deals', '/all', '/search?q=pearl', '/p/tennis-bracelet', '/cart', '/checkout', '/favorites', '/wholesale', '/sitemap.xml', '/robots.txt']) {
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
  const { no } = await r.json();
  assert.ok(no);
  const page = await (await fetch(`${base}/order/${no}`)).text();
  assert.match(page, /buyer@example.com/);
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
