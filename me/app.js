// My InneRISE: the personal dashboard (Ethan, 12-17). The same account as the InneRISE app and the business dashboard, on
// the same website: one sign-in, one account menu (../dashboard/account-menu.js) to switch to any business or organization
// this account helps run. Signing in happens on the dashboard's page (Apple, Google, email or phone), which sends the person
// back here (?to=me). Everything goes through ../dashboard/api.js, so the server checks every call.
// The address says where you are: ./ (Home: Challenges and connections), ?section=join (join an organization with its
// invitation code, org_invite_preview and org_join, as in the app), ?section=account (the account and its organizations).
// A child account (my_family_role() = 'child') sees only that a parent manages the account for now (roadmap 12-02, decision 4).
// Nothing here shows an organization anyone's personal activity or health information: this page is the person's own.
import { DEMO, connect, auth, rpc } from '../dashboard/api.js';
import { accountMenu, wireAccountMenu, rememberDashboard, links } from '../dashboard/account-menu.js';
import { icon } from '../dashboard/icons.js';

const app = document.getElementById('app');
const toasts = document.getElementById('toasts');

// Small helpers ------------------------------------------------------------------------------------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ring = (name, size = '') => `<span class="ring ${size}">${icon(name)}</span>`;
const wordmark = (cls = '') => `<span class="wordmark ${cls}" aria-label="InneRISE"><span class="w-inne">Inne</span><span class="w-rise">RISE</span></span>`;
const demoTag = () => (DEMO ? '<span class="demo-tag" title="Made-up sample data. Nothing is saved.">Demo data</span>' : '');
const splash = (text) => `<div class="splash">${wordmark('wordmark-lg')}<p class="muted">${esc(text)}</p></div>`;
const param = (k) => new URLSearchParams(location.search).get(k);
const SECTIONS = ['home', 'stats', 'adventures', 'join', 'account'];
const AFTER_KEY = 'innerise.me.after'; // the section asked for before signing in (this tab only)
const section = () => (SECTIONS.includes(param('section')) ? param('section') : 'home');
const withDemo = (href) => {
  if (!DEMO) return href;
  const d = param('demo');
  return href + (href.includes('?') ? '&' : '?') + (d ? `demo=${encodeURIComponent(d)}` : 'demo');
};
const sectionUrl = (s) => withDemo(s === 'home' ? './' : `./?section=${s}`);
const KIND = { business: 'Workplace', school: 'School', district: 'School district', college: 'College or university', partner: 'Business partner' };
const memberType = (t) => String(t || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const ROLE = { admin: 'Administrator', unit_manager: 'Manager', teacher: 'Teacher', challenge_coordinator: 'Challenge coordinator',
  rewards_manager: 'Rewards manager', billing_contact: 'Billing contact', prize_redeemer: 'Can redeem prizes' };
const dateWord = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '');
const daysFrom = (d) => Math.round((Date.parse(`${d}T12:00:00`) - Date.now()) / 864e5);

function busy(btn, on) {
  if (!btn) return;
  btn.disabled = on;
  btn.classList.toggle('is-busy', on);
}
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast glass';
  t.textContent = msg;
  toasts.appendChild(t);
  setTimeout(() => t.classList.add('out'), 3400);
  setTimeout(() => t.remove(), 3800);
}

// State ----------------------------------------------------------------------------------------------
const S = {
  ready: false,
  error: null,
  user: null, // { id, email, providers }
  role: null, // my_family_role(): 'owner', 'parent', 'child' or null
  orgs: [], // org_mine()
  staff: false,
  overview: null, // connect_overview()
  stats: null, // my_stats_overview(), once My Stats is opened
  adventures: null, // adventure_home(), once Adventures is opened
  partError: null,
  join: { step: 'code', code: '', preview: null, band: null, error: null, outcome: null },
  navOpen: false,
};

// The organizations this account helps run: the ones the account menu opens in the business dashboard.
const runs = () => S.orgs.filter((o) => (o.roles || []).length && o.member_status !== 'pending' && ['active', 'pending'].includes(o.status));

