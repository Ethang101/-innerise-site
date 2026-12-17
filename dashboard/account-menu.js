// The account menu: one InneRISE account, every dashboard it can open (Ethan, 12-17). Shared by the business dashboard
// (/dashboard/) and the personal one (/me/), so both show the same menu:
//   Personal dashboard · each business or organization this account helps run · Add a Business · Join an Organization ·
//   Account settings · Sign out.
// It only links: what each dashboard shows is decided there, and the server checks every call again. Switching keeps the
// person signed in (the same account on the same website). The last dashboard opened is remembered on this device.
import { DEMO, carrySession } from './api.js';

const LAST_KEY = 'innerise.lastDashboard';
const store = {
  get() { try { return localStorage.getItem(LAST_KEY); } catch { return null; } },
  set(v) { try { localStorage.setItem(LAST_KEY, v); } catch { /* private window */ } },
};
// 'me', or 'org:<id>'.
export const lastDashboard = () => store.get();
export const rememberDashboard = (v) => { if (v) store.set(v); };

// The website's background (Ethan, 12-17 4:00-4:06 PM): his own photographs, the InneRISE World Collection (world.js).
import { current as currentWorld, openGallery } from './world.js';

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
  addBusiness: withDemo(`${root}dashboard/?section=register&kind=business`),
  join: withDemo(`${root}me/?section=join`),
  account: withDemo(`${root}me/?section=account`),
  signIn: withDemo(`${root}dashboard/?to=me`),
});

const KIND = { business: 'Workplace', school: 'School', district: 'School district', college: 'College or university', partner: 'Business partner' };
const initial = (s) => (String(s || '').trim()[0] || '?').toUpperCase();

// opts: { email, name, orgs: [{ org_id, name, kind }], staff, here: 'me' | 'join' | 'account' | 'staff' | <org id>, root, icon(name),
//   child } — a child account's menu has only its own dashboard, Account settings and Sign out (a parent manages the rest).
export function accountMenu(opts) {
  const L = links(opts.root);
  const icon = opts.icon || (() => '');
  const item = (href, label, ic, on, sub = '') => `<a class="acct-item${on ? ' on' : ''}" href="${escape(href)}" data-carry${on ? ' aria-current="page"' : ''}>
      <span class="acct-ic">${icon(ic)}</span><span class="acct-text"><span class="acct-label">${escape(label)}</span>${sub ? `<span class="acct-sub">${escape(sub)}</span>` : ''}</span>
      ${on ? `<span class="acct-check">${icon('check')}</span>` : ''}</a>`;
  const orgs = opts.orgs || [];
  const who = opts.name || opts.email || 'Your InneRISE account';
  return `<details class="acct-menu" data-acct${open ? ' open' : ''}>
    <summary class="acct-button" aria-label="Account and dashboards">
      <span class="acct-avatar" aria-hidden="true">${escape(initial(opts.name || opts.email))}</span>
      <span class="acct-who"><span class="acct-name">${escape(who)}</span>${opts.name && opts.email ? `<span class="acct-email">${escape(opts.email)}</span>` : ''}</span>
      <span class="acct-chev">${icon('chevron')}</span>
    </summary>
    <div class="acct-pop" role="menu">
      <div class="acct-group-label">Dashboards</div>
      ${item(L.me, 'Personal dashboard', 'user', opts.here === 'me', 'Your Challenges and connections')}
      ${opts.child ? '' : orgs.map((o) => item(L.org(o.org_id), o.name, 'building', opts.here === o.org_id, KIND[o.kind] || '')).join('')}
      ${opts.staff && !opts.child ? item(L.staff, 'InneRISE administration', 'shield', opts.here === 'staff') : ''}
      <div class="acct-rule"></div>
      <button type="button" class="acct-item acct-world" data-world-open style="--t:${escape(currentWorld().tint)}"><span class="acct-ic acct-world-dot" aria-hidden="true"></span><span class="acct-text"><span class="acct-label">Background</span><span class="acct-sub">${escape(currentWorld().name)} · World Collection</span></span></button>
      <div class="acct-rule"></div>
      ${opts.child ? '' : item(L.addBusiness, 'Add a Business', 'plus', false, 'Become a sponsor or business partner')}
      ${opts.child ? '' : item(L.join, 'Join an Organization', 'ticket', opts.here === 'join', 'With an invitation code')}
      ${item(L.account, 'Account settings', 'gear', opts.here === 'account')}
      <div class="acct-rule"></div>
      <button type="button" class="acct-item acct-signout" data-act="sign-out"><span class="acct-ic">${icon('signout')}</span><span class="acct-text"><span class="acct-label">Sign out</span></span></button>
    </div>
  </details>`;
}

// Whether the menu is open, so a page that draws itself again (data arriving) keeps it open.
let open = false;

// Once per page: close the menu on a click outside it or on Escape, and keep the demo's sample account signed in when a
// link leaves for the other dashboard.
let wired = false;
export function wireAccountMenu() {
  if (wired) return;
  wired = true;
  document.addEventListener('toggle', (e) => { if (e.target.matches && e.target.matches('details[data-acct]')) open = e.target.open; }, true);
  document.addEventListener('click', (e) => {
    document.querySelectorAll('details[data-acct][open]').forEach((d) => { if (!d.contains(e.target)) { d.open = false; open = false; } });
    const world = e.target.closest && e.target.closest('[data-world-open]');
    if (world) {
      document.querySelectorAll('details[data-acct][open]').forEach((d) => { d.open = false; open = false; });
      openGallery();
      return;
    }
    const a = e.target.closest && e.target.closest('a[data-carry]');
    if (a) carrySession();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('details[data-acct][open]').forEach((d) => { d.open = false; open = false; const s = d.querySelector('summary'); if (s) s.focus(); });
  });
}
