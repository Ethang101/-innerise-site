// InneRISE Marketplace storefront (Ethan 12-25: bright retail store, open to everyone, personalized editions in
// My Achievements). Addresses, so the apps can open the right page directly:
//   /marketplace/                     store home          /marketplace/?c=<collection>    one collection
//   /marketplace/?item=<product>      one product         /marketplace/?v=achievements    My Achievements (members)
//   /marketplace/?v=bag               bag and checkout    /marketplace/?v=orders          My orders
//   &from=<trophy-room|profile|adventure|results|emoji|year> adds a quiet "Back to the InneRISE app" row.
// No pop-ups, no prompts to buy. Anyone can buy; no account needed. Prices are set by the server at checkout.
import { ecubHTML, ecubFit, ecubPiece } from './earned-cubby.js?v=mk1228v';
import * as API from './mk-api.js?v=mk1228v';
import { LOCK } from './art.js?v=mk1228v';
import { COLLECTION_WALL, PHONE_WALLS, PHONE_STORE } from './store-theme.js?v=mk1228v';
import { DEPT_WALLS } from './store-depts.js?v=mk1228v';
import { EARNED_WALL, EARNED_ROOM } from './earned-wall.js?v=mk1228v';
import { ROOM_ITEMS, ROOM_SECTIONS, DEMO_ROOM, SEVEN_SUMMITS } from './trophy-room.js?v=mk1228v';
import { WALL, DEPARTMENTS, deptProducts, typeOf, TYPE_NAMES } from './store-wall.js?v=mk1228v';
import { PRODUCTS, EDITIONS, SERIES, MAKE, COLLECTIONS, STATES66, stopState, money, fmtDate } from './catalog.js?v=mk1228v';

const q = new URLSearchParams(location.search);
const el = document.getElementById('view');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FROM = { 'trophy-room': 'your Trophy Room', profile: 'your Profile', adventure: 'your adventure', results: 'your results', emoji: 'your emojis', year: 'your Year in Review' };
const from = FROM[q.get('from')] ? q.get('from') : null;
const link = (h) => { let u = h; if (q.has('demo')) u += (u.includes('?') ? '&' : '?') + 'demo'; if (from) u += (u.includes('?') ? '&' : '?') + 'from=' + from; return u; };
let S = { me: null, trophies: [], progress: {} };

const P = (id) => PRODUCTS.find((p) => p.id === id);
const E = (id) => EDITIONS.find((e) => e.id === id) || ROOM_ITEMS.find((e) => e.id === id);
const minPrice = (p) => Math.min(...p.options.map((o) => o.price_cents));
const minPriceLabel = (p) => (new Set(p.options.map((o) => o.price_cents)).size > 1 ? 'From ' : '') + money(minPrice(p));
const D = (k) => DEPARTMENTS.find((d) => d.id === k);
const storeName = (k) => D(k)?.name || k;
const deptHref = (d) => link(d.opens || '?store=' + d.id);
const isType = (k) => TYPE_NAMES.some((x) => x[0] === k);
const pos = (at) => `left:${at.x}%;top:${at.y}%;width:${at.w}%;height:${at.h}%`;
const inSeason = (s) => { const t = new Date(), md = String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); return s.from <= s.to ? md >= s.from && md <= s.to : md >= s.from || md <= s.to; };
// One store wall, any department: empty store picture + merchandise pieces + signs + seasonal pieces.
function renderWall(w, gridHref) {
  const href = (t) => t.href ? link(t.href) : t.product ? link('?item=' + t.product) : isType(t.go) ? link('?c=all&type=' + t.go) : D(t.go) ? deptHref(D(t.go)) : link('?c=all');
  const label = (t) => t.label ? t.label : t.product ? `${P(t.product).title} · ${minPriceLabel(P(t.product))}` : isType(t.go) ? TYPE_NAMES.find((x) => x[0] === t.go)[1] : storeName(t.go);
  return `<section class="wall${w.narrow ? ' narrow' : ''}${w.tags ? ' tagged' : ''}" style="aspect-ratio:${w.ratio}">
    <img class="bg" src="${w.bg}${V}" alt="" onerror="this.onerror=null;${w.standin ? `this.src='${w.standin}${V}';this.parentNode.classList.add('standin')` : `this.parentNode.classList.add('nowall')`}">
    ${(w.season || []).filter(inSeason).map((t) => `<img class="season" style="${pos(t.at)}" src="${IMG}store/items/${t.slot}.webp${V}" alt="" onerror="this.remove()">`).join('')}
    ${w.items.filter((t) => !t.product || P(t.product)).map((t) => `<a class="spot${(w.tags ? t.hang : t.at.h > 35) ? ' tall' : ''}" style="${pos(t.at)}" href="${href(t)}" aria-label="${esc(label(t))}">${w.bare ? '' : `<img src="${IMG}store/items/${t.slot}.webp${V}" alt="" onerror="this.remove()">`}<span class="ptag">${esc(label(t))}</span>${(!w.bare || w.tags) && t.product && P(t.product) ? `<span class="shelftag${money(minPrice(P(t.product))).replace('.00', '').length > 3 ? ' long' : ''}"${t.hook != null ? ` style="--hx:${t.hook}%"` : ''}>${money(minPrice(P(t.product))).replace('.00', '')}</span>` : ''}</a>`).join('')}
    ${(w.banners || []).map((t) => `<a class="sign banner" style="${pos(t.at)}" href="${link(t.href)}" aria-label="${esc(t.label)}"><span>${esc(t.label)}</span></a>`).join('')}
    ${(w.signs || []).map((t) => `<a class="sign" style="${pos(t.at)}" href="${href(t)}" aria-label="${esc(storeName(t.go))}"><span>${esc(storeName(t.go))}</span></a>`).join('')}
    ${gridHref ? `<a class="viewswitch" href="${gridHref}">Grid view</a>` : ''}</section>`;
}
const dimg = (d) => `<img src="${IMG}store/display-${d.id}.webp${V}" alt="" onerror="this.onerror=null;this.src='${IMG}store/standin/display-${d.id}.webp${V}';this.onerror=function(){this.remove()}">`;
const colName = (c) => (COLLECTIONS.find((x) => x[0] === c) || [, ''])[1];
const slug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-');
const mainSlot = (p) => p.colors ? `${p.id}-${slug(p.colors[0][0])}-1` : p.id + '-1';
const firstName = () => (S.me?.name || '').trim();
const earnedFor = (e) => API.earnedBy(e.requires, S.trophies);
// Product pictures are plain files in marketplace/images/ named by slot (see images/IMAGE_LIST.md). Drop a file in
// with the right name and it replaces the drawing; take it out and the drawing comes back. No code change either way.
const IMG = 'images/', V = '?v=mk1228v';
// Each drawing gets its own gradient ids, so a hidden copy (desktop vs phone sections) can't blank out a visible one.
let uid = 0;
const uniq = (svg) => { if (!svg || !svg.includes('id="')) return svg; const n = ++uid; return svg.replace(/id="([^"]+)"/g, `id="$1_${n}"`).replace(/url\(#([^)]+)\)/g, `url(#$1_${n})`); };
const tile = (tone, svg, cls = 'im', slot = '', extra = '') => `<div class="${cls}" style="background:${tone}"><div class="art">${uniq(svg)}</div>${slot ? `<img src="${IMG}${slot}.webp${V}" alt="" loading="lazy" decoding="async" onload="this.parentNode.classList.add('has-photo')" onerror="${/-1$/.test(slot) ? `this.onerror=function(){this.remove()};this.classList.add('standin');this.src='${IMG}standin/${slot.split('-')[0]}-1.webp${V}'` : 'this.remove()'}">` : ''}${extra}</div>`;
// Personalized editions: the name and date are printed by the page on top of the photo, so they are always spelled right.
const engrave = (e, name, date) => e.engrave ? `<div class="engrave" style="left:${e.engrave.x}%;top:${e.engrave.y}%;width:${e.engrave.w}%;color:${e.engrave.color}"><b>${esc(name || 'Your name')}</b><span>${esc(date ? (e.engrave.prefix || '') + fmtDate(date) : '')}</span></div>` : '';
const backRow = () => from ? `<div class="wrapx backapp"><a href="innerise://" aria-label="Back to the InneRISE app"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#15202B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></a>Back to ${FROM[from]} in the InneRISE app</div>` : '';
const previewTag = () => API.isDemo() ? `<div class="preview-tag">PREVIEW · SAMPLE MEMBER AND PRICES · CHECKOUT IS OFF</div>` : '';

function card(p) {
  const tag = p.tag === 'new' ? 'New' : p.tag === 'best' ? 'Best seller' : '';
  return `<a class="card" href="${link('?item=' + p.id)}">${tile(p.tone, p.art({ w: 320 }), 'im', mainSlot(p), tag ? `<span class="tag">${tag}</span>` : '')}
    <div class="row"><h3>${esc(p.title)}</h3><span class="price">${p.options.length > 1 && new Set(p.options.map((o) => o.price_cents)).size > 1 ? 'From ' : ''}${money(minPrice(p))}</span></div>
    <div class="sub">${esc(colName(p.col))}</div>
    ${p.colors ? `<div class="swatches">${p.colors.map(([n, c]) => `<i title="${esc(n)}" style="background:${c}"></i>`).join('')}</div>` : ''}</a>`;
}

