// The dashboard switcher and the account menu: one InneRISE account, every dashboard it can open (Ethan, 12-17; one switcher
// at the top of the sidebar, 12-19). Shared by the business dashboard (/dashboard/) and the personal one (/me/).
// It only links: what each dashboard shows is decided there, and the server checks every call again. Switching keeps the
// person signed in (the same account on the same website). The last dashboard opened is remembered on this device.
import { DEMO, carrySession } from './api.js?v=cm0101k';

const LAST_KEY = 'innerise.lastDashboard';
const store = {
  get() { try { return localStorage.getItem(LAST_KEY); } catch { return null; } },
  set(v) { try { localStorage.setItem(LAST_KEY, v); } catch { /* private window */ } },
};
// 'me', or 'org:<id>'.
export const lastDashboard = () => store.get();
export const rememberDashboard = (v) => { if (v) store.set(v); };

// The website's background (Ethan, 12-17 4:00-4:06 PM): his own photographs, the InneRISE World Collection (world.js).
// Background lives in Account settings (Ethan 12-18 1:09 PM); the click on [data-world-open] anywhere still opens the gallery.
import { openGallery } from './world.js';

const escape = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The demo's ?demo=... goes with every link, so the sample account stays the sample account.
function withDemo(href) {
  if (!DEMO) return href;
  const d = new URLSearchParams(location.search).get('demo');
  const tag = d ? `demo=${encodeURIComponent(d)}` : 'demo';
  return href + (href.includes('?') ? '&' : '?') + tag;
}
// root: the website's top, from this page ('../' from /dashboard/ and /me/).
export const links = (root = '../') => ({
  me: withDemo(`${root}me/`),
  org: (id) => withDemo(`${root}dashboard/?org=${encodeURIComponent(id)}`),
  staff: withDemo(`${root}dashboard/?section=staff`),
  addBusiness: withDemo(`${root}dashboard/?section=register&kind=partner`),
  join: withDemo(`${root}me/?section=join`),
  account: withDemo(`${root}me/?section=account`),
  signIn: withDemo(`${root}dashboard/?to=me`),
});

const KIND = { business: 'Workplace', school: 'School', district: 'School district', college: 'College or university', partner: 'Business partner' };
const initial = (s) => (String(s || '').trim()[0] || '?').toUpperCase();

// Each dashboard in the menu shows its own picture (Ethan 12-18 1:51 PM): an organization's logo once it has one, otherwise its
// initial on a tile; the personal dashboard shows the account's photo when there is one, otherwise its initial; InneRISE
// administration shows the InneRISE icon. Logos come from prize_giver_get (only those who manage prizes can read it; any
// error just means "no logo"), kept for 9 minutes in this tab because the signed address lasts 10.
const LOGO_KEY = 'innerise.menuLogos';
const LOGO_MS = 9 * 60 * 1000;
let logoCache = {};
try { logoCache = JSON.parse(sessionStorage.getItem(LOGO_KEY) || '{}') || {}; } catch { logoCache = {}; }
const fresh = (id) => logoCache[id] && logoCache[id].exp > Date.now();
let loading = null;
// Fetches the logos not known yet; resolves true when something new arrived, so the page can draw the menu again.
export function loadMenuLogos(orgs, { rpc, logos }) {
  const todo = (orgs || []).filter((o) => o && o.org_id && !fresh(o.org_id));
  if (!todo.length || loading) return Promise.resolve(false);
  loading = Promise.all(todo.map(async (o) => {
    let url = null;
    try {
      const g = await rpc.prizeGiverGet(o.org_id);
      if (g && g.logo_path) url = await logos.url(g.logo_path);
    } catch { url = null; }
    logoCache[o.org_id] = { url, exp: Date.now() + LOGO_MS };
    return !!url;
  })).then((got) => {
    try { sessionStorage.setItem(LOGO_KEY, JSON.stringify(logoCache)); } catch { /* private mode */ }
    loading = null;
    return got.some(Boolean);
  });
  return loading;
}
const menuLogo = (id) => (fresh(id) ? logoCache[id].url : null);
const pic = (url, alt) => `<span class="acct-ic acct-pic"><img src="${escape(url)}" alt="${escape(alt)}" loading="lazy"></span>`;
const tile = (text, kind) => `<span class="acct-ic acct-tile k-${escape(kind)}" aria-hidden="true">${escape(text)}</span>`;

