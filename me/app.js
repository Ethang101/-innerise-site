// My InneRISE: the personal dashboard (Ethan, 12-17). The same account as the InneRISE app and the business dashboard, on
// the same website: one sign-in, one account menu (../dashboard/account-menu.js) to switch to any business or organization
// this account helps run. Signing in happens on the dashboard's page (Apple, Google, email or phone), which sends the person
// back here (?to=me). Everything goes through ../dashboard/api.js, so the server checks every call.
// The address says where you are: ./ (Home: Challenges and connections), ?section=join (join an organization with its
// invitation code, org_invite_preview and org_join, as in the app), ?section=account (the account and its organizations).
// A child account (my_family_role() = 'child') sees only that a parent manages the account for now (roadmap 12-02, decision 4).
// Nothing here shows an organization anyone's personal activity or health information: this page is the person's own.
import { DEMO, connect, auth, rpc, logos } from '../dashboard/api.js?v=cm0101l';
import * as API from '../dashboard/api.js?v=cm0101l'; // optional parts: an older cached api.js must never blank the page (12-19)
import { accountMenu, dashSwitcher, wireAccountMenu, rememberDashboard, links, loadMenuLogos } from '../dashboard/account-menu.js?v=cm0101l';
import { setProgress as setWorldProgress, current as currentWorld } from '../dashboard/world.js';
import { icon } from '../dashboard/icons.js';
import { art, challengeArt, adventureArt, statArt } from './art.js?v=ww1222';
import { LIBRARY } from './challenge-library.js?v=ww1222';
import { STAKES as STAKE_LIB, COLLECTIONS as STAKE_COLS } from './stakes-library.js?v=sk1222';
import { PACKS as MAP_PACKS } from './maps/adventure-data.js?v=st1230';

const app = document.getElementById('app');
const toasts = document.getElementById('toasts');

// Small helpers ------------------------------------------------------------------------------------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ring = (name, size = '') => `<span class="ring ${size}">${icon(name)}</span>`;
const wordmark = (cls = '') => `<span class="wordmark ${cls}" aria-label="InneRISE"><span class="w-inne">Inne</span><span class="w-rise">RISE</span></span>`;
const demoTag = () => (DEMO ? '<span class="demo-tag" title="Made-up sample data. Nothing is saved.">Demo data</span>' : '');
const splash = (text) => `<div class="splash">${wordmark('wordmark-lg')}<p class="muted">${esc(text)}</p></div>`;
const param = (k) => new URLSearchParams(location.search).get(k);
const SECTIONS = ['home', 'challenges', 'stats', 'adventures', 'connections', 'join', 'account'];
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
  days: {}, // day-by-day results per Challenge id: { loading, rows, failed }
  chat: {}, // Smack Talk per Challenge id: { sum, lines, draft, sending, problem, picker }
  error: null,
  user: null, // { id, email, providers }
  role: null, // my_family_role(): 'owner', 'parent', 'child' or null
  orgs: [], // org_mine()
  staff: false,
  overview: null, // connect_overview()
  stats: null, // my_stats_overview(), once My Stats is opened
  adventures: null, // adventure_home(), once Adventures is opened
  standings: {}, // challenge_health_standings per Challenge id: { rows } or { none: true }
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
        rpc.mine().catch(() => []),
        rpc.isStaff().then((v) => v === true).catch(() => false),
        // One part that can't load must not blank the whole page (live site, 12-18).
        rpc.connectOverview().catch(() => ({})),
      ]);
      S.orgs = orgs || [];
      S.staff = staff;
      S.overview = overview || {};
    }
    // The photo chosen on the phone shows here too (Ethan 12-19 10:04 AM); the letter stays when there's none.
    // Member lists (MEMBERS_ONLY.sql): the card shows only where the server has them.
    if (rpc.rosterMine) rpc.rosterMine().then((v) => { if (Array.isArray(v)) { S.rosters = v; S.rosterOn = true; render(); } }).catch(() => {});
    if (rpc.myProfile && API.myPhotoUrl) rpc.myProfile().then((p) => API.myPhotoUrl(p && (p.avatar_path || (p.me && p.me.avatar_path)))).then((u) => { if (u) { S.photo = u; render(); } }).catch(() => {});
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
  if (S.role === 'child' || S.partError) return;
  const hub = s === 'challenges' || s === 'adventures';
  const want = s === 'stats' ? ['stats'] : hub ? ['adventures'] : s === 'home' ? ['stats', 'adventures'] : [];
  for (const key of want) {
    if (S[key] || asking === key) continue;
    asking = key;
    (key === 'stats' ? rpc.myStats() : rpc.adventures())
      .then((v) => { S[key] = key === 'adventures' ? withTemplates(v || {}) : v || {}; if (key === 'adventures') setWorldProgress(S[key].mine || []); })
      .catch((e) => { if (s !== 'home' && s !== 'challenges') S.partError = e.message || "We couldn't load this. Please try again."; else S[key] = {}; })
      .finally(() => { asking = null; render(); });
    return;
  }
  if (s === 'home' || hub) needStandings();
  if (hub) { needChallengeHistory(); if (param('ch')) needChats(); for (const c of ((S.overview || {}).challenges || [])) if (!invitedTo(c) && c.status === 'active') needDays(c.id); }
}
// One Challenge's day-by-day results, read only when its page is open (the app's challenge_days read).
function needDays(id) {
  if (S.days[id]) return;
  if (typeof rpc.challengeDays !== 'function') { S.days[id] = { failed: true }; return; }
  S.days[id] = { loading: true };
  rpc.challengeDays(id)
    .then((rows) => { S.days[id] = { rows: Array.isArray(rows) ? rows : [] }; })
    .catch(() => { S.days[id] = { failed: true }; })
    .finally(() => render());
}
// Smack Talk for each running Challenge on the Challenges page (the app's ChallengeChat.swift, 083). A Challenge whose
// chat the server doesn't offer (company or school Challenges, not a member, an older server) shows no chat at all.
function needChats() {
  if (typeof rpc.chatSummary !== 'function') return;
  const all = ((S.overview || {}).challenges || []).filter((c) => !invitedTo(c) && c.status !== 'declined');
  needNames(all);
  for (const c of all) {
    if (S.chat[c.id]) continue;
    S.chat[c.id] = { loading: true, draft: '' };
    loadChat(c.id);
  }
}
// Names for everyone in my Challenges (connections or not), from the Challenge itself, like the app (Ethan 12-22).
function needNames(list) {
  if (typeof rpc.challengeDetails !== 'function') return;
  S.names = S.names || {}; S.namesAsked = S.namesAsked || {};
  for (const c of list) {
    if (!c || !c.id || S.namesAsked[c.id]) continue;
    S.namesAsked[c.id] = true;
    rpc.challengeDetails(c.id).then((d) => {
      let got = false;
      for (const p of [...((d && d.participants) || []), ...((d && d.results) || [])]) {
        const n = seenName(p); if (p && p.user_id && n && !S.names[p.user_id]) { S.names[p.user_id] = n; got = true; }
      }
      if (got) render();
    }).catch(() => {});
  }
}
// Smack Talk photos and GIFs: a short-lived private link for each (members only, like the app).
function needChatMedia(lines) {
  if (typeof API.chatMediaUrl !== 'function') return;
  S.chatMedia = S.chatMedia || {};
  for (const l of lines) {
    const p = l && l.kind === 'media' && l.media && l.media.path;
    if (!p || p in S.chatMedia) continue;
    S.chatMedia[p] = null;
    API.chatMediaUrl(p).then((u) => { S.chatMedia[p] = u || ''; render(); });
  }
}
async function loadChat(id) {
  const k = S.chat[id];
  try {
    const [sum, page] = await Promise.all([rpc.chatSummary(id), rpc.chatPage(id)]);
    k.sum = sum || {};
    k.lines = ((page && page.messages) || []).slice().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
    k.hidden = false;
    needChatMedia(k.lines);
    if (k.open && !k.read) { k.read = true; rpc.chatRead(id).catch(() => {}); }
  } catch (e) {
    k.hidden = !k.sum; // first load failed: no chat; a refresh that fails keeps what's shown
    k.why = (e && (e.code || e.message)) || 'unknown';
  }
  k.loading = false;
  render();
}
// The Challenges page's history: past Challenges, Rivalry History and What's at Stake (each on its own; one that fails shows empty).
function needChallengeHistory() {
  if (S.past || S.pastLoading) return;
  S.pastLoading = true;
  const ask = (fn) => (typeof fn === 'function' ? fn().catch(() => null) : Promise.resolve(null));
  Promise.all([ask(rpc.challengePast), ask(rpc.rivalryList), ask(rpc.wonOwed)]).then(([past, rivals, owed]) => {
    S.past = { past: Array.isArray(past) ? past : [], rivals: Array.isArray(rivals) ? rivals : [], owed: Array.isArray(owed) ? owed : [] };
    const ids = S.past.past.map((r) => r.id).filter(Boolean);
    // Scores to show what each win took (Ethan 12-21 8:50 PM). api.js can be an older cached copy without it.
    if (typeof rpc.pastResults === 'function' && ids.length) rpc.pastResults(ids).then((v) => { if (v) { S.pastScores = v; render(); } }).catch(() => null);
  }).finally(() => { S.pastLoading = false; render(); });
}
// Production's adventure_home sends each run's own rules (template_id, title, target, stops, map…) and the templates list,
// not a nested template: build it the way the app does (Adventures.swift ownTemplate), the run's own values winning.
const RUN_RULES = ['title', 'art', 'measure', 'target', 'counts', 'scope', 'kind', 'place', 'place_name', 'start', 'finish', 'stops', 'map', 'route_distance', 'tier'];
function withTemplates(home) {
  const templates = Array.isArray(home.templates) ? home.templates : [];
  const mine = (home.mine || []).map((r) => {
    if (!r || typeof r !== 'object' || (r.template && typeof r.template === 'object')) return r;
    const base = templates.find((t) => t && t.id === r.template_id) || templates.find((t) => t && t.title === r.title) || null;
    if (r.title == null || r.target == null) return base ? { ...r, template: base } : r;
    const t = { ...(base || {}) };
    for (const k of RUN_RULES) if (r[k] != null) t[k] = r[k];
    t.id = r.template_id || (base && base.id) || '';
    return { ...r, template: t };
  });
  return { ...home, mine };
}
// Each running Challenge's standings (the same call as the app). One that has none (not a Health Challenge) shows without them.
function needStandings() {
  const list = ((S.overview || {}).challenges || []).filter((c) => !invitedTo(c) && c.status === 'active' && !S.standings[c.id]);
  for (const c of list) {
    S.standings[c.id] = { loading: true };
    rpc.standings(c.id)
      .then((r) => { S.standings[c.id] = { rows: (r && r.standings) || [], metric: (r && r.metric) || null }; })
      .catch(() => { S.standings[c.id] = { none: true }; })
      .finally(() => render());
  }
}
const invitedTo = (c) => c.my_status === 'invited' || c.status === 'invited';
// Totals stay current while the page is open: standings and day boxes are read again every minute and whenever the page
// comes back into view, and a read that failed is tried again (Ethan 12-23 12:38 PM: totals right 100% of the time).
// A failed re-read keeps the last good numbers on screen.
let refreshing = false;
function refreshTotals() {
  if (refreshing || document.hidden || !S.overview || typeof rpc.standings !== 'function') return;
  const s = section();
  if (s !== 'home' && s !== 'challenges') return;
  const live = ((S.overview || {}).challenges || []).filter((c) => !invitedTo(c) && c.status === 'active');
  const jobs = [];
  for (const c of live) {
    const old = S.standings[c.id];
    if (!old || old.loading) continue;
    jobs.push(rpc.standings(c.id).then((r) => {
      const next = { rows: (r && r.standings) || [], metric: (r && r.metric) || null };
      if (JSON.stringify(next) === JSON.stringify(old)) return false;
      S.standings[c.id] = next; return true;
    }).catch(() => false));
    const d = S.days[c.id];
    if (d && !d.loading && typeof rpc.challengeDays === 'function') {
      jobs.push(rpc.challengeDays(c.id).then((rows) => {
        const next = { rows: Array.isArray(rows) ? rows : [] };
        if (JSON.stringify(next) === JSON.stringify(d)) return false;
        S.days[c.id] = next; return true;
      }).catch(() => false));
    }
  }
  if (!jobs.length) return;
  refreshing = true;
  Promise.all(jobs).then((changed) => {
    const typing = document.activeElement && document.activeElement.matches && document.activeElement.matches('input, textarea, select');
    if (changed.some(Boolean) && !typing) render();
  }).finally(() => { refreshing = false; });
}
setInterval(refreshTotals, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshTotals(); });