const views = {
  home() {
    const feat = P('everest_glass'), best = PRODUCTS.filter((p) => p.tag === 'best');
    const main = DEPARTMENTS.filter((d) => d.onMain).sort((x, y) => x.onMain - y.onMain), more = DEPARTMENTS.filter((d) => !d.onMain);
    const shopLabel = (d) => d.status === 'coming' ? 'Coming soon' : d.id === 'earned' ? (S.me ? 'See my achievements' : 'Members: sign in') : 'Shop ' + d.name.replace(/^The /, '');
    const displays = `<section class="displays">${main.map((d) => { const ids = (d.featured.length ? d.featured : deptProducts(d)).concat(deptProducts(d)).filter((x, i, arr) => arr.indexOf(x) === i).slice(0, 6);
      return `<div class="display"><a class="dimg" href="${deptHref(d)}">${dimg(d)}</a><div class="dcopy"><h2>${esc(d.name)}</h2><p>${esc(d.blurb)}</p></div>
      ${ids.length ? `<div class="drow">${ids.map(P).filter(Boolean).map((p) => `<a href="${link('?item=' + p.id)}">${tile(p.tone, p.art({ w: 140 }), 'im', mainSlot(p))}<b>${esc(p.title)}</b><span>${minPriceLabel(p)}</span></a>`).join('')}</div>` : ''}
      <a class="textlink" href="${deptHref(d)}">${shopLabel(d)}</a></div>`; }).join('')}
      <a class="btn full" href="${link('?c=all')}">Shop all products</a></section>`;
    const tileRow = (list, cls) => `<div class="storerow ${cls}">${list.map((d) => `<a href="${deptHref(d)}"><div class="im">${(() => { const f = P(d.featured[0]); return f ? `<div class="art">${uniq(f.art({ w: 120 }))}</div>` : `<div class="art soon">Coming soon</div>`; })()}<img src="${IMG}store/tile-${d.id}.webp${V}" alt="" onerror="this.onerror=null;this.src='${IMG}store/standin/tile-${d.id}.webp${V}';this.onerror=function(){this.remove()}"></div><span>${esc(d.name)}</span>${d.status === 'coming' && P(d.featured[0]) ? '<small>Coming soon</small>' : ''}</a>`).join('')}</div>`;
    const tiles = `<section class="tilerow-wall" style="${WOOD()}"><div class="tilerow">${main.map((d) => `<a href="${deptHref(d)}"><img src="${IMG}store/tile-${d.id}.webp${V}" alt="" onerror="this.onerror=null;this.src='${IMG}store/standin/${d.standins?.tile || 'tile-' + d.id}.webp${V}'"><span>${esc(d.name)} ›</span></a>`).join('')}</div></section>`;
    const stackPiece = (w) => renderWall(w, '');
    const ph = PHONE_STORE, at = (k) => ph.filter((w) => w.id.startsWith(k));
    const phoneWalls = `<section class="phonestore" id="collections-phone">
      ${at('main').map(stackPiece).join('')}
      <div class="phonetiles">${tiles}</div>
      ${at('banner-collections').map(stackPiece).join('')}
      <div class="phonecabs">${at('cab-').map(stackPiece).join('')}</div>
      ${at('banner-new').map(stackPiece).join('')}${at('new-').map(stackPiece).join('')}
    </section>`;
    return `${backRow()}<div class="deskstore">${renderWall(WALL, link('?c=all'))}${tiles}<div class="themewall" id="collections">${renderWall(COLLECTION_WALL, link('?c=all'))}</div></div>${phoneWalls}`;
  },

  store() {
    const d = D(q.get('store'));
    if (!d) return views.collection();
    const dest = d.destinations.find((x) => x[0] === q.get('d')), ids = dest ? dest[2] : [...new Set([...d.featured, ...deptProducts(d)])], list = ids.map(P).filter(Boolean);
    const du = (x) => link('?store=' + d.id + (x ? '&d=' + x : ''));
    if (d.wall) return `${backRow()}${renderWall(d.wall, link('?c=all'))}`;
    if (DEPT_WALLS[d.id] && !dest) return deptWallPage(d.id, d.name, list, link('?c=all&grid=1'));
    // Until the department's own wall picture exists: a cabinet wall built from the approved store's own wood, with the real catalog on it.
    const signs = d.destinations.length > 1 ? [['Everything', du(''), !dest], ...d.destinations.map(([x, nm]) => [nm, du(x), dest && dest[0] === x])] : [];
    return cabinetPage({ crumbs: `<a href="${link('./')}">Marketplace</a> / ${esc(d.name)}`, title: d.name, signs, list, gridHref: link('?c=all&grid=1') });
  },

  collections() { return collectionsPage(); },

  collection() {
    const type = q.get('type') || (TYPE_NAMES.some((t) => t[0] === q.get('c')) ? q.get('c') : ''), term = (q.get('q') || '').trim().toLowerCase(), sort = q.get('sort') || '';
    let list = PRODUCTS.filter((p) => (!type || typeOf(p) === type) && (!term || (p.title + ' ' + p.blurb + ' ' + colName(p.col)).toLowerCase().includes(term)));
    // Shop All = one big mixed bag: departments taken in turn, each product once (Ethan 12-26 16:19Z).
    if (!type && !sort && !term) { const g = TYPE_NAMES.map(([t]) => list.filter((p) => typeOf(p) === t)), m = []; for (let k = 0; g.some((x) => x[k]); k++) g.forEach((x) => x[k] && m.push(x[k])); list = [...new Set(m)]; }
    if (sort === 'new') list = [...list.filter((p) => p.tag === 'new'), ...list.filter((p) => p.tag !== 'new')];
    if (sort === 'low') list = [...list].sort((x, y) => minPrice(x) - minPrice(y));
    if (sort === 'high') list = [...list].sort((x, y) => minPrice(y) - minPrice(x));
    const u = (o) => { const p = new URLSearchParams({ c: 'all' }); const v = { type, q: q.get('q') || '', sort, grid: q.get('grid') || '', ...o }; for (const k in v) if (v[k]) p.set(k, v[k]); return link('?' + p.toString()); };
    const title = type ? TYPE_NAMES.find((t) => t[0] === type)[1] : term ? `Results for “${q.get('q')}”` : 'Shop all';
    if (!q.get('grid')) {
      const signs = [['All', u({ type: '' }), !type], ...TYPE_NAMES.map(([t, nm]) => [nm, u({ type: t }), type === t])];
      if (DEPT_WALLS[type] && !term) return deptWallPage(type, title, list, u({ grid: '1' }));
      if (!type && !term && !sort) return deptWallPage('shopall', title, list, u({ grid: '1' })); // his Showcase picture, full width, until the big version arrives
      return cabinetPage({ crumbs: `<a href="${link('./')}">Marketplace</a> / ${esc(title)}`, title, signs, list, gridHref: u({ grid: '1' }) });
    }
    return `${backRow()}<div class="wrapx"><div class="crumbs"><a href="${link('./')}">Marketplace</a> / ${esc(title)}</div>
      <div class="gridhead"><h1 class="page-title">${esc(title)}</h1><a class="textlink" href="${u({ grid: '' })}">Store view</a></div>
      <form class="tools-row" id="search" role="search"><input type="search" name="q" placeholder="Search the Marketplace" value="${esc(q.get('q') || '')}" aria-label="Search"><button class="btn" type="submit">Search</button></form>
      <div class="filters"><a class="${type ? '' : 'on'}" href="${u({ type: '' })}">All</a>${TYPE_NAMES.map(([t, nm]) => `<a class="${type === t ? 'on' : ''}" href="${u({ type: t })}">${esc(nm)}</a>`).join('')}
        <span class="sortby">Sort: <a class="${sort ? '' : 'on'}" href="${u({ sort: '' })}">Featured</a> <a class="${sort === 'low' ? 'on' : ''}" href="${u({ sort: 'low' })}">Price, low</a> <a class="${sort === 'high' ? 'on' : ''}" href="${u({ sort: 'high' })}">Price, high</a></span></div>
      ${list.length ? `<div class="grid">${list.map(card).join('')}</div>` : `<div class="empty">Nothing matches that. <a href="${u({ type: '', q: '' })}">Clear the search</a></div>`}</div>`;
  },

  item() {
    const p = P(q.get('item'));
    if (!p) return `<div class="wrapx"><div class="empty">That product isn't available. <a href="${link('./')}">Back to the Marketplace</a></div></div>`;
    const multi = p.options.length > 1, ed = p.personal ? E(p.personal) : null, t = ed ? earnedFor(ed)[0] : null;
    return `${backRow()}<div class="wrapx"><div class="crumbs"><a href="${link('./')}">Marketplace</a> / <a href="${link('?c=' + p.col)}">${esc(colName(p.col))}</a> / ${esc(p.title)}</div>
    <div class="pdp"><div>${tile(p.tone, p.art({ w: 520 }), 'main', mainSlot(p))}<div class="thumbs">${[1, 2, 3, 4].map((i) => `<button type="button" class="th" data-th="${i}" aria-label="Picture ${i}">${tile(p.tone, '', 'im', i === 1 ? mainSlot(p) : p.id + '-' + i)}</button>`).join('')}</div><p class="imgnote">Pictures are design previews. The finished product may look different.</p></div>
      <div><div class="kicker" style="color:var(--ink-3)">${esc(colName(p.col))}</div><h1>${esc(p.title)}</h1><div class="price" id="price">${money(p.options[multi ? 1 : 0].price_cents)}</div>
        <p class="blurb">${esc(p.blurb)}</p>
        ${p.colors ? `<div class="opt"><label>Color <span id="colorname">${esc(p.colors[0][0])}</span></label><div class="choices colors">${p.colors.map(([n, c], i) => `<button type="button" class="${i ? '' : 'on'}" data-color="${esc(n)}" aria-label="${esc(n)}" style="background:${c}"></button>`).join('')}</div></div>` : ''}
        ${multi ? `<div class="opt"><label>${p.options[0].label.match(/^\d/) ? 'Size' : 'Size'}</label><div class="choices">${p.options.map((o, i) => `<button type="button" class="${i === 1 ? 'on' : ''}" data-sku="${o.sku}">${esc(o.label)}</button>`).join('')}</div></div>` : `<div class="opt"><label>${esc(p.options[0].label)}</label></div>`}
        <div class="buyrow"><div class="qty"><button type="button" id="minus" aria-label="One fewer">−</button><span id="n">1</span><button type="button" id="plus" aria-label="One more">+</button></div><button class="btn full" type="button" id="add">Add to bag</button></div>
        <p class="note avail"><b>${p.avail === 'in_stock' ? 'In stock' : p.avail === 'preorder' ? 'Pre-order' : p.avail === 'sold_out' ? 'Sold out' : 'Made to order'}</b> · ${esc(MAKE[p.make] || '')}. Ships in about ${p.lead} ${p.lead === 1 ? 'day' : 'days'}. Free standard shipping over $75.</p>
        <p class="note" id="added" aria-live="polite"></p>
        ${seriesBlock(p)}
        ${ed ? `<div class="member"><b>Personalized edition</b>${t ? `You've earned it. <a href="${link('?v=achievements')}">Order yours with your name and date</a>.` : `Members who ${esc(ed.how.replace(/\.$/, '').replace(/^\w/, (m) => m.toLowerCase()))} can order it with their name and date.`}</div>` : ''}
        <ul class="details">${p.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div></div></div>`;
  },

  achievements() {
    if (S.me && !q.get('list')) return earnedPage(); // Ethan 12-26 17:28Z: built trophy room rejected, his picture back
    if (!S.me) return `<div class="wrapx"><h1 class="page-title" style="margin-top:36px">My Achievements</h1><div class="empty">Sign in with your InneRISE account to see the personalized editions you've earned. <a href="/me/">Sign in</a></div></div>`;
    const got = EDITIONS.filter((e) => earnedFor(e).length), todo = EDITIONS.filter((e) => !earnedFor(e).length);
    const edCard = (e, ok) => { const t = earnedFor(e)[0], base = P(e.of);
      const art = e.perState ? e.art({ w: 300, state: stopState(t?.details?.stop) }) : e.art({ w: 300, name: firstName() || 'Alex Rivera', date: t?.earned_on });
      return `<div class="card${ok ? '' : ' locked'}">${tile(base.tone, art, 'im', e.perState ? `${e.id}-${slug(stopState(t?.details?.stop) || 'IL')}` : e.id + '-1', (e.perState ? '' : engrave(e, firstName() || 'Alex Rivera', t?.earned_on)) + (ok ? '' : LOCK))}
        <div class="row"><h3>${esc(e.title)}</h3><span class="price">${money(e.price_cents)}</span></div>
        <div class="sub">${ok ? (e.perState ? `${earnedFor(e).length} states unlocked` : 'Earned ' + esc(fmtDate(t.earned_on))) : esc(e.how)}</div>
        ${ok ? `<div style="margin-top:12px"><button class="btn" type="button" data-ed="${e.id}">Add to bag</button></div>` : ''}</div>`; };
    return `${backRow()}<div class="wrapx"><div class="crumbs"><a href="${link('./')}">Marketplace</a> / My Achievements</div>
      <div class="ach-intro"><div><h1 class="page-title" style="margin-bottom:10px">My Achievements</h1><p>Personalized editions with your name, date and achievement, verified from your InneRISE record. Your trophies are yours whether you order anything or not.</p></div></div>
      ${got.length ? `<div class="sec-head"><h2>Ready for you</h2></div><div class="grid">${got.map((e) => edCard(e, true)).join('')}</div>` : ''}
      ${todo.length ? `<section class="section"><div class="sec-head"><h2>Still to earn</h2></div><div class="grid">${todo.map((e) => edCard(e, false)).join('')}</div></section>` : ''}
      <p class="note" id="added" aria-live="polite"></p></div>`;
  },

  bag() {
    // Your Bag (Ethan 12-27 14:17Z): his bag scene; the tote holds the shopper's real items, an old-school receipt
    // hangs from the clipboard (longer orders hang down over the counter), and one wood row per item below.
    // ?sample=1 (Ethan 12-27 19:17Z): fill an EMPTY bag with a sample order so the page can be seen like a real shopper's; never touches a real bag
    if (q.get('sample') && !API.bag.get().length) API.bag.set([['everest_tee_l', 1], ['summit_hoodie_l', 1], ['mountain_cap_one', 1], ['route66_mug_one', 2], ['everest_glass_one', 1], ['pct_patch_one', 1], ['sunrise_bottle_one', 1]].map(([sku, qty]) => ({ sku, qty, personalization: {} })));
    const lines = API.bag.get().map((l) => ({ ...l, info: lineInfo(l) })).filter((l) => l.info);
    const sub = lines.reduce((n, l) => n + l.info.price * l.qty, 0), ship = !lines.length ? 0 : sub >= 7500 ? 0 : 595;
    const count = lines.reduce((n, l) => n + l.qty, 0);
    const B = `${IMG}store/bag/`;
    const now = new Date(), stamp = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + '  ' + now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const receipt = `<div class="receipt" id="receipt" role="region" aria-label="Your order">
      <div class="rc-top"></div><div class="rc-mid"><div class="rc-scroll">
        <div class="rc-head"><b>INNERISE</b><span>MARKETPLACE</span><i>The Rise Begins Within</i><span>${esc(stamp)}</span></div>
        <div class="rc-rule"></div>
        <div class="rc-items">${lines.length ? lines.map((l) => `<div class="rc-line"><span>${l.qty} × ${esc(l.info.title)}</span><b>${money(l.info.price * l.qty)}</b></div>${l.info.sub ? `<div class="rc-opt">${esc(l.info.sub)}</div>` : ''}`).join('') : '<div class="rc-opt">Nothing rung up yet.</div>'}</div>
        <div class="rc-rule"></div>
        <div class="rc-line"><span>ITEMS</span><b>${count}</b></div>
        <div class="rc-line"><span>SUBTOTAL</span><b>${money(sub)}</b></div>
        <div class="rc-line"><span>SHIPPING</span><b>${!lines.length ? '–' : ship ? money(ship) : 'FREE'}</b></div>
        <div class="rc-line"><span>TAX</span><b>AT CHECKOUT</b></div>
        <div class="rc-rule dbl"></div>
        <div class="rc-line tot"><span>TOTAL</span><b>${money(sub + ship)}</b></div>
        ${lines.length ? `<button class="rc-pay" type="button" id="checkout">Checkout →</button>` : ''}
        <a class="rc-cont" href="${link('./')}">Continue shopping</a>
        <p class="rc-msg" id="msg" aria-live="polite">${API.isDemo() ? 'Preview: checkout is off and nothing can be charged.' : 'No account needed. Test mode: no real card is charged.'}</p>
        <div class="rc-thanks">** THANK YOU **</div><div class="rc-code" aria-hidden="true"></div>
      </div></div><div class="rc-bot"></div></div>`;
    // Ethan 12-27 18:43Z "Let's go this path": his clean scene on top, then one of his shelf boards per row,
    // each product resting on it with his kraft tag (live name, size, price, quantity, Remove).
    const B3 = `${IMG}store/bag3/`, OWN = ['everest_tee', 'summit_hoodie', 'mountain_cap'];
    const pic = (pid) => OWN.includes(pid) ? `${B3}${pid}.webp${V}` : `${IMG}store/bagcut/${pid}.webp${V}`;
    // Ethan 12-27 19:34Z: the shopper's own gear tucked into the tote (behind its front panel, cut from his scene)
    const totePids = [...new Set(lines.map((l) => l.info.pid))].slice(0, 3);
    const SLOTS = { 1: [[34.5, 0, 30]], 2: [[27, -7, 27], [43, 7, 26]], 3: [[24, -6, 25], [36, 0, 28], [47.5, 10, 21]] }[totePids.length] || [];
    const tote = totePids.length ? `<div class="b3tote">${totePids.map((pid, k) => `<img alt="" src="${pic(pid)}" style="left:${SLOTS[k][0]}%;height:${(SLOTS[k][2] * (/mug|glass|bottle|tumbler/.test(pid) ? 0.72 : /patch|sticker|magnet/.test(pid) ? 0.6 : 1)).toFixed(1)}%;--r:${SLOTS[k][1]}deg;z-index:${k === 1 ? 1 : 2}" onerror="this.remove()">`).join('')}</div><img class="b3front" alt="" src="${B3}tote-front2.webp${V}">` : '';
    // Ethan 12-27 19:54Z: products sit on the shelf at true size relative to each other (folded tee = full height)
    const sizeOf = (pid) => /bottle|tumbler|travel_cup/.test(pid) ? 'sz-md' : /mug|glass|highball/.test(pid) ? 'sz-sm' : /patch|sticker|magnet|keychain|postcard/.test(pid) ? 'sz-xs' : '';
    const item = (l, i) => `<div class="b3item">
        <div class="b3pic ${sizeOf(l.info.pid)}"><img src="${pic(l.info.pid)}" alt="" onerror="this.remove()"></div>
        <div class="b3tag" style="background-image:url(${B3}tag.webp${V})"><div class="b3t">
          <div class="b3h"><h3>${esc(l.info.title)}</h3><b>${money(l.info.price * l.qty)}</b></div>
          <div class="b3sub">${l.info.sub ? esc(/^(XXS|XS|S|M|L|XL|XXL|[2-5]XL)$/i.test(l.info.sub) ? 'Size: ' + l.info.sub : l.info.sub) : '&nbsp;'}</div>
          <div class="b3ctl"><span class="b3qty"><button type="button" data-dec="${i}" aria-label="One fewer">−</button><span>${l.qty}</span><button type="button" data-inc="${i}" aria-label="One more">+</button></span><i></i><button class="b3rm" type="button" data-rm="${i}">Remove</button></div>
        </div></div></div>`;
    const shelves = (per) => { let h = ''; for (let k = 0; k < lines.length; k += per) h += `<div class="b3shelf"><div class="b3items">${lines.slice(k, k + per).map((l, j) => item(l, k + j)).join('')}</div><img class="b3board" src="${B3}shelf.webp${V}" alt=""></div>`; return h; };
    return `<div class="bag3"><h1 class="sr-only">Your bag</h1>
      <div class="b3top"><div class="b3scene">${tote}</div>
        <a class="clipnote b3note" href="#receipt"><b>INNERISE</b><span>${count} ${count === 1 ? 'ITEM' : 'ITEMS'}</span><span class="rule"></span><span>TOTAL</span><b>${money(sub + ship)}</b><span class="go">RECEIPT ↓</span></a>
        ${receipt}
        <span class="b3clip"></span></div>
      <div class="b3rows" aria-label="In your bag">
        <p class="b3msg">${lines.length ? 'Your bag is ready.' : 'Your bag is empty.'} <a href="${link('./')}">Keep shopping</a></p>
        ${lines.length ? `<div class="b3desk">${shelves(3)}</div><div class="b3phone">${shelves(1)}</div>` : ''}
      </div></div>`;
  },

  orders(list) {
    const st = { paid: [1, 'Ordered'], held: [1, 'Ordered'], in_production: [2, 'Being made'], shipped: [3, 'Shipped'], delivered: [4, 'Delivered'], cancelled: [0, 'Cancelled'], refunded: [0, 'Refunded'] };
    return `<div class="wrapx"><h1 class="page-title" style="margin-top:36px">My orders</h1>
      ${q.get('paid') ? `<div class="order"><b>Thank you. Your order is in.</b><div class="sub">It can take a minute to show here. A receipt is on its way to your email.</div></div>` : ''}
      ${!S.me ? `<div class="empty">Sign in to see orders on your InneRISE account. Guest orders are in the email Stripe sent you.</div>` : !list.length ? `<div class="empty">No orders yet.</div>` : list.map((o) => { const [n, label] = st[o.status] || [1, 'Ordered'];
        return `<div class="order"><div class="top"><h2>Order ${esc(o.id.slice(0, 8).toUpperCase())}</h2><span class="sub">${esc(fmtDate(String(o.paid_at || o.created_at).slice(0, 10)))}${o.test_mode ? ' · test' : ''}</span></div>
          ${n ? `<div class="steps">Step ${n} of 4 · ${label}<div class="bar"><i style="width:${(n / 4 * 100).toFixed(2)}%"></i></div></div>` : `<div class="steps">${label}</div>`}
          ${(o.lines || []).map((l) => `<div class="sub">${l.qty} × ${esc(l.title)}${l.option ? ' · ' + esc(l.option) : ''}</div>`).join('')}</div>`; }).join('')}</div>`;
  },
};


