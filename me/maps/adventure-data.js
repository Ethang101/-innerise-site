// What the website needs to open an adventure's map the way the app does (iPhone 70.0: AdventureMapStore.packs,
// AroundTheWorldRoutes.swift, AroundTheWorldView.updateShow, AroundTheWorldStart). Numbers only; no names or ids leave here.

// The website's own copy of the map packs on Cloudflare (Ethan 12-18 9:17 AM), byte for byte the files the apps download,
// under the same id and version, so the website and the apps always show the same map version.
export const PACK_ROOT = new URL('packs/', import.meta.url).href;

// Adventure → map pack (the app's AdventureMapStore.packs).
export const PACKS = {
  appalachian_trail: { id: 'appalachian-trail', version: 1 },
  climb_everest: { id: 'everest', version: 6 },
  west_highland_way: { id: 'west-highland-way', version: 2 },
  great_ocean_walk: { id: 'great-ocean-walk', version: 2 },
  inca_trail: { id: 'inca-trail', version: 2 },
  tour_du_mont_blanc: { id: 'tour-du-mont-blanc', version: 2 },
  john_muir_trail: { id: 'john-muir-trail', version: 2 },
};

const json = (f) => fetch(new URL(f, import.meta.url)).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
let routesFile = null, centresFile = null;
const routes = () => (routesFile ||= json('around_the_world_routes.json').then((d) => Object.fromEntries((d.routes || []).map((r) => [r.id, r]))));
const centres = () => (centresFile ||= json('region_centers.json').then((d) => d.centers || {}));

// The five routes, in the app's order (Classic always).
export const ATW_ROUTES = [
  { id: 'classic', name: 'Classic' },
  { id: 'around_the_equator', name: 'Equator' },
  { id: 'world_capitals', name: 'World Capitals' },
  { id: 'wonders_of_the_world', name: 'Wonders of the World' },
  { id: 'seven_continents', name: 'Seven Continents' },
];

const D = Math.PI / 180, R = 6371008.8;
// One leg, the file's way: great circle on a sphere of radius 6,371.0088 km ([lon, lat]).
const legMetres = (a, b) => {
  const la1 = a[1] * D, la2 = b[1] * D;
  const h = Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin((b[0] - a[0]) * D / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};
const length = (r) => r.reduce((s, p, i) => (i ? s + legMetres(r[i - 1], p) : 0), 0);

// Eastbound great circle from s, back to it, every degree (AroundTheWorldRoute.greatCircle).
function greatCircle(s) {
  const p1 = s[1] * D, out = [];
  for (let i = 0; i <= 360; i++) {
    const d = i * D, p2 = Math.asin(Math.sin(p1) * Math.cos(d));
    let lon = s[0] + Math.atan2(Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2)) / D;
    while (lon < -180) lon += 360;
    while (lon > 180) lon -= 360;
    out.push([lon, p2 / D]);
  }
  return out;
}

// The great circle from a to b, about one point per degree (AroundTheWorldRouteChoice.arc).
function arc(a, b) {
  const v = (p) => { const la = p[1] * D, lo = p[0] * D; return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]; };
  const p = v(a), q = v(b);
  const w = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
  if (w < 1e-9) return [a, b];
  const n = Math.max(1, Math.ceil(w / D)), out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s1 = Math.sin((1 - t) * w) / Math.sin(w), s2 = Math.sin(t * w) / Math.sin(w);
    const x = s1 * p[0] + s2 * q[0], y = s1 * p[1] + s2 * q[1], z = s1 * p[2] + s2 * q[2];
    out.push([Math.atan2(y, x) / D, Math.atan2(z, Math.sqrt(x * x + y * y)) / D]);
  }
  return out;
}

// The saved start ([lon, lat] + place), as AroundTheWorldStart.resolve: the server's answer; a failed call falls back to
// the home state's centre; "needs home" means no start at all.
export async function resolveStart(run, ctx) {
  let reply = null;
  try { reply = ctx.startPoint ? await ctx.startPoint(run.id) : null; } catch { reply = null; }
  if (reply && reply.ok === true && !reply.error) {
    const st = reply.start;
    if (st && Number.isFinite(+st.lat) && Number.isFinite(+st.lon) && Math.abs(st.lat) <= 90 && Math.abs(st.lon) <= 180)
      return { point: [+st.lon, +st.lat], place: typeof st.place === 'string' ? st.place : null };
    if (reply.needs === 'home' && reply.from_home !== false) return null;
  }
  const code = ctx.homeRegion?.code;
  const c = code ? (await centres())[String(code).toLowerCase()] : null;
  return c ? { point: [c.lon, c.lat], place: null } : null;
}