function render() {
  if (S.ready && !S.error) needPart();
  // A page that can't be drawn shows a message and Try again, never a blank screen (Ethan 12-19 10:58 AM).
  try { app.innerHTML = view(); } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="content"><section class="glass card error-card" role="alert"><p>Something on this page couldn't be shown. Please try again.</p>
      <button class="btn" data-act="retry">Try again</button></section></div>`;
  }
  const f = app.querySelector('[data-autofocus]');
  if (f && !matchMedia('(hover: none)').matches) f.focus();
  // scrolling boards keep where you left them across redraws; the first time, your own row is in view
  S.boardScroll = S.boardScroll || {};
  for (const b of app.querySelectorAll('.mc-scroll[data-board]')) {
    const id = b.dataset.board, mine = b.querySelector('.mc-row.mine');
    b.scrollTop = id in S.boardScroll ? S.boardScroll[id] : mine ? Math.max(0, mine.offsetTop - b.offsetTop - b.clientHeight / 2 + mine.offsetHeight / 2) : 0;
    b.addEventListener('scroll', () => { S.boardScroll[id] = b.scrollTop; }, { passive: true });
  }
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
  document.title = `${{ home: 'My InneRISE', challenges: 'Challenges & Adventures', stats: 'My Stats', adventures: 'Challenges & Adventures', connections: 'Connections', join: 'Join an Organization', account: 'Account settings' }[s]} · InneRISE`;
  const page = { join: joinPage, account: accountPage, connections: connectionsPage, stats: statsPage, adventures: hubPage, challenges: hubPage }[s] || homePage;
  return shell(s === 'adventures' ? 'challenges' : s, page());
}

function shell(here, content) {
  const child = S.role === 'child';
  const nav = child ? [['home', 'user', 'Home', 'activity-today']] : [['home', 'user', 'Home', 'activity-today'], ['challenges', 'trophy', 'Challenges & Adventures', 'challenge-steps'], ['stats', 'chart', 'My Stats', 'stat-body-measurements'], ['connections', 'people', 'Connections', 'grid-connections'], ['market', 'bag', 'Marketplace', 'partners-store'],
    ['join', 'ticket', 'Join an Organization', 'org-location'], ['account', 'gear', 'Settings', 'settings-gear']];
  // Sales Partner Program: InneRISE staff only for now, its own page (Ethan 12-22 11:24 AM + 11:37 AM).
  if (!child && S.staff === true) nav.push(['partners', 'people', 'Sales Partners', 'grid-partners']);
  const who = { email: S.user ? S.user.email : '', name: firstName(), photo: S.photo, orgs: runs(), staff: S.staff, child, here: here === 'home' ? 'me' : here, icon };
  const menu = accountMenu(who);
  const switcher = dashSwitcher(who);
  if (!child) loadMenuLogos(runs(), { rpc, logos }).then((got) => { if (got) render(); });
  return `<div class="shell me-shell${S.navOpen ? ' nav-open' : ''}">
    <header class="topbar">
      <button class="icon-btn" data-act="nav-toggle" aria-label="Open menu" aria-controls="sidebar" aria-expanded="${S.navOpen}">${icon('menu')}</button>
      <a class="topbar-brand" href="${esc(sectionUrl('home'))}">${wordmark()}<span class="for-biz">Personal</span></a>
      ${demoTag()}
    </header>
    <aside class="sidebar" id="sidebar" aria-label="Main">
      <div class="side-brand">
        <div class="side-brand-row">${wordmark('wordmark-md')}<button class="icon-btn nav-close" data-act="nav-close" aria-label="Close menu">${icon('x')}</button></div>
        ${child ? '<div class="for-biz">Personal dashboard</div>' : ''}
        ${demoTag()}
      </div>
      ${switcher ? `<div class="side-org">${switcher}</div>` : ''}
      <nav class="nav" aria-label="Personal dashboard">${nav.map(([id, ic, label, pic]) => `<a class="nav-link${id === here ? ' active' : ''}${id === 'partners' ? ' nav-apart' : ''}${['challenges', 'partners'].includes(id) ? ` has-sub${id === 'challenges' && here === 'challenges' ? ' is-open' : ''}` : ''}" href="${esc(id === 'partners' ? '../sales-partners/#/admin/invitations' : id === 'market' ? '../marketplace/' : sectionUrl(id))}"${id === here ? ' aria-current="page"' : ''}>${art(pic, 'nav-art') || ring(ic, 'sm')}<span>${esc(label)}</span>${['challenges', 'partners'].includes(id) ? '<span class="nav-chev" aria-hidden="true"></span>' : ''}</a>${id === 'challenges' && here === 'challenges' ? hubSubNav() : ''}`).join('')}</nav>
      ${child ? `<div class="side-foot">${menu}</div>` : ''}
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

// Home, in the app's look: the greeting with today's picture and your lead adventure's ring, then your Challenges as the app's
// Challenge cards (picture, name in serif, time left in mint, the standings with gold, silver and bronze places and your own row
// in mint), and beside them your adventures and a few of your stats. Every number comes from the same calls as the app.
// The name other people see, like the app's ConnectPerson.displayName: the name they chose, else first name and last
// initial, else first name, so two Kevins never look the same (Ethan 12-22).
const seenName = (c) => (c && (c.display_name || (c.first_name && c.last_initial ? `${c.first_name} ${c.last_initial}.` : c.first_name))) || '';
const nameOf = (id) => {
  const o = S.overview || {};
  if (o.me && id === o.me.user_id) return 'You';
  const c = (o.connections || []).find((x) => x.user_id === id);
  return seenName(c) || (S.names || {})[id] || 'Friend';
};
const initial = (n) => esc((n === 'You' ? firstName() || 'Y' : n).slice(0, 1).toUpperCase());
// Profile photos (110, live 12-23): mine from my_profile, everyone else's from connect_overview or people_names, shown only
// where the server allows (connections and adults in the same Challenge). The letter stays when there's no picture.
const PP = { path: {}, url: {}, asked: {}, queue: new Set(), timer: null };
function ppUrl(path) {
  if (!path) return null;
  if (!(path in PP.url) && API.myPhotoUrl) { PP.url[path] = null; API.myPhotoUrl(path).then((u) => { if (u) { PP.url[path] = u; render(); } }).catch(() => {}); }
  return PP.url[path];
}
function personPhoto(id) {
  const o = S.overview || {};
  if (!id) return null;
  if (o.me && id === o.me.user_id) return S.photo || null;
  const c = (o.connections || []).find((x) => x.user_id === id);
  const path = (c && c.avatar_path) || PP.path[id];
  if (path) return ppUrl(path);
  if (!PP.asked[id] && rpc.peopleNames && !DEMO) {
    PP.asked[id] = true; PP.queue.add(id);
    clearTimeout(PP.timer);
    PP.timer = setTimeout(() => {
      const ids = [...PP.queue].slice(0, 200); ids.forEach((x) => PP.queue.delete(x));
      rpc.peopleNames(ids).then((rows) => {
        let any = false;
        for (const r of Array.isArray(rows) ? rows : []) if (r && r.user_id && r.avatar_path) { PP.path[r.user_id] = r.avatar_path; any = true; }
        if (any) render();
      }).catch(() => { ids.forEach((x) => { PP.asked[x] = false; }); });
    }, 150);
  }
  return null;
}
// 12-24 8:01 PM (Ethan): no photo or emoji = an empty space, no initial
const faceIn = (id, n) => { const u = personPhoto(id); return u ? `<img class="face-img" src="${esc(u)}" alt="">` : '<i class="face-none"></i>'; };
const num = (v) => Math.round(Number(v) || 0).toLocaleString('en-US');
const LAUREL_SIDE = '<ellipse cx="23.1" cy="38.8" rx="2.8" ry="5.6" transform="rotate(148 23.1 38.8)"/><ellipse cx="16.4" cy="32.9" rx="2.8" ry="5.6" transform="rotate(175 16.4 32.9)"/><ellipse cx="13.2" cy="24.6" rx="2.8" ry="5.6" transform="rotate(202 13.2 24.6)"/><ellipse cx="14.0" cy="15.8" rx="2.8" ry="5.6" transform="rotate(229 14.0 15.8)"/><ellipse cx="18.8" cy="8.3" rx="2.8" ry="5.6" transform="rotate(256 18.8 8.3)"/><path d="M25 39.5A17.5 17.5 0 0 1 20.5 9" fill="none" stroke="currentColor" stroke-width="1.4"/>';
// The place wreath (the app's laurel.leading and laurel.trailing, drawn for the web).
const LAUREL = `<svg viewBox="0 0 64 44" aria-hidden="true"><g fill="currentColor">${LAUREL_SIDE}</g><g fill="currentColor" transform="translate(64 0) scale(-1 1)">${LAUREL_SIDE}</g></svg>`;
const place = (n) => (n >= 1 && n <= 3
  ? `<span class="wreath medal-${n}" aria-label="${['1st', '2nd', '3rd'][n - 1]} place"><img class="wreath-art" src="/assets/app-art/grid-rank-${['gold', 'silver', 'bronze'][n - 1]}.webp" alt=""></span>`
  : `<span class="wreath" aria-label="Place ${n || 'none yet'}"><b>${n || '–'}</b></span>`);
const CROWN = '<svg class="crown" viewBox="0 0 40 30" aria-label="In the lead"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE669"/><stop offset=".55" stop-color="#F2BF2E"/><stop offset="1" stop-color="#D98E0C"/></linearGradient></defs><path d="M7 29 3 9l9 8 8-12 8 12 9-8-4 20q-13 3-26 0z" fill="url(#cg)"/><circle cx="3" cy="7" r="2.6" fill="url(#cg)"/><circle cx="20" cy="4" r="2.6" fill="url(#cg)"/><circle cx="37" cy="7" r="2.6" fill="url(#cg)"/></svg>';

function leftWords(c) {
  const invited = invitedTo(c);
  if (invited && c.starts_on && daysFrom(c.starts_on) > 0) return `Starts ${dateWord(c.starts_on)}`;
  if (!c.ends_on) return '';
  const left = daysFrom(c.ends_on);
  return left > 1 ? `${left} days left` : left === 1 ? 'Last day tomorrow' : left === 0 ? 'Last day today' : `Ended ${dateWord(c.ends_on)}`;
}
const SCORING = { health_total: 'Most wins', most: 'Most wins', goal: 'Reach the goal each day', least: 'Least wins', streak: 'Longest streak wins' };
const MEASURE = { steps: 'steps', distance: 'distance', active_minutes: 'active minutes', phone_free: 'phone-free hours', floors: 'floors' };

// A Health Challenge (measure 'health') counts what the server's standings name in metric (steps, distance…).
const realMeasure = (c) => (c.measure === 'health' ? ((S.standings[c.id] || {}).metric || 'steps') : c.measure);
function challengeCard(c) {
  const invited = invitedTo(c);
  const st = S.standings[c.id] || {};
  const me = (S.overview.me || {}).user_id;
  const dayN = c.starts_on ? Math.max(1, 1 - daysFrom(c.starts_on)) : null;
  const how = [!invited && dayN && c.days ? `Day ${Math.min(dayN, c.days)} of ${c.days}` : null,
    [SCORING[c.scoring], MEASURE[realMeasure(c)]].filter(Boolean).join(' · ') || null].filter(Boolean).join(' · ');
  let board = '';
  if (st.rows && st.rows.length) {
    const rows = st.rows;
    const lead = rows[0];
    const shown = section() === 'challenges' ? rows : rows.filter((r, i) => i < 3 || r.user_id === me);
    // a long board scrolls inside its card at about half the height (Ethan 12-21 5:36 PM), starting at your row
    const scroll = section() === 'challenges';   // the cap below only bites when the board is taller than it
    board = `<div class="mc-board${scroll ? ' mc-scroll' : ''}"${scroll ? ` data-board="${esc(c.id)}"` : ''}>${shown.map((r) => {
      const n = nameOf(r.user_id);
      const mine = r.user_id === me;
      const behind = !mine || r.place === 1 ? '' : `<span class="mc-gap">${num(lead.total - r.total)} behind ${esc(nameOf(lead.user_id))}</span>`;
      return `<div class="mc-row${mine ? ' mine' : ''}">${place(r.place)}
        <span class="mc-name"><span class="mc-nm">${esc(n)}${r.place === 1 ? CROWN : ''}</span>${behind}</span><span class="face mc-face">${faceIn(r.user_id, n)}</span><span class="mc-total">${num(r.total)}</span>${section() === 'challenges' ? daySquares(c, r.user_id) : ''}</div>`;
    }).join('')}${rows.length > shown.length ? `<a class="mc-more" href="${esc(challengeUrl(c.id))}">See all ${rows.length}</a>` : ''}</div>`;
  } else if (st.loading) {
    board = '<div class="mc-board mc-wait">Loading standings…</div>';
  }
  const chatOpen = !invited && section() === 'challenges' && S.chat[c.id] && S.chat[c.id].open;
  // on the dashboard a Challenge card opens the full Challenge (Ethan 12-23 12:36 PM)
  const tap = !invited && section() !== 'challenges';
  return `<article class="mc-card${invited ? ' invited' : ''}${chatOpen ? ' chat-open' : ''}${tap ? ' mc-tap' : ''}${isXmas() && !invited ? ' xmas' : ''}${nyLook() && !invited ? ' ny' : ''}" id="ch-${esc(c.id)}"${tap ? ` data-open="${esc(challengeUrl(c.id))}" role="link" tabindex="0" aria-label="Open ${esc(c.title)}"` : ''}>
    ${isXmas() && !invited ? holidayBanner() + xmasLights() : ''}${!invited ? nyChallenge() : ''}${!invited && section() === 'challenges' && param('ch') ? tlCard(c) : ''}<div class="mc-head">${art(challengeArt(c), 'mc-art')}
      <div class="mc-head-text"><h3 class="mc-title">${esc(c.title)}</h3>
        <div class="mc-sub">${esc(how)}</div></div>
      ${invited ? '<span class="tag tag-gold">Invitation</span>' : `<span class="mc-left">${icon('clock')}<span>${esc(leftWords(c))}</span></span>`}</div>
    ${invited ? `<div class="mc-invite">Starts ${esc(dateWord(c.starts_on))}.</div>
      <div class="mc-answer"><button type="button" class="btn btn-primary" data-act="ch-accept" data-ch="${esc(c.id)}">Accept</button>
        <button type="button" class="btn" data-act="ch-decline" data-ch="${esc(c.id)}">Decline</button></div>` : ''}
    ${board}
    ${!invited && section() === 'challenges' ? chatBlock(c) : ''}
    ${c.prize ? `<div class="mc-stake">${art('rewards-my-rewards', 'stake-art')}<span><b>What's at Stake</b> ${esc(c.prize)}</span></div>` : ''}
  </article>`;
}

// A person's day boxes, the app's TappableDays: green check = counted, red cross = nothing that day, clock = today, faint =
// still to come. Tapping a day says what counted that day, right under the boxes.
const stakeWho = (x) => {
  if (x.label) return x.label;
  const owe = x.what === 'consequence' || x.what === 'owed';
  const other = x.mine === false && x.name && x.name !== 'You';
  return owe ? (other ? `${x.name} owes` : 'You owe') : (other ? `${x.name} won` : 'You won');
};
function dayMarks(c, u) {
  const d = S.days[c.id];
  if (!d || !d.rows || !c.starts_on) return null;
  const n = Math.max(1, Number(c.days) || 7);
  const start = Date.parse(`${c.starts_on}T12:00:00Z`);
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const mine = d.rows.filter((r) => r.user_id === u);
  if (!mine.length && d.rows.length) return { hidden: true };
  return { days: Array.from({ length: n }, (_, i) => {
    const day = new Date(start + i * 864e5).toISOString().slice(0, 10);
    const r = mine.find((x) => String(x.day).slice(0, 10) === day);
    const mark = day > today ? 'future' : day === today ? 'today'
      : r && (r.kept === true || (r.measure !== 'manual' && Number(r.value) > 0)) ? 'success' : 'missed';
    return { day, mark, r };
  }) };
}
function dayLine(c, x) {
  const when = new Date(`${x.day}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  if (x.mark === 'future') return `${when}: Still to come.`;
  const r = x.r, m = realMeasure(c);
  let t;
  if (!r || r.value == null || r.measure === 'manual') {
    t = r && r.kept === true ? 'Earned the point.' : x.mark === 'today' ? 'Nothing counted yet.' : r && r.kept === false ? 'Missed.' : 'No steps or activity shown for this day.';
  } else {
    t = m === 'distance' ? measureText('distance', r.value) : m === 'active_minutes' ? `${num(r.value)} active minutes` : m === 'floors' ? `${num(r.value)} floors` : `${num(r.value)} steps`;
    if (x.mark === 'today') t += ' so far';
  }
  return `${when}: ${t}`;
}
const DAY_ICON_UNUSED = { success: '<path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  missed: '<path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  today: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' };
const LABEL = { success: 'counted', missed: 'nothing counted', today: 'today', future: 'still to come' };
// Each person's number for every day, on their row (Ethan 12-19 2:44 PM: "everybody's steps every day").
const shortNum = (v, m) => {
  const n = Number(v) || 0;
  if (m === 'distance') return measureText('distance', n).replace(' mi', '');
  return n >= 10000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(Math.floor(n / 100) / 10).toFixed(1).replace(/\.0$/, '')}k` : `${Math.round(n)}`;
};
function daySquares(c, u) {
  const dm = dayMarks(c, u);
  if (!dm) return '';
  if (dm.hidden) return '<div class="dq-wrap"><span class="dq-private">Keeps their days private</span></div>';
  const m = realMeasure(c);
  const pick = S.dayPick && S.dayPick[c.id];
  const sel = pick && pick.u === u ? pick.i : -1;
  const cell = (x) => {
    if (x.mark === 'future') return '–';
    const r = x.r;
    if (r && r.value != null && r.measure !== 'manual') return shortNum(r.value, m);
    if (r && r.kept === true) return '✓';
    return x.mark === 'today' ? '–' : '0';
  };
  const wk = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  return `<div class="dq-wrap"><div class="dq">${dm.days.map((x, i) => `<button type="button" class="dq-day${sel === i ? ' on' : ''}" data-act="day-pick" data-ch="${esc(c.id)}" data-u="${esc(u)}" data-i="${i}" aria-label="${esc(dayLine(c, x))}" aria-pressed="${sel === i}">
      <span class="dq-box dq-${x.mark}">${esc(cell(x))}</span><span class="dq-n">${esc(wk(x.day))}</span></button>`).join('')}</div>
    ${sel >= 0 && dm.days[sel] ? `<p class="dq-line" role="status">${esc(dayLine(c, dm.days[sel]))}</p>` : ''}</div>`;
}

// Smack Talk words, the app's own (ChallengeChat.swift ChatWords).
const JABS = { bring_it: 'Bring it on! 💪', catch_me: 'Catch me if you can 🏃', coming_for_you: "I'm coming for you 👀", too_easy: 'Too easy 😎',
  watch_out: "Watch out, I'm right behind you 🔥", on_fire: "I'm on fire today 🔥", not_over: "It's not over yet ⏳", respect: 'Respect. Nice work 👏' };
const JAB_ORDER = ['bring_it', 'catch_me', 'coming_for_you', 'too_easy', 'watch_out', 'on_fire', 'not_over', 'respect'];
const REACTIONS = { heart: '❤️', thumb: '👍', fire: '🔥', laugh: '😂', strong: '💪', popcorn: '🍿', eyes: '👀', goat: '🐐', skull: '💀', clown: '🤡', nap: '😴' };
const REACTION_ORDER = ['heart', 'thumb', 'fire', 'laugh', 'strong', 'popcorn', 'eyes', 'goat', 'skull', 'clown', 'nap'];
const CHAT_PROBLEMS = { closed: 'This chat closed when the challenge moved to History.', too_long: 'Keep it to 300 characters.',
  link_not_allowed: "Links can't be shared in challenge chat.", word_not_allowed: "That message can't be sent. Try different words.",
  rate_limited: 'Slow down a little.', empty: 'Type something first.', child_text_not_allowed: 'Use the jabs and reactions.',
  not_found: "That message isn't available any more.", no_connections_here: 'None of your Connections are in this Challenge yet.' };
const cleanStake = (t) => { t = String(t || '').trim(); return t ? (/[.!]$/.test(t) ? t.slice(0, -1) : t) : ''; };
function chatEvent(l, prev, me, prize) {
  const who = (p) => (p.user_id === me ? 'You' : p.name || 'Someone');
  const list = (ps) => { const n = ps.map(who); return n.length === 2 ? `${n[0]} and ${n[1]}` : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`; };
  const ps = l.people || [], p = cleanStake(prize);
  const line = p ? ` Up for grabs: ${p}.` : '', stakes = p ? ` Winner gets: ${p}.` : '';
  switch (l.event) {
    case 'halfway': return (!ps.length ? 'Halfway there! 🏁' : ps.length === 1 ? `Halfway there! 🏁 ${ps[0].user_id === me ? 'You lead.' : `${who(ps[0])} leads.`}` : `Halfway there! 🏁 ${list(ps)} are tied.`) + line;
    case 'final_day': return 'Final day! Make it count. ⏳' + stakes;
    case 'lead': {
      if (!ps.length) return '';
      if (ps.length > 1) return `${list(ps)} are tied for the lead. 🤝` + line;
      const again = prev && prev.event === 'lead' && JSON.stringify(prev.people) === JSON.stringify(ps);
      return (ps[0].user_id === me ? "You're in the lead! 👑" : again ? `${who(ps[0])} is back in front. 👑` : `${who(ps[0])} takes the lead. 👑`) + line;
    }
    case 'won': {
      if (!ps.length) return '';
      const mine = ps.length === 1 && ps[0].user_id === me;
      const head = ps.length === 1 ? `🏆 ${who(ps[0])} won!` : `🏆 ${list(ps)} share the win!`;
      return head + (p ? (mine ? ` You get: ${p}.` : ` Winner gets: ${p}.`) + ' Brag away.' : ' Bragging rights. Brag away.');
    }
    case 'stakes_on': return p ? "It's on! 🔥" + (prev && prev.event === 'rematch' ? '' : stakes) + ' May the best one win.' : '';
    case 'rematch': return !ps.length ? 'Rematch! 🔁 Fresh start, everyone.' : ps.length === 1
      ? (ps[0].user_id === me ? 'Rematch! 🔁 You won last time. Can you do it again?' : `Rematch! 🔁 ${who(ps[0])} won last time. Time for a comeback.`)
      : `Rematch! 🔁 ${list(ps)} shared the win last time. Who takes it this time?`;
    default: return '';
  }
}
const chatTime = (t) => { const d = new Date(t); if (isNaN(d)) return ''; const today = d.toDateString() === new Date().toDateString();
  return today ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
function chatBlock(c) {
  const k = S.chat[c.id];
  if (!k) return '';
  if (k.hidden) return k.why ? `<div class="st-chat st-wait">Smack Talk couldn't load here (${esc(String(k.why).slice(0, 80))}). It still works in the app.</div>` : '';
  if (k.loading && !k.sum) return '';
  const unread = Number((k.sum || {}).unread) || 0;
  const btn = `<button type="button" class="btn st-toggle" data-act="chat-open" data-ch="${esc(c.id)}" aria-expanded="${!!k.open}"><span aria-hidden="true">💬</span> ${k.open ? 'Close Smack Talk' : 'Smack Talk'}${!k.open && unread ? ` · ${unread} new` : ''}</button>`;
  if (!k.open) return `<div class="st-bar">${btn}</div>`;
  const sum = k.sum || {}, me = (S.overview.me || {}).user_id;
  const lines = k.lines || [];
  const shown = lines.map((l, i) => {
    if (l.kind === 'event') { const t = chatEvent(l, lines[i - 1], me, c.prize); return t ? `<div class="st-event">${esc(t)}</div>` : ''; }
    const mine = l.mine || (me && l.user_id === me);
    const body = l.kind === 'jab' ? JABS[l.jab] || '👊' : l.text || '';
    const mp = l.kind === 'media' && l.media && l.media.path, murl = mp ? (S.chatMedia || {})[mp] : null;
    const w = l.media && Number(l.media.width), h = l.media && Number(l.media.height);
    const ratio = w > 0 && h > 0 ? Math.min(Math.max(w / h, 0.4), 2.5) : 1;
    const reacts = REACTION_ORDER.filter((r) => (l.reactions || {})[r] > 0).map((r) => `<button type="button" class="st-r${l.my_reaction === r ? ' on' : ''}" data-act="chat-react" data-ch="${esc(c.id)}" data-msg="${esc(l.id)}" data-r="${r}" aria-label="${r}">${REACTIONS[r]} ${l.reactions[r]}</button>`).join('');
    const picking = k.picker === l.id;
    return `<div class="st-msg${mine ? ' mine' : ''}"><div class="st-meta"><span class="face st-face">${faceIn(l.user_id || (mine ? me : null), mine ? 'You' : l.name || '?')}</span>${esc(mine ? 'You' : l.name || 'Someone')} · ${esc(chatTime(l.created_at))}</div>
      ${l.kind === 'media' ? `<div class="st-media" style="aspect-ratio:${ratio}">${murl ? `<a href="${esc(murl)}" target="_blank" rel="noopener"><img src="${esc(murl)}" alt="${l.media && l.media.type === 'gif' ? 'GIF' : 'Photo'} from ${esc(mine ? 'you' : l.name || 'someone')}" loading="lazy"></a>` : murl === '' ? `<span>${l.media && l.media.type === 'gif' ? 'GIF' : 'Photo'} couldn't load</span>` : ''}</div>` : `<div class="st-bubble${l.kind === 'jab' ? ' jab' : ''}">${esc(body)}</div>`}
      <div class="st-reacts">${reacts}${sum.open ? `<button type="button" class="st-add" data-act="chat-pick" data-ch="${esc(c.id)}" data-msg="${esc(l.id)}" aria-label="React">${picking ? '×' : '+'}</button>` : ''}</div>
      ${picking ? `<div class="st-picker">${(sum.reaction_keys && sum.reaction_keys.length ? REACTION_ORDER.filter((r) => sum.reaction_keys.includes(r)) : REACTION_ORDER).map((r) => `<button type="button" class="st-pick${l.my_reaction === r ? ' on' : ''}" data-act="chat-react" data-ch="${esc(c.id)}" data-msg="${esc(l.id)}" data-r="${r}" aria-label="${r}">${REACTIONS[r]}</button>`).join('')}</div>` : ''}</div>`;
  }).join('');
  const nobody = sum.audience === 'connections' && sum.conversation === false;
  const jabs = (sum.jab_keys && sum.jab_keys.length ? JAB_ORDER.filter((j) => sum.jab_keys.includes(j)) : JAB_ORDER);
  const compose = !sum.open ? '<p class="st-note">This chat closed when the challenge moved to History.</p>'
    : nobody ? `<p class="st-note">${esc(CHAT_PROBLEMS.no_connections_here)}</p>`
    : `<div class="st-jabs">${jabs.map((j) => `<button type="button" class="st-jab" data-act="chat-jab" data-ch="${esc(c.id)}" data-jab="${j}"${k.sending ? ' disabled' : ''}>${esc(JABS[j])}</button>`).join('')}</div>
      ${sum.can_type ? `<form class="st-form" data-chat-form="${esc(c.id)}"><input class="input st-input" data-chat-input="${esc(c.id)}" maxlength="300" placeholder="Say something…" value="${esc(k.draft || '')}" aria-label="Message">
        <button type="submit" class="btn btn-primary st-send"${k.sending ? ' disabled' : ''}>Send</button></form>` : ''}`;
  return `<div class="st-bar">${btn}</div><div class="st-chat">
    <div class="st-lines" data-chat-lines>${shown || '<p class="st-empty">No smack talk yet. Start it off.</p>'}</div>
    ${k.problem ? `<p class="st-problem" role="alert">${esc(k.problem)}</p>` : ''}${compose}</div>`;
}

// The personal Challenges page (Ethan 12-19 10:58 AM: "we should have all the challenges in here"): invitations to answer,
// every running Challenge with its full standings, What's at Stake owed and won, Rivalry History, and finished Challenges.
const challengeUrl = (id) => withDemo(`./?section=challenges&ch=${encodeURIComponent(id)}`);
// One Challenge, opened from its card: the card with everyone's standings and Smack Talk, then every day of the Challenge
// with each person's number (or kept / missed for a Challenge you check off).
function challengeDetail(c) {
  const back = `<a class="ch-back" href="${esc(hubUrl('friends'))}">‹ Friends &amp; Family</a>`;
  if (!c) return `${back}${pageHead('Challenge', '')}<section class="glass card"><p>This Challenge isn't in your list any more.</p></section>`;
  // When results lock (Ethan 12-23 3:13 PM): late syncs count until 7 PM the day after a Challenge ends.
  const fin = '<p class="ch-final">Final results at 7 PM the day after it ends. Make sure your devices sync by then.</p>';
  return `${back}${pageHead(c.title, leftWords(c))}<div class="ch-detail">${challengeCard(c)}${fin}${daysBlock(c)}</div>`;
}
function daysBlock(c) {
  const d = S.days[c.id] || { loading: true };
  const head = '<div class="sec-head"><h2 class="sec-title">Day by day</h2></div>';
  if (d.loading) return `<section class="ch-sec">${head}<p class="ch-wait">Loading…</p></section>`;
  if (d.failed) return `<section class="ch-sec">${head}<p class="ch-wait">The days couldn't load. Refresh to try again.</p></section>`;
  const n = Math.max(1, Number(c.days) || 7);
  const start = c.starts_on ? Date.parse(`${c.starts_on}T12:00:00Z`) : null;
  const dates = Array.from({ length: n }, (_, i) => (start ? new Date(start + i * 864e5).toISOString().slice(0, 10) : null));
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const me = (S.overview.me || {}).user_id;
  const st = (S.standings[c.id] || {}).rows || [];
  const people = st.map((r) => r.user_id);
  for (const r of d.rows) if (!people.includes(r.user_id)) people.push(r.user_id);
  if (!people.length) return `<section class="ch-sec">${head}<p class="ch-wait">No days recorded yet.</p></section>`;
  const byKey = new Map(d.rows.map((r) => [`${r.user_id}|${String(r.day).slice(0, 10)}`, r]));
  const m = realMeasure(c);
  const unit = m === 'distance' ? 'distance' : m === 'floors' ? 'floors' : null;
  // Spiced up (Ethan 12-21 8:25 PM): place and total, each day's best in gold, a small bar under every number, days to come faded.
  const valOf = (u, dt) => { const r = byKey.get(`${u}|${dt}`); return r && r.value != null && r.measure !== 'manual' ? Number(r.value) || 0 : null; };
  const dayMax = dates.map((dt) => Math.max(0, ...people.map((u) => valOf(u, dt) ?? 0)));
  const fmtV = (v) => (unit === 'distance' ? measureText('distance', v).replace(' mi', '') : num(v));
  const cell = (r, day, i) => {
    if (day && day > today) return '<td class="dd-future"></td>';
    if (!r) return '<td class="dd-none">·</td>';
    if (r.value != null && r.measure !== 'manual') {
      const v = Number(r.value) || 0, top = v > 0 && v === dayMax[i];
      return `<td class="${top ? 'dd-top' : ''}"><span class="dd-v">${fmtV(v)}</span><i class="dd-bar"><b style="width:${dayMax[i] ? Math.max(3, (v / dayMax[i]) * 100).toFixed(0) : 0}%"></b></i></td>`;
    }
    return r.kept ? '<td class="dd-kept" aria-label="Kept">✓</td>' : '<td class="dd-missed" aria-label="Missed">✗</td>';
  };
  const cols = dates.map((dt, i) => `<th scope="col" class="${dt === today ? 'dd-today' : dt && dt > today ? 'dd-later' : ''}"><span>Day ${i + 1}</span>${dt ? `<small>${esc(new Date(`${dt}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }))}</small>` : ''}</th>`).join('');
  const stOf = new Map(st.map((r) => [r.user_id, r]));
  const tidy = (n) => (n === n.toUpperCase() && n.length > 1 ? n.charAt(0) + n.slice(1).toLowerCase() : n);
  const firsts = people.map((u) => tidy(nameOf(u)));
  const conn = (u) => ((S.overview || {}).connections || []).find((x) => x.user_id === u) || {};
  const label = (u, i) => (firsts[i] !== 'You' && firsts.filter((x) => x === firsts[i]).length > 1 && conn(u).last_name ? `${firsts[i]} ${String(conn(u).last_name).charAt(0)}.` : firsts[i]);
  const rows = people.map((u, i) => {
    const nm = label(u, i), r0 = stOf.get(u) || {};
    const lead = `<th scope="row"><span class="dd-name"><span class="dd-place">${r0.place ? (r0.place <= 3 ? ['🥇', '🥈', '🥉'][r0.place - 1] : `<small>${ord(r0.place)}</small>`) : ''}</span>${esc(nm)}<span class="face nm-face">${faceIn(u, nm)}</span></span></th>`;
    const tot = `<td class="dd-total">${r0.total != null ? fmtV(Number(r0.total) || 0) : ''}</td>`;
    if (!d.rows.some((r) => r.user_id === u)) return `<tr class="${u === me ? 'mine' : ''}">${lead}${tot}<td class="dd-private" colspan="${n}">Not shared</td></tr>`;
    return `<tr class="${u === me ? 'mine' : ''}">${lead}${tot}${dates.map((dt, k) => cell(byKey.get(`${u}|${dt}`), dt, k)).join('')}</tr>`;
  }).join('');
  const mine = stOf.get(me), ahead = mine && st.find((r) => r.place === mine.place - 1);
  const unitW = unit === 'distance' ? 'mi' : unit === 'floors' ? 'floors' : m === 'active_minutes' ? 'active minutes' : 'steps';
  const summary = mine && mine.place ? `<p class="dd-sum"><b>You're ${ord(mine.place)} of ${st.length}</b> · ${fmtV(Number(mine.total) || 0)} ${unitW}${ahead ? ` · ${fmtV((Number(ahead.total) || 0) - (Number(mine.total) || 0))} behind ${esc(tidy(nameOf(ahead.user_id)))}` : mine.place === 1 && st[1] ? ` · ${fmtV((Number(mine.total) || 0) - (Number(st[1].total) || 0))} ahead of ${esc(tidy(nameOf(st[1].user_id)))}` : ''}</p>` : '';
  const what = unit === 'distance' ? 'Miles each day' : m === 'active_minutes' ? 'Active minutes each day' : unit === 'floors' ? 'Floors each day' : (d.rows.some((r) => r.measure === 'manual') ? 'Kept (✓) or missed (✗) each day' : 'Steps each day');
  return `<section class="ch-sec">${head}<p class="dd-note">${what}. Each day's best is in gold. People who keep their progress private aren't shown.</p>
    ${summary}<div class="glass card dd-wrap"><table class="dd"><thead><tr><th scope="col" class="dd-who">Who</th><th scope="col" class="dd-total-h"><span>Total</span></th>${cols}</tr></thead><tbody>${rows}</tbody></table></div></section>`;
}
function challengesPage() {
  const o = S.overview || {};
  const all = o.challenges || [];
  const invites = all.filter(invitedTo);
  const running = all.filter((c) => !invitedTo(c) && c.status !== 'declined');
  const h = S.past || {};
  const wait = !S.past ? '<p class="ch-wait">Loading…</p>' : '';
  const sec = (id, title, note, body) => `<section class="ch-sec" aria-labelledby="${id}"><div class="sec-head"><h2 class="sec-title" id="${id}">${title}</h2>${note ? `<span class="sec-note">${note}</span>` : ''}</div>${body}</section>`;
  const empty = (pic, t, x) => `<div class="mc-card empty">${art(pic, 'empty-art')}<p class="empty-title">${t}</p>${x ? `<p class="empty-text">${x}</p>` : ''}</div>`;
  const owedAll = (h.owed || []).filter((x) => x && x.stake).sort((x, y) => (x.done_at ? 1 : 0) - (y.done_at ? 1 : 0));
  const owed = S.allStakes ? owedAll : owedAll.slice(0, 8);
  const rivals = (h.rivals || []).filter((r) => r && r.user_id);
  const past = (h.past || []).filter((r) => r && r.title);
  const OUT = { finished: 'Finished', ended_early: 'Ended early', cancelled: 'Cancelled' };
  return `${pageHead('Challenges', 'Every Challenge you\'re in, what\'s at stake, and your record with each person.')}
    ${S.note ? `<section class="glass card error-card" role="alert"><p>${esc(S.note)}</p></section>` : ''}
    ${invites.length ? sec('ch-inv', 'Invitations', `${invites.length}`, `<div class="mc-grid">${invites.map(challengeCard).join('')}</div>`) : ''}
    ${sec('ch-run', 'Going now', running.length ? `${running.length}` : '', running.length ? `<div class="mc-grid">${running.map(challengeCard).join('')}</div>`
      : empty('challenge-steps', 'No Challenges going right now', 'Start one in the InneRISE app.'))}
    ${sec('ch-stake', "What's at Stake", '', wait || (owed.length ? `<div class="glass card ch-list">${owed.map((x) => `<div class="ch-row">${art('rewards-my-rewards', 'ch-art')}
      <div class="ch-text"><div class="ch-name">${esc(x.stake)}</div><div class="ch-sub">${esc([stakeWho(x), x.title].filter(Boolean).join(' · '))}</div></div>
      <span class="ch-state${x.done_at ? ' done' : ''}">${x.done_at ? 'Done' : 'Open'}</span></div>`).join('')}${owedAll.length > owed.length ? `<button type="button" class="ch-more" data-act="stakes-all">Show all ${owedAll.length}</button>` : ''}</div>`
      : empty('rewards-my-rewards', 'Nothing owed or won yet', 'When a Challenge with a stake ends, it shows here.')))}
    ${sec('ch-riv', 'Rivalry History', '', wait || (rivals.length ? `<div class="glass card ch-list">${rivals.map((r) => {
      const st = r.streak && r.streak.count ? (r.streak.who === 'me' ? `You've won ${r.streak.count} in a row` : `${esc(r.name)} has won ${r.streak.count} in a row`) : '';
      return `<div class="ch-row"><span class="face">${faceIn(r.user_id || r.rival_id || r.other_id, r.name)}</span>
        <div class="ch-text"><div class="ch-name">You vs ${esc(r.name || 'Someone')}</div><div class="ch-sub">${esc(`${r.together || 0} together`)}${st ? ` · ${st}` : ''}</div></div>
        <div class="ch-score"><b>${num(r.my_wins || 0)}</b><span>–</span><b>${num(r.their_wins || 0)}</b>${r.ties ? `<small>${num(r.ties)} tied</small>` : ''}</div></div>`;
    }).join('')}</div>` : empty('people-contacts', 'No rivalries yet', 'Finish a Challenge with someone and your record shows here.')))}
    ${sec('ch-past', 'Finished', past.length ? `${past.length}` : '', wait || (past.length ? `<div class="glass card ch-list">${past.map((r) => `<div class="ch-row">${art('challenge-steps', 'ch-art')}
      <div class="ch-text"><div class="ch-name">${esc(r.title)}</div><div class="ch-sub">${esc([OUT[r.outcome] || 'Finished', r.ends_on ? dateWord(r.ends_on) : null, r.people ? `${r.people} people` : null, r.winners ? `Won by ${r.winners}` : null].filter(Boolean).join(' · '))}</div></div>
      ${r.my_place ? `<span class="ch-place">${place(r.my_place)}</span>` : ''}</div>`).join('')}</div>` : empty('challenge-steps', 'No finished Challenges yet', '')))}`;
}

// The app's progress ring: several colours, never one, with the adventure's own picture inside.
function progressRing(pct, pic, size = 132) {
  const r = 44, C = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct));
  return `<div class="pring" style="--s:${size}px" role="img" aria-label="${p.toFixed(1)}% done">
    <svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="pr${size}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFE08A"/><stop offset=".35" stop-color="#9FF0C8"/><stop offset=".7" stop-color="#35C48D"/><stop offset="1" stop-color="#52D6CF"/></linearGradient></defs>
      <circle cx="50" cy="50" r="${r}" class="pring-track"/>
      <circle cx="50" cy="50" r="${r}" class="pring-fill" stroke="url(#pr${size})" stroke-dasharray="${(C * p / 100).toFixed(2)} ${C.toFixed(2)}"/></svg>
    ${art(pic, 'pring-art')}</div>`;
}

const advPct = (r) => {
  const target = Number(r.template.target) || 0;
  return target ? Math.min(100, (Math.min(Number(r.total) || 0, target) / target) * 100) : 0;
};
const nextStop = (r) => {
  const t = r.template;
  const total = Number(r.total) || 0;
  const reached = new Set((r.reached || []).map((x) => x.name));
  return (t.stops || []).find((x) => !reached.has(x.name) && Number(x.at) > total);
};

// While you were away (Ethan, 12-17 3:09 PM: "make people look forward to returning because of what they've accomplished while
// they were away"). Only the account's own numbers, compared with what this browser showed last time (kept in this browser,
// nothing saved on the server). Nothing is made up: no last look means only what's coming up, from real progress.
// Colours carry meaning: green progress, gold winning, purple a special moment, orange something to act on, blue calm news.
const ord = (n) => { const v = n % 100; return `${n}${v >= 11 && v <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')}`; };
const lookKey = () => `innerise.me.seen.${(S.user || {}).id || 'demo'}`;
let PREV;
let lookSaved = false;
function previousLook(running) {
  if (PREV !== undefined) return PREV;
  try { PREV = JSON.parse(localStorage.getItem(lookKey()) || 'null'); } catch { PREV = null; }
  // The demo's made-up account gets a made-up last visit two days ago, so the sample shows what this looks like.
  if (DEMO && !PREV) {
    PREV = { at: Date.now() - 2 * 864e5, invites: 0, place: running[0] ? { [running[0].id]: 3 } : {},
      adv: { a1: { total: 1092 * MI, reached: [] }, a2: { total: 2600, reached: ['Base Camp', 'Camp 1', 'Camp 2'] } } };
  }
  return PREV;
}
function sinceWords(at) {
  const h = (Date.now() - at) / 36e5;
  if (h < 1) return 'Since earlier today';
  if (h < 20) return `Since ${Math.round(h)} ${Math.round(h) === 1 ? 'hour' : 'hours'} ago`;
  if (h < 36) return 'Since yesterday';
  if (h < 24 * 6) return `Since ${new Date(at).toLocaleDateString('en-US', { weekday: 'long' })}`;
  return `Since ${new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
}
// One adventure can be run several times (three Appalachian Trail races with different people): Home groups them by
// adventure and links to just those (Ethan 12-18 2:14 PM). Paused ones are left off Home's highlights.
const advTid = (r) => r.template_id || (r.template && r.template.id) || r.id;
const isPaused = (r) => r.my_state === 'paused' || r.status === 'paused';
const advUrl = (tid) => withDemo(`./?section=adventures&adv=${encodeURIComponent(tid)}`);
function byAdventure(runs) {
  const m = new Map();
  for (const r of runs) { const k = advTid(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
  return [...m.values()];
}

function awayStrip(running, invites, advs, me) {
  const prev = previousLook(running);
  const placeOf = (c) => { const row = ((S.standings[c.id] || {}).rows || []).find((r) => r.user_id === me); return row ? row.place : null; };
  const items = [];
  if (prev) {
    for (const r of advs) {
      const was = (prev.adv || {})[r.id];
      if (!was) continue;
      const short = r.template.title.replace(/:.*$/, '');
      const gained = (Number(r.total) || 0) - (Number(was.total) || 0);
      for (const st of (r.reached || []).filter((x) => !(was.reached || []).includes(x.name))) {
        items.push({ key: `adv:${advTid(r)}`, tier: 3, href: advUrl(advTid(r)), hue: 'purple', pic: adventureArt(r.template), big: `You reached ${st.name}`, sub: short });
      }
      if (gained > 0) items.push({ key: `adv:${advTid(r)}`, tier: 2, rank: gained, href: advUrl(advTid(r)), hue: 'green', pic: adventureArt(r.template), big: `+${measureText(r.template.measure, gained)}`, sub: `on ${short}` });
    }
    for (const c of running) {
      const was = (prev.place || {})[c.id], now = placeOf(c);
      if (!was || !now || was === now) continue;
      items.push(now < was
        ? { key: `ch:${c.id}`, href: challengeUrl(c.id), hue: 'gold', pic: challengeArt(c), big: now === 1 ? 'You took the lead' : `Up to ${ord(now)}`, sub: c.title }
        : { key: `ch:${c.id}`, href: challengeUrl(c.id), hue: 'blue', pic: challengeArt(c), big: `Now ${ord(now)}`, sub: `${c.title} · ${leftWords(c)}` });
    }
    if (invites.length > (prev.invites || 0)) {
      const n = invites.length - (prev.invites || 0);
      items.push({ key: 'invites', href: sectionUrl('challenges'), hue: 'orange', pic: 'nav-rewards', big: n === 1 ? 'New invitation' : `${n} new invitations`, sub: 'Accept or decline here' });
    }
  }
  // Coming up: the next stop on each adventure, from real progress.
  for (const r of advs) {
    const st = nextStop(r);
    if (!st) continue;
    const left = Number(st.at) - (Number(r.total) || 0);
    if (left > 0 && left <= 0.2 * (Number(r.template.target) || Infinity)) {
      items.push({ key: `adv:${advTid(r)}`, tier: 1, rank: -left, href: advUrl(advTid(r)), hue: 'orange', pic: adventureArt(r.template), big: `${measureText(r.template.measure, left)} to ${st.name}`, sub: r.template.title.replace(/:.*$/, '') });
    }
  }
  // Remember what Home shows now, once everything has loaded, for the next visit.
  const settled = S.adventures && running.every((c) => S.standings[c.id] && !S.standings[c.id].loading);
  if (settled && !lookSaved && !DEMO) {
    lookSaved = true;
    const adv = {};
    for (const r of advs) adv[r.id] = { total: Number(r.total) || 0, reached: (r.reached || []).map((x) => x.name) };
    const place = {};
    for (const c of running) { const p = placeOf(c); if (p) place[c.id] = p; }
    try { localStorage.setItem(lookKey(), JSON.stringify({ at: Date.now(), adv, place, invites: invites.length })); } catch { /* private mode */ }
  }
  // One tile per adventure (and per Challenge): a stop reached beats miles gained, which beats the next stop;
  // across several races of one adventure the biggest gain or the closest stop wins. The tile opens all its races.
  const seen = new Map();
  const better = (x, had) => (x.tier || 0) !== (had.tier || 0) ? (x.tier || 0) > (had.tier || 0) : (x.rank || 0) > (had.rank || 0);
  for (const x of items) {
    const had = seen.get(x.key);
    if (!had || better(x, had)) seen.set(x.key, x);
  }
  const shown = [...seen.values()];
  if (!shown.length) return '';
  return `<section class="away" aria-labelledby="me-away">
    <div class="sec-head"><h2 class="sec-title" id="me-away">${esc(prev ? sinceWords(prev.at) : 'Coming up')}</h2></div>
    <div class="away-grid">${shown.slice(0, 6).map((x) => `<a class="away-tile hue-${x.hue}" href="${esc(x.href)}">${art(x.pic, 'away-art')}
      <div class="away-text"><div class="away-big">${esc(x.big)}</div><div class="away-sub">${esc(x.sub)}</div></div></a>`).join('')}</div>
  </section>`;
}

// "Some steps are being checked" (Ethan 12-23 2:29 PM): the same note the phones show, from the server's own list.
function loadStepChecks() {
  if (DEMO || S.stepChecksAsked || !rpc.myStepChecks) return;
  S.stepChecksAsked = true;
  rpc.myStepChecks().then((r) => { S.stepChecks = ((r && r.days) || []).filter((d) => d && d.held > 0); if (S.stepChecks.length) render(); }).catch(() => {});
}
function stepChecksNote() {
  const days = S.stepChecks || []; if (!days.length) return '';
  const fmtDay = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const review = days.some((d) => d.state === 'review');
  return `<section class="glass card steps-check" role="status"><b>Some steps are being checked</b>
    <span>${days.map((d) => `${num(d.held)} steps from ${esc(fmtDay(d.day))}`).join(' · ')}. They count as soon as they're confirmed. Nothing else to do.${review ? ' A person will look at some of them.' : ''}</span></section>`;
}
function homePage() {
  loadStepChecks();
  const o = S.overview || {};
  const name = firstName();
  const challenges = o.challenges || [];
  const running = challenges.filter((c) => !invitedTo(c));
  const invites = challenges.filter(invitedTo);
  const people = (o.connections || []).filter((c) => c.status === 'accepted');
  const waiting = (o.connections || []).filter((c) => c.status === 'pending' && c.incoming);
  const advs = ((S.adventures || {}).mine || []).filter((r) => r.template && !r.completed_on && ['active', 'paused'].includes(r.status));
  const moving = advs.filter((r) => !isPaused(r));
  // The front page's highlight is Around the World when it's going (Ethan 12-18 2:14 PM); otherwise the furthest along.
  const lead = moving.find((r) => advTid(r) === 'around_the_world') || moving.slice().sort((a, b) => advPct(b) - advPct(a))[0];
  const stats = ((S.stats || {}).stats || []).filter((x) => x.current && x.key !== 'blood_pressure_diastolic');
  const me = (o.me || {}).user_id;
  const firsts = running.filter((c) => ((S.standings[c.id] || {}).rows || []).some((r) => r.user_id === me && r.place === 1)).length;
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const hero = `<section class="hero-card">
    <div class="hero-text">
      <div class="hero-date">${esc(today)}</div>
      <h1 class="hero-title">${esc(name ? `Hi, ${name}` : 'My InneRISE')}</h1>
      <div class="hero-chips">
        <span class="hero-chip">${art('challenge-steps', 'chip-art')}<b>${running.length}</b> ${running.length === 1 ? 'Challenge' : 'Challenges'} going</span>
        ${firsts ? `<span class="hero-chip gold">${CROWN}<b>${firsts}</b> in the lead</span>` : ''}
        ${invites.length ? `<span class="hero-chip">${art('nav-rewards', 'chip-art')}<b>${invites.length}</b> ${invites.length === 1 ? 'invitation' : 'invitations'}</span>` : ''}
        <span class="hero-chip">${art('adventure-around_the_world', 'chip-art')}<b>${byAdventure(moving).length}</b> ${byAdventure(moving).length === 1 ? 'adventure' : 'adventures'} going</span>
      </div>
    </div>
    ${lead ? `<a class="hero-adv" href="${esc(advUrl(advTid(lead)))}">${progressRing(advPct(lead), adventureArt(lead.template), 150)}
      <div class="hero-adv-text"><div class="hero-adv-name">${esc(lead.template.title.replace(/:.*$/, ''))}</div>
        <div class="hero-adv-pct">${advPct(lead).toFixed(1)}%</div>
        <div class="hero-adv-next">${nextStop(lead) ? `Next: ${esc(nextStop(lead).name)}` : esc(measureText(lead.template.measure, lead.total))}</div></div></a>` : ''}
  </section>`;

  const chSection = `<section class="home-ch" aria-labelledby="me-ch">
    <div class="sec-head"><h2 class="sec-title" id="me-ch">Challenges</h2><span class="sec-note">${challenges.length ? `${challenges.length} in all` : ''}</span></div>
    ${challenges.length ? `<div class="mc-grid">${[...running, ...invites].map(challengeCard).join('')}</div>`
    : `<div class="mc-card empty">${art('category-personal-growth', 'empty-art')}<p class="empty-title">No Challenges right now</p><p class="empty-text">Start one in the InneRISE app.</p></div>`}
  </section>`;

  // Around the World globe card, next to Virtual Adventures (Ethan 12-18 2:36 PM): a big globe picture, not stretched.
  const atw = advs.filter((r) => advTid(r) === 'around_the_world').sort((a, b) => advPct(b) - advPct(a))[0];
  const globeCard = `<section class="globe-block" aria-labelledby="me-gl"><div class="sec-head"><h2 class="sec-title" id="me-gl">Around the World</h2>${atw ? `<a class="side-link" href="${esc(advUrl('around_the_world'))}">Details</a>` : ''}</div>
    <div class="globe-card">
      <picture class="globe-pic"><source srcset="../assets/img/globe/globe-thumb-600-clear.webp 600w, ../assets/img/globe/globe-thumb-1200-clear.webp 1200w" sizes="220px" type="image/webp"><img src="../assets/app-art/adventure-around_the_world.webp" alt="" width="240" height="240" loading="lazy" onerror="this.parentNode.querySelector('source')&&this.parentNode.querySelector('source').remove()"></picture>
      <div class="globe-text">${atw ? `<div class="globe-pct">${advPct(atw).toFixed(1)}%</div>
        <div class="track"><span style="width:${advPct(atw).toFixed(2)}%"></span></div>
        <div class="globe-sub">${esc(measureText(atw.template.measure, Math.min(Number(atw.total) || 0, Number(atw.template.target) || Infinity)))}${isPaused(atw) ? ' · PAUSED' : ''}</div>
        ${nextStop(atw) ? `<div class="globe-sub">Next: ${esc(nextStop(atw).name)}</div>` : ''}
        ${atwZipBox()}
        <button type="button" class="btn globe-open" data-act="open-map" data-run="${esc(atw.id)}">Open globe</button>`
    : S.adventures && rpc.adventureStart && S.role !== 'child' ? `<p class="globe-sub">Walk, run or ride your way around the planet, starting from home.</p>
        ${atwZipBox()}
        ${(S.atwStart || {}).problem ? `<p class="form-error" role="alert">${esc(S.atwStart.problem)}</p>` : ''}
        <button type="button" class="btn globe-open" data-act="atw-start"${(S.atwStart || {}).busy ? ' disabled' : ''}>${(S.atwStart || {}).busy ? 'Starting…' : 'Start Around the World'}</button>`
    : `<p class="globe-sub">${S.adventures ? 'Start Around the World in the InneRISE app to see your trip on the globe.' : 'Loading…'}</p>`}</div>
    </div></section>`;

  const advCard = `<section class="side-block" aria-labelledby="me-va"><div class="sec-head"><h2 class="sec-title" id="me-va">Virtual Adventures</h2><a class="side-link" href="${esc(sectionUrl('adventures'))}">All</a></div><div class="side-card adv-side">
    ${advs.length ? byAdventure(advs).sort((a, b) => Number(a.every(isPaused)) - Number(b.every(isPaused))).slice(0, 4).map((g) => {
    const r = g.slice().sort((a, b) => advPct(b) - advPct(a))[0];
    const paused = g.every(isPaused);
    return `<a class="adv-mini${paused ? ' paused' : ''}" href="${esc(advUrl(advTid(r)))}">${art(adventureArt(r.template), 'adv-mini-art')}
      <div class="adv-mini-text"><div class="adv-mini-name">${esc(r.template.title.replace(/:.*$/, ''))}${paused ? ' <span class="adv-mini-tag">PAUSED</span>' : ''}</div>
        <div class="track"><span style="width:${advPct(r).toFixed(2)}%"></span></div>
        <div class="adv-mini-sub">${g.length > 1 ? `${g.length} races · best ${advPct(r).toFixed(1)}%` : `${esc(measureText(r.template.measure, Math.min(Number(r.total) || 0, Number(r.template.target) || Infinity)))} · ${advPct(r).toFixed(1)}%`}</div></div></a>`;
  }).join('')
    : `<p class="side-empty">${S.adventures ? (rpc.adventureStart && S.role !== 'child' ? `<a class="side-link" href="${esc(sectionUrl('adventures'))}&start=1">Start an adventure</a>` : 'Start one in the InneRISE app.') : 'Loading…'}</p>`}
  </div></section>`;

  const statCard = `<section class="side-block" aria-labelledby="me-st"><div class="sec-head"><h2 class="sec-title" id="me-st">My Stats</h2><a class="side-link" href="${esc(sectionUrl('stats'))}">All</a></div><div class="side-card stat-side">
    ${stats.length ? `<div class="stat-mini-grid">${stats.slice(0, 4).map((x) => `<a class="stat-mini" href="${esc(sectionUrl('stats'))}">${art(statArt(x.key), 'stat-mini-art')}
      <div class="stat-mini-value">${esc(statValue(x))}</div><div class="stat-mini-name">${esc(STAT[x.key] || x.key)}</div></a>`).join('')}</div>`
    : `<p class="side-empty">${S.stats ? 'Add stats in the InneRISE app: My Stats.' : 'Loading…'}</p>`}
  </div></section>`;

  const peopleCard = `<section class="side-block" aria-labelledby="me-cn"><div class="sec-head"><h2 class="sec-title" id="me-cn">Connections</h2><a class="side-link" href="${esc(sectionUrl('connections'))}">All</a></div><div class="side-card people-side">
    ${waiting.length ? `<p class="side-note"><a class="side-link" href="${esc(sectionUrl('connections'))}">${waiting.length === 1 ? '1 person wants to connect' : `${waiting.length} people want to connect`}</a></p>` : ''}
    ${people.length > 6 ? `<label class="people-search"><span class="sr-only">Search connections</span><input type="search" data-people-search placeholder="Search ${people.length} connections" autocomplete="off"></label>` : ''}
    ${people.length ? `<div class="people${people.length > 6 ? ' people-scroll' : ''}">${people.map((c) => `<div class="person" data-name="${esc(((c.first_name || '') + ' ' + (c.my_label || '')).toLowerCase())}"><span class="face">${esc((c.first_name || 'S').slice(0, 1))}</span>
      <span class="person-text"><b>${esc(seenName(c) || 'Someone')}</b>${c.my_label ? `<span>${esc(c.my_label)}</span>` : ''}</span></div>`).join('')}</div>`
    : `<p class="side-empty"><a class="side-link" href="${esc(sectionUrl('connections'))}">Find people</a></p>`}
  </div></section>`;

  // No business yet: one clear way to set one up for customers or members (commercial launch walkthrough, 2027-01-01).
  const biz = (S.orgs || []).length ? '' : `<section class="side-card cc-card biz-start"><div class="acct-head"><div><h3 class="cc-h">${hubArt('grid-organizations', 'cc-h-art')}Run Challenges for your business</h3>
      <p class="cc-sub">Restaurants, clubs, gyms and shops: set up Challenges, scavenger hunts and rewards for your customers or members.</p></div>
      <a class="btn" href="${esc(links().addBusiness)}" data-carry>Set up your business</a></div></section>`;
  // Members-only Challenges (MEMBERS_ONLY.sql, Ethan 01-01 16:29Z): join a club's or business's member list with the code it gave you.
  const memberCard = S.rosterOn ? `<section class="side-card cc-card member-join"><h3 class="cc-h">${hubArt('grid-organizations', 'cc-h-art')}Member code</h3>
      <p class="cc-sub">A club or business gave you a member code? Add it to see their members-only Challenges. They'll see your first name and username.</p>
      <form class="member-join-form" data-member-join><input class="input" name="code" maxlength="14" autocomplete="off" autocapitalize="characters" placeholder="Like J58T 87EA" aria-label="Member code">
        <button class="btn" type="submit">Add</button></form>
      ${(S.rosters || []).length ? `<ul class="member-lists">${S.rosters.map((m) => `<li>${esc((m.partner && m.partner.name) || 'A business')} <span class="muted">· ${m.status === 'member' ? 'Member' : 'Waiting for them to approve'}</span></li>`).join('')}</ul>` : ''}</section>` : '';
  return `${hero}${biz}${nyHome()}${stepChecksNote()}${awayStrip(running, invites, moving, me)}<div class="home-grid"><div class="home-col-main">${globeCard}${chSection}</div><div class="home-col-side">${advCard}${statCard}${peopleCard}${memberCard}</div></div>`;
}

const loadingCard = () => '<section class="glass card me-loading" role="status"><p class="muted">Loading…</p></section>';
const partError = () => `<section class="glass card error-card" role="alert"><p>${esc(S.partError)}</p>
  <button class="btn" data-act="retry-part">Try again</button></section>`;

// My Stats: the person's own numbers, as the app keeps them (my_stats_overview). Self-reported unless the app says otherwise.
const STAT = { weight: 'Weight', waist: 'Waist', chest: 'Chest', hips: 'Hips', arms: 'Arms', thighs: 'Thighs', body_fat: 'Body fat',
  muscle_mass: 'Lean mass', steps: 'Steps', distance: 'Distance', workouts: 'Workouts', active_minutes: 'Active minutes',
  run_distance: 'Running', run_time: 'Run time', ride_distance: 'Cycling', ride_time: 'Ride time',
  record_fastest_mile: 'Fastest mile', record_fastest_5k: 'Fastest 5K', record_longest_walk: 'Longest walk', record_longest_run: 'Longest run',
  record_longest_ride: 'Longest ride', record_most_steps: 'Most steps in a day', resting_heart_rate: 'Resting heart rate',
  blood_pressure_systolic: 'Blood pressure', blood_pressure_diastolic: 'Blood pressure (low)', sleep: 'Sleep', screen_time: 'Screen time',
  phone_free: 'Phone-free hours', reading_books: 'Reading', reading_pages: 'Reading (pages)', reading_minutes: 'Reading (minutes)' };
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

// The shown value of a stat (blood pressure as top/bottom).
function statValue(x) {
  const c = x.current;
  if (!c) return '—';
  if (x.key === 'blood_pressure_systolic') {
    const low = ((S.stats || {}).stats || []).find((y) => y.key === 'blood_pressure_diastolic');
    if (low && low.current) return `${Number(c.value)}/${Number(low.current.value)}`;
  }
  return amount(c.value, c.unit);
}
// How far toward the goal, 0 to 100, from where it started (down for weight, up for steps); null without a goal.
function goalPart(x) {
  const c = x.current;
  if (!c || !x.goal || x.goal.value == null) return null;
  const goal = Number(x.goal.value), now = Number(c.value);
  const from = x.start && x.start.value != null ? Number(x.start.value) : x.first ? Number(x.first.value) : null;
  if (from != null && from > goal) return Math.max(0, Math.min(100, ((from - now) / (from - goal)) * 100));
  return goal ? Math.max(0, Math.min(100, (now / goal) * 100)) : null;
}
const CAT_HUE = { weight: 'coral', body_measurements: 'coral', body_composition: 'coral', fitness: 'mint', performance: 'gold', health: 'sky', lifestyle: 'violet' };

// The app's 20 My Stats, in the app's groups and order (MyStatsData.swift StatKind, serverKey in MyStatsSync.swift).
const STAT_PICK = [['weight', ['weight']], ['body_measurements', ['waist', 'chest', 'hips', 'arms', 'thighs']],
  ['body_composition', ['body_fat', 'muscle_mass']], ['fitness', ['steps', 'distance', 'workouts', 'active_minutes']],
  ['performance', ['run_distance', 'ride_distance']], ['health', ['resting_heart_rate', 'blood_pressure_systolic', 'sleep']],
  ['lifestyle', ['screen_time', 'phone_free', 'reading_books']]];
const STAT_ORDER = STAT_PICK.flatMap(([, keys]) => keys);
async function statTrack(key, on) {
  S.statBusy = key; S.statProblem = null; render();
  try {
    for (const k of key === 'blood_pressure_systolic' ? [key, 'blood_pressure_diastolic'] : [key]) await rpc.myStatsTrack(k, on);
    S.stats = (await rpc.myStats()) || S.stats;
  } catch (e) { S.statProblem = "That didn't save. Try again in a moment."; }
  S.statBusy = null; render();
}
function statsPage() {
  const editing = !!S.statEdit;
  const head = `<header class="page-head"><div class="page-head-text"><h1 class="page-title">My Stats</h1>
    <p class="page-sub">Your numbers, the same ones you keep in the InneRISE app. Only you see them.</p></div>
    ${S.stats && !S.partError ? `<button type="button" class="btn stat-edit" data-act="stat-edit">${editing ? 'Done' : 'Edit'}</button>` : ''}</header>`;
  if (S.partError) return head + partError();
  if (!S.stats) return head + loadingCard();
  // Only the app's 20 (records and other keys the app doesn't show stay off, as in the app).
  const stats = (S.stats.stats || []).filter((x) => STAT_ORDER.includes(x.key));
  const on = new Set(stats.map((x) => x.key));
  const picker = editing ? `<section class="side-card stat-pick" aria-label="Choose your stats">
      <p class="stat-pick-sub">Tap the stats you want to see. Your choice is the same in the InneRISE app.</p>
      ${S.statProblem ? `<p class="stat-problem">${esc(S.statProblem)}</p>` : ''}
      ${STAT_PICK.map(([cat, keys]) => `<div class="stat-pick-group"><h2 class="group-title hue-${CAT_HUE[cat] || 'sky'}">${esc((STAT_GROUP.find((g) => g[0] === cat) || [, cat])[1])}</h2>
        <div class="stat-pick-row">${keys.map((k) => `<button type="button" class="stat-chip${on.has(k) ? ' is-on' : ''}" data-act="stat-toggle" data-key="${k}" aria-pressed="${on.has(k)}"${S.statBusy ? ' disabled' : ''}>
          ${art(statArt(k), 'chip-art')}<span>${esc(STAT[k] || k)}</span>${on.has(k) ? '<b aria-hidden="true">✓</b>' : ''}</button>`).join('')}</div></div>`).join('')}
    </section>` : '';
  if (!stats.length) {
    return `${head}${picker}${editing ? '' : `<section class="side-card empty-big">${art('stat-body-measurements', 'empty-art')}<p class="empty-title">No stats yet</p>
      <p class="empty-text">Tap Edit to choose the stats you want to follow.</p></section>`}`;
  }
  const tile = (x) => {
    const c = x.current;
    const part = goalPart(x);
    const hue = CAT_HUE[x.category] || 'sky';
    const lines = [];
    if (x.first && c && x.first.id !== c.id) lines.push(`Started at ${amount(x.first.value, x.first.unit)} · ${onDate(x.first.measured_at)}`);
    return `<article class="stat-tile hue-${hue}${c ? '' : ' is-empty'}">
      <div class="stat-top">${art(statArt(x.key), 'stat-art')}<div><div class="stat-kind hue-${hue}">${esc((STAT_GROUP.find((g) => g[0] === x.category) || [, ''])[1])}</div><div class="stat-name">${esc(STAT[x.key] || x.key)}</div></div></div>
      ${c ? `<div class="stat-value">${esc(statValue(x))}</div><div class="stat-when">Last entry ${esc(onDate(c.measured_at))}</div>` : '<div class="stat-when">No entries yet</div>'}
      ${part != null ? `<div class="track track-${hue}"><span style="width:${part.toFixed(1)}%"></span></div>
        <div class="stat-goal"><span>Goal ${esc(amount(x.goal.value, x.goal.unit))}</span><b>${Math.round(part)}%</b></div>` : ''}
      ${lines.map((l) => `<div class="stat-line">${esc(l)}</div>`).join('')}
    </article>`;
  };
  const rank = (k) => { const i = STAT_ORDER.indexOf(k); return i < 0 ? 99 : i; };
  const sorted = [...stats].sort((p, q) => rank(p.key) - rank(q.key));
  return head + picker + `<div class="stat-grid stat-grid-all">${sorted.map(tile).join('')}</div>`;
}

// Virtual Adventures: the person's own adventures (adventure_home's mine), progress in miles and feet.
const MI = 1609.344;
const FT = 0.3048;
// Same rounding as the app (Adventures.swift number()): progress (done, to go) rounds DOWN, fixed distances
// (a stop, the finish) round to nearest; 1 decimal under 1,000 mi with no trailing ".0", whole miles from 1,000.
function measureText(measure, v, progress = true) {
  const n = Number(v) || 0;
  if (measure === 'distance') {
    const mi = n / MI, cut = progress ? Math.floor : Math.round;
    const shown = mi >= 1000 ? cut(mi) : cut(mi * 10) / 10;
    return `${shown.toLocaleString('en-US', { maximumFractionDigits: 1 })} mi`;
  }
  if (measure === 'elevation') return `${Math.round(n / FT).toLocaleString('en-US')} ft`;
  return `${Math.round(n).toLocaleString('en-US')} ${measure === 'floors' ? 'floors' : 'steps'}`;
}
// The app's own maps, opened on demand (Ethan 12-18 9:11 AM): nothing of the map loads until "Open map" is tapped.
const hasMap = (r) => { const id = r.template_id || (r.template && r.template.id); return id === 'around_the_world' || !!MAP_PACKS[id]; };
// Pause / Resume on the website (Ethan 12-21 5:32 PM), the app's own ••• choices and words (AdventuresViews.swift options()).
// Around the World always counts, so it has neither. Resuming while another trail runs offers the app's switch.
function advState(r, paused) {
  const k = (S.advState || {})[r.id] || {};
  const sw = k.switchTo ? `<div class="adv-state-note">You're on ${esc(k.switchTo.title)}. Only one trail at a time.
      <button type="button" class="adv-switch" data-act="adv-switch" data-run="${esc(r.id)}"${k.busy ? ' disabled' : ''}>Pause ${esc(k.switchTo.title)} and resume this one</button></div>` : '';
  const sym = paused ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6L12.6 8z" fill="currentColor"/></svg>'
    : '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="3.2" width="2.6" height="9.6" rx=".8" fill="currentColor"/><rect x="9.4" y="3.2" width="2.6" height="9.6" rx=".8" fill="currentColor"/></svg>';
  // a small round symbol in the card's corner (Ethan 12-21 5:45 PM: no big button)
  const btn = `<button type="button" class="adv-pp" data-act="${paused ? 'adv-resume' : 'adv-pause'}" data-run="${esc(r.id)}"${k.busy ? ' disabled' : ''}
      aria-label="${paused ? 'Resume Adventure' : 'Pause Adventure'}" title="${paused ? 'Resume Adventure' : 'Pause Adventure'}">${sym}</button>`;
  return { btn, note: `${k.problem ? `<p class="form-error adv-state-note" role="alert">${esc(k.problem)}</p>` : ''}${sw}` };
}
const ADV_REFUSAL = { trail_active: "You're already on another trail. Pause it first.", not_found: "This adventure isn't available any more.",
  not_active: "This adventure isn't running right now.", mountain_limit: "You're already climbing 3 mountains on your own. Pause one to start another. Group climbs don't count toward the 3." };
// Start an adventure and invite people (Ethan 12-21 6:13 PM): the app's own ways, words and calls
// (AdventuresViews.swift AdventureStartSheet, Adventures.swift startChecked / startExperience / startMode / inviteMore).
const ADV_GROUP_MODES = ['shared_goal', 'side_by_side', 'compete'];
const MODE_WORD = { solo: 'Just you', shared_goal: 'Shared Goal', side_by_side: 'Side by Side', compete: 'Compete' };
const MODE_NOTE = {
  solo: 'Your own journey. Your activity moves you along.',
  shared_goal: 'Everyone\'s activity adds up to one journey.',
  side_by_side: 'Everyone accepts first. Each person\'s own activity carries their own journey, and you can cheer each other on.',
  compete: 'A race. Each day counts from the start, so nobody starts ahead.' };
const ADV_START_REFUSAL = { ...ADV_REFUSAL, needs_source: "Your activity can't count yet. Connect Apple Health, Garmin or Fitbit in the InneRISE app first.",
  update_app: 'Update InneRISE to start this adventure.', already_on: "You're already on this adventure.", not_available: "That isn't available right now.",
  child_sponsored: 'This adventure is for adults.', too_many: "That's more people than this kind of group allows.", solo: 'A Solo adventure is just you.',
  entry_closed: 'The entry deadline for this has passed.' };
const isClimbT = (t) => t && (t.kind === 'mountain' || t.kind === 'climbing');
const advTemplates = () => ((S.adventures || {}).templates || []).filter((t) => t && t.id && (t.status === 'on' || t.status === 'testing' || t.status == null));
function advWays(t) {
  const who = Array.isArray(t.who) ? t.who : ['solo'];
  if (!who.some((w) => w !== 'solo')) return ['solo'];
  const home = S.adventures || {};
  const modes = (Array.isArray(t.modes) ? t.modes : []).filter((m) => ADV_GROUP_MODES.includes(m));
  const all = modes.length ? ['solo', ...ADV_GROUP_MODES.filter((m) => modes.includes(m))] : ['solo', 'shared_goal'];
  return all.filter((m) => (m !== 'side_by_side' || home.side_by_side === true) && (m !== 'compete' || home.compete === true));
}
const myPeople = () => ((S.overview || {}).connections || []).filter((c) => c && c.status === 'accepted' && c.user_id);
const personName = (c) => [c.first_name, c.last_name].filter(Boolean).join(' ') || c.display_name || 'Friend';
// Choosing people (Ethan 12-22 11:07 AM "needs improvement"): a search, A to Z, real photos, names as everyone sees them
// ("Kevin K.", never all capitals), the chosen ones listed on top, and a list that scrolls with a visible bar.
const pickName = (c) => { const n = seenName(c) || personName(c); return n === n.toUpperCase() && n.length > 1 ? n.replace(/\S+/g, (w) => w.charAt(0) + w.slice(1).toLowerCase()) : n; };
function peoplePicker(picked, act, skip = []) {
  const all = myPeople().filter((c) => !skip.includes(c.user_id)).sort((x, y) => pickName(x).localeCompare(pickName(y)));
  if (!all.length) return '<p class="adv-start-note">Add Connections in the InneRISE app first, then invite them here.</p>';
  const q = String(S.pickQ || '').trim().toLowerCase();
  const list = q ? all.filter((c) => `${pickName(c)} ${c.username || ''} ${c.my_label || ''}`.toLowerCase().includes(q)) : all;
  const chosen = all.filter((c) => picked.includes(c.user_id));
  const row = (c) => { const on = picked.includes(c.user_id); return `<button type="button" class="pk-row${on ? ' is-on' : ''}" data-act="${act}" data-uid="${esc(c.user_id)}" aria-pressed="${on}">
    ${cnFace(c)}<span class="pk-name"><b>${esc(pickName(c))}</b>${c.my_label ? `<small>${esc(c.my_label)}</small>` : ''}</span><span class="pk-tick" aria-hidden="true">${on ? '✓' : ''}</span></button>`; };
  return `<div class="pk">
    <input class="input pk-search" data-pick-q type="search" placeholder="Search your ${all.length} Connections" value="${esc(S.pickQ || '')}" aria-label="Search your Connections">
    ${chosen.length ? `<p class="pk-chosen"><b>${chosen.length} chosen:</b> ${esc(chosen.map(pickName).join(', '))}</p>` : ''}
    <div class="pk-list">${list.length ? list.map(row).join('') : `<p class="adv-start-note">No one called "${esc(S.pickQ)}".</p>`}</div></div>`;
}
function advStartPanel() {
  const k = S.advStart; if (!k) return '';
  const mine = ((S.adventures || {}).mine || []).filter((r) => !r.completed_on && ['active', 'paused'].includes(r.status));
  const close = '<button type="button" class="btn adv-start-x" data-act="adv-start-close">Cancel</button>';
  if (!k.tid) {
    // Made-up straight crossings (East to West / North to South) are left out (Ethan 12-21 8:45 PM); real trails take their place.
    const list = advTemplates().filter((t) => !['east_west', 'north_south'].includes(t.kind) && !(t.id === 'around_the_world' && mine.some((r) => advTid(r) === 'around_the_world')));
    // No map yet = greyed out, can't be started (Ethan 12-21 7:27 PM). Anyone already on one keeps it.
    const ready = (t) => t.id === 'around_the_world' || !!MAP_PACKS[t.id];
    const name = (t) => String(t.title).replace(/:.*$/, '');
    const tile = (t) => ready(t) ? `<button type="button" class="adv-pick" data-act="adv-start-pick" data-tid="${esc(t.id)}">${art(adventureArt(t), 'adv-pick-art')}
      <span class="adv-pick-text"><b>${esc(name(t))}</b><small>${esc(measureText(t.measure, Number(t.target) || 0, false))}</small></span></button>`
      : `<div class="adv-pick adv-pick-soon" aria-disabled="true">${art(adventureArt(t), 'adv-pick-art')}
      <span class="adv-pick-text"><b>${esc(name(t))}</b><small>Map coming soon</small></span></div>`;
    // Organized like the app's All Adventures (Ethan 12-21 8:40 PM: no giant wall): a search, one tab per kind,
    // ready first, "Map coming soon" folded away, and state/province crossings picked country by country.
    const isWorld = (t) => t.id === 'around_the_world' || ((t.kind === 'journey' || t.kind === 'route' || t.kind === 'around') && (t.scope === 'country' || t.scope === 'global'));
    const kindOf = (t) => (isWorld(t) || t.kind === 'trail' || t.kind === 'route' || t.kind === 'journey' ? 'trails' : ['mountain', 'landmark'].includes(t.kind) ? 'mountains' : t.kind === 'climbing' ? 'climbs' : t.kind === 'milestone' ? 'milestones' : t.place ? 'places' : 'more');
    const TABS = [['trails', 'Trails and routes'], ['mountains', 'Mountains'], ['climbs', 'Climbs'], ['places', 'By state or province'], ['milestones', 'Milestones'], ['more', 'More adventures']]
      .map(([key, w]) => [key, w, list.filter((t) => kindOf(t) === key)]).filter(([, , l]) => l.length);
    if (!TABS.length) return `<section class="side-card adv-start"><div class="adv-start-head"><h2>Start an adventure</h2>${close}</div><p class="adv-start-note">No adventures are open to start right now.</p></section>`;
    const q = (k.q || '').trim().toLowerCase();
    const byName = (l) => [...l].sort((x, y) => name(x).localeCompare(name(y)));
    const block = (l) => {
      const on = byName(l.filter(ready)), soon = byName(l.filter((t) => !ready(t)));
      return (on.length ? `<div class="adv-pick-grid">${on.map(tile).join('')}</div>` : '<p class="adv-start-note">No maps ready here yet.</p>')
        + (soon.length ? `<details class="adv-soon"><summary>Map coming soon · ${soon.length}</summary><div class="adv-pick-grid">${soon.map(tile).join('')}</div></details>` : '');
    };
    // Boxes side by side (Ethan 12-21 8:41 PM): Trails and routes two tiles wide on one side, Mountains in a box to the
    // right, the rest in boxes below. Every kind the server has shows, ready first, "Map coming soon" folded away.
    const box = (title, l, inner) => `<section class="adv-box"><div class="adv-box-head"><h3>${esc(title)}</h3><small>${l.filter(ready).length} ready · ${l.length}</small></div>${inner || block(l)}</section>`;
    let body;
    if (q) {
      const hits = list.filter((t) => (name(t) + ' ' + (t.place_name || '')).toLowerCase().includes(q));
      body = hits.length ? `<div class="adv-boxes">${box(`Results for “${k.q.trim()}”`, hits)}</div>` : '<p class="adv-start-note">Nothing matches.</p>';
    } else {
      const boxes = TABS.map(([key, w, l]) => {
        if (key !== 'places') return box(w, l);
        const regs = ((S.adventures || {}).regions || []);
        const regName = (code) => (regs.find((r) => r.code === code) || {}).name || (l.find((t) => t.place === code) || {}).place_name || code;
        const ctry = (t) => String(t.place || '').split('-')[0] || 'other';
        const CN = { us: 'United States', ca: 'Canada', mx: 'Mexico' };
        const countries = [...new Set(l.map(ctry))].sort((x, y) => ['us', 'ca', 'mx'].indexOf(x) - ['us', 'ca', 'mx'].indexOf(y));
        const c = countries.includes(k.ctry) ? k.ctry : countries[0];
        const inC = l.filter((t) => ctry(t) === c);
        const codes = [...new Set(inC.map((t) => t.place || ''))].sort((x, y) => regName(x).localeCompare(regName(y)));
        const reg = codes.includes(k.reg) ? k.reg : null;
        return box(w, l, `${countries.length > 1 ? `<div class="hub-chips">${countries.map((x) => `<button type="button" class="hub-chip${x === c ? ' is-on' : ''}" data-act="adv-start-ctry" data-f="${esc(x)}">${esc(CN[x] || x.toUpperCase())}</button>`).join('')}</div>` : ''}
          <div class="adv-regions">${codes.map((x) => { const n = inC.filter((t) => t.place === x), r = n.filter(ready).length;
            return `<button type="button" class="adv-region${x === reg ? ' is-on' : ''}" data-act="adv-start-reg" data-f="${esc(x)}"><b>${esc(regName(x))}</b><small>${r ? `${r} ready · ` : ''}${n.length}</small></button>`; }).join('')}</div>
          ${reg ? `<h4 class="adv-reg-title">${esc(regName(reg))}</h4>${block(inC.filter((t) => t.place === reg))}` : ''}`);
      });
      body = `<div class="adv-boxes">${boxes.join('')}</div>`;
    }
    return `<section class="side-card adv-start"><div class="adv-start-head"><h2>Start an adventure</h2>${close}</div>
      <div class="hub-tools"><input type="search" class="hub-search" data-adv-q placeholder="Search ${list.length} adventures" value="${esc(k.q || '')}"></div>
      ${body}</section>`;
  }
  const t = advTemplates().find((x) => x.id === k.tid); if (!t) return '';
  const ways = advWays(t); if (!ways.includes(k.mode)) k.mode = ways[0];
  const group = k.mode !== 'solo', exp = group && !isClimbT(t);
  const ready = !k.busy && (!group || k.people.length);
  return `<section class="side-card adv-start"><div class="adv-start-head"><button type="button" class="btn adv-start-x" data-act="adv-start-back">Back</button><h2>Start an adventure</h2>${close}</div>
    <div class="adv-start-pick">${art(adventureArt(t), 'adv-pick-art big')}<div><b>${esc(String(t.title).replace(/:.*$/, ''))}</b><small>${esc(measureText(t.measure, Number(t.target) || 0, false))}</small></div></div>
    ${ways.length > 1 ? `<div class="adv-ways">${ways.map((m) => `<button type="button" class="adv-way${m === k.mode ? ' is-on' : ''}" data-act="adv-start-way" data-mode="${m}" aria-pressed="${m === k.mode}">${MODE_WORD[m]}</button>`).join('')}</div>` : ''}
    <p class="adv-start-note">${esc(MODE_NOTE[k.mode] || '')}</p>
    ${group ? `<h3 class="group-title">Invite</h3>${peoplePicker(k.people, 'adv-start-person')}` : ''}
    ${exp ? `<label class="adv-field"><span>Name (optional)</span><input type="text" maxlength="40" data-adv-label value="${esc(k.label || '')}" placeholder="${esc(String(t.title).replace(/:.*$/, ''))}"></label>
      <h3 class="group-title">People who join later</h3><div class="adv-ways">${[['from_start', 'From the start'], ['from_join', 'From the day they join']].map(([v, w]) => `<button type="button" class="adv-way${k.late === v ? ' is-on' : ''}" data-act="adv-start-late" data-v="${v}">${w}</button>`).join('')}</div>
      ${k.mode === 'compete' ? `<h3 class="group-title">Entries close</h3><div class="adv-ways">${[[0, 'Never'], [7, '1 week'], [14, '2 weeks'], [30, '1 month']].map(([v, w]) => `<button type="button" class="adv-way${k.days === v ? ' is-on' : ''}" data-act="adv-start-days" data-v="${v}">${w}</button>`).join('')}</div>` : ''}` : ''}
    ${k.problem ? `<p class="form-error" role="alert">${esc(k.problem)}</p>` : ''}
    ${k.switchTo ? `<p class="adv-start-note">${esc(k.switchTo.title)} is your active trail. Pausing it keeps everything it has.</p>
      <button type="button" class="btn adv-start-go" data-act="adv-start-switch"${k.busy ? ' disabled' : ''}>Pause ${esc(k.switchTo.title)} and start</button>`
      : `<button type="button" class="btn adv-start-go" data-act="adv-start-go"${ready ? '' : ' disabled'}>${k.busy ? 'Starting…' : group ? 'Invite and Start' : 'Start'}</button>`}
  </section>`;
}
// Around the World home ZIP on the website (Ethan 12-23 11:54 AM: Dawn couldn't set it here). The app's own box, calls and
// words (AroundTheWorldView.swift): ZIP or postal code only; the age question once when the server asks; unlisted codes noted.
const ZIP_REFUSED = {
  postal_code: "That doesn't look like a ZIP code. Check it and try again.",
  home_base_changes: "Your home ZIP code can't be changed again yet this year.",
  sign_in: 'Sign in to save your ZIP code.',
  not_available: 'Saving a ZIP code is for people 18 and older. Your route starts from your home state.',
  country: "We couldn't tell which country that ZIP code is in. Check it and try again.",
  region: "We couldn't match that ZIP code to a town. Check it and try again.",
  city: "We couldn't match that ZIP code to a town. Check it and try again.",
};
function atwZip() {
  if (!S.atwZip) {
    S.atwZip = { state: 'loading' };
    const R = API.rpc || {};
    if (typeof R.homeBase !== 'function') { S.atwZip.state = 'off'; return S.atwZip; }
    // 12-23 ZIP sweep: hidden_for_age no longer hides the box (the server asks the age question when saving), and a failed
    // read offers Try again instead of hiding it for the rest of the visit.
    R.homeBase().then((r) => {
      const h = r && r.home;
      S.atwZip = h ? { state: h.placed === false ? 'unlisted' : 'saved', home: h } : { state: 'ask', zip: '', country: 'US' };
      render();
    }).catch(() => { S.atwZip = { state: 'retry' }; render(); });
  }
  return S.atwZip;
}
function atwZipBox() {
  const z = atwZip();
  if (z.state === 'retry') return `<p class="globe-sub">Your ZIP code couldn't load. <button type="button" class="btn btn-sm" data-act="zip-retry">Try again</button></p>`;
  // Ethan 12-30 12:52 PM: "we need to be able to change zip in the dashboard": show the saved ZIP and a Change button.
  const zh = z.home || {}, zipName = [zh.city, zh.postal_code].filter(Boolean).join(' ');
  if (z.state === 'saved') return `<p class="globe-sub">Your route starts from ${zipName ? esc(zipName) : 'your ZIP code'}. <button type="button" class="btn btn-sm" data-act="zip-change">Change ZIP</button></p>`;
  if (z.state === 'unlisted') return `<p class="globe-sub">Your ZIP code is saved, but it isn't on our map yet, so your route starts from your home state. <button type="button" class="btn btn-sm" data-act="zip-change">Change ZIP</button></p>`;
  if (z.state === 'age') return `<div class="zip-box"><p class="zip-q">Are you 18 or older?</p><p class="globe-sub">We ask once before saving a ZIP code.</p>
    <div class="zip-row"><button type="button" class="btn btn-sm" data-act="zip-age" data-v="1"${z.busy ? ' disabled' : ''}>Yes</button><button type="button" class="btn btn-sm" data-act="zip-age" data-v="0"${z.busy ? ' disabled' : ''}>No</button></div>
    ${z.problem ? `<p class="form-error" role="alert">${esc(z.problem)}</p>` : ''}</div>`;
  if (z.state === 'minor') return `<p class="globe-sub">${esc(ZIP_REFUSED.not_available)}</p>`;
  if (z.state !== 'ask') return '';
  return `<div class="zip-box"><label class="zip-q" for="atw-zip">Start from home: your ZIP code</label>
    <div class="zip-row"><select class="zip-cc" data-zip-cc aria-label="Country">${[['US', 'US'], ['CA', 'Canada'], ['MX', 'Mexico']].map(([v, t]) => `<option value="${v}"${(z.country || 'US') === v ? ' selected' : ''}>${t}</option>`).join('')}</select>
    <input id="atw-zip" class="zip-in" data-zip autocomplete="postal-code" maxlength="20" placeholder="ZIP or postal code" value="${esc(z.zip || '')}">
    <button type="button" class="btn btn-sm" data-act="zip-save"${z.busy ? ' disabled' : ''}>${z.busy ? 'Saving…' : 'Save'}</button>${z.home && z.home.postal_code ? `<button type="button" class="btn btn-sm" data-act="zip-keep">Cancel</button>` : ''}</div>
    ${z.problem ? `<p class="form-error" role="alert">${esc(z.problem)}</p>` : ''}</div>`;
}
async function atwZipSave() {
  const z = S.atwZip; const el = document.querySelector('[data-zip]'); if (el) z.zip = el.value;
  const cc = document.querySelector('[data-zip-cc]'); if (cc) z.country = cc.value;
  const code = String(z.zip || '').trim(); if (z.busy) return;
  if (!code) { z.problem = 'Type your ZIP code first.'; render(); return; }
  z.busy = true; z.problem = null; render();
  let r = null;
  try { r = await API.rpc.homeBaseSet(z.country || 'US', code); } catch (e) { r = { error: e && e.code }; }
  z.busy = false;
  if (r && r.ok) {
    S.atwZip = { state: r.home && r.home.placed === false ? 'unlisted' : 'saved', home: { country: z.country || 'US', postal_code: code, ...(r.home || {}) } };
    // Move the start right away, not only when the globe opens.
    const run = ((S.adventures || {}).mine || []).find((x) => advTid(x) === 'around_the_world' && !x.completed_on);
    if (run && rpc.startPoint) await rpc.startPoint(run.id).catch(() => {});
    await advReload();
  }
  else if (r && r.error === 'confirm_age') { z.state = 'age'; }
  else { z.problem = ZIP_REFUSED[r && r.error] || "Your ZIP code couldn't be saved. Try again."; }
  render();
}
async function advReload() {
  S.adventures = await rpc.adventures().then((v) => withTemplates(v || {})).catch(() => S.adventures); setWorldProgress(S.adventures.mine || []);
}
async function advStartGo(viaSwitch) {
  const k = S.advStart, t = advTemplates().find((x) => x.id === k.tid); if (!t) return;
  const group = k.mode !== 'solo', kinds = (t.who || []).filter((w) => w !== 'solo'), who = group ? kinds[0] || 'team' : 'solo';
  const people = group ? k.people : [];
  k.busy = true; k.problem = null; render();
  try {
    if (viaSwitch) await rpc.adventureSwitchStart(k.switchTo.id, t.id, who, people);
    else if (!group) await rpc.adventureStart(t.id, 'solo', []);
    else if (!isClimbT(t)) {
      const until = k.mode === 'compete' && k.days ? new Date(Date.now() + k.days * 864e5).toLocaleDateString('en-CA') : null;
      await rpc.adventureStartExperience(t.id, k.mode, who, people, (k.label || '').trim(), until, k.late);
    } else if ((t.modes || []).length) await rpc.adventureStartMode(t.id, k.mode, who, people);
    else await rpc.adventureStart(t.id, who, people);
    S.advStart = null; S.advFlash = `${String(t.title).replace(/:.*$/, '')} started.${group ? ' Invitations sent.' : ''}`;
    await advReload();
  } catch (e) {
    const d = e && e.data, a = d && d.active_run, id = a && typeof a === 'object' ? a.id : a;
    if (e && e.code === 'trail_active' && id && !viaSwitch) {
      const other = ((S.adventures || {}).mine || []).find((x) => String(x.id).toLowerCase() === String(id).toLowerCase());
      k.switchTo = { id, title: (a && a.title) || (other && other.template && other.template.title) || 'your other trail' };
    } else k.problem = ADV_START_REFUSAL[e && e.code] || "That didn't go through. Try again in a moment.";
    k.busy = false;
  }
  render();
}
function advInvitePanel(r) {
  const k = S.advInvite; if (!k || k.run !== r.id) return '';
  const skip = (r.members || []).map((m) => m && (m.user_id || m.id)).filter(Boolean);
  if (k.sent) return `<div class="adv-invite"><p class="adv-start-note">Invitations sent.</p><button type="button" class="btn adv-start-x" data-act="adv-invite-close">Done</button></div>`;
  return `<div class="adv-invite"><h3 class="group-title">Invite more people</h3>${peoplePicker(k.people, 'adv-invite-person', skip)}
    ${k.problem ? `<p class="form-error" role="alert">${esc(k.problem)}</p>` : ''}
    <div class="adv-invite-btns"><button type="button" class="btn adv-start-x" data-act="adv-invite-close">Cancel</button>
    <button type="button" class="btn adv-start-go" data-act="adv-invite-send"${k.people.length && !k.busy ? '' : ' disabled'}>${k.busy ? 'Sending…' : 'Send invitations'}</button></div></div>`;
}
const toggleIn = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
async function advChange(run, how) {
  S.advState = S.advState || {}; const k = S.advState[run] = { ...(S.advState[run] || {}), busy: true, problem: null }; render();
  try {
    S.advMenu = {};
    if (how === 'leave') await rpc.adventureLeave(run);
    else if (how === 'pause') await rpc.adventurePause(run);
    else if (how === 'resume') await rpc.adventureResume(run);
    else await rpc.adventureSwitch(k.switchTo.id, run);
    S.advState[run] = {};
    S.adventures = await rpc.adventures().then((v) => withTemplates(v || {})).catch(() => S.adventures); setWorldProgress(S.adventures.mine || []);
  } catch (e) {
    const d = e && e.data, a = d && d.active_run, id = a && typeof a === 'object' ? a.id : a;
    if (e && e.code === 'trail_active' && id) {
      const other = ((S.adventures || {}).mine || []).find((x) => String(x.id).toLowerCase() === String(id).toLowerCase());
      S.advState[run] = { switchTo: { id, title: (a && a.title) || (other && other.template && other.template.title) || 'your other trail' } };
    } else S.advState[run] = { problem: ADV_REFUSAL[e && e.code] || "That didn't go through. Try again in a moment." };
  }
  render();
}
// Challenges & Adventures (Ethan 12-21 7:25 PM: "Let's go with this look for the website"): the approved 7-20PM test layout,
// on the account's real data only. Sponsored, Workplace and School appear only once real ones exist (none are fed to the website yet).
// Pictures art.js doesn't list yet (art.js is cached without a version, so it isn't changed here).
const hubArt = (n, cls) => art(n, cls) || `<img class="art ${cls}" src="${new URL(`../assets/app-art/${n}.webp`, import.meta.url).href}" alt="" loading="lazy" decoding="async">`;
const HUB_TABS = [['overview', 'Overview', 'nav-goals'], ['adventures', 'My Adventures', 'adventure-around_the_world'],
  ['friends', 'Friends & Family', 'people-contacts'], ['sponsored', 'Sponsored', 'partners-offer'], ['workplace', 'Workplace', 'org-department'],
  ['school', 'School', 'org-classroom'], ['completed', 'Completed', 'result-prize']];
const HUB_PAGES = [['find', 'Find an adventure'], ['create', 'Create a Challenge']];
const hubTab = () => (section() === 'adventures' ? 'adventures' : [...HUB_TABS, ...HUB_PAGES].some(([k]) => k === param('tab')) ? param('tab') : 'overview');
const hubUrl = (t) => (t === 'adventures' ? sectionUrl('adventures') : withDemo(`./?section=challenges${t === 'overview' ? '' : `&tab=${t}`}`));
function hubData() {
  const all = ((S.overview || {}).challenges || []).filter((c) => c.status !== 'declined');
  const invites = all.filter(invitedTo);
  const running = all.filter((c) => !invitedTo(c));
  const mine = ((S.adventures || {}).mine || []).filter((r) => r.template);
  const going = mine.filter((r) => !r.completed_on && ['active', 'paused'].includes(r.status));
  const advDone = mine.filter((r) => r.completed_on);
  const past = ((S.past || {}).past || []).filter((r) => r && r.title);
  return { invites, running, going, advDone, past, count: { adventures: going.length, friends: invites.length + running.length, sponsored: HUB_SP.length, workplace: hubN(HUB_WORK), school: hubN(HUB_SCHOOL), completed: past.filter((r) => r.outcome !== 'cancelled').length + advDone.length } };
}
// Everything at a glance (Ethan 12-21 8:24 PM, "I do not want to guess"): who's in it, your number next to the leader's in real
// units, how it's scored, what's at stake, when it ends, and the picture for what it counts.
const MEASURE_ART = { floors: 'challenge-floors-climbed', phone_free: 'challenge-phone-free-evenings', distance: 'challenge-daily-walk', active_minutes: 'activity-running' };
const hubChArt = (c) => { const a = challengeArt(c); const m = realMeasure(c); return a === 'challenge-steps' && MEASURE_ART[m] ? MEASURE_ART[m] : a; };
function hubCh(c) {
  const st = S.standings[c.id] || {}, me = ((S.overview || {}).me || {}).user_id, rows = st.rows || [];
  const mineRow = rows.find((r) => r.user_id === me), lead = rows[0];
  const days = Number(c.days) || 0, dayN = c.starts_on ? Math.max(1, 1 - daysFrom(c.starts_on)) : 0;
  const unit = MEASURE[realMeasure(c)] || '';
  const amt = (v) => `${num(v)} ${unit}`.trim();
  const how = [SCORING[c.scoring], days && dayN ? `Day ${Math.min(dayN, days)} of ${days}` : '', c.ends_on ? `ends ${dateWord(c.ends_on)}` : ''].filter(Boolean).join(' · ');
  const who = rows.length ? rows.map((r) => nameOf(r.user_id)).sort((x, y) => (x === 'You' ? -1 : y === 'You' ? 1 : 0)) : [];
  const faces = rows.slice(0, 6).map((r) => `<span class="adv-face">${faceIn(r.user_id, nameOf(r.user_id))}</span>`).join('');
  let stand = '';
  if (rows.length && lead) {
    // the app's card: 1st, 2nd and 3rd with their laurels, then you if you're further down (Ethan 12-22 8:05 AM)
    const show = rows.slice(0, 3); if (mineRow && !show.includes(mineRow)) show.push(mineRow);
    stand = `<div class="hub-board">${show.map((r) => { const nm = nameOf(r.user_id), you = r.user_id === me;
      const gap = r === lead ? 'Leader' : `${num(lead.total - r.total)} behind`;
      return `<div class="hub-board-row${you ? ' mine' : ''}">${place(r.place)}<b>${esc(you ? 'You' : nm)}</b><span class="hub-board-gap">${esc(gap)}</span><span class="hub-board-amt">${esc(amt(r.total))}</span></div>`; }).join('')}</div>`;
  } else if (st.loading) stand = '<span>Loading standings…</span>';
  return `<a class="hub-ch" href="${esc(challengeUrl(c.id))}">${art(hubChArt(c), 'hub-ch-art')}<div class="hub-ch-main">
    <div class="hub-ch-top"><h3>${esc(c.title)}</h3><span class="hub-left">${esc(leftWords(c))}</span></div>
    <div class="hub-ch-sub">${esc(how)}</div>
    ${who.length ? `<div class="hub-ch-who"><span class="adv-faces">${faces}</span><span>${esc(who.slice(0, 4).join(', ') + (who.length > 4 ? ` +${who.length - 4}` : ''))}</span></div>` : ''}
    ${stand ? `<div class="hub-ch-stand">${stand}</div>` : ''}
    ${c.prize ? `<div class="hub-ch-stake">${art('rewards-my-rewards', 'hub-stake-art')}<span><b>At stake:</b> ${esc(c.prize)}</span></div>` : ''}</div></a>`;
}
const hubSec = (title, body, right = '') => `<section class="hub-sec"><div class="hub-sec-head"><h2 class="group-title">${esc(title)}</h2>${right}</div>${body}</section>`;
const hubAll = (t, n) => `<a class="hub-link" href="${esc(hubUrl(t))}">View all ${n}</a>`;
const endSoon = (list) => [...list].sort((a, b) => (a.ends_on ? daysFrom(a.ends_on) : 999) - (b.ends_on ? daysFrom(b.ends_on) : 999));
function hubOverview(d) {
  const top = { adventures: d.going.map((r) => String(r.template.title).replace(/:.*$/, '')).filter((x, i, a) => a.indexOf(x) === i),
    friends: endSoon(d.running).map((c) => c.title), sponsored: HUB_SP.map((c) => c.name), workplace: [HUB_WORK.org], school: [HUB_SCHOOL.org], completed: [...d.past.map((r) => r.title), ...d.advDone.map((r) => String(r.template.title).replace(/:.*$/, ''))] };
  const tiles = HUB_TABS.filter(([k]) => k !== 'overview').map(([k, w, pic]) => `<a class="hub-tile" href="${esc(hubUrl(k))}">${hubArt(pic, 'hub-tile-art')}<span class="hub-tile-text"><b>${esc(w)}</b>
    <span class="hub-count">${d.count[k]}<small>${k === 'completed' ? ' finished' : ' going'}</small></span>
    <span class="hub-top">${top[k].slice(0, 2).map((t) => `<span>${esc(t)}</span>`).join('')}</span></span></a>`).join('');
  const soon = endSoon(d.running).slice(0, 3);
  const n = d.count.adventures + d.running.length;
  return `<p class="hub-hello">${firstName() ? `Hi ${esc(firstName())}. ` : ''}You have <b>${n}</b> going right now.</p>
    <div class="hub-tiles" style="--n:3">${tiles}</div>
    ${d.invites.length ? hubSec('Invitations', `<div class="mc-grid">${d.invites.map(challengeCard).join('')}</div>`) : ''}
    ${soon.length ? hubSec('Current Challenges', `<div class="hub-grid">${soon.map(hubCh).join('')}</div>`, hubAll('friends', d.running.length)) : ''}
    ${d.going.length ? hubSec('My Adventures', adventuresPage('preview'), hubAll('adventures', d.count.adventures)) : ''}`;
}
function hubFriends(d) {
  const q = (S.hubSearch || '').toLowerCase();
  const list = endSoon(d.running).filter((c) => !q || String(c.title).toLowerCase().includes(q));
  const h = S.past || {}, wait = !S.past ? '<p class="ch-wait">Loading…</p>' : '';
  const owed = (h.owed || []).filter((x) => x && x.stake).sort((x, y) => (x.done_at ? 1 : 0) - (y.done_at ? 1 : 0));
  const rivals = (h.rivals || []).filter((r) => r && r.user_id);
  const back = `<button type="button" class="ff-back" data-act="ff-view" data-v="">‹ Friends &amp; Family</button>`;
  // Rivalry History, as the app's page: each person with the rivalry picture, how long and the streak, the record in teal
  if (S.ffView === 'rivals') {
    return `${back}${hubSec('Rivalry History', `<p class="ff-lead">Your rivalries, records and championships.</p>` + (wait || (rivals.length ? `<div class="ff-card">${rivals.map((r) => {
      const st = r.streak && r.streak.count >= 2 ? (r.streak.who === 'me' ? `You've won ${r.streak.count} in a row` : `${r.name} has won ${r.streak.count} in a row`) : '';
      const lead = (r.my_wins || 0) > (r.their_wins || 0) ? 'You lead' : (r.my_wins || 0) < (r.their_wins || 0) ? `${r.name} leads` : 'All square';
      return `<div class="ff-row">${hubArt('rivalry-record', 'ff-art')}<div class="ff-text"><b>${esc(r.name || 'Someone')}</b>
        <span>${esc([`${num(r.together || 0)} together`, st || lead].filter(Boolean).join(' · '))}</span></div>
        <span class="ff-rec">${num(r.my_wins || 0)}–${num(r.their_wins || 0)}${r.ties ? `–${num(r.ties)}` : ''}</span></div>`;
    }).join('')}</div>` : '<p class="hub-empty">Finish a Challenge with someone and your rivalry starts here.</p>')))}`;
  }
  // What's at Stake, as the app: What I've Won and What I Owe, each on its own
  if (S.ffView === 'stakes') {
    const mine = (x) => /^You won|owes$/.test(stakeWho(x));
    const row = (x) => `<div class="ff-row">${hubArt('rewards-my-rewards', 'ff-art')}<div class="ff-text"><b>${esc(x.stake)}</b>
      <span>${esc([stakeWho(x), x.title].filter(Boolean).join(' · '))}</span></div><span class="ff-state${x.done_at ? ' done' : ''}">${x.done_at ? 'Done' : 'Open'}</span></div>`;
    const won = owed.filter(mine), owe = owed.filter((x) => !mine(x));
    return `${back}${wait || (owed.length ? `${won.length ? hubSec("What I've Won", `<div class="ff-card">${won.map(row).join('')}</div>`) : ''}
      ${owe.length ? hubSec('What I Owe', `<div class="ff-card">${owe.map(row).join('')}</div>`) : ''}` : hubSec("What's at Stake", '<p class="hub-empty">Nothing owed or won yet.</p>'))}`;
  }
  // The page itself, as the app's Challenges page: the two tiles on top, then every Challenge with 1st, 2nd and 3rd
  const open = owed.filter((x) => !x.done_at).length;
  const tile = (v, pic, t, sub) => `<button type="button" class="ff-tile" data-act="ff-view" data-v="${v}">${hubArt(pic, 'ff-tile-art')}<b>${esc(t)}</b><span>${esc(sub)}</span></button>`;
  return `<div class="ff-tiles">${tile('rivals', 'grid-rivalry-history', 'Rivalry History', rivals.length ? `${rivals.length} rivals · your records and championships` : 'Your records and championships')}
      ${tile('stakes', 'rewards-my-rewards', "What's at Stake", owed.length ? `${open} open · what you've won and what's owed` : "What you've won and what's owed")}</div>
    ${d.invites.length ? hubSec('Invitations', `<div class="mc-grid">${d.invites.map(challengeCard).join('')}</div>`) : ''}
    ${hubSec('Active Challenges', (d.running.length > 6 ? `<div class="hub-tools"><input type="search" class="hub-search" data-hub-search placeholder="Search ${d.running.length}" value="${esc(S.hubSearch || '')}"></div>` : '')
      + (list.length ? `<div class="hub-grid">${list.map(hubCh).join('')}</div>` : `<p class="hub-empty">${d.running.length ? 'Nothing matches.' : 'No Challenges going right now. Start one with Create a Challenge.'}</p>`))}`;
}
// Completed, sorted into the same parts as everything else (Ethan 12-21 8:50 PM: not one big blob).
const pastArt = (title) => { const t = String(title || '').toLowerCase();
  if (/read|book/.test(t)) return 'book-ereader';
  if (/detox|scroll|screen|phone/.test(t)) return 'challenge-phone-free-evenings';
  if (/couch|walking \+ running|running/.test(t)) return 'activity-running';
  return challengeArt({ title }); };
const MEDAL = ['🥇', '🥈', '🥉'];
const UNIT_WORD = { steps: 'steps', floors: 'floors', active_minutes: 'active minutes', distance: 'mi', phone_free: 'phone-free hours', sleep: 'hours of sleep' };
function hubCompleted(d) {
  if (!S.past) return '<p class="ch-wait">Loading…</p>';
  const sc = S.pastScores || { results: [], challenges: [] };
  const me = ((S.overview || {}).me || {}).user_id;
  const rules = (id) => sc.challenges.find((c) => String(c.id) === String(id)) || {};
  const board = (id) => sc.results.filter((r) => String(r.challenge_id) === String(id)).sort((x, y) => x.place - y.place);
  const unitOf = (r) => { const m = rules(r.id).measure; if (m && m !== 'health' && UNIT_WORD[m]) return UNIT_WORD[m];
    const t = String(r.title || '').toLowerCase(); return /floor|stair/.test(t) ? 'floors' : /step/.test(t) ? 'steps' : /walk|run|mile/.test(t) ? 'mi' : ''; };
  const amount = (r, v) => (v == null ? '' : `${num(v)}${unitOf(r) ? ` ${unitOf(r)}` : ''}`);
  const items = [
    ...d.past.map((r) => { const mine = board(r.id).find((x) => x.user_id === me);
      return { key: `c${r.id}`, cat: 'friends', r, pic: pastArt(r.title), name: r.title, when: String(r.ends_on || '').slice(0, 10), place: r.my_place, people: r.people,
        cancelled: r.outcome === 'cancelled', result: r.outcome === 'cancelled' ? 'Cancelled' : r.outcome === 'ended_early' ? 'Ended early' : '', mine: mine ? amount(r, mine.score) : '',
        who: r.winners && r.my_place !== 1 ? `Won by ${r.winners}` : '' }; }),
    ...d.advDone.map((r) => ({ key: `a${r.id}`, cat: 'adventures', pic: adventureArt(r.template), name: String(r.template.title).replace(/:.*$/, ''), when: String(r.completed_on || '').slice(0, 10),
      mine: measureText(r.template.measure, Number(r.template.target) || 0, false), result: 'Finished' })),
  ].sort((x, y) => y.when.localeCompare(x.when));
  const real = items.filter((x) => !x.cancelled);
  const count = (p) => real.filter((x) => x.place === p).length;
  const F = S.doneF || (S.doneF = { cat: 'all', res: 'all', year: 'all' });
  const q = (S.hubSearch || '').toLowerCase();
  const years = [...new Set(items.map((x) => x.when.slice(0, 4)).filter(Boolean))].sort().reverse();
  const shown = items.filter((x) => (F.cat === 'all' || x.cat === F.cat)
    && (F.res === 'cancelled' ? x.cancelled : !x.cancelled && (F.res === 'all' || F.res === 'done' || (F.res === 'won' ? x.place === 1 : F.res === 'top3' ? x.place >= 1 && x.place <= 3 : true)))
    && (F.year === 'all' || x.when.startsWith(F.year))
    && (!q || `${x.name} ${x.who || ''} ${board((x.r || {}).id).map((b) => nameOf(b.user_id)).join(' ')}`.toLowerCase().includes(q)));
  const chips = (key, opts) => `<div class="hub-chips">${opts.map(([k, w]) => `<button type="button" class="hub-chip${F[key] === k ? ' is-on' : ''}" data-act="done-f" data-k="${key}" data-f="${k}">${esc(w)}</button>`).join('')}</div>`;
  const months = [];
  for (const x of shown) { const m = x.when ? new Date(`${x.when}T12:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Earlier';
    (months.find((g) => g[0] === m) || months[months.push([m, []]) - 1])[1].push(x); }
  const open = S.doneOpen || (S.doneOpen = {});
  const detail = (x) => {
    if (!x.r) return '';
    const b = board(x.r.id), ru = rules(x.r.id);
    return `<tr class="done-more"><td colspan="4"><div class="done-detail">
      <div><h4>Final standings</h4>${b.length ? `<ol class="done-board">${b.map((y) => `<li class="${y.user_id === me ? 'is-me' : ''}"><span>${y.place <= 3 ? MEDAL[y.place - 1] : ord(y.place)}</span><b>${esc(nameOf(y.user_id))}</b><em>${esc(amount(x.r, y.score))}</em></li>`).join('')}</ol>`
        : `<p class="hub-note">${esc(x.place ? `You finished ${ord(x.place)} of ${x.people}.` : 'Final standings are not available here yet.')}</p>`}</div>
      <div><h4>Details</h4><p class="hub-note">${esc([ru.starts_on ? `${dateWord(String(ru.starts_on).slice(0, 10))} to ${dateWord(x.when)}` : `Finished ${dateWord(x.when)}`, `${x.people} ${x.people === 1 ? 'person' : 'people'}`].join(' · '))}</p>
        ${x.r.prize ? `<p class="hub-note">What's at Stake: <b>${esc(x.r.prize)}</b></p>` : ''}
        <a class="hub-joinbtn done-rematch" href="${esc(hubUrl('create'))}">Rematch</a></div></div></td></tr>`;
  };
  const rowOf = (x) => `<tr class="done-row${open[x.key] ? ' is-open' : ''}" data-act="done-open" data-f="${esc(x.key)}"><td class="done-name">${hubArt(x.pic, 'hub-row-art')}<span><b>${esc(x.name)}</b>${x.who ? `<small>${esc(x.who)}</small>` : ''}</span></td>
    <td class="done-mine">${esc(x.mine || '—')}</td><td class="done-place">${x.place ? `${x.place <= 3 ? `<span class="done-medal">${MEDAL[x.place - 1]}</span>` : ''}${ord(x.place)} of ${x.people}` : esc(x.result)}</td><td class="done-when">${esc(dateWord(x.when))}</td></tr>${open[x.key] ? detail(x) : ''}`;
  return `<div class="done-sum">${[['Completed', real.length], ['🥇 First', count(1)], ['🥈 Second', count(2)], ['🥉 Third', count(3)], ['Cancelled', items.length - real.length]]
      .map(([w, n]) => `<div><small>${w}</small><b>${n}</b></div>`).join('')}</div>
    <div class="hub-tools"><input type="search" class="hub-search" data-hub-search placeholder="Search by name or person" value="${esc(S.hubSearch || '')}"></div>
    <div class="done-filters">${chips('cat', [['all', 'All'], ['adventures', 'Adventures'], ['friends', 'Friends & Family'], ['sponsored', 'Sponsored'], ['workplace', 'Workplace'], ['school', 'School']])}
      ${chips('res', [['all', 'All results'], ['won', 'Won'], ['top3', 'Top three'], ['done', 'Completed'], ['cancelled', 'Cancelled']])}
      ${years.length > 1 ? chips('year', [['all', 'All years'], ...years.map((y) => [y, y])]) : ''}</div>
    ${months.length ? months.map(([m, rows], i) => { const w = rows.filter((x) => x.place === 1).length;
      return `<details class="done-month"${i === 0 || q ? ' open' : ''}><summary><b>${esc(m)}</b> · ${rows.length} completed${w ? ` · ${w} win${w === 1 ? '' : 's'}` : ''}</summary>
        <div class="side-card hub-rows done-table"><table><thead><tr><th>Name</th><th>Your result</th><th>Placement</th><th>Finished</th></tr></thead><tbody>${rows.map(rowOf).join('')}</tbody></table></div></details>`; }).join('')
      : `<p class="hub-empty">${F.cat === 'sponsored' || F.cat === 'workplace' || F.cat === 'school' ? 'Nothing finished here yet.' : 'Nothing matches.'}</p>`}
    ${d.past.length >= 20 ? '<p class="hub-note">Showing your 20 most recent Challenges.</p>' : ''}`;
}
// Sponsored, Workplace, School, Find an adventure and Create a Challenge (Ethan 12-21 8:29 PM): placeholders so the whole
// page can be seen laid out. Every sample is marked "Example"; nothing here registers, joins or creates anything yet.
const EX = '<span class="hub-ex">Example</span>';
const HUB_SP = [
  { name: 'Woodland Grill 100-Mile December', art: 'partners-offer', by: 'Woodland Grill', prize: 'Free dinner for two', pct: 44, left: '10 days left', who: '312 people' },
  { name: 'Newberry Country Club Winter Walk', art: 'activity-golf', by: 'Newberry Country Club', prize: '1 free round of golf', pct: 63, left: '3 weeks left', who: '88 people' },
];
const HUB_FIND = [
  { name: 'Woodland Grill Camino Walk', art: 'adventure-camino_de_santiago', by: 'Woodland Grill', near: 'Newberry, MI', len: '500 mi', prize: 'Free dinner for two', rule: 'Everyone who completes it', min: 50, reg: 32, closes: 'January 15', starts: 'January 20', state: 'awaiting' },
  { name: 'Newberry Country Club Kilimanjaro Climb', art: 'mountain-kilimanjaro', by: 'Newberry Country Club', near: 'Newberry, MI', len: '19,341 ft', prize: '1 free round of golf', rule: 'Top 10 finishers', min: 25, reg: 41, closes: 'January 3', starts: 'January 5', state: 'reached' },
  { name: 'Lakeshore Gym West Highland Way', art: 'adventure-west_highland_way', by: 'Lakeshore Gym', near: 'Marquette, MI', len: '96 mi', prize: '1 month free membership', rule: 'First 100 qualifying finishers', min: 0, reg: 156, day: 6, days: 30, state: 'underway' },
  { name: 'Harbor Bikes Great Divide Ride', art: 'adventure-great_divide_trail', by: 'Harbor Bikes', near: 'Munising, MI', len: '2,700 mi', prize: '1st: new bike · 2nd: tune-up · 3rd: $50', rule: '1st, 2nd and 3rd place', min: 20, reg: 12, closes: 'February 1', starts: 'February 3', state: 'awaiting' },
  { name: 'Pictured Rocks Outfitters Kilimanjaro Race', art: 'mountain-kilimanjaro', by: 'Pictured Rocks Outfitters', near: 'Munising, MI', len: '19,341 ft', prize: 'Kayak tour for two', rule: 'One winner: first to the summit', min: 10, reg: 10, closes: 'January 8', starts: 'January 10', state: 'reached' },
  { name: 'Cedar Credit Union Team Tour du Mont Blanc', art: 'adventure-tour_du_mont_blanc', by: 'Cedar Credit Union', near: 'Upper Peninsula', len: '106 mi', prize: "$500 to the winning team's charity", rule: 'Team reward: the first team of 5 to finish', min: 0, reg: 64, teams: 13, day: 9, days: 21, state: 'underway' },
];
const HUB_STATE = { awaiting: ['Awaiting participants', 'st-wait'], reached: ['Minimum reached', 'st-ok'], underway: ['Underway', 'st-go'] };
const HUB_WORK = { org: 'Acme Manufacturing', art: 'org-department', groups: [
  ['Company-wide', [{ name: 'Acme Move Month', art: 'challenge-steps', place: '41st of 380', pct: 52, left: '9 days left', who: '380 people' }]],
  ['Grand Rapids plant', [{ name: 'Plant vs Plant Steps', art: 'org-location', place: 'Your plant: 2nd of 4', pct: 61, left: '2 weeks left', who: '4 locations' }]],
  ['Engineering', [{ name: 'Engineering Stair Climb', art: 'challenge-floors-climbed', place: '3rd of 22', pct: 70, left: '5 days left', who: '22 people' }]],
  ['Team: Line 3', [{ name: 'Line 3 Daily Walk', art: 'challenge-daily-walk', place: 'Team total 84%', pct: 84, left: '6 days left', who: '9 people' }]],
] };
const HUB_SCHOOL = { org: 'Lincoln Elementary', sub: 'Newberry Public Schools · Parent of Ava, Grade 3', art: 'org-classroom', groups: [
  ['District', [{ name: 'District Reading Month', art: 'book-ereader', place: 'Lincoln: 3rd of 7 schools', pct: 47, left: '12 days left', who: '7 schools' }]],
  ['Grade 3', [{ name: 'Grade 3 Steps Relay', art: 'org-grade', place: "Mrs. Lee's class: 1st of 4", pct: 76, left: '4 days left', who: '4 classrooms' }]],
  ["Mrs. Lee's classroom", [{ name: 'Screen-Free Weekends', art: 'challenge-phone-free-evenings', place: 'Class goal 68%', pct: 68, left: '2 weekends left', who: '24 students' }]],
] };
const hubSampleFind = (name) => [...HUB_WORK.groups, ...HUB_SCHOOL.groups].flatMap((g) => g[1]).concat(HUB_SP.map((x) => ({ ...x, place: x.who }))).find((c) => c.name === name);
const hubN = (o) => o.groups.reduce((m, g) => m + g[1].length, 0);
const hubBar = (pct, cls = '') => `<div class="track ${cls}"><span style="width:${Math.max(1, Math.min(100, pct)).toFixed(1)}%"></span></div>`;
const hubFmt = (n) => Number(n).toLocaleString('en-US');
// Example Challenges open their own page: how it works, 1st, 2nd and 3rd with the laurels, you, and everyone in it (Ethan 12-22 8:12 AM)
const SAMPLE_PEOPLE = ['Jordan M', 'Casey R', 'Taylor B', 'Morgan K', 'Riley S', 'Avery D', 'Jamie L', 'Quinn P', 'Drew H', 'Reese W', 'Parker G', 'Skyler T', 'Rowan F', 'Emerson C', 'Hayden V', 'Logan A', 'Sage N', 'Cameron J', 'Blake O', 'Finley E', 'Kendall Y', 'Peyton U'];
const SAMPLE_TEAMS = { 'Plant vs Plant Steps': ['Holland plant', 'Grand Rapids plant', 'Lansing plant', 'Kalamazoo plant'],
  'District Reading Month': ['Washington', 'Roosevelt', 'Lincoln', 'Jefferson', 'Madison', 'Monroe', 'Adams'],
  'Grade 3 Steps Relay': ["Mrs. Lee's class", "Mr. Ortiz's class", "Ms. Patel's class", "Mr. Brooks's class"] };
const SAMPLE_UNIT = { 'District Reading Month': 'minutes read', 'Engineering Stair Climb': 'floors', 'Screen-Free Weekends': 'hours screen-free' };
const SAMPLE_FRIENDS = ['Chris P', 'Dana W', 'Eli M', 'Gina T'];
function sampleBoard(c) {
  // 12-22: true places. With more people than we show (41st of 380), the list is the top 15, then the places around you.
  const teams = SAMPLE_TEAMS[c.name], unit = SAMPLE_UNIT[c.name] || 'steps', N = teams ? teams.length : (parseInt(c.who, 10) || 10);
  const myPlace = teams ? (parseInt((/(\d+)(st|nd|rd|th) of/.exec(c.place) || [])[1], 10) || 2) : Math.min(N, parseInt(c.place, 10) || 3);
  const base = unit === 'steps' ? 92000 : unit === 'floors' ? 410 : unit === 'minutes read' ? 5200 : 40;
  const totalAt = (p) => Math.round(base * (0.25 + 0.75 * Math.exp(-(p - 1) / Math.max(N * 0.35, 8))));
  let places = Array.from({ length: Math.min(N, 24) }, (_, i) => i + 1);
  if (!teams && N > 24) { const near = []; for (let p = Math.max(1, myPlace - 3); p <= Math.min(N, myPlace + 3); p++) near.push(p); places = [...new Set([...places.slice(0, 15), ...near])].sort((x, y) => x - y); }
  // 12-22 9:09 AM (Ethan): in a big work, school or national Challenge you mostly want to see where you stand against your friends
  const fr = teams ? [] : [...new Set((N <= 24 ? [2, 4, 6, 8] : [myPlace - 17, myPlace - 6, myPlace + 3, myPlace + 25]).map((p) => Math.min(N, Math.max(1, p))))].filter((p) => p !== myPlace);
  places = [...new Set([...places, ...fr])].sort((x, y) => x - y);
  let k = 0, f = 0;
  const rows = places.map((p) => ({ place: p, total: totalAt(p), you: p === myPlace, friend: fr.includes(p),
    name: teams ? teams[p - 1] + (p === myPlace ? ' (yours)' : '') : p === myPlace ? 'You' : fr.includes(p) ? SAMPLE_FRIENDS[f++ % SAMPLE_FRIENDS.length] : SAMPLE_PEOPLE[k++ % SAMPLE_PEOPLE.length] }));
  return { rows, unit, teams: !!teams, count: N };
}
// 12-22 9:13 AM (Ethan): example Challenges need Smack Talk too, like every Challenge. Example lines, same look as the real chat.
function hsChat(c, rows) {
  const open = !!S.hsChatOpen, who = (i) => (rows.filter((r) => !r.you)[i] || {}).name || 'Someone';
  const btn = `<button type="button" class="btn st-toggle" data-act="hs-chat"><span aria-hidden="true">💬</span> ${open ? 'Close Smack Talk' : 'Smack Talk'}${open ? '' : ' · 3 new'}</button>`;
  if (!open) return `<div class="st-bar">${btn}</div>`;
  const lines = [[who(0), 'jab', JABS.catch_me, { fire: 4, laugh: 2 }, '8:12 AM'], [who(1), 'text', 'Took the stairs all morning. Coming for that top spot.', { strong: 3 }, '8:40 AM'],
    ['You', 'text', 'Lunch walk with the team at noon, who is in?', { thumb: 5, heart: 1 }, '9:02 AM'], [who(2), 'jab', JABS.coming_for_you, { eyes: 2, popcorn: 1 }, '9:10 AM']];
  const shown = lines.map(([n, kind, body, r, t]) => `<div class="st-msg${n === 'You' ? ' mine' : ''}"><div class="st-meta">${esc(n)} · ${t}</div>
    <div class="st-bubble${kind === 'jab' ? ' jab' : ''}">${esc(body)}</div>
    <div class="st-reacts">${Object.entries(r).map(([k, v]) => `<button type="button" class="st-r" data-act="hub-example">${REACTIONS[k]} ${v}</button>`).join('')}<button type="button" class="st-add" data-act="hub-example" aria-label="React">+</button></div></div>`).join('');
  return `<div class="st-bar">${btn}</div><div class="st-chat"><div class="st-lines">${shown}</div>
    <div class="st-jabs">${JAB_ORDER.map((j) => `<button type="button" class="st-jab" data-act="hub-example">${esc(JABS[j])}</button>`).join('')}</div>
    <form class="st-form" onsubmit="return false"><input class="input st-input" maxlength="300" placeholder="Say something…" aria-label="Message">
      <button type="button" class="btn btn-primary st-send" data-act="hub-example">Send</button></form>
    ${S.hubExample ? `<p class="st-note">${esc(S.hubExample)}</p>` : ''}</div>`;
}
const hsOrd = (n) => (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
function hubSamplePage(c) {
  // 12-22 8:32 AM (Ethan): more interactive than a plain list. Podium, your spot, bars against the leader, search, views, tap a row for details.
  const b = sampleBoard(c), rows = b.rows, lead = rows[0], mine = rows.find((r) => r.you), u = esc(b.unit);
  S.hsMine = mine ? mine.place : null;
  const friends = rows.filter((r) => r.friend || r.you), myFr = friends.indexOf(mine) + 1, hasFr = friends.length > 1;
  const days = Math.max(1, parseInt((/Day (\d+)/.exec(c.who + ' ' + (c.left || '')) || [])[1], 10) || 21);
  const pod = (r, h) => r ? `<button type="button" class="hs-pod hs-pod-${r.place}${r.you ? ' mine' : ''}" data-act="hs-open" data-v="${r.place}">
      ${place(r.place)}<span class="adv-face hs-face">${r.you && S.photo ? `<img class="face-img" src="${esc(S.photo)}" alt="">` : '<i class="face-none"></i>'}</span><b>${esc(r.name)}</b><span>${num(r.total)} ${u}</span><i style="height:${h}px"></i></button>` : '';
  const mi = rows.indexOf(mine), ahead = mi > 0 ? rows[mi - 1] : null, behind = mi >= 0 ? rows[mi + 1] : null, gapRow = false;
  const you = mine ? `<div class="hs-you"><div class="hs-you-place"><small>Your place</small><b>${mine.place}<sup>${hsOrd(mine.place)}</sup></b><small>of ${num(b.count)}</small></div>
      <div class="hs-you-facts">${ahead ? (gapRow ? `<div><b>${num(ahead.total - mine.total)} ${u}</b> to reach ${ahead.place}${hsOrd(ahead.place)} place</div>` : `<div><b>${num(ahead.total - mine.total)} ${u}</b> to pass ${esc(ahead.name)}</div>`) : '<div><b>You lead</b></div>'}
      ${mine !== lead ? `<div><b>${num(lead.total - mine.total)} ${u}</b> behind the leader</div>` : ''}
      ${behind ? `<div><b>${num(mine.total - behind.total)} ${u}</b> ahead of ${esc(behind.name)}</div>` : ''}
      ${hasFr ? `<div class="hs-fr-fact"><b>${myFr}${hsOrd(myFr)} of ${friends.length}</b> with your friends</div>` : ''}</div>
      <button type="button" class="hs-jump" data-act="hs-jump">Show me in the list</button></div>` : '';
  const view = S.hsView || (hasFr ? 'friends' : 'all'), q = (S.hsQ || '').toLowerCase();
  let list = rows;
  if (view === 'top') list = rows.slice(0, 10);
  if (view === 'friends') list = friends;
  if (view === 'near' && mine) list = rows.slice(Math.max(0, mi - 3), mi + 4);
  if (q) list = list.filter((r) => r.name.toLowerCase().includes(q));
  const row = (r) => {
    const open = S.hsOpen === r.place, pct = Math.max(3, Math.round((r.total / lead.total) * 100));
    return `<div class="hs-row${r.you ? ' mine' : ''}${open ? ' open' : ''}" id="hs-${r.place}" data-act="hs-open" data-v="${r.place}" role="button" tabindex="0">
      <div class="hs-place">${place(view === 'friends' ? friends.indexOf(r) + 1 : r.place)}</div><span class="adv-face hs-face">${r.you && S.photo ? `<img class="face-img" src="${esc(S.photo)}" alt="">` : '<i class="face-none"></i>'}</span>
      <div class="hs-mid"><div class="hs-line"><b>${esc(r.name)}${view === 'friends' ? `<small class="hs-overall">${num(r.place)}${hsOrd(r.place)} overall</small>` : r.friend ? '<small class="hs-overall">Friend</small>' : ''}</b><span class="hs-amt">${num(r.total)} ${u}</span></div>
        <div class="track hs-track"><span style="width:${pct}%"></span></div></div>
      ${open ? `<div class="hs-more"><div><small>A day</small><b>${num(Math.round(r.total / days))}</b></div><div><small>Behind the leader</small><b>${r === lead ? 'Leader' : num(lead.total - r.total)}</b></div>
        ${mine && !r.you ? `<div><small>${r.total > mine.total ? 'Ahead of you' : 'Behind you'}</small><b>${num(Math.abs(r.total - mine.total))}</b></div>` : ''}<div><small>Share of the leader</small><b>${pct}%</b></div></div>` : ''}</div>`;
  };
  const seg = [...(hasFr ? [['friends', 'Friends']] : []), ['all', 'Everyone'], ['top', 'Top 10'], ['near', 'Near me']].map(([k, w]) => `<button type="button" class="hs-seg${view === k ? ' on' : ''}" data-act="hs-view" data-v="${k}">${w}</button>`).join('');
  return `<button type="button" class="ff-back" data-act="hub-sample" data-v="">‹ Back</button>
    <section class="ff-card hub-sample-page"><div class="hub-sample-head">${hubArt(c.art, 'hub-sample-art')}<div><h2>${esc(c.name)}${EX}</h2>
      <p>${esc([c.left, c.who].filter(Boolean).join(' · '))}</p></div></div>
      ${hubBar(c.pct)}<div class="hub-ch-foot"><span>${esc(c.place || '')}</span><b>${c.pct}%</b></div>
      <div class="hs-podium">${pod(rows[1], 54)}${pod(rows[0], 78)}${pod(rows[2], 38)}</div>${you}${hsChat(c, rows)}</section>
    ${hubSec(b.teams ? `All ${rows.length}` : `Everyone in it · ${num(b.count)} ${b.count === 1 ? 'person' : 'people'}`,
      `<div class="ff-card hs-list"><div class="hs-tools"><div class="hs-segs">${seg}</div><input type="search" class="hs-q" data-hs-q placeholder="Find a name" value="${esc(S.hsQ || '')}"></div>
      ${list.length ? list.map((r, i) => (view !== 'friends' && i && r.place - list[i - 1].place > 1 ? '<div class="hs-gap">⋯</div>' : '') + row(r)).join('') : '<p class="hub-note">No one by that name.</p>'}</div>`)}`;
}
function hubSample(c, sub) {
  return `<article class="hub-ch hub-ch-click" data-act="hub-sample" data-v="${esc(c.name)}" role="button" tabindex="0">${hubArt(c.art, 'hub-ch-art')}<div class="hub-ch-main">
    <div class="hub-ch-top"><h3>${esc(c.name)}${EX}</h3><span class="hub-left">${esc(c.left)}</span></div>
    <div class="hub-ch-sub">${sub}</div>${hubBar(c.pct)}<div class="hub-ch-foot"><span>${esc(c.place || '')}</span><b>${c.pct}%</b></div></div></article>`;
}
const hubSpSub = (s) => `<span class="hub-by">${esc(s.by)}</span> · <span class="hub-prize">${hubArt('result-prize', 'hub-prize-art')}${esc(s.prize)}</span> · ${esc(s.who)}`;
function hubSponsored() {
  return `<p class="hub-note">Sponsored challenges you've joined show here.</p><div class="hub-grid">${HUB_SP.map((s) => hubSample({ ...s, place: s.who }, hubSpSub(s))).join('')}</div>
    <p class="hub-note"><a class="hub-link" href="${esc(hubUrl('find'))}">Find an adventure</a> to see what local businesses are sponsoring.</p>`;
}
function hubOrg(o) {
  return `<div class="hub-orghead">${hubArt(o.art, 'hub-org-art')}<div><b>${esc(o.org)}${EX}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</div></div>
    <div class="hub-groups">${o.groups.map(([g, items]) => hubSec(g, `<div class="hub-stack">${items.map((c) => hubSample(c, esc(c.who))).join('')}</div>`)).join('')}</div>`;
}
function hubReg(f) {
  if (f.state === 'underway') return `<div class="hub-reg"><div class="hub-reg-line"><b>Day ${f.day} of ${f.days}</b><span>${hubFmt(f.reg)} taking part${f.teams ? ` in ${f.teams} teams` : ''}</span></div>${hubBar((f.day / f.days) * 100)}</div>`;
  const need = Math.max(0, f.min - f.reg);
  return `<div class="hub-reg"><div class="hub-reg-line"><b>${hubFmt(f.reg)} registered · minimum ${hubFmt(f.min)}</b><span>${need ? `${need} more needed` : 'Ready to start'}</span></div>${hubBar((f.reg / f.min) * 100, need ? 'track-gold' : '')}
    <div class="hub-reg-dates">Registration closes ${esc(f.closes)} · Starts ${esc(f.starts)}</div></div>`;
}
function hubFindCard(f) {
  const [w, cls] = HUB_STATE[f.state];
  return `<article class="hub-ch hub-find">${hubArt(f.art, 'hub-ch-art')}<div class="hub-ch-main">
    <div class="hub-ch-top"><h3>${esc(f.name)}${EX}</h3></div>
    <div class="hub-ch-sub"><span class="hub-by">${esc(f.by)}</span> · ${esc(f.near)} · <span class="hub-nb">${esc(f.len)}</span></div>
    <div class="hub-prize hub-find-prize">${hubArt('result-prize', 'hub-prize-art')}${esc(f.prize)}</div><div class="hub-qual">${esc(f.rule)}</div>
    ${hubReg(f)}
    <div class="hub-find-foot"><span class="hub-status ${cls}">${w}</span><button type="button" class="hub-joinbtn" data-act="hub-example">${f.state === 'underway' ? 'Join late' : 'Register'}</button></div></div></article>`;
}
function hubFind() {
  const q = (S.hubSearch || '').toLowerCase(), sort = S.hubSort || 'near';
  let list = HUB_FIND.filter((f) => !q || (f.name + f.by).toLowerCase().includes(q));
  if (sort === 'popular') list = [...list].sort((a, b) => b.reg - a.reg);
  if (sort === 'ending') list = [...list].sort((a, b) => (a.state === 'underway') - (b.state === 'underway'));
  const canStart = !!rpc.adventureStart && S.role !== 'child';
  return `<p class="hub-hello">Adventures local businesses are sponsoring. Each card says what you can win and who earns it.</p>
    <div class="hub-tools"><input type="search" class="hub-search" data-hub-search placeholder="Search adventures or businesses" value="${esc(S.hubSearch || '')}">
    <div class="hub-chips">${[['near', 'Near me'], ['ending', 'Ending soon'], ['popular', 'Most joined']].map(([k, w]) => `<button type="button" class="hub-chip${sort === k ? ' is-on' : ''}" data-act="hub-sort" data-f="${k}">${w}</button>`).join('')}</div></div>
    ${S.hubExample ? `<p class="hub-note" role="status">${esc(S.hubExample)}</p>` : ''}
    <div class="hub-grid hub-grid-2 hub-find-grid">${list.map(hubFindCard).join('') || '<p class="hub-empty">Nothing matches.</p>'}</div>
    ${canStart ? hubSec('On your own or with friends', `<p class="hub-note">Every adventure with a map is open to start any time.</p><a class="btn stat-edit" href="${esc(withDemo('./?section=adventures&start=1'))}">Start an adventure</a>`) : ''}`;
}
// Start a Challenge: the app's flow (iPhone NewChallengeView, Dec 20 2026). Pick from the Challenge Library first, then set
// its goal, length, people and stakes; the same server functions and bodies as the app.
const CC_GROUPS = [['move', 'Move'], ['explore', 'Explore'], ['grow', 'Grow'], ['connect', 'Connect'], ['unplug', 'Unplug'], ['feelBetter', 'Feel Better']];
const CC_GROUP_ART = { move: 'group-move', explore: 'group-explore', grow: 'group-grow', connect: 'group-connect', unplug: 'group-unplug', feelBetter: 'group-feel-better' };
const CC_ACTS = [['walking', 'Walking', 'activity-walking'], ['running', 'Running', 'activity-running'], ['cycling', 'Cycling', 'activity-cycling'],
  ['swimming', 'Swimming', 'activity-swimming'], ['stairs', 'Stairs', 'activity-stairs'], ['gym', 'Gym and indoor', 'activity-gym'],
  ['mindBody', 'Yoga and dance', 'activity-yoga-dance'], ['hiking', 'Hiking', 'activity-hiking'], ['snow', 'Snow', 'activity-snow'],
  ['water', 'On the water', 'activity-water'], ['adventures', 'Adventures', 'activity-adventures'], ['reading', 'Reading', 'activity-reading'],
  ['learning', 'Learning and creating', 'activity-learning'], ['family', 'Family and friends', 'activity-family'],
  ['screens', 'Screen time', 'activity-screen-time'], ['wellbeing', 'Wellbeing', 'activity-wellbeing']];
const CC_POPULAR = ['screen-time', 'slow-mornings', 'book', 'move-every-day'];
// What each kind is checked by, in the app's words.
// Personal Reading, Reading Challenge and Book Club say Phone verified, as in the app (Ethan 2026-12-13); Family Reading keeps Photo-checked.
const CC_PHONE_READING = new Set(['book', 'reading-challenge', 'book-club']);
// The app's Library labels (build 67.4, Ethan Dec 12 "A, A, A" + Dec 13): one per card, never "Available".
const ccBadge = (c) => c.k === 'book' ? (CC_PHONE_READING.has(c.id) ? ['Phone verified', 'challenge-book'] : ['Photo-checked available', 'challenge-book'])
  : c.k === 'self' ? ['Self-reported', 'badge-you-check-in']
  : c.k === 'st' || c.k === 'app' ? ['Phone verified', 'badge-screen-time']
  : c.ww ? [`Device verified · Works with: ${c.ww.join(', ')}`, 'badge-apple-health'] : ['Device verified', 'badge-apple-health'];
// "Garmin or Fitbit", "Apple Watch, Garmin or Fitbit" (the app's orList).
const ccOr = (n) => n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} or ${n[n.length - 1]}`;
// Only on a phone: picking the learning app (Screen Time) and the smart scale's weights, which never leave the phone.
const ccPhoneOnly = (c) => c.k === 'app' || c.k === 'scale';
// The four races where the creator picks how to win, with the app's goal steppers (US units: miles).
const CC_RACE = { steps: { min: 1000, max: 50000, step: 500, def: 10000, unit: 'steps' }, walk_run_distance: { min: 1, max: 30, step: 0.5, def: 3, unit: 'mi' },
  cycling_distance: { min: 1, max: 200, step: 1, def: 10, unit: 'mi' }, floors: { min: 1, max: 100, step: 1, def: 10, unit: 'floors' } };
const CC_MILE = 1609.344, CC_FOOT = 0.3048, CC_YARD = 0.9144;
const CC_UNIT = (m) => /swim|open_water/.test(m) ? 'yd' : /elevation/.test(m) ? 'ft' : /distance/.test(m) ? 'mi' : /minutes/.test(m) ? 'min' : m === 'floors' ? 'floors' : 'steps';
const ccStored = (m, v) => Math.round(v * (CC_UNIT(m) === 'mi' ? CC_MILE : CC_UNIT(m) === 'yd' ? CC_YARD : CC_UNIT(m) === 'ft' ? CC_FOOT : 1));
const ccClock = (m) => { const h = Math.floor(m / 60) % 24, mm = m % 60; return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const CC_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const CC_PRIZES = ['Dinner of their choice', 'Movie night pick', 'Breakfast in bed', 'Bragging rights for a week'];
const CC_CONS = ['Buy the coffee', 'Do the dishes', 'Cook Sunday dinner', 'Take out the trash for a week'];
// Make your own (Ethan 12-21 11:57 PM): you name it, pick how long, on your own or with people; check in each day.
const CC_OWN = { id: 'own', t: 'Make your own', s: 'You name it. Check in each day you do it.', k: 'self', tpl: 'custom', solo: 1, art: 'nav-make-your-own', sc: 'Check in each day you do it.', own: 1 };
const ccFind = (id) => (id === 'own' ? CC_OWN : LIBRARY.find((c) => c.id === id));
// By device (Ethan 2026-12-21 11:42 PM): what each device counts, from the app's "Works with" lists; then what needs no device.
const ccWorks = (d) => (c) => (c.ww || []).includes(d);
const CC_DEVICES = [['iPhone', 'badge-apple-health', ccWorks('iPhone')], ['Apple Watch', 'device-apple-watch', ccWorks('Apple Watch')],
  ['Garmin', 'device-garmin', ccWorks('Garmin')], ['Fitbit', 'device-fitbit', ccWorks('Fitbit')], ['Oura', 'device-oura', ccWorks('Oura')],
  ['Smart scale', 'device-smart-scale', (c) => c.k === 'scale'],
  ['Screen Time on your phone', 'badge-screen-time', (c) => c.k === 'st' || c.k === 'app' || (c.k === 'book' && CC_PHONE_READING.has(c.id))],
  ['No device needed', 'badge-you-check-in', (c) => c.k === 'self' || (c.k === 'book' && !CC_PHONE_READING.has(c.id))]];
// What's at Stake ideas, as the app: the server's library for me and the people I'm inviting (stake_library_list), else the
// approved library shipped with the site. Tapping one fills Winner gets, Loser has to, or both.
let stakeLib = null, stakeAsked = '';
function ccStakeLib(k) {
  const key = k.people.slice().sort().join(',');
  if (stakeAsked !== key && API.rpc && API.rpc.meStakeLibrary) {
    stakeAsked = key;
    API.rpc.meStakeLibrary(k.people.length ? { people: k.people } : {}).then((j) => {
      if (!j || j.error || !Array.isArray(j.stakes) || !j.stakes.length) return;
      const ids = new Set();
      const stakes = j.stakes.map((x) => { ids.add(String(x.id)); return { id: String(x.id), side: x.side, n: x.name, r: x.reward || null, c: x.consequence || null, max: x.max_people || 99, fits: x.fits || [] }; });
      const cols = (j.collections || []).map((c) => ({ key: c.key, name: c.name, blurb: c.blurb || '', ids: (c.stake_ids || []).map(String).filter((i) => ids.has(i)) })).filter((c) => c.ids.length);
      stakeLib = { stakes, cols }; render();
    }).catch(() => {});
  }
  return stakeLib || { stakes: STAKE_LIB.filter((x) => x.age < 18 || true), cols: STAKE_COLS };
}
function ccIdeas(k, team) {
  if (team) return '';
  const lib = ccStakeLib(k), n = k.people.length + 1;
  const col = lib.cols.find((c) => c.key === k.sCol);
  let list = lib.stakes.filter((x) => x.max >= n && (k.sSide === 'prize' ? x.r : k.sSide === 'cons' ? x.c : true));
  if (col) { const ord = new Map(col.ids.map((id, i) => [id, i])); list = list.filter((x) => ord.has(x.id)).sort((a, b) => ord.get(a.id) - ord.get(b.id)); }
  const shown = list.slice(0, k.sMore ? list.length : 12);
  const chip = (v, l, on, key) => `<button type="button" class="cc-chip${on ? ' is-on' : ''}" data-act="cc-set" data-k="${key}" data-v="${esc(v)}">${esc(l)}</button>`;
  return `<div class="cc-ideas"><div class="cc-ideas-head"><span>Ideas</span><span class="cc-p">${list.length} ${list.length === 1 ? 'idea' : 'ideas'}</span></div>
    <div class="cc-chips">${chip('', 'All', !k.sSide, 'sSide')}${chip('prize', 'Winner gets', k.sSide === 'prize', 'sSide')}${chip('cons', 'Loser has to', k.sSide === 'cons', 'sSide')}</div>
    <div class="cc-chips">${chip('', 'All ideas', !col, 'sCol')}${lib.cols.map((c) => chip(c.key, c.name, col && col.key === c.key, 'sCol')).join('')}</div>
    ${col && col.blurb ? `<p class="cc-p">${esc(col.blurb)}</p>` : ''}
    <div class="cc-idea-list">${shown.map((x) => `<button type="button" class="cc-idea" data-act="cc-idea" data-id="${esc(x.id)}"><strong>${esc(x.n)}</strong>${x.r ? `<span>Winner gets: ${esc(x.r)}</span>` : ''}${x.c ? `<span>Loser has to: ${esc(x.c)}</span>` : ''}</button>`).join('')}</div>
    ${list.length > shown.length ? `<button type="button" class="cc-chip cc-more" data-act="cc-set" data-k="sMore" data-v="1">Show all ${list.length}</button>` : ''}</div>`;
}
const ccState = () => (S.cc ||= { view: 'cat', q: '', f: 'all' });
function ccPick(id) {
  const c = ccFind(id); if (!c) return;
  const race = c.k === 'health' && !c.hs ? CC_RACE[c.m] : null;
  S.cc = { ...ccState(), pick: id, together: !c.solo || !!c.wp || c.k === 'health', win: 'total', goal: race ? race.def : c.hs === 'last' ? 7000 : null,
    preset: c.tpl === 'weekend-step-off' ? 2 : 7, custom: 10, name: '', prize: '', cons: '', people: [], err: '', lim: c.lim || 45,
    from: c.win ? c.win[0] : 0, to: c.win ? c.win[1] : 0, wd: 1, bed: 22 * 60 + 30, wake: 6 * 60 + 30, min: c.min || 20, steps: c.steps || 5000,
    team: 1000000, sending: false };
}
const ccDays = (k, c) => c.tpl === 'weekend-step-off' ? 2 : c.wd ? (k.together ? 28 : 4) : k.preset === 0 ? Math.max(2, Math.min(60, Number(k.custom) || 0)) : k.preset;
function ccRow(c) {
  const [b, bArt] = ccBadge(c);
  return `<button type="button" class="cc-row" data-act="cc-pick" data-id="${esc(c.id)}">${hubArt(c.art, 'cc-art')}
    <span class="cc-row-text"><b>${esc(c.t)}</b><span>${esc(c.s)}</span><em>${hubArt(bArt, 'cc-badge-art')}${esc(b)}${ccPhoneOnly(c) ? ' · start it in the app' : ''}</em></span></button>`;
}
function ccLibrary(k) {
  const q = (k.q || '').trim().toLowerCase();
  const pass = (c) => (!q || `${c.t} ${c.s}`.toLowerCase().includes(q))
    && (k.f === 'all' || (k.f === 'dev' && !!c.ww) || (k.f === 'nodev' && !c.ww) || (k.f === 'people' && (c.wp || !c.solo)) || (k.f === 'solo' && c.solo));
  const list = LIBRARY.filter(pass);
  const secs = k.view === 'dev' ? CC_DEVICES.map(([w, pic, has]) => [w, pic, list.filter(has)])
    : k.view === 'act' ? CC_ACTS.map(([id, w, pic]) => [w, pic, list.filter((c) => c.a === id)])
    : CC_GROUPS.map(([id, w]) => [w, CC_GROUP_ART[id], list.filter((c) => c.g === id)]);
  const chip = (id, w) => `<button type="button" class="cc-chip${k.f === id ? ' is-on' : ''}" data-act="cc-f" data-f="${id}">${w}</button>`;
  return `<section class="side-card cc-card">
      <div class="cc-lib-head"><div class="cc-title">${hubArt('nav-challenge-library', 'cc-head-art')}<div><h3>Challenge Library</h3><p>Every Challenge, by category, activity or device.</p></div></div>
        <div class="cc-seg"><button type="button" class="${k.view === 'cat' ? 'is-on' : ''}" data-act="cc-view" data-v="cat">By category</button><button type="button" class="${k.view === 'act' ? 'is-on' : ''}" data-act="cc-view" data-v="act">By activity</button><button type="button" class="${k.view === 'dev' ? 'is-on' : ''}" data-act="cc-view" data-v="dev">By device</button></div></div>
      <input class="cf-in cc-search" type="search" placeholder="Search ${LIBRARY.length} Challenges" value="${esc(k.q || '')}" data-cc-q aria-label="Search Challenges">
      <div class="cc-chips">${chip('all', 'All Challenges')}${chip('dev', 'Requires a Device')}${chip('nodev', 'No Device Required')}${chip('people', 'With people')}${chip('solo', 'On my own')}</div>
      ${secs.filter(([, , l]) => l.length).map(([w, pic, l]) => `<div class="cc-sec"><h4>${hubArt(pic, 'cc-sec-art')}${esc(w)}<span>${l.length}</span></h4><div class="cc-list">${l.map(ccRow).join('')}</div></div>`).join('')
    || '<p class="hub-note">No Challenge matches that search.</p>'}
    </section>`;
}
function ccStartCards() {
  const pop = CC_POPULAR.map(ccFind).filter(Boolean);
  return `<div class="cc-top">
      <section class="side-card cc-card"><h3 class="cc-h">${hubArt('nav-start-a-challenge', 'cc-h-art')}Popular</h3><div class="cc-list">${pop.map(ccRow).join('')}</div></section>
      <div class="cc-side">
        <button type="button" class="side-card cc-card cc-own" data-act="cc-pick" data-id="own">${hubArt('nav-make-your-own', 'cc-own-art')}<div><h3>Make your own</h3><p>Your own idea. You name it, pick how long, and play on your own or with people.</p></div></button>
        <button type="button" class="side-card cc-card cc-own" data-act="cp-open">${hubArt('couples-any-two-people', 'cc-own-art')}<div><h3>Couples Challenges</h3><p>Ideas and Challenges for two people.</p></div></button>
      </div>
    </div>`;
}
function ccSeg(field, opts, cur) {
  return `<div class="cc-seg">${opts.map(([v, w]) => `<button type="button" class="${String(cur) === String(v) ? 'is-on' : ''}" data-act="cc-set" data-k="${field}" data-v="${esc(v)}">${esc(w)}</button>`).join('')}</div>`;
}
const ccNum = (field, v, min, max, step, unit) => `<span class="cc-num"><input class="cf-in cf-num" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" value="${esc(v)}" data-cc-in="${field}"><span>${esc(unit)}</span></span>`;
const ccTime = (field, v, from, to) => { const o = []; for (let m = from; m <= to; m += 15) o.push(`<option value="${m % 1440}"${m % 1440 === v ? ' selected' : ''}>${ccClock(m % 1440)}</option>`); return `<select class="cf-in cc-sel" data-cc-in="${field}">${o.join('')}</select>`; };
function ccSetup(k, c) {
  const field = (label, body, note = '') => `<div class="cf"><span class="cf-l">${label}</span>${body}${note ? `<small>${note}</small>` : ''}</div>`;
  const race = c.k === 'health' && !c.hs ? CC_RACE[c.m] : null;
  const days = ccDays(k, c);
  const cards = [];
  // How to win
  if (race) {
    cards.push(field('How to win', ccSeg('win', [['total', 'Most in total'], ['goal', 'Daily goal']], k.win)
      + (k.win === 'goal' ? `<div class="cc-gap">${ccNum('goal', k.goal, race.min, race.max, race.step, race.unit)}</div>` : ''),
      k.win === 'goal' ? '1 point for each day you reach the goal. Most points wins.' : 'The highest total wins.'));
  } else if (c.k === 'health' && c.hs === 'last') {
    cards.push(field('Daily step goal', ccNum('goal', k.goal, 1000, 50000, 500, 'steps'), 'Reach it every day. Miss a day and you’re out. Last one standing wins.'));
  } else if (c.k === 'health' && c.hs === 'team') {
    cards.push(field('Team goal', ccNum('team', k.team, 10000, 100000000, 10000, 'steps'), 'Everyone’s steps add up toward one goal. You reach it or miss it together.'));
  } else if (c.k === 'health') {
    cards.push(field('How to win', '<p class="cc-p">Most in total. The highest total wins.</p>', c.dev ? `Only ${c.dev} workouts count; an iPhone or Apple Watch can’t tell this one apart.` : 'Counted from each person’s devices. Typed-in entries never count.'));
  } else if (c.k === 'book') {
    cards.push(field('How to win', '<p class="cc-p">Most pages read wins.</p>', 'Everyone reads their own book, and the phone checks each day\'s pages. Each person picks their book in the app.'));
  } else {
    const parts = [];
    if (c.k === 'st' && c.lim) parts.push(field(c.lim >= 60 ? 'Whole-phone limit' : 'Daily limit', ccNum('lim', k.lim, c.limMin, c.limMax, c.limStep, 'min a day'), 'Stay under it to earn the day. Screen Time on each iPhone checks it.'));
    if (c.k === 'st' && c.win) parts.push(field('Phone-free time', `<div class="cc-two"><label>From ${ccTime('from', k.from, 6 * 60, 23 * 60 + 15)}</label><label>To ${ccTime('to', k.to, 6 * 60 + 30, 23 * 60 + 45)}</label></div>`, 'At least 30 minutes, ending by 11:45 PM. Screen Time on each iPhone checks it.'));
    if (c.wd) parts.push(field('Which day', ccSeg('wd', CC_WEEKDAYS.map((w, i) => [i + 1, w.slice(0, 3)]), k.wd), `Unplugged one day a week for 4 weeks: ${CC_WEEKDAYS[k.wd - 1]}.`));
    if (c.k === 'wave' && c.min) parts.push(field('Daily minutes', ccNum('min', k.min, 10, 120, 5, 'min'), 'Counted from each person’s workouts in Apple Health. Typed-in workouts never count.'));
    if (c.k === 'wave' && /earlyToBed|steadySleep/.test(c.wave)) parts.push(field('Bedtime', ccTime('bed', k.bed, 20 * 60, 25 * 60), 'Each person can set their own on their phone; this is where everyone starts.'));
    if (c.k === 'wave' && /rise|steadySleep/.test(c.wave)) parts.push(field('Wake time', ccTime('wake', k.wake, 4 * 60, 10 * 60)));
    if (c.k === 'stepgoal' && k.together) parts.push(field('Daily steps', ccNum('steps', k.steps, 1000, 30000, 500, 'steps'), 'Counted from each person’s iPhone and Apple Watch.'));
    cards.push(field('To earn a point each day', `<p class="cc-p">${esc(c.sc)}</p>`) + parts.join(''));
  }
  // How long
  if (c.tpl === 'weekend-step-off') cards.push(field('How long', '<p class="cc-p">Saturday and Sunday.</p>', new Date().getDay() === 6 ? 'Starts today.' : 'It has to start on a Saturday: start this one on Saturday.'));
  else if (c.wd) cards.push(field('How long', `<p class="cc-p">4 weeks, one day a week.</p>`));
  else cards.push(field('How long', ccSeg('preset', [[3, '3 days'], [7, '7 days'], [14, '14 days'], [30, '30 days'], [0, 'Other']], k.preset)
    + (k.preset === 0 ? `<div class="cc-gap">${ccNum('custom', k.custom, 2, 60, 1, 'days')}</div>` : ''), `${days} days. Starts today.`));
  // Play
  const canSolo = !!c.solo && c.k !== 'health' && !c.wp, canPeople = c.k !== 'scale';
  if (canSolo && canPeople) cards.push(field('Play', ccSeg('together', [['false', 'On my own'], ['true', 'With people']], String(k.together))));
  const scoring = c.k === 'health' || c.k === 'book' ? '' : k.together
    ? '1 point for each successful day. 0 for a missed day. Most points wins. Tied? The longer streak wins. Still tied? You share the win.'
    : `1 point for each successful day. 0 for a missed day. Your goal: ${days - Math.floor(days / 7)} successful days out of ${days}.`;
  if (scoring) cards.push(field('Scoring', `<p class="cc-p">${scoring}</p>`));
  if (c.own) cards.unshift(field('Your Challenge', `<input class="cf-in" maxlength="60" placeholder="e.g. No sweets after 8 PM" value="${esc(k.name)}" data-cc-in="name">`, 'This is what everyone checks in on each day.'));
  else cards.push(field('Name · optional', `<input class="cf-in" maxlength="60" placeholder="e.g. Thanksgiving Step Battle" value="${esc(k.name)}" data-cc-in="name">`));
  if (k.together) {
    const team = c.hs === 'team';
    cards.push(field('At stake · optional', `<div class="cc-stake"><label>${hubArt('result-prize', 'cc-stake-art')}<span>${team ? 'Everyone gets' : 'Winner gets'}</span><input class="cf-in" maxlength="80" value="${esc(k.prize)}" data-cc-in="prize" placeholder="e.g. Dinner of their choice"></label>
      <label>${hubArt('result-consequence', 'cc-stake-art')}<span>${team ? 'Everyone has to' : 'Loser has to'}</span><input class="cf-in" maxlength="80" value="${esc(k.cons)}" data-cc-in="cons" placeholder="e.g. Do the dishes"></label>
      ${ccIdeas(k, team)}</div>`, 'Everyone sees it and has to accept it.'));
    const people = ((S.overview || {}).connections || []).filter((x) => x.status === 'accepted');
    const firsts = people.map((p) => p.first_name || 'Someone');
    const pName = (p, i) => (firsts.filter((x) => x === firsts[i]).length > 1 && p.last_name ? `${firsts[i]} ${String(p.last_name).charAt(0)}.` : firsts[i]);
    cards.push(field('Invite people', people.length ? `<div class="cc-people">${people.map((p, i) => `<button type="button" class="cc-person${k.people.includes(p.user_id) ? ' is-on' : ''}" data-act="cc-person" data-id="${esc(p.user_id)}"><span class="cc-pn"><strong>${esc(pName(p, i))}</strong>${p.my_label ? `<small>${esc(p.my_label)}</small>` : ''}</span><span class="cc-check" aria-hidden="true">${k.people.includes(p.user_id) ? '✓' : ''}</span></button>`).join('')}</div>`
      : '<p class="cc-p">Your Connections show here. Add people in the InneRISE app.</p>', 'It starts today. Anyone who accepts later joins from that day, starting at 0 points.'));
  }
  const [b, bArt] = ccBadge(c);
  const phoneOnly = ccPhoneOnly(c);
  const sat = c.tpl === 'weekend-step-off' && new Date().getDay() !== 6;
  const btn = phoneOnly || sat ? '' : `<button type="button" class="hub-joinbtn" data-act="cc-create"${k.sending ? ' disabled' : ''}>${k.sending ? 'Starting…' : 'Start Challenge'}</button>`;
  return `<section class="side-card cc-card cc-picked">${hubArt(c.art, 'cc-big-art')}<div class="cc-row-text"><b>${esc(c.t)}</b><span>${esc(c.s)}</span><em>${hubArt(bArt, 'cc-badge-art')}${esc(b)}</em></div>
      <button type="button" class="btn btn-sm" data-act="cc-change">Change</button></section>
    <section class="side-card cf-form cc-form">${cards.join('')}
      ${phoneOnly ? `<p class="hub-note">${c.k === 'scale' ? 'Your weight never leaves your phone, so this one starts in the InneRISE app.' : 'You pick your learning app on your iPhone, so this one starts in the InneRISE app.'}</p>` : ''}
      ${k.err ? `<p class="form-error" role="alert">${esc(k.err)}</p>` : ''}
      <div class="cf-acts">${btn}</div></section>`;
}
// Couples Challenges on the website (Ethan 12-21 11:40 PM + 11:57 PM): the app's three parts, same server calls, same pictures.
const CP_MOODS = [['easygoing', 'Easygoing'], ['playful', 'Playful'], ['flirty', 'Flirty'], ['romantic', 'Romantic'], ['adventurous', 'Adventurous'], ['bolder', 'A Little Bolder']];
const CP_MOOD_SENT = { easygoing: 'custom-leaf', playful: 'content-gambling', flirty: 'challenge-date-night-unplugged', romantic: 'reaction-heart', adventurous: 'activity-adventures', bolder: 'reaction-fire' };
const CP_KIND_ART = { chemistry: 'content-drugs-alcohol', bolder: 'reaction-fire', romance: 'reaction-heart', adventure: 'activity-adventures', knowYou: 'reflect-note', together: 'couples-stronger-together' };
const CP_CAT_ART = { 'Getting to Know You': 'couples-category-know-you', 'A Little Chemistry': 'couples-category-chemistry', 'Just for Laughs': 'couples-category-laughs',
  'Adventure & Discovery': 'couples-category-adventure', Romance: 'couples-category-romance', 'A Little Bolder': 'couples-category-bolder', 'Stronger Together': 'couples-stronger-together', 'Surprise Me': 'couples-category-surprise' };
const CP_CATS = Object.keys(CP_CAT_ART);
// Chemistry, Romance and A Little Bolder start off until the person turns them on in the app (the app's defaults).
const CP_OFF_BY_DEFAULT = new Set(['A Little Chemistry', 'Romance', 'A Little Bolder']);
const CP_KIND_CAT = { chemistry: 'A Little Chemistry', bolder: 'A Little Bolder', romance: 'Romance' };
const CP_REASONS = { already_paired: 'You’re already paired with someone.', not_available: 'That person can’t do Couples Challenges.', three_at_a_time: 'You can have 3 going at a time.',
  already_going: 'That one is already going.', too_many_going: 'You have as many going as you can.', title: 'That name is too long.', days: 'Pick a length.' };
const cpState = () => (S.cp ||= { tab: 'each', mood: 'easygoing', cat: CP_CATS[0], pick: null, to: '', err: '', sent: '' });
function cpShown(cat, cp) {
  const ch = ((cp.prefs || {}).choices || {})[cat];
  return ch ? ch !== 'no' : !CP_OFF_BY_DEFAULT.has(cat);
}
async function cpLoad() {
  const cp = cpState(); if (cp.loading || cp.data) return;
  cp.loading = true;
  const get = (f) => fetch(new URL(`./couples/${f}.json?v=cp1222`, import.meta.url)).then((r) => r.json());
  try {
    const [all, ideas, each, status, prefs] = await Promise.all([get('CouplesChallenges'), get('WhatsNextIdeas'), get('ChallengeEachOther'),
      typeof rpc.meCouplesStatus === 'function' ? rpc.meCouplesStatus().catch(() => null) : null,
      typeof rpc.meCouplesPrefs === 'function' ? rpc.meCouplesPrefs().catch(() => null) : null]);
    cp.data = { all: all.challenges, ideas: ideas.ideas, each: each.challenges, kinds: each.kinds };
    cp.status = status; cp.prefs = prefs;
  } catch (e) { cp.err = 'Couples Challenges didn’t load. Reload the page to try again.'; }
  cp.loading = false; render();
}
function cpRow(item, art, sub, i) {
  return `<button type="button" class="cc-row" data-act="cp-pick" data-i="${i}">${art ? hubArt(art, 'cc-art') : ''}<span class="cc-row-text"><b>${esc(item.name)}</b><span>${esc(sub)}</span></span></button>`;
}
function cpDetail(cp) {
  const { item, art } = cp.pick, pair = (cp.status || {}).pair, paired = pair && pair.status === 'active';
  const partner = paired ? String(pair.partner_name || 'your partner').split(' ')[0] : '';
  const people = ((S.overview || {}).connections || []).filter((x) => x.status === 'accepted');
  const text = item.text || item.idea || item.details || '';
  const facts = [item.days ? `${item.days} ${item.days === 1 ? 'day' : 'days'}` : '', item.time, item.budget ? `${item.budget} cost` : '', item.setting ? (item.setting === 'home' ? 'At home' : item.setting === 'out' ? 'Out' : item.setting) : ''].filter(Boolean).join(' · ');
  const who = paired ? '' : `<div class="cf"><span class="cf-l">Send to</span>${people.length ? `<div class="cc-people">${people.map((p) => `<button type="button" class="cc-person${cp.to === p.user_id ? ' is-on' : ''}" data-act="cp-to" data-id="${esc(p.user_id)}"><span class="cc-pn"><strong>${esc([p.first_name, p.last_name].filter(Boolean).join(' ') || 'Someone')}</strong></span>${cp.to === p.user_id ? '<span class="cc-check">✓</span>' : ''}</button>`).join('')}</div>` : '<p class="cc-p">Your Connections show here. Add people in the InneRISE app.</p>'}<small>They get it as a Couples invite. Couples Challenges are for two adults.</small></div>`;
  const btn = cp.sent ? '' : `<button type="button" class="hub-joinbtn" data-act="cp-send"${cp.sending ? ' disabled' : ''}>${cp.sending ? 'Sending…' : paired ? (cp.pick.type === 'all' ? `Start with ${esc(partner)}` : `Send to ${esc(partner)}`) : 'Send invite'}</button>`;
  return `<section class="side-card cc-card cc-picked">${hubArt(art, 'cc-big-art')}<div class="cc-row-text"><b>${esc(item.name)}</b><span>${esc(text)}</span>${facts ? `<em>${esc(facts)}</em>` : ''}</div>
      <button type="button" class="btn btn-sm" data-act="cp-back">Change</button></section>
    <section class="side-card cf-form cc-form">${who}
      ${cp.sent ? `<p class="hub-note">${esc(cp.sent)}</p>` : ''}${cp.err ? `<p class="form-error" role="alert">${esc(cp.err)}</p>` : ''}
      <div class="cf-acts">${btn}</div></section>`;
}
function couplesPage() {
  const cp = cpState();
  if (!cp.data) { cpLoad(); return `<p class="hub-hello">${cp.err ? esc(cp.err) : 'Loading Couples Challenges…'}</p>`; }
  if (cp.status && cp.status.allowed === false) return `<section class="side-card cc-card"><p class="cc-p">Couples Challenges are for adults. They aren’t available on this account.</p></section>
    <div class="cf-acts"><button type="button" class="btn" data-act="cp-close">Back</button></div>`;
  if (cp.pick) return cpDetail(cp);
  const tabs = ccSeg('cpTab', [['each', 'Challenge Each Other'], ['move', 'Make a Move'], ['all', 'All Couples Challenges']], cp.tab).replaceAll('data-act="cc-set"', 'data-act="cp-set"');
  let body = '', list = [];
  if (cp.tab === 'each') {
    const kinds = Object.keys(cp.data.kinds).filter((k) => !CP_KIND_CAT[k] || cpShown(CP_KIND_CAT[k], cp));
    body = kinds.map((k) => { const items = cp.data.each.filter((x) => x.kind === k); return `<h3 class="cc-h">${hubArt(CP_KIND_ART[k], 'cc-h-art')}${esc(cp.data.kinds[k])}</h3><div class="cc-list">${items.map((x) => { list.push({ type: 'each', item: x, art: x.art, sent: x.art || CP_KIND_ART[x.kind] }); return cpRow(x, x.art, x.text, list.length - 1); }).join('')}</div>`; }).join('');
  } else if (cp.tab === 'move') {
    const moods = CP_MOODS.filter(([m]) => m !== 'bolder' || cpShown('A Little Bolder', cp));
    if (!moods.some(([m]) => m === cp.mood)) cp.mood = moods[0][0];
    const chips = `<div class="cc-chips">${moods.map(([m, w]) => `<button type="button" class="cc-chip${cp.mood === m ? ' is-on' : ''}" data-act="cp-set" data-k="mood" data-v="${m}">${hubArt(`couples-mood-${m}`, 'cc-chip-art')}${esc(w)}</button>`).join('')}</div>`;
    const items = cp.data.ideas.filter((x) => x.mood === cp.mood);
    body = `<p class="cc-p">Pick a mood, get an idea, send it.</p>${chips}<div class="cc-list">${items.map((x) => { list.push({ type: 'move', item: x, art: `couples-mood-${x.mood}`, sent: CP_MOOD_SENT[x.mood] }); return cpRow(x, '', x.idea, list.length - 1); }).join('')}</div>`;
  } else {
    const cats = CP_CATS.filter((c) => cpShown(c, cp));
    if (!cats.includes(cp.cat)) cp.cat = cats[0];
    const chips = `<div class="cc-chips">${cats.map((c) => `<button type="button" class="cc-chip${cp.cat === c ? ' is-on' : ''}" data-act="cp-set" data-k="cat" data-v="${esc(c)}">${hubArt(CP_CAT_ART[c], 'cc-chip-art')}${esc(c)}</button>`).join('')}</div>`;
    const items = cp.data.all.filter((x) => x.category === cp.cat);
    body = `${chips}<div class="cc-list">${items.map((x) => { list.push({ type: 'all', item: x, art: CP_CAT_ART[x.category], sent: CP_CAT_ART[x.category] }); return cpRow(x, CP_CAT_ART[x.category], x.details, list.length - 1); }).join('')}</div>`;
  }
  cp.list = list;
  const pair = (cp.status || {}).pair;
  const head = pair && pair.status === 'active' ? `With ${esc(String(pair.partner_name || 'your partner').split(' ')[0])}.` : 'Pick one and send it to the person you’re with.';
  return `<section class="side-card cc-card cc-picked">${hubArt('couples-any-two-people', 'cc-big-art')}<div class="cc-row-text"><b>Couples Challenges</b><span>Ideas and Challenges for two people. ${head}</span></div>
      <button type="button" class="btn btn-sm" data-act="cp-close">Back</button></section>
    <section class="side-card cc-card">${tabs}${body}</section>`;
}
async function cpSend() {
  const cp = cpState(), p = cp.pick; if (!p || cp.sending) return;
  const pair = (cp.status || {}).pair, paired = pair && pair.status === 'active';
  if (!paired && !cp.to) { cp.err = 'Pick who to send it to.'; render(); return; }
  if (typeof rpc.meCouplesSend !== 'function') { cp.err = 'Reload the page to send from here.'; render(); return; }
  const kind = p.type === 'move' ? 'move' : 'challenge', title = String(p.item.name).slice(0, 60), details = String(p.item.text || p.item.idea || p.item.details || '').slice(0, 500);
  cp.sending = true; cp.err = ''; render();
  try {
    let r;
    if (paired && p.type === 'all') r = await rpc.meCouplesStart({ p_slug: p.item.id });
    else if (paired) r = await rpc.meCouplesSend({ p_kind: kind, p_title: title, p_details: details, p_pic: p.sent });
    else r = await rpc.meCouplesInviteWith({ p_to: cp.to, p_kind: kind, p_title: title, p_details: details, p_pic: p.sent });
    if (r && r.ok === false) cp.err = CP_REASONS[r.reason] || 'That didn’t go through. Try again.';
    else cp.sent = paired ? (p.type === 'all' ? 'Started. It’s in Couples in the app for both of you.' : 'Sent. They’ll see it in the app.') : 'Invite sent. Once they accept, it’s in Couples for both of you.';
  } catch (e) { cp.err = CP_REASONS[e.code] || e.message || 'That didn’t go through. Try again.'; }
  cp.sending = false; render();
}
function hubCreate() {
  if (S.cp) return couplesPage();
  const k = ccState(), c = k.pick && ccFind(k.pick);
  if (k.done) return `<section class="side-card cc-card cc-picked">${hubArt('result-goal-reached', 'cc-big-art')}<div class="cc-row-text"><b>${esc(k.done)}</b><span>It started today${k.doneInvited ? ` and ${k.doneInvited} ${k.doneInvited === 1 ? 'person was' : 'people were'} invited` : ''}. It shows under Current Challenges.</span></div>
      <a class="btn btn-sm" href="${esc(hubUrl('friends'))}">Open</a></section>
    <div class="cf-acts"><button type="button" class="btn" data-act="cc-again">Start another</button></div>`;
  return c ? ccSetup(k, c) : `<p class="hub-hello">Pick a Challenge to set its goal, length, people and stakes.</p>${ccStartCards()}${ccLibrary(k)}`;
}
const CC_ERRORS = { plus_required: 'Challenges with people need InneRISE Plus.', not_signed_in: 'Sign in again to start a Challenge.', title_required: 'Give it a name.' };
async function ccCreate() {
  const k = ccState(), c = ccFind(k.pick); if (!c || k.sending) return;
  const days = ccDays(k, c), title = (k.name || '').trim() || c.t;
  if (c.own && !(k.name || '').trim()) { k.err = 'Give your Challenge a name.'; render(); return; }
  if (k.together && !k.people.length) { k.err = 'Pick at least one person to invite.'; render(); return; }
  if (c.k === 'st' && c.win && (((k.to - k.from + 1440) % 1440) < 30)) { k.err = 'The phone-free time needs to be at least 30 minutes.'; render(); return; }
  const base = { title, days };
  if (k.together) { base.opponents = k.people; if (k.prize.trim()) base.prize = k.prize.trim(); if (k.cons.trim()) base.consequence = k.cons.trim(); }
  let call;
  if (c.k === 'book') call = () => rpc.meChallengeCreateReading(base);
  else if (c.k === 'health' || (c.k === 'stepgoal' && k.together)) {
    const m = c.k === 'stepgoal' ? 'steps' : c.m;
    const scoring = c.k === 'stepgoal' ? 'health_goal' : c.hs ? `health_${c.hs}` : k.win === 'goal' ? 'health_goal' : 'health_total';
    const goal = c.k === 'stepgoal' ? k.steps : scoring === 'health_team' ? Number(k.team) : scoring === 'health_total' ? null : ccStored(m, Number(k.goal));
    call = () => rpc.meChallengeCreateHealth({ ...base, metric: m, scoring, goal });
  } else {
    let tpl = c.tpl;
    if (c.k === 'st' && c.win) tpl = `${c.tpl}|w${k.from}-${k.to}`;
    else if (c.wd) tpl = `${c.tpl}|d${k.wd}`;
    else if (c.k === 'wave' && /earlyToBed|steadySleep|rise/.test(c.wave)) tpl = `${c.tpl}|s${k.bed}-${k.wake}`;
    else if (c.k === 'st' && c.lim) tpl = `${c.tpl}|${k.lim}`;
    else if (c.k === 'wave' && c.min) tpl = `${c.tpl}|${k.min}`;
    const self = c.k === 'self';
    call = () => rpc.meChallengeCreate({ ...base, template: tpl, scoring: self ? 'checkins' : 'days_kept', measure: self ? 'self' : 'verified' });
  }
  if (typeof rpc.meChallengeCreate !== 'function') { k.err = 'Reload the page to start a Challenge from here.'; render(); return; }
  k.sending = true; k.err = ''; render();
  try {
    await call();
    S.cc = { view: k.view, q: '', f: 'all', done: title, doneInvited: k.together ? k.people.length : 0 };
    S.overview = await rpc.connectOverview().catch(() => S.overview);
  } catch (e) { k.err = CC_ERRORS[e.code] || e.message || 'That didn’t go through. Try again.'; }
  finally { if (S.cc === k) k.sending = false; render(); }
}
// The four parts sit in the left column under Challenges & Adventures (Ethan 12-21 8:24 PM).
function hubSubNav() {
  const tab = param('ch') ? 'friends' : hubTab(), d = hubData();
  return `<div class="nav-sub">${HUB_TABS.filter(([k]) => k !== 'overview').map(([k, w, pic]) => `<a class="nav-sub-link${k === tab ? ' is-on' : ''}" href="${esc(hubUrl(k))}"${k === tab ? ' aria-current="true"' : ''}>${hubArt(pic, 'nav-sub-art')}<span>${esc(w)}</span>${k !== 'overview' ? `<small>${d.count[k]}</small>` : ''}</a>`).join('')}</div>`;
}
// A greeting at the top of Challenges on holidays, by the person's own local date (Ethan 12-24 11:21 PM: "after midnight ... Merry Christmas ... and we got to do that for every holiday")
function holidayToday(d = new Date()) {
  const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
  const nth = (mon, wd, n) => { const f = new Date(y, mon - 1, 1).getDay(); return 1 + ((wd - f + 7) % 7) + (n - 1) * 7; };
  const last = (mon, wd) => { const e = new Date(y, mon, 0); return e.getDate() - ((e.getDay() - wd + 7) % 7); };
  const easter = (() => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, dd = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - dd - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, mm = Math.floor((a + 11 * h + 22 * l) / 451); const mo = Math.floor((h + l - 7 * mm + 114) / 31); return [mo, ((h + l - 7 * mm + 114) % 31) + 1]; })();
  const list = [
    [1, 1, 'Happy New Year!', 'couples-x-wrapped-gift'], [2, 14, "Happy Valentine's Day!", null], [3, 17, "Happy St. Patrick's Day!", null],
    [easter[0], easter[1], 'Happy Easter!', null], [5, nth(5, 0, 2), "Happy Mother's Day!", null], [5, last(5, 1), 'Honoring all who served this Memorial Day', null],
    [6, nth(6, 0, 3), "Happy Father's Day!", null], [7, 4, 'Happy Fourth of July!', null], [9, nth(9, 1, 1), 'Happy Labor Day!', null],
    [10, 31, 'Happy Halloween!', null], [11, nth(11, 4, 4), 'Happy Thanksgiving!', null], [12, 24, 'Merry Christmas Eve!', 'couples-x-wrapped-gift'],
    [12, 25, 'Merry Christmas!', 'couples-x-wrapped-gift'], [12, 31, "Happy New Year's Eve!", null],
  ];
  const h = list.find(([mo, dy]) => mo === m && dy === day);
  return h ? { text: h[2], art: h[3] } : null;
}
// Christmas: slots for Ethan's own art (12-25 12:00 AM), used exactly as he makes it. Nothing shows until both files exist
// and XMAS_ART is switched on after his yes. Blinking = a moving glow over his lights; his picture itself never changes.
const XMAS_ART = true;   // Ethan 12-25 7:36 AM: approved look, his bow, on every Challenge
const isXmas = () => { const h = holidayToday(); return XMAS_ART && !!h && /Christmas/.test(h.text); };
function xmasLights() {
  return `<div class="xmas-lights" aria-hidden="true">${xmasPic('christmas-lights', '')}</div>`;
}
function holidayBanner() {
  if (!isXmas()) return '';
  return `<div class="xmas-banner" role="note">${xmasPic('christmas-banner', 'Merry Christmas')}</div>`;
}
// blinking art (animated WebP from the approved APNG); a still picture when Reduce Motion is on
function xmasPic(n, alt) {
  return `<picture><source srcset="../assets/holiday/${n}.png" media="(prefers-reduced-motion: reduce)"><img src="../assets/holiday/${n}.webp?v=x1225" alt="${alt}" decoding="async"></picture>`;
}

// New Year on Home and every Challenge, matching iPhone 80 (NewYearBanner.swift), by the person's own local day (Ethan 12-29).
// Dec 31: sparklers | NEW YEAR'S EVE / flip clock to local midnight / until 2027 | fireworks on Home; his Eve banner + disco
// ball, streamers and confetti on each Challenge. Jan 1: his sunrise + "Happy New Year!" on Home; his Day banner on Challenges.
// Plain white words, no gold, no glow. Nothing at all on other days.
function nyLook(d = new Date()) {
  const m = d.getMonth() + 1, day = d.getDate();
  if (m === 12 && day === 31) return { eve: true, year: d.getFullYear() + 1 };
  if (m === 1 && day === 1) return { eve: false, year: d.getFullYear() };
  return null;
}
const nyKey = (l) => (l ? `${l.eve ? 'eve' : 'day'}${l.year}` : '');
function nyLeft(d = new Date()) {
  const mid = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  return Math.min(86399, Math.max(0, Math.floor((mid - d) / 1000)));
}
const nyDigits = (s) => { const p = (n) => String(n).padStart(2, '0'); return p(Math.floor(s / 3600)) + p(Math.floor((s % 3600) / 60)) + p(s % 60); };
function nySpoken(s) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  if (!h && !m) return 'Less than a minute until midnight';
  return [h ? `${h} ${h === 1 ? 'hour' : 'hours'}` : '', m ? `${m} ${m === 1 ? 'minute' : 'minutes'}` : ''].filter(Boolean).join(' ') + ' until midnight';
}
function nyClock(s) {
  const d = nyDigits(s), card = (i) => `<span class="ny-card" data-i="${i}">${d[i]}</span>`;
  return `<span class="ny-pair">${card(0)}${card(1)}</span><span class="ny-colon">:</span><span class="ny-pair">${card(2)}${card(3)}</span><span class="ny-colon">:</span><span class="ny-pair">${card(4)}${card(5)}</span>`;
}
const nyImg = (n, cls) => `<img class="${cls}" src="../assets/holiday/ny-${n}.webp?v=ny1230" alt="">`;
function nyHome() {
  const l = nyLook();
  if (!l) return '';
  if (l.eve) {
    const left = nyLeft();
    return `<section class="ny-home ny-eve" role="timer" aria-label="New Year's Eve. Countdown until ${l.year}">
      <div class="ny-art" aria-hidden="true">${nyImg('sparklers', 'ny-spark')}${nyImg('fireworks', 'ny-fire')}</div>
      <div class="ny-mid"><div class="ny-words">NEW YEAR&#39;S EVE</div>
        <div class="ny-clock" data-ny-clock aria-hidden="true">${nyClock(left)}</div>
        <div class="ny-until">until ${l.year}</div><span class="sr-only" data-ny-spoken>${esc(nySpoken(left))}</span></div></section>`;
  }
  return `<section class="ny-home ny-day" role="note" aria-label="Happy New Year! A new year. A fresh start.">
    ${nyImg('sunrise-dawn', 'ny-sun')}<div class="ny-hny"><div class="ny-h">Happy New Year!</div><div class="ny-sub">A new year. A fresh start.</div></div></section>`;
}
function nyChallenge() {
  const l = nyLook();
  if (!l) return '';
  // Dec 31: the flip-card countdown to local midnight in the banner's empty middle, between NEW YEAR'S EVE and UNTIL 2027 (Ethan 12-31 10:04 AM)
  return `<div class="ny-banner" role="${l.eve ? 'timer' : 'note'}" aria-label="${l.eve ? `New Year's Eve. Countdown until ${l.year}` : `Happy New Year! ${l.year}`}">${nyImg(l.eve ? 'banner-eve' : 'banner-day', l.eve ? 'ny-banner-img ny-eve-img' : 'ny-banner-img')}${l.eve ? `<div class="ny-bcol" aria-hidden="true"><div class="ny-bw1">NEW YEAR'S EVE</div><div class="ny-clock ny-bclock" data-ny-clock>${nyClock(nyLeft())}</div><div class="ny-bw2">UNTIL ${l.year}</div></div>` : ''}</div>
    <div class="ny-decor" aria-hidden="true">${nyImg('confetti', 'ny-confetti')}${nyImg('streamers', 'ny-streamers')}<span class="ny-ball">${nyImg('disco-ball', 'ny-ball-img')}<span class="ny-glint">✦</span></span></div>`;
}
// The Challenge page's TIME LEFT flip clock, as on the phones (Ethan's approved design "I", Dec 15; website Ethan 12-31 10:04 AM):
// days : hours : min : sec to midnight after the last day, by the person's own clock. On the last day the digits are red,
// except the 0s before the first other digit.
function tlEnd(c) {
  if (!c || !c.ends_on) return null;
  const [y, m, d] = String(c.ends_on).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d + 1).getTime();
}
const tlLeftOf = (end) => Math.max(0, Math.floor((end - Date.now()) / 1000));
function tlGroups(left) {
  const p = (n) => String(n).padStart(2, '0');
  const g = [String(Math.floor(left / 86400)), p(Math.floor((left % 86400) / 3600)), p(Math.floor((left % 3600) / 60)), p(left % 60)];
  const last = left < 86400; let lead = true;
  return g.map((x) => [...x].map((v) => { if (v !== '0') lead = false; return { v, red: last && !lead }; }));
}
function tlClock(left) {
  const caps = ['days', 'hours', 'min', 'sec'];
  let i = 0;
  return tlGroups(left).map((g, n) => `${n ? '<span class="ny-colon">:</span>' : ''}<span class="tl-group"><span class="ny-pair">${g.map((d) => `<span class="ny-card${d.red ? ' tl-red' : ''}" data-i="${i++}">${d.v}</span>`).join('')}</span><span class="tl-cap">${caps[n]}</span></span>`).join('');
}
function tlLine(left, end, c) {
  if (left > 0) return left < 86400 ? 'Ends tonight at midnight' : `Ends ${new Date(end - 60e3).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })} at midnight`;
  const fin = new Date(end + 19 * 3600e3);
  return fin <= new Date() ? 'Finished. Final results are in.' : `Provisional standings, final by ${fin.toLocaleDateString('en-US', { weekday: 'short' })} 7 PM`;
}
function tlSpoken(left) { return `Time left: ${Math.floor(left / 86400)} days, ${Math.floor((left % 86400) / 3600)} hours, ${Math.floor((left % 3600) / 60)} minutes`; }
function tlCard(c) {
  const end = tlEnd(c);
  if (end == null || (c.starts_on && daysFrom(c.starts_on) > 0)) return '';
  const left = tlLeftOf(end);
  return `<section class="tl-card" data-tl-end="${end}" role="timer" aria-label="${esc(tlSpoken(left))}"><div class="tl-label">${icon('clock')}<span>TIME LEFT</span></div>
    <div class="tl-clock" aria-hidden="true">${tlClock(left)}</div><div class="tl-line">${esc(tlLine(left, end, c))}</div></section>`;
}
function tlTick() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-tl-end]').forEach((el) => {
    const end = Number(el.dataset.tlEnd), left = tlLeftOf(end), clock = el.querySelector('.tl-clock');
    const digits = tlGroups(left).flat(), cards = clock.querySelectorAll('.ny-card');
    if (cards.length !== digits.length) clock.innerHTML = tlClock(left);
    else cards.forEach((c, i) => {
      const d = digits[i];
      c.classList.toggle('tl-red', d.red);
      if (c.textContent === d.v) return;
      c.textContent = d.v;
      if (!still) { c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip'); }
    });
    const line = el.querySelector('.tl-line'), t = tlLine(left, end);
    if (line.textContent !== t) line.textContent = t;
    el.setAttribute('aria-label', tlSpoken(left));
  });
}
setInterval(tlTick, 1000);

