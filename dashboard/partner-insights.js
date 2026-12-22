// A partner's results (Ethan, 12-17 3:54 PM): what a business gets for its sponsorship, how many people it reaches and the
// difference it makes; and Boost My Challenge (featured placement, more places, more people, extra prizes, milestone rewards...).
//
// Today the server measures, per campaign and day: views, opens, claims, joins and redemptions (each person once a day),
// completions once a Challenge ends, codes given out and each redemption's time; small counts are hidden below the
// business's privacy floor and counts are rounded to 5 (074). Unique reach over time, repeat redeemers, the day-and-time map,
// redemptions by location, community totals, costs and boosts need server work first (see the audit, 12-17).
// So: in the private demo (?demo=woodland, ?demo=newberry) every page shows a full sample history, labelled as sample data;
// for a real business these pages say what they will show once that server work is approved, and Performance keeps showing
// what is measured today.
// Rules kept everywhere: unique people apart from total events; nobody counted twice; no one's health records or location;
// nothing below the privacy floor; never a made-up sale, customer or return (estimates only from numbers the business enters,
// and labelled as theirs); boosts never charge on their own, never promise participation or sales, and never change what
// people already joined, earned or were promised. Sample prices only: nothing is charged.

import { SAMPLE_PARTNERS, isSamplePartner } from './sample-partners.js';
import { DEMO } from './api.js?v=api1222a';

export const INSIGHT_SECTIONS = ['analytics', 'investment', 'impact', 'boost'];
export const INSIGHT_TITLES = { analytics: 'Analytics', investment: 'Investment & return', impact: 'Community impact', boost: 'Boost My Challenge' };
const ART = (n) => new URL(`../assets/app-art/${n}.webp`, import.meta.url).href;
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n, d = 0) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const money = (n, d = 0) => `$${fmt(n, d)}`;
const pct = (n, d = 0) => `${fmt(n * 100, d)}%`;
const FLOOR = 5;
// The privacy floor and rounding the server uses (074): under the floor shows as "fewer than 5", the rest rounded to 5.
const shown = (n) => (n < FLOOR ? 'Fewer than 5' : fmt(Math.round(n / 5) * 5));
const SAMPLE_TAG = '<span class="pi-sample">Sample data</span>';

export const hasInsights = (org) => !!org && DEMO && isSamplePartner(org.org_id);

// State kept in this tab -------------------------------------------------------------------------------------------
const ST = { busy: 'all', scale: {}, range: '30', from: '', to: '', boost: null, step: 'pick', bought: {}, costs: {}, open: null };
const scaleOf = (id) => ST.scale[id] || 2000;
let rerender = () => {};
// A change fires while its field is being left; draw again once that has finished.
let pending = false;
const later = () => { if (pending) return; pending = true; setTimeout(() => { pending = false; rerender(); }, 0); };
export function wireInsights(fn) {
  rerender = fn;
  if (wireInsights.done) return;
  wireInsights.done = true;
  try { Object.assign(ST.costs, JSON.parse(sessionStorage.getItem('innerise.pi.costs') || '{}')); } catch { /* private window */ }
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-pi]');
    if (!t) return;
    const [act, a, b] = t.dataset.pi.split(':');
    const org = t.closest('[data-pi-org]') && t.closest('[data-pi-org]').dataset.piOrg;
    if (act === 'scale') ST.scale[org] = Number(a);
    else if (act === 'range') ST.range = a;
    else if (act === 'busy') ST.busy = a;
    else if (act === 'boost') { ST.boost = { org, campaign: a, kind: b || null, opts: {} }; ST.step = b ? 'configure' : 'pick'; }
    else if (act === 'pick') { ST.boost.kind = a; ST.step = 'configure'; }
    else if (act === 'step') ST.step = a;
    else if (act === 'cancel') { ST.boost = null; ST.step = 'pick'; }
    else if (act === 'confirm') {
      const q = quote(ST.boost);
      (ST.bought[org] = ST.bought[org] || []).unshift({ ...ST.boost, ...q, at: Date.now(), id: `B${Date.now().toString(36).toUpperCase()}` });
      ST.step = 'done';
    } else if (act === 'opt') { ST.boost.opts[a] = b; }
    else if (act === 'toggle') { const o = ST.boost.opts; o[a] = o[a] ? '' : '1'; }
    else if (act === 'report') { window.print(); return; }
    else if (act === 'image') { downloadImage(org); return; }
    else return;
    e.preventDefault();
    rerender();
    if (act === 'boost' || act === 'pick' || act === 'step' || act === 'confirm') {
      const box = document.querySelector('.pi-flow');
      if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.matches('[data-pi-cost]')) {
      const org = t.closest('[data-pi-org]').dataset.piOrg;
      (ST.costs[org] = ST.costs[org] || {})[t.dataset.piCost] = t.value;
      try { sessionStorage.setItem('innerise.pi.costs', JSON.stringify(ST.costs)); } catch { /* private window */ }
      later();
    } else if (t.matches('[data-pi-date]')) { ST[t.dataset.piDate] = t.value; ST.range = 'custom'; later(); }
    else if (t.matches('[data-pi-select]')) { ST.boost.opts[t.dataset.piSelect] = t.value; later(); }
  });
}

