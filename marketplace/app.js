// InneRISE Marketplace (Phase 1). Earn it. Collect it. Display it.
// Views by address so the iPhone and Android apps can open the right page directly:
//   /marketplace/                         home
//   /marketplace/?item=<product id>       one piece (e.g. everest_summit_glass)
//   /marketplace/?v=route66               Route 66 state patches
//   /marketplace/?v=bag                   bag and checkout
//   /marketplace/?v=orders                My orders
//   &from=<trophy-room|profile|adventure|results|emoji|year> adds a quiet "Back to the InneRISE app" row.
// No pop-ups, no prompts to buy, nothing ordered without the person pressing Checkout.
import * as API from './mk-api.js?v=mk1225b';
import { A, LOCK } from './art.js?v=mk1225b';
import { PRODUCTS, STATES66, stopState, money, fmtDate } from './catalog.js?v=mk1225b';

const q = new URLSearchParams(location.search);
const el = document.getElementById('view');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FROM = { 'trophy-room': 'your Trophy Room', profile: 'your Profile', adventure: 'your adventure', results: 'your results', emoji: 'your emojis', year: 'your Year in Review' };
const from = FROM[q.get('from')] ? q.get('from') : null;
const keep = (href) => from ? href + (href.includes('?') ? '&' : '?') + 'from=' + from : href;
const demoQ = () => (API.isDemo() && q.has('demo') ? '&demo' : '');
const link = (h) => keep(h + (h.includes('?') ? demoQ() : (demoQ() ? '?' + demoQ().slice(1) : '')));

let S = { me: null, cat: null, trophies: [] };
const product = (id) => S.cat.products.find((p) => p.id === id);
const skusOf = (id) => S.cat.skus.filter((s) => s.product_id === id).sort((a, b) => a.price_cents - b.price_cents);
const sku = (id) => S.cat.skus.find((s) => s.id === id);
const fromPrice = (id) => { const s = skusOf(id); return s.length ? money(s[0].price_cents) : ''; };
const earned = (p) => p.kind === 'open' ? [] : API.earnedBy(p.requires, S.trophies);
const unlocked = (p) => p.kind === 'open' || earned(p).length > 0;
const firstName = () => (S.me?.name || '').trim();

function backRow() {
  if (!from) return '';
  return `<div class="from-app"><a class="back" href="innerise://" aria-label="Back to the InneRISE app"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></a><span>Back to ${FROM[from]} in the InneRISE app</span></div>`;
}
const demoTag = () => API.isDemo() ? `<div class="mock-tag">PREVIEW · SAMPLE PERSON, DATES AND PRICES · CHECKOUT IS OFF</div>` : '';
const crumbs = (...parts) => `<div class="crumbs"><a href="${link('./')}">Marketplace</a>${parts.map((p) => ' · ' + p).join('')}</div>`;
const bagCount = () => API.bag.get().reduce((n, l) => n + l.qty, 0);

function card(p, w = 150) {
  const ok = unlocked(p), P = PRODUCTS[p.id] || {}, t = earned(p)[0];
  const art = (P.art || (() => ''))({ w, name: firstName(), date: t?.earned_on, state: stopState(t?.details?.stop) });
  const href = p.id === 'route66_stop_patch' ? link('?v=route66') : link('?item=' + p.id);
  const state = p.kind === 'open' ? `<span class="state">${fromPrice(p.id)}</span>` : ok ? `<span class="state ${P.line === 'green' ? 'green' : 'gold'}">Unlocked</span>` : `<span class="state quiet">Locked</span>`;
  const sub = p.kind === 'open' ? '' : ok ? `<p class="quiet">${t ? 'Earned ' + esc(fmtDate(t.earned_on)) : ''}</p>` : `<p class="quiet">${esc(P.how || '')}</p>`;
  return `<a class="glass item${ok ? ' line-' + (P.line || 'orange') : ''}" href="${href}"><div class="art${ok ? '' : ' locked'}">${art}${ok ? '' : LOCK}</div><div class="meta"><h3>${esc(p.title)}</h3>${state}</div>${sub}</a>`;
}