// Every second: the flip cards that changed fold over; at local midnight (or on coming back after it) the page redraws.
let nyShown = nyKey(nyLook());
function nyTick() {
  const key = nyKey(nyLook());
  if (key !== nyShown) { nyShown = key; render(); return; }
  const els = document.querySelectorAll('[data-ny-clock]');
  if (!els.length) return;
  const left = nyLeft(), d = nyDigits(left), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  els.forEach((el) => el.querySelectorAll('.ny-card').forEach((c) => {
    const v = d[Number(c.dataset.i)];
    if (c.textContent === v) return;
    c.textContent = v;
    if (!still) { c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip'); }
  }));
  document.querySelectorAll('[data-ny-spoken]').forEach((e) => { const t = nySpoken(left); if (e.textContent !== t) e.textContent = t; });
}
setInterval(nyTick, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) nyTick(); });

function hubPage() {
  const chId = param('ch');
  if (chId && section() === 'challenges') return challengeDetail(((S.overview || {}).challenges || []).find((c) => String(c.id) === chId));
  const tab = hubTab(), d = hubData();
  const canStart = !!rpc.adventureStart && S.role !== 'child';
  const t = [...HUB_TABS, ...HUB_PAGES].find(([k]) => k === tab);
  const body = tab === 'adventures' ? adventuresPage(true) : tab === 'friends' ? hubFriends(d) : tab === 'completed' ? hubCompleted(d)
    : S.hubSample && S.hubSampleTab === tab && ['sponsored', 'workplace', 'school'].includes(tab) && hubSampleFind(S.hubSample) ? hubSamplePage(hubSampleFind(S.hubSample))
    : tab === 'sponsored' ? hubSponsored() : tab === 'workplace' ? hubOrg(HUB_WORK) : tab === 'school' ? hubOrg(HUB_SCHOOL)
    : tab === 'find' ? hubFind() : tab === 'create' ? hubCreate() : hubOverview(d);
  const navBtn = (cls) => ([k, w, pic]) => `<a class="${cls}-btn${k === tab ? ' is-on' : ''}" href="${esc(hubUrl(k))}"${k === tab ? ' aria-current="page"' : ''}>${hubArt(pic, `${cls}-art`)}<span>${esc(cls === 'hx-mnav' ? w.replace('Friends & Family', 'Friends').replace('My Adventures', 'Adventures') : w)}</span>${cls === 'hub-nav' && k !== 'overview' ? `<small>${d.count[k]}</small>` : ''}</a>`;
  return `<div class="hub-shell"><header class="page-head hub-head"><div class="page-head-text"><h1 class="page-title">Challenges &amp; Adventures</h1></div>
      <div class="hub-acts"><a class="btn stat-edit${tab === 'find' ? ' is-on' : ''}" href="${esc(hubUrl('find'))}">Find an adventure</a><a class="btn stat-edit${tab === 'create' ? ' is-on' : ''}" href="${esc(hubUrl('create'))}">Create a Challenge</a></div></header>
    ${S.note ? `<p class="form-error" role="alert">${esc(S.note)}</p>` : ''}
    <div class="hub-body"><div class="hx-mnav" style="--m:3">${HUB_TABS.filter(([k]) => k !== 'overview').map(navBtn('hx-mnav')).join('')}</div>
      <div class="hub-main"><h2 class="hub-h2">${esc(t[1])}</h2>${body}</div></div></div>`;
}

