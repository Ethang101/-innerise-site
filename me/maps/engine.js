// InneRISE shared 3D engine page: the same file on iPhone and Android.
// It draws scenery and position only (globe, route on 3D terrain, mountain hook). The app draws every number, button,
// card and credit in its own glass design. The page talks to the app only through the bridge: JSON messages
// {v:1, type, id, payload}, validated on arrival. It reads tiles only from its own origin (the app's local scheme).
// Look: the round-2 prototype (template2.html), unchanged: sky, atmosphere, route glow and gradient, pins.
// Refined 8 Dec (Around the World sample): the space around the globe is see-through, so the app's own page colours
// show behind it in Day and in Night (the lighting presets still set sky, light, imagery, route and stars). The done line
// can be coloured by activity, day by day in the order the distance was earned (spans), in the app's colours (palette).

// ---------------------------------------------------------------- bridge transport (set up before anything can fail)
const T_START = performance.now();
let port = null, offered = null, inbox = [], ready = false, seq = 0, handler = null;
const outbox = [];
const MAX_BYTES = 65536;
addEventListener('message', (e) => {   // the app hands over one MessagePort (Android postWebMessage; the prototype host)
  if (port || offered || e.source !== window.parent || e.data !== 'innerise-bridge-v1' || !e.ports || !e.ports[0]) return;
  offered = { port: e.ports[0], origin: e.origin }; attachPort();
});
window.inneriseBridge = Object.freeze({ receive: (s) => receive(s) });   // iPhone: evaluateJavaScript("inneriseBridge.receive(...)")
let CFG = null;
function attachPort() {
  if (!CFG || !offered || port) return;
  if (!CFG.host_origins.includes(offered.origin)) { offered = null; return; }   // only the app's own origin
  port = offered.port; port.onmessage = (ev) => receive(ev.data); port.start?.();
  for (const s of outbox.splice(0)) port.postMessage(s);
}
function send(type, payload = {}) {
  const s = JSON.stringify({ v: 1, type, id: `p${++seq}`, payload });
  if (window.webkit?.messageHandlers?.innerise) window.webkit.messageHandlers.innerise.postMessage(s);
  else if (port) port.postMessage(s);
  else outbox.push(s);
}

// ---------------------------------------------------------------- inbound validation: allow-list, fields, ranges, size
class Bad extends Error {}
const bad = (why) => { throw new Bad(why); };
const V = {
  num: (lo, hi) => (x, p) => (typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi ? x : bad(p)),
  int: (lo, hi) => (x, p) => (Number.isInteger(x) && x >= lo && x <= hi ? x : bad(p)),
  str: (max, re) => (x, p) => (typeof x === 'string' && x.length >= 1 && x.length <= max && (!re || re.test(x)) ? x : bad(p)),
  bool: (x, p) => (typeof x === 'boolean' ? x : bad(p)),
  one: (...vals) => (x, p) => (vals.includes(x) ? x : bad(p)),
  tuple: (fs) => (x, p) => (Array.isArray(x) && x.length === fs.length ? fs.map((f, i) => f(x[i], `${p}[${i}]`)) : bad(p)),
  arr: (f, min, max) => (x, p) => (Array.isArray(x) && x.length >= min && x.length <= max ? x.map((v, i) => f(v, `${p}[${i}]`)) : bad(p)),
  nullable: (f) => (x, p) => (x === null ? null : f(x, p)),
  obj: (shape, req = []) => (x, p) => {   // unknown fields are dropped
    if (!x || typeof x !== 'object' || Array.isArray(x)) bad(p);
    const out = {};
    for (const k of Object.keys(shape)) { if (x[k] === undefined) { if (req.includes(k)) bad(`${p}.${k}`); continue; } out[k] = shape[k](x[k], `${p}.${k}`); }
    return out;
  },
};
const HEX = /^#[0-9a-fA-F]{6}$/, ID = /^[a-z0-9][a-z0-9_-]{0,63}$/, LON = V.num(-180, 180), LAT = V.num(-90, 90), PX = V.num(0, 4000);
const SCHEMA = {
  show: V.obj({
    scene: V.one('globe', 'route', 'mountain'),
    adventure: V.obj({ id: V.str(64, ID), title: V.str(80) }, ['id', 'title']),
    route: V.arr(V.tuple([LON, LAT]), 2, 3000),   // required except for a mountain shown by its height alone
    stops: V.arr(V.obj({ id: V.str(64, ID), name: V.str(60), lon: LON, lat: LAT, height_m: V.num(-500, 9000), along_m: V.num(0, 5e7),
      kind: V.one('home', 'wonder', 'stop', 'camp', 'summit'), minor: V.bool }, ['id', 'name', 'lon', 'lat']), 0, 200),
    position: V.obj({ along_m: V.num(0, 5e7), climbed_m: V.num(0, 20000), target_m: V.num(1, 20000) }),   // target_m: the summit height of a climb from zero (with climbed_m)
    units: V.one('us', 'metric'),
    pack: V.nullable(V.obj({ id: V.str(48, /^[a-z0-9][a-z0-9-]*$/), version: V.int(1, 1e6) }, ['id', 'version'])),
    loop: V.bool, probe: V.bool,
    insets: V.obj({ top: PX, right: PX, bottom: PX, left: PX }),
    avoid: V.arr(V.tuple([PX, PX, PX, PX]), 0, 8),
    mountain: V.obj({ summit_lon: LON, summit_lat: LAT, summit_m: V.num(0, 9000), challenge: V.one('height', 'route'), start_m: V.num(-500, 9000),
      bearing: V.num(-360, 360), pitch: V.num(0, 78), radius_m: V.num(100, 50000) },
      ['summit_lon', 'summit_lat', 'summit_m', 'challenge']),
    lighting: V.one('live', 'day', 'night', 'sunrise', 'sunset'),
    // The done line by activity, in the order the distance was earned: kinds[i] is w (walk and run), c (cycling) or
    // p (paddling and rowing) and to_m[i] is where along the route (whole metres) that piece ends. Compact so years fit.
    spans: V.obj({ kinds: V.str(6000, /^[wcp]+$/), to_m: V.arr(V.int(0, 5e7), 1, 6000) }, ['kinds', 'to_m']),
    // The app's colour for each activity (the app owns every colour; the page only draws them).
    palette: V.obj({ walk_run: V.str(7, HEX), cycle: V.str(7, HEX), paddle: V.str(7, HEX) }, ['walk_run', 'cycle', 'paddle']),
    // Around the World (Ethan, Dec 9 2:18 PM): the saved start's name beside the start flag, e.g. "Michigan".
    start_name: V.str(60),
    // Night lights (NASA Black Marble), a second bundled pack shown only in Night (Ethan, Dec 9 2:59 PM).
    night_pack: V.nullable(V.obj({ id: V.str(48, /^[a-z0-9][a-z0-9-]*$/), version: V.int(1, 1e6) }, ['id', 'version'])),
  }, ['scene', 'adventure', 'stops', 'position', 'units', 'pack']),
  recenter: V.obj({}), pause: V.obj({}), resume: V.obj({}),
  setUnits: V.obj({ units: V.one('us', 'metric') }, ['units']),
  setLighting: V.obj({ preset: V.one('live', 'day', 'night', 'sunrise', 'sunset') }, ['preset']),
};
function receive(s) {
  let msg, ref = null;
  try {
    if (typeof s !== 'string') bad('not_a_string');
    if (new TextEncoder().encode(s).length > MAX_BYTES) bad('too_large');
    try { msg = JSON.parse(s); } catch { bad('not_json'); }
    if (!msg || typeof msg !== 'object' || msg.v !== 1) bad('envelope');
    if (typeof msg.id === 'string' && msg.id.length <= 64) ref = msg.id; else bad('id');
    if (!Object.hasOwn(SCHEMA, msg.type)) bad('type_not_allowed');
    const payload = SCHEMA[msg.type](msg.payload ?? {}, 'payload');
    if (msg.type === 'show' && (('along_m' in payload.position) === ('climbed_m' in payload.position))) bad('payload.position');
    if (msg.type === 'show' && 'target_m' in payload.position && !('climbed_m' in payload.position)) bad('payload.position.target_m');
    if (msg.type === 'show' && payload.spans && (payload.spans.kinds.length !== payload.spans.to_m.length
      || payload.spans.to_m.some((m, i) => i > 0 && m < payload.spans.to_m[i - 1]) || !payload.palette)) bad('payload.spans');
    if (msg.type === 'show' && !payload.route && !(payload.scene === 'mountain' && payload.mountain && 'climbed_m' in payload.position)) bad('payload.route');
    if (!ready || !handler) { inbox.push({ type: msg.type, payload }); return; }
    handler(msg.type, payload);
  } catch (e) {
    const r = ref ? { ref } : {};
    if (!(e instanceof Bad)) { console.warn('bridge handler', e); send('error', { code: 'handler_failed', ...r }); return; }
    send('error', { code: 'bad_message', ...r, field: String(e.message).slice(0, 60) });
  }
}

