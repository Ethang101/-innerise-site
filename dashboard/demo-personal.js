// InneRISE Dashboard demo: the personal dashboard (/me/), in memory, with made-up sample people. Plugs into demo.js the way
// demo-founding.js does, on the same database. The same argument names, answers and error codes as the SQL:
//   my_family_role (016_family.sql): 'owner', 'parent' or 'child' ('child' only in ?demo=child).
//   connect_overview (008_groups_challenges.sql): me, connections, groups, challenges and inbox.
//   org_invite_preview and org_join (068_organizations.sql): join an organization with its 8-character invite code; under 13
//   can't join by themselves; a teen or a child account waits (pending) in a school or district.
// Nothing here is a real person: every name is made up.

const DAY = 864e5;
const err = (code) => ({ error: code });

export const PERSONAL_SIGNATURES = {
  my_family_role: { args: [], required: [] },
  connect_overview: { args: [], required: [] },
  find_people: { args: ['query'], required: ['query'] },
  find_by_code: { args: ['code'], required: ['code'] },
  find_by_username: { args: ['username'], required: ['username'] },
  connect_invite: { args: ['target', 'label'], required: ['target'] },
  connect_respond: { args: ['connection', 'accept', 'label'], required: ['connection', 'accept'] },
  connect_remove: { args: ['connection'], required: ['connection'] },
  connect_since: { args: [], required: [] },
  home_base: { args: [], required: [] },
  home_base_set: { args: ['country', 'postal_code'], required: ['country', 'postal_code'] },
  partner_age_confirm: { args: ['is_adult'], required: ['is_adult'] },
  org_invite_preview: { args: ['code_in'], required: ['code_in'] },
  org_join: { args: ['code_in', 'band', 'consents'], required: ['code_in', 'band'] },
  my_stats_overview: { args: [], required: [] },
  my_stats_track: { args: ['stat', 'track'], required: ['stat'] },
  adventure_home: { args: [], required: [] },
  adventure_start_point: { args: ['run'], required: ['run'] },
  adventure_leave: { args: ['run'], required: ['run'] },
  adventure_start: { args: ['template', 'who', 'people', 'local_day'], required: ['template'] },
  adventure_start_experience: { args: ['template', 'mode', 'who', 'people', 'from_run', 'label', 'entry_until', 'late_join', 'verification', 'local_day'], required: ['template', 'mode'] },
  adventure_start_mode: { args: ['template', 'mode', 'who', 'people', 'local_day'], required: ['template', 'mode'] },
  adventure_invite_more: { args: ['run', 'people', 'request_id'], required: ['run', 'people'] },
  adventure_pause: { args: ['run', 'request_id'], required: ['run'] },
  adventure_resume: { args: ['run', 'request_id'], required: ['run'] },
  adventure_switch: { args: ['pause_run', 'resume_run', 'template', 'who', 'people', 'local_day', 'request_id'], required: ['pause_run'] },
  challenge_health_standings: { args: ['ch'], required: ['ch'] },
  challenge_past: { args: ['grp'], required: [] },
  challenge_create: { args: ['template', 'title', 'scoring', 'measure', 'days', 'opponents', 'grp', 'prize', 'consequence'], required: ['template', 'title', 'scoring', 'measure', 'days'] },
  challenge_create_health: { args: ['title', 'metric', 'scoring', 'days', 'goal', 'opponents', 'grp', 'prize', 'consequence'], required: ['title', 'metric', 'scoring', 'days'] },
  challenge_create_reading: { args: ['title', 'days', 'opponents', 'grp', 'prize', 'consequence'], required: ['title', 'days'] },
  couples_status: { args: [], required: [] },
  couples_my_prefs: { args: [], required: [] },
  couples_send: { args: ['p_kind', 'p_title', 'p_details', 'p_pic'], required: ['p_kind', 'p_title'] },
  couples_invite_with: { args: ['p_to', 'p_kind', 'p_title', 'p_details', 'p_pic'], required: ['p_to', 'p_kind', 'p_title'] },
  couples_invite: { args: ['p_to'], required: ['p_to'] },
  couples_start: { args: ['p_slug'], required: ['p_slug'] },
  rivalry_list: { args: [], required: [] },
  challenge_won_owed: { args: [], required: [] },
  challenge_respond: { args: ['ch', 'accept', 'share_progress', 'local_day'], required: ['ch', 'accept'] },
  challenge_days_read: { args: ['ch'], required: ['ch'] },
  challenge_chat_summary: { args: ['ch'], required: ['ch'] },
  challenge_chat_page: { args: ['ch', 'before', 'page_size'], required: ['ch'] },
  challenge_chat_send_jab: { args: ['ch', 'jab'], required: ['ch', 'jab'] },
  challenge_chat_send_text: { args: ['ch', 'body'], required: ['ch', 'body'] },
  challenge_chat_react: { args: ['message', 'reaction'], required: ['message'] },
  challenge_chat_mark_read: { args: ['ch'], required: ['ch'] },
};
const MI = 1609.344;
const stamp = (d) => new Date(Date.now() + d * DAY).toISOString();
const entry = (key, value, unit, d) => ({ id: `${key}${d}`, stat_key: key, value, unit, measured_at: stamp(d), measured_on: day(d), source: 'manual', verified: false });