function adventuresPage(embed) {
  const canStart = !!rpc.adventureStart && S.role !== 'child';
  if (canStart && param('start') && !S.advStart && !S.advStartSeen) { S.advStartSeen = true; S.advStart = { tid: null, mode: 'solo', people: [], label: '', late: 'from_start', days: 0 }; }
  const head = embed ? (embed === true && canStart && !S.advStart ? '<div class="hub-acts" style="margin-bottom:14px"><button type="button" class="btn stat-edit" data-act="adv-start-open">Start an adventure</button></div>' : '') + (S.advFlash ? `<p class="adv-flash" role="status">${esc(S.advFlash)}</p>` : '') + advStartPanel() : `<header class="page-head"><div class="page-head-text"><h1 class="page-title">Virtual Adventures</h1>
    <p class="page-sub">Your adventures, with the same progress as the InneRISE app.</p></div>
    ${S.adventures && !S.partError && canStart && !S.advStart ? '<button type="button" class="btn stat-edit" data-act="adv-start-open">Start an adventure</button>' : ''}</header>`
    + (S.advFlash ? `<p class="adv-flash" role="status">${esc(S.advFlash)}</p>` : '') + advStartPanel();
  if (embed === 'preview' && (S.partError || !S.adventures)) return '';
  if (S.partError) return head + partError();
  if (!S.adventures) return head + loadingCard();
  const mine = (S.adventures.mine || []).filter((r) => r.template);
  const done = (r) => !!r.completed_on;
  // ?adv=appalachian_trail (from a Home card): just that adventure's races.
  const only = param('adv');
  const pick = only ? mine.filter((r) => advTid(r) === only) : mine;
  const going = pick.filter((r) => !done(r) && ['active', 'paused'].includes(r.status));
  const finished = pick.filter(done);
  // Who it's with, the app's own words (Adventures.swift whoLine): "Just you", "Side by Side · 2", "Shared Goal · 4", "Compete · 3".
  const whoLine = (r) => {
    const n = (r.members || []).length, mode = r.mode, who = r.who || (mode === 'solo' ? 'solo' : mode ? 'group' : 'solo');
    if (mode === 'compete') return `Compete · ${n}`;
    if (mode === 'side_by_side') return `Side by Side · ${n}`;
    if (who === 'solo') return 'Just you';
    if (who === 'group') return ({ shared_goal: 'Shared Goal', side_by_side: 'Side by Side', compete: 'Compete' }[mode] || 'Group') + (n > 1 ? ` · ${n}` : '');
    return who.charAt(0).toUpperCase() + who.slice(1) + (n > 1 ? ` · ${n}` : '');
  };
  const card = (r) => {
    const t = r.template;
    const target = Number(t.target) || 0;
    const total = Math.min(Number(r.total) || 0, target || Infinity);
    const pct = advPct(r);
    const next = nextStop(r);
    const paused = r.my_state === 'paused' || r.status === 'paused';
    const stops = (t.stops || []).filter((x) => Number(x.at) > 0);
    const st = null;
    return `<article class="adv-card${done(r) ? ' done' : ''}">
      <div class="adv-top">${progressRing(pct, adventureArt(t), 118)}
        <div class="adv-head"><h3 class="adv-title">${esc(t.title)}</h3>
          <div class="adv-who">${esc(whoLine(r))}</div>
          ${done(r) ? '<span class="tag tag-mint">Completed</span>' : paused ? '<span class="tag">PAUSED</span>' : ''}
          <div class="adv-numbers"><span class="adv-total">${esc(measureText(t.measure, total))}</span><span class="adv-pct">${pct >= 99.95 ? '100' : pct.toFixed(1)}%</span></div>
          <div class="adv-of">of ${esc(measureText(t.measure, target, false))}</div></div></div>
      <div class="track track-route"><span style="width:${pct.toFixed(2)}%"></span>${stops.map((x) => `<i style="left:${Math.min(100, (Number(x.at) / target) * 100).toFixed(2)}%" class="${Number(x.at) <= total ? 'hit' : ''}" title="${esc(x.name)}"></i>`).join('')}</div>
      <div class="adv-foot">${done(r) ? `Finished ${esc(onDate(r.completed_on))}`
    : next ? `<b>Next:</b> ${esc(next.name)} in ${esc(measureText(t.measure, Number(next.at) - total))}` : ''}</div>
      ${st ? st.note : ''}
      ${hasMap(r) ? `<button type="button" class="btn adv-map" data-act="open-map" data-run="${esc(r.id)}">Open map</button>` : ''}
    </article>`;
  };
  // One card per destination (Ethan 12-21 5:58 PM): each adventure stays its own row with its own people, progress and •••.
  const byDest = (list) => { const m = new Map(); for (const r of list) { const k = advTid(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); } return [...m.values()]; };
  const isP = (r) => r.my_state === 'paused' || r.status === 'paused';
  const active = byDest(going.filter((r) => !isP(r))), pausedG = byDest(going.filter(isP));
  const face = (m) => m.me && S.photo ? `<span class="adv-face"><img src="${esc(S.photo)}" alt=""></span>`
    : m.avatar_url || m.photo_url ? `<span class="adv-face"><img src="${esc(m.avatar_url || m.photo_url)}" alt=""></span>`
    : m.user_id && personPhoto(m.user_id) ? `<span class="adv-face"><img src="${esc(personPhoto(m.user_id))}" alt=""></span>`
    : `<span class="adv-face"><i class="face-none"></i></span>`;
  const row = (r, many) => {
    const t = r.template, target = Number(t.target) || 0, total = Math.min(Number(r.total) || 0, target || Infinity), pct = advPct(r);
    const ppl = (r.members || []).filter((m) => m && m.name);
    const firsts = ppl.map((m) => (m.me ? 'You' : String(m.name).split(' ')[0])).sort((x, y) => (x === 'You' ? -1 : y === 'You' ? 1 : 0));
    const names = ppl.length > 1 ? firsts.slice(0, 4).join(', ') + (firsts.length > 4 ? ` +${firsts.length - 4}` : '') : '';
    const k = (S.advMenu || {})[r.id] || {};
    const tid = advTid(r), atw = tid === 'around_the_world' || !!r.completed_on;   // a finished one has only Open map
    const menu = k.open ? `<div class="adv-menu" role="menu">
        ${!atw && rpc.adventurePause ? (isP(r) ? `<button type="button" role="menuitem" data-act="adv-resume" data-run="${esc(r.id)}">Resume Adventure</button>`
          : `<button type="button" role="menuitem" data-act="adv-pause" data-run="${esc(r.id)}">Pause Adventure</button>`) : ''}
        ${!atw && rpc.adventureInviteMore && r.mode && r.mode !== 'solo' ? `<button type="button" role="menuitem" data-act="adv-invite" data-run="${esc(r.id)}">Invite people</button>` : ''}
        ${!atw && rpc.adventureLeave ? (k.confirm ? `<div class="adv-confirm">Leave ${esc(t.title.replace(/:.*$/, ''))}? Your miles stay in My Stats.
            <span><button type="button" data-act="adv-leave-yes" data-run="${esc(r.id)}">Leave</button><button type="button" data-act="adv-menu" data-run="${esc(r.id)}">Cancel</button></span></div>`
          : `<button type="button" role="menuitem" data-act="adv-leave" data-run="${esc(r.id)}">Leave Adventure</button>`) : ''}
      </div>` : '';
    const st = (S.advState || {})[r.id] || {};
    return `<div class="adv-row${isP(r) ? ' paused' : ''}">
      <div class="adv-row-top"><span class="adv-faces">${(ppl.length ? ppl : [{ me: true }]).slice(0, 5).map(face).join('')}</span>
        <span class="adv-row-who"><span>${esc(whoLine(r))}${isP(r) ? ' <span class="adv-mini-tag">PAUSED</span>' : ''}</span>${names ? `<span class="adv-row-names">${esc(names)}</span>` : ''}</span>
        ${hasMap(r) ? `<button type="button" class="adv-mapbtn" data-act="open-map" data-run="${esc(r.id)}" aria-label="Open the map for this adventure">Map</button>` : ''}
        ${atw ? '' : `<button type="button" class="adv-more" data-act="adv-menu" data-run="${esc(r.id)}" aria-label="More for this adventure" aria-expanded="${!!k.open}">•••</button>`}</div>
      <div class="adv-row-nums"><b>${esc(measureText(t.measure, total))}</b><span class="adv-row-pct">${pct >= 99.95 ? '100' : pct.toFixed(1)}%</span>${many && r.started_on ? `<span class="adv-row-since">since ${esc(new Date(r.started_on + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))}</span>` : ''}</div>
      <div class="track adv-row-track"><span style="width:${pct.toFixed(2)}%"></span></div>
      ${tid === 'around_the_world' && !r.completed_on ? atwZipBox() : ''}
      ${st.problem ? `<p class="form-error" role="alert">${esc(st.problem)}</p>` : ''}${st.switchTo ? advState(r, true).note : ''}${menu}${advInvitePanel(r)}</div>`;
  };
  const destCard = (rs) => {
    const t = rs[0].template, best = Math.max(...rs.map(advPct));
    const next = rs.length === 1 ? nextStop(rs[0]) : null, total = Math.min(Number(rs[0].total) || 0, Number(t.target) || Infinity);
    return `<article class="adv-card adv-dest">
      <div class="adv-top">${art(adventureArt(t), 'hub-dest-art')}
        <div class="adv-head"><h3 class="adv-title">${esc(t.title.replace(/:.*$/, ''))}</h3>
          <div class="adv-of">${esc(measureText(t.measure, Number(t.target) || 0, false))}${rs.length > 1 ? ` · ${rs.length} adventures` : ''}</div></div></div>
      ${rs.map((r) => row(r, rs.length > 1)).join('')}
      ${next ? `<div class="adv-foot"><b>Next:</b> ${esc(next.name)} in ${esc(measureText(t.measure, Number(next.at) - total))}</div>` : ''}
    </article>`;
  };
  if (embed === 'preview') return active.length ? `<div class="adv-grid adv-grid-c">${active.slice(0, 2).map(destCard).join('')}</div>` : '';
  if (!mine.length) {
    return `${head}<section class="side-card empty-big">${art('adventure-around_the_world', 'empty-art')}<p class="empty-title">No adventures yet</p>
      <p class="empty-text">${canStart ? 'Tap Start an adventure to begin one.' : 'Start one in the InneRISE app: Virtual Adventures.'}</p></section>`;
  }
  const filterBar = only && pick.length ? `<div class="adv-filter"><span>${esc(pick[0].template.title.replace(/:.*$/, ''))} · ${pick.length} ${pick.length === 1 ? 'race' : 'races'}</span>
    <a class="side-link" href="${esc(sectionUrl('adventures'))}">All adventures</a></div>` : '';
  return `${head}${filterBar}
    ${active.length ? `<h2 class="group-title hue-sky">In progress</h2><div class="adv-grid adv-grid-c">${active.map(destCard).join('')}</div>` : ''}
    ${pausedG.length ? `<h2 class="group-title">Paused</h2><div class="adv-grid adv-grid-c">${pausedG.map(destCard).join('')}</div>` : ''}
    ${finished.length && !embed ? `<h2 class="group-title hue-mint">Completed</h2><div class="adv-grid adv-grid-c">${byDest(finished).map(destCard).join('')}</div>` : ''}`;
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
    card = `<form data-form="join-code" class="glass card stack join-small" novalidate>
      <p>Enter the 8-character code from your workplace, school or partner.</p>
      <label class="field"><span class="field-label">Invitation code</span>
        <input id="join-code" class="input input-code" name="code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="8-character code" value="${esc(j.code)}" data-autofocus></label>
      ${err}
      <button class="btn btn-primary btn-block" type="submit">Continue</button>
    </form>`;
  }
  return `${pageHead('Join an Organization', 'Your workplace, school or a partner gives you a code to join.')}${card}`;
}

