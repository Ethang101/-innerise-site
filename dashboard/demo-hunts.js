// Demo only: a Partner's scavenger hunts (PARTNER_HUNT.sql + PARTNER_HUNTS.sql, commercial launch 2027-01-01), made up,
// in the browser. The same answers and refusals the server gives for what the dashboard uses: create, which challenges are
// hunts, review state, send for review, printed stop codes, the report. A hunt is a 072 challenge (so the 072 list, cancel
// and rewards work on it) marked hunt: true, as the server's org_challenge_manager patch lets a Partner manage it.

export const HUNT_SIGNATURES = {
  org_hunt_create: { args: ['o', 'd'], required: ['o', 'd'], uuids: ['o'] },
  org_hunt_about: { args: ['ids'], required: ['ids'], uuids: [] },
  org_hunt_stop_codes: { args: ['ch'], required: ['ch'], uuids: ['ch'] },
  org_hunt_report: { args: ['ch'], required: ['ch'], uuids: ['ch'] },
  partner_hunt_state: { args: ['ch'], required: ['ch'], uuids: ['ch'] },
  partner_hunt_submit: { args: ['ch'], required: ['ch'], uuids: ['ch'] },
};

const HEX = '0123456789ABCDEF';
const typed = () => Array.from({ length: 12 }, () => HEX[Math.floor(Math.random() * 16)]).join('');
const err = (e, extra = {}) => ({ error: e, ...extra });
const addDays = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const today = (tz) => new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'America/Detroit' }).format(new Date());