// Boot -----------------------------------------------------------------------------------------------
async function boot() {
  try {
    await connect();
  } catch {
    S.error = "We couldn't load InneRISE. Check your connection and reload the page.";
    S.ready = true;
    render();
    return;
  }
  let session = null;
  try { session = await auth.session(); } catch { session = null; }
  if (!session) {
    // Signing in is on the dashboard's page (Apple, Google, email, phone); it comes back here afterwards, to the same section.
    try { if (param('section')) sessionStorage.setItem(AFTER_KEY, param('section')); } catch { /* private window */ }
    location.replace(links().signIn);
    app.innerHTML = splash('Opening sign in…');
    return;
  }
  let after = null;
  try { after = sessionStorage.getItem(AFTER_KEY); sessionStorage.removeItem(AFTER_KEY); } catch { after = null; }
  if (after && !param('section') && SECTIONS.includes(after)) history.replaceState(null, '', sectionUrl(after));
  auth.onChange((event) => { if (event === 'SIGNED_OUT') location.replace(links().signIn); });
  const u = session.user || {};
  S.user = { id: u.id, email: u.email || u.phone || '', providers: (u.app_metadata && (u.app_metadata.providers || [u.app_metadata.provider])) || [] };
  await load();
}

async function load() {
  S.error = null;
  S.ready = false;
  render();
  try {
    // The family role first: a child account sees nothing else here (a parent manages it for now).
    S.role = await rpc.familyRole();
    if (S.role !== 'child') {
      const [orgs, staff, overview] = await Promise.all([
        rpc.mine(),
        rpc.isStaff().then((v) => v === true).catch(() => false),
        rpc.connectOverview(),
      ]);
      S.orgs = orgs || [];
      S.staff = staff;
      S.overview = overview || {};
    }
  } catch (e) {
    S.error = e.message || "We couldn't load your dashboard. Please try again.";
  }
  S.ready = true;
  rememberDashboard('me');
  render();
}

// Pages ------------------------------------------------------------------------------------------------
// My Stats and Virtual Adventures are asked for when they're opened (and again when opened again).
let asking = null;
function needPart() {
  const s = section();
  const key = s === 'stats' ? 'stats' : s === 'adventures' ? 'adventures' : null;
  if (!key || S.role === 'child' || S[key] || asking === key || S.partError) return;
  asking = key;
  (key === 'stats' ? rpc.myStats() : rpc.adventures())
    .then((v) => { S[key] = v || {}; })
    .catch((e) => { S.partError = e.message || "We couldn't load this. Please try again."; })
    .finally(() => { asking = null; render(); });
}

function render() {
  if (S.ready && !S.error) needPart();
  app.innerHTML = view();
  const f = app.querySelector('[data-autofocus]');
  if (f && !matchMedia('(hover: none)').matches) f.focus();
}

function view() {
  if (!S.ready) return splash('Loading your dashboard…');
  if (S.error) {
    document.title = 'My InneRISE';
    return shell('home', `<section class="glass card error-card" role="alert"><p>${esc(S.error)}</p>
      <button class="btn" data-act="retry">Try again</button></section>`);
  }
  if (S.role === 'child') {
    document.title = 'My InneRISE';
    return shell('home', childPage());
  }
  const s = section();
  document.title = `${{ home: 'My InneRISE', stats: 'My Stats', adventures: 'Virtual Adventures', join: 'Join an Organization', account: 'Account settings' }[s]} · InneRISE`;
  const page = { join: joinPage, account: accountPage, stats: statsPage, adventures: adventuresPage }[s] || homePage;
  return shell(s, page());
}