// Connections (Ethan 12-22 9:54 AM: "what we're missing is connections in the website app"): the app's Connections here.
// Find people by first name, @username or InneRISE code, answer requests, see who you're connected with. The app's own
// calls and rules (ConnectAPI.swift, FindPeopleSearch.swift): nothing is shared until they accept.
const cnS = () => (S.cn = S.cn || { q: '', found: null, busy: false, problem: null, note: {}, filter: '', removing: null, photos: {}, resent: cnResentLoad() });
// Resend stays "Sent" for a day, by person (the fresh request gets a new id), like the phones.
function cnResentLoad() { try { const m = JSON.parse(localStorage.getItem('cn-resent') || '{}'), now = Date.now(), out = {}; Object.keys(m).forEach((k) => { if (now - m[k] < 864e5) out[k] = m[k]; }); return out; } catch { return {}; } }
function cnResentSave(r) { try { localStorage.setItem('cn-resent', JSON.stringify(r)); } catch { /* private mode */ } }
// An InneRISE code as the app reads it (InneRISECode.clean): 8 capitals and numbers, 0 read as O and 1 as I.
function cnCode(raw) {
  const t = String(raw || '').trim();
  if (/^[A-Za-z0-9 -]+$/.test(t)) {
    const sq = t.replace(/[ -]/g, '').toUpperCase().replace(/0/g, 'O').replace(/1/g, 'I');
    if (/^[A-Z2-9]{8}$/.test(sq) && (!t.includes(' ') || /\d/.test(t) || t === t.toUpperCase())) return sq;
  }
  const codes = t.split(/[^A-Za-z0-9]+/).filter((w) => w.length === 8 && w === w.toUpperCase() && /^[A-Z2-9]{8}$/.test(w));
  return codes.length === 1 && t.includes(' ') ? codes[0] : null;
}
const CN_REFUSED = { already_connected: 'Already connected.', already_invited: 'Already asked.', blocked: 'Unblock them first in the InneRISE app.',
  declined_recently: 'They declined recently. You can ask again tomorrow.', too_short: 'Type at least 3 letters of their first name.',
  child_account: "A child's account can't do that.", not_allowed: "That isn't allowed for this account.", self: "That's you." };