// ---------------------------------------------------------------- capability check (before MapLibre loads)
function capability() {
  const c = document.createElement('canvas');
  let gl = null;
  try { gl = c.getContext('webgl2'); } catch {}
  if (!gl) return { webgl2: false, max_texture: 0 };
  const r = { webgl2: true, max_texture: gl.getParameter(gl.MAX_TEXTURE_SIZE) };
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return r;
}
let CAP = null;
const sendReady = () => send('ready', { webgl2: CAP.webgl2, max_texture: CAP.max_texture, engine: CFG.engine });

// ---------------------------------------------------------------- start
CFG = await (await fetch('config.json')).json();
attachPort();
CAP = capability();
let maplibregl = null, map = null, lighting = null;
if (!CAP.webgl2) {
  ready = true; sendReady(); send('fallback', { reason: 'webgl2_unavailable' });
} else {
  maplibregl = await import('./vendor/maplibre-gl.mjs');
  lighting = await import('./lighting.js');
  const wsrc = await (await fetch('vendor/maplibre-gl-worker.mjs')).text();   // the worker comes from the bundle, run as a blob (CSP worker-src blob:)
  maplibregl.setWorkerUrl(URL.createObjectURL(new Blob([wsrc], { type: 'text/javascript' })));
  try { start(); } catch (e) { console.warn(e); ready = true; sendReady(); send('fallback', { reason: 'map_init_failed' }); }
}

// ---------------------------------------------------------------- everything below needs WebGL2
function start() {
const $ = (id) => document.getElementById(id);
const R = 6371008.8, rad = Math.PI / 180;
const hav = (a, b) => { const s = Math.sin((b[1] - a[1]) * rad / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin((b[0] - a[0]) * rad / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(Math.min(1, s))); };
const norm = (lon) => ((lon + 540) % 360) - 180;
function prep(route) { const cum = [0]; for (let i = 1; i < route.length; i++) cum.push(cum[i - 1] + hav(route[i - 1], route[i])); return { pts: route, cum, len: cum.at(-1) }; }
function at(r, f) { const d = Math.max(0, Math.min(1, f)) * r.len; let lo = 1, hi = r.cum.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (r.cum[m] < d) lo = m + 1; else hi = m; }
  const i = lo, a = r.pts[i - 1], b = r.pts[i], t = (d - r.cum[i - 1]) / ((r.cum[i] - r.cum[i - 1]) || 1);
  let dl = b[0] - a[0]; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
  return { p: [norm(a[0] + dl * t), a[1] + (b[1] - a[1]) * t], i }; }
function lines(pts) { const out = [[]]; let prev = null;
  for (const q of pts) { const p = [norm(q[0]), q[1]]; if (prev && Math.abs(p[0] - prev[0]) > 180) out.push([]); out.at(-1).push(p); prev = p; }
  return { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: out.filter((l) => l.length > 1) } }; }
function split(r, f) { const { p, i } = at(r, f); return [lines([...r.pts.slice(0, i), p]), lines([p, ...r.pts.slice(i)])]; }
function piece(r, f0, f1) { const a = at(r, f0), b = at(r, f1); return lines([a.p, ...r.pts.slice(a.i, b.i), b.p]); }
// The done part as one line per activity piece, in the order earned (each piece ends at to_m metres along the route).
// Nothing is merged, rounded or re-ordered: a piece too short to see at this zoom is still drawn where it was earned.
const KIND = { w: 'walk_run', c: 'cycle', p: 'paddle' };
function spanLines(f) {
  const feats = []; let from = 0; const { kinds, to_m } = S.spans;
  for (let i = 0; i < to_m.length && from < f; i++) {
    const to = Math.min(f, to_m[i] / route.len);
    if (to > from) { const ft = piece(route, from, to); ft.properties = { kind: KIND[kinds[i]] }; feats.push(ft); }
    from = Math.max(from, to);
  }
  return { type: 'FeatureCollection', features: feats };
}
const azimuth = (a, b) => { const y = Math.sin((b[0] - a[0]) * rad) * Math.cos(b[1] * rad), x = Math.cos(a[1] * rad) * Math.sin(b[1] * rad) - Math.sin(a[1] * rad) * Math.cos(b[1] * rad) * Math.cos((b[0] - a[0]) * rad); return (Math.atan2(y, x) / rad + 360) % 360; };
const alongOf = (r, ll) => { let best = 0, bd = Infinity; r.pts.forEach((p, i) => { const d = hav(p, ll); if (d < bd) { bd = d; best = r.cum[i]; } }); return best; };