// Cabinet walls (Ethan 12-25 21:10Z: same look as the main store on Apparel, Drinkware, Patches, Collections, every page).
// Built from real pieces of his approved store picture: carved banner, plank back wall with spotlight, posts, shelf boards.
const TEX = (n) => `${IMG}store/standin/tex-${n}.webp${V}`;
const HAS_PIC = new Set(['route66_tee','goat_tee','everest_glass','summit_set','summit_hoodie','summit_crystals','everest_topo','everest_print','everest_miniature','at_tee','at_print','at_marker_set','at_marker_springer','at_marker_maxpatch','at_marker_mcafee','at_marker_harpers','at_marker_greylock','at_marker_katahdin','at_marker_stand','trail_lantern','hiker_sign','route66_patches','route66_cap','route66_mug','route66_sign','world_globe','world_patch','eiffel_mini','moai_mini','brass_compass','world_postcards','sunrise_tee','sunrise_mug','sunrise_cap','mountain_mug','innerise_tumbler','innerise_hoodie','everest_patch','at_patch','goat_figure','flame_trophy','champion_mug']);
const carved = (text, href) => `<${href ? `a href="${href}"` : 'div'} class="carved" style="--tex:url(${TEX('banner')})"><span>${esc(text)}</span></${href ? 'a' : 'div'}>`;
const woodSign = (text, href, on) => `<a class="woodsign${on ? ' on' : ''}" href="${href}" style="--tex:url(${TEX('sign')})"><span>${esc(text)}</span></a>`;
// Real product photos stand at real size on shelves inside the cubby (Ethan 12-26 14:35Z), several of each like a real store.
const REAL = { summit_hoodie: 'hang', innerise_hoodie: 'hang', at_tee: 'hang', route66_tee: 'hang', goat_tee: 'hang',
  sunrise_tee: [1, 1], summit_set: [1, 1], innerise_tumbler: [3, 3], everest_glass: [3, 3], sunrise_cap: [2, 2], route66_cap: [2, 2],
  mountain_mug: [2, 2], route66_mug: [2, 2],
  sunrise_mug: [2, 2], everest_patch: [2, 2], at_patch: [2, 2], world_patch: [2, 2], route66_patches: [1, 1], at_print: 'one', everest_print: 'one',
  at_marker_springer: [3, 3], at_marker_maxpatch: [3, 3], at_marker_mcafee: [3, 3], at_marker_harpers: [3, 3], at_marker_greylock: [3, 3], at_marker_katahdin: [3, 3],
  at_marker_set: 'one', at_marker_stand: [1, 1], hiker_sign: [2, 2], route66_sign: [1, 1], trail_lantern: [2, 2], summit_crystals: [1, 1], everest_topo: [1, 1],
  world_globe: [1, 1], eiffel_mini: [2, 2], moai_mini: [2, 2], brass_compass: [2, 2], world_postcards: [1, 1],
  goat_figure: 'one', flame_trophy: [1, 1], champion_mug: [2, 2] };