const cnName = (p) => seenName(p) || 'Someone';
const cnWhere = () => (S.overview || {}).connections || [];
// Where things stand with someone: the connection list first (it's the truth), then what the search said.
function cnStateOf(p) {
  const c = cnWhere().find((x) => x.user_id === p.user_id);
  if (c) return { state: c.status === 'accepted' ? 'connected' : c.incoming ? 'pending_in' : 'pending_out', conn: c.id };
  if (typeof p.state === 'string') return { state: p.state };
  if (p.connected === true) return { state: 'connected' };
  return { state: { accepted: 'connected', connected: 'connected', invited: 'pending_out', pending: 'pending_out', invited_you: 'pending_in' }[p.status] || 'not_connected' };
}
function cnFace(p) {
  const k = cnS(), path = p.avatar_path;
  if (path && !(path in k.photos) && API.myPhotoUrl) { k.photos[path] = null; API.myPhotoUrl(path).then((u) => { if (u) { k.photos[path] = u; render(); } }).catch(() => {}); }
  const u = path && k.photos[path];
  return `<span class="face cn-face">${u ? `<img src="${esc(u)}" alt="">` : '<i class="face-none"></i>'}</span>`;
}
async function cnReload() {
  try { const o = await rpc.connectOverview(); if (o) S.overview = o; } catch { /* keep what's showing */ }
  cnLoadSince(true);
  render();
}
// "Connected since Mar 2026 · 3 Challenges together", the app's My Connections line (Ethan 12-22 9:09-9:11 PM; 11:27 PM web).
const CN_SHOW_TOGETHER = true; // trial: one switch to drop the Challenges count
function cnLoadSince(again) {
  const k = cnS(), R = API.rpc || {};
  if ((k.since && !again) || k.sinceBusy || typeof R.meConnectSince !== 'function') return;
  k.sinceBusy = true;
  R.meConnectSince().then((rows) => {
    const m = {}; (Array.isArray(rows) ? rows : []).forEach((r) => { if (r && r.user_id) m[String(r.user_id).toLowerCase()] = r; });
    k.since = m; k.sinceBusy = false; render();
  }).catch(() => { k.since = k.since || {}; k.sinceBusy = false; });
}
function cnSinceLine(c) {
  const r = (cnS().since || {})[String(c.user_id || '').toLowerCase()];
  if (!r) return '';
  const d = r.since ? new Date(r.since) : null;
  const parts = [];
  if (d && !isNaN(d)) parts.push(`Connected since ${d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`);
  const n = Number(r.challenges_together) || 0;
  if (CN_SHOW_TOGETHER && n > 0) parts.push(`${n} Challenge${n === 1 ? '' : 's'} together`);
  return parts.join(' · ');
}
async function cnSearch() {
  const k = cnS(), R = API.rpc || {};
  const raw = (k.q || '').trim();
  if (!raw) return;
  if (typeof R.meFindPeople !== 'function') { k.problem = 'Refresh the page to search.'; render(); return; }
  const t = raw.replace(/^@/, '');
  const code = cnCode(raw);
  const name = code && raw.split(/\s+/).length > 2 ? null : (t.replace(/[^\p{L}]/gu, '').length >= 3 ? t : null);
  const u = t.toLowerCase();
  const user = !raw.includes(' ') && /^[a-z](?:[a-z0-9]|[._](?=[a-z0-9])){2,19}$/.test(u) ? u : null;
  if (!name && !code && !user) { k.problem = 'Type at least 3 letters of their first name, their @username or their InneRISE code.'; k.found = null; render(); return; }
  k.busy = true; k.problem = null; k.found = null; render();
  const me = ((S.overview || {}).me || {}).user_id;
  const out = new Map(); let failed = 0, asked = 0;
  const add = (r, extra = {}) => { if (!r || !r.user_id || r.user_id === me) return; out.set(r.user_id, { ...(out.get(r.user_id) || {}), ...r, ...extra }); };
  const ask = async (fn, then) => { asked += 1; try { then(await fn()); } catch (e) { if (!(e && e.code === 'not_found')) failed += 1; } };
  await Promise.all([
    code ? ask(() => R.meFindByCode(code), (r) => add(r, { code })) : null,
    user ? ask(() => R.meFindByUsername(user), (r) => add(r)) : null,
    name ? ask(() => R.meFindPeople(name), (r) => ((r && r.people) || []).forEach((p) => add(p))) : null,
  ]);
  k.busy = false;
  k.found = [...out.values()];
  if (!k.found.length) k.problem = failed && failed === asked ? "Couldn't search right now. Try again in a moment."
    : `No one found for “${raw}”. Only adults who let people find them by name show up by name. An InneRISE code always works.`;
  render();
}
function cnPersonRow(p, act) {
  return `<div class="cc-row acct-row cn-row">${cnFace(p)}<span class="cc-row-text"><b>${esc(cnName(p))}</b>
    ${(() => { const l = [p.username ? `@${p.username}` : '', p.line || ''].filter(Boolean).join(' · ') || (p.plain ? '' : 'On InneRISE'); return l ? `<span>${esc(l)}</span>` : ''; })()}</span>${act}</div>`;
}
function connectionsPage() {
  const k = cnS(), o = S.overview || {}, me = o.me || {};
  cnLoadSince();
  const all = cnWhere();
  const people = all.filter((c) => c.status === 'accepted').sort((a, b) => String(a.first_name || '').localeCompare(String(b.first_name || '')));
  const asking = all.filter((c) => c.status === 'pending' && c.incoming);
  const sent = all.filter((c) => c.status === 'pending' && !c.incoming);
  const note = (id) => (k.note[id] ? `<span class="cn-note" role="status">${esc(k.note[id])}</span>` : '');
  const stateBtn = (p) => {
    const st = cnStateOf(p);
    if (st.state === 'connected') return '<span class="cn-tag">Connected</span>';
    if (st.state === 'pending_out') return '<span class="cn-tag">Requested</span>';
    if (st.state === 'pending_in' && st.conn) return `<button type="button" class="btn btn-sm" data-act="cn-accept" data-id="${esc(st.conn)}">Accept</button>`;
    if (st.state === 'declined') return '<span class="cn-tag">Declined your request</span>';
    return `${note(p.user_id)}<button type="button" class="btn btn-sm" data-act="cn-invite" data-id="${esc(p.user_id)}"${k.busyId === p.user_id ? ' disabled' : ''}>${k.busyId === p.user_id ? 'Sending…' : 'Connect'}</button>`;
  };
  const find = `<section class="side-card cc-card"><h3 class="cc-h">${hubArt('nav-invite-people', 'cc-h-art')}Find people</h3>
    <p class="cn-lead">Find people you know on InneRISE. They get your request in the app, and nothing is shared until they accept.</p>
    <form class="cn-search" data-cn-form><label class="sr-only" for="cn-q">First name, @username or InneRISE code</label>
      <input id="cn-q" type="search" data-cn-q value="${esc(k.q)}" placeholder="First name, @username or InneRISE code" autocomplete="off" spellcheck="false">
      <button type="submit" class="btn"${k.busy ? ' disabled' : ''}>${k.busy ? 'Searching…' : 'Search'}</button></form>
    ${k.problem ? `<p class="cn-msg" role="status">${esc(k.problem)}</p>` : ''}
    ${k.found && k.found.length ? `<div class="cc-list cn-list">${k.found.map((p) => cnPersonRow({ ...p, line: p.code ? 'Found by their code' : '' }, stateBtn(p))).join('')}</div>` : ''}
  </section>`;
  const code = me.invite_code ? `<section class="side-card cc-card"><h3 class="cc-h">${hubArt('nav-people-two', 'cc-h-art')}Your InneRISE code</h3>
    <div class="cn-code-row"><span class="cn-code">${esc(me.invite_code)}</span>
      <button type="button" class="btn btn-sm" data-act="cn-copy">${k.copied ? 'Copied' : 'Copy'}</button></div>
    <p class="cn-lead">Give it to someone you know. They type it in Find people and you connect once you accept.</p></section>` : '';
  const askingCard = asking.length ? `<section class="side-card cc-card"><h3 class="cc-h">${hubArt('nav-people-group', 'cc-h-art')}Wants to connect</h3>
    <div class="cc-list cn-list">${asking.map((c) => cnPersonRow({ ...c, line: 'Wants to connect' }, `${note(c.id)}<span class="cn-btns">
      <button type="button" class="btn btn-sm" data-act="cn-accept" data-id="${esc(c.id)}">Accept</button>
      <button type="button" class="btn btn-sm" data-act="cn-decline" data-id="${esc(c.id)}">Decline</button></span>`)).join('')}</div></section>` : '';
  const f = (k.filter || '').trim().toLowerCase();
  const shown = f ? people.filter((c) => `${c.first_name || ''} ${c.my_label || ''}`.toLowerCase().includes(f)) : people;
  const listCard = `<section class="side-card cc-card"><div class="acct-head"><h3 class="cc-h">${hubArt('grid-connections', 'cc-h-art')}Your connections${people.length ? ` · ${people.length}` : ''}</h3></div>
    ${people.length > 8 ? `<label class="cn-filter"><span class="sr-only">Search your connections</span><input type="search" data-cn-filter value="${esc(k.filter)}" placeholder="Search ${people.length} connections" autocomplete="off"></label>` : ''}
    ${people.length ? `<div class="cc-list cn-list cn-scroll cn-scroll-tall">${shown.map((c) => cnPersonRow({ ...c, line: [c.my_label || '', cnSinceLine(c)].filter(Boolean).join(' · '), plain: true }, k.removing === c.id
      ? `<span class="cn-btns"><span class="cn-ask">Remove ${esc(c.first_name || 'them')}?</span><button type="button" class="btn btn-sm" data-act="cn-remove-yes" data-id="${esc(c.id)}">Remove</button>
        <button type="button" class="btn btn-sm" data-act="cn-remove-no">Keep</button></span>`
      : `${note(c.id)}<button type="button" class="icon-btn cn-more" data-act="cn-remove" data-id="${esc(c.id)}" aria-label="More for ${esc(c.first_name || 'this person')}">${icon('more')}</button>`)).join('')}</div>
      ${f && !shown.length ? `<p class="cn-msg">No connection matches “${esc(k.filter)}”.</p>` : ''}`
    : '<p class="cn-msg">No connections yet. Find people above, or give someone your InneRISE code.</p>'}
  </section>`;
  const sentCard = sent.length ? `<section class="side-card cc-card"><h3 class="cc-h">${hubArt('message-email', 'cc-h-art')}Requests you sent</h3>
    <div class="cc-list cn-list cn-scroll">${sent.map((c) => cnPersonRow({ ...c, line: k.resent[c.user_id] ? 'Sent again' : 'Waiting for them to accept' },
      `${note(c.user_id)}${k.resent[c.user_id] ? '<button type="button" class="btn btn-sm cn-sent" disabled>Sent ✓</button>' : `<button type="button" class="btn btn-sm" data-act="cn-resend" data-id="${esc(c.id)}" data-user="${esc(c.user_id)}"${k.busyId === c.user_id ? ' disabled' : ''}>${k.busyId === c.user_id ? 'Sending…' : 'Resend'}</button>`}`)).join('')}</div></section>` : '';
  return `${pageHead('Connections', 'The people you do Challenges and adventures with.')}
    ${askingCard}<div class="acct-grid cn-grid">${find}${code}</div><div class="acct-grid cn-grid cn-lower">${listCard}<div>${sentCard}</div></div>`;
}
async function cnAnswer(el, accept) {
  const k = cnS(), id = el.dataset.id, R = API.rpc || {};
  if (typeof R.meConnectRespond !== 'function') { k.note[id] = 'Refresh the page to answer.'; render(); return; }
  el.disabled = true;
  try { await R.meConnectRespond(id, accept); delete k.note[id]; await cnReload(); }
  catch (e) { k.note[id] = CN_REFUSED[e && e.code] || "That didn't go through. Try again in a moment."; render(); }
}
function accountPage() {
  const way = { apple: 'Apple', google: 'Google', email: 'Email code', phone: 'Text message code' };
  const ways = [...new Set((S.user.providers || []).map((p) => way[p]).filter(Boolean))];
  // Same look as the rest of the dashboard (Ethan 12-22 6:41 AM): darker glass cards, app pictures, rows like Challenges.
  const orgArt = (o) => ({ school: 'org-classroom', district: 'org-school-district', college: 'org-college', partner: 'partners-store' }[o.kind] || 'org-department');
  const orgRow = (o) => {
    const roles = (o.roles || []).map((r) => ROLE[r.role]).filter(Boolean);
    const runsIt = runs().some((x) => x.org_id === o.org_id);
    return `<div class="cc-row acct-row">${hubArt(orgArt(o), 'cc-art')}<span class="cc-row-text"><b>${esc(o.name)}</b>
        <span>${esc([KIND[o.kind] || o.kind, roles.length ? [...new Set(roles)].join(', ') : memberType(o.member_type)].filter(Boolean).join(' · '))}</span></span>
      ${runsIt ? `<a class="btn btn-sm" href="${esc(links().org(o.org_id))}" data-carry>Open dashboard</a>` : ''}</div>`;
  };
  const w = currentWorld();
  const thumb = w.ready ? `<img class="acct-thumb" src="${esc(new URL(`../assets/world/${w.id}/thumb.webp`, import.meta.url).href)}" alt="" loading="lazy" decoding="async">` : hubArt('adventure-mountains', 'cc-art');
  const byEmail = S.user.email && S.user.email.includes('@');
  return `${pageHead('Account settings', 'One InneRISE account for the app, this dashboard and every business you run.')}
    <div class="acct-grid">
    <section class="side-card cc-card"><h3 class="cc-h">${hubArt('settings-gear', 'cc-h-art')}Your account</h3>
      <div class="cc-list"><div class="cc-row acct-row">${hubArt(byEmail ? 'message-email' : 'org-web-phone', 'cc-art')}<span class="cc-row-text"><b>${esc(S.user.email || 'Your InneRISE account')}</b>
        <span>${ways.length ? `Signs in with ${esc(ways.join(', '))}` : 'Your sign-in'}</span></span></div></div>
    </section>
    ${photoCard()}
    <section class="side-card cc-card"><h3 class="cc-h">${hubArt('adventure-mountains', 'cc-h-art')}Background</h3>
      <div class="cc-list"><button type="button" class="cc-row acct-row" data-world-open>${thumb}<span class="cc-row-text"><b>${esc(w.name)}</b><span>The picture behind your dashboards</span></span>
        <span class="btn btn-sm">Change</span></button></div>
    </section>
    </div>
    <section class="side-card cc-card"><div class="acct-head"><h3 class="cc-h">${hubArt('grid-organizations', 'cc-h-art')}Your organizations</h3>
        <a class="btn btn-sm" href="${esc(links().addBusiness)}" data-carry>Add a Business</a></div>
      <div class="cc-list">${S.orgs.length ? S.orgs.map(orgRow).join('')
    : `<div class="cc-row acct-row">${hubArt('grid-organizations', 'cc-art')}<span class="cc-row-text"><b>No organizations yet</b><span>Join one with an invitation code, or add your business.</span></span></div>`}</div>
    </section>`;
}