// ---------- tiles: only from the app's local scheme, only from a validated pack; gaps are cut from the nearest parent
let PACK = null;   // {id, version, keys:Set, dem, tex, maxzoom, exaggeration, scene}
let NIGHT = null;  // the night-lights pack (globe only), same shape
const tileCache = new Map();
async function packBytes(kind, z, x, y, P = PACK) {
  const k = `${kind}/${z}/${x}/${y}`;
  if (!P?.keys.has(k)) return null;
  let r;
  try { r = await fetch(`packs/${P.id}/${P.version}/${k}`); } catch { return null; }   // the view is being closed
  if (!r.ok) { send('error', { code: 'tile_refused' }); P.keys.delete(k); return null; }
  try { return new Uint8Array(await r.arrayBuffer()); } catch { return null; }
}
async function fromAncestor(kind, z, x, y, P = PACK) {
  for (let dz = 1; dz <= z; dz++) {
    const raw = await packBytes(kind, z - dz, x >> dz, y >> dz, P);
    if (!raw) continue;
    const bmp = await createImageBitmap(new Blob([raw]));
    const n = 256 >> dz, sx = (x & ((1 << dz) - 1)) * n, sy = (y & ((1 << dz) - 1)) * n;
    const c = new OffscreenCanvas(256, 256), g = c.getContext('2d', { willReadFrequently: kind === 'dem' });
    if (kind === 'dem') {   // elevation is interpolated as numbers, not as colours
      const src = new OffscreenCanvas(256, 256).getContext('2d', { willReadFrequently: true }); src.drawImage(bmp, 0, 0);
      const d0 = src.getImageData(0, 0, 256, 256).data, h = (i, j) => { i = Math.min(255, Math.max(0, i)); j = Math.min(255, Math.max(0, j));
        const q = (j * 256 + i) * 4; return d0[q] * 256 + d0[q + 1] + d0[q + 2] / 256 - 32768; };
      const out = g.createImageData(256, 256), d = out.data, s = n / 256;
      for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
        const fx = sx + (i + 0.5) * s - 0.5, fy = sy + (j + 0.5) * s - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
        const e = (h(x0, y0) * (1 - tx) + h(x0 + 1, y0) * tx) * (1 - ty) + (h(x0, y0 + 1) * (1 - tx) + h(x0 + 1, y0 + 1) * tx) * ty;
        const v = e + 32768, q = (j * 256 + i) * 4; d[q] = Math.floor(v / 256); d[q + 1] = Math.floor(v) % 256; d[q + 2] = Math.floor((v - Math.floor(v)) * 256); d[q + 3] = 255; }
      g.putImageData(out, 0, 0);
      return new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
    }
    g.imageSmoothingQuality = 'high'; g.drawImage(bmp, sx, sy, n, n, 0, 0, 256, 256);
    return new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.9 })).arrayBuffer());
  }
  return null;
}
const blanks = {};
function blankTile(kind) {
  return (blanks[kind] ??= (async () => { const c = new OffscreenCanvas(256, 256), g = c.getContext('2d');
    g.fillStyle = kind === 'dem' ? 'rgb(128,0,0)' : '#0b1f3f'; g.fillRect(0, 0, 256, 256);
    return new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer()); })());
}
// ---------- Live (Ethan, Dec 9 3:11 PM): the sun's real position now, worked out here from the UTC clock (no server, no
// location). Each Live tile is the day tile and the night-lights tile of the same place, mixed by how high the sun is there,
// with a gradual twilight band and a warm edge at sunrise and sunset.
function sunNow(t = Date.now()) {   // the point on Earth where the sun is overhead (NOAA's low-precision formulas, about 0.01° off)
  const n = t / 86400000 + 2440587.5 - 2451545.0, d = Math.PI / 180;
  const L = 280.46 + 0.9856474 * n, g = (357.528 + 0.9856003 * n) * d;
  const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * d, eps = (23.439 - 0.0000004 * n) * d;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam)), ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24;
  let lon = ra / d - gmst * 15; lon = ((lon + 540) % 360 + 360) % 360 - 180;
  return { lat: dec / d, lon };
}
let SUN = sunNow(), liveStamp = 0;
const liveCache = new Map();
async function texBytes(P, z, x, y) {
  const k = `${P.id}@${P.version}/tex/${z}/${x}/${y}`;
  if (!tileCache.has(k)) tileCache.set(k, (async () => (await packBytes('tex', z, x, y, P)) ?? (await fromAncestor('tex', z, x, y, P)))());
  return tileCache.get(k);
}
async function pixels(bytes) {
  const bmp = await createImageBitmap(new Blob([bytes])), g = new OffscreenCanvas(256, 256).getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0, 256, 256); return g.getImageData(0, 0, 256, 256);
}
async function liveTile(z, x, y) {
  const [db, nb] = await Promise.all([texBytes(PACK, z, x, y), texBytes(NIGHT, z, x, y)]);
  if (!db || !nb) return db ?? nb ?? null;
  const [day, night] = await Promise.all([pixels(db), pixels(nb)]);
  const d = Math.PI / 180, sd = Math.sin(SUN.lat * d), cd = Math.cos(SUN.lat * d), N = 1 << z;
  const cosL = new Float32Array(256);
  for (let i = 0; i < 256; i++) cosL[i] = Math.cos(((x + (i + 0.5) / 256) / N * 360 - 180 - SUN.lon) * d);
  const out = day, a = day.data, b = night.data;
  for (let j = 0; j < 256; j++) {
    const phi = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + (j + 0.5) / 256) / N))), sp = Math.sin(phi) * sd, cp = Math.cos(phi) * cd;
    for (let i = 0; i < 256; i++) {
      const h = sp + cp * cosL[i];   // the sine of the sun's height above the horizon there
      let t = (h + 0.1) / 0.2; t = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);   // twilight: from 6° below to 6° above
      const q = (j * 256 + i) * 4;
      if (t >= 1) continue;
      const warm = h > -0.06 && h < 0.16 ? 1 - Math.abs(h - 0.05) / 0.11 : 0;   // sunrise / sunset: a soft warm edge
      const w = Math.max(0, warm) * 0.35, lit = 0.45 + 0.55 * t;
      a[q] = (a[q] * lit * (1 + w * 0.25)) * t + b[q] * (1 - t);
      a[q + 1] = (a[q + 1] * lit * (1 - w * 0.05)) * t + b[q + 1] * (1 - t);
      a[q + 2] = (a[q + 2] * lit * (1 - w * 0.3)) * t + b[q + 2] * (1 - t);
    }
  }
  const c = new OffscreenCanvas(256, 256); c.getContext('2d').putImageData(out, 0, 0);
  return new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.88 })).arrayBuffer());
}
function refreshLive() {   // when opened, when back on screen and once a minute: the sun has moved
  SUN = sunNow(); placeSun(); sunLight();
  if (!map.getSource('live') || LIGHT !== 'live') return;
  const stamp = Math.floor(Date.now() / 60000);
  if (stamp === liveStamp) return;
  liveStamp = stamp; liveCache.clear();
  map.getSource('live').setTiles([`pack://live/${stamp}/tex/{z}/{x}/{y}`]);
}
setInterval(() => { if (!paused && !document.hidden) refreshLive(); }, 60000);
// The sun itself, outside the globe, when it is off to the side of (or behind) the globe from where you are looking.
const sunEl = document.createElement('div'); sunEl.className = 'sun';
function placeSun() {
  const show = S && S.globe && LIGHT === 'live';
  if (!show) { sunEl.style.display = 'none'; return; }
  if (!sunEl.parentNode) map.getCanvasContainer().appendChild(sunEl);
  const d = Math.PI / 180, c = map.getCenter(), b = map.getBearing() * d;
  const v = (lat, lon) => [Math.cos(lat * d) * Math.cos(lon * d), Math.cos(lat * d) * Math.sin(lon * d), Math.sin(lat * d)];
  const s = v(SUN.lat, SUN.lon), o = v(c.lat, c.lng), e = [-Math.sin(c.lng * d), Math.cos(c.lng * d), 0];
  const nn = [o[1] * e[2] - o[2] * e[1], o[2] * e[0] - o[0] * e[2], o[0] * e[1] - o[1] * e[0]];
  const dot3 = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const out = dot3(s, o), ex = dot3(s, e), ny = dot3(s, nn), side = Math.hypot(ex, ny);
  // the sun is behind you (you see the lit side) or straight behind the globe: not in view
  if (out > 0.3 || side < 0.25) { sunEl.style.display = 'none'; return; }
  const cp = map.project(c), lim = map.project(dest(c, 89.5, 90 + map.getBearing())), R = Math.hypot(lim.x - cp.x, lim.y - cp.y);
  // zoomed in so far that the globe fills the view: there is no sky to put the sun in
  if (R > Math.min(innerWidth, innerHeight) * 0.6) { sunEl.style.display = 'none'; return; }
  const ux = (ex * Math.cos(b) - ny * Math.sin(b)) / side, uy = -(ny * Math.cos(b) + ex * Math.sin(b)) / side;   // screen right / down
  const x = cp.x + ux * (R + 30), y = cp.y + uy * (R + 30);
  const box = { left: x - 16, right: x + 16, top: y - 16, bottom: y + 16 };
  const blocked = x < 16 || y < 16 || x > innerWidth - 16 || y > innerHeight - 16 ||
    S.avoid.some(([ax, ay, aw, ah]) => hit({ left: ax, top: ay, right: ax + aw, bottom: ay + ah }, box, 2));
  sunEl.style.display = blocked ? 'none' : ''; sunEl.style.transform = `translate(${x}px, ${y}px)`;
}
function dest(c, deg, brg) {   // the point deg degrees away from c in direction brg
  const d = Math.PI / 180, a = deg * d, t = brg * d, p1 = c.lat * d, l1 = c.lng * d;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(a) + Math.cos(p1) * Math.sin(a) * Math.cos(t));
  const l2 = l1 + Math.atan2(Math.sin(t) * Math.sin(a) * Math.cos(p1), Math.cos(a) - Math.sin(p1) * Math.sin(p2));
  return [((l2 / d + 540) % 360) - 180, p2 / d];
}

