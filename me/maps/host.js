// The website's map viewer for the personal dashboard (Ethan 12-18 9:11 AM): the app's own map pages (iPhone 70.0 files in
// this folder) in a frame, opened only when someone taps a map, so nothing here slows the dashboard. Trail maps and 3D
// mountains use trailmap.html; Around the World uses explore.html (the globe). This file plays the app's part: it hands the
// page one MessagePort ("innerise-bridge-v1") and sends the same `show` message the app sends, from the same server numbers.
// No names other than first names, no ids, no health records cross into the page.
import { packRoot, PACKS, atwShow, ATW_ROUTES, latitudeAt, chunkOrder } from './adventure-data.js?v=maps1219';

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
function board(run, ctx, pr) {
  const km = ctx.units === 'km', mode = run.mode, climbing = !!pr?.climb;
  const miles = pr?.route?.properties?.miles, elev = pr?.route?.properties?.elevM;
  const end = Array.isArray(miles) && miles.length > 1 ? Number(miles[miles.length - 1]) : 0;
  const num = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const amount = (raw) => {
    const v = Math.max(0, Number(raw) || 0);
    if (climbing) return km ? `${num(Math.round(v), 0)} m` : `${num(Math.round(v * 3.28084), 0)} ft`;
    return `${num(km ? v / 1000 : v / MI, 1)} ${km ? 'km' : 'mi'}`;
  };
  // How far along the route (0-1): trail metres become route miles; a climb's height becomes its mile on the route.
  // The run's own target (what the app counts to, e.g. 2,198 mi on the Appalachian Trail) comes first; the drawn route's length is the fallback.
  const target = !climbing && Number(run.template?.target) > 0 ? Number(run.template.target) : 0;
  const frac = (raw) => {
    if (target) return Math.max(0, Math.min(1, (Number(raw) || 0) / target));
    if (!(end > 0)) return null;
    const at = climbing ? pr.climb(Number(raw) || 0) : (Number(raw) || 0) / MI;
    return Math.max(0, Math.min(1, at / end));
  };
  let goal = '';
  if (climbing && Array.isArray(elev) && elev.length) { const top = Number(elev[elev.length - 1]); goal = `of ${km ? num(Math.round(top), 0) + ' m' : num(Math.round(top * 3.28084), 0) + ' ft'}`; }
  else if (target) goal = `of ${num(km ? target / 1000 : target / MI, 0)} ${km ? 'km' : 'mi'}`;
  else if (end > 0) goal = `of ${num(km ? end * 1.609344 : end, 0)} ${km ? 'km' : 'mi'}`;
  let rows;
  if ((mode === 'side_by_side' || mode === 'compete') && (run.members || []).some((m) => m && typeof m.name === 'string')) {
    rows = run.members.filter((m) => m && typeof m.name === 'string').map((m, i) => {
      const p = { id: m.me ? 'me' : `m${i}`, name: String(m.name).split(' ')[0].slice(0, 40), slot: Number.isFinite(Number(m.slot)) ? Number(m.slot) : undefined };
      return { name: m.me ? 'You' : p.name, color: m.me ? MY_COLOR : otherColor(p), raw: Number(m.total) || 0, me: !!m.me };
    });
  } else {
    rows = [{ name: mode === 'shared_goal' ? 'Together' : 'You', color: MY_COLOR, raw: Number(run.total) || 0, me: true }];
  }
  rows.sort((a, b) => b.raw - a.raw);
  const mine = rows.find((r) => r.me) || rows[0];
  const stops = (run.template?.stops || []).filter((x) => x && x.name && Number.isFinite(Number(x.at))).sort((a, b) => a.at - b.at);
  const nx = stops.find((x) => Number(x.at) > (Number(mine.raw) || 0));
  const next = nx ? `<div class="mvb-next">Next: ${esc(nx.name)}, ${amount(Number(nx.at) - (Number(mine.raw) || 0))}</div>` : '';
  const line = (r) => { const f = frac(r.raw); return f == null ? '' :
    `<div class="mvb-line"><i style="--c:${r.color};width:${(f * 100).toFixed(2)}%"></i></div>`; };
  return `<section class="mapview-board" aria-label="How far everyone has gone">
    <div class="mvb-top"><strong>${amount(mine.raw)}</strong><em>${esc(goal)}</em></div>${next}
    ${rows.map((r) => `<div class="mvb-row${r.me ? ' is-me' : ''}"><div class="mvb-who"><span class="mvb-dot" style="--c:${r.color}"></span><span class="mvb-name">${esc(r.name)}</span><span class="mvb-val">${amount(r.raw)}</span></div>${line(r)}</div>`).join('')}
  </section>`;
}

