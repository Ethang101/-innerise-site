// What the website needs to open an adventure's map the way the app does (iPhone 70.0: AdventureMapStore.packs,
// AroundTheWorldRoutes.swift, AroundTheWorldView.updateShow, AroundTheWorldStart). Numbers only; no names or ids leave here.

// The website's own copy of the map packs on Cloudflare (Ethan 12-18 9:17 AM), byte for byte the files the apps download,
// under the same id and version, so the website and the apps always show the same map version.
export const PACK_ROOT = new URL('packs/', import.meta.url).href;
// Packs not copied to the website are read from InneRISE's public adventure-maps storage (same files, same versions).
const LOCAL_PACKS = new Set(['appalachian-trail', 'everest']);
export const packRoot = (id) => (LOCAL_PACKS.has(id) ? PACK_ROOT : 'https://kwutqztnpweecycahxon.supabase.co/storage/v1/object/public/adventure-maps/');

// Adventure → map pack (the app's AdventureMapStore.packs).
export const PACKS = {
  appalachian_trail: { id: 'appalachian-trail', version: 1 },
  climb_everest: { id: 'everest', version: 6 },
  west_highland_way: { id: 'west-highland-way', version: 3 },
  great_ocean_walk: { id: 'great-ocean-walk', version: 3 },
  inca_trail: { id: 'inca-trail', version: 3 },
  tour_du_mont_blanc: { id: 'tour-du-mont-blanc', version: 3 },
  john_muir_trail: { id: 'john-muir-trail', version: 3 },
  // Uploaded and checked 12-19 (Production template ids).
  camino_de_santiago: { id: 'camino-frances', version: 2 },
  pacific_crest_trail: { id: 'pacific-crest-trail', version: 3 },
  continental_divide_trail: { id: 'continental-divide-trail', version: 3 },
  climb_fuji: { id: 'mount-fuji', version: 6 },
  climb_mount_rainier: { id: 'mount-rainier', version: 12 },
  climb_mount_whitney: { id: 'mount-whitney', version: 12 },
  climb_pikes_peak: { id: 'pikes-peak', version: 9 },
  climb_mount_washington: { id: 'mount-washington', version: 9 },
  climb_mont_blanc: { id: 'mont-blanc', version: 9 },
  climb_matterhorn: { id: 'matterhorn', version: 12 },
  climb_k2: { id: 'k2', version: 3 },
  climb_kilimanjaro: { id: 'kilimanjaro', version: 5 },
  arizona_trail: { id: 'arizona-trail', version: 1 },
  te_araroa: { id: 'te-araroa', version: 1 },
  rock_half_dome: { id: 'half-dome', version: 13 },
  rock_el_capitan: { id: 'el-capitan', version: 7 },
  rock_devils_tower: { id: 'devils-tower', version: 2 },
  climb_denali: { id: 'denali', version: 10 },
  // Uploaded and checked 12-27 (same files as iPhone 78 / Android 420).
  route_66: { id: 'route-66', version: 11 },
  climb_table_mountain: { id: 'table-mountain', version: 10 },
  north_country_trail: { id: 'north-country-trail', version: 2 },
  // Dec 28 (Ethan 12:50 AM "yes to the mountains"): climbing routes on their mountain's map, dot from the climb's start height
  climb_mount_whitney_mount_whitney_trail: { id: 'mount-whitney', version: 12 },
  climb_denali_west_buttress: { id: 'denali', version: 10 },
  // Dec 29 (Ethan, 10:23 AM: "the rest are good"): two new climbing maps
  climb_stone_mountain_walk_up_trail: { id: 'stone-mountain', version: 2 },
  climb_camelback_mountain_echo_canyon_trail: { id: 'camelback-mountain', version: 4 },
  climb_mount_rainier_disappointment_cleaver_route: { id: 'mount-rainier', version: 12 },
  climb_fuji_yoshida_trail: { id: 'mount-fuji', version: 6 },
  climb_matterhorn_hornli_ridge: { id: 'matterhorn', version: 12 },
  climb_mont_blanc_gouter_route_from_nid_d_aigle: { id: 'mont-blanc', version: 9 },
  climb_kilimanjaro_marangu_route: { id: 'kilimanjaro', version: 5 },
  // Dec 28 (Ethan 6:25 AM "you can send them all.. they look good"): two new climbing maps
  climb_mount_elbert_north_mount_elbert_trail_1484: { id: 'mount-elbert', version: 2 },
  climb_katahdin_hunt_trail: { id: 'mount-katahdin', version: 5 },
  // Dec 29 (Ethan, 8:20 AM: "upload Katahdin, Mitchell, Monadnock and Kennesaw for the next update."): three new climbing maps
  climb_mount_mitchell_mount_mitchell_trail_190: { id: 'mount-mitchell', version: 4 },
  climb_mount_monadnock_white_dot_trail: { id: 'mount-monadnock', version: 2 },
  climb_kennesaw_mountain_trail_to_the_top_of_big_kennesaw_mou: { id: 'kennesaw-mountain', version: 4 },
  // Dec 30 (Ethan, 5:21 AM: "Guadalupe is good to upload"): Guadalupe Peak with the 3D cliff wall
  climb_guadalupe_peak_guadalupe_peak_trail: { id: 'guadalupe-peak', version: 8 },
  // Dec 30 (Ethan, 8:04 AM: "upload all 6"): second-trail climbs
  climb_katahdin_abol_trail_with_the_last_mile_on_hunt_trail: { id: 'mount-katahdin-abol', version: 1 },
  climb_camelback_mountain_cholla_trail: { id: 'camelback-mountain-cholla', version: 1 },
  climb_mount_monadnock_white_arrow_trail: { id: 'mount-monadnock-white-arrow', version: 1 },
  climb_fuji_fujinomiya_trail: { id: 'mount-fuji-fujinomiya', version: 2 },
  climb_fuji_gotemba_trail: { id: 'mount-fuji-gotemba', version: 3 },
  climb_fuji_subashiri_trail: { id: 'mount-fuji-subashiri', version: 2 },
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
async function resolveStart(run, ctx) {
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