// Your photo (Ethan 12-23 12:42 PM: adjust the picture when you upload it, on every platform). Pick a picture, then drag it,
// size it, or fit the whole picture, the same as the app's editor; it's saved as a 400 px square JPEG with nothing else in it.
function photoCard() {
  if (S.role === 'child') return '';
  const u = S.photo;
  return `<section class="side-card cc-card"><h3 class="cc-h">${hubArt('couples-each-best-photo-of-us', 'cc-h-art')}Your photo</h3>
    <div class="pp-row"><span class="face pp-face">${u ? `<img class="face-img" src="${esc(u)}" alt="">` : esc((firstName() || 'Y').slice(0, 1).toUpperCase())}</span>
      <div class="pp-btns"><button type="button" class="btn btn-sm" data-act="pp-adjust">Edit</button><button type="button" class="btn btn-sm" data-act="pp-pick">${u ? 'New photo' : 'Add a photo'}</button><button type="button" class="btn btn-sm" data-act="pp-emoji">Use an emoji</button>
        ${u ? '<button type="button" class="btn btn-sm" data-act="pp-remove">Remove photo</button>' : ''}</div></div>
    <p class="pp-note">${esc(S.ppNote || 'Your connections and adults in your Challenges see it. You can remove it at any time.')}</p>
    <input type="file" accept="image/*" data-pp-file hidden>
  </section>`;
}
// An emoji instead of a photo (Ethan 12-23 2:35 PM): drawn big on the app's navy and saved as the same 400 px picture, so it
// shows everywhere a photo does, on the website and both phones.
const PP_EMOJI = ['😀', '😎', '🤠', '🥳', '😺', '🐶', '🦊', '🐻', '🦁', '🐯', '🐼', '🦅', '🦈', '🐢', '🔥', '⚡️', '🌞', '🌊', '⛰️', '🏔️', '🌲', '🚴', '🏃', '🥾', '🧗', '🏋️', '⚽️', '🏀', '🏈', '⚾️', '🎯', '🚌', '🚀', '🏆', '💪', '❤️'];
function emojiPicker() {
  const old = document.querySelector('.pe-back'); if (old) old.remove();
  const back = document.createElement('div'); back.className = 'pe-back';
  back.innerHTML = `<div class="pe" role="dialog" aria-label="Use an emoji"><h3 class="pe-h">Use an emoji</h3>
    <div class="em-grid">${PP_EMOJI.map((e) => `<button type="button" class="em-btn" data-em="${e}">${e}</button>`).join('')}</div>
    <label class="em-own">Or type any emoji <input class="em-in" maxlength="16" inputmode="text" aria-label="Any emoji"></label>
    <p class="pe-err" role="alert"></p>
    <div class="pe-row pe-end"><button type="button" class="btn btn-sm" data-pe="cancel">Cancel</button></div></div>`;
  document.body.append(back);
  const err = back.querySelector('.pe-err');
  const use = (e) => {
    const out = 1024, c = document.createElement('canvas'); c.width = out; c.height = out;
    const g = c.getContext('2d'); g.fillStyle = '#1b2a44'; g.fillRect(0, 0, out, out);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '666px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    g.fillText(e, out / 2, out / 2 + 36);
    back.remove(); photoEditor(c.toDataURL('image/png'));
  };
  back.addEventListener('click', (e) => {
    if (e.target === back || e.target.closest('[data-pe="cancel"]')) { back.remove(); return; }
    const b = e.target.closest('[data-em]'); if (b) use(b.dataset.em);
  });
  back.querySelector('.em-in').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return; const v = e.target.value.trim();
    if (!v || /[A-Za-z0-9]/.test(v)) { err.textContent = 'Type one emoji.'; return; } use(v);
  });
}
function photoEditor(src) {
  const old = document.querySelector('.pe-back'); if (old) old.remove();
  const box = 280;
  const back = document.createElement('div'); back.className = 'pe-back';
  back.innerHTML = `<div class="pe" role="dialog" aria-label="Edit your photo"><h3 class="pe-h">Edit your photo</h3>
    <div class="pe-frame"><img class="pe-img" alt=""></div>
    <input class="pe-zoom" type="range" min="0" max="1" step="0.001" value="0.5" aria-label="Size">
    <div class="pe-row"><button type="button" class="btn btn-sm" data-pe="fit">Fit whole picture</button><button type="button" class="btn btn-sm" data-pe="fill">Fill the circle</button></div>
    <p class="pe-err" role="alert"></p>
    <div class="pe-row pe-end"><button type="button" class="btn btn-sm" data-pe="cancel">Cancel</button><button type="button" class="btn btn-sm btn-primary" data-pe="save">Save</button></div></div>`;
  document.body.append(back);
  const img = back.querySelector('.pe-img'), zoom = back.querySelector('.pe-zoom'), err = back.querySelector('.pe-err'), frame = back.querySelector('.pe-frame');
  // Slider starts in the middle (Ethan 12-23 2:43 PM): left shrinks the picture well inside the circle, right zooms in.
  const st = { w: 1, h: 1, min: 1, mid: 1, max: 4, s: 1, x: 0, y: 0, bg: '#1b2a44' };
  const clamp = () => {   // a bigger picture can't be dragged off the frame; a smaller one can move but stays inside it
    const W = st.w * st.s, H = st.h * st.s;
    st.x = W >= box ? Math.min(0, Math.max(box - W, st.x)) : Math.min(box - W, Math.max(0, st.x));
    st.y = H >= box ? Math.min(0, Math.max(box - H, st.y)) : Math.min(box - H, Math.max(0, st.y));
  };
  const toV = (s) => s <= st.mid ? 0.5 * (s - st.min) / (st.mid - st.min || 1) : 0.5 + 0.5 * (s - st.mid) / (st.max - st.mid || 1);
  const fromV = (v) => v <= 0.5 ? st.min + (v / 0.5) * (st.mid - st.min) : st.mid + ((v - 0.5) / 0.5) * (st.max - st.mid);
  const draw = () => { clamp(); img.style.width = `${st.w * st.s}px`; img.style.height = `${st.h * st.s}px`; img.style.transform = `translate(${st.x}px, ${st.y}px)`; };
  // Fit whole picture = the whole picture, corners too, inside the circle.
  const fitS = () => box / Math.hypot(st.w, st.h), fillS = () => box / Math.min(st.w, st.h);
  const setS = (s, cx = box / 2, cy = box / 2) => { const k = s / st.s; st.x = cx - (cx - st.x) * k; st.y = cy - (cy - st.y) * k; st.s = s; zoom.value = String(toV(s)); draw(); };
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    st.w = img.naturalWidth || 1; st.h = img.naturalHeight || 1; st.min = fitS() * 0.35; st.mid = fillS(); st.max = fillS() * 4;
    if (st.mid <= st.min) st.mid = st.min * 1.5;
    try {   // the space around a shrunk picture takes the picture's own corner colour, so a logo on white stays on white
      const c = document.createElement('canvas'); c.width = 1; c.height = 1; const g = c.getContext('2d');
      g.drawImage(img, 0, 0, 4, 4, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data;
      st.bg = `rgb(${d[0]},${d[1]},${d[2]})`; frame.style.background = st.bg;
    } catch { /* keep navy */ }
    st.s = st.mid; st.x = (box - st.w * st.s) / 2; st.y = (box - st.h * st.s) / 2; zoom.value = '0.5'; draw();
  };
  img.onerror = () => { err.textContent = "That picture couldn't be opened. Choose another."; };
  img.src = src;
  zoom.addEventListener('input', () => setS(fromV(Number(zoom.value))));
  let drag = null;
  frame.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, ox: st.x, oy: st.y }; frame.setPointerCapture(e.pointerId); });
  frame.addEventListener('pointermove', (e) => { if (!drag) return; st.x = drag.ox + e.clientX - drag.x; st.y = drag.oy + e.clientY - drag.y; draw(); });
  frame.addEventListener('pointerup', () => { drag = null; });
  frame.addEventListener('wheel', (e) => { e.preventDefault(); const r = frame.getBoundingClientRect(); setS(Math.min(st.max, Math.max(st.min, st.s * (e.deltaY < 0 ? 1.08 : 1 / 1.08))), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  const close = () => back.remove();
  back.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-pe]'); if (!b) { if (e.target === back) close(); return; }
    const k = b.dataset.pe;
    if (k === 'cancel') return close();
    if (k === 'fit') return setS(fitS());
    if (k === 'fill') return setS(fillS());
    if (k === 'save') {
      const out = 1024, c = document.createElement('canvas'); c.width = out; c.height = out;
      const g = c.getContext('2d'); g.fillStyle = st.bg; g.fillRect(0, 0, out, out);
      const r = out / box; g.drawImage(img, st.x * r, st.y * r, st.w * st.s * r, st.h * st.s * r);
      b.disabled = true; err.textContent = '';
      let blob;
      try { blob = await new Promise((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error('blob'))), 'image/jpeg', 0.85)); }
      catch { err.textContent = "That picture couldn't be used. Choose another."; b.disabled = false; return; }
      try {
        if (DEMO) { S.photo = URL.createObjectURL(blob); }
        else {
          const at = await rpc.myPhotoUploadPath();
          if (at && at.error === 'child_no_photo') throw new Error('Photos aren\'t available on a child account.');
          if (!at || !at.path) throw new Error('');
          await API.uploadProfilePhoto(at.path, blob);
          const done = await rpc.myPhotoSet(at.path);
          if (!done || done.error) throw new Error('');
          S.photo = URL.createObjectURL(blob);
        }
        S.ppNote = 'Saved. Your photo shows on your phone and here.'; close(); render();
      } catch (x) { err.textContent = (x && x.message) || "Your photo couldn't be saved. Check your connection and try again."; b.disabled = false; }
    }
  });
}
app.addEventListener('change', (e) => {
  if (!e.target.matches('[data-pp-file]')) return;
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f) return;
  if (!/^image\//.test(f.type)) { S.ppNote = 'Choose a picture.'; render(); return; }
  photoEditor(URL.createObjectURL(f));
});