export function huntFunctions(h) {
  const D = h.db;
  const hunts = () => (D().hunts = D().hunts || {});
  const ch = (id) => (D().challenges || []).find((c) => c.id === id);
  const manager = (c, uid) => !!c && !!uid && h.hasRole(c.org_id, uid, ['challenge_coordinator', 'unit_manager', 'teacher'], c.unit_id);

  function rules(o, d) {
    const g = h.org(o);
    const title = String(d.title || '').trim();
    if (title.length < 1 || title.length > 60) return err('title');
    const description = String(d.description || '').trim() || null;
    if (description && description.length > 500) return err('description');
    const days = Number(d.days);
    if (!Number.isInteger(days) || days < 1 || days > 90) return err('days');
    const start = d.starts_on || today(g.time_zone);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || start < today(g.time_zone) || start > addDays(today(g.time_zone), 365)) return err('starts_on');
    const win = d.win_rule || 'most_stops';
    if (!['most_stops', 'first_to_finish'].includes(win)) return err('win_rule');
    if (!Array.isArray(d.stops) || d.stops.length < 1 || d.stops.length > 100) return err('stops');
    const stops = [];
    for (const [i, s] of d.stops.entries()) {
      const k = i + 1;
      const name = String(s.name || '').trim();
      if (name.length < 1 || name.length > 60) return err('stop_name', { stop: k });
      if (String(s.clue || '').length > 300) return err('stop_clue', { stop: k });
      const proof = s.proof || 'qr';
      if (!['qr', 'location'].includes(proof)) return err('stop_proof', { stop: k });
      const qrMode = proof === 'qr' ? s.qr_mode || 'static' : null;
      const has = s.lat != null && s.lng != null;
      if ((s.lat == null) !== (s.lng == null) || (has && (Math.abs(s.lat) > 90 || Math.abs(s.lng) > 180))) return err('stop_location', { stop: k });
      if (!has && (proof === 'location' || qrMode === 'static')) return err('stop_location_needed', { stop: k });
      const radius = s.radius_m == null ? 100 : Number(s.radius_m);
      if (!(radius >= 20 && radius <= 2000)) return err('stop_radius', { stop: k });
      stops.push({ id: h.newId(), position: k, name, clue: String(s.clue || '').trim() || null, place: String(s.place || '').trim() || null,
        required: s.required !== false, proof, qr_mode: qrMode, lat: has ? s.lat : null, lng: has ? s.lng : null, radius_m: radius, code: typed() });
    }
    if (!stops.some((s) => s.required)) return err('no_required_stop');
    const target = d.target == null || d.target === '' ? null : Number(d.target);
    if (target != null && (!Number.isInteger(target) || target < 1 || target > stops.length)) return err('target');
    return { title, description, days, start, win, stops, target, max_people: d.max_people == null ? null : Number(d.max_people) };
  }

  const fns = {
    org_hunt_create({ o, d }) {
      const uid = h.me();
      const g = h.org(o);
      if (!d || typeof d !== 'object') return err('details');
      if (!g || !h.hasRole(o, uid, ['challenge_coordinator', 'unit_manager', 'teacher'], null)) return err('not_allowed');
      if (g.status !== 'active') return err('not_verified');
      const r = rules(o, d);
      if (r.error) return r;
      const id = h.newId();
      D().challenges.push({ id, org_id: o, unit_id: null, title: r.title, description: r.description, metric: null,
        mode: r.target == null ? 'participation' : 'goal', goal: null, target: r.target, days: r.days, starts_on: r.start,
        ends_on: addDays(r.start, r.days - 1), status: 'active', cancelled_running: false, side_kind: null, max_people: r.max_people,
        group_kind: null, final_of: null, advance: null, advance_n: null, finalists: [], created_by: uid, created_at: new Date().toISOString(), hunt: true });
      hunts()[id] = { win_rule: r.win, stops: r.stops, review: { status: g.kind === 'partner' ? 'draft' : null, note: null, submitted_at: null } };
      return { ok: true, challenge_id: id, open: true };
    },
    org_hunt_about({ ids }) {
      const out = {};
      for (const id of ids || []) {
        const x = hunts()[id];
        if (!x || !manager(ch(id), h.me())) continue;
        out[id] = { open: true, win_rule: x.win_rule, steps_goal: null, stops_total: x.stops.length, required_total: x.stops.filter((s) => s.required).length };
      }
      return out;
    },
    org_hunt_stop_codes({ ch: id }) {
      const c = ch(id); const x = hunts()[id];
      if (!x || !manager(c, h.me())) return err('not_allowed');
      return { ok: true, title: c.title, stops: x.stops.map((s) => ({ id: s.id, position: s.position, name: s.name, place: s.place, required: s.required,
        proof: s.proof, qr_mode: s.qr_mode, version: 1, revoked: false, venue: null, venue_approved: true, radius_m: s.radius_m,
        ...(s.qr_mode === 'static' ? { qr: `innerise-hunt:1:${s.id}:s:1:${s.code.toLowerCase()}00000000`, code: s.code } : {}) })) };
    },
    org_hunt_report({ ch: id }) {
      const c = ch(id); const x = hunts()[id];
      if (!x || !manager(c, h.me())) return err('not_allowed');
      return { ok: true, joined: 'fewer than 5', completed: 'fewer than 5', qualified: 'fewer than 5', goal_met: 'fewer than 5',
        card: { id, title: c.title, starts_on: c.starts_on, ends_on: c.ends_on, hunt: { win_rule: x.win_rule, stops: x.stops.map((s) => ({ ...s, code: undefined })) } },
        stops: x.stops.map((s) => ({ id: s.id, name: s.name, venue: null, found: 'fewer than 5' })) };
    },
    partner_hunt_state({ ch: id }) {
      const c = ch(id); const x = hunts()[id];
      if (!x || !x.review.status || !manager(c, h.me())) return err('not_allowed');
      return { ok: true, ...x.review, reviewed_at: null };
    },
    partner_hunt_submit({ ch: id }) {
      const c = ch(id); const x = hunts()[id];
      if (!x || !x.review.status || !c || !h.hasRole(c.org_id, h.me(), [])) return err('not_allowed');
      if (!['draft', 'rejected'].includes(x.review.status)) return err('already_sent', { status: x.review.status });
      x.review = { status: 'submitted', note: null, submitted_at: new Date().toISOString() };
      return { ok: true, status: 'submitted' };
    },
  };
  return { fns };
}