const day = (d) => new Date(Date.now() + d * DAY).toISOString().slice(0, 10);

// Some of the adventures the app offers (the demo's stand-in for adventure_home's templates).
const DEMO_TEMPLATES = [
  { id: 'around_the_world', title: 'Around the World', measure: 'distance', target: 40075017, who: ['solo'], status: 'on', kind: 'route' },
  { id: 'appalachian_trail', title: 'Appalachian Trail', measure: 'distance', target: 2197.4 * MI, who: ['solo', 'friends', 'family'], status: 'on', kind: 'trail',
    modes: ['shared_goal', 'side_by_side', 'compete'] },
  { id: 'west_highland_way', title: 'West Highland Way', measure: 'distance', target: 96 * MI, who: ['solo', 'friends'], status: 'on', kind: 'trail' },
  { id: 'colorado_trail', title: 'Colorado Trail', measure: 'distance', target: 486 * MI, who: ['solo', 'friends', 'family'], status: 'on', kind: 'trail' },
  { id: 'climb_everest', title: 'Mount Everest', measure: 'elevation', target: 8849, who: ['solo', 'friends'], status: 'on', kind: 'mountain',
    modes: ['shared_goal', 'side_by_side', 'compete'] },
  { id: 'climb_kilimanjaro', title: 'Kilimanjaro', measure: 'elevation', target: 5895, who: ['solo', 'friends'], status: 'on', kind: 'mountain' },
  { id: 'climb_half_dome', title: 'Half Dome Cables', measure: 'elevation', target: 1460, who: ['solo'], status: 'on', kind: 'climbing' },
  { id: 'across_america', title: 'Across America', measure: 'distance', target: 2800 * MI, who: ['solo'], status: 'on', kind: 'route', scope: 'country', place: 'us' },
  ...[['us-mi', 'Michigan', 250], ['us-oh', 'Ohio', 220], ['us-ca', 'California', 250], ['ca-on', 'Ontario', 1000], ['mx-jal', 'Jalisco', 300]].map(([place, n, mi]) => (
    { id: `${place}_east_west`, title: `${n} East to West`, measure: 'distance', target: mi * MI, who: ['solo'], status: 'on', kind: 'east_west', place, place_name: n })),
];
let demoRuns = 0;
function demoStart(list, template, mode, who, people) {
  const t = DEMO_TEMPLATES.find((x) => x.id === template); if (!t) return err('not_found');
  if (mode === 'solo' && list.some((r) => r.template_id === template && !r.completed_on && r.mode === 'solo')) return err('already_on');
  const names = ['Casey', 'Morgan', 'Taylor'];
  list.push({ id: `n${(demoRuns += 1)}`, template_id: t.id, title: t.title, measure: t.measure, target: t.target, stops: [], status: 'active', my_state: 'active',
    mode, who, started_on: day(0), total: 0, completed_on: null, reached: [],
    members: [{ name: 'You', total: 0, me: true, slot: 0 }, ...(people || []).map((u, i) => ({ name: names[Number(String(u).slice(1))] || 'Friend', user_id: u, total: 0, slot: i + 1 }))] });
  return { ok: true, run: `n${demoRuns}` };
}
export function seedPersonal(db, start) {
  const child = start === 'child';
  db.personal = {
    child,
    joins: 0,
    connections: [
      { first_name: 'Casey', my_label: 'Friend' },
      { first_name: 'Morgan', my_label: 'Sister' },
      { first_name: 'Taylor', my_label: 'Friend' },
    ],
    stats: child ? [
      { key: 'steps', category: 'fitness', adult_only: false, current: entry('steps', 11240, 'count', -1), first: entry('steps', 6400, 'count', -60), entries: 41, goal: { value: 10000, unit: 'count' } },
    ] : [
      { key: 'weight', category: 'weight', adult_only: true, start: { value: 198, unit: 'lb' }, goal: { value: 185, unit: 'lb', keep_within: 3 }, current: entry('weight', 191.4, 'lb', -2), first: entry('weight', 198, 'lb', -75), entries: 23 },
      { key: 'waist', category: 'body_measurements', adult_only: true, current: entry('waist', 35.5, 'in', -9), first: entry('waist', 37, 'in', -70), entries: 6 },
      { key: 'steps', category: 'fitness', adult_only: false, goal: { value: 10000, unit: 'count' }, current: entry('steps', 12873, 'count', -1), first: entry('steps', 7120, 'count', -80), entries: 64 },
      { key: 'resting_heart_rate', category: 'health', adult_only: false, current: entry('resting_heart_rate', 58, 'bpm', -1), first: entry('resting_heart_rate', 64, 'bpm', -80), entries: 52 },
      { key: 'sleep', category: 'health', adult_only: false, goal: { value: 8, unit: 'h' }, current: entry('sleep', 7.3, 'h', -1), first: entry('sleep', 6.5, 'h', -40), entries: 33 },
      { key: 'record_fastest_mile', category: 'performance', adult_only: false, current: entry('record_fastest_mile', 7.9, 'min', -12), first: entry('record_fastest_mile', 8.6, 'min', -50), entries: 3 },
    ],
    // Production's shape: each run carries its own rules and template_id; no nested template (the page builds it).
    adventures: child ? [] : [
      { id: 'a1', template_id: 'around_the_world', title: 'Around the World', measure: 'distance', target: 40075017, stops: [],
        status: 'active', my_state: 'active', mode: 'solo', started_on: day(-30), total: 1150 * MI, completed_on: null, reached: [],
        by_activity: { spans: { kinds: 'wcw', to_m: [900 * MI, 1050 * MI, 1150 * MI] } } },
      { id: 'a2', template_id: 'climb_everest', title: 'Mount Everest', measure: 'elevation', target: 8849,
        stops: [{ name: 'Base Camp', at: 0 }, { name: 'Camp 1', at: 1200 }, { name: 'Camp 2', at: 1600 }, { name: 'Camp 3', at: 2600 }, { name: 'Summit', at: 8849 }],
        status: 'active', my_state: 'active', mode: 'solo', started_on: day(-12), total: 3120, completed_on: null,
        reached: [{ name: 'Base Camp', on: day(-12) }, { name: 'Camp 1', on: day(-7) }, { name: 'Camp 2', on: day(-5) }, { name: 'Camp 3', on: day(-1) }] },
      { id: 'a4', template_id: 'appalachian_trail', title: 'Appalachian Trail', measure: 'distance', target: 2197.4 * MI, stops: [],
        status: 'active', my_state: 'active', mode: 'side_by_side', started_on: day(-20), total: 212 * MI, completed_on: null, reached: [],
        members: [{ name: 'You', total: 212 * MI, me: true, slot: 0 }, { name: 'Jordan Sample', total: 188 * MI, me: false, slot: 1 }] },
      { id: 'a3', template_id: 'west_highland_way', title: 'West Highland Way', measure: 'distance', target: 96 * MI, stops: [],
        status: 'completed', my_state: 'completed', mode: 'solo', started_on: day(-90), total: 96 * MI, completed_on: day(-40), reached: [] },
    ],
    challenges: child ? [
      { title: 'Most steps this week', status: 'active', measure: 'steps', scoring: 'most', days: 7, starts_on: day(-2), ends_on: day(4), prize: 'Pick Saturday breakfast', my_status: 'accepted',
        board: [['me', 21480], ['u1', 18950]] },
    ] : [
      { title: 'Walk to Win', status: 'active', measure: 'steps', scoring: 'most', days: 14, starts_on: day(-5), ends_on: day(8), prize: 'Loser buys coffee', my_status: 'accepted',
        board: [['u0', 61204], ['me', 58877], ['u1', 52310], ['u2', 40118]] },
      { title: 'Phone-Free Evenings', status: 'active', measure: 'phone_free', scoring: 'goal', days: 7, starts_on: day(-1), ends_on: day(5), prize: null, my_status: 'accepted' },
      { title: 'Weekend Hike Hours', status: 'invited', measure: 'active_minutes', scoring: 'most', days: 2, starts_on: day(2), ends_on: day(3), prize: 'Winner picks the trail', my_status: 'invited' },
    ],
  };
  return db;
}

