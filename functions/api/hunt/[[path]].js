// functions/api/hunt/[[path]].js — The Global Treasure Hunt (TEST) server, a Cloudflare Pages Function on the test branch only.
// It assigns each player's expedition, sends only the step they are on, and checks every answer. It keeps nothing itself:
// a player's progress travels in a signed token (HMAC-SHA256) that the page sends back with each request.
//
// TEST LIMITS (see the report): the library, the solutions and the fallback signing key below are in a public repository;
// with no server storage, an old token can be sent again (so the wrong-try limit can be dodged by a determined cheat) and
// progress lives in the browser that played. The real version keeps progress, tries and solutions in the database.
import { CONFIG, THEMES, DESTINATIONS, KINDS } from './library.js';
import { SOLUTIONS } from './solutions.js';

const TEST_KEY = 'innerise-hunt-TEST-ONLY-public-key-2026-12-22';   // used only when no HUNT_KEY secret is set (none is, in this test)
const NAMES = { ethan: 'Ethan', michelle: 'Michelle', jules: 'Jules' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const enc = new TextEncoder(), dec = new TextDecoder();
const b64u = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

let keyCache = null;
async function key(env) {
  const raw = (env && env.HUNT_KEY) || TEST_KEY;
  if (!keyCache || keyCache.raw !== raw) keyCache = { raw, k: await crypto.subtle.importKey('raw', enc.encode(raw), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']) };
  return keyCache.k;
}
const mac = async (env, text) => new Uint8Array(await crypto.subtle.sign('HMAC', await key(env), enc.encode(text)));

async function seal(env, st) { const body = b64u(enc.encode(JSON.stringify(st))); return body + '.' + b64u(await mac(env, 'tok|' + body)); }
async function open(env, tok) {
  if (typeof tok !== 'string' || tok.length > 4000) return null;
  const [body, sig] = tok.split('.'); if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await key(env), unb64u(sig), enc.encode('tok|' + body));
    if (!ok) return null;
    const st = JSON.parse(dec.decode(unb64u(body)));
    return st && st.v === 1 ? st : null;
  } catch { return null; }
}

// ---- geometry (short distances; good to well under a metre over a few kilometres)
const R = 6371008.8, rad = Math.PI / 180;
function dist(lon1, lat1, lon2, lat2) { const a = Math.sin((lat2 - lat1) * rad / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lon2 - lon1) * rad / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(a))); }
function move(lon, lat, bearing, m) { const b = bearing * rad; return [lon + m * Math.sin(b) / (R * Math.cos(lat * rad)) / rad, lat + m * Math.cos(b) / R / rad]; }
const num = (x) => typeof x === 'number' && Number.isFinite(x);

// ---- the player's expedition: three destinations, one from each tier, chosen from the library by the server's key
async function expedition(env, p, m) {
  const b = await mac(env, `assign|${p}|${m}`), out = [];
  for (const tier of [1, 2, 3]) { const ids = Object.keys(DESTINATIONS).filter((k) => DESTINATIONS[k].tier === tier).sort(); out.push(ids[b[tier] % ids.length]); }
  return out;
}
// where this player's landmark and treasure are (the landmark stays put; the treasure moves to another spot after a pause)
async function hiding(env, p, m, d, round) {
  const sol = SOLUTIONS[d], a = await mac(env, `spot|${p}|${m}|${d}`), b = await mac(env, `hide|${p}|${m}|${d}|${round}`);
  const site = sol.sites[a[0] % sol.sites.length], [lon, lat] = site.at;
  const real = (b[0] * 256 + b[1]) / 65536 * 360;
  // decoys in other directions; around an arch none lies straight behind it, so "through the arch" has one answer
  const offs = site.kind === 'arch' ? [0, 60, -60, 120, -120] : [0, 60, 120, 180, 240, 300];
  const cands = await Promise.all(offs.map(async (o, k) => {
    const j = (b[3 + k] % 17) - 8, br = (real + o + (k ? j : 0) + 360) % 360, dm = 72 + (b[10 + k] % 26), [x, y] = move(lon, lat, br, dm);
    const id = 'T' + hex(await mac(env, `tid|${p}|${m}|${d}|${round}|${k}`)).slice(0, 12);
    return { id, kind: sol.treasure, lon: +x.toFixed(7), lat: +y.toFixed(7), heading: Math.round(b[17 + k] / 255 * 360), real: k === 0 };
  }));
  const lm = { id: 'L' + hex(await mac(env, `lid|${p}|${m}|${d}`)).slice(0, 12), kind: site.kind, lon, lat,
    heading: site.kind === 'cabin' ? Math.round(a[1] / 255 * 360) : Math.round(real), where: site.where, ground: site.ground };
  return { lm, cands: cands.sort((x, y) => (x.id < y.id ? -1 : 1)), real: Math.round(real) };
}