// opts: { email, name, photo, orgs: [{ org_id, name, kind }], staff, here: 'me' | 'join' | 'account' | 'staff' | <org id>, root,
//   icon(name), child }.
// Two menus (Ethan 12-19 9:40 AM, "one switcher"): the DASHBOARD SWITCHER at the top of the sidebar (the dashboard you're in,
// with its picture, full name and type; it opens every dashboard, then Add a Business and Join an Organization) and the
// ACCOUNT button at the bottom (Account settings, Sign out). A child account has no switcher: a parent manages the rest.
const itemOf = (icon) => (href, label, ic, on, sub = '', face = '') => `<a class="acct-item${on ? ' on' : ''}" href="${escape(href)}" data-carry${on ? ' aria-current="page"' : ''}>
      ${face || `<span class="acct-ic">${icon(ic)}</span>`}<span class="acct-text"><span class="acct-label">${escape(label)}</span>${sub ? `<span class="acct-sub">${escape(sub)}</span>` : ''}</span>
      ${on ? `<span class="acct-check">${icon('check')}</span>` : ''}</a>`;
const meFace = (opts) => (opts.photo ? pic(opts.photo, 'Your photo') : tile(initial(opts.name || opts.email), 'me'));
// No logo yet: the app picture for its kind (Ethan 12-19 9:58 AM: no flat letter tiles beside the drawn pictures).
const KIND_ART = { partner: 'partners-store', business: 'protection-organizations', school: 'org-college', district: 'org-school-district', college: 'org-college' };
const kindArt = (o, root) => `<span class="acct-ic acct-art"><img src="${root || '../'}assets/app-art/${KIND_ART[o.kind] || 'protection-organizations'}.webp" alt="" decoding="async"></span>`;
const orgFace = (o, root) => (menuLogo(o.org_id) ? pic(menuLogo(o.org_id), `${o.name} logo`) : kindArt(o, root));
const staffFace = (opts) => pic(`${opts.root || '../'}assets/img/innerise-icon.png`, 'InneRISE');

export function dashSwitcher(opts) {
  if (opts.child) return '';
  const L = links(opts.root);
  const icon = opts.icon || (() => '');
  const item = itemOf(icon);
  const orgs = opts.orgs || [];
  const org = orgs.find((o) => o.org_id === opts.here);
  const cur = opts.here === 'staff' ? { name: 'InneRISE administration', sub: 'InneRISE staff', face: staffFace(opts) }
    : org ? { name: org.name, sub: KIND[org.kind] || '', face: orgFace(org, opts.root) }
      : { name: 'Personal dashboard', sub: '', face: meFace(opts) };
  const meHere = !org && opts.here !== 'staff';
  return `<details class="acct-menu dash-switch" data-acct="switch"${openNow.switch ? ' open' : ''}>
    <summary class="acct-button dash-button" aria-label="Switch dashboard. Now: ${escape(cur.name)}">
      ${cur.face}<span class="acct-who"><span class="acct-name">${escape(cur.name)}</span>${cur.sub ? `<span class="acct-email">${escape(cur.sub)}</span>` : ''}</span>
      <span class="acct-chev">${icon('chevron')}</span>
    </summary>
    <div class="acct-pop" role="menu">
      <div class="acct-group-label">Dashboards</div>
      ${item(L.me, 'Personal dashboard', 'user', meHere, 'Your Challenges and connections', meFace(opts))}
      ${item(`${opts.root || '../'}marketplace/`, 'Marketplace', 'bag', false, 'InneRISE gear and keepsakes', `<span class="acct-ic acct-art"><img src="${opts.root || '../'}assets/app-art/partners-store.webp" alt="" decoding="async"></span>`)}
      ${orgs.map((o) => item(L.org(o.org_id), o.name, 'building', opts.here === o.org_id, KIND[o.kind] || '', orgFace(o, opts.root))).join('')}
      ${opts.staff ? `<div class="acct-rule"></div>${item(L.staff, 'InneRISE administration', 'shield', opts.here === 'staff', 'InneRISE staff only', staffFace(opts))}` : ''}
      <div class="acct-rule"></div>
      ${item(L.addBusiness, 'Add a Business', 'plus', false, 'Become a sponsor or business partner')}
      ${item(L.join, 'Join an Organization', 'ticket', opts.here === 'join', 'With an invitation code')}
      <div class="acct-rule"></div>
      ${item(L.account, 'Account settings', 'gear', opts.here === 'account', opts.email || '')}
      ${signOut(icon)}
    </div>
  </details>`;
}
// Account settings and Sign out live at the end of the switcher (Ethan 12-19 9:58 AM: no second account button at the bottom).
const signOut = (icon) => `<button type="button" class="acct-item acct-signout" data-act="sign-out"><span class="acct-ic">${icon('signout')}</span><span class="acct-text"><span class="acct-label">Sign out</span></span></button>`;