const realCubby = (p) => { const k = REAL[p.id], src = `${IMG}trim/${mainSlot(p)}.webp${V}`, img = `<img src="${src}" alt="" loading="lazy" decoding="async">`;
  const inner = k === 'one' ? `<span class="srow solo">${img}</span>` : k === 'hang' ? `<span class="rod"></span><span class="hang"><span class="hwrap">${img}<span class="htag">${esc(minPriceLabel(p).replace(/^From\s*/, ''))}</span></span></span>`
    : `<span class="srow solo">${img}</span>`; // one of each, never repeated (Ethan 12-26 16:19Z)
  return `<a class="cubby rc" href="${link('?item=' + p.id)}" aria-label="${esc(p.title + ', ' + minPriceLabel(p))}">${inner}
    <span class="clabel"><b>${esc(p.title)}</b>${k === 'hang' ? '' : `<i>${esc(minPriceLabel(p))}</i>`}</span></a>`; };
const cubby = (p) => REAL[p.id] ? realCubby(p) : `<a class="cubby" href="${link('?item=' + p.id)}" aria-label="${esc(p.title + ', ' + minPriceLabel(p))}">
    <span class="cpic">${tile(p.tone, p.art({ w: 300 }), 'im', mainSlot(p))}</span>
    <span class="clabel"><b>${esc(p.title)}</b><i>${esc(minPriceLabel(p))}</i></span></a>`;
// Wide displays (Ethan 12-26 15:51Z: "it could be more displays"): a double-width bay where several different
// products stand side by side on one shelf, each with its own price tag. Size factor h keeps real proportions.
const DISPLAYS = [
  { ids: ['at_marker_springer', 'at_marker_maxpatch', 'at_marker_mcafee', 'at_marker_harpers', 'at_marker_greylock', 'at_marker_katahdin'] },
  { ids: ['world_globe', 'trail_lantern', 'summit_crystals', 'brass_compass'], h: { world_globe: 1, trail_lantern: 0.92, summit_crystals: 0.55, brass_compass: 0.5 } },
  { ids: ['eiffel_mini', 'moai_mini', 'route66_sign', 'hiker_sign'], h: { eiffel_mini: 1, moai_mini: 0.8, route66_sign: 0.55, hiker_sign: 0.7 } },
];
const bay = (items, d) => `<div class="cubby bay">${items.map((p) => `<a class="bi" style="--h:${(d.h && d.h[p.id]) || 1}" href="${link('?item=' + p.id)}" title="${esc(p.title)}" aria-label="${esc(p.title + ', ' + minPriceLabel(p))}">
    <img src="${IMG}trim/${mainSlot(p)}.webp${V}" alt="" loading="lazy" decoding="async"><span class="ptag">${esc(minPriceLabel(p))}</span></a>`).join('')}</div>`;
const cabinet = (list) => {
  const shown = list.filter((p) => HAS_PIC.has(p.id));
  const used = new Set(), cells = [], wait = []; let n = 0;
  const fits = () => n % PER() <= PER() - 2; // a bay never splits across rows
  const flush = () => { while (wait.length && fits()) { cells.push(wait.shift()); n += 2; } };
  for (const p of shown) {
    if (used.has(p.id)) continue;
    const d = DISPLAYS.find((x) => x.ids.includes(p.id));
    const items = d ? d.ids.map((id) => shown.find((q) => q.id === id)).filter((q) => q && REAL[q.id]) : [];
    if (d && items.length >= 3) { items.forEach((q) => used.add(q.id)); wait.push(bay(items, d)); }
    else { used.add(p.id); cells.push(cubby(p)); n++; }
    flush();
  }
  while (wait.length) { if (!fits()) { cells.push('<span class="cubby empty"></span>'); n++; } flush(); }
  return shown.length ? `<div class="cabinet real" style="--cubby:url(${IMG}store/cubby.webp${V})">${cells.join('')}${'<span class="cubby empty"></span>'.repeat((PER() - n % PER()) % PER())}</div>`
    : `<div class="carvednote">${carved('Coming soon')}</div>`;
};
// Patches & Stickers wall (Ethan 12-26 15:57Z idea picture): felt patch boards in wood frames, each patch with its own price tag.
const pinned = (p, cls = '') => `<a class="pin ${cls}" href="${link('?item=' + p.id)}" title="${esc(p.title)}" aria-label="${esc(p.title + ', ' + minPriceLabel(p))}">
    <img src="${IMG}trim/${mainSlot(p)}.webp${V}" alt="" loading="lazy" decoding="async"><span class="ptag">${cls ? `<b>${esc(p.title)}</b> ` : ''}${esc(minPriceLabel(p))}</span></a>`;
const BOARDS = [['Trails & Summits', ['everest_patch', 'at_patch', 'world_patch'], ''], ['Route 66', ['route66_patches'], 'wide']];
const patchWall = (list) => {
  const has = (id) => list.find((p) => p.id === id && REAL[p.id]);
  const boards = BOARDS.map(([name, ids, cls]) => [name, ids.map(has).filter(Boolean), cls]).filter((b) => b[1].length);
  if (!boards.length) return '';
  const used = new Set(boards.flatMap((b) => b[1].map((p) => p.id)));
  return { html: `<div class="patchwall">${boards.map(([name, items, cls]) => `<div class="pboard ${cls}"><div class="felt">
      <div class="pbtitle">${esc(name)}</div><div class="pins n${items.length}">${items.map((p) => pinned(p, cls)).join('')}</div></div></div>`).join('')}</div>`, used };
};
// Open shelf wall (Ethan 12-26 16:03Z idea picture): floating plank shelves on the store wall, grouped under small carved signs,
// each product standing at its real size with a name + price card on the shelf edge. Replaces the boxes on category pages.
const SECTIONS = [
  ['summit', 'Summit Collection', /^(everest_|summit_)/],
  ['trails', 'Trails & Routes', /^(at_|route66_|hiker_sign|trail_lantern|mountain_mug)/],
  ['world', 'Around the World', /^(world_|eiffel_|moai_|brass_compass)/],
  ['originals', 'InneRISE Originals', /./],
];
const SIZE = { sunrise_cap: 0.5, route66_cap: 0.5, sunrise_mug: 0.55, mountain_mug: 0.55, route66_mug: 0.55, champion_mug: 0.55, everest_glass: 0.55,
  innerise_tumbler: 0.75, summit_set: 0.62, sunrise_tee: 0.6, everest_patch: 0.45, at_patch: 0.45, world_patch: 0.45, route66_patches: 0.75,
  brass_compass: 0.45, summit_crystals: 0.5, trail_lantern: 0.85, hiker_sign: 0.7, route66_sign: 0.55, everest_topo: 0.5, at_marker_stand: 0.35,
  at_marker_set: 0.75, at_marker_springer: 0.75, at_marker_maxpatch: 0.75, at_marker_mcafee: 0.75, at_marker_harpers: 0.75, at_marker_greylock: 0.75, at_marker_katahdin: 0.75, world_postcards: 0.8, moai_mini: 0.8, flame_trophy: 0.75, goat_figure: 1, eiffel_mini: 1, world_globe: 0.9 };
const SBASE = () => (PER() === 2 ? 160 : 250);
const standing = (p) => `<a class="sitem" href="${link('?item=' + p.id)}" aria-label="${esc(p.title + ', ' + minPriceLabel(p))}">
    <span class="sim"><img style="height:${REAL[p.id] === 'hang' ? (PER() === 2 ? 170 : 240) : Math.round((SIZE[p.id] || 0.85) * SBASE())}px" src="${IMG}trim/${mainSlot(p)}.webp${V}" alt="" loading="lazy" decoding="async"></span>
    <span class="scard"><b>${esc(p.title)}</b><i>${esc(minPriceLabel(p))}</i></span></a>`;
const shelfWall = (list) => {
  const real = list.filter((p) => REAL[p.id]);
  if (!real.length) return `<div class="carvednote">${carved('Coming soon')}</div>`;
  const secs = SECTIONS.map(([k, name, re]) => [k, name, []]);
  for (const p of real) secs[SECTIONS.findIndex((s) => s[2].test(p.id))][2].push(p);
  const many = secs.filter((s) => s[2].length).length >= 3;
  const colsFor = (n) => (PER() === 2 ? 2 : !many ? 3 : n >= 5 ? 3 : 2);
  const rowH = Math.round(Math.max(...real.filter((p) => REAL[p.id] !== 'hang').map((p) => SIZE[p.id] || 0.85), 0.3) * SBASE()); // one shelf height per page keeps every shelf level
  return `<div class="shelfwall" style="--wall:url(${TEX('wall')})">${secs.filter((s) => s[2].length).map(([k, name, items]) => {
    const hang = items.filter((p) => REAL[p.id] === 'hang'), stand = items.filter((p) => REAL[p.id] !== 'hang');
    const per = colsFor(items.length);
    const cols = Math.min(per, Math.max(hang.length && Math.min(hang.length, per), stand.length && Math.min(stand.length, per), 1));
    const rows = [...chunk(hang, per).map((r) => ['hang', r]), ...chunk(stand, per).map((r) => ['stand', r])];
    return `<section class="ssec" style="--cols:${cols}"><div class="ssign" style="--tex:url(${TEX('sign')})"><span>${esc(name)}</span></div>
      ${rows.map(([kind, r]) => `<div class="srack ${kind}" style="height:${kind === 'hang' ? (PER() === 2 ? 220 : 300) : rowH}px">${kind === 'hang' ? '<span class="srod"></span>' : '<span class="splank"></span>'}${r.map(standing).join('')}</div>`).join('')}</section>`;
  }).join('')}</div>`;
};
// A department wall made from Ethan's own wall picture: the picture, with a click area over every product (like the main store).
// Desktop = the whole picture; phone = the same picture in full-width sections. Products not in the picture stay in Grid view.
const deptWallPage = (key, title, list, gridHref) => {
  const W = DEPT_WALLS[key], src = (b) => IMG + 'store/walls/' + b + '.webp';
  return `${backRow()}<div class="deskstore">${renderWall({ bg: src(W.bg), ratio: W.ratio, items: W.items, bare: true, tags: W.tags, narrow: W.narrow }, W.narrow ? '' : gridHref)}</div>
    <section class="phonestore">${W.phone.map((s) => renderWall({ bg: src(s.bg), ratio: s.ratio, items: s.items, bare: true, tags: W.tags }, '')).join('')}<a class="viewswitch phoneswitch" href="${gridHref}">Grid view</a></section>
`;
};