function shell(here, content) {
  const child = S.role === 'child';
  const nav = child ? [['home', 'user', 'Home']] : [['home', 'user', 'Home'], ['stats', 'chart', 'My Stats'], ['adventures', 'map', 'Virtual Adventures'],
    ['join', 'ticket', 'Join an Organization'], ['account', 'gear', 'Account settings']];
  const menu = accountMenu({ email: S.user ? S.user.email : '', name: firstName(), orgs: runs(), staff: S.staff, child,
    here: here === 'home' ? 'me' : here, icon });
  return `<div class="shell me-shell${S.navOpen ? ' nav-open' : ''}">
    <header class="topbar">
      <button class="icon-btn" data-act="nav-toggle" aria-label="Open menu" aria-controls="sidebar" aria-expanded="${S.navOpen}">${icon('menu')}</button>
      <a class="topbar-brand" href="${esc(sectionUrl('home'))}">${wordmark()}<span class="for-biz">Personal</span></a>
      ${demoTag()}
    </header>
    <aside class="sidebar" id="sidebar" aria-label="Main">
      <div class="side-brand">
        <div class="side-brand-row">${wordmark('wordmark-md')}<button class="icon-btn nav-close" data-act="nav-close" aria-label="Close menu">${icon('x')}</button></div>
        <div class="for-biz">Personal dashboard</div>
        ${demoTag()}
      </div>
      <nav class="nav" aria-label="Personal dashboard">${nav.map(([id, ic, label]) => `<a class="nav-link${id === here ? ' active' : ''}" href="${esc(sectionUrl(id))}"${id === here ? ' aria-current="page"' : ''}>${ring(ic, 'sm')}<span>${esc(label)}</span></a>`).join('')}</nav>
      <div class="side-foot">${menu}</div>
    </aside>
    <div class="scrim" data-act="nav-close"></div>
    <main class="main" id="main"><div class="content">${content}</div></main>
  </div>`;
}

const firstName = () => (S.overview && S.overview.me && S.overview.me.first_name) || '';
const pageHead = (title, sub) => `<header class="page-head"><div class="page-head-text"><h1 class="page-title">${esc(title)}</h1>
  <p class="page-sub">${esc(sub)}</p></div></header>`;

function childPage() {
  return `${pageHead('My InneRISE', 'Your InneRISE account.')}
    <section class="glass card explain-card">${ring('heart')}<div class="stack">
      <h2 class="card-title">Your parent manages your account for now</h2>
      <p>Your Challenges, stats and adventures are in the InneRISE app.</p>
    </div></section>`;
}