export function accountMenu(opts) {
  const L = links(opts.root);
  const icon = opts.icon || (() => '');
  const item = itemOf(icon);
  const who = opts.name || opts.email || 'Your InneRISE account';
  return `<details class="acct-menu" data-acct="account"${openNow.account ? ' open' : ''}>
    <summary class="acct-button" aria-label="Your account">
      <span class="acct-avatar" aria-hidden="true">${escape(initial(opts.name || opts.email))}</span>
      <span class="acct-who"><span class="acct-name">${escape(who)}</span>${opts.name && opts.email ? `<span class="acct-email">${escape(opts.email)}</span>` : ''}</span>
      <span class="acct-chev">${icon('chevron')}</span>
    </summary>
    <div class="acct-pop" role="menu">
      ${item(L.account, 'Account settings', 'gear', opts.here === 'account')}
      <div class="acct-rule"></div>
      <button type="button" class="acct-item acct-signout" data-act="sign-out"><span class="acct-ic">${icon('signout')}</span><span class="acct-text"><span class="acct-label">Sign out</span></span></button>
    </div>
  </details>`;
}

// Which menu is open, so a page that draws itself again (data arriving) keeps it open.
const openNow = { switch: false, account: false };

// Once per page: close the menu on a click outside it or on Escape, and keep the demo's sample account signed in when a
// link leaves for the other dashboard.
let wired = false;
export function wireAccountMenu() {
  if (wired) return;
  wired = true;
  document.addEventListener('toggle', (e) => {
    if (!(e.target.matches && e.target.matches('details[data-acct]'))) return;
    openNow[e.target.dataset.acct] = e.target.open;
    if (e.target.open) document.querySelectorAll('details[data-acct][open]').forEach((d) => { if (d !== e.target) { d.open = false; openNow[d.dataset.acct] = false; } });
  }, true);
  document.addEventListener('click', (e) => {
    document.querySelectorAll('details[data-acct][open]').forEach((d) => { if (!d.contains(e.target)) { d.open = false; openNow[d.dataset.acct] = false; } });
    const world = e.target.closest && e.target.closest('[data-world-open]');
    if (world) {
      document.querySelectorAll('details[data-acct][open]').forEach((d) => { d.open = false; openNow[d.dataset.acct] = false; });
      openGallery();
      return;
    }
    const a = e.target.closest && e.target.closest('a[data-carry]');
    if (a) carrySession();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('details[data-acct][open]').forEach((d) => { d.open = false; openNow[d.dataset.acct] = false; const s = d.querySelector('summary'); if (s) s.focus(); });
  });
}