const views = {
  home() {
    const earnedP = S.cat.products.filter((p) => p.kind === 'earned');
    const mine = earnedP.filter(unlocked), rest = earnedP.filter((p) => !unlocked(p));
    const open = S.cat.products.filter((p) => p.kind === 'open');
    const hero = mine.find((p) => p.id === 'everest_summit_glass') || mine[0];
    return `${backRow()}
    <section class="glass hero">
      <div>
        <div class="eyebrow">InneRISE Marketplace</div>
        <h1 class="tagline" style="margin-top:10px"><span>Earn it.</span><span>Collect it.</span><span class="t2">Display it.</span></h1>
        <p class="sub">Keepsakes made from what you actually did: your mountains, your trails, your Challenge wins. Your digital trophies are yours forever, whether you order anything or not.</p>
        <div class="btns">${mine.length ? `<a class="btn go" href="#earned">See what you've earned</a>` : S.me ? '' : `<a class="btn go" href="/me/">Sign in to see what you've earned</a>`}<a class="btn" href="#open">Browse</a></div>
      </div>
      <div class="stage">${(PRODUCTS[hero?.id || 'everest_summit_glass'].art)({ w: 270, name: firstName(), date: hero ? earned(hero)[0]?.earned_on : null })}</div>
    </section>
    ${mine.length ? `<div class="sec-head" id="earned"><h2>Earned by you</h2><span class="quiet">${mine.length} unlocked</span></div><div class="grid3">${mine.map((p) => card(p)).join('')}</div>` : ''}
    ${rest.length ? `<div class="sec-head"><h2>Still to earn</h2></div><div class="grid3">${rest.map((p) => card(p)).join('')}</div>` : ''}
    <div class="sec-head" id="open"><h2>Open to everyone</h2></div>
    <div class="grid4">${open.map((p) => card(p, 170)).join('')}</div>
    <div class="glass note"><img src="${A('protection-privacy')}" alt=""><div><h3>Only you see what you've earned</h3><p class="quiet">Earned pieces use your verified InneRISE record. Nothing is shared, and your name only goes on a piece if you put it there.</p></div></div>`;
  },

  item() {
    const p = product(q.get('item'));
    if (!p) return `${crumbs('Not found')}<div class="glass panel"><h2>That piece isn't available.</h2><p class="quiet"><a href="${link('./')}">Back to the Marketplace</a></p></div>`;
    const P = PRODUCTS[p.id] || {}, ok = unlocked(p), t = earned(p)[0], opts = skusOf(p.id);
    const name = firstName();
    const art = (w, n = name) => P.art({ w, name: n, date: t?.earned_on, state: stopState(t?.details?.stop) });
    return `${backRow()}${crumbs(esc(p.collection), esc(p.title))}
    <div class="product">
      <div class="glass preview"><div class="stage${ok ? '' : ' locked'}" id="stage">${art(330)}${ok ? '' : LOCK}</div>
        <div class="cap"><span>${P.personalize && ok ? 'Live preview of your piece' : esc(P.blurb || '')}</span></div></div>
      <div class="glass panel line-${ok ? P.line || 'orange' : 'none'}">
        <div><div class="eyebrow" style="color:var(--gold)">${esc(p.collection)}</div><h1 style="font-size:34px;margin-top:8px">${esc(p.title)}</h1></div>
        ${p.kind === 'earned' ? (ok ? `<div class="verified"><img src="${A('result-winner')}" alt=""><div><b>Earned.</b> ${t ? esc(fmtDate(t.earned_on)) + '. ' : ''}Verified from your InneRISE record.</div></div>`
                                    : `<div class="verified"><img src="${A('protection-privacy')}" alt=""><div><b>Not unlocked yet.</b> ${esc(P.how || '')}</div></div>`) : ''}
        <p class="quiet">${esc(P.blurb || '')}</p>
        ${ok && P.personalize ? `<div class="field"><label for="nm">Name on it</label><input class="input" id="nm" maxlength="40" value="${esc(name)}" placeholder="Your name"></div>` : ''}
        ${opts.length > 1 ? `<div class="field"><label>Size</label><div class="seg" role="radiogroup">${opts.map((o, i) => `<button type="button" role="radio" class="${i === 1 || opts.length === 1 ? 'on' : ''}" data-sku="${o.id}">${esc(o.option_label)}</button>`).join('')}</div></div>` : ''}
        <div class="divide"></div>
        <div class="price"><b id="price">${money((opts[opts.length > 1 ? 1 : 0] || opts[0])?.price_cents || 0)}</b><span class="fine">${opts.length === 1 ? esc(opts[0].option_label) + ' · ' : ''}Ships in about a week</span></div>
        ${ok ? `<div class="btns"><button class="btn go" style="flex:1" id="add" type="button">Add to bag</button></div><p class="fine" id="added" aria-live="polite"></p>` : ''}
        <p class="fine">${p.kind === 'earned' ? 'Your trophy stays in your Trophy Room whether you order this or not.' : ''}</p>
      </div>
    </div>`;
  },

  route66() {
    const p = product('route66_stop_patch'), fin = product('route66_finisher_patch');
    const got = new Map(earned(p || { requires: { kind: 'adventure_stop', key_prefix: 'route_66:' } }).map((t) => [stopState(t.details?.stop), t]));
    const n = STATES66.filter(([s]) => got.has(s)).length, price = skusOf('route66_stop_patch')[0];
    const finOk = fin && unlocked(fin);
    return `${backRow()}${crumbs('Stickers and patches', 'Route 66')}
    <section class="glass hero r66hero">
      <div><div class="eyebrow">Virtual Adventure · Route 66</div><h1 style="font-size:36px;margin-top:8px">A patch for every state you cross</h1>
        <p class="sub" style="margin:12px 0 18px">Each state unlocks when your verified miles carry you into it. Finish in Santa Monica to unlock the gold finisher patch.</p>
        <div class="bar" style="max-width:460px"><i style="width:${(n / 8 * 100).toFixed(3)}%"></i></div><p class="quiet" style="margin-top:8px">${n} of 8 states</p></div>
      <div class="stage" style="height:220px"><div class="${finOk ? '' : 'locked'}">${PRODUCTS.route66_finisher_patch.art({ w: 210 })}${finOk ? '' : LOCK}</div></div>
    </section>
    <div class="sec-head"><h2>Your patches</h2><span class="quiet">${price ? money(price.price_cents) + ' each' : ''}</span></div>
    <div class="patches">${STATES66.map(([s, label]) => { const t = got.get(s);
      return `<div class="glass patch${t ? ' line-green' : ' locked'}"><div class="a">${PRODUCTS.route66_stop_patch.art({ w: 140, state: s })}${t ? '' : LOCK}</div><b>${label}</b><span>${t ? 'Unlocked ' + esc(fmtDate(t.earned_on).replace(/, \d{4}$/, '')) : 'Not reached yet'}</span></div>`; }).join('')}</div>
    ${n && price ? `<div class="glass panel row-panel"><div><h3>Add the ${n} patch${n > 1 ? 'es' : ''} you've unlocked</h3><p class="quiet">New states show up here when you reach them. We never order anything for you.</p></div>
      <div class="btns"><button class="btn go" type="button" id="add66">Add ${n} · ${money(price.price_cents * n)}</button></div></div><p class="fine" id="added" aria-live="polite"></p>` : ''}`;
  },

  bag() {
    const lines = API.bag.get().filter((l) => sku(l.sku));
    if (!lines.length) return `${backRow()}${crumbs('Bag')}<div class="glass panel"><h2>Your bag is empty.</h2><p class="quiet"><a href="${link('./')}">Back to the Marketplace</a></p></div>`;
    const sub = lines.reduce((n, l) => n + sku(l.sku).price_cents * l.qty, 0);
    return `${backRow()}${crumbs('Bag')}<h1 style="font-size:34px;margin:4px 4px 18px">Your bag</h1>
    <div class="glass order"><div class="lines">${lines.map((l, i) => { const s = sku(l.sku), p = product(s.product_id), P = PRODUCTS[p.id] || {};
      const extra = [s.option_label, l.personalization?.name, l.personalization?.state && STATES66.find((x) => x[0] === l.personalization.state)?.[1]].filter(Boolean).map(esc).join(' · ');
      return `<div class="ln"><div class="th">${P.art ? P.art({ w: 46, name: l.personalization?.name, state: l.personalization?.state }) : ''}</div><div><b>${esc(p.title)}</b><span>${extra}</span></div>
        <div class="p">${money(s.price_cents * l.qty)}<div class="qty"><button type="button" class="btn slim" data-dec="${i}" aria-label="One fewer">−</button><span>${l.qty}</span><button type="button" class="btn slim" data-inc="${i}" aria-label="One more">+</button></div></div></div>`; }).join('')}</div>
      <div class="divide"></div>
      <div class="order-top"><span class="quiet">Subtotal ${money(sub)} · shipping and tax at checkout${sub >= 7500 ? ' · standard shipping free' : ''}</span>
        <div class="btns"><button class="btn go" type="button" id="checkout">Checkout</button></div></div>
      <p class="fine" id="msg" aria-live="polite">${API.isDemo() ? 'Preview: checkout is off and nothing can be charged.' : 'Payments are in test mode. No real card is charged.'}</p></div>`;
  },

  orders(list) {
    const st = { paid: [1, 'Ordered'], in_production: [2, 'Made for you'], shipped: [3, 'Shipped'], delivered: [4, 'Delivered'], cancelled: [0, 'Cancelled'], refunded: [0, 'Refunded'] };
    const paidNow = q.get('paid');
    return `${backRow()}${crumbs('My orders')}<h1 style="font-size:34px;margin:4px 4px 18px">My orders</h1>
    ${paidNow ? `<div class="glass panel line-green"><h3>Thank you. Your order is in.</h3><p class="quiet">It can take a minute to show here.</p></div>` : ''}
    ${!list.length ? `<div class="glass panel"><p class="quiet">${API.isDemo() ? 'Orders show here once checkout is switched on.' : 'No orders yet.'}</p></div>` : list.map((o) => { const [n, label] = st[o.status] || [1, 'Ordered'];
      return `<div class="glass order${n ? ' line-blue' : ''}"><div class="order-top"><h2>Order ${esc(o.id.slice(0, 8).toUpperCase())}</h2><span class="quiet">Placed ${esc(fmtDate(String(o.paid_at || o.created_at).slice(0, 10)))}${o.test_mode ? ' · test' : ''}</span></div>
        ${n ? `<div class="steps-line"><div class="t">Step ${n} of 4 · ${label}</div><div class="bar"><i style="width:${((n - 1) / 3 * 100).toFixed(3)}%"></i></div><div class="steps4">${['Ordered', 'Made for you', 'Shipped', 'Delivered'].map((s, i) => `<span class="${i === n - 1 ? 'on' : ''}">${s}</span>`).join('')}</div></div>` : `<div class="steps-line"><div class="t">${label}</div></div>`}
        <div class="divide"></div><div class="lines">${(o.lines || []).map((l) => `<div class="ln"><div class="th">${PRODUCTS[String(l.sku).replace(/_(one|s|m|l|xl|12x16)$/, '')]?.art?.({ w: 46, name: l.personalization?.name, state: l.personalization?.state }) || ''}</div><div><b>${esc(l.title)}</b><span>${esc([l.option, l.personalization?.name].filter(Boolean).join(' · '))}</span></div><div class="p">× ${l.qty}</div></div>`).join('')}</div>
        ${(o.shipments || []).filter((s) => s.tracking).map((s) => `<p class="fine">${esc(s.carrier || '')} ${esc(s.tracking)}</p>`).join('')}</div>`; }).join('')}`;
  },
};