function homePage() {
  const o = S.overview || {};
  const name = firstName();
  const challenges = o.challenges || [];
  const people = (o.connections || []).filter((c) => c.status === 'accepted');
  const waiting = (o.connections || []).filter((c) => c.status === 'pending' && c.incoming);
  const row = (c) => {
    const invited = c.my_status === 'invited' || c.status === 'invited';
    const left = c.ends_on ? daysFrom(c.ends_on) : null;
    const when = invited && c.starts_on && daysFrom(c.starts_on) > 0 ? `Starts ${dateWord(c.starts_on)}`
      : left != null ? (left > 1 ? `${left} days left · ends ${dateWord(c.ends_on)}` : left === 1 ? 'Last day tomorrow' : left === 0 ? 'Last day today' : `Ended ${dateWord(c.ends_on)}`) : '';
    return `<div class="row me-challenge">${ring('trophy', 'sm')}
      <div class="me-row-text"><div class="me-row-title">${esc(c.title)}</div>
        <div class="me-row-sub">${esc(when)}${c.prize ? ` · What's at Stake: ${esc(c.prize)}` : ''}</div></div>
      ${invited ? '<span class="chip chip-wait">Invited</span>' : '<span class="chip chip-ok"><span class="dot"></span><span>Active</span></span>'}
    </div>`;
  };
  const empty = (ic, title, text) => `<div class="row empty-row"><div class="empty-state">${ring(ic, 'lg')}<p class="empty-title">${esc(title)}</p><p class="empty-text">${esc(text)}</p></div></div>`;
  return `${pageHead(name ? `Hi, ${name}` : 'My InneRISE', 'Your personal dashboard, with the same account as the InneRISE app.')}
    <section class="glass list me-card" aria-labelledby="me-ch">
      <div class="me-card-head"><h2 class="card-title" id="me-ch">Your Challenges</h2><span class="muted">${challenges.length ? `${challenges.length} going` : ''}</span></div>
      ${challenges.length ? challenges.map(row).join('') : empty('trophy', 'No Challenges right now', 'Start one in the InneRISE app.')}
    </section>
    <section class="glass list me-card" aria-labelledby="me-cn">
      <div class="me-card-head"><h2 class="card-title" id="me-cn">Your connections</h2><span class="muted">${people.length ? `${people.length}` : ''}</span></div>
      ${waiting.length ? `<div class="row">${ring('people', 'sm')}<div class="me-row-text"><div class="me-row-title">${waiting.length === 1 ? '1 person wants to connect' : `${waiting.length} people want to connect`}</div>
        <div class="me-row-sub">Answer in the InneRISE app.</div></div></div>` : ''}
      ${people.length ? `<div class="row me-people">${people.map((c) => `<span class="chip"><span>${esc(c.first_name || 'Someone')}${c.my_label ? ` · ${esc(c.my_label)}` : ''}</span></span>`).join('')}</div>`
    : empty('people', 'No connections yet', 'Connect with people in the InneRISE app.')}
    </section>`;
}

const loadingCard = () => '<section class="glass card me-loading" role="status"><p class="muted">Loading…</p></section>';
const partError = () => `<section class="glass card error-card" role="alert"><p>${esc(S.partError)}</p>
  <button class="btn" data-act="retry-part">Try again</button></section>`;

// My Stats: the person's own numbers, as the app keeps them (my_stats_overview). Self-reported unless the app says otherwise.
const STAT = { weight: 'Weight', waist: 'Waist', chest: 'Chest', hips: 'Hips', arms: 'Arms', thighs: 'Thighs', body_fat: 'Body fat',
  muscle_mass: 'Muscle mass', steps: 'Steps', distance: 'Distance', workouts: 'Workouts', active_minutes: 'Active minutes',
  run_distance: 'Run distance', run_time: 'Run time', ride_distance: 'Ride distance', ride_time: 'Ride time',
  record_fastest_mile: 'Fastest mile', record_fastest_5k: 'Fastest 5K', record_longest_walk: 'Longest walk', record_longest_run: 'Longest run',
  record_longest_ride: 'Longest ride', record_most_steps: 'Most steps in a day', resting_heart_rate: 'Resting heart rate',
  blood_pressure_systolic: 'Blood pressure', blood_pressure_diastolic: 'Blood pressure (low)', sleep: 'Sleep', screen_time: 'Screen Time',
  phone_free: 'Phone-Free Hours', reading_pages: 'Reading (pages)', reading_minutes: 'Reading (minutes)' };
const STAT_GROUP = [['weight', 'Weight'], ['body_measurements', 'Body measurements'], ['body_composition', 'Body composition'], ['fitness', 'Fitness'],
  ['performance', 'Performance'], ['health', 'Health'], ['lifestyle', 'Lifestyle']];
const UNIT = { count: '', lb: 'lb', kg: 'kg', in: 'in', cm: 'cm', '%': '%', km: 'km', mi: 'mi', m: 'm', min: 'min', h: 'hr', s: 'sec', bpm: 'bpm', mmHg: 'mmHg', pages: 'pages' };
const amount = (v, unit) => {
  const n = Number(v);
  const shown = Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { maximumFractionDigits: 1 });
  const u = UNIT[unit] ?? unit;
  return u === '%' ? `${shown}%` : u ? `${shown} ${u}` : shown;
};
const onDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '');

function statsPage() {
  const head = pageHead('My Stats', 'Your numbers, the same ones you keep in the InneRISE app. Only you see them.');
  if (S.partError) return head + partError();
  if (!S.stats) return head + loadingCard();
  const stats = (S.stats.stats || []).filter((x) => x.key !== 'blood_pressure_diastolic');
  if (!stats.length) {
    return `${head}<section class="glass list"><div class="row empty-row"><div class="empty-state">${ring('chart', 'lg')}<p class="empty-title">No stats yet</p>
      <p class="empty-text">Add the stats you want to follow in the InneRISE app: My Stats.</p></div></div></section>`;
  }
  const low = (S.stats.stats || []).find((x) => x.key === 'blood_pressure_diastolic');
  const tile = (x) => {
    const c = x.current;
    let value = c ? amount(c.value, c.unit) : '—';
    if (x.key === 'blood_pressure_systolic' && c && low && low.current) value = `${Number(c.value)}/${Number(low.current.value)} mmHg`;
    const lines = [];
    if (x.goal && x.goal.value != null) lines.push(`Goal ${amount(x.goal.value, x.goal.unit)}`);
    if (x.first && c && x.first.id !== c.id) lines.push(`Started at ${amount(x.first.value, x.first.unit)} on ${onDate(x.first.measured_at)}`);
    return `<div class="me-stat glass">
      <div class="me-stat-name">${esc(STAT[x.key] || x.key)}</div>
      <div class="me-stat-value">${esc(value)}</div>
      <div class="me-stat-when">${c ? `Last entry ${esc(onDate(c.measured_at))}` : 'No entries yet'}</div>
      ${lines.map((l) => `<div class="me-stat-line">${esc(l)}</div>`).join('')}
    </div>`;
  };
  return head + STAT_GROUP.map(([cat, title]) => {
    const here = stats.filter((x) => x.category === cat);
    return here.length ? `<section class="me-stat-group" aria-label="${esc(title)}"><h2 class="me-group-title">${esc(title)}</h2>
      <div class="me-stat-grid">${here.map(tile).join('')}</div></section>` : '';
  }).join('');
}

// Virtual Adventures: the person's own adventures (adventure_home's mine), progress in miles and feet.
const MI = 1609.344;
const FT = 0.3048;
function measureText(measure, v) {
  const n = Number(v) || 0;
  if (measure === 'distance') return `${(n / MI).toLocaleString('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} mi`;
  if (measure === 'elevation') return `${Math.round(n / FT).toLocaleString('en-US')} ft`;
  return `${Math.round(n).toLocaleString('en-US')} ${measure === 'floors' ? 'floors' : 'steps'}`;
}
function adventuresPage() {
  const head = pageHead('Virtual Adventures', 'Your adventures, with the same progress as the InneRISE app.');
  if (S.partError) return head + partError();
  if (!S.adventures) return head + loadingCard();
  const mine = (S.adventures.mine || []).filter((r) => r.template);
  const done = (r) => !!r.completed_on;
  const going = mine.filter((r) => !done(r) && ['active', 'paused'].includes(r.status));
  const finished = mine.filter(done);
  const card = (r) => {
    const t = r.template;
    const target = Number(t.target) || 0;
    const total = Math.min(Number(r.total) || 0, target || Infinity);
    const pct = target ? Math.min(100, (total / target) * 100) : 0;
    const reached = new Set((r.reached || []).map((x) => x.name));
    const next = (t.stops || []).find((x) => !reached.has(x.name) && Number(x.at) > total);
    const paused = r.my_state === 'paused' || r.status === 'paused';
    return `<article class="glass card me-adv">
      <div class="me-adv-head"><h3 class="card-title">${esc(t.title)}</h3>
        ${done(r) ? '<span class="chip chip-ok"><span class="dot"></span><span>Completed</span></span>' : paused ? '<span class="chip chip-wait">Paused</span>' : ''}</div>
      <div class="me-adv-numbers"><span class="me-adv-total">${esc(measureText(t.measure, total))}</span>
        <span class="me-adv-pct">${pct >= 99.95 ? '100' : pct.toFixed(1)}%</span></div>
      <div class="me-adv-of">of ${esc(measureText(t.measure, target))}</div>
      <div class="me-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><span style="width:${pct.toFixed(2)}%"></span></div>
      <div class="me-adv-foot">${done(r) ? `Finished ${esc(onDate(r.completed_on))}`
    : next ? `Next: ${esc(next.name)} in ${esc(measureText(t.measure, Number(next.at) - total))}` : ''}</div>
    </article>`;
  };
  if (!mine.length) {
    return `${head}<section class="glass list"><div class="row empty-row"><div class="empty-state">${ring('map', 'lg')}<p class="empty-title">No adventures yet</p>
      <p class="empty-text">Start one in the InneRISE app: Virtual Adventures.</p></div></div></section>`;
  }
  return `${head}
    ${going.length ? `<h2 class="me-group-title">In progress</h2><div class="me-adv-grid">${going.map(card).join('')}</div>` : ''}
    ${finished.length ? `<h2 class="me-group-title">Completed</h2><div class="me-adv-grid">${finished.map(card).join('')}</div>` : ''}`;
}

function joinPage() {
  const j = S.join;
  const err = `<p class="form-error" role="alert"${j.error ? '' : ' hidden'}>${esc(j.error || '')}</p>`;
  let card;
  if (j.outcome) {
    const p = j.preview;
    card = `<section class="glass card stack">${ring(j.outcome === 'active' ? 'check' : 'clock')}
      <h2 class="card-title">${j.outcome === 'active' ? `You've joined ${esc(p.org_name)}.` : 'Waiting for your school or a parent'}</h2>
      <p>${j.outcome === 'active' ? 'You\'ll find it in Organizations in the InneRISE app, where you can change what you share or leave.'
    : `They need to approve you before you're part of ${esc(p.org_name)}. Nothing is shared until then.`}</p>
      <div><button class="btn" data-act="join-again">Join another</button></div></section>`;
  } else if (j.step === 'confirm' && j.preview) {
    const p = j.preview;
    const band = (v, label) => `<label class="kind-opt"><input type="radio" name="band" value="${v}"${j.band === v ? ' checked' : ''} data-change="join-band">
      <span class="kind-card"><span class="kind-text"><strong>${label}</strong></span></span></label>`;
    card = `<form data-form="join" class="stack" novalidate>
      <section class="glass card stack">
        <div class="me-org">${ring(p.org_kind === 'school' || p.org_kind === 'district' ? 'school' : p.org_kind === 'college' ? 'cap' : 'building')}
          <div><h2 class="card-title">${esc(p.org_name)}</h2><p class="muted">${esc([KIND[p.org_kind] || p.org_kind, p.unit_name].filter(Boolean).join(' · '))}</p></div></div>
        <p><strong>Joining as: ${esc(memberType(p.member_type))}</strong></p>
        <p class="muted">${esc(p.org_name)} will see your first name and that you're a member. They don't see your screen time, your apps, your Anchors or anything you save in InneRISE. You can leave at any time.</p>
      </section>
      <section class="glass card stack">
        <fieldset class="kind-choice"><legend class="field-label">Your age</legend>
          <div class="kind-options kind-options-3">${band('adult', '18 or older')}${band('teen', '13 to 17')}${band('under13', 'Under 13')}</div></fieldset>
        ${p.offers_challenges ? `<label class="pick-row"><input type="checkbox" name="challenges"><span><strong>Take part in organization challenges</strong><br>
          <span class="muted">Join the challenges they run. Off unless you turn it on.</span></span></label>
        <label class="pick-row"><input type="checkbox" name="manager_reporting"><span><strong>Share my challenge results with my managers</strong><br>
          <span class="muted">Only your results in their challenges, nothing else.</span></span></label>
        <p class="hint">You can change these later in Organizations in the InneRISE app.</p>` : ''}
      </section>
      ${err}
      <div class="row-links"><button type="button" class="link-btn" data-act="join-back">Use a different code</button>
        <button class="btn btn-primary" type="submit">Join</button></div>
    </form>`;
  } else {
    card = `<form data-form="join-code" class="glass card stack" novalidate>
      <p>Enter the 8-character code from your workplace, school or partner.</p>
      <label class="field"><span class="field-label">Invitation code</span>
        <input id="join-code" class="input input-code" name="code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="8-character code" value="${esc(j.code)}" data-autofocus></label>
      ${err}
      <button class="btn btn-primary btn-block" type="submit">Continue</button>
    </form>`;
  }
  return `${pageHead('Join an Organization', 'Your workplace, school or a partner gives you a code to join.')}${card}`;
}

function accountPage() {
  const way = { apple: 'Apple', google: 'Google', email: 'Email code', phone: 'Text message code' };
  const ways = [...new Set((S.user.providers || []).map((p) => way[p]).filter(Boolean))];
  const orgRow = (o) => {
    const roles = (o.roles || []).map((r) => ROLE[r.role]).filter(Boolean);
    const runsIt = runs().some((x) => x.org_id === o.org_id);
    return `<div class="row">${ring(o.kind === 'school' || o.kind === 'district' ? 'school' : o.kind === 'college' ? 'cap' : 'building', 'sm')}
      <div class="me-row-text"><div class="me-row-title">${esc(o.name)}</div>
        <div class="me-row-sub">${esc([KIND[o.kind] || o.kind, roles.length ? [...new Set(roles)].join(', ') : memberType(o.member_type)].filter(Boolean).join(' · '))}</div></div>
      ${runsIt ? `<a class="btn btn-sm" href="${esc(links().org(o.org_id))}" data-carry>Open dashboard</a>` : ''}</div>`;
  };
  return `${pageHead('Account settings', 'One InneRISE account for the app, this dashboard and every business you run.')}
    <section class="glass list me-card">
      <div class="me-card-head"><h2 class="card-title">Your account</h2></div>
      <div class="row">${ring(S.user.email && S.user.email.includes('@') ? 'mail' : 'phone', 'sm')}<div class="me-row-text"><div class="me-row-title">${esc(S.user.email || 'Your InneRISE account')}</div>
        <div class="me-row-sub">${ways.length ? `Signs in with ${esc(ways.join(', '))}` : 'Your sign-in'}</div></div></div>
    </section>
    <section class="glass list me-card">
      <div class="me-card-head"><h2 class="card-title">Your organizations</h2>
        <a class="btn btn-sm" href="${esc(links().addBusiness)}" data-carry>${icon('plus')}<span>Add a Business</span></a></div>
      ${S.orgs.length ? S.orgs.map(orgRow).join('')
    : `<div class="row empty-row"><div class="empty-state">${ring('building', 'lg')}<p class="empty-title">No organizations yet</p>
        <p class="empty-text">Join one with an invitation code, or add your business.</p></div></div>`}
    </section>`;
}

// Actions ------------------------------------------------------------------------------------------------
const ACTS = {
  retry() { load(); },
  'retry-part'() { S.partError = null; render(); },
  'nav-toggle'() { S.navOpen = !S.navOpen; render(); },
  'nav-close'() { S.navOpen = false; render(); },
  async 'sign-out'() {
    await auth.signOut();
    location.replace(links().signIn);
  },
  'join-back'() { S.join = { step: 'code', code: S.join.code, preview: null, band: null, error: null, outcome: null }; render(); },
  'join-again'() { S.join = { step: 'code', code: '', preview: null, band: null, error: null, outcome: null }; render(); },
};
const FORMS = {
  async 'join-code'(form) {
    const code = form.elements.code.value.replace(/[^a-z0-9]/gi, '').toUpperCase();
    S.join.code = code;
    if (code.length !== 8) { S.join.error = 'A code has 8 letters and numbers. Check it and try again.'; render(); return; }
    const btn = form.querySelector('[type=submit]');
    busy(btn, true);
    try {
      const p = await rpc.invitePreview(code);
      S.join = { ...S.join, step: 'confirm', preview: p, band: null, error: null };
    } catch (e) {
      S.join.error = e.message;
    }
    render();
  },
  async join(form) {
    const j = S.join;
    const band = (form.querySelector('input[name=band]:checked') || {}).value || null;
    if (!band) { j.error = 'Please choose your age.'; render(); return; }
    // Under 13: a parent or the school adds them; nothing is sent or stored (as in the app).
    if (band === 'under13') { j.error = 'A parent or your school has to add you.'; j.band = band; render(); return; }
    const consents = j.preview.offers_challenges
      ? { challenges: !!(form.elements.challenges && form.elements.challenges.checked), manager_reporting: !!(form.elements.manager_reporting && form.elements.manager_reporting.checked) }
      : {};
    const btn = form.querySelector('[type=submit]');
    busy(btn, true);
    try {
      const r = await rpc.join(j.code, band, consents);
      S.join = { ...j, band, error: null, outcome: r && r.status === 'pending' ? 'pending' : 'active' };
      try { S.orgs = (await rpc.mine()) || S.orgs; } catch { /* the list catches up on the next visit */ }
      toast(S.join.outcome === 'active' ? `You've joined ${j.preview.org_name}.` : 'Waiting for approval.');
    } catch (e) {
      S.join = { ...j, band, error: e.message };
    }
    render();
  },
};

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || !app.contains(el)) return;
  const fn = ACTS[el.dataset.act];
  if (!fn) return;
  e.preventDefault();
  fn(el);
});
app.addEventListener('change', (e) => {
  if (e.target.matches('[data-change="join-band"]')) { S.join.band = e.target.value; S.join.error = null; }
});
app.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  const fn = FORMS[form.dataset.form];
  if (fn) fn(form);
});
window.addEventListener('popstate', () => render());

wireAccountMenu();
boot();