// ---- Shop All, built (Ethan 12-26 16:43Z): the look of his "Adventure Shop Showcase" picture, made of real parts:
// real plank wall, lamps, ivy, shelves and a clothes rack, with each product's own photo standing or hanging at real size.
// Every product appears once. Sizes are heights in px on a computer; the phone scales them down.
const SA = [
  { row: [{ k: 'rack', f: 1.2, items: [['summit_hoodie', 270], ['innerise_hoodie', 270], ['route66_tee', 245], ['at_tee', 245], ['goat_tee', 245]] },
          { k: 'frames', f: 0.8, items: [['everest_print', 250], ['at_print', 300]] }] },
  { row: [{ k: 'shelf', f: 0.3, items: [['sunrise_tee', 115], ['sunrise_cap', 95], ['route66_cap', 95]] },
          { k: 'shelf', f: 0.7, items: [['everest_glass', 105], ['summit_set', 112], ['sunrise_mug', 96], ['route66_mug', 100], ['mountain_mug', 100], ['innerise_tumbler', 140]] }] },
  { row: [{ k: 'shelf', f: 0.55, items: [['innerise_bottle', 190], ['sunrise_bottle_orange', 190], ['summit_bottle', 190], ['stainless_bottle', 190], ['trail_bottle', 180]] },
          { k: 'shelf', f: 0.45, items: [['goat_figure', 190], ['everest_topo', 120]] }] },
  { row: [{ k: 'shelf', f: 1, items: [['route66_sign', 150], ['world_globe', 170]] }, { k: 'shelf', f: 1, items: [['trail_lantern', 180], ['brass_compass', 105]] }, { k: 'shelf', f: 1, items: [['summit_crystals', 118], ['flame_trophy', 160]] }] },
  { row: [{ k: 'shelf', f: 0.4, items: [['trail_marker_set_5', 135]] }, { k: 'shelf', f: 0.27, items: [['eiffel_mini', 190], ['moai_mini', 150]] }, { k: 'shelf', f: 0.33, items: [['emoji_cool_hiker', 100], ['emoji_trail_buddy', 122], ['emoji_backpacker', 122]] }] },
  { band: 'Books & Trail Guides' },
  { row: [{ k: 'books', f: 1, img: 'books1' }, { k: 'books', f: 1, img: 'books2' }, { k: 'books', f: 1, img: 'books3' }] },
  { row: [{ k: 'books', f: 1, img: 'books4' }, { k: 'books', f: 1, img: 'books5' }, { k: 'shelf', f: 1, items: [['trail_park_maps', 130]] }] },
  { row: [{ k: 'board', f: 1, items: [['everest_patch', 120], ['at_patch', 120], ['world_patch', 130], ['route66_patches', 150], ['sticker_set', 140], ['keychains', 120]] }] },
];
const DECO = (n) => `${IMG}store/deco/${n}.webp${V}`;
const HANGER = `<svg class="hanger" viewBox="0 0 120 40" aria-hidden="true"><path d="M60 22V12a6 6 0 1 1 6-6" fill="none" stroke="#9A9A9A" stroke-width="2.6" stroke-linecap="round"/><path d="M8 36 60 20l52 16" fill="none" stroke="#7A4A26" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const saPhoto = (p) => `${IMG}trim/${mainSlot(p)}.webp${V}`;
const saItem = (k) => ([id, h]) => { const p = P(id); if (!p) return '';
  return `<a class="sa-it" href="${link('?item=' + p.id)}" style="--h:${h}" aria-label="${esc(p.title + ', ' + minPriceLabel(p))}">${k === 'rack' ? HANGER : ''}<img src="${saPhoto(p)}" alt="" decoding="async" onerror="this.onerror=null;this.src='${IMG}standin/${p.id}-1.webp${V}';this.classList.add('crop')"><span class="sa-tag"><b>${esc(p.title)}</b><i>${minPriceLabel(p)}</i></span></a>`; };
const saGroup = (g) => {
  const lamp = `<img class="sa-lamp" src="${DECO('lamp')}" alt=""><span class="sa-glow"></span>`;
  if (g.k === 'books') return `<div class="sa-g sa-books" style="--f:${g.f}"><img class="sa-bk" src="${DECO(g.img)}" alt="" loading="lazy"></div>`;
  const inner = g.items.map(saItem(g.k)).join('');
  if (g.k === 'rack') return `<div class="sa-g sa-rack" style="--f:${g.f}"><span class="sa-pipe"></span><div class="sa-row">${inner}</div></div>`;
  if (g.k === 'frames') return `<div class="sa-g sa-frames" style="--f:${g.f}">${lamp}<div class="sa-row">${inner}</div></div>`;
  if (g.k === 'board') return `<div class="sa-g sa-board" style="--f:${g.f}"><div class="sa-felt"><div class="sa-row">${inner}</div></div></div>`;
  return `<div class="sa-g sa-shelf${g.sign ? ' signed' : ''}" style="--f:${g.f}">${lamp}${g.sign ? `<div class="sa-sign">${woodSign(g.sign[0], g.sign[1])}</div>` : ''}<div class="sa-row">${inner}</div><span class="sa-plank" style="--plank:url(${DECO('shelf-plank')})"></span></div>`;
};
const shopAllPage = (signs, gridHref) => `${backRow()}<section class="cabpage sa" style="--wall:url(${DECO('wall-planks')})">
  <div class="band" style="--band:url(${IMG}store/standin/band-top.webp${V})"><h1 class="bandsign" style="--tex:url(${TEX('banner')})"><span>Shop All</span></h1></div>
  <div class="cabinner"><div class="signrow"><div class="woodsigns">${signs.map(([t, h, on]) => woodSign(t, h, on)).join('')}</div>${woodSign('Grid view', gridHref)}</div></div>
  <img class="sa-ivy l" src="${DECO('ivy_l')}" alt=""><img class="sa-ivy r" src="${DECO('ivy_r')}" alt="">
  ${SA.map((r) => r.band ? `<div class="band sa-band" style="--band:url(${IMG}store/standin/band-top.webp${V})"><h2 class="bandsign" style="--tex:url(${TEX('banner')})"><span>${esc(r.band)}</span></h2></div>`
    : `<div class="sa-line">${r.row.map(saGroup).join('')}</div>`).join('')}
