// Storefront behaviour: cart and favorites (kept in the browser), search suggestions, slider,
// product options, cart / checkout pages and the forms. No framework, no build step.
(() => {
  const S = window.STORE;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = new Intl.NumberFormat(S.locale, { style: 'currency', currency: S.cur, currencyDisplay: 'narrowSymbol', maximumFractionDigits: S.cur === 'TRY' ? 0 : 2 });
  const money = (usd) => fmt.format(usd * S.rate);
  const tx = (key, vars = {}) => String(S.txt[key] || key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const post = async (url, body) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(data.message || 'Error'), { data });
    return data;
  };
  const imgOf = (l) => (l.images && l.images[0]) || `/art/${l.art}-${l.finish}.svg`;
  const nameOf = (n) => (typeof n === 'string' ? n : n?.[S.lang] || n?.en || '');

  // ---------- toast ----------
  let toastTimer;
  function toast(html) {
    const el = $('.toast');
    el.innerHTML = html;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
  }

  // ---------- cart & favorites ----------
  const cart = {
    items: () => load('cart', []),
    set(items) { save('cart', items); counts(); },
    add(id, qty = 1, size = null) {
      const items = cart.items();
      const hit = items.find((i) => i.id === id && (i.size || null) === (size || null));
      if (hit) hit.qty = Math.min(hit.qty + qty, 20);
      else items.push({ id, qty, size });
      cart.set(items);
      toast(`✓ ${esc(tx('added'))} · <a href="/cart">${esc(document.querySelector('[title][href="/cart"]')?.title || 'Cart')}</a>`);
    },
  };
  const favs = () => load('favs', []);
  function counts() {
    const n = cart.items().reduce((s, i) => s + i.qty, 0);
    $$('[data-cart-count]').forEach((el) => { el.textContent = n; });
    const f = favs().length;
    $$('[data-fav-count]').forEach((el) => { el.textContent = f; el.hidden = !f; });
    $$('[data-fav]').forEach((b) => b.classList.toggle('on', favs().includes(Number(b.dataset.fav))));
  }

  document.addEventListener('click', (e) => {
    const fav = e.target.closest('[data-fav]');
    if (fav) {
      e.preventDefault();
      const id = Number(fav.dataset.fav);
      const list = favs();
      save('favs', list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
      counts();
      if ($('[data-fav-page]')) renderFavs();
      return;
    }
    const add = e.target.closest('[data-add]');
    if (add) {
      e.preventDefault();
      if (add.dataset.needsSize) { location.href = `/p/${add.dataset.needsSize}#size`; return; }
      cart.add(Number(add.dataset.add));
    }
  });

  // ---------- header: drawer, currency, search suggestions ----------
  const drawer = $('.drawer');
  $('[data-open-drawer]')?.addEventListener('click', () => { drawer.hidden = false; });
  $('[data-close-drawer]')?.addEventListener('click', () => { drawer.hidden = true; });
  drawer?.addEventListener('click', (e) => { if (e.target === drawer) drawer.hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer && !drawer.hidden) drawer.hidden = true; });
  $('[data-currency]')?.addEventListener('change', (e) => {
    const u = new URL(location.href);
    u.searchParams.set('cur', e.target.value);
    location.href = u;
  });

  const sInput = $('[data-suggest]');
  if (sInput) {
    const box = $('.suggest');
    let timer;
    let active = -1;
    sInput.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const q = sInput.value.trim();
        if (q.length < 2) { box.hidden = true; return; }
        const rows = await fetch(`/api/suggest?q=${encodeURIComponent(q)}`).then((r) => r.json()).catch(() => []);
        active = -1;
        box.innerHTML = rows.map((r) => `<a href="/p/${esc(r.slug)}"><img src="${esc(r.img)}" alt=""><span>${esc(r.name)}</span><b>${esc(r.price)}</b></a>`).join('');
        box.hidden = !rows.length;
      }, 180);
    });
    sInput.addEventListener('keydown', (e) => {
      const links = $$('a', box);
      if (box.hidden || !links.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
        links.forEach((a, i) => a.classList.toggle('on', i === active));
      } else if (e.key === 'Enter' && active >= 0) {
        e.preventDefault();
        location.href = links[active].href;
      } else if (e.key === 'Escape') box.hidden = true;
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.search')) box.hidden = true; });
  }

  // ---------- home: slider and product rails ----------
  const slider = $('[data-slider]');
  if (slider) {
    const slides = $$('.slide', slider);
    const dots = $$('[data-dot]', slider);
    let i = 0;
    const go = (n) => { i = (n + slides.length) % slides.length; slides.forEach((s, k) => s.classList.toggle('on', k === i)); dots.forEach((d, k) => d.classList.toggle('on', k === i)); };
    dots.forEach((d) => d.addEventListener('click', () => { go(Number(d.dataset.dot)); restart(); }));
    let timer;
    const restart = () => { clearInterval(timer); timer = setInterval(() => go(i + 1), 6000); };
    restart();
  }
  $$('[data-rail]').forEach((rail) => {
    const track = $('.rail-track', rail);
    const step = () => track.clientWidth * 0.8;
    $('[data-rail-prev]', rail)?.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    $('[data-rail-next]', rail)?.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  });

  // ---------- listing: filters and sort ----------
  const ff = $('[data-filter-form]');
  if (ff) {
    $$('input[type=checkbox]', ff).forEach((c) => c.addEventListener('change', () => ff.requestSubmit()));
    ff.addEventListener('submit', () => $$('input', ff).forEach((i) => { if (i.value === '' && i.type !== 'checkbox') i.disabled = true; }));
  }
  $('[data-sort]')?.addEventListener('change', (e) => {
    const u = new URL(location.href);
    u.searchParams.set('sort', e.target.value);
    location.href = u;
  });
  $('[data-toggle-filters]')?.addEventListener('click', () => $('.filters')?.classList.toggle('open'));

  // ---------- product page ----------
  const pp = $('[data-product-page]');
  if (pp) {
    const id = Number(pp.dataset.productPage);
    let size = null;
    $$('[data-thumb]').forEach((b) => b.addEventListener('click', () => {
      $('[data-main-img]').src = b.dataset.thumb;
      $$('[data-thumb]').forEach((x) => x.classList.toggle('on', x === b));
    }));
    const sizes = $('.sizes');
    $$('[data-size]').forEach((b) => b.addEventListener('click', () => {
      size = b.dataset.size;
      $$('[data-size]').forEach((x) => x.classList.toggle('on', x === b));
      sizes.classList.remove('err');
      $('.size-err').hidden = true;
    }));
    if (location.hash === '#size' && sizes) sizes.scrollIntoView({ block: 'center' });
    const qtyInput = $('[data-qty-input]');
    const qty = () => Math.max(1, Math.min(20, Number.parseInt(qtyInput.value, 10) || 1));
    $$('[data-qty]').forEach((b) => b.addEventListener('click', () => { qtyInput.value = Math.max(1, Math.min(20, qty() + Number(b.dataset.qty))); }));
    const ok = () => {
      if (sizes && !size) { sizes.classList.add('err'); $('.size-err').hidden = false; sizes.scrollIntoView({ block: 'center', behavior: 'smooth' }); return false; }
      return true;
    };
    $('[data-add-detail]')?.addEventListener('click', () => { if (ok()) cart.add(id, qty(), size); });
    $('[data-buy-now]')?.addEventListener('click', () => { if (ok()) { cart.add(id, qty(), size); location.href = '/checkout'; } });
    $$('[data-tab]').forEach((b) => b.addEventListener('click', () => {
      $$('[data-tab]').forEach((x) => x.classList.toggle('on', x === b));
      $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== b.dataset.tab; });
    }));
  }

  // ---------- cart page ----------
  async function priced() { return post('/api/cart', { items: cart.items() }); }
  function fillTotals(c) {
    $$('[data-subtotal]').forEach((el) => { el.textContent = money(c.subtotal); });
    $$('[data-shipping]').forEach((el) => { el.textContent = c.shipping ? money(c.shipping) : tx('free'); });
    $$('[data-total]').forEach((el) => { el.textContent = money(c.total); });
  }
  async function renderCart() {
    const root = $('[data-cart-page]');
    if (!root) return;
    const c = await priced();
    // Drop items that no longer exist in the catalog.
    cart.set(c.lines.map((l) => ({ id: l.id, qty: l.qty, size: l.size })));
    const lines = $('[data-lines]');
    $('[data-cart-n]').textContent = c.lines.length ? `(${c.lines.reduce((s, l) => s + l.qty, 0)})` : '';
    if (!c.lines.length) {
      lines.innerHTML = $('[data-empty-tpl]').innerHTML;
      $('[data-summary]').hidden = true;
      return;
    }
    lines.innerHTML = c.lines.map((l, i) => `
      <div class="cart-line">
        <a href="/p/${esc(l.slug)}"><img src="${esc(imgOf(l))}" alt=""></a>
        <div>
          <a class="nm" href="/p/${esc(l.slug)}">${esc(nameOf(l.name))}</a>
          <div class="meta">${esc(l.sku)}${l.size ? ` · ${esc(tx('size'))}: ${esc(l.size)}` : ''}</div>
          <div class="price-row">${l.oldPrice ? `<span class="old">${money(l.oldPrice)}</span>` : ''}<span class="price">${money(l.price)}</span></div>
        </div>
        <div class="right">
          <div class="qty"><button data-line-qty="${i}" data-d="-1">−</button><input value="${l.qty}" readonly><button data-line-qty="${i}" data-d="1">+</button></div>
          <b>${money(l.lineTotal)}</b>
          <button class="link-btn" data-line-remove="${i}">✕ ${esc(tx('remove'))}</button>
        </div>
      </div>`).join('');
    $('[data-summary]').hidden = false;
    fillTotals(c);
    const left = Math.max(0, c.freeShippingFrom - c.subtotal);
    $('[data-free-text]').textContent = left > 0 ? tx('freeLeft', { amount: money(left) }) : tx('freeReached');
    $('[data-free-bar]').style.width = `${Math.min(100, (c.subtotal / c.freeShippingFrom) * 100)}%`;
  }
  $('[data-cart-page]')?.addEventListener('click', (e) => {
    const q = e.target.closest('[data-line-qty]');
    const r = e.target.closest('[data-line-remove]');
    if (!q && !r) return;
    const items = cart.items();
    const i = Number((q || r).dataset.lineQty ?? (q || r).dataset.lineRemove);
    if (r) items.splice(i, 1);
    else items[i].qty = Math.max(1, Math.min(20, items[i].qty + Number(q.dataset.d)));
    cart.set(items);
    renderCart();
  });

  // ---------- checkout ----------
  const co = $('[data-checkout]');
  async function renderCheckout() {
    const c = await priced();
    if (!c.lines.length) { location.href = '/cart'; return; }
    $('[data-mini-lines]').innerHTML = c.lines.map((l) => `<div class="mini"><img src="${esc(imgOf(l))}" alt=""><span>${l.qty} × ${esc(nameOf(l.name))}${l.size ? ` (${esc(l.size)})` : ''}</span><b>${money(l.lineTotal)}</b></div>`).join('');
    fillTotals(c);
    renderInstallments(c.total);
  }
  // Card payment is a design preview until a payment provider is connected (card details are never sent to us).
  function renderInstallments(total) {
    const box = $('[data-inst]');
    if (!box) return;
    box.innerHTML = Object.entries(S.instRates || { 1: 0 }).map(([n, rate], i) => {
      const sum = total * (1 + rate);
      return `<label><input type="radio" name="inst" value="${n}" ${i ? '' : 'checked'}><span>${n === '1' ? esc(tx('singlePay')) : esc(tx('nInst', { n }))}</span>`
        + `<span class="pm">${n === '1' ? '' : esc(tx('perMonth', { amount: money(sum / Number(n)) }))}</span><b>${money(sum)}</b></label>`;
    }).join('');
  }
  $$('input[name="payment"]', co || document.createElement('div')).forEach((r) => r.addEventListener('change', () => {
    $('[data-card-box]').hidden = $('input[name="payment"]:checked', co)?.value !== 'card';
  }));
  $('[data-card-no]')?.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
  });
  function showErrors(form, err) {
    const box = $('[data-error]', form);
    box.textContent = err.message;
    box.hidden = false;
    $$('.bad', form).forEach((el) => el.classList.remove('bad'));
    for (const f of err.data?.fields || []) $(`[name="${f}"]`, form)?.classList.add('bad');
  }
  const values = (form) => Object.fromEntries(new FormData(form).entries());
  co?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('[data-place]', co);
    btn.disabled = true;
    try {
      const v = values(co);
      if (v.payment === 'card') throw Object.assign(new Error(tx('cardNotReady')), { data: {} });
      const r = await post('/api/orders', { items: cart.items(), payment: v.payment, note: v.note, customer: v });
      save('cart', []);
      location.href = `/order/${encodeURIComponent(r.no)}?k=${encodeURIComponent(r.key)}`;
    } catch (err) {
      showErrors(co, err);
      btn.disabled = false;
    }
  });

  // ---------- wholesale & newsletter ----------
  const ws = $('[data-wholesale]');
  ws?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('button', ws);
    btn.disabled = true;
    try {
      await post('/api/wholesale', values(ws));
      ws.reset();
      $('[data-error]', ws).hidden = true;
      $('[data-ok]', ws).hidden = false;
      $$('.bad', ws).forEach((el) => el.classList.remove('bad'));
    } catch (err) {
      showErrors(ws, err);
    }
    btn.disabled = false;
  });
  $$('[data-newsletter]').forEach((f) => f.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await post('/api/newsletter', values(f));
      f.hidden = true;
      $('[data-msg]', f.parentElement).hidden = false;
    } catch (err) { toast(esc(err.message)); }
  }));

  // ---------- favorites page ----------
  async function renderFavs() {
    const root = $('[data-fav-page]');
    const ids = favs();
    if (!ids.length) { root.innerHTML = `<div class="empty"><p>${esc(tx('favEmpty'))}</p><a class="btn dark" href="/all">→</a></div>`; return; }
    const rows = await fetch(`/api/products?ids=${ids.join(',')}`).then((r) => r.json());
    root.innerHTML = `<div class="grid">${rows.map((p) => `
      <article class="card">
        <a class="card-img" href="/p/${esc(p.slug)}"><img src="${esc(p.img)}" alt=""></a>
        <button class="fav on" data-fav="${p.id}" aria-label="favorite">♥</button>
        <div class="card-body">
          <a class="card-name" href="/p/${esc(p.slug)}">${esc(p.name)}</a>
          <div class="price-row">${p.oldPrice ? `<span class="old">${money(p.oldPrice)}</span>` : ''}<span class="price">${money(p.price)}</span></div>
          <a class="btn add" href="/p/${esc(p.slug)}">→</a>
        </div>
      </article>`).join('')}</div>`;
  }

  // ---------- support chat: AI answers first, live support on request ----------
  const chatEl = $('[data-chat]');
  if (chatEl) {
    const panel = $('.chat-panel', chatEl);
    const log = $('[data-chat-log]', chatEl);
    const form = $('[data-chat-form]', chatEl);
    const input = $('input', form);
    const liveBtn = $('[data-chat-live]', chatEl);
    const KEY = 'chat';
    let history = (() => { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { return []; } })();
    const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(history.slice(-30))); } catch {} };
    // Site paths in answers (e.g. /p/chunky-hoop-earrings) become links; everything else stays plain text.
    const linkify = (text) => esc(text).replace(/(^|[\s(])(\/(?:p|c|info)\/[\w-]+|\/(?:wholesale|all|deals|new|bestsellers|cart|favorites|track))(?=$|[\s).,!?])/g, '$1<a href="$2">$2</a>');
    const bubble = (role, text) => {
      const d = document.createElement('div');
      d.className = `msg ${role === 'user' ? 'me' : 'bot'}`;
      d.innerHTML = role === 'user' ? esc(text) : linkify(text);
      log.append(d);
      log.scrollTop = log.scrollHeight;
      return d;
    };
    history.forEach((m) => bubble(m.role, m.content));
    if (history.length) $('[data-chat-quick]', chatEl).hidden = true;
    const showView = (live) => { $('[data-chat-view]', chatEl).hidden = live; $('[data-live-view]', chatEl).hidden = !live; };
    const setOpen = (open) => {
      panel.hidden = !open;
      chatEl.classList.toggle('open', open);
      $('[data-chat-toggle]', chatEl).setAttribute('aria-expanded', String(open));
      if (open) { log.scrollTop = log.scrollHeight; setTimeout(() => input.focus(), 50); }
    };
    $('[data-chat-toggle]', chatEl).addEventListener('click', () => setOpen(true));
    $('[data-chat-close]', chatEl).addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) setOpen(false); });
    liveBtn.addEventListener('click', () => showView(true));
    $('[data-chat-back]', chatEl).addEventListener('click', () => showView(false));

    async function ask(text) {
      text = text.trim();
      if (!text) return;
      $('[data-chat-quick]', chatEl).hidden = true;
      history.push({ role: 'user', content: text.slice(0, 1000) });
      keep();
      bubble('user', text);
      const wait = bubble('assistant', '•••');
      wait.classList.add('typing');
      $('button', form).disabled = true;
      try {
        const r = await post('/api/support/chat', { messages: history });
        wait.remove();
        history.push({ role: 'assistant', content: r.reply });
        keep();
        bubble('assistant', r.reply);
        if (r.handoff) { liveBtn.classList.add('pulse'); setTimeout(() => showView(true), 900); }
      } catch (err) {
        wait.remove();
        bubble('assistant', err.message && err.message !== 'Error' ? err.message : tx('chatError'));
      }
      $('button', form).disabled = false;
    }
    form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; ask(v); });
    $$('[data-q]', chatEl).forEach((b) => b.addEventListener('click', () => ask(b.dataset.q)));

    const live = $('[data-live-form]', chatEl);
    live.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('button', live);
      btn.disabled = true;
      try {
        const r = await post('/api/support/ticket', { ...values(live), transcript: history, page: location.pathname });
        live.hidden = true;
        const ok = $('[data-live-ok]', chatEl);
        ok.textContent = tx('chatSent', { no: r.no });
        ok.hidden = false;
      } catch (err) { showErrors(live, err); }
      btn.disabled = false;
    });
  }

  counts();
  renderCart().catch(() => {});
  if (co) renderCheckout().catch(() => {});
  if ($('[data-fav-page]')) renderFavs().catch(() => {});
})();
