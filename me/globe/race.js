// The signed-in person's real Around the World race for the globe page (never a made-up journey).
import { DEMO, connect, auth, rpc } from '../../dashboard/api.js?v=api1222a';

const tid = (r) => r.template_id || (r.template && r.template.id);

export async function loadRace() {
  await connect();
  const s = await auth.session();
  if (!s) { location.replace(DEMO ? '../?demo' : '../'); return null; }
  const home = await rpc.adventures();
  const runs = (home && home.mine) || [];
  const want = new URLSearchParams(location.search).get('run');
  const atw = runs.filter((r) => tid(r) === 'around_the_world');
  const run = atw.find((r) => String(r.id) === want)
    || atw.filter((r) => r.status !== 'completed' && r.my_state !== 'left').sort((a, b) => (Number(b.total) || 0) - (Number(a.total) || 0))[0];
  if (!run) return null;

  let start = null;
  try {
    const sp = await rpc.startPoint(run.id);
    const st = sp && sp.start;
    if (st && Number.isFinite(Number(st.lat)) && Number.isFinite(Number(st.lon))) {
      start = { lat: Number(st.lat), lon: Number(st.lon), name: st.place || 'Home' };
    }
  } catch { /* no saved start: the page says so below */ }
  if (!start) { window.GLOBE_NO_START = true; return null; } // in a race, but no start point saved yet

  let route = 'classic';
  try { route = localStorage.getItem(`innerise.atw.route.${run.id}`) || 'classic'; } catch { /* private window */ }

  const race = { route, start, metres: Math.max(0, Number(run.total) || 0), units: 'mi' };
  const spans = run.by_activity && run.by_activity.spans;
  if (spans && typeof spans.kinds === 'string' && Array.isArray(spans.to_m)) race.spans = spans;
  if ((run.mode === 'side_by_side' || run.mode === 'compete') && Array.isArray(run.members)) {
    race.others = run.members.filter((m) => m && !m.me && typeof m.name === 'string')
      .map((m) => ({ name: String(m.name).split(' ')[0].slice(0, 40), slot: Number(m.slot) || 0, metres: Math.max(0, Number(m.total) || 0) }));
  }
  return race;
}