function wire(view) {
  const bagLink = document.getElementById('bag-link');
  if (bagLink) { const n = bagCount(); bagLink.textContent = n ? `Bag (${n})` : 'Bag'; bagLink.href = link('?v=bag'); }
  const ord = document.getElementById('orders-link'); if (ord) ord.href = link('?v=orders');
  if (view === 'item') {
    const p = product(q.get('item')); if (!p) return;
    const opts = skusOf(p.id); let chosen = (opts[opts.length > 1 ? 1 : 0] || opts[0])?.id;
    el.querySelectorAll('[data-sku]').forEach((b) => b.addEventListener('click', () => {
      el.querySelectorAll('[data-sku]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
      chosen = b.dataset.sku; document.getElementById('price').textContent = money(sku(chosen).price_cents); }));
    const nm = document.getElementById('nm'), P = PRODUCTS[p.id], t = earned(p)[0];
    if (nm) nm.addEventListener('input', () => { document.getElementById('stage').innerHTML = P.art({ w: 330, name: nm.value.trim() || 'Your name', date: t?.earned_on }); });
    document.getElementById('add')?.addEventListener('click', () => {
      const personalization = nm ? { name: nm.value.trim().slice(0, 40) } : {};
      if (t?.earned_on && P.personalize) personalization.date = t.earned_on;
      API.bag.add({ sku: chosen, qty: 1, personalization });
      document.getElementById('added').innerHTML = `Added. <a href="${link('?v=bag')}">View bag</a>`; wire('none');
    });
  }
  if (view === 'route66') document.getElementById('add66')?.addEventListener('click', () => {
    const p = product('route66_stop_patch'), s = skusOf('route66_stop_patch')[0];
    const states = [...new Set(earned(p).map((t) => stopState(t.details?.stop)).filter(Boolean))];
    states.forEach((st) => API.bag.add({ sku: s.id, qty: 1, personalization: { state: st } }));
    document.getElementById('added').innerHTML = `Added ${states.length}. <a href="${link('?v=bag')}">View bag</a>`; wire('none');
  });
  if (view === 'bag') {
    const redraw = () => { el.innerHTML = views.bag() + demoTag(); wire('bag'); };
    el.querySelectorAll('[data-inc],[data-dec]').forEach((b) => b.addEventListener('click', () => {
      const lines = API.bag.get(), i = Number(b.dataset.inc ?? b.dataset.dec);
      lines[i].qty += b.dataset.inc != null ? 1 : -1; if (lines[i].qty > 20) lines[i].qty = 20;
      API.bag.set(lines.filter((l) => l.qty > 0)); redraw(); }));
    document.getElementById('checkout')?.addEventListener('click', async (e) => {
      const msg = document.getElementById('msg');
      if (API.isDemo()) { msg.textContent = 'Preview: checkout is off and nothing can be charged.'; return; }
      e.currentTarget.disabled = true; msg.textContent = 'Opening checkout…';
      const r = await API.checkout(API.bag.get());
      if (r.url) { location.href = r.url; return; }
      if (r.reason === 'age_unknown') { msg.innerHTML = `${esc(r.message)} <button class="btn slim" type="button" id="adult">I'm 18 or older</button>`;
        document.getElementById('adult').addEventListener('click', async () => { try { await API.confirmAdult(); msg.textContent = 'Thanks. Press Checkout again.'; } catch (x) { msg.textContent = x.message; } }); }
      else msg.innerHTML = esc(r.message || "Checkout couldn't start. Nothing was charged.") + (r.reason === 'sign_in' ? ' <a href="/me/">Sign in</a>' : '');
      e.currentTarget.disabled = false;
    });
  }
}

async function main() {
  try {
    await API.start();
    [S.me, S.cat] = await Promise.all([API.me(), API.catalog()]);
    S.trophies = S.me ? await API.trophies() : [];
    const v = q.get('item') ? 'item' : (views[q.get('v')] ? q.get('v') : 'home');
    if (v === 'orders') { if (paidCleanup()) API.bag.clear(); el.innerHTML = views.orders(S.me ? await API.myOrders() : []) + demoTag(); }
    else el.innerHTML = views[v]() + demoTag();
    document.title = 'InneRISE Marketplace';
    wire(v);
  } catch (e) {
    el.innerHTML = `<div class="glass panel"><h2>The Marketplace couldn't load.</h2><p class="quiet">${esc(e.message)}</p></div>`;
  }
}
function paidCleanup() { return !!q.get('paid'); }
main();
