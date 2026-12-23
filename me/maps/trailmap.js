// InneRISE adventure map: one page for trail adventures, the same file on iPhone and Android (v1, Appalachian Trail first).
// Draws the approved terrain (an offline PMTiles pack), the route split at the member's progress (electric green done,
// thin neutral remaining), the start, positions, progressively discovered checkpoint labels and subtle state lines.
// The app owns every number, card and button; this page only draws the map. Bridge: JSON {v:1, type, id, payload},
// validated on arrival, same transport as the globe engine (iPhone webkit handler "innerise" / Android MessagePort).
// It reads only from its own origin (the app's local scheme), so it works offline. No third-party services.
// WEBSITE COPY (innerise.app/me/maps): same file as the iPhone's (iphone-camino-map-2026-12-19), except where packs are read from
// and that no detail part is "on the device" (the page that opens the map sends each one through 'detailChunk').
import * as maplibregl from './vendor/maplibre-gl.mjs';
import { PMTilesLite } from './pmtiles-lite.js';

const T0 = performance.now();
// Website copy: the first seven packs are on the website's own Cloudflare hosting (Ethan 12-18 9:17 AM); the rest are read
// straight from InneRISE's public adventure-maps storage, the same files and versions the apps download (Ethan 12-19 1:12 PM).
const LOCAL_PACKS = new Set(['appalachian-trail', 'everest']);
const packRoot = (id) => (LOCAL_PACKS.has(id) ? new URL('packs/', location.href).href : 'https://kwutqztnpweecycahxon.supabase.co/storage/v1/object/public/adventure-maps/');
// ---------------------------------------------------------------- bridge
let port = null, seq = 0, ready = false; const inbox = [], outbox = [];
addEventListener('message', (e) => {
  if (port || e.source !== window.parent || e.data !== 'innerise-bridge-v1' || !e.ports?.[0]) return;
  port = e.ports[0]; port.onmessage = (ev) => receive(ev.data); port.start?.(); for (const s of outbox.splice(0)) port.postMessage(s);
});
window.inneriseBridge = Object.freeze({ receive: (s) => receive(s) });
function send(type, payload = {}) {
  const s = JSON.stringify({ v: 1, type, id: `t${++seq}`, payload });
  if (window.webkit?.messageHandlers?.innerise) window.webkit.messageHandlers.innerise.postMessage(s);
  else if (port) port.postMessage(s); else outbox.push(s);
}
class Bad extends Error {}
const bad = (w) => { throw new Bad(w); };
const num = (lo, hi) => (x, p) => (typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi ? x : bad(p));
const str = (max, re) => (x, p) => (typeof x === 'string' && x.length >= 1 && x.length <= max && (!re || re.test(x)) ? x : bad(p));
const bool = (x, p) => (typeof x === 'boolean' ? x : bad(p));
const arr = (f, lo, hi) => (x, p) => (Array.isArray(x) && x.length >= lo && x.length <= hi ? x.map((v, i) => f(v, `${p}[${i}]`)) : bad(p));
const obj = (shape, req = []) => (x, p) => {
  if (!x || typeof x !== 'object' || Array.isArray(x)) bad(p); const o = {};
  for (const k of Object.keys(shape)) { if (x[k] === undefined) { if (req.includes(k)) bad(`${p}.${k}`); continue; } o[k] = shape[k](x[k], `${p}.${k}`); }
  return o;
};
const PX = num(0, 4000);
const SCHEMA = {
  // miles: the participant's accumulated adventure miles exactly as the app shows them (never changed here).
  // reached: optional, checkpoints the app already knows were reached (kept as a floor, so labels never disappear).
  show: obj({
    pack: obj({ id: str(48, /^[a-z0-9][a-z0-9-]*$/), version: num(1, 1e6) }, ['id', 'version']),
    participants: arr(obj({ id: str(64), name: str(40), miles: num(0, 1e5), me: bool, slot: num(0, 1e4) }, ['id', 'miles']), 1, 60),
    reached: num(0, 1000),
    insets: obj({ top: PX, right: PX, bottom: PX, left: PX }),
    view: (x, p) => (x === 'me' || x === 'whole' || x === 'camera' ? x : bad(p)),
    camera: obj({ lng: num(-180, 180), lat: num(-90, 90), zoom: num(0, 24), pitch: num(0, 90), bearing: num(-360, 360) }, ['lng', 'lat', 'zoom']),
    units: (x, p) => (x === 'mi' || x === 'km' ? x : bad(p)),   // distance unit for the next stop's "to go" line (default mi)
    meZoom: num(5, 16),   // optional: the zoom the map opens at on the participant and returns to on recenter (default ME_ZOOM)
  }, ['pack', 'participants']),
  recenter: obj({}), whole: obj({}),
  // the website's Trail Tracker (Ethan 12-21): fly to a participant's place, in the same miles as show's participants
  goTo: obj({ miles: num(0, 1e5), bottom: PX }, ['miles']),
  // a downloaded regional detail file, by its manifest.detailChunks path (only files the pack lists are accepted)
  // an optional finer height file (manifest.hiresElevation) that has just been downloaded (on, the default) or deleted (on: false)
  hiresElevation: obj({ pack: obj({ id: str(48, /^[a-z0-9][a-z0-9-]*$/) }, ['id']), path: str(120, /^hires\/[a-z0-9_-]+\.pmtiles$/), on: bool }, ['pack', 'path']),
  detailChunk: obj({ pack: obj({ id: str(48, /^[a-z0-9][a-z0-9-]*$/) }, ['id']), path: str(120, /^detail\/[a-z0-9_-]+\.pmtiles$/) }, ['pack', 'path']),
};
function receive(s) {
  let ref = null;
  try {
    if (typeof s !== 'string' || s.length > 65536) bad('message');
    let m; try { m = JSON.parse(s); } catch { bad('not_json'); }
    if (!m || m.v !== 1 || typeof m.id !== 'string') bad('envelope'); ref = m.id;
    if (!Object.hasOwn(SCHEMA, m.type)) bad('type_not_allowed');
    const pl = SCHEMA[m.type](m.payload ?? {}, 'payload');
    if (!ready) { inbox.push([m.type, pl]); return; }
    handle(m.type, pl);
  } catch (e) {
    if (e instanceof Bad) send('error', { code: 'bad_message', ref, field: String(e.message).slice(0, 60) });
    else { console.warn(e); send('error', { code: 'handler_failed', ref }); }
  }
}

// ---------------------------------------------------------------- pack
const CLEAR_PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0)).buffer;
let P = null;   // { id, version, manifest, terrain: PMTilesLite, route: {coords, miles}, cps, appToNps, states, labels }
async function loadPack(id, version) {
  if (P && P.id === id && P.version === version) return P;
  const base = `${packRoot(id)}${id}/${version}/`;
  const get = async (f, how) => { const r = await fetch(base + f); if (!r.ok) throw new Error(`pack_file_missing:${f}`); return how === 'buf' ? r.arrayBuffer() : r.json(); };
  const man = await get('manifest.json');
  const [tb, route, cps, states, labels] = await Promise.all([get(man.terrain, 'buf'), get(man.route), get(man.checkpoints), get(man.stateLines), get(man.stateLabels)]);
  const terrain = await new PMTilesLite(tb).init();
  stage(0.4);
  // optional higher-detail terrain (same approved look, closer zooms); the map works without it.
  // Either one bundled file (private build: man.detail) or downloaded regional chunks (man.detailChunks) that arrive
  // after the overview is on screen: whichever are on the device now load here, the rest through 'detailChunk'.
  const detail = [];
  if (man.detail) { try { detail.push(await new PMTilesLite(await get(man.detail, 'buf')).init()); } catch { send('error', { code: 'detail_unavailable' }); } }
  const detailPaths = new Set();
  // Website copy: no part is "on the device", so none loads here; the page that opens the map sends each part through
  // 'detailChunk', the one around the person first, only after the overview is on screen (the app's own order).
  // optional real-place layer (towns, peaks, lakes, rivers, landmarks with the zoom each name appears from); the map works without it
  let places = null; if (man.places) { try { places = await get(man.places); } catch { /* older pack */ } }
  // (Ethan 12-14 11:57 AM) real 3D mountain geometry: only a pack whose manifest names "elevation" (Terrain-RGB tiles)
  // gets 3D terrain and a tilted camera. Packs without it (the Appalachian Trail) are drawn exactly as before.
  let dem = null; if (man.elevation) { try { dem = await new PMTilesLite(await get(man.elevation, 'buf')).init(); } catch { send('error', { code: 'elevation_unavailable' }); } }
  // (Ethan 12-14 4:38 PM) the live light's own edge tiles: heights fade out with the colour, so the light never shades the
  // hidden drop under the model's edge. Tiles it lacks come from the elevation file.
  let demLight = null; if (dem && man.elevationLight) { try { demLight = await new PMTilesLite(await get(man.elevationLight, 'buf')).init(); } catch { /* light uses the elevation file */ } }
  // Optional finer heights for any 3D mountain (Ethan 12-15): manifest.hiresElevation lists files the person may download. Those
  // already on the device load here, the rest through 'hiresElevation'. The map is complete without them.
  const hires = []; if (dem) for (const c of man.hiresElevation || []) { try { hires.push(Object.assign(await new PMTilesLite(await get(c.path, 'buf')).init(), { path: c.path })); } catch { /* not downloaded */ } }
  // Optional wall model (climbing packs, manifest.wallModel, Dec 23): a big wall or tower as one measured 3D shape. The map works without it.
  let wall = null; if (dem && man.wallModel) { try { wall = await loadWall(get, man.wallModel); } catch { send('error', { code: 'wall_unavailable' }); } }
  P = { id, version, man, terrain, detail, detailPaths, places, dem, demLight, hires, wall, getBuf: (f) => get(f, 'buf'), route: { coords: route.geometry.coordinates, miles: route.properties.miles, breaks: route.properties.breaks ?? [], elev: route.properties.elevM ?? null, viewBearings: route.properties.viewBearings ?? null }, cps: cps.checkpoints, appToNps: cps.appToNps, states, labels };
  document.documentElement.classList.toggle('everest', id === 'everest');   // its dots keep their size (trailmap.css)
  return P;
}
// The closest height zoom on this device: the finest optional file here, else the pack's own.
const demMax = () => Math.max(P.dem.h.maxZoom, ...P.hires.map((f) => f.h.maxZoom));
// A height tile closer than the pack's own: from an optional file, else the pack's closest tile enlarged smoothly, so every tile
// exists and the ground never jumps where a finer file ends.
async function fineHeights(z, x, y, light) {
  for (const f of P.hires) { const t = z >= f.h.minZoom && z <= f.h.maxZoom ? await f.tile(z, x, y) : null; if (t) return t; }
  return (light && P.demLight && await enlarged(P.demLight, z, x, y)) || enlarged(P.dem, z, x, y);
}
const parsedHeights = new WeakMap();   // file -> its last few closest tiles as numbers
async function enlarged(file, z, x, y) {
  const top = file.h.maxZoom, k = z - top, n = 2 ** k, px = x >> k, py = y >> k, key = `${px}/${py}`;
  if (!parsedHeights.has(file)) parsedHeights.set(file, new Map()); const kept = parsedHeights.get(file);
  let h = kept.get(key);
  if (h === undefined) {
    const t = await file.tile(top, px, py); h = null;
    if (t) {
      const im = await createImageBitmap(new Blob([t], { type: 'image/png' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
      const g = new OffscreenCanvas(256, 256).getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); im.close?.(); const d = g.getImageData(0, 0, 256, 256).data;
      h = new Float32Array(65536); for (let i = 0; i < 65536; i++) h[i] = d[i * 4] * 65536 + d[i * 4 + 1] * 256 + d[i * 4 + 2];
    }
    kept.set(key, h); if (kept.size > 8) kept.delete(kept.keys().next().value);
  }
  if (!h) return null;
  const c = new OffscreenCanvas(256, 256), g = c.getContext('2d'), o = g.createImageData(256, 256), ox = (x - px * n) / n * 256, oy = (y - py * n) / n * 256;
  const at = (off, i) => { const f = Math.min(255, Math.max(0, off + (i + 0.5) / n - 0.5)), a = Math.floor(f); return [a, Math.min(255, a + 1), f - a]; };
  for (let j = 0; j < 256; j++) {
    const [y0, y1, wy] = at(oy, j);
    for (let i = 0; i < 256; i++) {
      const [x0, x1, wx] = at(ox, i), q = (j * 256 + i) * 4;
      const v = Math.round((h[y0 * 256 + x0] * (1 - wx) + h[y0 * 256 + x1] * wx) * (1 - wy) + (h[y1 * 256 + x0] * (1 - wx) + h[y1 * 256 + x1] * wx) * wy);
      o.data[q] = v >> 16; o.data[q + 1] = (v >> 8) & 255; o.data[q + 2] = v & 255; o.data[q + 3] = 255;
    }
  }
  g.putImageData(o, 0, 0); return new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
}
// app miles -> NPS mile, piecewise linear through the verified checkpoint pairs (never changes the app's miles)
function toNps(m) {
  const t = P.appToNps; if (m <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (m <= t[i][0]) return t[i - 1][1] + (m - t[i - 1][0]) / (t[i][0] - t[i - 1][0]) * (t[i][1] - t[i - 1][1]);
  return t[t.length - 1][1];
}
function idxAt(mile) { const a = P.route.miles; let lo = 0, hi = a.length - 1; while (lo < hi - 1) { const m = (lo + hi) >> 1; if (a[m] <= mile) lo = m; else hi = m; } return lo; }
function pointAt(mile) {
  const a = P.route.miles, c = P.route.coords; const i = idxAt(mile), j = Math.min(i + 1, a.length - 1);
  const f = a[j] === a[i] ? 0 : Math.min(1, Math.max(0, (mile - a[i]) / (a[j] - a[i])));
  return [c[i][0] + f * (c[j][0] - c[i][0]), c[i][1] + f * (c[j][1] - c[i][1])];
}
// Open breaks (Te Araroa, Ethan 12-15 4:45 PM): route.properties.breaks = [{ at, name, kind }], where 'at' is the last point
// before a crossing the walkers make by boat or around (harbour, strait, river, lake). Both banks share one mile, so a
// crossing adds no distance and the position moves straight to the far bank; no line is ever drawn across it.
function pieces(coords) {
  const cuts = P.route.breaks.map((b) => b.at).filter((a) => a < coords.length - 1).sort((a, b) => a - b);
  if (!cuts.length) return { type: 'LineString', coordinates: coords };
  const out = []; let from = 0;
  for (const a of cuts) { if (a + 1 - from >= 2) out.push(coords.slice(from, a + 1)); from = a + 1; }
  if (coords.length - from >= 2) out.push(coords.slice(from));
  return out.length === 1 ? { type: 'LineString', coordinates: out[0] } : { type: 'MultiLineString', coordinates: out };
}
function doneLine(mile) {
  if (mile <= 0) return null;
  const i = idxAt(mile); return { type: 'Feature', properties: {}, geometry: pieces([...P.route.coords.slice(0, i + 1), pointAt(mile)]) };
}

// ---------------------------------------------------------------- map
// the worker comes from the app bundle, run as a blob (CSP worker-src blob:), exactly like the globe engine
send('progress', { f: 0.1 });   // the map's code is in (the app's ring)
{ const wsrc = await (await fetch('vendor/maplibre-gl-worker.mjs')).text(); maplibregl.setWorkerUrl(URL.createObjectURL(new Blob([wsrc], { type: 'text/javascript' }))); }
// How far opening has come, for the app's ring (Ethan 12-16 2:38 PM): real steps only, never back, never full before the map
// shows. The map's code 0.1 and 0.15, page ready 0.2, the map's files read 0.4, heights 0.45, layers set 0.5, then the ground's pieces as they are ready, up to 0.95.
let opening = false, opened = 0, asked = 0, got = 0;
function stage(f) { f = Math.min(0.95, f); if (!opening || f < opened + 0.03) return; opened = f; send('progress', { f: +f.toFixed(3) }); }
maplibregl.addProtocol('advt', async (params) => {
  asked++;
  try { return await groundPiece(params); } finally { got++; if (opened >= 0.5) stage(0.5 + 0.45 * got / Math.max(asked, 12)); }
});
async function groundPiece(params) {
  const [, , pid, kind, z, x, y] = params.url.split('/');   // advt://<pack id>/<base|detail>/z/x/y
  if (!P || pid !== P.id) throw Object.assign(new Error('not this pack'), { status: 404 });
  let t = null;
  if (kind === 'detail') { for (const c of P.detail) { t = await c.tile(+z, +x, +y); if (t) break; } }
  else if ((kind === 'dem' || kind === 'demlight') && P.dem && +z > P.dem.h.maxZoom) t = await fineHeights(+z, +x, +y, kind === 'demlight');
  else if (kind === 'dem') { if (P.dem) t = await P.dem.tile(+z, +x, +y); }
  else if (kind === 'demlight') { if (P.demLight) t = await P.demLight.tile(+z, +x, +y); if (!t && P.dem) t = await P.dem.tile(+z, +x, +y); }
  else t = await P.terrain.tile(+z, +x, +y);
  // 3D maps (Ethan 12-14 4:38 PM, "when you pull it down it stretches"): a missing colour tile is sent as a clear one. With a
  // 404 the 3D view drapes the ground there with a neighbouring tile's edge pixels, drawn as long stretched streaks.
  if (!t && P.dem && (kind === 'base' || kind === 'detail')) return { data: CLEAR_PNG.slice(0) };
  if (!t) throw Object.assign(new Error('no tile'), { status: 404 });   // outside the corridor: transparent, nothing drawn
  return { data: t.buffer.slice(t.byteOffset, t.byteOffset + t.byteLength) };
}
send('progress', { f: 0.15 });
const map = new maplibregl.Map({
  container: 'map', attributionControl: false, pixelRatio: Math.min(devicePixelRatio || 1, 3), fadeDuration: 100,
  // memory (Ethan 12-14 10:05 PM: Everest's map shut down for ~30 s on his phone): keep fewer old tiles around
  maxTileCacheZoomLevels: 3,
  dragRotate: false, touchPitch: false, pitchWithRotate: false, keyboard: false, maxPitch: 0, renderWorldCopies: false,
  // (Ethan 12-14 4:38 PM, "when you pull it down it stretches") no tile skirts: the 3D model ends in clear space, and a
  // skirt under a tile edge showed through it as long stretched streaks hanging below the model. Flat maps have no terrain.
  // Its length is set in addLayers (tileSkirt): still zero wherever the model's edge is in view.
  style: { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': 'rgba(0,0,0,0)' } }] },
  center: [-76.5, 40.3], zoom: 5,
  transformCameraUpdate: (c) => (P?.man.continuous && S && !(P.wholeZoom != null && c.zoom <= P.wholeZoom + 0.6) ? { center: withinArea(withinDetail(c.center, c.zoom, c.padding), c.zoom, c.padding) }
    : P && S && P.id !== 'appalachian-trail' ? { center: nearTrail(c.center, c.zoom) } : {}),
});
// Continuous maps (manifest.continuous, Ethan 12-16: "a continuous geographical landscape extending beyond the phone screen"):
// the landscape has no edge. The map stops at the end of the drawn area, and the closer the zoom, the nearer the middle of the
// screen stays to the route, so everything in view is always drawn from the detail made for that zoom (manifest.rings:
// [[tile zoom, km either side of the route], ...]), on any screen size. The limit changes smoothly with the zoom.
const mxy = (lng, lat) => [lng / 360 + 0.5, 0.5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / (2 * Math.PI)];
let routeXY = null;
// how far the screen reaches from the map's middle point, which the app's margins (buttons, cards) push off the screen's middle
const reachPx = (p = {}) => { const x = innerWidth / 2 + ((p.left || 0) - (p.right || 0)) / 2, y = innerHeight / 2 + ((p.top || 0) - (p.bottom || 0)) / 2; return { l: x, r: innerWidth - x, t: y, b: innerHeight - y }; };
function detailReach(zoom, lat, pd) {   // how far from the route the middle of the screen may be, in metres
  const q = reachPx(pd), diag = Math.hypot(Math.max(q.l, q.r), Math.max(q.t, q.b)), at = P.man.rings.map(([z, km]) => { const from = z - 1.5; return [from, Math.max(1500, km * 1000 - diag * 78271.517 * Math.cos(lat * Math.PI / 180) / 2 ** from)]; });
  if (zoom <= at[0][0]) return at[0][1] * 2 ** ((at[0][0] - zoom) * 3);
  for (let i = 1; i < at.length; i++) if (zoom <= at[i][0]) { const f = zoom - at[i - 1][0]; return at[i - 1][1] * (at[i][1] / at[i - 1][1]) ** (f / (at[i][0] - at[i - 1][0])); }
  return at[at.length - 1][1];
}
const fromXY = (x, y) => new maplibregl.LngLat((x - 0.5) * 360, (Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) * 2 - Math.PI / 2) * 180 / Math.PI);
function withinArea(center, zoom, pd) {   // the whole screen inside the drawn area
  const b = P.terrain.h.bounds, [x0, y1] = mxy(b[0], b[1]), [x1, y0] = mxy(b[2], b[3]), k = 1 / (512 * 2 ** zoom), q = reachPx(pd), [x, y] = mxy(center.lng, center.lat);
  const fit = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v))), X = fit(x, x0 + q.l * k, x1 - q.r * k), Y = fit(y, y0 + q.t * k, y1 - q.b * k);
  return X === x && Y === y ? center : fromXY(X, Y);
}
// Strip maps (every trail but the Appalachian Trail): the land is a band along the trail, so the middle of the screen stays
// within about a quarter of a screen of the trail line; you can't end up looking at a screen of plain blue (Ethan 12-22).
function nearTrail(center, zoom) { if (P.wholeZoom == null || zoom <= P.wholeZoom + 0.6) return center; return holdNear(center, 0.25 * Math.min(innerWidth, innerHeight) / (512 * 2 ** zoom)); }
function withinDetail(center, zoom, pd) { return holdNear(center, detailReach(zoom, center.lat, pd) / (40075016.686 * Math.cos(center.lat * Math.PI / 180))); }
function holdNear(center, lim) {
  if (routeXY?.id !== P.id) { const a = P.route.coords.map((c) => mxy(c[0], c[1])); routeXY = { id: P.id, a }; }
  const [x, y] = mxy(center.lng, center.lat), a = routeXY.a;
  let best = Infinity, bx = x, by = y;
  for (let i = 1; i < a.length; i++) {
    const ax = a[i - 1][0], ay = a[i - 1][1], dx = a[i][0] - ax, dy = a[i][1] - ay, n = dx * dx + dy * dy, t = n ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / n)) : 0;
    const qx = ax + t * dx, qy = ay + t * dy, d = (x - qx) ** 2 + (y - qy) ** 2; if (d < best) { best = d; bx = qx; by = qy; }
  }
  best = Math.sqrt(best); if (best <= lim) return center;
  const f = lim / best, X = bx + (x - bx) * f, Y = by + (y - by) * f;
  return fromXY(X, Y);
}
map.touchZoomRotate.disableRotation();
let S = null, markers = [], cpEls = [], stEls = [], meMarker = null, startMarker = null, insets = { top: 0, right: 0, bottom: 0, left: 0 }, firstIdle = true, discovered = -1;
const el = (cls, html) => { const d = document.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; return d; };
const STATE_NAMES = { GA: 'Georgia', NC: 'North Carolina', TN: 'Tennessee', VA: 'Virginia', WV: 'West Virginia', MD: 'Maryland', PA: 'Pennsylvania', NJ: 'New Jersey',
  NY: 'New York', CT: 'Connecticut', MA: 'Massachusetts', VT: 'Vermont', NH: 'New Hampshire', ME: 'Maine' };