const now = () => Math.floor(Date.now() / 1000);
function fresh(p) { const t = now(); return { v: 1, p, m: CONFIG.month, i: 0, s: 'riddle', ms: t, t, w: 0, lk: 0, r: 0, f: [] }; }
const monthName = (m) => `${MONTHS[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;

async function view(env, st) {
  const ids = await expedition(env, st.p, st.m), theme = THEMES[st.m.slice(5, 7)], t = now();
  const found = await Promise.all(st.f.map(async ([i, at]) => {
    const d = DESTINATIONS[ids[i]], a = await mac(env, `art|${st.p}|${st.m}|${ids[i]}`), n = (a[0] * 256 + a[1]) % 10000;
    return { n: i + 1, name: d.name, place: d.place, fact: d.fact, at,
      artifact: { name: d.artifact, serial: 'No. ' + String(n).padStart(4, '0'), edition: `${theme.name} · ${monthName(st.m)}` },
      stamp: { code: `${theme.name.split(' ').map((w) => w[0]).join('')}-${st.m.replace('-', '')}-${i + 1}`, country: d.country, date: new Date(at * 1000).toISOString().slice(0, 10) } };
  }));
  const v = { player: st.p, name: NAMES[st.p] || st.p, month: st.m, monthName: monthName(st.m), theme: theme.name, themeLine: theme.line,
    slots: ids.map((_, i) => (st.f.some(([j]) => j === i) ? 'found' : i === st.i ? 'current' : 'locked')), found, done: st.i >= ids.length, previous: [] };
  if (v.done) {
    const a = await mac(env, `medal|${st.p}|${st.m}`);
    v.medallion = { name: `${theme.name} medallion`, month: monthName(st.m), serial: 'No. ' + String((a[0] * 256 + a[1]) % 10000).padStart(4, '0') };
    v.share = `I found all three treasures of ${theme.name} in the InneRISE Global Treasure Hunt. ${monthName(st.m)}.`;
    return v;
  }
  const d = DESTINATIONS[ids[st.i]], open_ = CONFIG.hintAfter.filter((s, k) => k < d.hints.length && t - st.ms >= s).length;
  const c = { n: st.i + 1, stage: st.s, riddle: d.riddle, hints: d.hints.slice(0, open_), hintsTotal: d.hints.length,
    nextHintIn: open_ < d.hints.length ? Math.max(0, CONFIG.hintAfter[open_] - (t - st.ms)) : null, wrong: st.w,
    tries: st.s === 'riddle' ? CONFIG.regionTries : st.s === 'treasure' ? CONFIG.treasureTries : null, pausedFor: Math.max(0, st.lk - t) };
  if (st.s !== 'riddle') {
    const [x, y, r] = SOLUTIONS[ids[st.i]].region, h = await hiding(env, st.p, st.m, ids[st.i], st.r);
    c.region = { lon: x, lat: y, r };                                     // the area they already found, so they can fly back to it
    c.task = st.s === 'landmark' ? `Somewhere here is ${KINDS[h.lm.kind].name}. ${h.lm.where} Explore the land and zoom in close to find it.`
      : `${KINDS[h.lm.kind].clue} Look for ${KINDS[SOLUTIONS[ids[st.i]].treasure].name}.`;
  } else c.task = 'Solve the riddle, find the place on the globe, and press It’s here when it fills the middle of the screen.';
  v.current = c;
  if (st.f.length) v.share = `I found ${st.f.length} of 3 treasures in this month’s InneRISE Global Treasure Hunt, ${theme.name}.`;
  return v;
}

const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
async function reply(env, st, extra = {}, status = 200) { return J({ ...extra, token: await seal(env, st), view: await view(env, st) }, status); }

export async function onRequest({ request, env, params }) {
  const what = (Array.isArray(params?.path) ? params.path : [params?.path || '']).join('/');
  if (request.method !== 'POST') return J({ error: 'Use POST' }, 405);
  let q; try { q = await request.json(); } catch { return J({ error: 'Bad request' }, 400); }
  if (!q || typeof q !== 'object') return J({ error: 'Bad request' }, 400);

  if (what === 'start') {
    const p = String(q.player || '').toLowerCase();
    if (!/^[a-z0-9-]{1,32}$/.test(p)) return J({ error: 'Unknown player' }, 400);
    const old = q.token ? await open(env, q.token) : null;
    return reply(env, old && old.p === p && old.m === CONFIG.month ? old : fresh(p));
  }
  const st = await open(env, q.token);
  if (!st) return J({ error: 'This progress could not be checked. Start again.' }, 401);
  if (st.m !== CONFIG.month) return reply(env, fresh(st.p));
  const ids = await expedition(env, st.p, st.m), t = now();
  if (what === 'state') return reply(env, st);
  if (what === 'pick' && typeof q.id === 'string') for (const [i, , r] of st.f) {   // the same treasure again: no second credit
    const old = await hiding(env, st.p, st.m, ids[i], r || 0); if (old.cands.some((c) => c.real && c.id === q.id)) return reply(env, st, { result: 'already', message: 'Already found. No extra credit.' }, 409); }
  if (st.i >= ids.length) return reply(env, st, { result: 'done' });
  const d = ids[st.i], sol = SOLUTIONS[d];
  if (st.lk > t && (what === 'here' || what === 'pick')) return reply(env, st, { result: 'paused', message: `Take a breather: you can try again in ${Math.ceil((st.lk - t) / 60)} min.` }, 423);
  const at = [q.lon, q.lat, q.h]; if ((what === 'here' || what === 'near' || what === 'pick') && !at.every(num)) return J({ error: 'Bad request' }, 400);

  if (what === 'here') {                                       // "It's here": the middle of the screen, while close enough to mean it
    if (st.s !== 'riddle') return reply(env, st, { result: 'already', message: 'You already found this place.' }, 409);
    if (q.h > CONFIG.regionMaxHeight) return reply(env, st, { result: 'higher', message: 'Come closer first: zoom in until the place fills the screen.' });
    const [x, y, r] = sol.region;
    if (dist(q.lon, q.lat, x, y) <= r) { Object.assign(st, { s: 'landmark', t, w: 0 }); return reply(env, st, { result: 'region', message: 'You found the place. Now explore it.' }); }
    st.w++; let message = 'Not here. Read the riddle again, and the hints.';
    if (st.w >= CONFIG.regionTries) { st.lk = t + CONFIG.pauseSeconds; st.w = 0; message = `Not here, and that was the last try for now. Try again in ${Math.ceil(CONFIG.pauseSeconds / 60)} min.`; }
    return reply(env, st, { result: 'wrong', message });
  }
  if (st.s === 'riddle') return reply(env, st, { result: 'riddle', message: 'Find the place first.' }, 409);
  const h = await hiding(env, st.p, st.m, d, st.r), far = dist(q.lon, q.lat, h.lm.lon, h.lm.lat);
  const pub = (o, extra = {}) => ({ id: o.id, kind: o.kind, lon: o.lon, lat: o.lat, heading: o.heading, ...extra });

  if (what === 'near') {                                       // what can be seen from here: only the step's own objects, only close up
    const out = [];
    if (q.h < CONFIG.landmarkSeeHeight && far < CONFIG.landmarkSeeRadius) out.push(pub(h.lm, { ground: h.lm.ground, ...(st.s === 'treasure' && h.lm.kind === 'cabin' ? { wind: h.real } : {}) }));
    if (st.s === 'treasure' && q.h < CONFIG.treasureSeeHeight && far < CONFIG.treasureSeeRadius) for (const c of h.cands) out.push(pub(c));
    return reply(env, st, { objects: out });
  }
  if (what === 'pick') {
    if (st.s === 'landmark') {
      if (q.id !== h.lm.id || q.h > CONFIG.landmarkSeeHeight * 1.2 || far > CONFIG.landmarkSeeRadius * 1.5) return reply(env, st, { result: 'nothing', message: 'Nothing to find there yet.' });
      Object.assign(st, { s: 'treasure', t, w: 0 }); return reply(env, st, { result: 'landmark', message: 'You found it. Now read the clue it gives.' });
    }
    const c = h.cands.find((c) => c.id === q.id);
    if (!c) return reply(env, st, { result: 'nothing', message: 'Nothing to find there.' });   // an object from an earlier hiding, or a made-up id
    if (q.h > CONFIG.treasureSeeHeight * 1.5 || far > CONFIG.treasureSeeRadius * 1.5) return reply(env, st, { result: 'nothing', message: 'Come closer first.' });
    if (c.real) {
      st.f.push([st.i, t, st.r]); Object.assign(st, { i: st.i + 1, s: 'riddle', ms: t, t, w: 0, r: 0, lk: 0 });
      return reply(env, st, { result: 'found', found: st.i - 1 });
    }
    st.w++; let message = 'Not this one. Look at the clue again.';
    if (st.w >= CONFIG.treasureTries) { Object.assign(st, { lk: t + CONFIG.pauseSeconds, w: 0, r: st.r + 1 }); message = `Not this one. That was the last try for now: in ${Math.ceil(CONFIG.pauseSeconds / 60)} min the treasure will be hidden again, somewhere else.`; }
    return reply(env, st, { result: 'wrong', message });
  }
  return J({ error: 'Not found' }, 404);
}