// A climb (Everest): metres climbed become the route mile at that height, from the pack's own route profile.
async function climbProfile(pack) {
  try {
    const man = await (await fetch(`${packRoot(pack.id)}${pack.id}/${pack.version}/manifest.json`)).json();
    const route = await (await fetch(`${packRoot(pack.id)}${pack.id}/${pack.version}/${man.route}`)).json();
    const m = route?.properties?.miles, e = route?.properties?.elevM;
    const chunks = man.detailChunks || [];
    if (!Array.isArray(m) || !Array.isArray(e) || m.length < 2 || m.length !== e.length) return { man, route, chunks, climb: null };
    const climb = (h) => {
      h = Number(h) || 0;
      if (!(h > e[0])) return m[0];
      if (h >= e[e.length - 1]) return m[m.length - 1];
      const i = e.findIndex((x) => x >= h);
      const rise = e[i] - e[i - 1];
      const f = rise > 0 ? (h - e[i - 1]) / rise : 1;
      return m[i - 1] + f * (m[i] - m[i - 1]);
    };
    return { man, route, chunks, climb };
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
    l.rel = 'stylesheet'; l.href = new URL('mapview.css?v=board1221c', import.meta.url).href; l.dataset.mapview = '';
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
  b.innerHTML = `<div class="mapview-bar">
      <div class="mapview-title"><h2>${esc(title)}</h2>${atw ? `<div class="mapview-routes" role="group" aria-label="Route">${ATW_ROUTES.map((r) =>
        `<button type="button" class="mv-chip" data-map="route:${r.id}" aria-pressed="${r.id === routeId}">${esc(r.name)}</button>`).join('')}</div>` : ''}</div>
      <div class="mapview-tools">
        ${atw ? `<div class="mv-seg" role="group" aria-label="Light">${['live', 'day', 'night'].map((p) =>
          `<button type="button" class="mv-chip" data-map="light:${p}" aria-pressed="${p === 'live'}">${p[0].toUpperCase() + p.slice(1)}</button>`).join('')}</div>` : ''}
        <button type="button" class="mv-btn" data-map="recenter" aria-label="Back to my place" title="Back to my place">${icon.recenter}</button>
        ${atw ? '' : `<button type="button" class="mv-btn" data-map="whole" aria-label="See the whole route" title="See the whole route">${icon.whole}</button>`}
        <button type="button" class="mv-btn" data-map="full" aria-label="Full screen" title="Full screen">${icon.full}</button>
        <button type="button" class="mv-btn" data-map="close" aria-label="Close map" title="Close (Esc)">${icon.close}</button>
      </div></div>
    <p class="mapview-hint">${matchMedia('(pointer: coarse)').matches
      ? 'Drag to move. Pinch to zoom. <b>Turn all the way around:</b> twist two fingers. <b>Tilt:</b> slide two fingers up or down.'
      : 'Drag to move. Scroll to zoom. <b>Turn all the way around or tilt:</b> right-click and drag with a mouse (Mac or Windows), or on a Mac trackpad hold Control and drag. Esc closes.'}</p>
    <div class="mapview-stage${atw ? '' : ' is-trail'}"><div class="mapview-wait" role="status">Opening the map…</div></div>`;
  b.querySelector('[data-map="close"]').focus();

  port?.close(); frame?.remove();
  const stage = b.querySelector('.mapview-stage');
  const wait = stage.querySelector('.mapview-wait');
  frame = document.createElement('iframe');
  frame.className = 'mapview-frame';
  frame.title = `${title} map`;
  frame.setAttribute('referrerpolicy', 'no-referrer');
  frame.src = new URL(atw ? 'explore.html' : 'trailmap.html?v=maps1219', import.meta.url).href;
  stage.append(frame);

  const pack = atw ? null : PACKS[templateId(run)];
  const prep = pack ? climbProfile(pack) : Promise.resolve(null);
  const showP = atw ? atwShow(run, ctx, routeId).catch(() => null) : Promise.resolve(null);
  const loaded = new Promise((res) => frame.addEventListener('load', res, { once: true }));
  const myFrame = frame;
  const show = await showP;
  if (frame !== myFrame) return;   // closed or reopened meanwhile
  if (atw && !show) { wait.textContent = 'Your Around the World start isn\'t set yet. Set your Home Base in the InneRISE app, then open this map again.'; frame.remove(); frame = null; return; }
  await loaded;
  if (frame !== myFrame) return;
  if (!atw) prep.then((pr) => { if (frame === myFrame && !stage.querySelector('.mapview-board')) stage.insertAdjacentHTML('beforeend', board(run, ctx, pr)); });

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
            insets: { top: 0, right: 0, bottom: 0, left: 0 } };
          const reached = seenStops(run);
          if (reached > 0) p.reached = reached;
          send('show', p);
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