</section>`;
// Collections (Ethan 12-26 16:51Z: not the same page as the Marketplace front): one lit shelf per collection on the
// same plank wall, its carved sign on top (opens the collection) and its own products on the shelf, each product once.
const SA_H = Object.fromEntries(SA.flatMap((r) => (r.row || []).flatMap((g) => g.items || [])));
// Collections (Ethan 12-27 16:06Z): his Collections storefront picture used whole, like the main store; a sign opens its
// department, a product opens its page. (The text list under it was removed: Ethan 12-27 16:12Z.)
const collectionsPage = () => deptWallPage('collections', 'Collections', [], '').replace('<a class="viewswitch phoneswitch" href="">Grid view</a>', '');

// ---- Earned by You (Ethan 12-26 16:59Z): built on his "Earned by You Achievement Gallery" picture. The member's name,
// the unlock-code box, every unlocked piece (opens a quick view, Add to bag) and the progress bars with their percentage
// are live on top of the picture. Desktop = the whole picture, phone = the same picture in sections.
const nf = (n) => Number(n).toLocaleString('en-US');
const earnedOv = (o) => {
  const st = `left:${o.at.x}%;top:${o.at.y}%;width:${o.at.w}%;height:${o.at.h}%`, fs = (px) => `font-size:${(px * o.fs).toFixed(3)}cqw`;
  const pr = S.progress[o.k], pct = pr && pr.total ? Math.max(0, Math.min(100, Math.round(pr.done / pr.total * 100))) : null;
  const who = firstName() ? firstName().split(' ')[0] : '';
  if (o.t === 'plate') return `<div class="eo eplate" style="${st};${fs(21)}"><span>${who ? esc(who) + '’s Achievement Collection' : 'Your Achievement Collection'}</span></div>`;
  if (o.t === 'code') return `<input class="eo ecode" style="${st};${fs(12)}" type="text" placeholder=" " aria-label="Unlock code" autocomplete="off">`;
  if (o.t === 'codebtn') return `<button class="eo ecodebtn" style="${st}" type="button" aria-label="Unlock"></button>`;
  if (o.t === 'codemsg') return `<p class="eo ecodemsg" style="${st};${fs(11.5)}" aria-live="polite"></p>`;
  if (o.t === 'spot') { const e = E(o.k); return e ? `<a class="eo espot" style="${st}" href="#" data-qed="${e.id}" aria-label="${esc(e.title + ', ' + money(e.price_cents))}"></a>` : ''; }
  if (o.t === 'price') { const e = E(o.k); return e ? `<div class="eo eprice${o.sz === 's' ? ' s' : ''}" style="${st}"><span>${money(o.p || e.price_cents).replace(/\.00$/, '')}</span></div>` : ''; }
  if (o.t === 'bar') return pct == null ? '' : `<div class="eo ebar" style="${st}" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>`;
  if (o.t === 'bartext') return pct == null ? '' : `<div class="eo ebartext" style="${st};${fs(11)}">${pct}% · ${nf(pr.done)} of ${nf(pr.total)} ${esc(pr.unit)}</div>`;
  return '';
};
const earnedPanel = (p) => `<section class="epanel${p.layout === 'half' ? ' half' : ''}" style="aspect-ratio:${p.ratio}"><img class="ebg" src="${IMG}store/walls/${p.bg}.webp${V}" alt="">${p.ov.map(earnedOv).join('')}</section>`;

// ===== Earned by You trophy room: built from pieces of Ethan's picture, filled per member (Ethan 12-26 17:11-17:12Z) =====
const RS = { v: null };
const roomState = () => {
  if (RS.v) return RS.v;
  if (API.isDemo()) { const d = DEMO_ROOM[q.get('member') === 'new' ? 'new' : 'big']; return (RS.v = { trophies: d.trophies, progress: d.progress, collected: new Set(d.collected) }); }
  return (RS.v = { trophies: S.trophies, progress: S.progress, collected: S.collected || new Set() });
};
const finished = (k, R) => R.trophies.some((t) => t.kind === 'adventure_finish' && t.key === k);
const roomEarned = (it, R) => { const r = it.requires;
  if (r.kind === 'adventure_finish_all') return r.keys.every((k) => finished(k, R));
  const l = API.earnedBy(r, R.trophies); return r.count ? l.length >= r.count : l.length > 0; };
const roomProg = (it, R) => {
  if (it.prog === 'seven_summits') { const n = SEVEN_SUMMITS.filter((k) => finished(k, R)).length; return { done: n, total: 7, unit: 'summits', derived: true }; }
  if (it.requires.count) { const n = API.earnedBy({ kind: 'challenge_place' }, R.trophies).length; return { done: Math.min(n, it.requires.count), total: it.requires.count, unit: 'Challenges', derived: true }; }
  return it.prog ? R.progress[it.prog] || null : null; };
const pctOf = (p) => p && p.total ? Math.max(0, Math.min(100, Math.round(p.done / p.total * 100))) : null;
const LOCKI = '<svg class="tlock" viewBox="0 0 12 14" aria-hidden="true"><path d="M3 6V4a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="1.5" y="6" width="9" height="7" rx="1.2" fill="currentColor"/></svg>';
function roomGroups(R) {
  const g = { unlocked: [], next: [], summit: [], trail: [], challenge: [] };
  const todo = [];
  for (const it of ROOM_ITEMS) {
    if (it.featured) continue;
    if (roomEarned(it, R)) (R.collected.has(it.id) ? g[it.sec] : g.unlocked).push(it);
    else todo.push(it);
  }
  // Your next adventures: ONLY what the member has started (Ethan 12-26 17:17Z: nothing shows until they start it).
  const going = todo.filter((it) => { const p = roomProg(it, R); return p && (!p.derived || p.done > 0); });
  g.next = going.sort((x, y) => (pctOf(roomProg(y, R)) ?? -1) - (pctOf(roomProg(x, R)) ?? -1));
  return g;
}
const roomCell = (it, where, R) => {
  const p = where === 'next' ? roomProg(it, R) : null, pct = pctOf(p);
  const status = where === 'next' ? `<span class="tgoal">${LOCKI}${esc(it.verb || 'Complete ' + it.goal.replace(/^the /, 'the '))}</span>${pct == null ? '' : `<span class="tbar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></span><span class="tbart">${pct}% · ${nf(p.done)} of ${nf(p.total)} ${esc(p.unit)}</span>`}`
    : `<span class="tunl">Unlocked</span>${where === 'unlocked' ? '' : '<span class="tcol">✓ Collected</span>'}`;
  return { img: `<a class="tslot${it.wide ? ' w2' : ''}" href="#" data-qed="${it.id}" style="--h:${it.h}${it.wide ? ';grid-column:span 2' : ''}" aria-label="${esc(it.title + ', ' + money(it.price_cents))}"><img src="${IMG}troom/${it.img}.webp${V}" alt="" loading="lazy" decoding="async"></a>`,
    lab: `<div class="tlab${where === 'next' ? ' nx' : ''}"${it.wide ? ' style="grid-column:span 2"' : ''}><div class="tl1"><b>${esc(it.title)}</b><span class="tp">${money(it.price_cents)}</span></div><div class="tl2">${status}</div></div>` };
};
const roomShelves = (list, where, per, R) => {
  const rows = []; let row = [], used = 0;
  for (const it of list) { const u = Math.min(it.wide || 1, per); if (used + u > per) { rows.push(row); row = []; used = 0; } row.push(it); used += u; }
  if (row.length) rows.push(row);
  return rows.map((r) => { const cells = r.map((it) => roomCell(it, where, R));
    return `<div class="tshelf ${where}" style="--n:${per}">${cells.map((c) => c.img).join('')}<span class="tboard" style="--board:url(${IMG}store/troom/board.webp${V})"><i style="--br:url(${IMG}store/troom/bracket.webp${V})"></i><i style="--br:url(${IMG}store/troom/bracket.webp${V})"></i></span>${cells.map((c) => c.lab).join('')}</div>`; }).join('');
};

// Featured Around the World globe (Ethan 12-26 17:23Z): only for members who joined or finished it; live, unlocks on completion.
const roomFeatured = (R) => {
  const it = ROOM_ITEMS.find((x) => x.featured); if (!it) return '';
  const done = roomEarned(it, R), p = roomProg(it, R); if (!done && !p) return '';
  const pc = done ? 100 : p && p.total ? Math.max(0, Math.min(100, p.done / p.total * 100)) : 0, pcs = (Math.floor(pc * 10) / 10).toFixed(pc >= 100 ? 0 : 1);
  const got = done ? (API.earnedBy(it.requires, R.trophies)[0] || {}) : null, who = firstName() || 'Alex Rivera', col = R.collected.has(it.id);
  const foot = !done ? `<p class="tflock">${LOCKI}Unlocks when you complete the adventure</p>`
    : col ? `<p class="tfok">✓ Collected</p>`
    : `<p class="tfok">Unlocked · engraved with ${esc(who)}${got.earned_on ? ', ' + esc(fmtDate(got.earned_on)) : ''}</p><a class="btn tfbuy" href="#" data-qed="${it.id}">Order · ${money(it.price_cents)}</a>`;
  return `<section class="tfeat"><div class="tfbox">
    <a class="tfglobe" href="#" data-qed="${it.id}" aria-label="${esc(it.title + ', ' + money(it.price_cents))}"><img src="${IMG}troom/${it.img}.webp${V}" alt=""></a>
    <span class="tfdiv" aria-hidden="true"></span>
    <div class="tfside"><img class="tfsign" src="${IMG}store/troom/featured-atw.webp${V}" alt="Featured: Around the World">
      <div class="tfpct">${pcs}%</div><div class="tfcomp">Complete</div>
      <span class="tfbar" role="progressbar" aria-valuenow="${Math.round(pc)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pc}%"></i></span>
      ${p && !done ? `<div class="tfsub">${nf(p.done)} of ${nf(p.total)} ${esc(p.unit)}</div>` : ''}${foot}</div></div>
    <span class="tboard tfboard" style="--board:url(${IMG}store/troom/board.webp${V})"></span></section>`;
};
const roomSign = (t) => `<h2 class="tsign" style="--sign:url(${IMG}store/troom/sign.webp${V})"><span>${esc(t)}</span></h2>`;
const roomBody = (R, phone) => { const g = roomGroups(R), per = { unlocked: phone ? 2 : 3, next: phone ? 3 : 6, summit: phone ? 2 : 3, trail: phone ? 2 : 3, challenge: phone ? 3 : 5 };
  return ROOM_SECTIONS.filter(([k]) => g[k].length).map(([k, t]) => `<section class="tsec">${roomSign(t)}${roomShelves(g[k], k, per[k], R)}</section>`).join(''); };
const trophyRoom = () => { RS.v = null; const R = roomState(); S.trophies = R.trophies;
  const who = firstName() ? firstName().split(' ')[0] : '';
  return `${backRow()}<div class="troom" style="--wall:url(${IMG}store/troom/wall.webp${V})">
    <img class="tdeco rope" src="${IMG}store/troom/rope.webp${V}" alt=""><img class="tdeco axe" src="${IMG}store/troom/axe.webp${V}" alt="">
    <div class="tcol0">
      <div class="thead"><img src="${IMG}store/troom/header.webp${V}" alt="">
        <h1 class="sr">Earned by You</h1>
        <div class="tplate"><span>${who ? esc(who) + '’s Achievement Collection' : 'Your Achievement Collection'}</span></div>
        <label class="tcodel" for="tcode">Have an unlock code?</label>
        <input id="tcode" class="tcode" type="text" placeholder="Enter code" autocomplete="off" maxlength="40">
        <button class="tcodebtn" type="button">Unlock</button></div>
      <p class="tcodemsg" aria-live="polite"></p>
      ${roomFeatured(R)}
      <div class="deskstore">${roomBody(R, false)}</div><div class="phonestore">${roomBody(R, true)}</div>
    </div></div>`; };
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('.tcodebtn'); if (!b) return;
  const v = document.getElementById('tcode')?.value.trim(), m = document.querySelector('.tcodemsg');
  if (!m) return; if (!v) { m.textContent = 'Type the code from your event or partner.'; return; }
  if (API.isDemo()) { m.textContent = 'Preview: codes are not checked here.'; return; }
  try { const r = await API.redeemCode(v); m.textContent = r.ok ? `Unlocked: ${E(r.product)?.title || 'your item'}. It's on your Unlocked shelf.` : r.reason === 'too_many_tries' ? 'Too many tries. Wait an hour and try again.' : "We couldn't find that code. Check it and try again.";
    if (r.ok) { S.trophies = await API.trophies(); render('achievements'); } } catch { m.textContent = "We couldn't check that code right now."; }
});
// Phone: the room cut into its shelves, each blown up the same amount, like the main store's phone cabinets (Ethan 12-26 22:01Z)
const ePiece = (p, c) => {
  const inP = (o) => { const cx = o.at.x + o.at.w / 2, cy = o.at.y + o.at.h / 2; return cx >= c.x && cx < c.x + c.w && cy >= c.y && cy < c.y + c.h; };
  const k = 100 / c.w;
  const ov = p.ov.filter(inP).map((o) => earnedOv({ ...o, fs: o.fs * k, at: { x: (o.at.x - c.x) * k, y: (o.at.y - c.y) / c.h * 100, w: o.at.w * k, h: o.at.h / c.h * 100 } })).join('');
  return `<section class="epanel epiece" style="--k:${k.toFixed(4)};aspect-ratio:${(c.w * 1191 / 100).toFixed(1)} / ${(c.h * 1538 / 100).toFixed(1)}"><img class="ebgp" src="${IMG}store/walls/${p.bg}.webp${V}" alt="" style="width:${(100 * k).toFixed(3)}%;left:${(-c.x * k).toFixed(3)}%;top:${(-c.y / c.h * 100).toFixed(3)}%">${ov}</section>`;
};
// Phone: like the main store's phone cabinets (Ethan 12-26 22:23Z) = tall cabinets side by side, each with its sign on top and items stacked down its shelves
const earnedPhone = (p) => `<div class="eroomphone">${p.phone.blocks.map((b) => b.full
  ? b.full.map((c) => ePiece(p, c)).join('')
  : `<div class="ecabrow${b.cabs.length === 1 ? ' one' : ''}" style="grid-template-columns:${(() => { const inv = b.cabs.map((cb) => 1 / [cb.sign, ...cb.cells].filter(Boolean).reduce((s, c) => s + (c.h * 1538) / (c.w * 1191), 0)), t = inv.reduce((x, y) => x + y, 0); return inv.map((v) => `calc(${(v / t).toFixed(5)} * (100% - ${(5.2 * b.cabs.length).toFixed(1)}vw) + 5.2vw)`).join(' '); })()}">${b.cabs.map((cb) => `<div class="ecab">${cb.sign ? `<div class="ecabsign">${ePiece(p, cb.sign)}</div>` : ''}${cb.cells.map((c) => ePiece(p, c)).join('')}</div>`).join('')}</div>`).join('')}</div>`;
const ecubCtx = () => { const R = roomState(); const nm = API.isDemo() && !firstName() ? 'Alex Rivera' : firstName();
  const tro = (it) => (R.trophies || []).find((t) => it.requires && t.key === it.requires.key);
  return { IMG, V, E, money, esc, name: nm, first: nm.split(' ')[0], groups: roomGroups(R), pct: (it) => pctOf(roomProg(it, R)), pct1: (it) => { const p = roomProg(it, R); return p && p.total ? Math.max(0, Math.min(100, p.done / p.total * 100)).toFixed(1).replace(/\.0$/, '') : null; },
    lock: (it) => it.verb || 'Complete ' + it.goal, date: (it) => { const t = tro(it); return t && t.earned_on ? 'Completed ' + fmtDate(t.earned_on) : ''; }, dpr: devicePixelRatio || 1 }; };
// Phone and app widths get the cubby room; computers show Ethan's trophy room picture (Ethan 12-27 17:59Z: "put it back").
function fillCubby() {
  const box = document.querySelector('.ecubroom'); if (!box) return;
  if (!(matchMedia('(max-width:820px)').matches || window.__ecubDesk)) { box.innerHTML = ''; return; }   // computers: trophy room (Ethan 12-27 17:59Z)
  box.innerHTML = ecubHTML(box.clientWidth || innerWidth, ecubCtx()); ecubFit(box);
  for (const im of box.querySelectorAll('img')) if (!im.complete) im.addEventListener('load', () => ecubFit(box), { once: true });
}
let ecubW = 0; addEventListener('resize', () => { const b = document.querySelector('.ecubroom'); if (b && Math.abs(b.clientWidth - ecubW) > 8) { ecubW = b.clientWidth; fillCubby(); } });
const earnedPage = () => `${backRow()}<div class="egallery">
  <div class="eroomdesk">${earnedPanel(EARNED_ROOM)}</div><div class="ecubroom"></div>
  ${API.isDemo() ? '' : ''}</div>`;