// Sample people the demo's Find people can find (first name, @username or InneRISE code).
const CN_PEOPLE = [
  { user_id: 'p1', first_name: 'Chris', last_initial: 'P', username: 'chrisp', code: 'CHRIS234' },
  { user_id: 'p2', first_name: 'Christina', last_initial: 'M', username: 'christina.m', code: 'TINA2345' },
  { user_id: 'p3', first_name: 'Dana', last_initial: 'W', username: 'danaw', code: 'DANA2345' },
  { user_id: 'p4', first_name: 'Eli', last_initial: 'M', username: 'eli_m', code: 'ELIM2345' },
  { user_id: 'p5', first_name: 'Gina', last_initial: 'T', username: 'ginat', code: 'GINA2345' },
];

function demoChallenge(list, b, scoring, measure = 'checkins') {
  const days = Number(b.days) || 7, t = new Date(), iso = (d) => new Date(t.getTime() + d * 864e5).toLocaleDateString('en-CA');
  if (!String(b.title || '').trim()) return { error: 'title_required' };
  list.unshift({ title: String(b.title).slice(0, 60), status: 'active', measure, scoring, days, starts_on: iso(0), ends_on: iso(days - 1),
    prize: b.prize || null, consequence: b.consequence || null, my_status: 'accepted', board: [['me', 0], ...(b.opponents || []).map((u) => [u, 0])] });
  return { id: `new-${Date.now()}` };
}