// Actions ------------------------------------------------------------------------------------------------
const ACTS = {
  'pp-pick'() { const i = app.querySelector('[data-pp-file]'); if (i) i.click(); },
  'pp-adjust'() { if (S.photo) photoEditor(S.photo); else { const f = document.querySelector('[data-pp-file]'); if (f) f.click(); } },
  'pp-emoji'() { emojiPicker(); },
  async 'pp-remove'() {
    try { if (!DEMO) { const r = await rpc.myPhotoRemove(); if (r && r.error) throw new Error(''); } S.photo = null; S.ppNote = 'Your photo was removed.'; }
    catch { S.ppNote = "Your photo wasn't removed. Check your connection and try again."; }
    render();
  },
  'stakes-all'() { S.allStakes = true; render(); },
  'hub-sample'(el) { S.hubSample = el.dataset.v || null; S.hubSampleTab = hubTab(); S.hsOpen = null; S.hsQ = ''; S.hsView = null; S.hsChatOpen = false; S.hubExample = null; render(); scrollTo(0, 0); },
  'hs-open'(el) { const n = Number(el.dataset.v), fromPod = el.classList.contains('hs-pod'); S.hsOpen = S.hsOpen === n && !fromPod ? null : n; if (fromPod) { S.hsView = 'all'; S.hsQ = ''; } render();
    if (fromPod) { const t = document.getElementById(`hs-${n}`); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' }); } },
  'hs-chat'() { S.hsChatOpen = !S.hsChatOpen; S.hubExample = null; render(); },
  'hs-view'(el) { S.hsView = el.dataset.v; render(); },
  'hs-jump'() { S.hsView = 'all'; S.hsQ = ''; S.hsOpen = S.hsMine || null; render(); const t = S.hsMine && document.getElementById(`hs-${S.hsMine}`); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
  'ff-view'(el) { S.ffView = el.dataset.v || null; render(); scrollTo(0, 0); },
  'hub-filter'(el) { S.hubFilter = el.dataset.f; render(); },
  'done-f'(el) { (S.doneF || (S.doneF = { cat: 'all', res: 'all', year: 'all' }))[el.dataset.k] = el.dataset.f; render(); },
  'done-open'(el) { const o = S.doneOpen || (S.doneOpen = {}); o[el.dataset.f] = !o[el.dataset.f]; render(); },
  'hub-sort'(el) { S.hubSort = el.dataset.f; render(); },
  'cc-pick'(el) { ccPick(el.dataset.id); render(); window.scrollTo(0, 0); },
  'cc-change'() { const k = ccState(); S.cc = { view: k.view, q: k.q, f: k.f }; render(); },
  'cc-again'() { S.cc = null; render(); },
  'cp-open'() { cpState(); render(); window.scrollTo(0, 0); },
  'cp-close'() { S.cp = null; render(); },
  'cp-set'(el) { const cp = cpState(); if (el.dataset.k === 'cpTab') cp.tab = el.dataset.v; else cp[el.dataset.k] = el.dataset.v; render(); },
  'cp-pick'(el) { const cp = cpState(); cp.pick = cp.list[Number(el.dataset.i)]; cp.to = ''; cp.err = ''; cp.sent = ''; render(); window.scrollTo(0, 0); },
  'cp-back'() { const cp = cpState(); cp.pick = null; cp.err = ''; cp.sent = ''; render(); },
  'cp-to'(el) { const cp = cpState(); cp.to = cp.to === el.dataset.id ? '' : el.dataset.id; cp.err = ''; render(); },
  'cp-send'() { cpSend(); },
  'cc-view'(el) { ccState().view = el.dataset.v; render(); },
  'cc-f'(el) { ccState().f = el.dataset.f; render(); },
  'cc-set'(el) { const k = ccState(), f = el.dataset.k, v = el.dataset.v; k[f] = f === 'together' ? v === 'true' : /^(preset|wd)$/.test(f) ? Number(v) : f === 'sMore' ? true : v; if (f === 'sCol' || f === 'sSide') k.sMore = false; k.err = ''; render(); },
  'cc-idea'(el) {
    const k = ccState(), x = ccStakeLib(k).stakes.find((y) => y.id === el.dataset.id); if (!x) return;
    if (x.r && k.sSide !== 'cons') k.prize = x.r.slice(0, 80);
    if (x.c && k.sSide !== 'prize') k.cons = x.c.slice(0, 80);
    k.err = ''; render();
  },
  'cc-person'(el) { const k = ccState(), id = el.dataset.id; k.people = k.people.includes(id) ? k.people.filter((x) => x !== id) : [...k.people, id]; k.err = ''; render(); },
  'cc-create'() { ccCreate(); },
  'hub-example'() { S.hubExample = 'This is an example to show the layout. Signing up from here is coming soon.'; render(); },
  'chat-open'(el) { const k = S.chat[el.dataset.ch]; if (!k) return; k.open = !k.open; if (k.open && !k.read) { k.read = true; rpc.chatRead(el.dataset.ch).catch(() => {}); } if (k.open && k.sum) k.sum.unread = 0; render(); },
  'day-pick'(el) { S.dayPick = S.dayPick || {}; const c = el.dataset.ch, i = Number(el.dataset.i), cur = S.dayPick[c];
    S.dayPick[c] = cur && cur.u === el.dataset.u && cur.i === i ? null : { u: el.dataset.u, i }; render(); },
  'chat-pick'(el) { const k = S.chat[el.dataset.ch]; if (!k) return; k.picker = k.picker === el.dataset.msg ? null : el.dataset.msg; render(); },
  async 'chat-react'(el) {
    const k = S.chat[el.dataset.ch]; if (!k) return;
    const l = (k.lines || []).find((x) => x.id === el.dataset.msg); if (!l) return;
    const r = l.my_reaction === el.dataset.r ? null : el.dataset.r;
    k.picker = null;
    try { const res = await rpc.chatReact(l.id, r); const m = res && res.message; if (m) Object.assign(l, m); else await refreshChat(el.dataset.ch); k.problem = null; }
    catch (e) { k.problem = CHAT_PROBLEMS[e.code] || "Couldn't send that. Check your connection and try again."; }
    render();
  },
  async 'chat-jab'(el) { await chatSend(el.dataset.ch, () => rpc.chatJab(el.dataset.ch, el.dataset.jab)); },
  async 'open-map'(el) {
    const run = ((S.adventures || {}).mine || []).find((r) => String(r.id) === el.dataset.run);
    if (!run) return;
    if ((run.template_id || (run.template && run.template.id)) === 'around_the_world') { // the 3D globe has its own page (12-20)
      if (DEMO && API.carrySession) API.carrySession(); // the demo keeps its sample account on the next page
      location.href = `globe/?run=${encodeURIComponent(run.id)}${DEMO ? '&demo' : ''}`;
      return;
    }
    el.disabled = true;
    try {
      const maps = await import('./maps/host.js?v=st1230');
      const home = S.adventures || {};
      const code = typeof home.home_region === 'string' ? home.home_region : null;
      const region = code ? (home.regions || []).find((g) => g && g.code === code) || { code } : null;
      await maps.open({ ...run, template_id: run.template_id || run.template.id, title: run.title || run.template.title, target: run.target ?? run.template.target },
        { units: 'mi', homeRegion: region, startPoint: (id) => rpc.startPoint(id) });
    } finally { el.disabled = false; }
  },
  async 'ch-accept'(el) { await answerInvite(el, true); },
  async 'adv-pause'(el) { await advChange(el.dataset.run, 'pause'); },
  async 'adv-resume'(el) { await advChange(el.dataset.run, 'resume'); },
  async 'adv-switch'(el) { await advChange(el.dataset.run, 'switch'); },
  'adv-start-open'() { S.pickQ = ''; S.advFlash = null; S.advMenu = {}; S.advStart = { tid: null, mode: 'solo', people: [], label: '', late: 'from_start', days: 0 }; render(); window.scrollTo(0, 0); },
  'adv-start-close'() { S.advStart = null; render(); },
  'adv-start-tab'(el) { S.advStart.tab = el.dataset.f; render(); },
  'adv-start-ctry'(el) { S.advStart.ctry = el.dataset.f; S.advStart.reg = null; render(); },
  'adv-start-reg'(el) { S.advStart.reg = S.advStart.reg === el.dataset.f ? null : el.dataset.f; render(); },
  'adv-start-back'() { S.advStart = { ...S.advStart, tid: null, problem: null, switchTo: null }; render(); },
  'adv-start-pick'(el) { if (el.dataset.tid !== 'around_the_world' && !MAP_PACKS[el.dataset.tid]) return; S.advStart = { ...S.advStart, tid: el.dataset.tid, mode: 'solo', people: [], problem: null, switchTo: null }; render(); window.scrollTo(0, 0); },
  'adv-start-way'(el) { S.advStart.mode = el.dataset.mode; S.advStart.problem = null; S.advStart.switchTo = null; render(); },
  'adv-start-person'(el) { S.advStart.people = toggleIn(S.advStart.people, el.dataset.uid); render(); },
  'adv-start-late'(el) { S.advStart.late = el.dataset.v; render(); },
  'adv-start-days'(el) { S.advStart.days = Number(el.dataset.v); render(); },
  async 'adv-start-go'() { await advStartGo(false); },
  async 'adv-start-switch'() { await advStartGo(true); },
  'adv-invite'(el) { S.pickQ = ''; S.advMenu = {}; S.advInvite = { run: el.dataset.run, people: [] }; render(); },
  'adv-invite-close'() { S.advInvite = null; render(); },
  'adv-invite-person'(el) { S.advInvite.people = toggleIn(S.advInvite.people, el.dataset.uid); render(); },
  async 'adv-invite-send'() {
    const k = S.advInvite; k.busy = true; k.problem = null; render();
    try { await rpc.adventureInviteMore(k.run, k.people); k.sent = true; await advReload(); }
    catch (e) { k.problem = ADV_START_REFUSAL[e && e.code] || "That didn't go through. Try again in a moment."; }
    k.busy = false; render();
  },
  async 'zip-save'() { await atwZipSave(); },
  'zip-change'() { const h = (S.atwZip || {}).home || {}; S.atwZip = { state: 'ask', zip: h.postal_code || '', country: h.country || 'US', home: h }; render(); },
  'zip-retry'() { S.atwZip = null; render(); },
  'zip-keep'() { const h = (S.atwZip || {}).home || {}; S.atwZip = { state: h.placed === false ? 'unlisted' : 'saved', home: h }; render(); },
  async 'zip-age'(el) {
    const z = S.atwZip, adult = el.dataset.v === '1'; z.busy = true; z.problem = null; render();
    try { await API.rpc.ageConfirm(adult); } catch (e) { z.busy = false; z.problem = "That didn't go through. Try again in a moment."; render(); return; }
    z.busy = false;
    if (adult) { z.state = 'ask'; await atwZipSave(); } else { S.atwZip = { state: 'minor' }; render(); }
  },
  async 'atw-start'() {
    S.atwStart = { busy: true }; render();
    try { await rpc.adventureStart('around_the_world', 'solo', []); S.atwStart = null; await advReload(); }
    catch (e) { S.atwStart = { problem: ADV_START_REFUSAL[e && e.code] || "That didn't go through. Try again in a moment." }; }
    render();
  },
  'stat-edit'() { S.statEdit = !S.statEdit; S.statProblem = null; render(); },
  async 'stat-toggle'(el) { const k = el.dataset.key; await statTrack(k, el.getAttribute('aria-pressed') !== 'true'); },
  'adv-menu'(el) { const id = el.dataset.run; S.advMenu = S.advMenu || {}; const k = S.advMenu[id] || {}; S.advMenu = { [id]: k.open && !k.confirm ? {} : { open: true } }; render(); },
  'adv-leave'(el) { S.advMenu = { [el.dataset.run]: { open: true, confirm: true } }; render(); },
  async 'adv-leave-yes'(el) { S.advMenu = {}; await advChange(el.dataset.run, 'leave'); },
  async 'ch-decline'(el) { await answerInvite(el, false); },
  retry() { load(); },
  'retry-part'() { S.partError = null; render(); },
  async 'cn-invite'(el) {
    const k = cnS(), id = el.dataset.id, R = API.rpc || {};
    if (typeof R.meConnectInvite !== 'function') { k.note[id] = 'Refresh the page to connect.'; render(); return; }
    k.busyId = id; delete k.note[id]; render();
    try { await R.meConnectInvite(id); k.busyId = null; await cnReload(); }
    catch (e) { k.busyId = null; k.note[id] = CN_REFUSED[e && e.code] || "Couldn't send. Try again."; render(); }
  },
  async 'cn-accept'(el) { await cnAnswer(el, true); },
  async 'cn-decline'(el) { await cnAnswer(el, false); },
  // Resend (Ethan 12-22 10:37 AM): the app's own calls, no new server part: the waiting request is withdrawn and sent
  // fresh, so they get a new "wants to connect" in the app. Once per person per visit, so nobody gets a pile of them.
  async 'cn-resend'(el) {
    const k = cnS(), conn = el.dataset.id, who = el.dataset.user, R = API.rpc || {};
    if (k.resent[who]) { k.note[who] = 'Already sent again. Give them a little time.'; render(); return; }
    if (typeof R.meConnectRemove !== 'function' || typeof R.meConnectInvite !== 'function') { k.note[who] = 'Refresh the page to resend.'; render(); return; }
    k.busyId = who; delete k.note[who]; render();
    try { await R.meConnectRemove(conn); await R.meConnectInvite(who); k.resent[who] = Date.now(); cnResentSave(k.resent); }
    catch (e) { k.note[who] = CN_REFUSED[e && e.code] || (e && e.code === 'rate_limited' ? "You've sent a lot today. Try again tomorrow." : "Couldn't resend. Try again."); }
    k.busyId = null; await cnReload();
  },
  'cn-remove'(el) { cnS().removing = el.dataset.id; render(); },
  'cn-remove-no'() { cnS().removing = null; render(); },
  async 'cn-remove-yes'(el) {
    const k = cnS(), id = el.dataset.id, R = API.rpc || {};
    k.removing = null;
    if (typeof R.meConnectRemove !== 'function') { k.note[id] = 'Refresh the page to remove.'; render(); return; }
    try { await R.meConnectRemove(id); delete k.note[id]; await cnReload(); }
    catch (e) { k.note[id] = CN_REFUSED[e && e.code] || "That didn't go through. Try again in a moment."; render(); }
  },
  async 'cn-copy'() {
    const k = cnS(), c = ((S.overview || {}).me || {}).invite_code;
    try { await navigator.clipboard.writeText(c); k.copied = true; render(); setTimeout(() => { k.copied = false; render(); }, 2000); } catch { /* the code is on screen */ }
  },
  'nav-toggle'() { S.navOpen = !S.navOpen; render(); },
  'nav-close'() { S.navOpen = false; render(); },
  async 'sign-out'() {
    await auth.signOut();
    location.replace(links().signIn);
  },
  'join-back'() { S.join = { step: 'code', code: S.join.code, preview: null, band: null, error: null, outcome: null }; render(); },
  'join-again'() { S.join = { step: 'code', code: '', preview: null, band: null, error: null, outcome: null }; render(); },
};
// Answering a Challenge invitation (the app's challenge_respond); one already started takes today as my first day.
async function answerInvite(el, accept) {
  const c = ((S.overview || {}).challenges || []).find((x) => String(x.id) === el.dataset.ch);
  if (!c || !rpc.challengeRespond) return;
  el.closest('.mc-answer').querySelectorAll('button').forEach((b) => { b.disabled = true; });
  const started = c.starts_on && c.starts_on <= new Date().toLocaleDateString('en-CA');
  try {
    await rpc.challengeRespond(c.id, accept, started ? new Date().toLocaleDateString('en-CA') : null);
    S.overview = await rpc.connectOverview().catch(() => S.overview);
    S.standings = {};
  } catch (e) {
    alertNote(e.message || "That didn't go through. Please try again.");
  }
  render();
}
async function refreshChat(id) {
  const page = await rpc.chatPage(id);
  S.chat[id].lines = ((page && page.messages) || []).slice().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
}
async function chatSend(id, send) {
  const k = S.chat[id]; if (!k || k.sending) return false;
  k.sending = true; k.problem = null; render();
  let ok = false;
  try {
    const res = await send();
    if (res && res.message) (k.lines ||= []).push(res.message); else await refreshChat(id);
    ok = true;
  } catch (e) { k.problem = CHAT_PROBLEMS[e.code] || "Couldn't send that. Check your connection and try again."; }
  k.sending = false;
  render();
  app.querySelectorAll('[data-chat-lines]').forEach((b) => { b.scrollTop = b.scrollHeight; });
  return ok;
}
app.addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-chat-form]'); if (!f) return;
  e.preventDefault();
  const id = f.dataset.chatForm, k = S.chat[id]; if (!k) return;
  const body = (k.draft || '').replace(/\s+/g, ' ').trim();
  if (!body) { k.problem = CHAT_PROBLEMS.empty; render(); return; }
  if (await chatSend(id, () => rpc.chatText(id, body))) {
    k.draft = '';
    render();
    const box = app.querySelector(`[data-chat-input="${CSS.escape(id)}"]`); if (box) box.focus();
  }
});
app.addEventListener('input', (e) => {
  if (e.target.matches('[data-hs-q]')) { S.hsQ = e.target.value; const pos = e.target.selectionStart; render(); const b = document.querySelector('[data-hs-q]'); if (b) { b.focus(); b.setSelectionRange(pos, pos); } return; }
  if (!e.target.matches('[data-hub-search]')) return;
  S.hubSearch = e.target.value; const pos = e.target.selectionStart; render();
  const b = document.querySelector('[data-hub-search]'); if (b) { b.focus(); b.setSelectionRange(pos, pos); }
});
app.addEventListener('input', (e) => {
  if (e.target.matches('[data-cc-q]')) { ccState().q = e.target.value; const pos = e.target.selectionStart; render(); const b = document.querySelector('[data-cc-q]'); if (b) { b.focus(); b.setSelectionRange(pos, pos); } return; }
  const f = e.target.dataset && e.target.dataset.ccIn; if (!f || !S.cc) return;
  S.cc[f] = /^(name|prize|cons)$/.test(f) ? e.target.value : Number(e.target.value); S.cc.err = '';
  if (e.target.tagName === 'SELECT' || f === 'custom') render();
});
app.addEventListener('input', (e) => {
  const q = e.target.matches('[data-cn-q]'), fl = e.target.matches('[data-cn-filter]');
  if (!q && !fl) return;
  const k = cnS(); if (q) { k.q = e.target.value; return; }
  k.filter = e.target.value; const pos = e.target.selectionStart; render();
  const b = document.querySelector('[data-cn-filter]'); if (b) { b.focus(); b.setSelectionRange(pos, pos); }
});
app.addEventListener('input', (e) => {
  if (!e.target.matches('[data-pick-q]')) return;
  S.pickQ = e.target.value; const pos = e.target.selectionStart; render();
  const b = document.querySelector('[data-pick-q]'); if (b) { b.focus(); b.setSelectionRange(pos, pos); }
});
app.addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-member-join]'); if (!f) return;
  e.preventDefault();
  const code = f.elements.code.value.trim();
  if (!code) { toast('Type the member code first.'); return; }
  const btn = f.querySelector('button'); btn.disabled = true;
  try {
    const r = await rpc.rosterJoin(code);
    const name = (r && r.partner && r.partner.name) || 'the business';
    const bad = { not_found: "That code doesn't work. Check it with the business.", too_many_tries: 'Too many codes tried today. Try again tomorrow.',
      own_partner: "That's your own business's code.", not_available: "Member lists aren't available on this account.", sign_in: 'Sign in first.' };
    if (r && r.error) { toast(bad[r.error] || "That didn't work. Try again."); return; }
    toast(r.status === 'member' ? `You're a member of ${name}. Its members-only Challenges are open to you.` : `Sent to ${name}. You'll get a message when they approve you.`);
    f.elements.code.value = '';
    try { S.rosters = (await rpc.rosterMine()) || S.rosters; } catch { /* keep the list */ }
    render();
  } catch { toast("That didn't work. Check your connection and try again."); } finally { btn.disabled = false; }
});
app.addEventListener('submit', (e) => { if (!e.target.matches('[data-cn-form]')) return; e.preventDefault(); cnSearch(); });
app.addEventListener('input', (e) => { if (e.target.matches('[data-adv-label]') && S.advStart) S.advStart.label = e.target.value.slice(0, 40); });
app.addEventListener('input', (e) => {
  if (!e.target.matches('[data-adv-q]') || !S.advStart) return;
  S.advStart.q = e.target.value; const pos = e.target.selectionStart; render();
  const b = document.querySelector('[data-adv-q]'); if (b) { b.focus(); b.setSelectionRange(pos, pos); }
});
app.addEventListener('input', (e) => {
  const box = e.target.closest('[data-chat-input]'); if (!box) return;
  const k = S.chat[box.dataset.chatInput]; if (k) k.draft = box.value;
});
// New Smack Talk while the Challenges page is open: every 20 seconds, never while someone is typing.
setInterval(() => {
  if (document.hidden || section() !== 'challenges' || !param('ch') || !S.chat) return;
  const typing = document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-chat-input]');
  if (typing) return;
  const ids = Object.keys(S.chat).filter((id) => S.chat[id].sum && !S.chat[id].hidden && !S.chat[id].sending);
  if (!ids.length) return;
  Promise.all(ids.map((id) => refreshChat(id).catch(() => {}))).then(() => {
    const now = document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-chat-input]');
    if (!now && section() === 'challenges') render();
  });
}, 20000);
const alertNote = (m) => { S.note = m; setTimeout(() => { S.note = null; render(); }, 6000); };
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

// Links inside the dashboard (./?section=...) switch page without reloading.
// Connections search on home (Ethan 12-18 3:12 PM): filter the scrolling list as you type.
app.addEventListener('input', (e) => {
  const box = e.target.closest('[data-people-search]'); if (!box) return;
  const q = box.value.trim().toLowerCase();
  const list = box.closest('.people-side').querySelector('.people'); let shown = 0;
  list.querySelectorAll('.person').forEach((el) => { const hit = !q || el.dataset.name.includes(q); el.hidden = !hit; if (hit) shown += 1; });
  let none = list.querySelector('.people-none'); if (!shown && !none) { none = document.createElement('p'); none.className = 'side-empty people-none'; none.textContent = 'No one by that name.'; list.append(none); }
  if (none) none.hidden = !!shown;
});
app.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const a = e.target.closest('a[href^="./?"]');
  if (!a || !app.contains(a) || a.target) return;
  e.preventDefault();
  history.pushState(null, '', a.getAttribute('href'));
  render();
  const id = a.hash && a.hash.slice(1);
  requestAnimationFrame(() => {
    const t = id && document.getElementById(id);
    if (t) t.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0);
  });
});
const openCard = (card) => { history.pushState(null, '', card.dataset.open); render(); requestAnimationFrame(() => window.scrollTo(0, 0)); };
app.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const card = e.target.closest('.mc-card[data-open]');
  if (!card || e.target.closest('a, button, input, select, textarea')) return;
  openCard(card);
});
app.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches && e.target.matches('.mc-card[data-open]')) openCard(e.target); });
// an open ••• menu closes on any tap outside it, or Esc (Ethan 12-21 6:10 PM)
document.addEventListener('click', (e) => {
  if (!S.advMenu || !Object.keys(S.advMenu).length) return;
  if (e.target.closest('.adv-menu, .adv-more')) return;
  S.advMenu = {}; render();
}, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.advMenu && Object.keys(S.advMenu).length) { S.advMenu = {}; render(); } });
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
// Account settings shows the current background's name: draw it again when one is chosen in the gallery.
window.addEventListener('innerise:world', () => { if (section() === 'account') render(); });
// Around the World ZIP box: keep what's typed across redraws, Enter saves.
document.addEventListener('input', (e) => { if (e.target.matches && e.target.matches('[data-zip]') && S.atwZip) S.atwZip.zip = e.target.value; });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-zip]')) { e.preventDefault(); atwZipSave(); } });

/* Hold a picture to see it bigger (Ethan 12-25 11:44 AM, look approved 3:06 PM): press and hold any
   person's photo or emoji for ~1/3 s; it pops up big in the middle, the page dims; let go or tap closes.
   A quick tap still does what it did. Only what the small face already shows can be enlarged. */
(() => {
  let timer = null, shown = null, startX = 0, startY = 0, swallow = false;
  const close = () => { if (shown) { shown.remove(); shown = null; } };
  const cancel = () => { clearTimeout(timer); timer = null; };
  document.addEventListener('pointerdown', (e) => {
    const host = e.target.closest?.('.face, .adv-face'); const img = host && host.querySelector('img');
    if (!img || !img.currentSrc) return;
    startX = e.clientX; startY = e.clientY; cancel();
    timer = setTimeout(() => {
      timer = null; close(); swallow = true;
      shown = document.createElement('div');
      shown.className = 'face-zoom';
      shown.innerHTML = `<img src="${esc(img.currentSrc)}" alt="">`;
      /* never stretch a picture past its own pixels (older ones were saved at 400) */
      const px = Math.round((img.naturalWidth || 400) / Math.max(1, window.devicePixelRatio || 1) * 1.15);
      const big = shown.querySelector('img'); big.style.width = big.style.height = `min(72vw, 320px, ${px}px)`;
      shown.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); close(); });
      document.body.appendChild(shown);
    }, 350);
  }, { passive: true });
  document.addEventListener('pointermove', (e) => { if (timer && Math.hypot(e.clientX - startX, e.clientY - startY) > 10) cancel(); }, { passive: true });
  const up = () => { cancel(); if (shown) close(); };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  document.addEventListener('click', (e) => { if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('contextmenu', (e) => { if (e.target.closest?.('.face, .adv-face')) e.preventDefault(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
})();