// The engine's `show` message for Around the World (AroundTheWorldView.updateShow). null = no start yet, nothing drawn.
export async function atwShow(run, ctx = {}, routeId = 'classic') {
  const file = await routes();
  const choice = routeId === 'classic' || file[routeId] ? routeId : 'classic';
  const def = file[choice];
  const usesHome = choice !== 'around_the_equator';
  const stops = (def?.stops || []).map((s) => ({ name: s.name, at: [s.lon, s.lat] }));
  let dest = stops;
  if (usesHome && dest.length > 1) {
    const f = dest[0].at, l = dest[dest.length - 1].at;
    if (f[0] === l[0] && f[1] === l[1]) dest = dest.slice(0, -1);   // the closing "Back at …" point; home replaces it
  }
  const start = usesHome ? await resolveStart(run, ctx) : null;
  if (usesHome && !start) return null;

  let route;
  if (choice === 'classic') route = greatCircle(start.point);
  else if (!usesHome) route = greatCircle([stops[0]?.at[0] ?? 0, 0]);
  else {
    const corners = [start.point, ...dest.map((d) => d.at), start.point];
    route = [start.point];
    for (let i = 1; i < corners.length; i++) route.push(...arc(corners[i - 1], corners[i]).slice(1));
  }

  const serverTarget = Number(run.target) || 40075017;
  let target;
  if (choice === 'classic') target = serverTarget;
  else if (!usesHome) target = def?.length_m || serverTarget;
  else { const c = [start.point, ...dest.map((d) => d.at), start.point]; target = length(c) || def?.length_m || serverTarget; }

  const k = length(route) / Math.max(target, 1);
  const total = Number(run.total) || 0;
  const p = {
    scene: 'globe',
    adventure: { id: 'around_the_world', title: String(run.title || 'Around the World').slice(0, 80) },
    route,
    stops: [],
    position: { along_m: Math.min(5e7, total * k) },
    pack: { id: 'world-globe', version: 2 },
    night_pack: { id: 'world-night', version: 1 },
    loop: true,
  };
  const saved = start?.place || ctx.homeRegion?.name || null;
  const name = usesHome ? saved : stops[0]?.name;
  if (name) p.start_name = String(name).slice(0, 60);
  const sp = run.by_activity?.spans;
  const to = Array.isArray(sp?.to_m) ? sp.to_m : null;
  if (sp && typeof sp.kinds === 'string' && to && sp.kinds.length && sp.kinds.length === to.length) {
    let last = 0;
    const scaled = to.map((m) => (last = Math.max(last, Math.min(50000000, Math.round(Number(m) * k)))));
    p.spans = { kinds: sp.kinds.slice(0, 6000), to_m: scaled.slice(0, 6000) };
    p.palette = { walk_run: '#8FEAE0', cycle: '#7FB2FF', paddle: '#F2B45A' };
  }
  return p;
}

// The person's latitude on a trail pack's route, from route.geojson's miles (AdventureMapPosition.latitude).
export function latitudeAt(route, miles) {
  const c = route?.geometry?.coordinates, m = route?.properties?.miles;
  if (!Array.isArray(c) || !Array.isArray(m) || !c.length || c.length !== m.length) return null;
  const i = m.findIndex((x) => x >= miles);
  return (i < 0 ? c[c.length - 1] : c[Math.max(0, i)])[1];
}

// The close-up parts in download order: around `lat` first, then the nearest (AdventureMapManifest.chunkOrder).
export function chunkOrder(chunks, lat) {
  const list = (chunks || []).filter((c) => c && typeof c.path === 'string').slice().sort((a, b) => a.south - b.south);
  if (!Number.isFinite(lat)) return list;
  const gap = (c) => (lat < c.south ? c.south - lat : lat > c.north ? lat - c.north : 0);
  return list.map((c, i) => [c, i]).sort((a, b) => gap(a[0]) - gap(b[0]) || a[1] - b[1]).map((x) => x[0]);
}

// The new 3D globe's race (website first, Ethan 12-18 2:29 PM): window.GLOBE_RACE's shape. Route ids are the app's
// (AroundTheWorldRoutes.swift); the globe works out stops and the traveler (w walk/run, c cycle, p paddle) itself.
// First names only, never ids. null = no start yet.
export async function globeRace(run, ctx = {}, routeId = 'classic') {
  const file = await routes();
  const route = routeId === 'classic' || file[routeId] ? routeId : 'classic';
  let start = null;
  if (route !== 'around_the_equator') {
    const st = await resolveStart(run, ctx);
    if (!st) return null;
    start = { lat: st.point[1], lon: st.point[0] };
  }
  const race = { route, start, metres: Math.max(0, Number(run.total) || 0), units: ctx.units === 'km' ? 'km' : 'mi', others: [] };
  const sp = run.by_activity?.spans;
  if (sp && typeof sp.kinds === 'string' && Array.isArray(sp.to_m) && sp.kinds.length && sp.kinds.length === sp.to_m.length)
    race.spans = { kinds: sp.kinds.slice(0, 6000), to_m: sp.to_m.slice(0, 6000).map((m) => Math.max(0, Number(m) || 0)) };
  if (run.mode === 'side_by_side' || run.mode === 'compete') {
    race.others = (run.members || []).filter((m) => m && !m.me && typeof m.name === 'string').slice(0, 50).map((m) => ({
      name: String(m.name).split(' ')[0].slice(0, 40), slot: Number.isFinite(Number(m.slot)) ? Number(m.slot) : 0,
      metres: Math.max(0, Number(m.total) || 0) }));
  }
  return race;
}