maplibregl.addProtocol('pack', async (params) => {
  const [, , pid, pv, kind, z, x, y] = params.url.split('/');   // pack://id/version/kind/z/x/y
  if (pid === 'live' && kind === 'tex' && PACK && NIGHT) {
    const k = `${pv}/${z}/${x}/${y}`;
    if (!liveCache.has(k)) liveCache.set(k, liveTile(+z, +x, +y));
    const b = (await liveCache.get(k)) ?? (await blankTile('tex'));
    return { data: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
  }
  const P = PACK && pid === PACK.id && +pv === PACK.version ? PACK : NIGHT && pid === NIGHT.id && +pv === NIGHT.version ? NIGHT : null;
  if (!P || !['dem', 'tex'].includes(kind)) {
    // a request left over from the previous scene's sources (being replaced): answered as "no tile here" (404), which MapLibre
    // drops quietly, instead of an error per tile in the console
    throw Object.assign(new Error('not this pack'), { status: 404 });
  }
  const k = `${pid}@${pv}/${kind}/${z}/${x}/${y}`;
  if (!tileCache.has(k)) tileCache.set(k, (async () => (await packBytes(kind, +z, +x, +y, P)) ?? (await fromAncestor(kind, +z, +x, +y, P)))());
  const b = (await tileCache.get(k)) ?? (await blankTile(kind));
  return { data: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
});

// ---------- map: controls off; the app draws its own
map = new maplibregl.Map({
  container: 'map', attributionControl: false, maxPitch: 78, pixelRatio: Math.min(devicePixelRatio || 1, 2), fadeDuration: 120,
  dragRotate: true, touchPitch: true, touchZoomRotate: true, pitchWithRotate: true, keyboard: false, canvasContextAttributes: { antialias: true },
  // transition 0: with terrain, MapLibre 6.19 caches draped layers as textures and refreshes them only on the first frame
  // of a style change, so a timed paint transition would stay frozen at its start value. Lighting presets switch in one frame.
  style: { version: 8, transition: { duration: 0, delay: 0 }, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': 'rgba(0,0,0,0)' } }],
    sky: { 'sky-color': '#14294d', 'horizon-color': '#4a6f9c', 'fog-color': '#0b1730', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75,
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] } },
  center: [0, 20], zoom: 1,
});
map.touchZoomRotate.enableRotation();
map.getCanvas().addEventListener('webglcontextlost', (e) => { e.preventDefault(); send('fallback', { reason: 'context_lost' }); });
let touching = false;
map.on('movestart', (e) => { if (e.originalEvent) touching = true; });
map.on('moveend', (e) => { if (e.originalEvent || touching) touching = false; });

// Pins (dot and stops) are placed every frame with map.project(), which includes the terrain height.
class Pin {
  constructor(el) { this.el = el; this.ll = null; this.on = false; this.u = () => this.update(); }
  setLngLat(ll) { this.ll = maplibregl.LngLat.convert(ll); this.update(); return this; }
  addTo(m) { if (this.on) return this; this.on = true; m.getCanvasContainer().appendChild(this.el); m.on('render', this.u); m.on('move', this.u); this.update(); return this; }
  remove() { if (this.on) { map.off('render', this.u); map.off('move', this.u); this.el.remove(); this.on = false; } return this; }
  update() { if (!this.on || !this.ll) return; const p = map.project(this.ll); this.el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`; }
}
const dotEl = document.createElement('div'); dotEl.className = 'dot';
const dot = new Pin(dotEl);
dot.update = function () {   // Ethan, Dec 10 6:16 PM: on the globe the arrow hides when it turns to the far side, like the start pin
  if (!this.on || !this.ll) return;
  const p = map.project(this.ll);
  this.el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
  this.el.style.visibility = !S || !S.globe || facing(this.ll) ? 'visible' : 'hidden';
};
// Around the World: where the person is now is an arrow pointing the way the loop goes; the start is a flag with its name.
// Ethan, Dec 9 4:18 PM: keep the smaller gold directional arrow where the person is now, pointing the way the loop goes
const ARROW = '<svg viewBox="-8 -7 16 14" width="16" height="14"><path d="M7 0 L-6 -5.5 L-3 0 L-6 5.5 Z" fill="#f4d58d" stroke="rgba(20,24,32,.7)" stroke-width="1" stroke-linejoin="round"/></svg>';
const flagEl = document.createElement('div'); flagEl.className = 'flag';
// The start (Ethan, Dec 9 4:18 PM): the red pushpin of the Across the World picture: a round red pinhead and a visible metal
// shaft whose point goes into the starting place. No flag, no teardrop.
flagEl.innerHTML = '<svg viewBox="0 0 24 34" width="24" height="34"><defs><radialGradient id="pinhead" cx="0.36" cy="0.32" r="0.72"><stop offset="0" stop-color="#ff7a6e"/><stop offset="0.45" stop-color="#f20c02"/><stop offset="1" stop-color="#8c0100"/></radialGradient><linearGradient id="pinshaft" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f969f"/><stop offset="0.5" stop-color="#f1f3f6"/><stop offset="1" stop-color="#8f969f"/></linearGradient></defs><path d="M6 33.2 L12.4 15.5" stroke="rgba(0,0,0,.45)" stroke-width="3" stroke-linecap="round"/><path d="M6 33.2 L12.4 15.5" stroke="url(#pinshaft)" stroke-width="1.8" stroke-linecap="round"/><circle cx="14.5" cy="9.5" r="8" fill="url(#pinhead)" stroke="rgba(90,0,0,.55)" stroke-width="0.8"/><ellipse cx="11.6" cy="6.6" rx="2.6" ry="1.7" fill="rgba(255,255,255,.8)" transform="rotate(-30 11.6 6.6)"/></svg><span></span>';
const flag = new Pin(flagEl);
flag.update = function () {   // the flag's foot sits on the start, not its middle
  if (!this.on || !this.ll) return;
  const p = map.project(this.ll);
  this.el.style.transform = `translate(${p.x - 6}px, ${p.y - 33}px)`;   // the shaft's point goes into the start
  const ok = !S || !S.globe || facing(this.ll);
  this.el.style.visibility = ok ? 'visible' : 'hidden';
};
function facing(ll) {   // on the near side of the globe
  const c = map.getCenter(), r = Math.PI / 180;
  return Math.sin(c.lat * r) * Math.sin(ll.lat * r) + Math.cos(c.lat * r) * Math.cos(ll.lat * r) * Math.cos((ll.lng - c.lng) * r) > 0.05;
}
function aimArrow() {
  if (!S || !S.globe || !route || !dot.ll) return;
  const a = map.project(at(route, frac).p), b = map.project(at(route, Math.min(1, frac + 0.004)).p);
  const svg = dotEl.firstChild; if (svg) svg.style.transform = `rotate(${Math.atan2(b.y - a.y, b.x - a.x)}rad)`;
}
map.on('render', aimArrow); map.on('move', aimArrow); map.on('move', () => placeSun());
let S = null, route = null, frac = 0, marks = [], cam = null, showT = 0, firstSent = false, paused = false, borders = null;
let admin1 = null, places = null;
// City names by zoom (Ethan, Dec 9 2:59 PM): Natural Earth's own min_zoom decides which cities show at each zoom; only the
// near side of the globe, never over each other, the start, the arrow or the app's controls; at most 28 at a time.
const cityEls = [];
function layoutCities() {
  const on = S && S.globe && places && places.length;
  if (!on) { cityEls.forEach((e) => { e.style.display = 'none'; }); return; }
  const z = map.getZoom(), lim = z + 2.4, c = map.getCenter(), r = Math.PI / 180;
  const sc = Math.sin(c.lat * r), cc = Math.cos(c.lat * r);
  const taken = [...S.avoid.map(([x, y, w, h]) => ({ left: x, top: y, right: x + w, bottom: y + h })), dotEl.getBoundingClientRect(), flagEl.getBoundingClientRect(), flagEl.querySelector('span').getBoundingClientRect()];
  let n = 0;
  for (const [name, lon, lat, mz] of places) {
    if (mz > lim) break;   // sorted by min_zoom
    if (n >= 28) break;
    if (sc * Math.sin(lat * r) + cc * Math.cos(lat * r) * Math.cos((lon - c.lng) * r) < 0.25) continue;
    const p = map.project([lon, lat]);
    if (p.x < 8 || p.y < 8 || p.x > innerWidth - 8 || p.y > innerHeight - 8) continue;
    const w = name.length * 6.2 + 8, box = { left: p.x - w / 2, right: p.x + w / 2, top: p.y - 16, bottom: p.y + 3 };
    if (box.left < 4 || box.right > innerWidth - 4 || box.top < 4 || box.bottom > innerHeight - 4) continue;   // never cut off at an edge
    if (taken.some((t) => hit(t, box))) continue;
    taken.push(box);
    let el = cityEls[n];
    if (!el) { el = document.createElement('div'); el.className = 'city'; el.innerHTML = '<b></b><span></span>'; map.getCanvasContainer().appendChild(el); cityEls.push(el); }
    if (el.lastChild.textContent !== name) el.lastChild.textContent = name;
    el.style.display = ''; el.style.transform = `translate(${p.x}px, ${p.y}px)`;
    n++;
  }
  for (let i = n; i < cityEls.length; i++) cityEls[i].style.display = 'none';
}

const LAYERS = ['cities-none', 'g-todo', 'g-done', 'admin1', 'night', 'live', 'band', 'band-glow', 'band-casing', 'done', 'glow', 'todo', 'casing', 'casing-todo', 'borders', 'hillshade', 'tex'];
function clearLayers() {
  map.setTerrain(null);
  for (const id of LAYERS) if (map.getLayer(id)) map.removeLayer(id);
  for (const id of ['band', 'done', 'todo', 'borders', 'admin1', 'night', 'live', 'tex', 'shade', 'dem']) if (map.getSource(id)) map.removeSource(id);
}
function addLayers() {
  clearLayers();
  const tiles = (kind) => [`pack://${PACK.id}/${PACK.version}/${kind}/{z}/{x}/{y}`];
  map.addSource('tex', { type: 'raster', tiles: tiles('tex'), tileSize: 256, maxzoom: PACK.tex.maxzoom });
  map.addLayer({ id: 'tex', type: 'raster', source: 'tex', paint: { 'raster-resampling': 'linear', 'raster-fade-duration': 120 } });
  if (PACK.dem) {   // terrain and hillshade read the same pack tiles; lighting only changes the hillshade's values
    map.addSource('dem', { type: 'raster-dem', tiles: tiles('dem'), tileSize: 256, encoding: 'terrarium', maxzoom: PACK.dem.maxzoom });
    map.addSource('shade', { type: 'raster-dem', tiles: tiles('dem'), tileSize: 256, encoding: 'terrarium', maxzoom: PACK.dem.maxzoom });   // same tiles, own source (MapLibre advice)
    map.addLayer({ id: 'hillshade', type: 'hillshade', source: 'shade', paint: { 'hillshade-exaggeration': 0.3 } });
  }
  if (S.globe && NIGHT) {   // real night imagery: NASA Black Marble city lights, shown in Night only
    map.addSource('night', { type: 'raster', tiles: [`pack://${NIGHT.id}/${NIGHT.version}/tex/{z}/{x}/{y}`], tileSize: 256, maxzoom: NIGHT.tex.maxzoom });
    map.addLayer({ id: 'night', type: 'raster', source: 'night', layout: { visibility: 'none' }, paint: { 'raster-resampling': 'linear', 'raster-fade-duration': 0 } });
    liveStamp = Math.floor(Date.now() / 60000); liveCache.clear(); SUN = sunNow();
    map.addSource('live', { type: 'raster', tiles: [`pack://live/${liveStamp}/tex/{z}/{x}/{y}`], tileSize: 256, maxzoom: Math.min(PACK.tex.maxzoom, NIGHT.tex.maxzoom) });
    map.addLayer({ id: 'live', type: 'raster', source: 'live', layout: { visibility: 'none' }, paint: { 'raster-resampling': 'linear', 'raster-fade-duration': 0 } });
  }
  if (S.globe && borders) {   // country borders only on the globe (at mountain scale the world file is kilometres off)
    map.addSource('borders', { type: 'geojson', data: borders });
    map.addLayer({ id: 'borders', type: 'line', source: 'borders', paint: { 'line-color': '#ffffff', 'line-opacity': 0.42, 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.8, 5, 1.4] } });
  }
  if (S.globe && admin1) {   // state and province lines, fading in as you zoom (Natural Earth 1:10m)
    map.addSource('admin1', { type: 'geojson', data: admin1 });
    map.addLayer({ id: 'admin1', type: 'line', source: 'admin1', minzoom: 1.6, paint: { 'line-color': '#ffffff', 'line-width': 0.6,
      'line-opacity': ['interpolate', ['linear'], ['zoom'], 1.6, 0, 2.6, 0.3, 4, 0.4], 'line-dasharray': [3, 2] } });
  }
  const empty = { type: 'FeatureCollection', features: [] }, lw = S.globe ? 3 : S.fitz > 10 ? 3.2 : 2.6;
  map.addSource('todo', { type: 'geojson', data: empty }); map.addSource('done', { type: 'geojson', data: empty, lineMetrics: true });
  const round = { 'line-cap': 'round', 'line-join': 'round' };
  if (S.globe) {   // Ethan, Dec 9 4:18 PM: keep the gold route: the distance done a refined warm gold, the rest a thinner neutral line
    map.addLayer({ id: 'g-todo', type: 'line', source: 'todo', layout: round, paint: { 'line-color': '#e9edf2', 'line-opacity': 0.55, 'line-width': 1.2 } });
    map.addLayer({ id: 'g-done', type: 'line', source: 'done', layout: round, paint: { 'line-color': '#e3b65c', 'line-width': 2.8 } });
    return;
  }
  map.addLayer({ id: 'casing-todo', type: 'line', source: 'todo', layout: round, paint: { 'line-color': '#062a35', 'line-opacity': 0.4, 'line-width': lw * 1.9 } });
  map.addLayer({ id: 'todo', type: 'line', source: 'todo', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-opacity': 0.8, 'line-width': lw * 0.8, 'line-dasharray': [1.4, 1.6] } });
  // the done route, bottom to top: soft glow, dark casing, bright core (colours come from the lighting preset)
  if (S.spans) {   // activity colours: each piece in the app's colour for its activity, in the order it was earned
    const col = ['match', ['get', 'kind'], 'walk_run', S.palette.walk_run, 'cycle', S.palette.cycle, 'paddle', S.palette.paddle, '#ffffff'];
    map.addLayer({ id: 'glow', type: 'line', source: 'done', layout: round, paint: { 'line-color': col, 'line-opacity': 0.5, 'line-width': lw * 4.4, 'line-blur': lw * 2.5 } });
    map.addLayer({ id: 'casing', type: 'line', source: 'done', layout: round, paint: { 'line-color': '#062a35', 'line-opacity': 0.8, 'line-width': lw * 2.6 } });
    map.addLayer({ id: 'done', type: 'line', source: 'done', layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-width': lw * 1.5, 'line-color': col } });
  } else {
  map.addLayer({ id: 'glow', type: 'line', source: 'done', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#75d5dc', 'line-opacity': 0.35, 'line-width': lw * 4.4, 'line-blur': lw * 2.5 } });
  map.addLayer({ id: 'casing', type: 'line', source: 'done', layout: round, paint: { 'line-color': '#062a35', 'line-opacity': 0.8, 'line-width': lw * 3 } });
  map.addLayer({ id: 'done', type: 'line', source: 'done', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': lw * 1.3,
    'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#159aaa', 0.6, '#75d5dc', 1, '#f2feff'] } });
  }
  if (S.basic) {   // a mountain shown by height: the progress band is the contour at the height reached, worked out from the terrain
    map.addSource('band', { type: 'geojson', data: empty });
    map.addLayer({ id: 'band-casing', type: 'line', source: 'band', layout: round, paint: { 'line-color': '#062a35', 'line-opacity': 0.7, 'line-width': 7 } });
    map.addLayer({ id: 'band-glow', type: 'line', source: 'band', layout: round, paint: { 'line-color': '#75d5dc', 'line-opacity': 0.5, 'line-width': 16, 'line-blur': 9 } });
    map.addLayer({ id: 'band', type: 'line', source: 'band', layout: round, paint: { 'line-color': '#ffffff', 'line-width': 3.2 } });
  }
  if (PACK.dem) map.setTerrain({ source: 'dem', exaggeration: PACK.exaggeration });
}
let LIGHT = 'day';
let lightStat = null;
function light(name) {   // values only (app/lighting.js): no layer, source or terrain is touched
  LIGHT = name;
  if (!S) return;
  if (map.getLayer('night')) {   // Night: the real night imagery; Live: day and night where they are right now (globe only)
    map.setLayoutProperty('night', 'visibility', name === 'night' ? 'visible' : 'none');
    map.setLayoutProperty('live', 'visibility', name === 'live' ? 'visible' : 'none');
    map.setLayoutProperty('tex', 'visibility', name === 'night' || name === 'live' ? 'none' : 'visible');
    if (name === 'live') refreshLive();
  }
  placeSun();
  const t0 = performance.now(), values = lighting.applyLighting(map, name === 'live' ? 'day' : name, S.globe ? 'globe' : 'terrain', document.documentElement,
    { seeThrough: true, activity: !!S.spans });
  lightStat = { preset: name, values, apply_ms: Math.round((performance.now() - t0) * 100) / 100 };
  sunLight();
}
// Live (Ethan, Dec 9 4:57 PM): the globe's atmosphere is lit from the real sun, not the preset's fixed angle. With the
// 'map' anchor MapLibre turns the light with the globe (rotate X by the centre's latitude, Y by minus its longitude, the
// same turn as the globe itself), so the light is given once in the globe's own frame: the direction of the point where
// the sun is overhead, [sin lon cos lat, sin lat, cos lon cos lat], and it stays right while the globe turns or zooms.
function sunLight() {
  if (!S || !S.globe || LIGHT !== 'live') return;
  const d = Math.PI / 180, c = Math.cos(SUN.lat * d);
  const v = [Math.sin(SUN.lon * d) * c, Math.sin(SUN.lat * d), Math.cos(SUN.lon * d) * c].map(x => -x);   // MapLibre negates it again
  const polar = Math.acos(Math.max(-1, Math.min(1, v[2]))) / d, az = Math.atan2(v[1], v[0]) / d - 90;
  const cur = map.getLight() || {};
  map.setLight({ ...cur, anchor: 'map', position: [1.15, az, polar] });
}

// ---------- camera, worked out from the route for any adventure (round 2), framed between the app's own controls
function safeRect() { const n = S.insets; return { l: 18 + n.left, r: innerWidth - 18 - n.right, t: n.top + 14, b: innerHeight - n.bottom - 14 }; }
function autoCamera() {
  const s = safeRect();
  const pts = S.basic ? S.frame : [...route.pts.filter((_, i) => i % Math.max(1, Math.floor(route.pts.length / 200)) === 0), route.pts.at(-1)];
  const bearing = S.basic ? S.mountain.bearing ?? 200 : Math.round(azimuth(route.pts[0], route.pts.at(-1)) / 5) * 5;
  const pitch = S.basic ? S.mountain.pitch ?? 58 : S.diag < 30 ? 62 : S.diag < 600 ? 54 : 46;
  const b = new maplibregl.LngLatBounds(pts[0], pts[0]); pts.forEach((p) => b.extend(p));
  const c0 = map.cameraForBounds(b, { bearing, padding: { top: s.t, bottom: innerHeight - s.b, left: 40, right: 40 } });
  map.jumpTo({ ...c0, bearing, pitch });
  const labelRoom = 80;
  for (let k = 0; k < 14; k++) {
    const P = pts.map((p) => map.project(p));
    const l = Math.min(...P.map((p) => p.x)), r = Math.max(...P.map((p) => p.x)) + labelRoom, t = Math.min(...P.map((p) => p.y)) - 14, bt = Math.max(...P.map((p) => p.y)) + 14;
    const sc = Math.min((s.r - s.l) / (r - l), (s.b - s.t) / (bt - t)) * 0.96;
    const cx = (l + r) / 2 - (s.l + s.r) / 2, cy = (t + bt) / 2 - (s.t + s.b) / 2;
    const ctr = map.project(map.getCenter());
    map.jumpTo({ center: map.unproject([ctr.x + cx, ctr.y + cy]), zoom: map.getZoom() + Math.log2(sc) * 0.8 });
    if (Math.abs(Math.log2(sc)) < 0.015 && Math.abs(cx) < 2 && Math.abs(cy) < 2) break;
  }
  if (S.basic) map.jumpTo({ zoom: map.getZoom() - 0.6 });   // a mountain needs room around it to read as a mountain
  return { center: map.getCenter().toArray(), zoom: map.getZoom(), pitch, bearing };
}
function autoCameraGlobe() {
  const s = safeRect(), here = at(route, frac).p, follow = S.latSpan > 20;
  const z = 1.5 + Math.log2(Math.min(s.r - s.l, s.b - s.t) * 1.06 / 390);
  // Refined: the globe sits in the middle of the space the app leaves free (between its top controls and its card).
  // Ethan, Dec 9 9:29 AM (approved change): the globe centres on the person's place, so the first view and Recenter both show it in the middle.
  return { center: [norm(here[0]), Math.max(-60, Math.min(60, here[1]))], zoom: z, pitch: 0, bearing: 0,
    padding: { top: S.insets.top, bottom: S.insets.bottom, left: 0, right: 0 } };
}
function limits() {
  if (S.globe) { map.setMaxBounds(null); map.setMinZoom(0.6); map.setMaxZoom(5); return; }
  map.setMinZoom(Math.max(0, cam.zoom - 2.5)); map.setMaxZoom(PACK.maxzoom + 2.5);
  const pts = S.basic ? S.frame : route.pts;
  const lons = pts.map((p) => p[0]), lats = pts.map((p) => p[1]), dx = (Math.max(...lons) - Math.min(...lons)) * 1.5 + 0.05, dy = (Math.max(...lats) - Math.min(...lats)) * 1.5 + 0.05;
  map.setMaxBounds([[Math.min(...lons) - dx, Math.min(...lats) - dy], [Math.max(...lons) + dx, Math.max(...lats) + dy]]);
}

// ---------- stop labels never overlap each other, the dot or the app's controls (round 2)
const hit = (a, b, m = 4) => a.left < b.right + m && a.right > b.left - m && a.top < b.bottom + m && a.bottom > b.top - m;
let layoutQueued = false;
function layoutLabels() {
  layoutQueued = false;
  if (!S) return;
  const ui = S.avoid.map(([x, y, w, h]) => ({ left: x, top: y, right: x + w, bottom: y + h }));
  const taken = [...ui, dotEl.getBoundingClientRect()], vis = [], c = map.getCenter();
  for (const m of marks) {
    let away = false;
    if (S.globe) { const p = m.lnglat; const cosd = Math.sin(c.lat * rad) * Math.sin(p[1] * rad) + Math.cos(c.lat * rad) * Math.cos(p[1] * rad) * Math.cos((p[0] - c.lng) * rad); away = cosd < 0.25; }
    m.el.classList.toggle('away', away);
    if (away) { m.el.classList.add('nolabel'); continue; }
    taken.push(m.el.querySelector('i').getBoundingClientRect());
    if (m.el.classList.contains('behind')) m.el.classList.add('nolabel'); else vis.push(m);
  }
  const nxt = marks.find((m) => m.f > frac + 1e-6);
  const prio = (m) => m === nxt ? 0 : m.kind === 'home' ? 1 : m === marks.at(-1) ? 1 : m === marks[0] ? 2 : m.minor ? 5 : 3;
  for (const m of vis.sort((a, b) => prio(a) - prio(b))) {
    m.el.classList.toggle('next', m === nxt);
    let placed = false;
    // with activity colours, names go above or below their pin first, so they never sit on the coloured line
    for (const side of S.spans ? ['above', 'below', 'right', 'left'] : ['right', 'left']) {
      for (const k of ['left', 'above', 'below']) m.el.classList.toggle(k, side === k); m.el.classList.remove('nolabel');
      const r = m.el.querySelector('span').getBoundingClientRect();
      const inside = r.left > 6 && r.right < innerWidth - 6 && r.top > 6 && r.bottom < innerHeight - 6;
      if (inside && !taken.some((t) => hit(t, r))) { taken.push(r); placed = true; break; }
    }
    if (!placed) m.el.classList.add('nolabel');
  }
}
const queueLayout = () => { if (!layoutQueued) { layoutQueued = true; requestAnimationFrame(() => { layoutLabels(); layoutCities(); }); } };
map.on('render', queueLayout);
function cameraPos() {
  const c = map.getCenter(), pitch = map.getPitch() * rad, bearing = map.getBearing() * rad;
  const mpp = 40075016.686 * Math.cos(c.lat * rad) / (512 * 2 ** map.getZoom());
  const D = 1.5 * map.getCanvas().clientHeight * mpp, back = D * Math.sin(pitch);
  const base = (map.getCameraTargetElevation ? map.getCameraTargetElevation() : map.queryTerrainElevation(c)) ?? 0;
  return { lng: c.lng - back * Math.sin(bearing) / (R * Math.cos(c.lat * rad)) / rad, lat: c.lat - back * Math.cos(bearing) / R / rad, alt: base + D * Math.cos(pitch) };
}
function behindTerrain(ll, cp) {   // a pin hidden behind a mountain is dimmed and loses its name
  if (!S || S.globe || !map.getTerrain()) return false;
  ll = maplibregl.LngLat.convert(ll);
  const p = map.project(ll);
  if (p.x < 0 || p.y < 0 || p.x > innerWidth || p.y > innerHeight) return false;
  const h = map.queryTerrainElevation(ll);
  if (h == null) return false;
  for (let i = 1; i < 30; i++) {
    const t = i / 30; if (t > 0.94) break;
    const g = map.queryTerrainElevation([cp.lng + (ll.lng - cp.lng) * t, cp.lat + (ll.lat - cp.lat) * t]);
    if (g != null && g > cp.alt + (h - cp.alt) * t + 40) return true;
  }
  return false;
}
function updateOcclusion() {
  if (!S) return;
  try {
    const cp = cameraPos();
    if (!Number.isFinite(cp.lng) || !Number.isFinite(cp.lat) || !Number.isFinite(cp.alt)) return;
    for (const m of marks) m.el.classList.toggle('behind', behindTerrain(m.lnglat, cp));
    if (dot.ll) dotEl.classList.toggle('behind', behindTerrain(dot.ll, cp));
  } catch (e) { console.warn('occlusion skipped', e && e.message); }
  queueLayout();
}
map.on('idle', updateOcclusion);
map.on('moveend', updateOcclusion);

// ---------- position: along the drawn line (along_m); or, for a mountain climbed from zero on its own start date (climbed_m with
// target_m, the summit height; contract section 9, height first), where the line's own terrain first reaches the height climbed;
// or by height between stops that carry heights
function fracFrom(pos) {
  if ('along_m' in pos) return S.loop ? (pos.along_m % route.len) / route.len : Math.min(1, pos.along_m / route.len);
  if ('target_m' in pos) {
    if (pos.climbed_m >= pos.target_m) return 1;
    let run = -Infinity, top = 0;
    for (const [f, h] of S.profile ?? []) { if (h > run) { run = h; top = f; } if (run >= pos.climbed_m) return f; }
    return top;   // higher than every terrain sample on the line but short of the summit: the line's highest point
  }
  const hs = marks.filter((m) => m.height_m != null).map((m) => [m.f, m.height_m]);
  if (hs.length < 2) return 0;
  const h = hs[0][1] + pos.climbed_m;
  if (h <= hs[0][1]) return 0;
  for (let i = 1; i < hs.length; i++) if (h <= hs[i][1]) return hs[i - 1][0] + (hs[i][0] - hs[i - 1][0]) * (h - hs[i - 1][1]) / ((hs[i][1] - hs[i - 1][1]) || 1);
  return 1;
}
function setProgress(f) {
  frac = Math.max(0, Math.min(1, f));
  if (!route) return;
  const [doneL, todoL] = split(route, frac);
  map.getSource('done')?.setData(S.spans ? spanLines(frac) : doneL); map.getSource('todo')?.setData(todoL);
  dot.setLngLat(at(route, frac).p);
  marks.forEach((m) => m.el.querySelector('i').classList.toggle('done', m.f <= frac + 1e-6));
  queueLayout();
}

// ---------- scenes
async function loadPack(p) {
  if (!p) return null;
  const r = await fetch(`packs/${p.id}/${p.version}/index.json`);
  if (!r.ok) return null;
  const j = await r.json();
  return { ...j, keys: new Set(j.keys) };
}
// Pins near each other overlap their tap areas: a tap goes to the dot it is on (12 px), else to the name label it is on,
// else to the nearest dot within 22 px, so a name always opens its own stop.
function pickStop(x, y) {
  let lab = null, near = null, best = Infinity;
  for (const m of marks) {
    if (m.el.classList.contains('away')) continue;
    if (!m.el.classList.contains('nolabel') && !m.el.classList.contains('behind')) {
      const r = m.el.querySelector('span').getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) lab = m;
    }
    const r = m.el.querySelector('i').getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2), d = dx * dx + dy * dy;
    if (d < best) { best = d; near = m; }
  }
  if (near && best <= 144) return near;
  return lab || (best <= 484 ? near : null);
}
let lastShowKeys = null;
// (Dec 12) A newer show always wins: an older one still waiting on a file stops, so a stand-in start never draws over the saved one.
let showSeq = 0;
async function show(P) {
  const seq = ++showSeq; const stale = () => seq !== showSeq;
  showT = performance.now(); firstSent = false;
  // (Dec 12, flat-globe fix) The page tells the app it is ready before the map's own style has finished loading; a show
  // arriving in that gap made setProjection throw, so nothing was drawn and the app fell back to the flat globe. Wait for it.
  while (!map.isStyleLoaded()) { await new Promise((r) => setTimeout(r, 30)); if (stale()) return; }
  lastShowKeys = { top: Object.keys(P).sort(), stop: P.stops[0] ? Object.keys(P.stops[0]).sort() : [] };
  $('veil').classList.remove('gone');
  const pk = await loadPack(P.pack);
  if (stale()) return;
  if (!pk) { send('error', { code: 'pack_unavailable' }); send('fallback', { reason: 'pack_unavailable' }); return; }
  if (P.lighting) LIGHT = P.lighting;
  if (P.scene === 'mountain') {   // HOOK: the Mountain Climbs scene (height band, gauge) plugs in here as scenes/mountain.js
    try { const mod = await import('./scenes/mountain.js'); if (mod?.install) { await mod.install({ map, maplibregl, payload: P, pack: pk, send, lighting }); return; } }
    catch { send('error', { code: 'mountain_scene_unavailable' }); }
    if (!P.route) return showMountain(P, pk);   // built-in stand-in: terrain, summit pin and the height band
  }
  PACK = pk; tileCache.clear();
  const lons = P.route.map((p) => p[0]), lats = P.route.map((p) => p[1]);
  S = { ...P, globe: P.scene === 'globe', loop: !!P.loop, insets: P.insets ?? { top: 0, right: 0, bottom: 0, left: 0 }, avoid: (P.avoid ?? []),
    diag: hav([Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]) / 1000, latSpan: Math.max(...lats) - Math.min(...lats), lead: P.spans ? -20 : P.scene === 'globe' && Math.max(...lats) - Math.min(...lats) > 20 ? 25 : 15 };   // with activity colours: look back along the coloured line
  S.fitz = Math.max(3, Math.min(13, Math.log2(39136 / Math.max(S.diag, 1))));
  route = prep(P.route);
  map.setProjection({ type: S.globe ? 'globe' : 'mercator' });
  map.setMaxBounds(null); map.setMinZoom(0); map.setMaxZoom(22);
  if (S.globe && !borders) { try { borders = await (await fetch('assets/borders110.geojson')).json(); } catch { borders = null; } }
  if (stale()) return;
  if (S.globe && !admin1) { try { admin1 = await (await fetch('assets/admin1_lines.geojson')).json(); } catch { admin1 = null; } }
  if (stale()) return;
  if (S.globe && !places) { try { places = (await (await fetch('assets/places.json')).json()).places; } catch { places = []; } }
  if (stale()) return;
  NIGHT = S.globe && P.night_pack ? await loadPack(P.night_pack) : null;
  if (stale()) return;
  addLayers(); light(LIGHT);
  marks.forEach((m) => m.pin.remove());
  marks = P.stops.map((st) => {
    const el = document.createElement('div');
    el.className = 'cp' + (st.minor ? ' minor' : '') + (st.kind === 'home' ? ' home' : '');
    el.appendChild(document.createElement('i'));
    const sp = document.createElement('span'); sp.textContent = st.name; el.appendChild(sp);
    el.addEventListener('click', (e) => { const m = pickStop(e.clientX, e.clientY); if (m) send('tapStop', { id: m.id }); });
    const along = st.along_m ?? alongOf(route, [st.lon, st.lat]);
    return { el, id: st.id, kind: st.kind, minor: !!st.minor, height_m: st.height_m, lnglat: [st.lon, st.lat], f: along / route.len, pin: new Pin(el).setLngLat([st.lon, st.lat]).addTo(map) };
  });
  if ('target_m' in P.position && PACK.dem) S.profile = await lineProfile();
  if (stale()) return;
  frac = fracFrom(P.position);
  cam = S.globe ? autoCameraGlobe() : autoCamera();
  dotEl.classList.toggle('arrow', S.globe); dotEl.innerHTML = S.globe ? ARROW : '';
  if (S.globe) {
    flagEl.querySelector('span').textContent = 'Start · ' + (P.start_name || 'your home');
    flag.setLngLat(route.pts[0]).addTo(map);
  } else flag.remove();
  map.jumpTo(cam); limits(); setProgress(frac); dot.addTo(map); aimArrow();
  reveal(P);
}
function reveal(P) {
  map.once('idle', () => {   // fit again once the terrain has real heights, then reveal
    cam = S.globe ? autoCameraGlobe() : autoCamera(); limits(); map.jumpTo(cam); setProgress(frac);
    const done = () => {
      if (firstSent) return; firstSent = true;
      $('veil').classList.add('gone');
      send('firstFrame', { ms: Math.round(performance.now() - showT) });
      if (P.probe) setTimeout(probe, 650);
    };
    map.once('idle', done);
  });
}

// ---------- a mountain shown by height alone (stand-in until the Mountain Climbs scene module plugs in)
// The band is the terrain's own contour at (start height + height climbed), traced from the pack's terrain tiles.
async function demGrid(z, x, y) {
  const raw = await packBytes('dem', z, x, y);
  if (!raw) return null;
  const bmp = await createImageBitmap(new Blob([raw]), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const g = new OffscreenCanvas(256, 256).getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0);
  const d = g.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
  return h;
}
// terrain height along the drawn line, sampled from the pack (tools/line_profile.py does the same for the app's simple map)
async function lineProfile() {
  const z = PACK.dem.maxzoom, N = 2 ** z, grids = new Map(), out = [];
  const steps = Math.min(1500, Math.max(200, Math.round(route.len / 25)));
  for (let k = 0; k <= steps; k++) {
    const f = k / steps, p = at(route, f).p;
    const X = (p[0] + 180) / 360 * N, Y = (1 - Math.log(Math.tan(p[1] * rad) + 1 / Math.cos(p[1] * rad)) / Math.PI) / 2 * N;
    const tx = Math.floor(X), ty = Math.floor(Y), key = `${tx}/${ty}`;
    if (!grids.has(key)) grids.set(key, await demGrid(z, tx, ty));
    const h = grids.get(key); if (!h) continue;
    const px = Math.min(255, Math.max(0, Math.floor((X - tx) * 256))), py = Math.min(255, Math.max(0, Math.floor((Y - ty) * 256)));
    out.push([f, h[py * 256 + px]]);
  }
  return out;
}
async function contour(level) {
  const z = PACK.dem.maxzoom, [w, s, e, n] = PACK.bounds, N = 2 ** z;
  const tx = (lon) => (lon + 180) / 360 * N, ty = (lat) => (1 - Math.log(Math.tan(lat * rad) + 1 / Math.cos(lat * rad)) / Math.PI) / 2 * N;
  const segs = [];
  for (let y = Math.floor(ty(n)); y <= Math.floor(ty(s)); y++) for (let x = Math.floor(tx(w)); x <= Math.floor(tx(e)); x++) {
    const h = await demGrid(z, x, y); if (!h) continue;
    const ll = (px, py) => { const X = x + (px + 0.5) / 256, Y = y + (py + 0.5) / 256;
      return [Math.round((X / N * 360 - 180) * 1e7) / 1e7, Math.round(Math.atan(Math.sinh(Math.PI * (1 - 2 * Y / N))) / rad * 1e7) / 1e7]; };
    for (let j = 0; j < 255; j++) for (let i = 0; i < 255; i++) {   // marching squares on each 2x2 cell
      const a = h[j * 256 + i], b = h[j * 256 + i + 1], c = h[(j + 1) * 256 + i + 1], d = h[(j + 1) * 256 + i];
      const pts = [];
      const cut = (p, q, x0, y0, x1, y1) => { if ((p < level) !== (q < level)) { const t = (level - p) / (q - p); pts.push(ll(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)); } };
      cut(a, b, i, j, i + 1, j); cut(b, c, i + 1, j, i + 1, j + 1); cut(d, c, i, j + 1, i + 1, j + 1); cut(a, d, i, j, i, j + 1);
      if (pts.length === 2) segs.push(pts); else if (pts.length === 4) { segs.push([pts[0], pts[1]]); segs.push([pts[2], pts[3]]); }
    }
  }
  // join the little segments into lines, so the glow has no beads where segments meet
  const key = (p) => p[0] + ',' + p[1], ends = new Map(), used = new Set(), lines = [];
  segs.forEach((sg, i) => { for (const p of sg) { const k = key(p); (ends.get(k) ?? ends.set(k, []).get(k)).push(i); } });
  const nextSeg = (p, from) => (ends.get(key(p)) ?? []).find((k) => k !== from && !used.has(k));
  for (let i = 0; i < segs.length; i++) {
    if (used.has(i)) continue; used.add(i);
    const line = [...segs[i]];
    for (const dir of [1, -1]) {
      let cur = i, tip = dir === 1 ? line.at(-1) : line[0];
      for (let k = nextSeg(tip, cur); k !== undefined; k = nextSeg(tip, cur)) {
        used.add(k); const [p, q] = segs[k]; const far = key(p) === key(tip) ? q : p;
        if (dir === 1) line.push(far); else line.unshift(far);
        cur = k; tip = far;
      }
    }
    if (line.length > 6) lines.push(line);
  }
  return { type: 'Feature', properties: { height_m: level }, geometry: { type: 'MultiLineString', coordinates: lines } };
}
async function showMountain(P, pk) {
  PACK = pk; tileCache.clear();
  const M = P.mountain, sm = [M.summit_lon, M.summit_lat];
  S = { ...P, globe: false, basic: true, loop: false, insets: P.insets ?? { top: 0, right: 0, bottom: 0, left: 0 }, avoid: P.avoid ?? [], diag: 2, latSpan: 0, fitz: 14, frame: [sm] };
  route = null; frac = 0;
  map.setProjection({ type: 'mercator' }); map.setMaxBounds(null); map.setMinZoom(0); map.setMaxZoom(22);
  addLayers(); light(LIGHT);
  marks.forEach((m) => m.pin.remove()); dot.remove(); flag.remove();
  marks = P.stops.map((st) => {
    const el = document.createElement('div');
    el.className = 'cp' + (st.kind === 'summit' ? ' summit' : '');
    el.appendChild(document.createElement('i'));
    const sp = document.createElement('span'); sp.textContent = st.name; el.appendChild(sp);
    el.addEventListener('click', () => send('tapStop', { id: st.id }));
    return { el, id: st.id, kind: st.kind, minor: false, height_m: st.height_m, lnglat: [st.lon, st.lat], f: 1, pin: new Pin(el).setLngLat([st.lon, st.lat]).addTo(map) };
  });
  const band = await contour((M.start_m ?? 0) + P.position.climbed_m);
  map.getSource('band')?.setData(band); S.band = band;
  // frame the summit and the part of the band within radius_m of it
  const rM = M.radius_m ?? 1300, near = (p) => hav(p, sm) < rM;
  S.frame = [sm, ...band.geometry.coordinates.flat().filter(near).filter((_, i) => i % 8 === 0)];
  cam = autoCamera(); map.jumpTo(cam); limits();
  reveal(P);
}
// Smoothness probe: a 3-second scripted camera move; frame times from requestAnimationFrame.
async function probe() {
  const before = { center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() };
  const times = [];
  let on = true;
  const tick = (t) => { times.push(t); if (on) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  if (S.globe) map.easeTo({ center: [before.center.lng + 40, before.center.lat], duration: 3000, easing: (t) => t, essential: true });
  else map.easeTo({ bearing: before.bearing + 36, duration: 3000, easing: (t) => t, essential: true });
  await new Promise((r) => setTimeout(r, 3050));
  on = false;
  map.jumpTo(before);
  const iv = times.slice(1).map((t, i) => t - times[i]).sort((a, b) => a - b);
  const q = (p) => iv.length ? iv[Math.min(iv.length - 1, Math.floor(p * iv.length))] : 9999;
  const heap = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e5) / 10 : undefined;
  send('perf', { fps_median: Math.round(1000 / q(0.5) * 10) / 10, frame_ms_p95: Math.round(q(0.95)), frames: iv.length, ...(heap ? { heap_mb: heap } : {}) });
}
function handle(type, p) {
  if (type === 'show') return show(p);
  if (!S) return;
  if (type === 'recenter') { cam = S.globe ? autoCameraGlobe() : cam; map.flyTo({ ...cam, duration: 1400, curve: 1.25, essential: true }); }
  if (type === 'setUnits') S.units = p.units;   // the page shows no numbers; the app formats them
  if (type === 'setLighting') light(p.preset);
  if (type === 'pause') { paused = true; map.stop(); document.body.classList.add('paused'); }
  if (type === 'resume') { paused = false; document.body.classList.remove('paused'); map.triggerRepaint(); refreshLive(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { map.stop(); document.body.classList.add('paused'); } else if (!paused) { document.body.classList.remove('paused'); refreshLive(); } });

// PROTOTYPE ONLY: read-only test hooks for the headless harness (removed for the apps)
window.__engine = { routeStart: () => route && route.pts[0], lastShowKeys: () => lastShowKeys, map: () => map, state: () => ({ frac, scene: S?.scene, pack: PACK && { id: PACK.id, version: PACK.version }, marks: marks.map((m) => ({ id: m.id, f: m.f, label: !m.el.classList.contains('nolabel') && !m.el.classList.contains('away') })), firstSent, paused, lighting: LIGHT, lightStat }),
  ids: () => ({ layers: map.getStyle().layers.map((l) => l.id), sources: Object.keys(map.getStyle().sources), terrain: map.getTerrain() }),
  project: (ll) => { const p = map.project(ll); return [p.x, p.y]; }, routePts: () => route && route.pts, frac: () => frac,
  band: () => S?.band ?? null, profile: () => S?.profile ?? null, sendRaw: (s) => port?.postMessage(s) };

handler = handle;
ready = true; sendReady();
for (const m of inbox.splice(0)) handle(m.type, m.payload);
}