// h: { db(), me(), org(id), newId() }
export function personalFunctions(h) {
  const P = () => h.db().personal;
  const codeOf = (c) => String(c || '').trim().toUpperCase();
  const openInvite = (c) => {
    const inv = h.db().invitations.find((x) => x.code === codeOf(c));
    if (!inv || inv.status !== 'open' || Date.parse(inv.expires_at) < Date.now() || inv.uses >= inv.max_uses) return null;
    const g = h.org(inv.org_id);
    return g && g.status === 'active' ? { inv, g } : null;
  };
  const cnMore = [{ id: 'cin0', status: 'pending', incoming: true, user_id: 'p9', first_name: 'Riley', avatar_path: null, my_label: null, their_label: null }];
  const cnGone = new Set();
  const cnRow = (p) => {
    const c = h.db().personal && cnMore.find((x) => x.user_id === p.user_id);
    return { user_id: p.user_id, first_name: p.first_name, last_initial: p.last_initial, username: p.username,
      state: c ? (c.status === 'accepted' ? 'connected' : c.incoming ? 'pending_in' : 'pending_out') : 'not_connected' };
  };
  const fns = {
    my_family_role() { return P().child ? 'child' : 'owner'; },

    home_base() { return { home: P().demoHome || null }; },
    home_base_set(a) { if (!/^\d{5}(-\d{4})?$/.test(String(a.postal_code || '').trim())) return { ok: false, error: 'postal_code' }; P().demoHome = { placed: true }; return { ok: true, home: { placed: true } }; },
    partner_age_confirm() { return { ok: true }; },

    connect_since() {
      return P().connections.map((c, i) => ({ user_id: `u${i}`, since: new Date(Date.UTC(2026, (i * 3) % 12, 5)).toISOString(), challenges_together: i % 4 }));
    },

    connect_overview() {
      const u = h.db().users[h.me()];
      return {
        me: { user_id: h.me(), first_name: u.first_name, avatar_path: null, invite_code: 'K7M2QX', discoverable: true },
        connections: [...P().connections.map((c, i) => ({ id: `c${i}`, status: 'accepted', incoming: false, user_id: `u${i}`, first_name: c.first_name,
          avatar_path: null, my_label: c.my_label, their_label: null })).filter((c) => !cnGone.has(c.id)), ...cnMore],
        groups: [],
        challenges: P().challenges.map(({ board, ...c }, i) => ({ id: `ch${i}`, group_id: null, ...c })),
        inbox: [],
      };
    },

    // Connections (the app's find + connect calls): sample people to find, one person asking to connect.
    find_people({ query }) {
      const q = String(query || '').trim().toLowerCase();
      if (q.length < 3) return { error: 'too_short' };
      return { people: CN_PEOPLE.filter((p) => p.first_name.toLowerCase().startsWith(q)).map(cnRow) };
    },
    find_by_code({ code }) { const p = CN_PEOPLE.find((x) => x.code === String(code || '').toUpperCase()); return p ? cnRow(p) : { error: 'not_found' }; },
    find_by_username({ username }) { const p = CN_PEOPLE.find((x) => x.username === String(username || '').toLowerCase()); return p ? cnRow(p) : { error: 'not_found' }; },
    connect_invite({ target }) {
      const p = CN_PEOPLE.find((x) => x.user_id === target); if (!p) return { error: 'not_found' };
      if (cnMore.some((c) => c.user_id === target)) return { error: 'already_invited' };
      cnMore.push({ id: `cm${cnMore.length}${Date.now() % 1000}`, status: 'pending', incoming: false, user_id: target, first_name: p.first_name, avatar_path: null, my_label: null, their_label: null });
      return { ok: true };
    },
    connect_respond({ connection, accept }) {
      const c = cnMore.find((x) => x.id === connection); if (!c) return { error: 'not_found' };
      if (accept) c.status = 'accepted'; else cnMore.splice(cnMore.indexOf(c), 1);
      return { ok: true };
    },
    connect_remove({ connection }) {
      const i = cnMore.findIndex((x) => x.id === connection);
      if (i >= 0) cnMore.splice(i, 1); else cnGone.add(connection);
      return { ok: true };
    },

    // my_stats_track: the app's follow / unfollow of one stat (MyStatsSync.swift step 2).
    my_stats_track({ stat, track }) {
      const CAT = { weight: 'weight', waist: 'body_measurements', chest: 'body_measurements', hips: 'body_measurements', arms: 'body_measurements',
        thighs: 'body_measurements', body_fat: 'body_composition', muscle_mass: 'body_composition', steps: 'fitness', distance: 'fitness',
        workouts: 'fitness', active_minutes: 'fitness', run_distance: 'performance', ride_distance: 'performance', resting_heart_rate: 'health',
        blood_pressure_systolic: 'health', blood_pressure_diastolic: 'health', sleep: 'health', screen_time: 'lifestyle', phone_free: 'lifestyle',
        reading_books: 'lifestyle' };
      if (!CAT[stat]) return { error: 'unknown_stat' };
      const list = P().stats, i = list.findIndex((x) => x.key === stat);
      if (track === false) { if (i >= 0) list.splice(i, 1); }
      else if (i < 0) list.push({ key: stat, category: CAT[stat], adult_only: false, current: null, first: null, entries: 0 });
      return { ok: true };
    },
    my_stats_overview() {
      return { honor_system: true, adult_stats_allowed: !P().child, minor: P().child, weight_by_parent: false, stats: P().stats };
    },

    // challenge_days_read: the demo's stand-in for the app's challenge_days table read (user_id, day, kept, value, measure),
    // each person's total spread over the days so far.
    challenge_days_read({ ch }) {
      const c = P().challenges[Number(String(ch).slice(2))];
      if (!c || !c.starts_on) return [];
      const start = Date.parse(c.starts_on + 'T12:00:00Z');
      const sofar = Math.max(0, Math.min(c.days || 7, Math.floor((Date.now() - start) / DAY) + 1));
      const out = [];
      (c.board || [['me', 0]]).forEach(([u, total], k) => {
        const w = Array.from({ length: sofar }, (_, i) => 0.7 + ((i * 7 + k * 3) % 5) / 6);
        const sum = w.reduce((a, b) => a + b, 0) || 1;
        w.forEach((x, i) => {
          const d = new Date(start + i * DAY).toISOString().slice(0, 10);
          out.push({ user_id: u === 'me' ? h.me() : u, day: d, measure: c.board ? 'health' : 'manual',
            value: c.board ? Math.round(total * x / sum) : null, kept: c.board ? null : (i + k) % 3 !== 2 });
        });
      });
      return out;
    },

    // challenge_health_standings: place (ties share it) and total per person; an error for a Challenge that isn't a Health one.
    challenge_health_standings({ ch }) {
      const c = P().challenges[Number(String(ch).slice(2))];
      if (!c || !c.board) return err('not_health');
      const rows = c.board.map(([u, total]) => ({ user_id: u === 'me' ? h.me() : u, total })).sort((a, b) => b.total - a.total);
      let place = 0;
      return { standings: rows.map((r, i) => {
        if (!i || rows[i - 1].total !== r.total) place = i + 1;
        return { ...r, place, synced_at: new Date().toISOString() };
      }) };
    },

    // The personal Challenges page (made-up history).
    challenge_past() {
      return P().child ? [] : [
        { id: 'p1', title: 'Step Up Saturday', winners: 'You', my_place: 1, people: 3, prize: 'Loser buys coffee', outcome: 'finished', ends_on: day(-9) },
        { id: 'p2', title: 'Screens Off by 10', winners: 'Casey', my_place: 2, people: 2, prize: null, outcome: 'finished', ends_on: day(-20) },
        { id: 'p3', title: 'Morning Miles', winners: '', my_place: null, people: 4, prize: null, outcome: 'ended_early', ends_on: day(-34) },
      ];
    },
    rivalry_list() {
      return P().child ? [] : [
        { user_id: 'u0', name: 'Casey', together: 7, my_wins: 3, their_wins: 3, ties: 1, since: day(-120), last_on: day(-9), streak: { who: 'me', count: 1 }, rematches: 2 },
        { user_id: 'u1', name: 'Morgan', together: 4, my_wins: 3, their_wins: 1, ties: 0, since: day(-80), last_on: day(-20), streak: { who: 'me', count: 2 }, rematches: 1 },
        { user_id: 'u2', name: 'Taylor', together: 2, my_wins: 0, their_wins: 2, ties: 0, since: day(-40), last_on: day(-34), streak: { who: 'them', count: 2 }, rematches: 0 },
      ];
    },
    challenge_won_owed() {
      return P().child ? [] : [
        { challenge_id: 'p1', title: 'Step Up Saturday', what: 'won', name: 'Casey', stake: 'Loser buys coffee', label: 'You won', done_at: null },
        { challenge_id: 'p2', title: 'Screens Off by 10', what: 'owed', name: 'Casey', stake: 'Pick the movie', label: 'You owe', done_at: day(-15) },
      ];
    },
    // Smack Talk (made-up lines; the same answers as 083).
    challenge_chat_summary({ ch }) {
      const c = P().challenges[Number(String(ch).slice(2))];
      if (!c) return err('not_found');
      return { open: true, can_type: !P().child, muted: false, unread: 0, last: [], audience: 'everyone', conversation: true,
        jab_keys: ['bring_it', 'catch_me', 'coming_for_you', 'too_easy', 'watch_out', 'on_fire', 'not_over', 'respect'],
        reaction_keys: ['heart', 'thumb', 'fire', 'laugh', 'strong', 'popcorn', 'eyes', 'goat', 'skull', 'clown', 'nap'] };
    },
    challenge_chat_page({ ch }) {
      const chats = (P().chats ||= {});
      chats[ch] ||= [
        { id: `${ch}m1`, kind: 'event', event: 'stakes_on', created_at: stamp(-3), people: [], reactions: {} },
        { id: `${ch}m2`, kind: 'jab', jab: 'bring_it', user_id: 'u0', name: 'Casey', created_at: stamp(-2.1), reactions: { fire: 1 }, my_reaction: 'fire' },
        { id: `${ch}m3`, kind: 'text', text: 'Big walk planned tomorrow. Enjoy 2nd place while it lasts 😏', user_id: 'u1', name: 'Morgan', created_at: stamp(-1.2), reactions: { laugh: 2 } },
        { id: `${ch}m4`, kind: 'event', event: 'lead', people: [{ user_id: h.me(), name: 'You' }], created_at: stamp(-0.4), reactions: {} },
      ];
      return { messages: chats[ch].slice().reverse(), next: null };
    },
    challenge_chat_send_jab({ ch, jab }) {
      const line = { id: `${ch}m${Date.now()}`, kind: 'jab', jab, user_id: h.me(), name: 'You', mine: true, created_at: new Date().toISOString(), reactions: {} };
      ((P().chats ||= {})[ch] ||= []).push(line);
      return { message: line };
    },
    challenge_chat_send_text({ ch, body }) {
      const t = String(body || '').trim();
      if (!t) return err('empty');
      if (t.length > 300) return err('too_long');
      if (/https?:|www\./i.test(t)) return err('link_not_allowed');
      const line = { id: `${ch}m${Date.now()}`, kind: 'text', text: t, user_id: h.me(), name: 'You', mine: true, created_at: new Date().toISOString(), reactions: {} };
      ((P().chats ||= {})[ch] ||= []).push(line);
      return { message: line };
    },
    challenge_chat_react({ message, reaction }) {
      for (const lines of Object.values(P().chats || {})) {
        const m = lines.find((x) => x.id === message);
        if (!m) continue;
        if (m.my_reaction) m.reactions[m.my_reaction] = Math.max(0, (m.reactions[m.my_reaction] || 1) - 1);
        m.my_reaction = reaction || null;
        if (reaction) m.reactions[reaction] = (m.reactions[reaction] || 0) + 1;
        return { message: m };
      }
      return err('not_found');
    },
    challenge_chat_mark_read() { return { ok: true }; },
    challenge_respond({ ch, accept }) {
      const c = P().challenges[Number(String(ch).slice(2))];
      if (!c) return err('not_found');
      c.my_status = accept ? 'accepted' : 'declined';
      c.status = accept ? (c.starts_on > day(0) ? 'pending' : 'active') : 'declined';
      return { ok: true };
    },

    adventure_home() {
      return { enabled: true, templates: DEMO_TEMPLATES, mine: P().adventures, invitations: [], regions: [{ code: 'us-mi', name: 'Michigan' }], home_region: 'us-mi',
        compete: true, side_by_side: true };
    },

    // Starting a Challenge (the app's three create functions): it starts today, with me in it.
    challenge_create(b) { return demoChallenge(P().challenges, b, b.measure === 'self' ? 'checkins' : 'goal'); },
    challenge_create_health(b) { return demoChallenge(P().challenges, b, b.scoring === 'health_total' ? 'most' : 'goal', b.metric === 'steps' ? 'steps' : b.metric); },
    challenge_create_reading(b) { return demoChallenge(P().challenges, b, 'most', 'reading'); },
    // Couples: the demo account is paired with Morgan's stand-in, so Send goes to a partner.
    couples_status() { return { allowed: true, pair: { id: 'demo-pair', status: 'active', partner: 'u1', partner_name: 'Jamie' }, invites: [] }; },
    couples_my_prefs() { return { choices: {}, notify_level: 'name' }; },
    couples_send() { return { ok: true }; },
    couples_invite_with() { return { ok: true }; },
    couples_invite() { return { ok: true }; },
    couples_start() { return { ok: true }; },
    adventure_start({ template, who, people }) { return demoStart(P().adventures, template, who === 'solo' ? 'solo' : 'shared_goal', who, people); },
    adventure_start_experience({ template, mode, who, people }) { return demoStart(P().adventures, template, mode, who, people); },
    adventure_start_mode({ template, mode, who, people }) { return demoStart(P().adventures, template, mode, who, people); },
    adventure_invite_more({ run, people }) {
      const r = P().adventures.find((a) => a.id === run); if (!r) return err('not_found');
      return { ok: true, invited: (people || []).length };
    },
    adventure_pause({ run }) {
      const r = P().adventures.find((a) => a.id === run); if (!r) return err('not_found');
      if (r.template_id === 'around_the_world') return err('always_on');
      r.status = 'paused'; r.my_state = 'paused'; return { ok: true };
    },
    adventure_leave({ run }) {
      const i = P().adventures.findIndex((a) => a.id === run); if (i < 0) return err('not_found');
      P().adventures.splice(i, 1); return { ok: true };
    },
    adventure_resume({ run }) {
      const r = P().adventures.find((a) => a.id === run); if (!r) return err('not_found');
      r.status = 'active'; r.my_state = 'active'; return { ok: true };
    },
    adventure_switch({ pause_run, resume_run }) {
      const a = P().adventures.find((x) => x.id === pause_run), b = P().adventures.find((x) => x.id === resume_run);
      if (!a || !b) return err('not_found');
      a.status = 'paused'; a.my_state = 'paused'; b.status = 'active'; b.my_state = 'active'; return { ok: true };
    },

    // A made-up sample start (not a real person's): the middle of Michigan's sample town.
    adventure_start_point({ run }) {
      if (!P().adventures.some((a) => a.id === run)) return { error: 'not_found' };
      return { ok: true, from_home: true, start: { lat: 42.2808, lon: -83.743, from: 'home_base', place: 'Ann Arbor, Michigan' } };
    },

    org_invite_preview({ code_in }) {
      const f = openInvite(code_in);
      if (!f) return err('invalid_code');
      const unit = f.inv.unit_id ? h.db().units.find((u) => u.id === f.inv.unit_id) : null;
      return { ok: true, org_name: f.g.name, org_kind: f.g.kind, unit_name: unit ? unit.name : null, member_type: f.inv.member_type,
        offers_workplace: !!f.g.offers_workplace, offers_challenges: !!f.g.offers_challenges };
    },

    org_join({ code_in, band, consents = {} }) {
      if (!['adult', 'teen', 'under13'].includes(band)) return err('age_band');
      const f = openInvite(code_in);
      if (!f) return err('invalid_code');
      if (band === 'under13') return err('needs_guardian');
      const school = ['school', 'district'].includes(f.g.kind);
      let status = 'active';
      if (school && (band === 'teen' || P().child)) status = 'pending';
      else if (P().child) return err('needs_guardian');
      const db = h.db();
      const prev = db.members.find((m) => m.org_id === f.g.id && m.user_id === h.me());
      if (prev && ['active', 'pending'].includes(prev.status)) return err('already_member');
      if (prev && prev.status === 'removed') return err('not_allowed');
      if (prev) Object.assign(prev, { member_type: f.inv.member_type, age_band: band, status, joined_at: new Date().toISOString(), ended_at: null });
      else db.members.push({ org_id: f.g.id, user_id: h.me(), member_type: f.inv.member_type, age_band: band, status, joined_at: new Date().toISOString(), ended_at: null });
      if (f.inv.unit_id && !db.unitMembers.some((x) => x.unit_id === f.inv.unit_id && x.user_id === h.me())) {
        db.unitMembers.push({ unit_id: f.inv.unit_id, user_id: h.me(), org_id: f.g.id });
      }
      f.inv.uses += 1;
      P().lastConsents = consents; // what the flow test checks: only the answers given
      return { ok: true, org_id: f.g.id, status };
    },
  };
  return { fns };
}