function edQuickView(id) {
  const e = E(id); if (!e) return;
  let dlg = document.getElementById('qv');
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'qv'; dlg.className = 'qv'; document.body.appendChild(dlg); dlg.addEventListener('click', (ev) => { if (ev.target === dlg) dlg.close(); }); }
  const ri = ROOM_ITEMS.find((x) => x.id === id), R = ri ? roomState() : null;
  const ts = ri ? (ri.requires.kind === 'adventure_finish_all' ? R.trophies.filter((t) => ri.requires.keys.includes(t.key)) : API.earnedBy(ri.requires, R.trophies)) : earnedFor(e);
  const ok = ri ? roomEarned(ri, R) : ts.length > 0, name = firstName() || 'Your name';
  if (ri && !e.how) { const p = pctOf(roomProg(ri, R)); e.how = (ri.verb || 'Complete ' + ri.goal) + ' to unlock it.' + (p == null ? '' : ` You're ${p}% of the way there.`); }
  dlg.innerHTML = `<div class="qvbox"><button class="qvx" type="button" aria-label="Close">✕</button>
    <div class="im qvimg${ri ? ' troomimg' : ''}">${(ri && ecubPiece(ri, ecubCtx())) || `<img src="${ri ? `${IMG}troom/${ri.img}.webp${V}` : `${IMG}standin/ed-${e.id}.webp${V}`}" alt="" style="width:100%;height:100%;object-fit:${ri ? 'contain' : 'cover'}">`}</div>
    <div class="qvcopy"><h2>${esc(e.title)}</h2><div class="price">${money(e.price_cents)}</div>
      <p>${ok ? (e.perState ? `${ts.length} Route 66 states unlocked. One patch for each state you've reached.` : `Personalized with ${esc(name)} and ${esc(fmtDate(ts[0].earned_on))}, from your InneRISE record.`) : esc(e.how)}</p>
      ${ok ? `<button class="btn full" type="button" id="qvadd">Add to bag</button>` : ''}
      <p class="note" id="qvmsg" aria-live="polite">${ok ? 'Unlocked · made to order' : 'Not unlocked yet'}</p>
      <div class="qvlinks"><button type="button" class="textlink qvclose">Continue shopping</button></div></div></div>`;
  dlg.querySelector('.qvx').onclick = dlg.querySelector('.qvclose').onclick = () => dlg.close();
  const add = dlg.querySelector('#qvadd');
  if (add) add.onclick = () => {
    if (e.perState) [...new Set(ts.map((t) => stopState(t.details?.stop)).filter(Boolean))].forEach((st) => API.bag.add({ sku: e.id, qty: 1, personalization: { state: st } }));
    else API.bag.add({ sku: e.id, qty: 1, personalization: { name: firstName() || 'Alex Rivera', date: ts[0]?.earned_on } });
    dlg.querySelector('#qvmsg').innerHTML = `Added to your bag. <a href="${link('?v=bag')}">View bag</a>`; };
  dlg.showModal(); { const q = dlg.querySelector(".ecq"); if (q) { ecubFit(q); q.querySelector("img").addEventListener("load", () => ecubFit(q), { once: true }); } }
}
document.addEventListener('click', (ev) => {
  const a = ev.target.closest('[data-qed]'); if (a) { ev.preventDefault(); edQuickView(a.dataset.qed); return; }
  const b = ev.target.closest('.ecodebtn'); if (b) { const box = b.closest('.epanel'), v = box.querySelector('.ecode')?.value.trim(), m = box.querySelector('.ecodemsg');
    if (m) m.textContent = !v ? 'Type the code from your event or partner.' : API.isDemo() ? 'Preview: codes are not checked here.' : "We couldn't find that code. Check it and try again."; }
});
const cabinetPage = ({ crumbs, title, signs, list, gridHref }) => `${backRow()}<section class="cabpage" style="--back:url(${TEX('back')})">
    <div class="band" style="--band:url(${IMG}store/standin/band-top.webp${V})"><h1 class="bandsign" style="--tex:url(${TEX('banner')})"><span>${esc(title)}</span></h1></div>
    <div class="cabinner">
      <div class="signrow">${signs && signs.length ? `<div class="woodsigns">${signs.map(([t, h, on]) => woodSign(t, h, on)).join('')}</div>` : '<span></span>'}${woodSign('Grid view', gridHref)}</div>
      ${cabinet(list)}</div></section>`;

// Shelves: products standing on wooden shelves, any number of rows, used on every wall of the store.
const PER = () => (matchMedia('(max-width: 820px)').matches ? 2 : 4);
const chunk = (l, n) => { const r = []; for (let k = 0; k < l.length; k += n) r.push(l.slice(k, k + n)); return r; };
const piece = (p) => `<a class="piece" href="${link('?item=' + p.id)}" aria-label="${esc(p.title + ' · ' + minPriceLabel(p))}">
  <div class="pic"><div class="art">${uniq(p.art({ w: 220 }))}</div><img src="${IMG}store/items/${p.id}.webp${V}" alt="" onerror="this.onerror=function(){this.remove()};this.src='${IMG}standin/${p.id}-1.webp${V}'" onload="this.parentNode.classList.add('has-photo')"></div>
  <span class="ptag">${esc(p.title)} · ${minPriceLabel(p)}</span></a>`;
const shelves = (list) => chunk(list, PER()).map((r) => `<div class="shelfrow" style="--n:${PER()}">${r.map(piece).join('')}</div>`).join('');
const WOOD = () => `--wood:url(${IMG}store/standin/wall-wood.webp${V});--shelf:url(${IMG}store/standin/shelf.png${V})`;

function seriesBlock(p) {
  const s = p.series && SERIES.find((x) => x.id === p.series); if (!s) return '';
  const all = [...s.pieces, s.stand, s.set].map(P).filter(Boolean);
  return `<div class="series"><b>${esc(s.title)}</b><span>${esc(s.blurb)}</span><div class="srow">${all.map((x) => `<a class="${x.id === p.id ? 'on' : ''}" href="${link('?item=' + x.id)}">${tile(x.tone, x.art({ w: 90 }), 'im', mainSlot(x))}<small>${esc(x.title.replace(/^Trail Marker: /, '').replace(/^AT Markers: /, ''))}</small></a>`).join('')}</div></div>`;
}

function lineInfo(l) {
  for (const p of PRODUCTS) { const o = p.options.find((x) => x.sku === l.sku);
    if (o) return { pid: p.id, cat: p.cat || p.type, title: p.title, price: o.price_cents, tone: p.tone, art: p.art({ w: 110 }), slot: p.colors && l.personalization?.color ? `${p.id}-${slug(l.personalization.color)}-1` : p.id + '-1', sub: [o.label, l.personalization?.color].filter(Boolean).join(' · ') }; }
  const e = E(l.sku);
  if (e) { const base = P(e.of); return { pid: e.of, cat: P(e.of)?.cat || P(e.of)?.type, title: e.title, price: e.price_cents, tone: base.tone, slot: e.perState ? `${e.id}-${slug(l.personalization?.state || 'IL')}` : e.id + '-1', extra: e.perState ? '' : engrave(e, l.personalization?.name, l.personalization?.date), art: e.perState ? e.art({ w: 110, state: l.personalization?.state }) : e.art({ w: 110, name: l.personalization?.name, date: l.personalization?.date }),
    sub: [l.personalization?.name, l.personalization?.state && STATES66.find((x) => x[0] === l.personalization.state)?.[1]].filter(Boolean).join(' · ') }; }
  return null;
}

function shopnav(active) {
  const n = API.bag.get().reduce((a, l) => a + l.qty, 0);
  const items = [['all', 'Shop all', '?c=all'], ['apparel', 'Apparel', '?c=all&type=apparel'], ['drinkware', 'Drinkware', '?c=all&type=drinkware'], ['patches', 'Patches', '?c=all&type=patches'], ['stores', 'Collections', '?v=collections'], ['ach', 'Earned by You', '?v=achievements']];
  return `<nav class="shopnav" aria-label="Shop"><div class="wrapx"><a class="brand" href="${link('./')}">MARKETPLACE</a>
    <div class="cats">${items.map(([k, nm, h]) => `<a href="${h.includes('#') ? link('./') + '#collections' : link(h)}" class="${active === k ? 'on' : ''}">${nm}</a>`).join('')}</div>
    <div class="tools"><a href="${link('?c=all&focus=1')}" aria-label="Search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></a><a href="${link('?v=orders')}">Orders</a><a href="${link('?v=bag')}">Bag${n ? `<span class="count">${n}</span>` : ''}</a></div></div></nav>`;
}