const fmt = (v) => v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// the detail layer covers every detail chunk loaded so far (union of their bounds), drawn just above the overview
function addDetailLayer() {
  if (map.getLayer('terrain-detail')) map.removeLayer('terrain-detail');
  if (map.getSource('terrain-detail')) map.removeSource('terrain-detail');
  if (!P.detail.length) return;
  const hs = P.detail.map((c) => c.h);
  const bounds = [Math.min(...hs.map((h) => h.bounds[0])), Math.min(...hs.map((h) => h.bounds[1])), Math.max(...hs.map((h) => h.bounds[2])), Math.max(...hs.map((h) => h.bounds[3]))];
  const minzoom = Math.min(...hs.map((h) => h.minZoom)), maxzoom = Math.max(...hs.map((h) => h.maxZoom));
  map.addSource('terrain-detail', { type: 'raster', tiles: [`advt://${P.id}/detail/{z}/{x}/{y}`], tileSize: 256, minzoom, maxzoom, bounds });
  map.addLayer({ id: 'terrain-detail', type: 'raster', source: 'terrain-detail', minzoom: minzoom - (P.man.continuous ? 1.5 : 1), paint: { 'raster-resampling': 'linear', 'raster-fade-duration': 0 } },
    map.getLayer('live-light') ? 'live-light' : map.getLayer('state-lines') ? 'state-lines' : undefined);
}
// Close up, hairline cracks showed between height tiles on steep faces (Ethan 12-15 1:40 PM, closer zoom). A short skirt in
// metres closes them, growing from nothing at zoom 12.8; farther out it is zero, exactly as before.
// A pack can ask for a short skirt at every zoom (manifest camera.skirt, metres): on dark ground the sky showed through between
// near and far height tiles as thin pale lines (Ben Nevis, Dec 18). Everest doesn't ask for one, so it is exactly as before.
const tileSkirt = (z) => Math.max(P?.man.camera?.skirt ?? 0, 150 * Math.min(1, Math.max(0, (z - 12.8) / 0.7)));
const SKY = {
  'sky-color': '#3a78bf', 'horizon-color': '#cddfee', 'fog-color': '#cddfee',
  'sky-horizon-blend': 0.8, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.55, 'atmosphere-blend': 0,
};
// Above the mountains the tilted view usually looks past the model's far edge rather than at the real horizon, so the page
// behind the map gets the same sky: the sky colour at the top of the screen, lightening to the horizon colour lower down;
// how far down the light part reaches follows the tilt (flatter view, more open sky). Only while a 3D map is shown.
function paintSky() {
  const sk = P?.dem ? { ...SKY, ...(P.man.camera?.sky ?? {}) } : null;
  if (!sk) { document.body.style.background = ''; return; }
  const p = map.getPitch(), low = Math.round(Math.max(30, Math.min(70, 30 + (75 - p) * 1.2)));
  document.body.style.background = `linear-gradient(to bottom, ${sk['sky-color']} 0%, ${sk['horizon-color']} ${low}%, ${sk['horizon-color']} 100%)`;
}
// The ground's heights and the live light on them. `before`: the layer the light goes under (none while the map is first built).
function addHeights(before) {
  const d = P.dem.h, src = (k) => ({ type: 'raster-dem', tiles: [`advt://${P.id}/${k}/{z}/{x}/{y}`], tileSize: 256, encoding: 'mapbox', minzoom: d.minZoom, maxzoom: demMax(), bounds: d.bounds });
  map.addSource('dem', src('dem'));
  map.setTerrain({ source: 'dem', exaggeration: P.man.camera?.exaggeration ?? 1 });
  if (map.terrain) map.terrain.getSkirtLength = tileSkirt;
  // Which ground is in view is worked out from each piece's lowest and highest point. Our height files are one flat number in their coarse levels
  // (Mount Rainier 649 m, Denali 1160 m: the height around the model), and while the fitting piece wasn't loaded yet the map believed that number and left
  // out the ground closest to the viewer (Dec 19). Only real, fitting heights count here, read fresh each time (the map kept old answers); otherwise the
  // whole possible range does, so nothing is left out. Everest is left exactly as it was.
  if (map.terrain && P.id !== 'everest') {
    const t = map.terrain, all = { minElevation: 0, maxElevation: 9000 };
    t.getMinMaxElevation = (id) => { const q = t.tileManager.getSourceTile(id, true), d = q?.dem, z = q?.tileID.canonical.z;
      return d && z >= 10 && id.canonical.z - z <= 2 && d.max - d.min > 1 ? { minElevation: d.min * t.exaggeration, maxElevation: d.max * t.exaggeration } : all; };
  }
  // Live light (Ethan 12-14 12:20 PM, camera.light = 'live'): the colour tiles carry no painted sun; the 3D view shades the
  // real shape itself, lit from the upper left of the screen whichever way the map is turned, so faces stay crisp.
  if (P.man.camera?.light === 'live') {
    map.addSource('dem-light', src(P.demLight ? 'demlight' : 'dem'));
    map.addLayer({ id: 'live-light', type: 'hillshade', source: 'dem-light', paint: { 'hillshade-exaggeration': P.man.camera?.lightStrength ?? 0.45,
      'hillshade-illumination-anchor': 'viewport', 'hillshade-illumination-direction': 315, 'hillshade-shadow-color': '#1d2430',
      'hillshade-highlight-color': '#ffffff', 'hillshade-accent-color': '#2b3340' } }, before);
  }
}
// An optional height file arrived or was deleted: only the heights and their light are swapped. Camera, route, names and dots stay.
function swapHeights() {
  const cam = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() };
  map.setTerrain(null); if (map.getLayer('live-light')) map.removeLayer('live-light');
  for (const id of ['dem-light', 'dem']) if (map.getSource(id)) map.removeSource(id);
  addHeights('state-lines'); map.setMaxZoom(closestZoom()); map.jumpTo({ ...cam, zoom: Math.min(cam.zoom, map.getMaxZoom()) });
}
// The map draws each piece of ground once and keeps that picture. With finer heights a piece could be drawn before the height
// tile beside it arrived, which left a hair-thin light line along the tile's edge; so once everything is in, it is drawn again.
let lateHeights = false;
map.on('data', (e) => { if (e.sourceId === 'dem-light' && e.tile && P?.hires?.length) lateHeights = true; });
map.on('idle', () => { if (!lateHeights) return; lateHeights = false; const t = map.terrain?.tileManager; if (t?.releaseAllRTT) { t.releaseAllRTT(); map.triggerRepaint(); } });
function addLayers() {
  for (const id of ['route-3d', 'wall-model', 'summit-flags', 'town-dots', 'state-lines', 'todo-case', 'todo', 'done-glow', 'done', 'live-light', 'terrain-detail', 'terrain']) if (map.getLayer(id)) map.removeLayer(id);
  if (map.getTerrain && map.getTerrain()) map.setTerrain(null);
  if (map.setSky) map.setSky(undefined);
  document.body.style.background = '';
  for (const id of ['terrain', 'terrain-detail', 'route', 'done', 'states', 'places', 'dem', 'dem-light']) if (map.getSource(id)) map.removeSource(id);
  const h = P.terrain.h;
  // tileSize 128: each zoom uses the next zoom's tiles from the same file, so the whole-trail overview is drawn at twice the
  // resolution on high-density screens (no new terrain). No cross-fade, so a half-faded parent never shows as a band.
  map.addSource('terrain', { type: 'raster', tiles: [`advt://${P.id}/base/{z}/{x}/{y}`], tileSize: 128, minzoom: h.minZoom, maxzoom: h.maxZoom, bounds: h.bounds });
  map.addLayer({ id: 'terrain', type: 'raster', source: 'terrain', paint: { 'raster-resampling': 'linear', 'raster-fade-duration': 0 } });
  addDetailLayer();
  if (P.dem) {
    // The ground itself is raised to the real heights; the colour tiles, route, progress and markers lie on that surface.
    addHeights();
    // Sky (Ethan 12-15 2:04 PM): 3D mountain maps only. A natural alpine blue overhead, lighter toward the horizon, and a light
    // haze that softens the farthest ranges. It is drawn by the map itself, so it follows rotation, tilt and zoom; no clouds,
    // no animation. Flat maps (the Appalachian Trail) keep their transparent page. A pack may tune it with camera.sky.
    paintSky();
  }
  map.addSource('states', { type: 'geojson', data: P.states, tolerance: 0.6 });
  map.addLayer({ id: 'state-lines', type: 'line', source: 'states', paint: { 'line-color': 'rgba(240,244,248,0.42)', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.5, 9, 0.8, 13, 1.2],
    // continuous maps: borders are drawn for the wide view only; close up their coarse lines would not match the ground
    ...(P.man.continuous ? { 'line-opacity': ['interpolate', ['linear'], ['zoom'], 10, 1, 11, 0] } : {}) } });
  // (Ethan 12-13 14:41Z) every trail town along the whole route, ahead and behind: a small dot, subtle on the whole-trail view
  if (P.places) {
    map.addSource('places', { type: 'geojson', data: P.places });
    map.addLayer({ id: 'town-dots', type: 'circle', source: 'places', filter: ['==', ['get', 'kind'], 'town'], paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 1.1, 8, 2, 11, 3, 13, 3.6], 'circle-color': 'rgba(246,248,250,0.92)',
      'circle-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0.5, 7, 0.9], 'circle-stroke-color': 'rgba(10,14,18,0.7)',
      'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 5, 0.4, 10, 0.8] } });
  }
  map.addSource('route', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: pieces(P.route.coords) }, tolerance: 0.4 });
  const w = (a, b, c) => ['interpolate', ['linear'], ['zoom'], 5, a, 9, b, 13, c];
  // 3D packs (Ethan 12-14 9:55 PM, Everest): a tilted camera magnifies the line near you, so close up the route thins out to
  // stay in scale with the mountain instead of a highway. Flat maps (the Appalachian Trail) keep their widths exactly.
  // 3D maps (Ethan 12-14 11:14 PM, helicopter): skinny far out, widening steadily as you fly in, like a real path on the ground,
  // but never wider than the peaks around it (about 2x from z9 to max zoom).
  const w3 = (a, b, c) => P.dem ? ['interpolate', ['exponential', 1.2], ['zoom'], 9, b * 0.6, 13.3, c * 0.8] : w(a, b, c);   // Ethan 12-16 8:30 AM: twice as wide, it's hard to see   // Ethan 12-15 12:04 AM: 1.4x at max was a highway; ~2x growth, thin at max (pitch already widens the near part)
  // A pack can give the route still to go its own colour (manifest.style.todo, e.g. Everest's blue: a light line is lost
  // on snow, Ethan 12-14 4:30 PM). Every other pack keeps the light line.
  const st = P.man.style || {};
  // Every flat trail draws the Appalachian Trail's line: same white, same widths. That trail runs over dark forest; on pale
  // ground the line was lost, so the others' thin edge is darker (Ethan 12-16 3:43 PM). The Appalachian Trail keeps its own.
  // Every trail but the Appalachian Trail itself gets the bold line: on the Pacific Crest Trail the thin one was a hairline
  // you could barely find (Ethan 12-22 12:05 AM). The Appalachian Trail keeps its own line exactly.
  const bold = P.id !== 'appalachian-trail';
  // Bold flat trails keep a floor far out, so the whole-trail view shows a line clearly thicker than the state lines.
  const wb = (line) => P.dem ? (line ? w3(0.9, 1.6, 2.6) : w3(1.6, 2.6, 4.2)) : ['interpolate', ['linear'], ['zoom'], 3, line ? 1.6 : 2.8, 5, line ? 1.8 : 3.0, 9, line ? 2.2 : 3.4, 13, line ? 2.6 : 3.8];
  const edge = P.dem || P.id === 'appalachian-trail' ? 'rgba(14,18,22,0.18)' : 'rgba(12,34,24,0.62)';
  map.addLayer({ id: 'todo-case', type: 'line', source: 'route', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': st.todoCase ?? edge, 'line-width': st.todo ? w3(1.6, 2.6, 4.2) : bold ? wb(false) : w(1.1, 1.8, 2.6) } });
  map.addLayer({ id: 'todo', type: 'line', source: 'route', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': st.todo ?? (bold ? 'rgba(244,246,248,0.95)' : 'rgba(236,238,240,0.55)'), 'line-width': st.todo ? w3(0.9, 1.6, 2.6) : bold ? wb(true) : w(0.5, 0.9, 1.4) } });
  map.addSource('done', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, tolerance: 0.4, lineMetrics: false });
  map.addLayer({ id: 'done-glow', type: 'line', source: 'done', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#39FF14', 'line-opacity': 0.5, 'line-width': w3(3.5, 6, 10), 'line-blur': w3(2.5, 4, 6) } });
  map.addLayer({ id: 'done', type: 'line', source: 'done', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#19F52D', 'line-width': w3(1.5, 2.4, 3.6) } });
}
// ---------------------------------------------------------------- Everest's summit prayer flags (Ethan approved the v2 pictures, Dec 16)
// One small 3D model drawn in the map's own scene: two weathered wooden stakes planted in the snow, a sagging rope, eight cloth
// flags. It stands on the real ground, turns and tilts with the mountain, and keeps a readable size on approach by growing up to
// `maxSpan` meters. Nothing here touches the route, the camps or the distances. Everest only.
const FLAGS = { at: [86.92521, 27.988061], bearings: [282, 30], minSpan: 16, maxSpan: 210, points: 185, farPoints: 42 };
const FLAG_COLORS = [[0.12, 0.34, 0.80], [1.12, 1.11, 1.06], [0.80, 0.14, 0.11], [0.08, 0.45, 0.24], [0.91, 0.69, 0.10]];   // blue, white, red, green, yellow
function flagCloth() {   // the woven, printed, sun-worn cloth (grey, multiplied by each flag's color)
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#fff'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 70; i++) { const x = rnd() * n, y = rnd() * n, s = 20 + rnd() * 60, k = g.createRadialGradient(x, y, 0, x, y, s), a = rnd() * 0.09; k.addColorStop(0, `rgba(70,60,50,${a})`); k.addColorStop(1, 'rgba(70,60,50,0)'); g.fillStyle = k; g.fillRect(0, 0, n, n); }
  g.strokeStyle = 'rgba(25,20,20,0.50)'; g.lineWidth = 2.5; g.strokeRect(26, 36, n - 52, n - 66);
  g.fillStyle = 'rgba(25,20,20,0.48)';                       // block print: short marks in rows, a plain medallion in the middle
  for (let y = 48; y < n - 42; y += 13) for (let x = 36; x < n - 42;) { const w = 3 + rnd() * 9; if (Math.hypot(x - n / 2, y + 4 - n / 2) > 48) g.fillRect(x, y + rnd() * 1.5, w, 5.5); x += w + 3.5; }
  g.lineWidth = 4; for (const q of [40, 28]) { g.beginPath(); g.arc(n / 2, n / 2, q, 0, 7); g.stroke(); }
  for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(n / 2, n / 2); g.lineTo(n / 2 + 28 * Math.cos(i * Math.PI / 4), n / 2 + 28 * Math.sin(i * Math.PI / 4)); g.stroke(); }
  for (let i = 0; i < n; i += 2) { g.fillStyle = `rgba(40,35,30,${0.03 + rnd() * 0.035})`; g.fillRect(i, 0, 1, n); g.fillRect(0, i, n, 1); }
  g.fillStyle = 'rgba(40,35,30,0.28)'; g.fillRect(0, 0, n, 14);   // the sewn sleeve over the rope
  return c;
}
function flagWood() {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#8d8377'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) { const d = rnd(); g.fillStyle = d < 0.55 ? `rgba(48,38,30,${0.15 + rnd() * 0.4})` : `rgba(205,198,186,${0.1 + rnd() * 0.25})`; g.fillRect(rnd() * n, rnd() * n - 20, 0.6 + rnd() * 1.6, 15 + rnd() * 90); }
  return c;
}
const flagLayer = {
  id: 'summit-flags', type: 'custom', renderingMode: '3d',
  onAdd(m, gl) {
    this.m = m; const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    this.p = gl.createProgram();
    gl.attachShader(this.p, sh(gl.VERTEX_SHADER, `#version 300 es
in vec3 a_p; in vec3 a_n; in vec2 a_t; in vec4 a_c; uniform mat4 u_m; out vec3 v_n; out vec2 v_t; out vec4 v_c; out float v_h;
void main(){ v_n=a_n; v_t=a_t; v_c=a_c; gl_Position=u_m*vec4(a_p,1.0); }`));
    gl.attachShader(this.p, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec3 v_n; in vec2 v_t; in vec4 v_c; uniform sampler2D u_cloth, u_wood; uniform vec3 u_sun; uniform float u_print; out vec4 o;
void main(){ vec3 n=normalize(v_n); if(!gl_FrontFacing) n=-n; vec3 c=v_c.rgb;
  float d=dot(n,u_sun);
  if(v_c.a>0.5){ vec3 t=texture(u_cloth,v_t).rgb; c*=mix(vec3(0.93),t,u_print); float l=0.60+0.50*max(d,0.0)+0.16*max(-d,0.0);   // thin cloth: light comes through
    if(v_t.y>0.965+0.03*sin(v_t.x*61.0)*sin(v_t.x*23.0)) discard; o=vec4(c*l,1.0); }
  else { if(v_c.a>0.2) c*=texture(u_wood,v_t).rgb*1.7; o=vec4(c*(0.50+0.62*max(d,0.0)),1.0); } }`));
    gl.linkProgram(this.p); if (!gl.getProgramParameter(this.p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(this.p));
    const tex = (c) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
    this.cloth = tex(flagCloth()); this.wood = tex(flagWood()); this.vao = gl.createVertexArray(); this.b = gl.createBuffer(); this.i = gl.createBuffer(); this.key = '';
  },
  // everything in meters around the summit: x east, y north, z up from the summit's ground
  build(span, t) {
    const V = [], I = [], rad = Math.PI / 180, [b0, b1] = FLAGS.bearings, r = span / (2 * Math.sin(Math.abs(((b1 - b0 + 540) % 360) - 180) * rad / 2));
    const mx = 111320 * Math.cos(FLAGS.at[1] * rad), my = 110570, H = (x, y) => { const e = this.m.queryTerrainElevation([FLAGS.at[0] + x / mx, FLAGS.at[1] + y / my]); return (e ?? this.z0) - this.z0; };
    const foot = FLAGS.bearings.map((b) => { const x = r * Math.sin(b * rad), y = r * Math.cos(b * rad); return [x, y, H(x, y)]; });
    const put = (p, n, u, v, c) => { V.push(...p, ...n, u, v, ...c); return V.length / 12 - 1; };
    const tube = (pts, rad0, rad1, c, vs) => { const k = 9; let base = V.length / 12; pts.forEach((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = Math.hypot(...d), w = d.map((x) => x / l), a0 = Math.abs(w[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1], A = cross(w, a0), al = Math.hypot(...A), a = A.map((x) => x / al), b = cross(w, a), R = rad0 + (rad1 - rad0) * i / (pts.length - 1);
      for (let j = 0; j <= k; j++) { const f = j / k * 2 * Math.PI, n = [0, 1, 2].map((m) => a[m] * Math.cos(f) + b[m] * Math.sin(f)); put([0, 1, 2].map((m) => p[m] + n[m] * R), n, j / k, i / (pts.length - 1) * vs, c); } });
      for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < k; j++) { const s = base + i * (k + 1) + j; I.push(s, s + 1, s + k + 1, s + 1, s + k + 2, s + k + 1); }
      const e = pts.length - 1, top = put(pts[e], [0, 0, 1], 0.5, 0.5, c); for (let j = 0; j < k; j++) I.push(base + e * (k + 1) + j, base + e * (k + 1) + j + 1, top); };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const W = [0.5, 0.47, 0.42, 0.35], T = span * 0.011, top = span * 0.40;
    const tops = foot.map((f, i) => [f[0] + span * (i ? 0.012 : -0.010), f[1] + span * 0.008, Math.max(top * (i ? 0.97 : 1.02), f[2] + span * 0.28)]);
    foot.forEach((f, i) => {   // a stake is never quite straight; it goes well into the snow, with a small mound around it
      const q = tops[i], n = 7; tube([...Array(n)].map((_, k) => { const s = -0.12 + 1.16 * k / (n - 1); return [f[0] + (q[0] - f[0]) * s + T * 0.35 * Math.sin(k * 2.1 + i), f[1] + (q[1] - f[1]) * s + T * 0.3 * Math.cos(k * 1.7 + i * 2), f[2] + (q[2] - f[2]) * s]; }), T, T * 0.72, W, 3);
      const c = [0.86, 0.89, 0.94, 0], R = T * 6, o = put([f[0], f[1], f[2] + T * 2.6], [0, 0, 1], 0, 0, c), ring = [0.45, 0.8, 1.15].map((s, a) => [...Array(13)].map((_, j) => { const g = j / 12 * 2 * Math.PI, x = f[0] + R * s * Math.cos(g), y = f[1] + R * s * Math.sin(g) * 0.9; return put([x, y, a === 2 ? H(x, y) - T * 1.2 : H(x, y) + T * (a ? 1.0 : 2.1)], [Math.cos(g) * 0.45 * (a + 1) / 2, Math.sin(g) * 0.45 * (a + 1) / 2, 0.85], 0, 0, c); }));
      for (let j = 0; j < 12; j++) { I.push(o, ring[0][j], ring[0][j + 1]); for (let a = 0; a < 2; a++) I.push(ring[a][j], ring[a + 1][j], ring[a + 1][j + 1], ring[a][j], ring[a + 1][j + 1], ring[a][j + 1]); }
      tube([-1.1, -0.35, 0.4, 1.1].map((k) => [q[0] + T * 0.05, q[1], q[2] + T * k * 0.8]), T * 1.12, T * 1.12, [0.50, 0.44, 0.34, 0], 1);   // the rope's turns around the stake
    });
    const [A, B] = tops, D = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(...D), U = [D[0] / L, D[1] / L], N = [-U[1], U[0]], sag = span * 0.065;
    const rope = (s) => { const g = 4 * s * (1 - s); return [A[0] + D[0] * s + N[0] * g * span * 0.012, A[1] + D[1] * s + N[1] * g * span * 0.012, A[2] + (B[2] - A[2]) * s - sag * g * (1 + 0.10 * Math.sin(s * 9))]; };
    tube([...Array(33)].map((_, i) => rope(i / 32)), T * 0.22, T * 0.22, [0.47, 0.40, 0.30, 0], 1);
    const fw = 0.094, fh = span * 0.118, n = 14, gap = (1 - 0.07 - 8 * fw) / 7;
    for (let f = 0; f < 8; f++) {
      const c = FLAG_COLORS[f % 5], base = V.length / 12, ph = f * 1.9, size = 1 + 0.05 * Math.sin(f * 4.1), G = [];
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {   // hangs from the rope; the wind fills it more toward the free lower edge
        const u = i / n, v = j / n, s = 0.035 + f * (fw + gap) + u * fw, p = rope(s), w = v ** 1.25, k = span * 0.030;
        const blow = w * (0.55 + 0.25 * Math.sin(ph) + 0.62 * Math.sin(u * 4.6 + v * 2.6 + ph + t * 2.1) + 0.28 * Math.sin(u * 9.5 - v * 3.1 + ph * 1.7 + t * 3.3)), side = w * span * 0.010 * Math.sin(ph * 1.3 + t) + v * span * 0.004 * Math.sin(v * 7 + ph);
        G.push([p[0] + N[0] * blow * k + U[0] * side, p[1] + N[1] * blow * k + U[1] * side, p[2] - v * fh * size * (1 - 0.05 * blow * w) + span * 0.003]);
      }
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const g = (a, b) => G[Math.max(0, Math.min(n, b)) * (n + 1) + Math.max(0, Math.min(n, a))], a = g(i + 1, j), b = g(i - 1, j), d = g(i, j + 1), e = g(i, j - 1), q = cross([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [d[0] - e[0], d[1] - e[1], d[2] - e[2]]), l = Math.hypot(...q) || 1; put(g(i, j), q.map((x) => x / l), i / n, j / n, [...c, 1]); }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const s = base + j * (n + 1) + i; I.push(s, s + 1, s + n + 1, s + 1, s + n + 2, s + n + 1); }
    }
    return [new Float32Array(V), new Uint32Array(I)];
  },
  onRemove(m, gl) { gl.deleteProgram(this.p); gl.deleteTexture(this.cloth); gl.deleteTexture(this.wood); gl.deleteBuffer(this.b); gl.deleteBuffer(this.i); gl.deleteVertexArray(this.vao); this.n = 0; this.key = ''; },
  render(gl, a) {
    const m = this.m, z0 = m.queryTerrainElevation(FLAGS.at); if (z0 == null) return; this.z0 = z0;
    const rad = Math.PI / 180, lat = FLAGS.at[1] * rad, k = 1 / (40075016.686 * Math.cos(lat)), O = [(FLAGS.at[0] + 180) / 360, 0.5 - Math.log(Math.tan(Math.PI / 4 + lat / 2)) / (2 * Math.PI), z0 * k], M = a.defaultProjectionData.mainMatrix;
    const R = new Float64Array(16); for (let r = 0; r < 4; r++) { R[r] = M[r] * k; R[4 + r] = -M[4 + r] * k; R[8 + r] = M[8 + r] * k; R[12 + r] = M[r] * O[0] + M[4 + r] * O[1] + M[8 + r] * O[2] + M[12 + r]; }
    if (R[15] <= 0) return;
    const el = m.getCanvas(), px = (c) => Math.hypot((R[c] * R[15] - R[12] * R[c + 3]) * el.clientWidth, (R[c + 1] * R[15] - R[13] * R[c + 3]) * el.clientHeight) / 2 / R[15] ** 2, ppm = Math.max(px(0), px(4), px(8));   // points on screen for one meter at the summit
    const span = Math.max(FLAGS.minSpan, Math.min(FLAGS.points / ppm, Math.max(FLAGS.maxSpan, FLAGS.farPoints / ppm))), t = this.wind ? performance.now() / 1000 : 0, key = [span.toPrecision(3), z0.toFixed(1), m.areTilesLoaded(), t].join();
    if (key !== this.key) { this.key = key; const [v, i] = this.build(span, t); this.n = i.length; gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.DYNAMIC_DRAW);
      for (const [q, s, o] of [['a_p', 3, 0], ['a_n', 3, 12], ['a_t', 2, 24], ['a_c', 4, 32]]) { const l = gl.getAttribLocation(this.p, q); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 48, o); } }
    this.info = { span, ppm, points: span * ppm, triangles: this.n / 3 };
    gl.useProgram(this.p); gl.bindVertexArray(this.vao); const U = (n) => gl.getUniformLocation(this.p, n);
    gl.uniformMatrix4fv(U('u_m'), false, new Float32Array(R)); gl.uniform3f(U('u_sun'), -0.42, -0.50, 0.757); gl.uniform1f(U('u_print'), Math.max(0, Math.min(1, (span * ppm - 60) / 60)));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.cloth); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.wood); gl.uniform1i(U('u_cloth'), 0); gl.uniform1i(U('u_wood'), 1);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.colorMask(true, true, true, true);
    gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null); if (this.wind) m.triggerRepaint();
  },
};
// ---------------------------------------------------------------- Wall model (climbing packs, Dec 23)
// The Devils Tower v4 tower layer made general: a pack that names manifest.wallModel (wall.json) brings one measured 3D shape of its wall,
// drawn in the map's own scene with the climbing line on the rock. wall.json: nt rows x m columns of 24-byte vertices (wall.bin: position in
// metres east/north/up from lng/lat/z0, photo uv, normal, shade, steepness), the ground photo (wall.jpg), the route on the rock
// (wall-route.json: x, y, z, mile), and optionally the true ground heights inside the model (heights: a 2 m grid, wall-h.png) for the dots and
// the camera. On steep rock the colour is the pack's measured rock colour (rock) or, without one, the blurred photo (Devils Tower). The pack's
// own height tiles step down under the model, so only the model shows there. Packs without a model are drawn exactly as before.
// Optional wall.json face: a picture laid on the mesh grid itself (column across, row down; vertex weight in the 4th steepness byte's
// third channel) with the rock's colour from real photos of the face; packs without it draw as before.
async function loadWall(get, f) {
  const J = await get(f), dir = f.includes('/') ? f.slice(0, f.lastIndexOf('/') + 1) : '';
  const bmp = async (n, opt) => createImageBitmap(new Blob([await get(dir + n, 'buf')]), { colorSpaceConversion: 'none', ...opt });
  const [buf, R, img, face] = await Promise.all([get(dir + (J.mesh ?? 'tower.bin'), 'buf'), get(dir + (J.route ?? 'tower-route.json')), bmp(J.photo ?? 'tower.jpg'), J.face ? bmp(J.face) : null]);
  if (buf.byteLength !== J.nt * J.m * 24) throw new Error('wall_size');
  let H = null; if (J.heights) {
    const im = await bmp(J.heights.file, { premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const q = g.getImageData(0, 0, c.width, c.height).data; H = new Float32Array(c.width * c.height); for (let i = 0; i < H.length; i++) H[i] = (q[i * 4] * 65536 + q[i * 4 + 1] * 256 + q[i * 4 + 2]) / 100 + J.heights.base;
  }
  return { J, buf, R, img, H, face };
}
const wallAt = new Map();   // the exact points this page places on the rock (route points, stops, dots) -> their height on the wall
const wallKey = (ll) => (Array.isArray(ll) ? ll[0] + ',' + ll[1] : ll.lng + ',' + ll.lat);
function wallHeight(ll) {   // true height at a point inside the model, else null (the map's own ground)
  const w = P?.wall; if (!w) return null; const k = wallAt.get(wallKey(ll)); if (k != null) return k;
  const J = w.J, h = J.heights; if (!h || !w.H) return null; const lng = Array.isArray(ll) ? ll[0] : ll.lng, lat = Array.isArray(ll) ? ll[1] : ll.lat;
  const x = (lng - J.lng) * J.kx, y = (lat - J.lat) * J.ky, i = ((h.toU[0] * x + h.toU[1] * y + h.toU[2]) - h.u0) / h.step, j = ((h.toD[0] * x + h.toD[1] * y + h.toD[2]) - h.d0) / h.step;
  if (!(i >= 0 && j >= 0 && i <= h.nu - 1 && j <= h.nd - 1)) return null;
  const a = Math.min(h.nu - 2, Math.floor(i)), b = Math.min(h.nd - 2, Math.floor(j)), f = i - a, g = j - b, H = w.H, n = h.nu;
  return (H[b * n + a] * (1 - f) + H[b * n + a + 1] * f) * (1 - g) + (H[(b + 1) * n + a] * (1 - f) + H[(b + 1) * n + a + 1] * f) * g;
}
function wallTerrain() {   // dots, names and the camera stand on the rock where the model is
  const T = map.terrain; if (!T || T.__wall) return; T.__wall = true;
  for (const f of ['getElevationForLngLat', 'getElevationForLngLatZoom']) { const o = T[f].bind(T); T[f] = (e, t) => { const z = P?.wall ? wallHeight(e) : null; return z == null ? o(e, t) : z * (T.exaggeration ?? 1); }; }
}
map.on('render', wallTerrain);
const hexRGB = (c, d) => { const m = /^#([0-9a-f]{6})$/i.exec(c ?? ''); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : d; };
const wallLayer = {
  id: 'wall-model', type: 'custom', renderingMode: '3d',
  onAdd(m, gl) {
    this.m = m; const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\n' + v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;\n' + f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); return p; };
    this.p = prog(`in vec3 a_p; in vec2 a_t; in vec3 a_n; in float a_s; in vec4 a_k; uniform mat4 u_m; uniform ivec2 u_g; out vec3 v_p,v_n; out vec2 v_t,v_g; out float v_s; out vec4 v_k; void main(){ v_p=a_p; v_n=a_n; v_t=a_t; v_s=a_s; v_k=a_k; v_g=vec2(float(gl_VertexID % u_g.x)/float(u_g.x-1), float(gl_VertexID / u_g.x)/float(u_g.y-1)); gl_Position=u_m*vec4(a_p,1.0); }`,
`in vec3 v_p,v_n; in vec2 v_t,v_g; in float v_s; in vec4 v_k; uniform sampler2D u_c,u_f; uniform float u_hasf; uniform vec4 u_rock; uniform float u_grain; uniform vec3 u_sun; out vec4 o;
float hsh(vec3 p){ p=fract(p*vec3(.1031,.11369,.13787)); p+=dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
float ns(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(hsh(i),hsh(i+vec3(1,0,0)),f.x),mix(hsh(i+vec3(0,1,0)),hsh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hsh(i+vec3(0,0,1)),hsh(i+vec3(1,0,1)),f.x),mix(hsh(i+vec3(0,1,1)),hsh(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){ vec3 n=normalize(v_n); float cl=v_k.r, tr=v_k.g; vec3 flat_=texture(u_c,v_t).rgb, rock=mix(flat_,textureLod(u_c,v_t,3.6).rgb,0.75); rock=mix(vec3(dot(rock,vec3(.333))),rock,.9)*0.86; rock=mix(rock,u_rock.rgb,u_rock.a);
  float fw=v_k.b*u_hasf; if(fw>0.0){ vec2 fs=vec2(textureSize(u_f,0)); rock=mix(rock,texture(u_f,(v_g*(fs-1.0)+0.5)/fs).rgb,fw); cl=max(cl,fw); }   // the rock's own colour from photos of the face (wall.json face), where they saw it
  vec3 c=mix(flat_,rock,cl)*v_s*255.0/128.0;
  float px=length(fwidth(v_p)), fade=clamp(1.0-px/0.8,0.0,1.0); c*=1.0+u_grain*cl*fade*0.22*(ns(v_p*vec3(2.4,2.4,0.5))*.6+ns(v_p*vec3(6.0,6.0,2.5))*.4-.5);   // Devils Tower only (wall.json grain): fine grain close up
  c*=1.0-0.35*smoothstep(0.02,0.5,tr)*(1.0-smoothstep(0.3,1.0,tr)*.8);
  vec3 L=normalize(u_sun); float l=max(dot(n,L),0.0); vec3 lit=c*mix(vec3(1.0),vec3(0.50,0.53,0.58)*(0.75+0.25*n.z)+vec3(0.66,0.635,0.59)*l,max(cl,smoothstep(0.25,0.8,1.0-n.z))); o=vec4(lit,1.0); }`);
    this.q = prog(`in vec4 a_a,a_b; in vec2 a_c; uniform mat4 u_m; uniform vec2 u_v; uniform float u_w; out vec2 v_x; out float v_l,v_m;
void main(){ vec4 A=u_m*vec4(a_a.xyz,1.0),B=u_m*vec4(a_b.xyz,1.0); vec2 sa=A.xy/A.w*u_v,sb=B.xy/B.w*u_v,d=sb-sa; float L=max(length(d),1e-4); d/=L; vec2 n=vec2(-d.y,d.x); vec4 P=a_c.x<0.0?A:B; vec2 s=(a_c.x<0.0?sa-d*u_w:sb+d*u_w)+n*a_c.y*u_w; v_x=vec2(a_c.x<0.0?-u_w:L+u_w,a_c.y*u_w); v_l=L; v_m=a_c.x<0.0?a_a.w:a_b.w; gl_Position=vec4(s/u_v*P.w,P.z-0.0012*P.w,P.w); }`,
`in vec2 v_x; in float v_l,v_m; uniform float u_r,u_b,u_me,u_side; uniform vec4 u_col; out vec4 o; void main(){ if(u_side>0.5 && v_m>u_me) discard; if(u_side<-0.5 && v_m<u_me) discard; float d=length(vec2(v_x.x-clamp(v_x.x,0.0,v_l),v_x.y)); float a=u_col.a*(1.0-smoothstep(u_r-u_b,u_r+0.5,d)); if(a<0.004) discard; o=vec4(u_col.rgb*a,a); }`);
    const { J, buf, R, img, face } = P.wall; this.J = J;
    const I = new Uint32Array((J.nt - 1) * (J.m - 1) * 6); let i = 0; for (let y = 0; y < J.nt - 1; y++) for (let x = 0; x < J.m - 1; x++) { const a = y * J.m + x; I[i++] = a; I[i++] = a + 1; I[i++] = a + J.m; I[i++] = a + 1; I[i++] = a + J.m + 1; I[i++] = a + J.m; }
    const t = this.tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    this.fx = null; if (face) { const f = this.fx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, f); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, face); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
    this.bufs = []; const mk = (p, data, idx, at, stride) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); const b1 = gl.createBuffer(), b2 = gl.createBuffer(); this.bufs.push(b1, b2); gl.bindBuffer(gl.ARRAY_BUFFER, b1); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b2); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      for (const [n, s, ty, nm, o] of at) { const l = gl.getAttribLocation(p, n); if (l < 0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, ty, nm, stride, o); } gl.bindVertexArray(null); return v; };
    this.v = mk(this.p, buf, I, [['a_p', 3, gl.FLOAT, false, 0], ['a_t', 2, gl.UNSIGNED_SHORT, true, 12], ['a_n', 3, gl.BYTE, true, 16], ['a_s', 1, gl.UNSIGNED_BYTE, true, 19], ['a_k', 4, gl.UNSIGNED_BYTE, true, 20]], 24); this.n = I.length;
    const D = [], K = []; for (let k = 1; k < R.length; k++) { const b = D.length / 10; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) D.push(...R[k - 1], ...R[k], x, y); K.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    this.w = mk(this.q, new Float32Array(D), new Uint32Array(K), [['a_a', 4, gl.FLOAT, false, 0], ['a_b', 4, gl.FLOAT, false, 16], ['a_c', 2, gl.FLOAT, false, 32]], 40); this.nl = K.length; gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    this.todo = hexRGB(P.man.style?.todo, [61, 139, 255]);
  },
  onRemove(m, gl) { gl.deleteProgram(this.p); gl.deleteProgram(this.q); gl.deleteTexture(this.tx); if (this.fx) gl.deleteTexture(this.fx); for (const b of this.bufs) gl.deleteBuffer(b); gl.deleteVertexArray(this.v); gl.deleteVertexArray(this.w); this.n = this.nl = 0; },
  render(gl, a) {
    if (!this.nl) return; const J = this.J, rad = Math.PI / 180, lat = J.lat * rad, k = 1 / (40075016.686 * Math.cos(lat)), kx = 1 / 360 / J.kx, ky = k * 40075016.686 / 360 / J.ky, O = [(J.lng + 180) / 360, 0.5 - Math.log(Math.tan(Math.PI / 4 + lat / 2)) / (2 * Math.PI), J.z0 * k], M = a.defaultProjectionData.mainMatrix, R = new Float64Array(16);
    for (let r = 0; r < 4; r++) { R[r] = M[r] * kx; R[4 + r] = -M[4 + r] * ky; R[8 + r] = M[8 + r] * k; R[12 + r] = M[r] * O[0] + M[4 + r] * O[1] + M[8 + r] * O[2] + M[12 + r]; }
    const m32 = new Float32Array(R), U = (p, n) => gl.getUniformLocation(p, n), rk = J.rock, sun = J.sun ?? [-0.78, 0.02, 0.62]; gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL);
    gl.useProgram(this.p); gl.bindVertexArray(this.v); gl.uniformMatrix4fv(U(this.p, 'u_m'), false, m32); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tx); gl.uniform1i(U(this.p, 'u_c'), 0); gl.uniform2i(U(this.p, 'u_g'), J.m, J.nt); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fx ?? this.tx); gl.uniform1i(U(this.p, 'u_f'), 1); gl.uniform1f(U(this.p, 'u_hasf'), this.fx ? 1 : 0); gl.activeTexture(gl.TEXTURE0);
    gl.uniform4f(U(this.p, 'u_rock'), (rk?.[0] ?? 0) / 255, (rk?.[1] ?? 0) / 255, (rk?.[2] ?? 0) / 255, rk ? 1 : 0); gl.uniform1f(U(this.p, 'u_grain'), J.grain ?? 1); gl.uniform3f(U(this.p, 'u_sun'), sun[0], sun[1], sun[2]);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_INT, 0);
    const q = this.q, c = this.m.getCanvas(), dpr = c.width / c.clientWidth; gl.useProgram(q); gl.bindVertexArray(this.w); gl.uniformMatrix4fv(U(q, 'u_m'), false, m32); gl.uniform2f(U(q, 'u_v'), c.width / 2, c.height / 2); gl.uniform1f(U(q, 'u_me'), S?.myNps ?? 0); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const line = (side, col, w, blur, al) => { const r = w / 2 * dpr, b = Math.max(0.8, blur * dpr); gl.uniform1f(U(q, 'u_side'), side); gl.uniform4f(U(q, 'u_col'), col[0] / 255, col[1] / 255, col[2] / 255, al); gl.uniform1f(U(q, 'u_r'), r); gl.uniform1f(U(q, 'u_b'), b); gl.uniform1f(U(q, 'u_w'), r + 1.5); gl.drawElements(gl.TRIANGLES, this.nl, gl.UNSIGNED_INT, 0); };
    const all = (f) => { line(-1, [8, 24, 60], 3.6, 0, 0.6 * f); line(-1, this.todo, 2.1, 0, f); line(1, [4, 40, 10], 4.0, 0, 0.5 * f); line(1, [25, 245, 45], 2.9, 0, f); };   // still to climb (the pack's colour), climbed (my green)
    gl.disable(gl.DEPTH_TEST); all(0.28); gl.enable(gl.DEPTH_TEST); all(1); gl.depthMask(true); gl.bindVertexArray(null);
  },
};
function addWall() {
  wallAt.clear(); if (!P.wall || !P.dem || map.getLayer('wall-model')) return;
  P.route.coords.forEach((c, i) => { if (P.route.elev?.[i] != null) wallAt.set(wallKey(c), P.route.elev[i]); });
  for (const c of P.cps) if (c.place && c.elevationM != null && !wallAt.has(wallKey(c.place))) wallAt.set(wallKey(c.place), c.elevationM);
  P.wallFixed = new Map(wallAt); map.addLayer(wallLayer);
  for (const l of ['todo-case', 'todo', 'done-glow', 'done']) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', 'none');   // the line is drawn on the rock instead
  wallTerrain();
}
function addFlags() { if (P.id === 'everest' && P.dem && !map.getLayer('summit-flags')) { window.__flags = flagLayer; map.addLayer(flagLayer); } }
// ---------------------------------------------------------------- the route as a 3D line (manifest.style.line3d)
// Up close on a steep face (Matterhorn, Ethan 12-23: "the hiking trail is blurred") the line laid into the ground's picture is
// stretched down the face with the picture, so it reads as a fat smear. A pack that asks for it (style.line3d) gets the route
// drawn in the map's own scene instead: points every few metres, each on the ground as it is drawn, a little lifted; the same
// colours and widths as the ground line (to go: the pack's colour with its edge; done: my green with a dark edge, no glow),
// crisp at every zoom. Packs that don't ask (Everest, every trail) are drawn exactly as before.
const lineLayer = {
  id: 'route-3d', type: 'custom', renderingMode: '3d',
  onAdd(m, gl) {
    this.m = m; this.ok = false; this.at = 0; const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    const p = this.q = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, `#version 300 es
in vec4 a_a,a_b; in vec2 a_c; uniform mat4 u_m; uniform vec2 u_v; uniform float u_w; out vec2 v_x; out float v_l,v_m;
void main(){ vec4 A=u_m*vec4(a_a.xyz,1.0),B=u_m*vec4(a_b.xyz,1.0); vec2 sa=A.xy/A.w*u_v,sb=B.xy/B.w*u_v,d=sb-sa; float L=max(length(d),1e-4); d/=L; vec2 n=vec2(-d.y,d.x); vec4 P=a_c.x<0.0?A:B; vec2 s=(a_c.x<0.0?sa-d*u_w:sb+d*u_w)+n*a_c.y*u_w; v_x=vec2(a_c.x<0.0?-u_w:L+u_w,a_c.y*u_w); v_l=L; v_m=a_c.x<0.0?a_a.w:a_b.w; gl_Position=vec4(s/u_v*P.w,P.z-0.0006*P.w,P.w); }`));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec2 v_x; in float v_l,v_m; uniform float u_r,u_b,u_me,u_side; uniform vec4 u_col; out vec4 o; void main(){ if(u_side>0.5 && v_m>u_me) discard; if(u_side<-0.5 && v_m<u_me) discard; float d=length(vec2(v_x.x-clamp(v_x.x,0.0,v_l),v_x.y)); float a=u_col.a*(1.0-smoothstep(u_r-u_b,u_r+0.5,d)); if(a<0.004) discard; o=vec4(u_col.rgb*a,a); }`));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    // points every 4 m along the route (its own points kept), with their mile; a crossing (route.breaks) draws no piece
    const c = P.route.coords, mi = P.route.miles, br = new Set(P.route.breaks.map((b) => b.at)), pts = [], seg = [];
    for (let k = 0; k < c.length; k++) {
      if (k) { const n = Math.min(64, Math.floor(metres(c[k - 1], c[k]) / 4)); for (let s = 1; s <= n; s++) { const f = s / (n + 1); pts.push([c[k - 1][0] + f * (c[k][0] - c[k - 1][0]), c[k - 1][1] + f * (c[k][1] - c[k - 1][1]), mi[k - 1] + f * (mi[k] - mi[k - 1])]); seg.push(!br.has(k - 1)); } }
      pts.push([c[k][0], c[k][1], mi[k]]); seg.push(!(k && br.has(k - 1)));
    }
    const o = maplibregl.MercatorCoordinate.fromLngLat(c[0]); this.O = [o.x, o.y]; this.k = o.meterInMercatorCoordinateUnits();
    this.ll = pts.map((q) => new maplibregl.LngLat(q[0], q[1]));
    this.xy = pts.map((q) => { const t = maplibregl.MercatorCoordinate.fromLngLat(q); return [(t.x - o.x) / this.k, (o.y - t.y) / this.k, q[2]]; });
    const K = []; this.nseg = 0; for (let k = 1; k < pts.length; k++) { if (!seg[k]) continue; const b = this.nseg++ * 4; K.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    this.seg = seg; this.D = new Float32Array(this.nseg * 40); this.z = new Float32Array(pts.length); this.at = 0;
    const v = this.v = gl.createVertexArray(); gl.bindVertexArray(v); this.b1 = gl.createBuffer(); this.b2 = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.b1); gl.bufferData(gl.ARRAY_BUFFER, this.D, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.b2); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(K), gl.STATIC_DRAW);
    for (const [n, s, off] of [['a_a', 4, 0], ['a_b', 4, 16], ['a_c', 2, 32]]) { const l = gl.getAttribLocation(p, n); if (l < 0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 40, off); }
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); this.nl = K.length;
    const st = P.man.style || {}, rgba = (s, d) => { const h = hexRGB(s, null); if (h) return [...h, 1]; const r = /rgba?\(([^)]+)\)/.exec(s ?? ''); if (!r) return d; const v = r[1].split(',').map(Number); return [v[0], v[1], v[2], v[3] ?? 1]; };
    this.todo = rgba(st.todo, [236, 238, 240, 0.55]); this.todoCase = rgba(st.todoCase, [14, 18, 22, 0.18]);
  },
  onRemove(m, gl) { gl.deleteProgram(this.q); gl.deleteBuffer(this.b1); gl.deleteBuffer(this.b2); gl.deleteVertexArray(this.v); this.nl = 0; },
  heights(gl) {   // each point on the ground as the map draws it now (times its exaggeration), 1.5 m up; refreshed at most every 150 ms while things change
    const T = this.m.terrain, now = performance.now(); if (!T) return false; if (now - this.at < 150 && this.ok) { if (!this.tm) this.tm = setTimeout(() => { this.tm = 0; this.m.triggerRepaint(); }, 160); return true; } this.at = now;
    const ex = T.exaggeration ?? 1, tr = this.m.transform; let ch = !this.ok;
    for (let i = 0; i < this.ll.length; i++) { const z = T.getElevationForLngLat(this.ll[i], tr) + 1.5 * ex; if (Math.abs(z - this.z[i]) > 0.05) { this.z[i] = z; ch = true; } }
    if (ch) { const D = this.D, X = this.xy, Z = this.z; let j = 0;
      for (let k = 1; k < X.length; k++) { if (!this.seg[k]) continue; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { D[j++] = X[k - 1][0]; D[j++] = X[k - 1][1]; D[j++] = Z[k - 1]; D[j++] = X[k - 1][2]; D[j++] = X[k][0]; D[j++] = X[k][1]; D[j++] = Z[k]; D[j++] = X[k][2]; D[j++] = x; D[j++] = y; } }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.b1); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D); gl.bindBuffer(gl.ARRAY_BUFFER, null); }
    this.ok = true; return true;
  },
  render(gl, a) {
    if (!this.nl || !this.heights(gl)) return;
    const k = this.k, O = [this.O[0], this.O[1], 0], M = a.defaultProjectionData.mainMatrix, R = new Float64Array(16);
    for (let r = 0; r < 4; r++) { R[r] = M[r] * k; R[4 + r] = -M[4 + r] * k; R[8 + r] = M[8 + r] * k; R[12 + r] = M[r] * O[0] + M[4 + r] * O[1] + M[12 + r]; }
    const q = this.q, U = (n) => gl.getUniformLocation(q, n), c = this.m.getCanvas(), dpr = c.width / c.clientWidth;
    gl.useProgram(q); gl.bindVertexArray(this.v); gl.uniformMatrix4fv(U('u_m'), false, new Float32Array(R)); gl.uniform2f(U('u_v'), c.width / 2, c.height / 2); gl.uniform1f(U('u_me'), S?.done ? (S.myNps ?? 0) : -1e9);
    gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // the ground line's widths at this zoom (w3: about half at z9, full from z13.3)
    const z = this.m.getZoom(), t = Math.min(1, Math.max(0, (1.2 ** (Math.min(13.3, Math.max(9, z)) - 9) - 1) / (1.2 ** 4.3 - 1))), f = 0.5 + 0.5 * t;
    const line = (side, col, w) => { const r = w * f / 2 * dpr; gl.uniform1f(U('u_side'), side); gl.uniform4f(U('u_col'), col[0] / 255, col[1] / 255, col[2] / 255, col[3]); gl.uniform1f(U('u_r'), r); gl.uniform1f(U('u_b'), Math.max(0.8, 0.6 * dpr)); gl.uniform1f(U('u_w'), r + 1.5); gl.drawElements(gl.TRIANGLES, this.nl, gl.UNSIGNED_INT, 0); };
    line(-1, this.todoCase, 4.2 * 0.8); line(-1, this.todo, 2.6 * 0.8); line(1, [4, 40, 10, 0.55], 3.6 * 0.8 + 1.2); line(1, [25, 245, 45, 1], 3.6 * 0.8);
    gl.depthMask(true); gl.bindVertexArray(null);
  },
};
function addLine3d() {
  if (!P.dem || P.wall || !P.man.style?.line3d || map.getLayer('route-3d')) return;
  map.addLayer(lineLayer);
  for (const l of ['todo-case', 'todo', 'done-glow', 'done']) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', 'none');   // the line is drawn in 3D instead
}
function clearMarkers() { for (const m of markers) m.remove(); for (const m of plEls.values()) m.remove(); plEls = new Map(); markers = []; cpEls = []; meMarker = startMarker = null; }
function placeStatic() {
  clearMarkers();
  startMarker = new maplibregl.Marker({ element: el('start'), anchor: 'center' }).setLngLat(P.route.coords[0]).addTo(map); markers.push(startMarker);
  stEls = [];
  for (const f of P.labels.features) {
    const st = f.properties.st, d = el('st', `<span class="ab">${esc(st)}</span><span class="full">${esc(STATE_NAMES[st] ?? st)}</span>`);
    markers.push(new maplibregl.Marker({ element: d, anchor: 'center' }).setLngLat(f.geometry.coordinates).addTo(map)); stEls.push(d);
  }
  P.cps.forEach((c, i) => {
    const d = el(`cp hide ${P.dem ? 'beside' : i % 2 ? 'down' : 'up'}`); d.append(el('lead'), el('pt'), el('bub', `<span class="nm">${esc(c.name)}</span><span class="togo"></span>`));
    // 3D (Everest, Ethan 12-14 12:15 PM): a checkpoint behind a ridge stays visible (dimmed) and tappable; tapping any
    // checkpoint turns the camera smoothly to the direction worked out for it (pack tool view_bearings.py) so it is in view.
    const m = new maplibregl.Marker({ element: d, anchor: 'top-left', ...(P.dem ? { opacityWhenCovered: '0.55' } : {}) }).setLngLat(c.trailPoint).addTo(map); markers.push(m); cpEls.push(d);
    if (P.dem) d.addEventListener('click', (e) => { e.stopPropagation(); if (realTap()) reveal(c); });
  });
  // Each open break is named where it is crossed ("Cook Strait · ferry"), halfway between the banks; no line is drawn.
  for (const b of P.route.breaks) {
    const a = P.route.coords[b.at], z = P.route.coords[b.at + 1]; if (!a || !z) continue;
    const d = el('cross', `<span>${esc(b.name)}${b.kind ? ` · ${esc(b.kind)}` : ''}</span>`);
    markers.push(new maplibregl.Marker({ element: d, anchor: 'center' }).setLngLat([(a[0] + z[0]) / 2, (a[1] + z[1]) / 2]).addTo(map));
  }
}
// ---------------------------------------------------------------- real places (names appear progressively as you zoom in)
// Each place carries the zoom its name appears from (minz, spaced so names never crowd) and a priority (rank). Only names in
// view are made; anything that would touch a checkpoint, a state name, a participant or another name is left out for now.
let plEls = new Map();
const ft = (m) => Math.round(m * 3.28084).toLocaleString('en-US');
function placeLabel(f) { const d = placeEl(f); d.dataset.minz = f.properties.minz; return d; }
function placeEl(f) {
  const p = f.properties, k = p.kind;
  if (k === 'peak') return el(`pl peak`, `<span class="tri"></span><span class="nm">${esc(p.name)}</span>${p.eleM ? `<span class="ele">${S?.units === 'km' ? `${p.eleM.toLocaleString('en-US')} m` : `${ft(p.eleM)} ft`}</span>` : ''}`);
  if (k === 'town') return el('pl town', `<span class="nm">${esc(p.name.replace(/, [A-Z]{2}$/, ''))}</span>`);
  return el(`pl ${k === 'landmark' ? 'mark' : 'water'}`, `<span class="nm">${esc(p.name)}</span>`);
}
function places(taken, hit) {
  if (!P?.places) return;
  const z = map.getZoom(), b = map.getBounds(), want = [];
  for (const f of P.places.features) {
    if (f.properties.minz > z + 0.05) continue;
    const [x, y] = f.geometry.coordinates; if (x < b.getWest() || x > b.getEast() || y < b.getSouth() || y > b.getNorth()) continue;
    want.push(f); if (want.length >= 90) break;
  }
  want.sort((a, c) => a.properties.minz - c.properties.minz || a.properties.rank - c.properties.rank);
  const keep = new Set(want.map((f) => f.properties.rank));
  for (const [r, m] of plEls) if (!keep.has(r)) { m.remove(); plEls.delete(r); }
  let shown = 0; const towns = [];
  for (const f of want) {
    let m = plEls.get(f.properties.rank);
    if (!m) { m = new maplibregl.Marker({ element: placeLabel(f), anchor: f.properties.kind === 'town' ? 'left' : f.properties.kind === 'peak' ? 'top' : 'center', offset: f.properties.kind === 'peak' ? [0, -6] : [0, 0] }).setLngLat(f.geometry.coordinates).addTo(map); plEls.set(f.properties.rank, m); }
    const d = m.getElement(); d.classList.remove('gone');
    const r = d.getBoundingClientRect();
    if (shown >= 40 || !r.width || r.left < 2 || r.right > innerWidth - 2 || r.top < insets.top || r.bottom > innerHeight - insets.bottom || hit(r)) { d.classList.add('gone'); continue; }
    taken.push(r); shown++; if (f.properties.kind === 'town') towns.push(f.properties.rank);
  }
  // continuous maps: a town's dot shows only while its name does, so there are no unexplained dots
  if (P.man.continuous && map.getLayer('town-dots')) { const k = towns.sort((a, c) => a - c).join(); if (k !== townKey) { townKey = k; map.setFilter('town-dots', ['all', ['==', ['get', 'kind'], 'town'], ['in', ['get', 'rank'], ['literal', towns]]]); } }
}
let townKey = null;
// elevation on the route at an NPS mile, from the route's own profile (null when the route has none)
function elevationAt(m) {
  const e = P.route.elev, mm = P.route.miles; if (!e || e.length !== mm.length) return null;
  if (m <= mm[0]) return e[0]; if (m >= mm[mm.length - 1]) return e[e.length - 1];
  let i = 1; while (mm[i] < m) i++;
  const f = (m - mm[i - 1]) / ((mm[i] - mm[i - 1]) || 1); return e[i - 1] + f * (e[i] - e[i - 1]);
}
// Vibrant, clearly different from each other and from my green (#19F52D / #39FF14).
const OTHER_COLORS = ['#FF3D7F', '#2EC5FF', '#FFB020', '#FF2E2E', '#FF6A2B', '#FFE14D', '#FF8A80', '#00E5C8'];   // never lavender/purple (Ethan 12-04)
function otherColor(p) {
  if (Number.isInteger(p.slot)) return OTHER_COLORS[((p.slot % OTHER_COLORS.length) + OTHER_COLORS.length) % OTHER_COLORS.length];
  const k = String(p.id ?? p.name ?? ''); let h = 0; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
  return OTHER_COLORS[h % OTHER_COLORS.length];
}
function update() {
  const me = S.participants.find((p) => p.me) ?? S.participants[0];
  const myMiles = me.miles, myNps = toNps(myMiles);
  // checkpoints: everything reached keeps its label; exactly one unreached (the next) is shown
  let r = 0; P.cps.forEach((c, i) => { if (c.appMile <= myMiles + 1e-9) r = i; });
  r = Math.max(r, Math.min(P.cps.length - 1, (S.reached ?? 0) - 1), 0);
  // Climbs (manifest.showAllCheckpoints, Everest): every camp is named along the route from the start; trails reveal
  // the next checkpoint as you go.
  const all = !!P.man.showAllCheckpoints;
  cpEls.forEach((d, i) => { d.classList.toggle('hide', !all && i > r + 1); d.classList.toggle('ahead', all && i > r + 1); d.classList.toggle('reached', i <= r); d.classList.toggle('next', i === r + 1); });
  const nx = P.cps[r + 1], tg = cpEls[r + 1]?.querySelector('.togo');
  for (const d of cpEls) d.querySelector('.togo').textContent = '';
  if (nx && tg) {
    const mi = Math.max(0, nx.appMile - myMiles);
    // climbs only (a route with an elevation profile and checkpoints with heights): the height still to climb to the next
    // checkpoint, beside the distance. Trails such as the Appalachian Trail carry neither, so their bubble is unchanged.
    const up = nx.elevationM != null ? elevationAt(myNps) : null;
    const climb = up == null ? '' : S.units === 'km' ? ` · ${Math.max(0, Math.round(nx.elevationM - up)).toLocaleString('en-US')} m up`
      : ` · ${Math.max(0, Math.round((nx.elevationM - up) * 3.28084)).toLocaleString('en-US')} ft up`;
    // climbs: under 0.1 mi/km the distance gets a second decimal, so a checkpoint just ahead never reads 0.0 (Ethan 12-14 4:30 PM)
    const f = (v) => (climb && v < 0.095 ? v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : fmt(v));
    tg.textContent = S.units === 'km' ? `${f(mi * 1.609344)} km${climb} to go` : `${f(mi)} mi${climb} to go`;
  }
  if (r !== discovered) { discovered = r; send('discovered', { reached: r + 1, next: P.cps[r + 1]?.name ?? null }); }
  S.doneXY = null; S.done = doneLine(myNps); map.getSource('done').setData(S.done ?? { type: 'FeatureCollection', features: [] });
  // positions: me luminous at the leading edge; others small
  for (const m of markers.filter((m) => m._inneriseOther)) m.remove();
  if (P.wall && P.wallFixed) { wallAt.clear(); for (const [k, v] of P.wallFixed) wallAt.set(k, v); }   // only today's dots, not every earlier spot
  markers = markers.filter((m) => !m._inneriseOther);
  let shared = 0;
  for (const p of S.participants) {
    if (p === me) continue;
    // Ethan 12-14 9:50 PM: everyone else glows like me, each in their own vibrant colour (never my green), kept for the
    // whole adventure: the server's slot when the phone sends it, else a stable pick from their id/name.
    const d = el('other', p.name ? `<b>${esc(p.name)}</b>` : null);
    const c = otherColor(p);
    d.style.setProperty('--c', c); d.style.setProperty('--cg', c + 'cc'); d.style.setProperty('--cs', c + '4d'); d.style.setProperty('--cp', c + '8c');
    // Ethan 12-16 9:02 AM: someone on the same spot as me (Base Camp, early in a climb) shows as a ring of their colour round my
    // dot, so both are seen and neither moves off the route; two or more there get rings one size apart.
    const at = pointAt(toNps(p.miles)), mine = pointAt(myNps);
    // How close counts as the same spot: 20 m on every map, unless the pack asks for less (manifest.sameSpotM, 0 to 20). Climbing
    // routes are only 150 to 250 m long, so 20 m there caught friends a few metres up the wall and drew them as big rings; those
    // packs ask for 0.5 m, so only someone truly on my spot gets a ring and everyone else is a small dot. Maps that don't ask are unchanged.
    const same = Number.isFinite(P.man.sameSpotM) ? Math.min(20, Math.max(0, P.man.sameSpotM)) : 20;
    if (metres(at, mine) < same) { d.classList.add('shared'); d.style.setProperty('--ring', String(shared++)); }
    if (P.wall) { const z = elevationAt(toNps(p.miles)); if (z != null) wallAt.set(wallKey(at), z); }
    const m = new maplibregl.Marker({ element: d, anchor: 'center', opacityWhenCovered: '1' }).setLngLat(at).addTo(map); m._inneriseOther = true; markers.push(m);
  }
  if (!meMarker) { meMarker = new maplibregl.Marker({ element: el('me'), anchor: 'center', opacityWhenCovered: '1' }); markers.push(meMarker); }   // Ethan 12-16 8:30 AM: dots never fade behind a ridge (his own was at 20%)
  if (P.wall) { const z = elevationAt(myNps); if (z != null) wallAt.set(wallKey(pointAt(myNps)), z); }
  meMarker.setLngLat(pointAt(myNps)).addTo(map);
  S.mePoint = pointAt(myNps); S.myNps = myNps;
}
// Flat maps: the walked (green) line on the screen, for keeping checkpoint names off it. Flat maps are always north up and
// never tilted, so a point's place on the screen is one scale and one shift away from its fixed map position; steps under
// 2 px and everything outside the view are skipped, so a whole trail costs next to nothing on every frame.
function walkedOnScreen() {
  const g = S.done?.geometry; if (!g) return [];
  const lines = g.type === 'MultiLineString' ? g.coordinates : [g.coordinates];   // never a piece across an open break
  const my = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
  if (!S.doneXY) S.doneXY = lines.filter((l) => l.length >= 2).map((line) => { const a = new Float64Array(line.length * 2); line.forEach((c, i) => { a[2 * i] = c[0] * Math.PI / 180; a[2 * i + 1] = my(c[1]); }); return a; });
  const c = map.getCenter(), o = map.project(c), k = 512 * 2 ** map.getZoom() / (2 * Math.PI), x0 = c.lng * Math.PI / 180, y0 = my(c.lat), out = [];
  for (const q of S.doneXY) {
    let ax = o.x + (q[0] - x0) * k, ay = o.y - (q[1] - y0) * k;
    for (let i = 2; i < q.length; i += 2) {
      const bx = o.x + (q[i] - x0) * k, by = o.y - (q[i + 1] - y0) * k;
      if (Math.abs(bx - ax) + Math.abs(by - ay) < 2 && i < q.length - 2) continue;
      if (Math.max(ax, bx) > 0 && Math.min(ax, bx) < innerWidth && Math.max(ay, by) > 0 && Math.min(ay, by) < innerHeight) out.push([ax, ay, bx, by]);
      ax = bx; ay = by;
    }
  }
  return out;
}
// does the piece a-b come within m px of the box r?
function crosses([ax, ay, bx, by], r, m) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dy = by - ay;
  for (const [p, q] of [[-dx, ax - r.left + m], [dx, r.right + m - ax], [-dy, ay - r.top + m], [dy, r.bottom + m - ay]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}
function declutter() {
  if (!P || !cpEls.length) return;
  document.documentElement.style.setProperty('--k', Math.min(1, Math.max(0, (map.getZoom() - 5) / 8)).toFixed(3));   // marker size follows zoom
  const order = cpEls.map((d, i) => i).filter((i) => !cpEls[i].classList.contains('hide')).sort((a, b) => (cpEls[b].classList.contains('next') - cpEls[a].classList.contains('next')) || b - a);
  const taken = [];
  const hit = (r) => taken.some((t) => r.left < t.right + 4 && r.right > t.left - 4 && r.top < t.bottom + 3 && r.bottom > t.top - 3);
  // people close together (Ethan 12-16 12:34 AM, supersedes the 12-14 fan-out): every dot stays exactly on its own
  // progress point on the route, at every zoom, angle and full screen, even on the same spot; only the names move
  { const others = markers.filter((m) => m._inneriseOther);
    for (const m of others) m.setOffset([0, 0]);
    // a name keeps clear of every dot (mine included), every other name and the map scale
    // (each name's first spot above and below is measured once for everybody; the other spots are worked out from those,
    // so a big group doesn't slow the map down)
    const named = others.map((m) => ({ o: m.getElement(), b: m.getElement().querySelector('b') })).filter((x) => x.b);
    const dots = [...document.querySelectorAll('.me, .other')].map((el) => ({ el, r: el.getBoundingClientRect() })), placedR = scaleEl.hidden ? [] : [scaleEl.getBoundingClientRect()];
    for (const { o, b } of named) { o.style.setProperty('--lbl', '0'); o.classList.remove('lbl-down'); b.style.marginLeft = '0px'; }
    for (const x of named) x.up = x.b.getBoundingClientRect();
    for (const { o } of named) o.classList.add('lbl-down');
    for (const x of named) x.down = x.b.getBoundingClientRect();
    const step = 18;   // trailmap.css: one --lbl row
    for (const { o, b, up, down } of named) {
      // 3D: also slid to either side; a name with no free spot at all is hidden until there is room, never drawn over another
      // every map (Ethan 12-15 4:51 PM): a name stays fully inside the map with padding (slid in from an edge, its dot
      // unchanged), never touches another name or dot, and a name with no free spot is hidden until there is room
      const side = up.width / 2 + 8, PAD = 6; let free = false, slot = 0, dx = 0, r = null;
      for (slot = 0; slot < 30 && !free; slot++) {
        const base = slot % 2 ? down : up, dy = (slot % 2 ? 1 : -1) * step * Math.floor(slot / 2);
        for (const sx of [0, side, -side, 2 * side, -2 * side]) {
          dx = sx;
          const lo = insets.left + PAD - base.left, hi = innerWidth - insets.right - PAD - base.right;   // keep inside left/right
          if (dx < lo) dx = lo; if (dx > hi) dx = hi;
          r = { left: base.left + dx, right: base.right + dx, top: base.top + dy, bottom: base.bottom + dy };
          const on = (t) => r.left < t.right + 3 && r.right > t.left - 3 && r.top < t.bottom + 2 && r.bottom > t.top - 2;
          if (r.left < insets.left + PAD - 0.5 || r.right > innerWidth - insets.right - PAD + 0.5) continue;
          if (r.bottom > innerHeight - insets.bottom - PAD || r.top < insets.top + PAD) continue;   // never cut off by the map's edge
          if (!placedR.some(on) && !dots.some((x) => x.el !== o && on(x.r))) { free = true; break; }
        }
      }
      { const d = dots.find((x) => x.el === o).r, cx = (d.left + d.right) / 2, cy = (d.top + d.bottom) / 2; if (cx < 0 || cx > innerWidth || cy < 0 || cy > innerHeight) free = false; }   // no name without its dot in view
      slot--;
      o.style.setProperty('--lbl', String(Math.floor(slot / 2))); o.classList.toggle('lbl-down', slot % 2 === 1); b.style.marginLeft = `${dx}px`;
      b.style.visibility = free ? '' : 'hidden'; if (!free) continue;
      placedR.push(r); } }
  // the dots, the people's names (Ethan 12-15 1:40 PM: checkpoint labels were drawn over them) and the map scale are kept clear
  for (const m of document.querySelectorAll('.me, .other, .other b')) if (m.style.visibility !== 'hidden') taken.push(m.getBoundingClientRect());
  if (!scaleEl.hidden) taken.push(scaleEl.getBoundingClientRect());
  // 3D: full screen (edge to edge) has the app's round close button in the upper-left corner, so names keep out of it
  if (P.dem && innerWidth >= screen.width - 2) taken.push({ left: 0, top: 0, right: 66, bottom: 58 });
  // 3D: a name also keeps off the other checkpoints' dots when there is a spot for it (else it stays where it always was)
  const spots = P.dem ? cpEls.filter((d) => !d.classList.contains('hide')).map((d) => d.querySelector('.pt').getBoundingClientRect()) : [];
  const onSpot = (r) => spots.some((t) => r.left < t.right + 2 && r.right > t.left - 2 && r.top < t.bottom + 2 && r.bottom > t.top - 2);
  // flat maps: a name keeps off the walked (green) line when there is a spot for it (else it stays where it always was)
  const walked = P.dem ? [] : walkedOnScreen(), onLine = (r) => walked.some((s) => crosses(s, r, 3));
  // 3D maps (Ethan 12-16, approved picture "names on trail"): each checkpoint's name sits right beside its own dot, level
  // with it, on the side that leaves the route clear; no leader line. It moves only to keep clear of a button, another name
  // or another dot. The app's round buttons: one in the upper-right corner, up to three in the lower-right corner.
  const route3d = P.dem ? routeOnScreen() : [];
  if (P.dem) taken.push({ left: innerWidth - 54, right: innerWidth, top: 0, bottom: 54 }, { left: innerWidth - 54, right: innerWidth, top: innerHeight - 162, bottom: innerHeight });
  for (const i of order) {
    const d = cpEls[i], pref = i % 2 ? 'down' : 'up', alt = pref === 'up' ? 'down' : 'up';
    d.classList.remove('nolabel', 'short');
    // a checkpoint whose spot is off the screen (behind the camera or past an edge) shows no name; the camera buttons bring it back
    { const q = d.querySelector('.pt').getBoundingClientRect(); if (q.right < 0 || q.left > innerWidth || q.bottom < 0 || q.top > innerHeight) { d.classList.add('nolabel'); continue; } }
    if (P.dem) { const r = beside(d, route3d, hit, onSpot); if (r) taken.push(r); else d.classList.add('nolabel'); continue; }
    let placed = false;
    // above or below the spot; centred, else slid sideways (the leader still points at the exact spot), always fully on screen
    const ways = [[pref, false], [alt, false], [pref, true], [alt, true]];
    for (const [side, short, clear] of [...ways.map((w) => [...w, true]), ...ways]) {
      d.classList.toggle('up', side === 'up'); d.classList.toggle('down', side === 'down'); d.classList.toggle('short', short);
      const bub = d.querySelector('.bub'); bub.style.marginLeft = '0px';
      const r0 = bub.getBoundingClientRect(), hw = r0.width / 2 - 10;
      for (const shift of [0, hw, -hw]) {
        let dx = shift, l = r0.left + dx, rr = r0.right + dx;
        if (l < insets.left + 6) dx += insets.left + 6 - l; else if (rr > innerWidth - insets.right - 6) dx -= rr - (innerWidth - insets.right - 6);
        bub.style.marginLeft = `${dx}px`; const r = bub.getBoundingClientRect();
        if (r.top >= insets.top + 4 && r.bottom <= innerHeight - insets.bottom - 4 && !hit(r) && !(clear && (onSpot(r) || onLine(r)))) { taken.push(r); placed = true; break; }
      }
      if (placed) break;
    }
    if (!placed) { d.classList.add('nolabel'); d.classList.toggle('up', pref === 'up'); d.classList.toggle('down', pref === 'down'); }
  }
  // state names: full name when zoomed in and it fits, else the abbreviation, else hidden (never over a stop or the dot)
  const full = map.getZoom() >= 7.5;
  for (const d of stEls) {
    d.classList.remove('gone'); let ok = false;
    for (const f of full ? [true, false] : [false]) {
      d.classList.toggle('isfull', f); const r = d.getBoundingClientRect();
      if (r.width && r.left >= 2 && r.right <= innerWidth - 2 && r.top >= insets.top && r.bottom <= innerHeight - insets.bottom && !hit(r)) { taken.push(r); ok = true; break; }
    }
    if (!ok) d.classList.add('gone');
  }
  places(taken, hit);   // real places last: they give way to every checkpoint, state name and participant
}
// the whole route's pieces on the screen (3D), for keeping names off it
function routeOnScreen() {
  const at = P.route.coords.map((c) => map.project(c)), breaks = new Set(P.route.breaks.map((b) => b.at)), out = [];
  for (let k = 1; k < at.length; k++) { const a = at[k - 1], b = at[k]; if (breaks.has(k - 1) || ![a.x, a.y, b.x, b.y].every(Number.isFinite)) continue;
    if (Math.max(a.x, b.x) < 0 || Math.min(a.x, b.x) > innerWidth || Math.max(a.y, b.y) < 0 || Math.min(a.y, b.y) > innerHeight) continue;
    out.push([[a.x, a.y], [b.x, b.y]]); }
  return out;
}
// puts a 3D checkpoint's name beside its dot; returns the name's place on the screen, or null when there is no free spot
function beside(d, route, hit, onSpot) {
  const bub = d.querySelector('.bub'), q = d.querySelector('.pt').getBoundingClientRect(), b = bub.getBoundingClientRect();
  const w = b.width, h = b.height, cx = (q.left + q.right) / 2, cy = (q.top + q.bottom) / 2; let best = null;
  // close to the dot first; a little farther out when someone's dot and glow are on it
  for (const gap of [4, 16]) { for (const side of ['right', 'left']) for (const dy of [0, -9, 9]) {
    const left = side === 'right' ? q.right + gap : q.left - gap - w, r = { left, right: left + w, top: cy - h / 2 + dy, bottom: cy + h / 2 + dy };
    if (r.left < 6 || r.right > innerWidth - 6 || r.top < insets.top + 4 || r.bottom > innerHeight - insets.bottom - 4 || hit(r) || onSpot(r)) continue;
    // fewest pieces of the route under the name; level with the dot; the side it already had, so it doesn't jump as the map moves
    const cost = route.filter((s) => crosses(s, r, 1)).length + Math.abs(dy) / 100 + (d.dataset.side && d.dataset.side !== side ? 1.5 : 0);
    if (!best || cost < best.cost) best = { r, cost, side };
  } if (best) break; }
  if (!best) return null;
  d.dataset.side = best.side; bub.style.left = `${best.r.left - cx}px`; bub.style.top = `${best.r.top - cy}px`;
  return best.r;
}
// Labels re-place on every frame on flat maps. On 3D packs that layout work (many reads of label positions) made pinch and
// pan stutter and jump (Ethan 12-14 6:24 PM, Everest on his phone), so while a 3D map moves it runs at most every 120 ms,
// plus once when the move ends.
const metres = (a, b) => Math.hypot((a[0] - b[0]) * 111320 * Math.cos(a[1] * Math.PI / 180), (a[1] - b[1]) * 110540);
// 3D maps (Ethan 12-16 9:02 AM: "the trail marker needs to be on the trail"): where a ridge or slope in front hides a stretch
// of the route, the route still shows faintly through it, so every checkpoint and every dot always sits on a visible line.
// The faint line is drawn over the map (under the markers), at the route's own colour and width, from the route's points as
// they stand on the ground; the drawn route itself is unchanged.
const hid = document.createElement('canvas'); hid.className = 'hidden-route';
function drawHidden() {
  if (!P?.dem || !P.route) { hid.hidden = true; return; }
  const box = map.getCanvas(); if (hid.parentNode !== box.parentNode) box.after(hid);
  hid.hidden = false; const r = devicePixelRatio || 1, wpx = box.clientWidth, hpx = box.clientHeight;
  if (hid.width !== Math.round(wpx * r) || hid.height !== Math.round(hpx * r)) { hid.width = Math.round(wpx * r); hid.height = Math.round(hpx * r); hid.style.width = `${wpx}px`; hid.style.height = `${hpx}px`; }
  const g = hid.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, wpx, hpx);
  const z = map.getZoom(), t = Math.min(1, Math.max(0, (1.2 ** (Math.min(13.3, Math.max(9, z)) - 9) - 1) / (1.2 ** 4.3 - 1)));
  g.lineWidth = 1.6 * 0.6 + t * (2.6 * 0.8 - 1.6 * 0.6); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = P.man.style?.todo ?? 'rgba(236,238,240,0.9)'; g.globalAlpha = 0.45;
  // with the 3D line (style.line3d), close up this faint line follows its points every few metres, so the two lie on each other
  const L3 = z >= 13 && map.getLayer('route-3d') && lineLayer.ll ? lineLayer : null, pts = L3 ? L3.ll : P.route.coords;
  const rb = new Set(P.route.breaks.map((b) => b.at)), breaks = L3 ? { has: (i) => !L3.seg[i + 1] } : rb; g.beginPath(); let pen = false;
  pts.forEach((c, i) => {
    const q = map.project(c); const ok = Number.isFinite(q.x) && Number.isFinite(q.y) && q.y > -hpx && q.y < hpx * 2;
    if (ok && pen) g.lineTo(q.x, q.y); else if (ok) g.moveTo(q.x, q.y);
    pen = ok && !breaks.has(i);
  });
  g.stroke();
  // style.doneThrough (not set on Everest): the walked part seen through a ridge is green like the rest of it, not the to-go blue
  if (P.man.style?.doneThrough && S?.done) {
    const me = S.myNps ?? 0, k3 = L3 ? L3.xy.findIndex((q) => q[2] > me) : 0, n = L3 ? (k3 < 0 ? pts.length - 1 : Math.max(0, k3 - 1)) : idxAt(me), at = S.mePoint; g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.lineWidth += 1;
    const path = () => { g.beginPath(); pen = false; [...pts.slice(0, n + 1), at].forEach((c, i) => {
      const q = map.project(c), ok = Number.isFinite(q.x) && Number.isFinite(q.y) && q.y > -hpx && q.y < hpx * 2;
      if (ok && pen) g.lineTo(q.x, q.y); else if (ok) g.moveTo(q.x, q.y); pen = ok && !breaks.has(i); }); g.stroke(); };
    path(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.6; g.strokeStyle = '#19F52D'; path();
  }
}
map.on('render', drawHidden);
let dq = 0, lastDq = 0;
map.on('render', () => {
  if (dq) return;
  if (P?.dem && map.isMoving() && performance.now() - lastDq < 120) return;
  dq = requestAnimationFrame(() => { dq = 0; lastDq = performance.now(); declutter(); });
});
map.on('moveend', () => { if (P?.dem) { lastDq = 0; declutter(); } });
// Map scale (Ethan 12-15 1:44 PM): lower left, a thin white bar that follows zoom, tilt and the person's units. In a
// tilted 3D view the ground nearer the bottom looks bigger than the ground farther up, so the bar measures the ground at the
// middle of the view (where the camera looks and the map recentres on you), at that ground's own height.
const scaleEl = document.createElement('div'); scaleEl.className = 'scale'; scaleEl.hidden = true;
scaleEl.innerHTML = '<span class="lbl"></span><span class="bar"></span>'; document.body.appendChild(scaleEl);
const scaleBar = scaleEl.querySelector('.bar'), scaleLbl = scaleEl.querySelector('.lbl');
const niceBelow = (x) => { const p = 10 ** Math.floor(Math.log10(x)); for (const n of [5, 2, 1]) if (n * p <= x) return n * p; return p; };
let scaleKey = '';
function updateScale() {
  if (!P || !S) { scaleEl.hidden = true; return; }
  const cv = map.getCanvas(), w = cv.clientWidth, h = cv.clientHeight;
  const cy = (insets.top + h - insets.bottom) / 2, cx = (insets.left + w - insets.right) / 2;
  // 3D: worked out from the camera (the ground length of a point at the middle of the view). Picking two spots on the screen
  // read miles too long beside a ridge, where one of them landed on the valley far behind it. Flat maps pick two spots.
  let mpp;
  if (P.dem) mpp = 40075016.686 * Math.cos(map.getCenter().lat * Math.PI / 180) / (512 * 2 ** map.getZoom());
  else { const a = map.unproject([cx - 12, cy]), b = map.unproject([cx + 12, cy]); mpp = a.distanceTo(b) / 24; }
  if (!(mpp > 0) || !Number.isFinite(mpp)) { scaleEl.hidden = true; return; }
  const maxM = mpp * 88;   // the bar is at most 88 points wide
  let m, label;
  if (S.units === 'km') {
    if (maxM >= 1000) { const v = niceBelow(maxM / 1000); m = v * 1000; label = `${v} km`; } else { const v = niceBelow(maxM); m = v; label = `${v} m`; }
  } else {
    const ftMax = maxM / 0.3048;
    if (ftMax >= 5280) { const v = niceBelow(ftMax / 5280); m = v * 1609.344; label = `${v} mi`; } else { const v = niceBelow(ftMax); m = v * 0.3048; label = `${v.toLocaleString('en-US')} ft`; }
  }
  const px = Math.max(12, Math.round(m / mpp)), key = `${px}|${label}|${insets.left}|${insets.bottom}`;
  if (key === scaleKey && !scaleEl.hidden) return;
  scaleKey = key; scaleBar.style.width = px + 'px'; scaleLbl.textContent = label;
  scaleEl.style.left = (insets.left + 14) + 'px'; scaleEl.style.bottom = (insets.bottom + 12) + 'px'; scaleEl.hidden = false;
}
map.on('render', updateScale); map.on('pitch', () => { if (P?.dem) paintSky(); }); map.on('resize', updateScale);   // every frame: terrain height settles after tiles load, not only when the camera moves
window.__scale = () => ({ hidden: scaleEl.hidden, label: scaleLbl.textContent, px: parseFloat(scaleBar.style.width), left: scaleEl.style.left, bottom: scaleEl.style.bottom });
// the app keeps the last camera so a reload after iOS ends the web process opens in the same place
map.on('moveend', () => { if (!P) return; const c = map.getCenter(); send('camera', { lng: +c.lng.toFixed(6), lat: +c.lat.toFixed(6), zoom: +map.getZoom().toFixed(3), pitch: +map.getPitch().toFixed(1), bearing: +map.getBearing().toFixed(1) }); });
const pad = () => ({ top: insets.top + 36, bottom: insets.bottom + 36, left: insets.left + 24, right: insets.right + 24 });
function whole(anim) {
  const c = P.route.coords; let b = [180, 90, -180, -90]; for (const p of c) { b = [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])]; }
  const pd = pad(); const brg = P.dem ? (P.man.camera?.bearing ?? 0) : 0;
  // measured without the margins 'my position' leaves on the map: with them the whole trail landed 36 points too far left and
  // its start was cut off (both calls happen before anything is drawn, so nothing jumps)
  const had = map.getPadding(); map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
  const cam = map.cameraForBounds([[b[0], b[1]], [b[2], b[3]]], { bearing: brg, padding: { top: pd.top + 34, bottom: pd.bottom + 40, left: pd.left + 10, right: pd.right + 10 } });
  map.setPadding(had);
  if (cam) map.easeTo({ ...cam, ...(P.dem ? { pitch: pitchFor(cam.zoom), bearing: brg } : {}), padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: anim ? (P.dem ? 1000 : 600) : 0 }); }
// (Ethan 12-13 14:38Z) The map opens centred on the participant at one close-up zoom, and recenter always returns to that
// same position and zoom. The whole trail stays one tap away ('whole').
const ME_ZOOM = 9;   // his 9:36 AM screenshot (about 50 km across the map)
// 3D packs: recenter looks from the direction worked out for that point of the route (route.properties.viewBearings),
// so the participant, the route ahead and the next checkpoint are in sight. The camera only moves on open, recenter,
// the whole-route button or a checkpoint tap: never on its own while someone is moving the map.
// Tilt follows zoom on camera moves the app makes (camera.pitchByZoom: [[zoom, degrees], ...]); manual tilt is left alone.
function pitchFor(z) {
  const t = P.man.camera?.pitchByZoom; if (!t?.length) return P.man.camera?.pitch ?? 20;
  if (z <= t[0][0]) return t[0][1]; if (z >= t.at(-1)[0]) return t.at(-1)[1];
  let i = 1; while (t[i][0] < z) i++; const f = (z - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return t[i - 1][1] + f * (t[i][1] - t[i - 1][1]);
}
function bearingAt(nps) {
  const vb = P.route.viewBearings, mm = P.route.miles; if (!vb || vb.length !== mm.length) return map.getBearing();
  let i = 0; while (i < mm.length - 1 && Math.abs(mm[i + 1] - nps) <= Math.abs(mm[i] - nps)) i++; return vb[i];
}
// Closest zoom of a 3D pack (Ethan 12-15 1:40 PM): 1.5 past its finest height tiles, where the ground still looks good (about
// 1.5 m a point on Everest; past that it turns soft and tile seams show), never less than the pack asks for. Recenter goes
// to one zoom short of it, so there is always room to pinch closer. The same rule serves every mountain, from its own data.
function closestZoom() { const c = P.man.camera || {}; return Math.max(c.maxZoom ?? 13, demMax() + 1.5); }
function meZoomFor() { if (S.meZoom != null) return S.meZoom; const z = P.man.camera?.meZoom ?? ME_ZOOM; return P.dem ? Math.max(z, closestZoom() - 1) : P.man.continuous && P.wholeZoom ? Math.max(z, Math.min(12, P.wholeZoom + 1)) : z; }   // short trails: my position is always closer than the whole route
function recenter(anim) { const z = meZoomFor(); map.easeTo({ center: S.mePoint, zoom: z, ...(P.dem ? { pitch: pitchFor(z), bearing: bearingAt(S.myNps) } : {}), padding: pad(), duration: anim ? (P.dem ? 1000 : 600) : 0 }); }
// 3D packs with camera.open: the map opens low, from the participant looking forward and up at camera.open.lookAt (Everest:
// the summit), so the height and steepness show at once (Ethan 12-14 4:30 PM). Recenter keeps the route-ahead view.
function openView() {
  const o = P.man.camera.open, me = S.mePoint, t = o.lookAt;
  const k = Math.cos(me[1] * Math.PI / 180), dx = (t[0] - me[0]) * k, dy = t[1] - me[1];
  const near = Math.hypot(dx, dy) * 111.32 < (o.nearKm ?? 1.2);
  const brg = near ? bearingAt(S.myNps) : (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360;
  const f = o.toward ?? 0.4, c = near ? me : [me[0] + (t[0] - me[0]) * f, me[1] + (t[1] - me[1]) * f];
  // a shorter map (Android's is 460 high, the iPhone's 520) steps back in proportion, so it frames the same view and my dot stays in it
  map.jumpTo({ center: c, zoom: (o.zoom ?? 12.3) + Math.min(0, Math.log2(innerHeight / 515)), pitch: o.pitch ?? 74, bearing: brg, padding: pad() });
}
// Ethan 12-14 7:48 PM (Everest zoom still glitchy on his iPhone): a pinch or drag that starts or ends on a checkpoint
// bubble must never count as a tap on it. On iPhone the end of a gesture over a bubble could arrive as a tap and fly the
// camera to that camp, so the map leapt away mid-zoom. Only a single, still, short touch while the map is at rest counts.
let tch = { n: 0, moved: false, t0: 0 }, lastMoveEnd = 0;
{
  const box = map.getCanvasContainer();
  box.addEventListener('touchstart', (e) => { if (!tch.n) tch = { n: 0, moved: false, t0: performance.now(), x: e.touches[0].clientX, y: e.touches[0].clientY }; tch.n = Math.max(tch.n, e.touches.length); }, { passive: true, capture: true });
  box.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (e.touches.length > 1 || Math.hypot(t.clientX - tch.x, t.clientY - tch.y) > 8) tch.moved = true; tch.n = Math.max(tch.n, e.touches.length); }, { passive: true, capture: true });
  box.addEventListener('touchend', (e) => { if (!e.touches.length) setTimeout(() => { tch.n = 0; }, 450); }, { passive: true, capture: true });
  map.on('moveend', () => { lastMoveEnd = performance.now(); });
}
function realTap() {
  if (map.isMoving()) return false;
  if (tch.t0 && (tch.n > 1 || tch.moved || performance.now() - tch.t0 > 600)) return false;
  return performance.now() - lastMoveEnd > 350;
}
function reveal(c) {
  const z = Math.min(map.getMaxZoom(), Math.max(map.getZoom(), P.man.camera?.cpZoom ?? 13));
  map.easeTo({ center: c.trailPoint, bearing: c.viewBearing ?? map.getBearing(), pitch: pitchFor(z), zoom: z, padding: pad(), duration: 1100, essential: true });
}
async function handle(type, pl) {
  if (type === 'show') {
    const t = performance.now();
    if (!S || S.pack.id !== pl.pack.id) { opening = true; opened = 0.2; asked = got = 0; }
    try { await loadPack(pl.pack.id, pl.pack.version); } catch (e) { send('error', { code: 'pack_unavailable', detail: String(e.message).slice(0, 80) }); return; }
    const fresh = !S || S.pack.id !== pl.pack.id;
    S = { ...pl }; if (pl.insets) insets = pl.insets; scaleKey = '';
    stage(0.45);
    if (fresh) {
      addLayers(); addFlags(); addWall(); addLine3d(); placeStatic(); discovered = -1; stage(0.5);
      const b = P.terrain.h.bounds; townKey = null; // the map stops well past the land so the whole trail fits when zoomed out; closer in, nearTrail keeps the screen on the land
      // (Ethan 12-22 6:38 AM: no dragging off into stretched edge colours; 8:17 AM: zoom out to the whole trail)
      const mx = 8, my = 10;   // wide enough to zoom out to the whole trail (Ethan 12-22 8:17 AM); nearTrail keeps you by the trail
      // 12-22 8:5x AM: a box the size of the land stops zooming out on a long, thin trail (PCT, CDT stopped at ~20 mi), so only the AT keeps one
      map.setMaxBounds(P.id === 'appalachian-trail' ? [[b[0] - mx, b[1] - my], [b[2] + mx, b[3] + my]] : null);   // strips: no box (it stopped zooming out on long, thin trails); nearTrail keeps you by the trail
      // 3D packs set their own camera (tilt, closest zoom); every other pack keeps zoom 13 and a flat, overhead view.
      const cam3d = P.dem ? (P.man.camera || {}) : null;
      map.setMaxPitch(cam3d ? Math.max(cam3d.pitch ?? 20, cam3d.maxPitch ?? 60) : 0);
      map.setMaxZoom(cam3d ? closestZoom() : 13);
      // 3D draws the whole scene through extra full-screen buffers; at 3x that is several hundred MB on a Pro Max and iOS shut
      // the map down (Ethan 12-14 10:05 PM). 3D packs draw at 2x; flat maps keep the phone's full sharpness.
      map.setPixelRatio(Math.min(devicePixelRatio || 1, 3)); // full phone sharpness on every map (Ethan 12-14 10:29 PM: never lower the resolution)
      if (cam3d) map.setPitch(pitchFor(cam3d.meZoom ?? 13));
      // 3D packs: pinch zoom plus two-finger rotate and tilt (Ethan 12-14 12:01 PM). Flat packs keep rotation and tilt off.
      // Pinch zooms around the point between the fingers.
      if (cam3d) { map.dragRotate.enable(); map.touchZoomRotate.enable(); map.touchZoomRotate.enableRotation(); map.touchPitch.enable(); map.scrollZoom.enable(); }
      else { map.dragRotate.disable(); map.touchZoomRotate.enable(); map.touchZoomRotate.disableRotation(); map.touchPitch.disable(); map.scrollZoom.enable(); }
      // 12-22: one mouse-wheel tick moved only ~0.085 of a zoom level, so zooming out to a whole long trail took 60 ticks; about 3x faster now
      map.scrollZoom.setWheelZoomRate(1 / 150); map.scrollZoom.setZoomRate(1 / 40);
    }
    update();
    if (fresh) {
      map.setMinZoom(0); whole(false); P.wholeZoom = map.getZoom(); map.setMinZoom(Math.max(3, map.getZoom() - 0.3));
      // 3D packs can zoom further out, to the whole terrain model with open space around it (camera.minZoom)
      if (P.dem && P.man.camera?.minZoom != null) map.setMinZoom(P.man.camera.minZoom);
      // after iOS ended the map's web process, the app reopens it where the person was (Ethan 12-14 10:05 PM)
      const cv = pl.camera;
      if (pl.view === 'camera' && cv && [cv.lng, cv.lat, cv.zoom].every(Number.isFinite)) {
        map.jumpTo({ center: [cv.lng, cv.lat], zoom: cv.zoom, pitch: Number.isFinite(cv.pitch) ? cv.pitch : map.getPitch(), bearing: Number.isFinite(cv.bearing) ? cv.bearing : map.getBearing() });
      } else if (pl.view === 'me' || pl.view === 'camera') { if (P.dem && P.man.camera?.open) openView(); else recenter(false); }
    }
    map.once('idle', () => { opening = false; send('shown', { ms: Math.round(performance.now() - t), sinceStart: Math.round(performance.now() - T0), totalNpsMiles: P.route.miles.at(-1),
      attribution: P.man.attribution, reached: discovered + 1 }); });
  } else if (type === 'recenter') { if (S) recenter(true); }
  else if (type === 'whole') { if (S) whole(true); }
  else if (type === 'goTo') {
    if (!S || !P) return; const nps = toNps(pl.miles), z = meZoomFor();
    map.easeTo({ center: pointAt(nps), zoom: z, ...(P.dem ? { pitch: pitchFor(z), bearing: bearingAt(nps) } : {}), padding: pl.bottom ? { ...pad(), bottom: Math.max(pad().bottom ?? 0, pl.bottom) } : pad(), duration: P.dem ? 1100 : 700, essential: true });
  }
  else if (type === 'hiresElevation') {
    if (!P?.dem || pl.pack.id !== P.id || !(P.man.hiresElevation || []).some((c) => c.path === pl.path)) return;
    const on = pl.on !== false, has = P.hires.some((f) => f.path === pl.path);
    if (on && !has) {
      const p = P; let f; try { f = Object.assign(await new PMTilesLite(await p.getBuf(pl.path)).init(), { path: pl.path }); }
      catch { send('error', { code: 'hires_unavailable', detail: String(pl.path).slice(0, 80) }); return; }
      if (P !== p || P.hires.some((x) => x.path === pl.path)) return;   // another map opened, or asked twice
      P.hires.push(f); swapHeights();
    } else if (!on && has) { P.hires = P.hires.filter((f) => f.path !== pl.path); swapHeights(); }
    map.once('idle', () => send('hiresShown', { path: pl.path, on, maxZoom: map.getMaxZoom() }));
  } else if (type === 'detailChunk') {
    // a regional detail file just finished downloading (path from manifest.detailChunks): show it without a reload
    if (!P || pl.pack.id !== P.id || !(P.man.detailChunks || []).some((c) => c.path === pl.path)) return;
    if (P.detailPaths?.has(pl.path)) return; (P.detailPaths ||= new Set()).add(pl.path);
    try { P.detail.push(await new PMTilesLite(await P.getBuf(pl.path)).init()); addDetailLayer(); send('detailShown', { path: pl.path }); }
    catch { send('error', { code: 'detail_unavailable', detail: String(pl.path).slice(0, 80) }); }
  }
}
map.on('load', () => { ready = true; send('ready', { ms: Math.round(performance.now() - T0) }); for (const [t, p] of inbox.splice(0)) handle(t, p); });
map.on('error', (e) => { if (e?.error?.status !== 404) console.warn('map', e?.error?.message); });
window.__trailmap = { map, state: () => S, pack: () => P, toNps, pointAt, pieces, doneLine, walkedOnScreen, people: () => [meMarker, ...markers.filter((m) => m._inneriseOther)].filter(Boolean) };   // test hook (headless checks only)
