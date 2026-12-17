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

// The website's theme (Ethan, 12-17 3:44 PM): Sunrise (the default) and the app's own Hills, Ocean, Desert, Forest and Aurora.
// Kept in this browser for now. Only the page, the greeting card and plain glass change (dashboard/nature.css).
const THEME_KEY = 'innerise.theme';
export const THEMES = [
  { id: 'sunrise', name: 'Sunrise', page: 'linear-gradient(160deg, #F2A35E 0%, #175466 45%, #0F3A33 100%)', card: 'linear-gradient(115deg, #13586A, #23805F)' },
  { id: 'hills', name: 'Hills', page: 'linear-gradient(160deg, #B4C8DD 0%, #3B5677 45%, #1F3249 100%)', card: 'linear-gradient(115deg, #4E6E93, #7F9CBB)' },
  { id: 'ocean', name: 'Ocean', page: 'linear-gradient(160deg, #A4D2EA 0%, #1F5A80 45%, #123A52 100%)', card: 'linear-gradient(115deg, #2F6F98, #3E9C9A)' },
  { id: 'desert', name: 'Desert', page: 'linear-gradient(160deg, #EBD3B0 0%, #6E4A5E 45%, #3F2A38 100%)', card: 'linear-gradient(115deg, #8E5F7A, #B98D84)' },
  { id: 'forest', name: 'Forest', page: 'linear-gradient(160deg, #A3D3BC 0%, #24523F 45%, #10302A 100%)', card: 'linear-gradient(115deg, #2F6652, #5E9680)' },
  { id: 'aurora', name: 'Aurora', page: 'linear-gradient(160deg, #6EE7C8 0%, #1A3446 45%, #6A5FB8 100%)', card: 'linear-gradient(115deg, #2E8C86, #6A5FB8)' },
];
export function currentTheme() {
  let t = null;
  try { t = localStorage.getItem(THEME_KEY); } catch { /* private window */ }
  return THEMES.some((x) => x.id === t) ? t : 'sunrise';
}
export function applyTheme(id = currentTheme()) {
  if (id === 'sunrise') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = id;
}
applyTheme();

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
      <div class="acct-group-label">Theme</div>
      <div class="acct-themes" role="group" aria-label="Theme">${THEMES.map((t) => `<button type="button" class="acct-theme${t.id === currentTheme() ? ' on' : ''}" data-theme-pick="${t.id}" aria-pressed="${t.id === currentTheme()}">
        <span class="acct-swatch" style="background:${t.page}" aria-hidden="true"><i style="background:${t.card}"></i></span>${escape(t.name)}</button>`).join('')}</div>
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
    const pick = e.target.closest && e.target.closest('[data-theme-pick]');
    if (pick) {
      const id = pick.dataset.themePick;
      try { localStorage.setItem(THEME_KEY, id); } catch { /* private window */ }
      applyTheme(id);
      document.querySelectorAll('[data-theme-pick]').forEach((b) => { const on = b.dataset.themePick === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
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
