// The website's map viewer for the personal dashboard (Ethan 12-18 9:11 AM): the app's own map pages (iPhone 70.0 files in
// this folder) in a frame, opened only when someone taps a map, so nothing here slows the dashboard. Trail maps and 3D
// mountains use trailmap.html; Around the World uses explore.html (the globe). This file plays the app's part: it hands the
// page one MessagePort ("innerise-bridge-v1") and sends the same `show` message the app sends, from the same server numbers.
// No names other than first names, no ids, no health records cross into the page.
import { artUrl, adventureArt } from '../art.js';
import { packRoot, PACKS, atwShow, ATW_ROUTES, latitudeAt, chunkOrder } from './adventure-data.js?v=gw1230';

const MI = 1609.344;
let box = null, frame = null, port = null, current = null, lastFocus = null;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const send = (type, payload = {}) => { if (port) port.postMessage(JSON.stringify({ v: 1, type, id: `w${Date.now()}`, payload })); };

export const hasMap = (run) => !!run && !!(run.template_id || run.template?.id) && (isATW(run) || !!PACKS[templateId(run)]);
const templateId = (run) => run.template_id || run.template?.id;
const isATW = (run) => templateId(run) === 'around_the_world';

// Who is drawn, exactly as the app does it (AdventureMapPayload.participants): Solo = me; Shared Goal = one dot for the
// group; Side by Side and Compete = every member with their own numbers, first names only, each with their colour slot.
function participants(run, climb) {
  const miles = (v) => (climb ? climb(v) : Math.max(0, (Number(v) || 0) / MI));
  const mode = run.mode;
  if (mode === 'side_by_side' || mode === 'compete') {
    const list = (run.members || []).filter((m) => m && typeof m.name === 'string').map((m, i) => {
      const p = { id: m.me ? 'me' : `m${i}`, miles: miles(m.total), me: !!m.me };
      const first = String(m.name).split(' ')[0];
      if (!m.me && first) p.name = first.slice(0, 40);
      if (Number.isFinite(Number(m.slot))) p.slot = Number(m.slot);
      return p;
    });
    if (list.length) return list;
  }
  if (mode === 'shared_goal') return [{ id: 'group', miles: miles(run.total), me: true }];
  return [{ id: 'me', miles: miles(run.total), me: true }];
}