function wire(view) {
  if (view === 'collection') { const f = document.getElementById('search');
    f?.addEventListener('submit', (ev) => { ev.preventDefault(); const p = new URLSearchParams(location.search); const t = f.q.value.trim(); t ? p.set('q', t) : p.delete('q'); p.set('c', 'all'); p.delete('focus'); location.search = p.toString(); });
    if (q.get('focus')) f?.q.focus(); }
  if (view === 'item') {
    const p = P(q.get('item')); if (!p) return; let sku = p.options[p.options.length > 1 ? 1 : 0].sku, color = p.colors?.[0][0], n = 1;
    el.querySelectorAll('[data-sku]').forEach((b) => b.addEventListener('click', () => { el.querySelectorAll('[data-sku]').forEach((x) => x.classList.toggle('on', x === b)); sku = b.dataset.sku;
      document.getElementById('price').textContent = money(p.options.find((o) => o.sku === sku).price_cents); }));
    el.querySelectorAll('[data-color]').forEach((b) => b.addEventListener('click', () => { el.querySelectorAll('[data-color]').forEach((x) => x.classList.toggle('on', x === b)); color = b.dataset.color; document.getElementById('colorname').textContent = color; setMain(`${p.id}-${slug(color)}-1`); }));
    const setMain = (slot) => { const m = el.querySelector('.pdp .main'); m.classList.remove('has-photo'); m.querySelector('img')?.remove();
      const im = new Image(); im.alt = ''; im.onload = () => m.classList.add('has-photo'); im.onerror = () => im.remove(); im.src = IMG + slot + '.webp' + V; m.appendChild(im); };
    el.querySelectorAll('[data-th]').forEach((b) => b.addEventListener('click', () => setMain(b.dataset.th === '1' ? mainSlot(p) : p.id + '-' + b.dataset.th)));
    const ns = document.getElementById('n');
    document.getElementById('minus').addEventListener('click', () => { n = Math.max(1, n - 1); ns.textContent = n; });
    document.getElementById('plus').addEventListener('click', () => { n = Math.min(20, n + 1); ns.textContent = n; });
    document.getElementById('add').addEventListener('click', () => { API.bag.add({ sku, qty: n, personalization: color ? { color } : {} }); render('item'); document.getElementById('added').innerHTML = `Added to your bag. <a href="${link('?v=bag')}">View bag</a>`; });
  }
  if (view === 'achievements') el.querySelectorAll('[data-ed]').forEach((b) => b.addEventListener('click', () => {
    const e = E(b.dataset.ed), ts = earnedFor(e);
    if (e.perState) [...new Set(ts.map((t) => stopState(t.details?.stop)).filter(Boolean))].forEach((st) => API.bag.add({ sku: e.id, qty: 1, personalization: { state: st } }));
    else API.bag.add({ sku: e.id, qty: 1, personalization: { name: firstName() || 'Alex Rivera', date: ts[0]?.earned_on } });
    render('achievements'); document.getElementById('added').innerHTML = `Added to your bag. <a href="${link('?v=bag')}">View bag</a>`; }));
  if (view === 'bag') {
    el.querySelectorAll('[data-inc],[data-dec],[data-rm]').forEach((b) => b.addEventListener('click', () => {
      const lines = API.bag.get(), i = Number(b.dataset.inc ?? b.dataset.dec ?? b.dataset.rm);
      if (b.dataset.rm != null) lines[i].qty = 0; else lines[i].qty = Math.min(20, lines[i].qty + (b.dataset.inc != null ? 1 : -1));
      API.bag.set(lines.filter((l) => l.qty > 0)); render('bag'); }));
    // computer: keep the receipt on the clipboard; a long order scrolls its item lines (Ethan 12-27 18:59Z scene)
    window.__bagFit = () => { const rc = el.querySelector('.bag3 .receipt'), sc = el.querySelector('.b3scene'), it = rc && rc.querySelector('.rc-items');
      if (!it) return; it.style.maxHeight = ''; rc.querySelector('.rc-more')?.remove(); if (matchMedia('(max-width:820px)').matches) return;
      let over = rc.getBoundingClientRect().bottom - (sc.getBoundingClientRect().top + sc.offsetWidth * 862 / 1452);
      if (over <= 0) return;
      const more = document.createElement('button'); more.type = 'button'; more.className = 'rc-more'; it.after(more); more.textContent = '+ 9 more items ↓';
      over += more.offsetHeight; const room = it.offsetHeight - over, top = it.getBoundingClientRect().top;
      const starts = [...it.children].map((c, k) => [c, k]).filter(([c]) => c.classList.contains('rc-line'));
      let fit = 0, h = 0;
      starts.forEach(([c, k], n) => { const nxt = starts[n + 1] ? starts[n + 1][0] : null; const bot = (nxt ? nxt.getBoundingClientRect().top : it.getBoundingClientRect().top + it.scrollHeight) - top; if (bot <= room) { fit = n + 1; h = bot; } });
      fit = Math.max(1, fit); if (!h) h = Math.max(24, room);
      it.style.maxHeight = h + 'px'; const left = starts.length - fit;
      more.textContent = `+ ${left} more item${left === 1 ? '' : 's'} ↓`;
      more.onclick = () => it.scrollBy({ top: it.clientHeight, behavior: 'smooth' });
      it.onscroll = () => { more.style.visibility = it.scrollTop + it.clientHeight >= it.scrollHeight - 2 ? 'hidden' : 'visible'; }; };
    // Ethan 12-27 19:28Z: smaller tags whose string touches the product (measured from the picture's visible edge)
    // picture's real (non-transparent) right edge at the hook height, read once per picture
    const edgeOf = (im) => { if (im.__edge) return im.__edge; try { const W = 120, H = Math.max(1, Math.round(120 * im.naturalHeight / im.naturalWidth)), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data; let t = H, bt = 0; const rows = [];
        for (let y = 0; y < H; y++) { let rx = -1; for (let x = W - 1; x >= 0; x--) if (d[(y * W + x) * 4 + 3] > 40) { rx = x; break; } rows.push(rx); if (rx >= 0) { t = Math.min(t, y); bt = y; } }
        im.__edge = { W, H, rows, t, b: bt }; } catch (e) { im.__edge = null; } return im.__edge; };
    // Ethan 12-27 19:28Z: smaller tags whose string touches the product
    window.__tagHook = () => el.querySelectorAll('.b3item').forEach((item) => {
      const im = item.querySelector('.b3pic img'), tag = item.querySelector('.b3tag'); if (!im || !tag || !im.naturalWidth) return;
      item.style.minHeight = Math.ceil(tag.offsetHeight * 1.3) + 'px'; // small products: keep room for the whole tag on its shelf
      const ir = im.getBoundingClientRect(), r = item.getBoundingClientRect(), k = Math.min(ir.width / im.naturalWidth, ir.height / im.naturalHeight);
      const vw = im.naturalWidth * k, vh = im.naturalHeight * k, x0 = ir.left + (ir.width - vw) / 2 - r.left, y0 = ir.bottom - vh - r.top;
      const tw = tag.offsetWidth, th = tag.offsetHeight, e = edgeOf(im);
      let hookY = y0 + vh * 0.32, right = x0 + vw;
      if (e) { const ry = Math.round(e.t + (e.b - e.t) * 0.3); hookY = y0 + (ry / e.H) * vh; let rx = -1; for (let dy = 0; dy < 4 && rx < 0; dy++) rx = Math.max(e.rows[ry - dy] ?? -1, e.rows[ry + dy] ?? -1); if (rx >= 0) right = x0 + ((rx + 1) / e.W) * vw; }
      tag.style.left = Math.round(right - tw * 0.07) + 'px';
      tag.style.top = Math.round(Math.max(0, Math.min(hookY - th * 0.5, r.height - th))) + 'px';
    });
    el.querySelectorAll('.b3pic img').forEach((im) => im.complete ? 0 : im.addEventListener('load', () => window.__tagHook(), { once: true }));
    window.__tagHook(); if (!window.__tagHookOn) { window.__tagHookOn = true; addEventListener('resize', () => window.__tagHook && window.__tagHook()); }
    window.__bagFit(); if (!window.__bagFitOn) { window.__bagFitOn = true; addEventListener('resize', () => window.__bagFit && window.__bagFit()); }
    document.getElementById('checkout')?.addEventListener('click', async (ev) => {
      const msg = document.getElementById('msg');
      if (API.isDemo()) { msg.textContent = 'Preview: checkout is off and nothing can be charged.'; return; }
      ev.currentTarget.disabled = true; msg.textContent = 'Opening secure checkout…';
      const r = await API.checkout(API.bag.get());
      if (r.url) { location.href = r.url; return; }
      msg.textContent = r.message || "Checkout couldn't start. Nothing was charged."; ev.currentTarget.disabled = false;
    });
  }
}

// Quick view (Ethan 12-25 20:23Z): clicking a product on any wall opens it over the store, with Add to bag.
function quickView(id) {
  const p = P(id); if (!p) return false;
  let dlg = document.getElementById('qv');
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'qv'; dlg.className = 'qv'; document.body.appendChild(dlg);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); }
  const multi = p.options.length > 1; let sku = p.options[multi ? Math.min(1, p.options.length - 1) : 0].sku, n = 1;
  dlg.innerHTML = `<div class="qvbox"><button class="qvx" type="button" aria-label="Close">✕</button>
    ${tile(p.tone, p.art({ w: 360 }), 'im qvimg', mainSlot(p))}
    <div class="qvcopy"><h2>${esc(p.title)}</h2><div class="price" id="qvprice">${money(p.options.find((o) => o.sku === sku).price_cents)}</div><p>${esc(p.blurb)}</p>
      ${multi ? `<div class="choices">${p.options.map((o) => `<button type="button" class="${o.sku === sku ? 'on' : ''}" data-qsku="${o.sku}">${esc(o.label)}</button>`).join('')}</div>` : ''}
      <div class="qty"><button type="button" data-q="-1" aria-label="One fewer">−</button><span id="qvn">1</span><button type="button" data-q="1" aria-label="One more">+</button></div>
      <button class="btn full" type="button" id="qvadd">Add to bag</button>
      <p class="note" id="qvmsg" aria-live="polite">${p.avail === 'in_stock' ? 'In stock' : 'Made to order'} · ships in about ${p.lead} days</p>
      <div class="qvlinks"><button type="button" class="textlink qvclose">Continue shopping</button><a class="textlink" href="${link('?item=' + p.id)}">Full details</a></div></div></div>`;
  dlg.querySelector('.qvx').onclick = dlg.querySelector('.qvclose').onclick = () => dlg.close();
  dlg.querySelectorAll('[data-qsku]').forEach((b) => b.onclick = () => { sku = b.dataset.qsku; dlg.querySelectorAll('[data-qsku]').forEach((x) => x.classList.toggle('on', x === b)); dlg.querySelector('#qvprice').textContent = money(p.options.find((o) => o.sku === sku).price_cents); });
  dlg.querySelectorAll('[data-q]').forEach((b) => b.onclick = () => { n = Math.max(1, Math.min(20, n + Number(b.dataset.q))); dlg.querySelector('#qvn').textContent = n; });
  dlg.querySelector('#qvadd').onclick = () => { API.bag.add({ sku, qty: n, personalization: p.colors ? { color: p.colors[0][0] } : {} });
    dlg.querySelector('#qvmsg').innerHTML = `Added to your bag. <a href="${link('?v=bag')}">View bag</a>`;
    const c = document.querySelector('.shopnav .tools a[href*="v=bag"]'); if (c) c.innerHTML = 'Bag<span class="count">' + API.bag.get().reduce((s, l) => s + l.qty, 0) + '</span>'; };
  dlg.showModal(); return true;
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a.spot, a.piece, a.cubby, a.bi, a.pin, a.sitem, a.sa-it'); if (!a || e.metaKey || e.ctrlKey) return;
  const m = /[?&]item=([a-z0-9_]+)/.exec(a.getAttribute('href') || ''); if (m && quickView(m[1])) e.preventDefault();
});

let current = 'home';
async function render(v) {
  current = v;
  const active = v === 'collection' ? (q.get('type') || 'all') : v === 'achievements' ? 'ach' : v === 'store' || v === 'collections' ? 'stores' : v === 'item' ? (P(q.get('item')) ? typeOf(P(q.get('item'))) : '') : '';
  const body = v === 'orders' ? views.orders(S.me ? await API.myOrders().catch(() => []) : []) : views[v]();
  el.innerHTML = shopnav(active) + body + previewTag() + `<footer class="shopfoot"><div class="wrapx"><span>InneRISE Marketplace · Shortbus Design Group, LLC</span><span>Questions about an order? <a href="../support/index.html">Support</a></span></div></footer>`;
    if (v === 'achievements') fillCubby();
  wire(v);
  const hero = document.getElementById('hero');
  if (hero) { const wide = matchMedia('(min-width: 641px)').matches, im = new Image();
    im.onload = () => { hero.style.backgroundImage = `url(${im.src})`; hero.classList.add('has-photo'); };
    im.onerror = () => { hero.style.backgroundImage = 'url(../assets/world/alpine-awakening/landscape.webp)'; };
    im.src = IMG + (wide ? 'hero-desktop' : 'hero-phone') + '.webp' + V; }
}

async function main() {
  try {
    await API.start();
    S.me = await API.me();
    S.trophies = S.me ? await API.trophies() : [];
    S.progress = S.me ? await API.progress() : {};
    if (q.get('paid')) API.bag.clear();
    const v = q.get('item') ? 'item' : q.get('store') ? 'store' : q.get('c') ? 'collection' : (['achievements', 'bag', 'orders', 'collections'].includes(q.get('v')) ? q.get('v') : 'home');
    await render(v);
  } catch (e) { el.innerHTML = `<div class="wrapx"><div class="empty">The Marketplace couldn't load. ${esc(e.message)}</div></div>`; }
}
main();