// The sample history -----------------------------------------------------------------------------------------------
// A steady random stream per business and size, so the same numbers come back every time.
function rand(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const DAYS = 120;
const cache = new Map();
function model(orgId) {
  const n = scaleOf(orgId);
  const key = `${orgId}:${n}`;
  if (cache.has(key)) return cache.get(key);
  const p = SAMPLE_PARTNERS[orgId];
  const r = rand([...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7));
  const days = [];
  let joined = 0;
  let reach = 0;
  for (let i = 0; i < DAYS; i++) {
    const x = (i - 92) / 17; // still growing: an established partner whose campaigns keep finding people
    const s = 1 / (1 + Math.exp(-x));
    const target = Math.round(n * s);
    const wk = new Date(Date.now() - (DAYS - 1 - i) * 86400000).getDay();
    const lift = wk === 6 || wk === 0 ? 1.18 : 1;
    const newJoins = Math.max(0, Math.round((target - joined) * lift * (0.85 + r() * 0.3)));
    joined += newJoins;
    const newReach = Math.round(newJoins * (5.4 + r() * 1.6) + n * 0.004 * r());
    reach += newReach;
    const views = Math.round(newReach * (2.1 + r() * 0.5) + joined * 0.05);
    const opens = Math.round(views * (0.36 + r() * 0.06));
    const done = i > 40 ? Math.round(joined * 0.0085 * (0.7 + r() * 0.6)) : 0;
    const redeem = i > 44 ? Math.round(done * (0.62 + r() * 0.16) + joined * 0.001 * r()) : 0;
    days.push({ i, date: new Date(Date.now() - (DAYS - 1 - i) * 86400000), joins: newJoins, joined, reach: newReach, reachTotal: reach, views, opens, done, redeem });
  }
  const m = { p, n, days };
  cache.set(key, m);
  return m;
}
function windowDays(m) {
  if (ST.range === 'custom' && ST.from && ST.to) {
    const a = new Date(`${ST.from}T00:00:00`); const b = new Date(`${ST.to}T23:59:59`);
    return m.days.filter((d) => d.date >= a && d.date <= b);
  }
  const k = ST.range === '7' ? 7 : ST.range === '30' ? 30 : ST.range === '90' ? 90 : DAYS; // year to date and lifetime: since the first campaign
  return m.days.slice(-k);
}
function previousDays(m) {
  if (['ytd', 'life', 'custom'].includes(ST.range)) return null;
  const k = Number(ST.range);
  return m.days.slice(-2 * k, -k);
}
function totals(list, m) {
  if (!list || !list.length) return null;
  const sum = (k) => list.reduce((a, d) => a + d[k], 0);
  const last = list[list.length - 1];
  const reach = sum('reach');
  const done = sum('done');
  const earned = Math.round(done * 0.95);
  const redeemed = sum('redeem');
  const redeemers = Math.round(redeemed * 0.86);
  return { reach, views: sum('views'), opens: sum('opens'), joins: sum('joins'), participants: Math.round(last.joined * (list.length >= 30 ? 0.78 : 0.64)),
    done, earned, redeemed, redeemers, repeat: Math.round(redeemers * 0.21), rate: earned ? redeemed / earned : 0, joinedTotal: last.joined, n: m.n };
}
const RANGES = [['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['ytd', 'Year to date'], ['life', 'Lifetime']];

// Little pieces ----------------------------------------------------------------------------------------------------
function trend(now, before) {
  if (before == null || !before) return '<span class="pi-trend flat">No earlier period</span>';
  const ch = (now - before) / before;
  const up = ch >= 0;
  return `<span class="pi-trend ${up ? 'up' : 'down'}">${up ? '▲' : '▼'} ${pct(Math.abs(ch))} <em>vs previous ${esc(RANGES.find((r) => r[0] === ST.range)[1])}</em></span>`;
}
const art = (n, cls = 'pi-art') => `<img class="${cls}" src="${esc(ART(n))}" alt="" decoding="async">`;
function ring(fr, color, size = 84, label = '') {
  const r = (size - 10) / 2; const c = 2 * Math.PI * r; const f = Math.max(0, Math.min(1, fr));
  return `<span class="pi-ring" style="--s:${size}px"><svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="pi-ring-track"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="pi-ring-fill" style="stroke:${color};color:${color};stroke-dasharray:${c * f} ${c}"/></svg><b>${label || pct(f)}</b></span>`;
}
function stat(label, value, sub, color, artName, measured = true) {
  return `<div class="pi-stat" style="--c:${color}">${artName ? art(artName, 'pi-stat-art') : ''}<div class="pi-stat-text"><div class="pi-stat-label">${esc(label)}${measured ? '' : ' <span class="pi-flag" title="Needs server work before it can be measured">needs server work</span>'}</div>
    <div class="pi-stat-num">${value}</div>${sub || ''}</div></div>`;
}
function rangeBar(org) {
  return `<div class="pi-ranges" role="group" aria-label="Date range">${RANGES.map(([id, name]) => `<button type="button" class="pi-range${ST.range === id ? ' on' : ''}" data-pi="range:${id}" aria-pressed="${ST.range === id}">${name}</button>`).join('')}
    <label class="pi-custom${ST.range === 'custom' ? ' on' : ''}">Custom <input type="date" data-pi-date="from" value="${esc(ST.from)}" aria-label="From"> – <input type="date" data-pi-date="to" value="${esc(ST.to)}" aria-label="To"></label></div>`;
}
function scaleBar(org) {
  return `<div class="pi-scale" role="group" aria-label="Sample size">${SAMPLE_TAG}<span>Try it with</span>${[500, 2000, 10000].map((n) => `<button type="button" class="pi-range${scaleOf(org) === n ? ' on' : ''}" data-pi="scale:${n}" aria-pressed="${scaleOf(org) === n}">${fmt(n)} people</button>`).join('')}</div>`;
}
const head = (ctx, title, sub, org) => `${ctx.pageHead(title, sub)}<div class="pi-bar">${scaleBar(org)}</div>`;

// Charts: plain SVG, every point has its number on hover --------------------------------------------------------------
function lineChart(list, series) {
  const W = 760; const H = 240; const L = 48; const B = 26;
  const max = Math.max(1, ...series.flatMap((s) => list.map((d) => s.get(d))));
  const x = (i) => L + (i * (W - L - 10)) / Math.max(1, list.length - 1);
  const y = (v) => H - B - (v / max) * (H - B - 12);
  const grid = [0, 0.5, 1].map((g) => `<line x1="${L}" x2="${W - 10}" y1="${y(max * g)}" y2="${y(max * g)}" class="pi-grid"/><text x="${L - 8}" y="${y(max * g) + 4}" class="pi-axis" text-anchor="end">${fmt(max * g)}</text>`).join('');
  const lines = series.map((s) => {
    const pts = list.map((d, i) => `${x(i)},${y(s.get(d))}`).join(' ');
    const area = `M${x(0)},${H - B} L${pts.replace(/ /g, ' L')} L${x(list.length - 1)},${H - B} Z`;
    // Evenly spaced dots ending on the last day, never two crowded together
    const step = Math.max(1, Math.round(list.length / 24));
    const dots = list.map((d, i) => ((list.length - 1 - i) % step === 0)
      ? `<circle cx="${x(i)}" cy="${y(s.get(d))}" r="4" fill="${s.color}" class="pi-dot"><title>${esc(d.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))}: ${fmt(s.get(d))} ${esc(s.name.toLowerCase())}</title></circle>` : '').join('');
    return `<path d="${area}" fill="${s.color}" opacity="0.14"/><polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" class="pi-draw"/>${dots}`;
  }).join('');
  const labels = [0, Math.floor(list.length / 2), list.length - 1].map((i) => `<text x="${x(i)}" y="${H - 6}" class="pi-axis" text-anchor="${i === 0 ? 'start' : i === list.length - 1 ? 'end' : 'middle'}">${esc(list[i].date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))}</text>`).join('');
  return `<svg class="pi-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map((s) => s.name).join(' and '))} over time">${grid}${lines}${labels}</svg>
    <div class="pi-legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`;
}
function funnel(steps) {
  const top = steps[0].v || 1;
  // Plain text and a thin bar per step (Ethan 12-17 5:14 PM: nothing that isn't a button may look like one)
  return `<div class="pi-funnel">${steps.map((s, i) => `<div class="pi-fstep"><div class="pi-frow"><span class="pi-fname">${esc(s.name)}</span><b>${s.v < FLOOR ? 'Fewer than 5' : fmt(s.v)}</b></div>
    <span class="pi-bartrack"><span style="--w:${Math.max(2, (s.v / top) * 100)}%;--c:${s.c}"></span></span>
    <span class="pi-fpct">${i ? `${pct(s.v / (steps[i - 1].v || 1))} of the step before` : 'Unique people'}</span></div>`).join('')}</div>`;
}
function donut(parts) {
  const total = parts.reduce((a, p) => a + p.v, 0) || 1;
  let a0 = -Math.PI / 2;
  const R = 70; const r = 44; const C = 90;
  const arcs = parts.map((p) => {
    const a1 = a0 + (p.v / total) * Math.PI * 2;
    const big = a1 - a0 > Math.PI ? 1 : 0;
    const P = (a, rr) => `${C + rr * Math.cos(a)},${C + rr * Math.sin(a)}`;
    const d = `M${P(a0, R)} A${R},${R} 0 ${big} 1 ${P(a1, R)} L${P(a1, r)} A${r},${r} 0 ${big} 0 ${P(a0, r)} Z`;
    a0 = a1;
    return `<path d="${d}" fill="${p.c}"><title>${esc(p.name)}: ${pct(p.v / total)}</title></path>`;
  }).join('');
  return `<div class="pi-donut"><svg viewBox="0 0 180 180" role="img" aria-label="Challenge categories">${arcs}</svg>
    <ul>${parts.map((p) => `<li><i style="background:${p.c}"></i><span>${esc(p.name)}</span><b>${pct(p.v / total)}</b></li>`).join('')}</ul></div>`;
}
// Busiest times (replaces the day-by-hour grid, Ethan 12-17 5:14 PM): the three things a business acts on, then the shape of
// the day as one smooth curve (all week, weekdays or weekend), and the week as seven bars.
function busyData(orgId) {
  const r = rand(orgId.length * 977 + scaleOf(orgId));
  const lunch = SAMPLE_PARTNERS[orgId].name.includes('Grill');
  const hours = Array.from({ length: 15 }, (_, i) => i + 7);
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const v = days.map((d, di) => hours.map((h) => {
    const peak = lunch ? Math.exp(-((h - 12.3) ** 2) / 2) + 0.9 * Math.exp(-((h - 18.5) ** 2) / 3) : Math.exp(-((h - 9) ** 2) / 4) + 0.6 * Math.exp(-((h - 15) ** 2) / 5);
    return peak * (di >= 5 ? 1.35 : 1) * (0.85 + r() * 0.3);
  }));
  return { hours, days, v };
}
const hr = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
function busiest(orgId) {
  const { hours, days, v } = busyData(orgId);
  let top = [0, 0];
  v.forEach((row, d) => row.forEach((x, h) => { if (x > v[top[0]][top[1]]) top = [d, h]; }));
  const wk = hours.map((_, h) => v.slice(0, 5).reduce((a, row) => a + row[h], 0));
  const wkTop = wk.indexOf(Math.max(...wk));
  const dayTot = v.map((row) => row.reduce((a, x) => a + x, 0));
  const dayTop = dayTot.indexOf(Math.max(...dayTot));
  const all = hours.map((_, h) => v.reduce((a, row) => a + row[h], 0));
  const quiet = all.slice(0, 4).every((x) => x < Math.max(...all) * 0.25);
  const pick = ST.busy === 'wk' ? wk : ST.busy === 'we' ? hours.map((_, h) => v[5][h] + v[6][h]) : all;
  const max = Math.max(...pick);
  const W = 640, H = 190, L = 8, T = 30, B = 30;
  const x = (i) => L + (i / (hours.length - 1)) * (W - 2 * L);
  const y = (val) => T + (1 - val / max) * (H - T - B);
  const pts = pick.map((val, i) => [x(i), y(val)]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i += 1) {
    const [x0, y0] = pts[i - 1]; const [x1, y1] = pts[i]; const cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  const pk = pick.indexOf(max);
  const area = `${d} L${x(hours.length - 1)},${H - B} L${x(0)},${H - B} Z`;
  const ticks = [0, 3, 6, 9, 12, 14].map((i) => `<text x="${x(i)}" y="${H - 8}" class="pi-axis" text-anchor="${i === 0 ? 'start' : i === 14 ? 'end' : 'middle'}">${hr(hours[i])}</text>`).join('');
  const dmax = Math.max(...dayTot);
  const tabs = [['all', 'All week'], ['wk', 'Weekdays'], ['we', 'Weekend']].map(([k, n]) => `<button type="button" class="pi-range${ST.busy === k ? ' on' : ''}" data-pi="busy:${k}">${n}</button>`).join('');
  return `<div class="pi-busy">
    <div class="pi-busy-tops">
      <div class="pi-busy-top"><span class="pi-busy-k">Busiest hour</span><b>${days[top[0]]}, ${hr(hours[top[1]])}</b></div>
      <div class="pi-busy-top"><span class="pi-busy-k">Weekday rush</span><b>${hr(hours[wkTop])} to ${hr(hours[wkTop] + 1)}</b></div>
      <div class="pi-busy-top"><span class="pi-busy-k">Busiest day</span><b>${days[dayTop]}</b></div>
      ${quiet ? '<div class="pi-busy-top"><span class="pi-busy-k">Quiet time</span><b>Before 11 AM</b></div>' : ''}
    </div>
    <div class="pi-busy-main">
      <div class="pi-busy-curve"><div class="pi-busy-tabs">${tabs}</div>
        <svg viewBox="0 0 ${W} ${H}" class="pi-svg" role="img" aria-label="Rewards used through the day">
          <defs><linearGradient id="pi-busy-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5C542" stop-opacity="0.45"/><stop offset="1" stop-color="#F5C542" stop-opacity="0"/></linearGradient></defs>
          <path d="${area}" fill="url(#pi-busy-fill)"/>
          <path d="${d}" fill="none" stroke="#F5C542" stroke-width="3.5" stroke-linecap="round" style="filter:drop-shadow(0 0 6px rgba(245,197,66,.6))"/>
          <circle cx="${pts[pk][0]}" cy="${pts[pk][1]}" r="6.5" fill="#FFE59A" stroke="#F5C542" stroke-width="3"/>
          <text x="${pts[pk][0]}" y="${pts[pk][1] - 14}" class="pi-busy-peak" text-anchor="middle">Peak ${hr(hours[pk])}</text>
          ${ticks}
        </svg></div>
      <div class="pi-busy-week" aria-label="Rewards used by day">${days.map((n, i) => `<div class="pi-busy-day${i === dayTop ? ' top' : ''}"><span class="pi-busy-bar"><i style="--h:${((dayTot[i] / dmax) * 100).toFixed(0)}%"></i></span><span>${n.slice(0, 3)}</span></div>`).join('')}</div>
    </div></div>`;
}
function bars(rows, color) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return `<div class="pi-bars">${rows.map((r) => `<div class="pi-barrow"><span class="pi-barname">${esc(r.name)}</span><span class="pi-bartrack"><span style="--w:${(r.v / max) * 100}%;--c:${r.c || color}"></span></span><b>${r.v < FLOOR ? 'Fewer than 5' : esc(r.label || fmt(r.v))}</b></div>`).join('')}</div>`;
}

// Campaigns, with their sample state for rings and suggestions ------------------------------------------------------
function campaigns(orgId) {
  const m = model(orgId);
  const life = totals(m.days, m);
  return m.p.campaigns.map((c, i) => {
    const total = c.end - c.start;
    const elapsed = Math.max(0, Math.min(1, -c.start / total));
    const cap = Math.round(m.n * c.cap);
    const people = c.kind === 'sponsored_challenge' ? Math.round(life.joinedTotal * (i === 0 ? 0.62 : 0.38) * (c.cap > 1 ? 1 : c.cap * 1.6)) : Math.round(life.redeemed * (c.reward_type === 'offer' ? 0.55 : 0.45));
    const fill = Math.min(0.99, people / Math.max(1, cap));
    const done = Math.round(people * (c.kind === 'sponsored_challenge' ? 0.58 * elapsed + 0.08 : 0.68));
    const left = c.kind === 'sponsored_challenge' ? null : Math.max(0, cap - people);
    return { ...c, total, elapsed, cap, people, fill, done, left, daysLeft: c.end };
  });
}
const BOOSTS = [
  { id: 'featured', name: 'Featured placement', what: 'Your Challenge shown first in Discover and on the Challenges tab, in your area.', price: 79, days: 7, art: 'inspire-me', c: 'var(--c-act)' },
  { id: 'expand', name: 'Reach more places', what: 'Offer your Challenge to people in nearby cities, or across your state or region.', price: 59, days: 14, art: 'discover-globe', c: 'var(--c-info)', select: ['area', ['Nearby cities', 'The whole state', 'The whole region']] },
  { id: 'capacity', name: 'Room for more people', what: 'Raise the most people who can join. Everyone already in stays in, with the same terms.', price: 39, days: null, art: 'people-contacts', c: 'var(--c-grow)', select: ['more', ['+250 people', '+500 people', '+1,000 people']] },
  { id: 'winners', name: 'More prizes and winners', what: 'Add extra prizes for more people. Prizes already earned don\u2019t change.', price: 49, days: null, art: 'result-prize', c: 'var(--c-win)', select: ['winners', ['+10 winners', '+25 winners', '+50 winners']] },
  { id: 'milestones', name: 'Milestone rewards', what: 'A small reward when people reach a share of the goal, at the points you choose.', price: 69, days: null, art: 'badge-streak-21', c: 'var(--c-mile)', toggles: ['25%', '50%', '75%'] },
  { id: 'halfway', name: 'Halfway and finish-line rewards', what: 'A thank-you at the halfway point, and a bigger one at the finish line.', price: 59, days: null, art: 'result-leader', c: 'var(--c-mile)' },
  { id: 'stretch', name: 'Final stretch promotion', what: 'A message to everyone taking part when the last week starts, with your offer.', price: 29, days: 7, art: 'growth-calendar', c: 'var(--c-act)' },
  { id: 'extra', name: 'Extra reward opportunity', what: 'One more reward people can earn by doing a little more, on top of the original.', price: 45, days: 14, art: 'partners-offer', c: 'var(--c-win)' },
  { id: 'cosponsor', name: 'Co-sponsorship', what: 'Invite another business to sponsor with you and share the prizes and the credit.', price: 99, days: null, art: 'partners-store', c: 'var(--c-info)' },
  { id: 'branding', name: 'Enhanced branding', what: 'Your photo and colours on the Challenge page, its finish screen and its share card.', price: 49, days: null, art: 'protection-organizations', c: 'var(--c-info)' },
  { id: 'national', name: 'Regional and national promotion', what: 'Shown to InneRISE members across your region or the whole country.', price: 249, days: 14, art: 'adventure-across_america', c: 'var(--c-act)', select: ['level', ['Regional', 'National']] },
];
const boostById = (id) => BOOSTS.find((b) => b.id === id);
function quote(bst) {
  const b = boostById(bst.kind);
  const pick = bst.opts && b.select ? Math.max(0, b.select[1].indexOf(bst.opts[b.select[0]])) : 0;
  const tog = b.toggles ? Math.max(1, b.toggles.filter((t) => bst.opts[t]).length) : 1;
  const price = Math.round(b.price * (1 + pick * 0.8) * (b.toggles ? tog / 2 + 0.5 : 1));
  return { price, days: b.days };
}
// What the numbers suggest, from the campaign's own state; never pushy, never urgent unless it really is.
function suggestions(orgId) {
  const out = [];
  for (const c of campaigns(orgId)) {
    if (c.kind !== 'sponsored_challenge') {
      if (c.left != null && c.left / c.cap > 0.4 && c.elapsed > 0.5) out.push({ c, kind: 'extra', why: `${pct(c.left / c.cap)} of the rewards are still unclaimed`, tone: 'act' });
      continue;
    }
    if (c.fill >= 0.8) out.push({ c, kind: 'capacity', why: `${pct(c.fill)} full. The Challenge may fill up before it ends`, tone: 'act' });
    if (c.elapsed >= 0.4 && c.elapsed <= 0.65) out.push({ c, kind: 'halfway', why: 'It\u2019s at the halfway point. A thank-you here keeps people going', tone: 'mile' });
    if (c.elapsed >= 0.75) out.push({ c, kind: 'stretch', why: `${c.daysLeft} days left. The final stretch is when people decide to finish`, tone: 'act' });
    if (c.fill < 0.35 && c.elapsed > 0.2) out.push({ c, kind: 'featured', why: `${pct(c.fill)} full so far. More people could see it`, tone: 'info' });
    if (c.done > 20) out.push({ c, kind: 'milestones', why: `${shown(c.done)} people have passed a milestone`, tone: 'mile' });
  }
  return out.slice(0, 4);
}

// Pages ------------------------------------------------------------------------------------------------------------
export function insightsOverview(org, ctx) {
  const id = org.org_id;
  const m = model(id);
  const now = totals(windowDays(m), m);
  const before = totals(previousDays(m), m);
  const sug = suggestions(id);
  const cs = campaigns(id);
  const hero = `<section class="pi-hero pi-card" data-pi-org="${esc(id)}">
    <div class="pi-hero-text"><div class="pi-kicker">${esc(m.p.name)} · ${esc(m.p.city)}, ${esc(m.p.region)}</div>
      <h2 class="pi-hero-title">${shown(now.reach)} people reached</h2>
      <p class="pi-hero-sub">${shown(now.participants)} taking part · ${shown(now.redeemed)} rewards used at your locations · ${esc(RANGES.find((r) => r[0] === ST.range) ? RANGES.find((r) => r[0] === ST.range)[1].toLowerCase() : 'your dates')}</p>
      ${rangeBar(id)}</div>
    <div class="pi-hero-rings">${cs.filter((c) => c.kind === 'sponsored_challenge').map((c) => `<div class="pi-hero-ring">${ring(c.elapsed, 'var(--c-mile)', 92, `${Math.round(c.elapsed * 100)}%`)}<span>${esc(c.title)}</span><em>${c.daysLeft > 0 ? `${c.daysLeft} days left` : 'Finished'}</em></div>`).join('')}</div></section>`;
  const tiles = `<section class="pi-stats" data-pi-org="${esc(id)}">
    ${stat('Unique reach', shown(now.reach), trend(now.reach, before && before.reach), 'var(--c-info)', 'discover-globe', false)}
    ${stat('Views (each person once a day)', shown(now.views), trend(now.views, before && before.views), 'var(--c-info)', 'inspire-me')}
    ${stat('Participants', shown(now.participants), trend(now.participants, before && before.participants), 'var(--c-grow)', 'people-contacts')}
    ${stat('Completions', shown(now.done), trend(now.done, before && before.done), 'var(--c-mile)', 'result-leader')}
    ${stat('Rewards earned', shown(now.earned), trend(now.earned, before && before.earned), 'var(--c-win)', 'result-prize')}
    ${stat('Redemptions', shown(now.redeemed), trend(now.redeemed, before && before.redeemed), 'var(--c-win)', 'partners-redeem')}
    ${stat('Repeat redeemers', shown(now.repeat), trend(now.repeat, before && before.repeat), 'var(--c-grow)', 'growth-level', false)}
    ${stat('Redemption rate', pct(now.rate), '<span class="pi-trend flat">Rewards used ÷ rewards earned</span>', 'var(--c-grow)', 'growth-calendar')}</section>`;
  const sugHtml = sug.length ? `<section class="pi-section" data-pi-org="${esc(id)}"><div class="pi-sec-head"><h2 class="pi-h2">Opportunities</h2><span class="pi-note">From how your campaigns are doing. Nothing is bought without your OK.</span></div>
    <div class="pi-sugs">${sug.map((s) => { const b = boostById(s.kind); return `<article class="pi-sug pi-card tone-${s.tone}">${art(b.art, 'pi-sug-art')}<div><div class="pi-sug-why">${esc(s.why)}</div>
      <div class="pi-sug-title">${esc(b.name)} for ${esc(s.c.title)}</div><div class="pi-sug-what">${esc(b.what)}</div></div>
      <a class="pi-btn" href="${esc(ctx.sectionUrl('boost'))}" data-nav data-pi="boost:${esc(s.c.id)}:${esc(s.kind)}">See this boost</a></article>`; }).join('')}</div></section>` : '';
  const camps = `<section class="pi-section" data-pi-org="${esc(id)}"><div class="pi-sec-head"><h2 class="pi-h2">Your campaigns</h2><a class="pi-link" href="${esc(ctx.sectionUrl('analytics'))}" data-nav>Full analytics</a></div>
    <div class="pi-camps">${cs.map((c) => `<article class="pi-camp pi-card">${art(c.art, 'pi-camp-art')}<div class="pi-camp-text"><div class="pi-camp-kind">${c.kind === 'sponsored_challenge' ? 'Sponsored Challenge' : c.reward_type === 'offer' ? 'Offer' : 'Reward'}</div>
      <div class="pi-camp-title">${esc(c.title)}</div><div class="pi-camp-sub">${shown(c.people)} ${c.kind === 'sponsored_challenge' ? 'taking part' : 'claimed'} · ${shown(c.done)} ${c.kind === 'sponsored_challenge' ? 'finished' : 'redeemed'}</div></div>
      <div class="pi-ring-cap">${ring(c.fill, c.fill >= 0.8 ? 'var(--c-act)' : 'var(--c-grow)', 76)}<span>${c.kind === 'sponsored_challenge' ? 'of places taken' : 'of rewards claimed'}</span></div></article>`).join('')}</div></section>`;
  return `<div class="pi" data-pi-org="${esc(id)}"><div class="pi-bar">${scaleBar(id)}</div>${hero}${tiles}${sugHtml}${camps}</div>`;
}

function analytics(org, ctx) {
  const id = org.org_id;
  const m = model(id);
  const list = windowDays(m);
  const t = totals(list, m);
  if (!t) return `${head(ctx, 'Analytics', 'How your campaigns are doing.', id)}<p class="pi-note">No days in those dates.</p>`;
  const cs = campaigns(id);
  const cats = [{ name: 'Steps', v: 44, c: '#3FD69A' }, { name: 'Distance', v: 27, c: '#6CB6FF' }, { name: 'Screen-free time', v: 15, c: '#7C4DFF' }, { name: 'Elevation', v: 8, c: '#F5C542' }, { name: 'Habits', v: 6, c: '#FF9F45' }];
  const geo = [['Grand Traverse County', 0.41], ['Leelanau County', 0.18], ['Benzie County', 0.12], ['Kalkaska County', 0.08], ['Other areas (each under the privacy floor)', 0.21]];
  return `${head(ctx, 'Analytics', `${m.p.name}: who you reached, who joined and what they did.`, id)}
  <div class="pi" data-pi-org="${esc(id)}">${rangeBar(id)}
  <section class="pi-grid2">
    <article class="pi-card pi-panel pi-wide"><h3 class="pi-h3">Audience and participation growth</h3><p class="pi-note">People reached (unique, ${SAMPLE_TAG}) and people taking part, added up over the dates.</p>
      ${lineChart(list.map((d, i) => ({ ...d, reachRun: list.slice(0, i + 1).reduce((a, x) => a + x.reach, 0), partRun: list.slice(0, i + 1).reduce((a, x) => a + x.joins, 0) })),
        [{ name: 'People reached', color: '#6CB6FF', get: (d) => d.reachRun }, { name: 'People taking part', color: '#3FD69A', get: (d) => d.partRun }])}</article>
    <article class="pi-card pi-panel"><h3 class="pi-h3">From seeing to redeeming</h3><p class="pi-note">The people who first saw a campaign in these dates, and how far each got. Each person counted once.</p>
      ${(() => { const o = Math.round(t.reach * 0.41); const j = Math.round(o * 0.46); const f = Math.round(j * 0.55); const e = Math.round(f * 0.95); const r = Math.round(e * 0.72);
        return funnel([{ name: 'Reached', v: t.reach, c: '#6CB6FF' }, { name: 'Opened', v: o, c: '#5FA8F0' }, { name: 'Joined', v: j, c: '#3FD69A' }, { name: 'Finished', v: f, c: '#8C63FF' }, { name: 'Earned a reward', v: e, c: '#F5C542' }, { name: 'Redeemed', v: r, c: '#FF9F45' }]); })()}</article>
    <article class="pi-card pi-panel"><h3 class="pi-h3">Challenge categories</h3><p class="pi-note">What people did in your Challenges.</p>${donut(cats)}</article>
    <article class="pi-card pi-panel"><h3 class="pi-h3">Campaigns compared</h3><p class="pi-note">People taking part or using each one.</p>${bars(cs.map((c) => ({ name: c.title, v: c.people })), 'var(--c-grow)')}</article>
    <article class="pi-card pi-panel"><h3 class="pi-h3">Rewards compared</h3><p class="pi-note">Redemption rate: rewards used ÷ rewards earned.</p>${bars(cs.map((c, i) => { const r = 0.52 + ((i * 37) % 30) / 100; return { name: c.title, v: r * 100, label: pct(r), c: 'var(--c-win)' }; }), 'var(--c-win)')}</article>
    <article class="pi-card pi-panel pi-wide"><h3 class="pi-h3">Busiest times <span class="pi-flag">needs server work</span></h3><p class="pi-note">When rewards get used at your locations. Each redemption's time is recorded today; this summary needs a small new report.</p>${busiest(id)}</article>
    <article class="pi-card pi-panel"><h3 class="pi-h3">Where people take part <span class="pi-flag">needs server work</span></h3><p class="pi-note">By county, only above the privacy floor. Never anyone's location.</p>${bars(geo.map(([name, f]) => ({ name, v: Math.round(t.participants * f) })), 'var(--c-info)')}</article>
    <article class="pi-card pi-panel"><h3 class="pi-h3">Your locations compared <span class="pi-flag">needs server work</span></h3><p class="pi-note">Redemptions at each of your locations.</p>${bars(m.p.locations.map((l, i) => ({ name: l, v: Math.round(t.redeemed * (i ? 0.42 : 0.58)) })), 'var(--c-win)')}</article>
  </section></div>`;
}

function investment(org, ctx) {
  const id = org.org_id;
  const m = model(id);
  const life = totals(m.days, m);
  const c = ST.costs[id] || {};
  const bought = (ST.bought[id] || []).reduce((a, b) => a + b.price, 0);
  const fees = m.p.plan.monthly * m.p.plan.months;
  const rewardCost = Number(c.reward || 0);
  const fulfil = rewardCost * life.redeemed;
  const spend = fees + bought + fulfil;
  const avg = Number(c.check || 0); const tx = Number(c.tx || 0);
  const est = avg && tx ? avg * tx : 0;
  const input = (k, label, hint, val) => `<label class="pi-input"><span>${esc(label)}</span><span class="pi-input-row">$<input type="number" min="0" step="0.01" inputmode="decimal" data-pi-cost="${k}" value="${esc(val || '')}" placeholder="0.00"></span><em>${esc(hint)}</em></label>`;
  return `${head(ctx, 'Investment & return', `What ${m.p.name} has put in, and what it has measured so far. Lifetime.`, id)}
  <div class="pi" data-pi-org="${esc(id)}">
  <section class="pi-stats">
    ${stat('Partnership fees', money(fees), `<span class="pi-trend flat">${esc(m.p.plan.name)}: ${money(m.p.plan.monthly)} a month × ${m.p.plan.months}</span>`, 'var(--c-info)', 'org-billing', false)}
    ${stat('Boosts and campaign spend', money(bought), `<span class="pi-trend flat">${(ST.bought[id] || []).length} boosts (sample checkout)</span>`, 'var(--c-act)', 'inspire-me', false)}
    ${stat('Reward costs', rewardCost ? money(fulfil) : '—', `<span class="pi-trend flat">${rewardCost ? `${shown(life.redeemed)} used × ${money(rewardCost, 2)}` : 'Enter what one reward costs you'}</span>`, 'var(--c-win)', 'result-prize', false)}
    ${stat('Cost per participant', money(spend / Math.max(1, life.joinedTotal), 2), `<span class="pi-trend flat">${money(spend)} ÷ ${shown(life.joinedTotal)} people</span>`, 'var(--c-grow)', 'people-contacts')}
    ${stat('Cost per redemption', money(spend / Math.max(1, life.redeemed), 2), `<span class="pi-trend flat">${money(spend)} ÷ ${shown(life.redeemed)} redemptions</span>`, 'var(--c-grow)', 'partners-redeem')}
  </section>
  <section class="pi-grid2">
    <article class="pi-card pi-panel"><h3 class="pi-h3">Your own numbers</h3><p class="pi-note">Only you see these. They stay in this browser in the preview, and on your account once it's live.</p>
      ${input('reward', 'What one reward costs you', 'For example, the cost of a dessert or a bucket of range balls.', c.reward)}
      ${input('check', 'Average bill when someone uses a code', 'From your till, if you know it.', c.check)}
      <label class="pi-input"><span>Sales that included an InneRISE code</span><span class="pi-input-row"><input type="number" min="0" step="1" data-pi-cost="tx" value="${esc(c.tx || '')}" placeholder="0"></span><em>From your till or point-of-sale report.</em></label></article>
    <article class="pi-card pi-panel"><h3 class="pi-h3">Measured, and estimated</h3>
      <div class="pi-measure"><span class="pi-tag-m">Measured by InneRISE</span><ul><li>${shown(life.reach)} people reached</li><li>${shown(life.joinedTotal)} people took part</li><li>${shown(life.redeemed)} rewards used at your locations</li><li>${shown(life.repeat)} people used more than one</li></ul></div>
      <div class="pi-measure est"><span class="pi-tag-e">Your estimate</span>${est ? `<div class="pi-est">${money(est)}</div><p>${fmt(tx)} sales × ${money(avg, 2)} average bill, from the numbers you entered. InneRISE can't see your sales, so this is your figure, not a measured one.</p>`
        : '<p>Enter your average bill and the number of sales with a code to see an estimate. InneRISE never guesses your sales.</p>'}</div></article>
  </section></div>`;
}

function impactNumbers(id) {
  const m = model(id);
  const life = totals(m.days, m);
  const p = life.joinedTotal;
  return { p, steps: p * 214000, miles: p * 98, feet: p * 1480, screen: p * 9.4, done: life.done, stops: Math.round(p * 1.7) };
}
function impact(org, ctx) {
  const id = org.org_id;
  const m = model(id);
  const k = impactNumbers(id);
  const tile = (n, label, a, c) => `<div class="pi-imp pi-card" style="--c:${c}">${art(a, 'pi-imp-art')}<div class="pi-imp-num">${n}</div><div class="pi-imp-label">${esc(label)}</div></div>`;
  return `${head(ctx, 'Community impact', `What people did together in ${m.p.name}'s Challenges. Added up, never one person's record.`, id)}
  <div class="pi" data-pi-org="${esc(id)}">
  <section class="pi-report pi-card" id="pi-report">
    <div class="pi-report-head"><div><div class="pi-kicker">Community impact report · ${SAMPLE_TAG}</div><h2 class="pi-hero-title">${esc(m.p.name)} and ${fmt(k.p)} neighbours</h2>
      <p class="pi-hero-sub">Since the first campaign, ${new Date(Date.now() - 119 * 86400000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p></div>
      <div class="pi-report-actions"><button type="button" class="pi-btn" data-pi="report">Download PDF</button><button type="button" class="btn" data-pi="image">Download image to share</button></div></div>
    <div class="pi-imps">
      ${tile(fmt(k.steps / 1e6, 1) + 'M', 'steps walked', 'challenge-steps', 'var(--c-grow)')}
      ${tile(fmt(k.miles), 'miles covered', 'activity-walking', 'var(--c-info)')}
      ${tile(fmt(k.feet), 'feet climbed', 'mountain-default', 'var(--c-mile)')}
      ${tile(fmt(k.screen), 'screen-free hours', 'stat-phone-free-hours', 'var(--c-mile)')}
      ${tile(fmt(k.done), 'Challenges finished', 'result-leader', 'var(--c-win)')}
      ${tile(fmt(k.stops), 'destinations reached', 'adventure-around_the_world', 'var(--c-act)')}
    </div>
    <p class="pi-note">Counted only from activity people's phones and watches verified. Totals are above the privacy floor; nobody's own record is shown. <span class="pi-flag">needs server work</span></p>
  </section></div>`;
}
function downloadImage(orgId) {
  const m = model(orgId);
  const k = impactNumbers(orgId);
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 630;
  const g = cv.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 1200, 630); grd.addColorStop(0, '#1E2A3A'); grd.addColorStop(1, '#3A2A2A');
  g.fillStyle = grd; g.fillRect(0, 0, 1200, 630);
  g.fillStyle = '#FFB766'; g.font = '600 26px Inter, Arial'; g.fillText('COMMUNITY IMPACT · INNERISE', 60, 80);
  g.fillStyle = '#fff'; g.font = '700 54px Georgia, serif'; g.fillText(`${m.p.name} and ${fmt(k.p)} neighbours`, 60, 150);
  const rows = [[`${fmt(k.steps / 1e6, 1)}M`, 'steps walked', '#3FD69A'], [fmt(k.miles), 'miles covered', '#6CB6FF'], [fmt(k.feet), 'feet climbed', '#A98BFF'],
    [fmt(k.screen), 'screen-free hours', '#A98BFF'], [fmt(k.done), 'Challenges finished', '#F5C542'], [fmt(k.stops), 'destinations reached', '#FF9F45']];
  rows.forEach(([n, l, c], i) => { const x = 60 + (i % 3) * 370; const y = 270 + Math.floor(i / 3) * 170; g.fillStyle = c; g.font = '800 64px Inter, Arial'; g.fillText(n, x, y); g.fillStyle = '#E6ECF5'; g.font = '500 26px Inter, Arial'; g.fillText(l, x, y + 42); });
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = '500 20px Inter, Arial'; g.fillText('Sample data · private preview', 60, 600);
  const a = document.createElement('a'); a.download = `${m.p.name.replace(/\W+/g, '-')}-community-impact.png`; a.href = cv.toDataURL('image/png'); a.click();
}

function boost(org, ctx) {
  const id = org.org_id;
  const m = model(id);
  const cs = campaigns(id).filter((c) => c.kind === 'sponsored_challenge');
  const sug = suggestions(id);
  const flow = ST.boost && ST.boost.org === id ? boostFlow(id) : '';
  const bought = ST.bought[id] || [];
  return `${head(ctx, 'Boost My Challenge', 'Help a Challenge reach more people and keep them going. You choose, see the price, and confirm. Nothing is charged on its own.', id)}
  <div class="pi" data-pi-org="${esc(id)}">
  ${sug.length ? `<section class="pi-section"><div class="pi-sec-head"><h2 class="pi-h2">Suggested for you</h2><span class="pi-note">From how each Challenge is doing right now.</span></div>
    <div class="pi-sugs">${sug.map((s) => { const b = boostById(s.kind); return `<article class="pi-sug pi-card tone-${s.tone}">${art(b.art, 'pi-sug-art')}<div><div class="pi-sug-why">${esc(s.why)}</div><div class="pi-sug-title">${esc(b.name)} · ${esc(s.c.title)}</div><div class="pi-sug-what">${esc(b.what)}</div></div>
      <button type="button" class="pi-btn" data-pi="boost:${esc(s.c.id)}:${esc(s.kind)}">Preview</button></article>`; }).join('')}</div></section>` : ''}
  ${flow}
  <section class="pi-section"><div class="pi-sec-head"><h2 class="pi-h2">Your Challenges</h2></div>
    <div class="pi-camps">${cs.map((c) => `<article class="pi-camp pi-camp-act pi-card">${art(c.art, 'pi-camp-art')}<div class="pi-camp-text"><div class="pi-camp-kind">${c.daysLeft > 0 ? `${c.daysLeft} days left` : 'Finished'}</div><div class="pi-camp-title">${esc(c.title)}</div>
      <div class="pi-camp-sub">${shown(c.people)} of ${fmt(c.cap)} places taken · ${pct(c.elapsed)} of the way through</div></div>${ring(c.fill, c.fill >= 0.8 ? 'var(--c-act)' : 'var(--c-grow)', 76)}
      <button type="button" class="pi-btn" data-pi="boost:${esc(c.id)}">Boost</button></article>`).join('')}</div></section>
  ${bought.length ? `<section class="pi-section"><div class="pi-sec-head"><h2 class="pi-h2">Your boosts</h2><span class="pi-note">Each boost's own results. ${SAMPLE_TAG}</span></div>
    <div class="pi-boosts">${bought.map((b) => boostReport(id, b)).join('')}</div></section>` : ''}
  <section class="pi-section"><div class="pi-sec-head"><h2 class="pi-h2">All boosts</h2><span class="pi-note">Sample prices for the preview. Real prices aren't set.</span></div>
    <div class="pi-catalog">${BOOSTS.map((b) => `<article class="pi-opt pi-card" style="--c:${b.c}">${art(b.art, 'pi-opt-art')}<div class="pi-opt-name">${esc(b.name)}</div><div class="pi-opt-what">${esc(b.what)}</div>
      <div class="pi-opt-foot"><span>from <b>${money(b.price)}</b>${b.days ? ` · ${b.days} days` : ' · until the Challenge ends'}</span>${cs.length ? `<button type="button" class="pi-btn" data-pi="boost:${esc(cs[0].id)}:${b.id}">Choose</button>` : ''}</div></article>`).join('')}</div></section>
  </div>`;
}
function boostFlow(id) {
  const bst = ST.boost;
  const cs = campaigns(id);
  const c = cs.find((x) => x.id === bst.campaign) || cs[0];
  const steps = ['Choose', 'Set it up', 'Preview', 'Checkout'];
  const at = { pick: 0, configure: 1, preview: 2, checkout: 3, done: 4 }[ST.step];
  // A progress line, not buttons (Ethan 12-17 5:14 PM: only real buttons look like buttons)
  const bar = `<div class="pi-steps" aria-label="Step ${at + 1} of ${steps.length}: ${steps[at]}"><div class="pi-steps-text">Step ${at + 1} of ${steps.length} <span>·</span> ${steps[at]}</div>
    <div class="pi-steps-line">${steps.map((s, i) => `<i class="${i < at ? 'done' : i === at ? 'on' : ''}"></i>`).join('')}</div></div>`;
  let body = '';
  if (ST.step === 'pick') {
    body = `<p class="pi-note">Pick a boost for <b>${esc(c.title)}</b>.</p><div class="pi-catalog small">${BOOSTS.map((b) => `<button type="button" class="pi-opt pi-card pick" style="--c:${b.c}" data-pi="pick:${b.id}">${art(b.art, 'pi-opt-art')}<span class="pi-opt-name">${esc(b.name)}</span><span class="pi-opt-foot">from ${money(b.price)}</span></button>`).join('')}</div>`;
  } else {
    const b = boostById(bst.kind);
    const q = quote(bst);
    const opts = `${b.select ? `<label class="pi-input"><span>${esc({ area: 'Where', more: 'How many more', winners: 'How many more winners', level: 'How far' }[b.select[0]])}</span><select data-pi-select="${b.select[0]}">${b.select[1].map((o) => `<option${(bst.opts[b.select[0]] || b.select[1][0]) === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>` : ''}
      ${b.toggles ? `<div class="pi-input"><span>Reward people when they reach</span><div class="pi-toggles">${b.toggles.map((t) => `<button type="button" class="pi-toggle${bst.opts[t] ? ' on' : ''}" data-pi="toggle:${t}" aria-pressed="${!!bst.opts[t]}"><span class="pi-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>${t} of the goal</button>`).join('')}</div></div>` : ''}`;
    const summary = `<div class="pi-quote"><div><span>Boost</span><b>${esc(b.name)}</b></div><div><span>Challenge</span><b>${esc(c.title)}</b></div>
      <div><span>How long</span><b>${q.days ? `${q.days} days, from when you confirm` : 'Until the Challenge ends'}</b></div><div><span>Price</span><b class="pi-price-box"><b class="pi-price">${money(q.price)}</b><em>sample price</em></b></div></div>`;
    const keeps = `<ul class="pi-keeps"><li>Everyone already taking part keeps the same terms and rules.</li><li>Rewards people already earned don't change.</li><li>The competition stays fair: the same rules for everyone, old and new.</li><li>Who can take part (age, area, eligibility) stays the same, unless this boost is Reach more places.</li><li>A boost can't promise more people or more sales. Its results are measured and shown below.</li></ul>`;
    if (ST.step === 'configure') body = `<div class="pi-flow-grid"><div>${art(b.art, 'pi-flow-art')}<h3 class="pi-h3">${esc(b.name)}</h3><p>${esc(b.what)}</p>${opts}</div><div>${summary}<div class="pi-actions"><button type="button" class="btn" data-pi="cancel">Cancel</button><button type="button" class="pi-btn" data-pi="step:preview">Preview</button></div></div></div>`;
    if (ST.step === 'preview') body = `<div class="pi-flow-grid"><div><h3 class="pi-h3">What people will see</h3><div class="pi-preview pi-card"><span class="pi-preview-badge">${b.id === 'featured' || b.id === 'national' ? 'Featured' : b.id === 'branding' ? esc(SAMPLE_PARTNERS[id].name) : 'New'}</span>${art(c.art, 'pi-flow-art')}<div class="pi-camp-title">${esc(c.title)}</div><div class="pi-camp-sub">${esc(c.summary)}</div>
      ${b.id === 'milestones' ? `<div class="pi-preview-row">Rewards at ${esc(b.toggles.filter((t) => bst.opts[t]).join(', ') || '50%')} of the goal</div>` : ''}${b.select ? `<div class="pi-preview-row">${esc(bst.opts[b.select[0]] || b.select[1][0])}</div>` : ''}</div></div>
      <div><h3 class="pi-h3">Your boost</h3>${summary}<h3 class="pi-h3">What doesn't change</h3>${keeps}<div class="pi-actions"><button type="button" class="btn" data-pi="step:configure">Back</button><button type="button" class="pi-btn" data-pi="step:checkout">Continue to checkout</button></div></div></div>`;
    if (ST.step === 'checkout') body = `<div class="pi-flow-grid"><div><h3 class="pi-h3">Checkout</h3><div class="pi-demo-pay"><b>Sample checkout.</b> This is the private preview: no card is asked for and nothing is charged. Real prices and payments aren't set up.</div>${summary}</div>
      <div><h3 class="pi-h3">Confirm</h3><p>When you confirm, the boost starts${q.days ? ` and runs for ${q.days} days` : ' and runs until the Challenge ends'}. It never renews or charges again on its own.</p>${keeps}<div class="pi-actions"><button type="button" class="btn" data-pi="step:preview">Back</button><button type="button" class="pi-btn" data-pi="confirm">Confirm sample purchase · ${money(q.price)}</button></div></div></div>`;
    if (ST.step === 'done') body = `<div class="pi-done">${art('result-prize', 'pi-flow-art')}<div><h3 class="pi-h3">${esc(b.name)} is on</h3><p>${esc(c.title)} · sample purchase, nothing charged. Its own results are under Your boosts.</p></div><button type="button" class="btn" data-pi="cancel">Close</button></div>`;
  }
  return `<section class="pi-flow pi-card">${ST.step === 'done' ? '' : bar}${body}</section>`;
}
function boostReport(id, b) {
  const kind = boostById(b.kind);
  const c = campaigns(id).find((x) => x.id === b.campaign);
  const r = rand(b.at % 100000);
  const views = Math.round(scaleOf(id) * (0.8 + r()));
  const joins = Math.round(views * (0.06 + r() * 0.04));
  const redeemed = Math.round(joins * (0.3 + r() * 0.2));
  return `<article class="pi-boost pi-card" style="--c:${kind.c}">${art(kind.art, 'pi-opt-art')}<div class="pi-boost-text"><div class="pi-opt-name">${esc(kind.name)}</div><div class="pi-camp-sub">${esc(c ? c.title : '')} · started ${new Date(b.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${money(b.price)} (sample)</div></div>
    <div class="pi-boost-stats"><div><b>${shown(views)}</b><span>extra views <em>where measurable</em></span></div><div><b>${shown(joins)}</b><span>joined from it</span></div><div><b>${pct(joins / Math.max(1, views), 1)}</b><span>conversion</span></div><div><b>${shown(redeemed)}</b><span>rewards used</span></div><div><b>${money(b.price / Math.max(1, joins), 2)}</b><span>per person joined</span></div></div></article>`;
}

// For a real business: what each page will show, and what it needs first.
const NEEDS = {
  analytics: 'Growth charts, the steps from seeing to redeeming, categories, campaign and reward comparisons are built from what InneRISE measures today. The day-and-time map, areas and location comparisons need new server reports first.',
  investment: 'Partnership fees, campaign spend, reward costs and your own numbers need new places on the server to keep them. Until then, Performance shows what is measured.',
  impact: 'Community totals (steps, miles, feet climbed, screen-free hours, destinations) need a new server report that adds up everyone above your privacy floor.',
  boost: 'Boosts need their options, prices and payments set up, and each boost\u2019s own reporting. Prices aren\u2019t set yet.',
};
export function insightsPage(section, org, ctx) {
  if (!hasInsights(org)) {
    return `${ctx.pageHead(INSIGHT_TITLES[section], 'Coming to your dashboard.')}<section class="pi-card pi-panel"><h3 class="pi-h3">Not available yet</h3><p>${esc(NEEDS[section])}</p>
      <p><a class="pi-link" href="${esc(ctx.sectionUrl('performance'))}" data-nav>See Performance</a></p></section>`;
  }
  return { analytics, investment, impact, boost }[section](org, ctx);
}
export const analyticsFor = (org, ctx) => analytics(org, ctx);