// The corner list on trail and mountain maps (Ethan 12-21 3:24 PM): each person's colour, first name and distance, the
// leader first. Colours are the map's own (my green, everyone else their slot colour, trailmap.js OTHER_COLORS).
const MY_COLOR = '#19F52D';
const OTHER_COLORS = ['#FF3D7F', '#2EC5FF', '#FFB020', '#FF2E2E', '#FF6A2B', '#FFE14D', '#FF8A80', '#00E5C8'];
function otherColor(p) {
  if (Number.isInteger(p.slot)) return OTHER_COLORS[((p.slot % OTHER_COLORS.length) + OTHER_COLORS.length) % OTHER_COLORS.length];
  const k = String(p.id ?? p.name ?? ''); let h = 0; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
  return OTHER_COLORS[h % OTHER_COLORS.length];
}
// Trail Tracker (Ethan 12-21 3:37 PM, look approved 3:42 PM): a slim race bar along the bottom of every trail and mountain
// map. The route's real ups and downs, each person's dot on that line in their map colour with first name and distance,
// your own dot a little bigger. Views: Everyone (default), Near Me, Entire route. Drag to slide, wheel or pinch to zoom.
// Tap a dot for that person's card; "View on Map" flies the map to them. Information plus real buttons only.
const TT_VIEWS = [['all', 'Everyone'], ['near', 'Near Me'], ['whole', 'Entire Trail']];
async function trackerProfile(pack, pr) {
  const m = pr?.route?.properties?.miles, e = pr?.route?.properties?.elevM;
  if (Array.isArray(m) && Array.isArray(e) && m.length > 1 && m.length === e.length) return { q: m.map(Number), h: e.map(Number), nps: true };
  try {   // trails whose pack has no heights: the website's own profile file (route miles, feet), when there is one
    const r = await fetch(new URL(`profiles/${pack.id}.json?v=tt1221k`, import.meta.url).href);
    if (r.ok) { const j = await r.json(); if (Array.isArray(j.q) && Array.isArray(j.ft) && j.q.length > 1) return { q: j.q.map(Number), h: j.ft.map((x) => x / 3.28084), a2n: Array.isArray(j.appToNps) && j.appToNps.length > 1 ? j.appToNps : null }; }
  } catch { /* none */ }
  return null;
}
function tracker(stage, run, ctx, pack, pr, prof, goTo) {
  const km = ctx.units === 'km', climbing = !!pr?.climb;
  const routeEnd = Array.isArray(pr?.route?.properties?.miles) ? Number(pr.route.properties.miles.at(-1)) : 0;
  const target = !climbing && Number(run.template?.target) > 0 ? Number(run.template.target) / MI : 0;
  const end = target || routeEnd || 0;                      // the race's length in the map's miles (the app's target first)
  const ppl = participants(run, pr?.climb).map((p) => {
    const m = (run.members || []).filter((x) => x && typeof x.name === 'string');
    let raw = p.id === 'group' || p.id === 'me' && !m.length ? Number(run.total) || 0 : Number((p.me ? m.find((x) => x.me) : m[Number(p.id.slice(1))])?.total) || 0;
    // a climb shows the height the dot stands at: never below the route's start (Base Camp) or above its top (12-21: the header said 10,236 ft while the dot sat at Base Camp)
    const ev = climbing ? pr?.route?.properties?.elevM : null;
    if (climbing && pr?.scaled) raw = Math.min(Math.max(raw, 0), pr.scaled);   // a mountain: the real feet climbed of the goal (12-29)
    else {
      if (climbing) raw += Number(pr?.climbStart) || 0;   // a climbing route: the height the dot stands at = its start + climbed
      if (ev?.length) raw = Math.min(Math.max(raw, Number(ev[0]) || 0), Number(ev.at(-1)) || raw);
    }
    return { ...p, raw, label: p.me ? (p.id === 'group' ? 'Together' : 'You') : (p.name || 'Friend'), color: p.me ? MY_COLOR : otherColor(p) };
  });
  const me = ppl.find((p) => p.me) || ppl[0];
  const fmt = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const amount = (raw) => climbing ? (km ? `${fmt(Math.round(raw), 0)} m` : `${fmt(Math.round(raw * 3.28084), 0)} ft`) : `${fmt(km ? raw / 1000 : raw / MI, 1)} ${km ? 'km' : 'mi'}`;
  const gapWords = (d) => climbing ? amount(Math.abs(d)) : `${fmt(Math.abs(km ? d / 1000 : d / MI), 1)} ${km ? 'kilometres' : 'miles'}`;
  // profile miles may be the official route's (NPS) while people are in app miles: stretch to the same length
  const pEnd = prof ? prof.q.at(-1) : 0, k = prof && end ? pEnd / end : 1;
  const toP = (m) => {   // app miles -> profile miles, through the verified checkpoint pairs when the file has them
    const t = prof?.a2n; if (!t) return m * k; if (m <= t[0][0]) return t[0][1];
    for (let i = 1; i < t.length; i++) if (m <= t[i][0]) return t[i - 1][1] + (m - t[i - 1][0]) / (t[i][0] - t[i - 1][0]) * (t[i][1] - t[i - 1][1]);
    return t.at(-1)[1] + (m - t.at(-1)[0]) * k;
  };
  const hAt = (mi) => {
    if (!prof) return 0; const x = toP(mi), q = prof.q; if (x <= q[0]) return prof.h[0]; if (x >= q.at(-1)) return prof.h.at(-1);
    let lo = 0, hi = q.length - 1; while (lo < hi - 1) { const c = (lo + hi) >> 1; if (q[c] <= x) lo = c; else hi = c; }
    const f = (x - q[lo]) / (q[hi] - q[lo] || 1); return prof.h[lo] + f * (prof.h[hi] - prof.h[lo]);
  };
  const el = document.createElement('section');
  el.className = 'trail-tracker'; el.setAttribute('aria-label', 'Trail Tracker');
  const st = climbing ? null : (run.template?.stops || []).filter((x) => x && x.name && Number(x.at) > me.raw).sort((a, b) => a.at - b.at)[0];
  const ofTxt = end ? `of ${climbing ? amount(pr?.scaled || Number(pr?.route?.properties?.elevM?.at(-1)) || 0) : `${fmt(km ? end * 1.609344 : end, 0)} ${km ? 'km' : 'mi'}`}` : '';
  el.innerHTML = `<div class="tt-head"><strong class="tt-mine">${amount(me.raw)}</strong><em class="tt-of">${ofTxt}</em>
    ${st ? `<em class="tt-next">Next: ${esc(st.name)}, ${amount(Number(st.at) - me.raw)}</em>` : ''}
    <div class="tt-views" role="group" aria-label="Trail Tracker view">${TT_VIEWS.map(([v, t]) =>
    `<button type="button" class="tt-view" data-tt="${v}" aria-pressed="${v === 'all'}">${t === 'Entire Trail' && climbing ? 'Whole Climb' : t}</button>`).join('')}</div></div>
    <div class="tt-plot"><svg class="tt-svg" aria-hidden="true"></svg><div class="tt-dots"></div></div><div class="tt-card" hidden></div>`;
  stage.append(el);
  const svg = el.querySelector('.tt-svg'), dots = el.querySelector('.tt-dots'), card = el.querySelector('.tt-card'), plot = el.querySelector('.tt-plot');
  let view = 'all', lo = 0, hi = Math.max(end, 1), pick = null;
  const fit = () => {
    const xs = ppl.map((p) => p.miles);
    // on your own there's no one to frame, so Everyone shows the whole trail (12-21: a 2-mile window drew WHW and Everest as a few straight pieces)
    if (view === 'whole' || !end || ppl.length < 2) { lo = 0; hi = end || Math.max(...xs, 1); return; }
    let a, b;
    if (view === 'near' && ppl.length > 1) {
      const sorted = [...ppl].sort((x, y) => x.miles - y.miles), i = sorted.indexOf(me);
      a = sorted[Math.max(0, i - 1)].miles; b = sorted[Math.min(sorted.length - 1, i + 1)].miles;
    } else { a = Math.min(...xs); b = Math.max(...xs); }
    const span = Math.max(b - a, Math.min(end, Math.max(2, end * 0.03))), pad = span * 0.14;
    lo = Math.max(0, a - pad); hi = Math.min(end, Math.max(lo + span + 2 * pad, b + pad)); if (hi - lo < 0.5) hi = Math.min(end, lo + 0.5);
  };
  const draw = () => {
    const W = plot.clientWidth, H = plot.clientHeight; if (!W || !H) return;
    const ROW = innerWidth <= 700 ? 16 : 18, top = 2 * ROW + 18, bot = view === 'whole' ? 26 : 24, P = 12, x = (mi) => P + (mi - lo) / (hi - lo) * (W - 2 * P);   // a little room at each end so an end dot is never cut in half
    const N = 160, pts = []; let mn = Infinity, mx = -Infinity;
    for (let i = 0; i <= N; i++) { const mi = lo + (hi - lo) * i / N, h = hAt(mi); pts.push([mi, h]); if (h < mn) mn = h; if (h > mx) mx = h; }
    if (!prof || mx - mn < 1) { mn -= 1; mx += 1; }
    const y = (h) => prof ? top + (1 - (h - mn) / (mx - mn)) * (H - top - bot) : (top + H - bot) / 2;
    const path = pts.map(([mi, h], i) => `${i ? 'L' : 'M'}${x(mi).toFixed(1)},${y(h).toFixed(1)}`).join('');
    const walked = pts.filter(([mi]) => mi <= me.miles);
    const wpath = walked.length > 1 ? walked.map(([mi, h], i) => `${i ? 'L' : 'M'}${x(mi).toFixed(1)},${y(h).toFixed(1)}`).join('') + `L${x(me.miles).toFixed(1)},${y(hAt(me.miles)).toFixed(1)}` : '';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<defs><linearGradient id="ttf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      <path d="${path}L${x(hi).toFixed(1)},${H}L${x(lo).toFixed(1)},${H}Z" fill="url(#ttf)"/><path d="${path}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/>
      ${wpath ? `<path d="${wpath}" fill="none" stroke="${MY_COLOR}" stroke-width="2.2" stroke-linecap="round"/>` : ''}`;
    // dots and labels: labels alternate above and below when they would touch
    const order = [...ppl].filter((p) => p.miles >= lo - 1e-9 && p.miles <= hi + 1e-9).sort((a, b) => a.miles - b.miles);
    // people too close together to name one by one share one name: "You and 3 others" (or the first name and others)
    const groups = [];
    for (const p of order) { const px = x(p.miles), g = groups.at(-1); if (g && px - g.x1 < 14) { g.list.push(p); g.x1 = px; } else groups.push({ list: [p], x0: px, x1: px }); }
    let labels = '';
    for (const g of groups) {
      const lead = g.list.find((p) => p.me) || g.list.at(-1), n = g.list.length - 1;
      const px = (g.x0 + g.x1) / 2, top0 = Math.min(...g.list.map((p) => y(hAt(p.miles)))) - 12, bot0 = Math.max(...g.list.map((p) => y(hAt(p.miles)))) + 12;
      const text = n ? `<b>${esc(lead.label)}</b> <i>and ${n} other${n > 1 ? 's' : ''}</i>` : `<b>${esc(lead.label)}</b> <i style="color:${lead.color}">${amount(lead.raw)}</i>`;
      const dy = Math.min(...g.list.map((p) => y(hAt(p.miles))));
      labels += `<span class="tt-lab" data-x="${px.toFixed(1)}" data-dot="${dy.toFixed(1)}" style="--c:${lead.color}"${lead.me ? ' data-me="1"' : ''}>${text}</span>`;
    }
    const ticks = view === 'whole' ? (() => {   // the route's own stops along the bottom, as many as fit without touching
      let last = -1e9, out = '';
      for (const s0 of [...(run.template?.stops || [])].filter((q) => q && q.name && Number(q.at) > 0).sort((a, b) => a.at - b.at)) {
        const mi = climbing ? null : Number(s0.at) / MI; if (mi == null || mi > hi) continue;
        const px = x(mi), w = 14 + 6.2 * String(s0.name).length; if (px - w / 2 < Math.max(0, last + 10) || px + w / 2 > W) continue;
        last = px + w / 2; out += `<span class="tt-stop" style="left:${px.toFixed(1)}px">${esc(s0.name)}</span>`;
      }
      return out; })() : '';
    dots.innerHTML = order.map((p) => `<button type="button" class="tt-dot${p.me ? ' is-me' : ''}${pick === p.id ? ' is-pick' : ''}" data-who="${esc(p.id)}" style="left:${x(p.miles).toFixed(1)}px;top:${y(hAt(p.miles)).toFixed(1)}px;--c:${p.color}" aria-label="${esc(p.label)}, ${amount(p.raw)}"></button>`).join('') + labels + ticks;
    // names: all on one row above the hills, a thin line down to each dot; a second row only where two would touch (Ethan 4:25 PM); mine placed first
    const labs = [...dots.querySelectorAll('.tt-lab')].sort((a, b) => (b.dataset.me ? 1 : 0) - (a.dataset.me ? 1 : 0) || a.dataset.x - b.dataset.x);
    const rows = [[], []], put = [];
    const first = [], later = [];   // fill the first row for everyone, then the second row, so no first-row line is missed
    for (const l of labs) { const wv = l.offsetWidth, left = Math.max(0, Math.min(W - wv, +l.dataset.x - wv / 2)); if (!rows[0].some(([b, c]) => left < c + 10 && left + wv > b - 10)) { rows[0].push([left, left + wv]); put.push({ l, r: 0, px: +l.dataset.x, left }); } else later.push(l); }
    for (const l of later) {
      const px = +l.dataset.x, wv = l.offsetWidth; let left = Math.max(0, Math.min(W - wv, px - wv / 2));
      const free = (r, a) => !rows[r].some(([b, c]) => a < c + 10 && a + wv > b - 10);
      // a second-row name must never sit across a first-row name's line: slide it aside, keeping its own line under it
      const clear = (a) => !put.some((q) => q.r === 0 && q.px > a - 6 && q.px < a + wv + 6);
      let r = -1;
      for (const a of [left, ...put.filter((q) => q.r === 0).flatMap((q) => [q.px - 7 - wv, q.px + 7])]) {
        if (a < 0 || a + wv > W || px < a + 4 || px > a + wv - 4) continue;
        if (free(1, a) && clear(a)) { r = 1; left = a; break; }
      }
      if (r < 0) { l.hidden = true; continue; }
      rows[r].push([left, left + wv]); put.push({ l, r, px, left });
    }
    for (const { l, r, px, left } of put) {
      const t = 2 + r * ROW; l.style.left = left + 'px'; l.style.top = t + 'px';
      const from = t + ROW - 3, to = +l.dataset.dot - 8;
      if (to > from) dots.insertAdjacentHTML('beforeend', `<span class="tt-stem" style="left:${px.toFixed(1)}px;top:${from.toFixed(1)}px;height:${(to - from).toFixed(1)}px;--c:${l.style.getPropertyValue('--c')}"></span>`);
    }
    const out = ppl.length - order.length;
    if (out > 0 && view !== 'whole') dots.insertAdjacentHTML('beforeend', `<span class="tt-more">${out} more off this view</span>`);
  };
  const showCard = (p) => {
    if (!p) { card.hidden = true; pick = null; draw(); return; }
    pick = p.id; const d = p.raw - me.raw;
    const rel = p.me ? (ppl.length > 1 ? `${ordinal(1 + ppl.filter((q) => q.raw > p.raw).length)} of ${ppl.length}` : '') : d > 0 ? `${gapWords(d)} ahead of you` : d < 0 ? `${gapWords(d)} behind you` : 'Level with you';
    card.innerHTML = `<div class="tt-card-who"><span class="tt-card-dot" style="--c:${p.color}"></span><span><b>${esc(p.label)}</b> · ${amount(p.raw)}</span></div>
      ${rel ? `<div class="tt-card-rel">${rel}</div>` : ''}${nextOf(p)}<div class="tt-card-btns"><button type="button" class="mv-chip" data-tt-go="${esc(p.id)}">View on Map</button><button type="button" class="mv-chip" data-tt-close>Close</button></div>`;
    card.hidden = false; draw();
  };
  const nextOf = (p) => {   // that person's next town or stop, and how far they are from it
    if (climbing) return '';
    const n = (run.template?.stops || []).filter((x) => x && x.name && Number(x.at) > p.raw).sort((a, b) => a.at - b.at)[0];
    return n ? `<div class="tt-card-rel tt-card-next">Next: ${esc(n.name)}, ${gapWords(Number(n.at) - p.raw)} away</div>` : '';
  };
  const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
  el.addEventListener('click', (e) => {
    const v = e.target.closest('[data-tt]'); if (v) { view = v.dataset.tt; el.querySelectorAll('[data-tt]').forEach((b) => b.setAttribute('aria-pressed', String(b === v))); fit(); draw(); return; }
    const g = e.target.closest('[data-tt-go]'); if (g) { const p = ppl.find((q) => q.id === g.dataset.ttGo); if (p) goTo(p.miles, el.offsetHeight + 24); return; }
    if (e.target.closest('[data-tt-close]')) { showCard(null); return; }
    const d = e.target.closest('.tt-dot'); if (d && !moved) { const p = ppl.find((q) => q.id === d.dataset.who); showCard(pick === p?.id ? null : p); }
  });
  // slide and zoom the race bar (drag, wheel, pinch); the map itself is untouched
  const ptrs = new Map(); let moved = false, start = null;
  const clamp = () => { const span = Math.min(hi - lo, end || hi); if (lo < 0) { lo = 0; hi = span; } if (end && hi > end) { hi = end; lo = Math.max(0, end - span); } };
  plot.addEventListener('pointerdown', (e) => { ptrs.set(e.pointerId, e.clientX); moved = false; start = { lo, hi, xs: [...ptrs.values()] }; });
  plot.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, e.clientX); const W = plot.clientWidth, xs = [...ptrs.values()];
    if (xs.length === 1 && start.xs.length === 1) { const dx = xs[0] - start.xs[0]; if (Math.abs(dx) > 4) moved = true; if (!moved) return; const sh = -dx / W * (start.hi - start.lo); lo = start.lo + sh; hi = start.hi + sh; }
    else if (xs.length === 2 && start.xs.length === 2) { moved = true; const f = Math.abs(start.xs[1] - start.xs[0]) / Math.max(20, Math.abs(xs[1] - xs[0])); const c = (start.lo + start.hi) / 2, span = Math.max(0.3, Math.min(end || 1e9, (start.hi - start.lo) * f)); lo = c - span / 2; hi = c + span / 2; }
    clamp(); draw();
  });
  const up = (e) => { ptrs.delete(e.pointerId); start = { lo, hi, xs: [...ptrs.values()] }; setTimeout(() => { if (!ptrs.size) moved = false; }, 0); };
  plot.addEventListener('pointerup', up); plot.addEventListener('pointercancel', up);
  plot.addEventListener('wheel', (e) => {
    e.preventDefault(); const W = plot.clientWidth, r = plot.getBoundingClientRect(), at = lo + (e.clientX - r.left) / W * (hi - lo);
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { const sh = e.deltaX / W * (hi - lo); lo += sh; hi += sh; }
    else { const f = Math.exp(e.deltaY * 0.0015), span = Math.max(0.3, Math.min(end || 1e9, (hi - lo) * f)); lo = at - (at - lo) / (hi - lo) * span; hi = lo + span; }
    clamp(); draw();
  }, { passive: false });
  new ResizeObserver(draw).observe(plot);
  fit(); draw();
}

// A climb (Everest): metres climbed become the route mile at that height, from the pack's own route profile.
// A climbing route (template kind "climbing", Dec 28, same as iPhone and Android): its numbers are metres climbed from the
// climb's own start, so the start's height (the route's top less the climb's target) is added first. Map placement only.
async function climbProfile(pack, template) {
  try {
    const man = await (await fetch(`${packRoot(pack.id)}${pack.id}/${pack.version}/manifest.json`)).json();
    const route = await (await fetch(`${packRoot(pack.id)}${pack.id}/${pack.version}/${man.route}`)).json();
    const m = route?.properties?.miles, e = route?.properties?.elevM;
    const chunks = man.detailChunks || [];
    if (!Array.isArray(m) || !Array.isArray(e) || m.length < 2 || m.length !== e.length) return { man, route, chunks, climb: null };
    const target = Number(template?.target);
    const climbStart = template?.kind === 'climbing' && target > 0 ? Math.max(0, Number(e[e.length - 1]) - target) : 0;
    // a mountain (Everest etc., Ethan 12-29 11:04 AM "We definitely should show progress"): the goal is spread from the route's
    // start (Base Camp) to its top, so the dot moves up with every flight climbed, not only once climbed > Base Camp's height
    const scaled = template?.kind !== 'climbing' && target > 0 ? target : 0;
    const climb = (v) => {
      const h = scaled ? Number(e[0]) + Math.min(Math.max(Number(v) || 0, 0), scaled) / scaled * (Number(e[e.length - 1]) - Number(e[0]))
        : (Number(v) || 0) + climbStart;
      if (!(h > e[0])) return m[0];
      if (h >= e[e.length - 1]) return m[m.length - 1];
      const i = e.findIndex((x) => x >= h);
      const rise = e[i] - e[i - 1];
      const f = rise > 0 ? (h - e[i - 1]) / rise : 1;
      return m[i - 1] + f * (m[i] - m[i - 1]);
    };
    return { man, route, chunks, climb, climbStart, scaled };
  } catch { return { man: null, route: null, chunks: [], climb: null }; }
}

// Checkpoints this browser already saw reached (the app keeps the same floor per adventure), so labels never disappear.
function seenStops(run, set) {
  const key = `innerise.map.reached.${run.id}`;
  try {
    const was = Number(localStorage.getItem(key)) || 0;
    if (Number.isInteger(set) && set > was && set <= 1000) localStorage.setItem(key, String(set));
    return Math.max(was, Number.isInteger(set) ? set : 0);
  } catch { return 0; }
}

function overlay(title) {
  if (!document.querySelector('link[data-mapview]')) {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = new URL('mapview.css?v=tt1221k', import.meta.url).href; l.dataset.mapview = '';
    document.head.append(l);
  }
  if (!box) {
    box = document.createElement('div');
    box.className = 'mapview';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    document.body.append(box);
    box.addEventListener('click', onClick);
    document.addEventListener('keydown', (e) => { if (!box.hidden && e.key === 'Escape' && !document.fullscreenElement) close(); });
    document.addEventListener('fullscreenchange', () => box && box.classList.toggle('is-full', !!document.fullscreenElement));
  }
  box.hidden = false;
  box.setAttribute('aria-label', `${title} map`);
  document.documentElement.classList.add('mapview-open');
  return box;
}

function onClick(e) {
  const b = e.target.closest('[data-map]');
  if (!b) return;
  const a = b.dataset.map;
  if (a === 'close') close();
  else if (a === 'full') { if (document.fullscreenElement) document.exitFullscreen?.(); else box.requestFullscreen?.().catch(() => {}); }
  else if (a === 'recenter') send('recenter');
  else if (a === 'whole') send('whole');
  else if (a.startsWith('light:')) {
    const preset = a.slice(6);
    box.querySelectorAll('[data-map^="light:"]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    send('setLighting', { preset });
  } else if (a.startsWith('route:')) {
    try { localStorage.setItem('innerise.atw.route', a.slice(6)); } catch { /* private browsing */ }
    if (current) open(current.run, current.ctx);
  }
}

export function close() {
  if (!box) return;
  if (document.fullscreenElement) document.exitFullscreen?.();
  send('pause');
  port?.close(); port = null;
  frame?.remove(); frame = null;   // the page and everything it downloaded are released
  box.hidden = true; box.innerHTML = '';
  document.documentElement.classList.remove('mapview-open');
  current = null;
  lastFocus?.focus?.();
}

const icon = {
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  recenter: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
  whole: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
};

// ctx: { units: 'mi'|'km', homeRegion: {code, name}|null, startPoint: (runId) => Promise<reply>, firstName }
export async function open(run, ctx = {}) {
  lastFocus = document.activeElement;
  current = { run, ctx };
  const title = run.title || run.template?.title || 'Adventure';
  const b = overlay(title);
  const atw = isATW(run);
  const routeId = (() => { try { return localStorage.getItem('innerise.atw.route') || 'classic'; } catch { return 'classic'; } })();
  // the adventure's own picture before its name, the same one as its card (Ethan 4:26 PM); none rather than another's
  const artName = run.template ? adventureArt(run.template) : null;
  const pic = artName && (atw || !['mountain-default', 'adventure-around_the_world'].includes(artName)) ? artUrl(artName) : null;
  const coarse = matchMedia('(pointer: coarse)').matches;
  b.innerHTML = `<div class="mapview-bar${pic ? ' has-pic' : ''}">${pic ? `<img class="mapview-pic" src="${esc(pic)}" alt="" decoding="async">` : ''}
      <div class="mapview-title"><h2>${esc(title)}</h2>${atw ? `<div class="mapview-routes" role="group" aria-label="Route">${ATW_ROUTES.map((r) =>
        `<button type="button" class="mv-chip" data-map="route:${r.id}" aria-pressed="${r.id === routeId}">${esc(r.name)}</button>`).join('')}</div>` : ''}</div>
      <div class="mapview-tools">
        ${atw ? `<div class="mv-seg" role="group" aria-label="Light">${['live', 'day', 'night'].map((p) =>
          `<button type="button" class="mv-chip" data-map="light:${p}" aria-pressed="${p === 'live'}">${p[0].toUpperCase() + p.slice(1)}</button>`).join('')}</div>` : ''}
        <button type="button" class="mv-btn" data-map="recenter" aria-label="Back to my place" title="Back to my place">${icon.recenter}</button>
        ${atw ? '' : `<button type="button" class="mv-btn" data-map="whole" aria-label="See the whole route" title="See the whole route">${icon.whole}</button>`}
        <button type="button" class="mv-btn" data-map="full" aria-label="Full screen" title="Full screen">${icon.full}</button>
        <button type="button" class="mv-btn" data-map="close" aria-label="Close map" title="Close (Esc)">${icon.close}</button>
      </div>
      <p class="mapview-hint">${coarse
      ? 'Drag to move. Pinch to zoom. <b>Turn all the way around:</b> twist two fingers. <b>Tilt:</b> slide two fingers up or down.'
      : 'Drag to move. Scroll to zoom. <b>Turn all the way around or tilt:</b> right-click and drag with a mouse (Mac or Windows), or on a Mac trackpad hold Control and drag. Esc closes.'}</p></div>
    <div class="mapview-stage${atw ? '' : ' is-trail'}"><div class="mapview-wait" role="status">Opening the map…</div></div>`;
  b.querySelector('[data-map="close"]').focus();

  port?.close(); frame?.remove();
  const stage = b.querySelector('.mapview-stage');
  const wait = stage.querySelector('.mapview-wait');
  frame = document.createElement('iframe');
  frame.className = 'mapview-frame';
  frame.title = `${title} map`;
  frame.setAttribute('referrerpolicy', 'no-referrer');
  frame.src = new URL(atw ? 'explore.html' : 'trailmap.html?v=clm1228', import.meta.url).href;
  stage.append(frame);

  const pack = atw ? null : PACKS[templateId(run)];
  const prep = pack ? climbProfile(pack, run.template) : Promise.resolve(null);
  const showP = atw ? atwShow(run, ctx, routeId).catch(() => null) : Promise.resolve(null);
  const loaded = new Promise((res) => frame.addEventListener('load', res, { once: true }));
  const myFrame = frame;
  const show = await showP;
  if (frame !== myFrame) return;   // closed or reopened meanwhile
  if (atw && !show) { wait.textContent = 'Your Around the World start isn\'t set yet. Set your Home Base in the InneRISE app, then open this map again.'; frame.remove(); frame = null; return; }
  await loaded;
  if (frame !== myFrame) return;
  // a flat map can't turn or tilt: say only what works there (Ethan 4:26 PM)
  if (!atw) prep.then((pr) => { if (pr?.man && !pr.man.elevation) { const h = b.querySelector('.mapview-hint'); if (h) h.textContent = coarse ? 'Drag to move. Pinch to zoom.' : 'Drag to move. Scroll to zoom. Esc closes.'; } });
  if (!atw) prep.then(async (pr) => {
    const prof = await trackerProfile(pack, pr);
    if (frame === myFrame && !stage.querySelector('.trail-tracker')) tracker(stage, run, ctx, pack, pr, prof, (miles, bottom) => { if (port) send('goTo', { miles, bottom }); });
  });

  // The close-up terrain, one regional part at a time, the one around this person first (the app's order), only after the
  // overview is on screen and only while the map stays open. The browser keeps parts it already downloaded.
  let queue = null;
  const nextChunk = () => { const c = queue?.shift(); if (c && port) send('detailChunk', { pack: { id: pack.id }, path: c.path }); };
  {
    const ch = new MessageChannel();
    port = ch.port1;
    port.onmessage = async (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      (window.__mapMessages ||= []).push(m.type === 'error' ? `error:${m.payload?.code}:${m.payload?.field || ''}` : m.type);   // test hook (headless checks)
      if (m.type === 'ready') {
        if (atw) send('show', { ...show, units: ctx.units === 'km' ? 'metric' : 'us', lighting: 'live', probe: false, insets: { top: 0, right: 0, bottom: 0, left: 0 } });
        else {
          const pr = await prep;
          const p = { pack, participants: participants(run, pr?.climb), view: 'me', units: ctx.units === 'km' ? 'km' : 'mi',
            insets: { top: 0, right: 0, bottom: innerWidth <= 700 ? 197 : 223, left: 0 } };   // above the Trail Tracker bar
          const reached = seenStops(run);
          if (reached > 0) p.reached = reached;
          send('show', p);
          // the bar's height changes between phone and computer sizes: keep the map's scale and names above it on resize
          {
            let small = innerWidth <= 700;
            addEventListener('resize', () => { const now = innerWidth <= 700; if (now === small || frame !== myFrame) return; small = now;
              p.insets = { ...p.insets, bottom: now ? 152 : 178 }; delete p.view; send('show', p); });
          }
        }
      } else if (m.type === 'shown' || m.type === 'camera' || (atw && (m.type === 'firstFrame' || m.type === 'perf'))) {
        wait.hidden = true;
        if (!atw && queue === null) {
          const pr = await prep;
          const me = participants(run, pr?.climb).find((x) => x.me);
          queue = chunkOrder(pr?.chunks, latitudeAt(pr?.route, me ? me.miles : 0));
          nextChunk();
        }
      } else if (m.type === 'discovered' && !atw) {
        seenStops(run, m.payload?.reached);
      } else if (m.type === 'detailShown' || (m.type === 'error' && m.payload?.code === 'detail_unavailable')) {
        nextChunk();
      } else if (m.type === 'progress') {
        wait.textContent = 'Opening the map…';
      } else if (m.type === 'fallback') {
        wait.hidden = false; wait.textContent = 'This browser can\'t show 3D maps. Try a recent Chrome, Safari, Edge or Firefox.';
      } else if (m.type === 'error' && (m.payload?.code === 'pack_unavailable' || m.payload?.code === 'handler_failed')) {
        wait.hidden = false; wait.textContent = 'The map couldn\'t load right now. Close it and try again.';
      }
    };
    frame.contentWindow.postMessage('innerise-bridge-v1', location.origin, [ch.port2]);
  }
}
