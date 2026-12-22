// Authorized Sales Partner Program: TEST VERSION with made-up data (Ethan 12-22 11:14 AM).
// Nothing here talks to a server: no real payments, no tax numbers, no binding rates, no billing.
import { DEMO, connect, auth, rpc, logos } from '../dashboard/api.js?v=api1222f';
import '../dashboard/world.js';
import { dashSwitcher, wireAccountMenu, loadMenuLogos } from '../dashboard/account-menu.js?v=api1222f';
import { icon } from '../dashboard/icons.js'; // the same picture behind the page as My dashboard (12-22 1:17 PM)
import { PRODUCTS, DEMO_AGREEMENT, STATUSES, VENDORS, APPLICATIONS, DISPUTES, PAYOUT_QUEUE, AUDIT, RESOURCES } from './sp-data.js?v=sp1222c';

const app = document.getElementById('app');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n, cents = false) => `${n < 0 ? '−' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`;
const date = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '');
const prod = (id) => (PRODUCTS.find((p) => p.id === id) || {}).name || id;
const S = { invite: '', invites: [{ name: 'Kim Novak', email: 'jamie@lakeshorebenefits.example', code: 'GLHR-7Q2K', sent: '2026-12-20', state: 'Applied' }, { name: 'Luis Ortega', email: 'luis@ortegasales.example', code: 'ORTG-3M8D', sent: '2026-12-21', state: 'Not opened yet' }], vendor: 'established', flash: '', leadQ: '', leadStage: 'all', appTab: 'Pending', apps: APPLICATIONS.map((a) => ({ ...a })), newLeads: [], applied: null };

// A simple QR-looking square (a picture only: the real code would come from the referral link).
function qr(seed) {
  let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const n = 21; let cells = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const corner = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
    let on;
    if (corner) { const cx = x > 13 ? x - 14 : x, cy = y > 13 ? y - 14 : y; on = cx === 0 || cx === 6 || cy === 0 || cy === 6 || (cx > 1 && cx < 5 && cy > 1 && cy < 5); }
    else { h = (h * 1103515245 + 12345) >>> 0; on = (h >>> 16) % 2 === 0; }
    if (on) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" aria-label="Referral QR code"><g fill="#0b1a24">${cells}</g></svg>`;
}

const top = (on) => `<div class="demo-bar">Test version with sample data. Nothing here is live, no payments are made, and the commission rates shown are an example only, not approved.</div>
<header class="top"><a class="logo" href="#/"><img src="../assets/img/innerise-icon.png" alt=""><span>Inne<b>RISE</b></span><small>Sales Partners</small></a>
<nav>${S.invite ? `<a href="#/?invite=${esc(S.invite)}"${on === 'home' ? ' class="on"' : ''}>Program</a><a href="#/apply"${on === 'apply' ? ' class="on"' : ''}>Apply</a>` : ''}<a href="#/signin"${on === 'signin' ? ' class="on"' : ''}>Partner Sign In</a><a href="#/admin"${on === 'admin' ? ' class="on"' : ''}>InneRISE Admin</a></nav></header>`;

// ---------- Public page ----------
// Invitation only (Ethan 12-22 11:18 AM): not public, not linked from the website. Only an invitation link opens the
// program page and the application; partner pages open only after sign-in.
function gate() {
  return `${top('home')}<main><section class="glass section" style="max-width:640px;margin:60px auto 0;text-align:center">
  <p style="font-size:40px;margin-bottom:8px">🔒</p><h2>Authorized Sales Partners</h2>
  <p class="sub" style="margin-top:8px">This program is by invitation only. If InneRISE invited you, open the link in your invitation email.</p>
  <div class="ctas" style="justify-content:center"><a class="btn" href="#/signin">Existing Partner Sign In</a></div>
  <p class="note" style="margin-top:22px">Test version: <a href="#/?invite=GLHR-7Q2K">open it as an invited person</a></p></section></main>`;
}
function home() {
  if (!S.invite) return gate();
  const ready = PRODUCTS.filter((p) => p.first), later = PRODUCTS.filter((p) => !p.first);
  return `${top('home')}<main>
  <section class="hero"><div>
    <span class="kicker">Authorized Sales Partner Program · By invitation</span>
    <h1>Bring InneRISE to the companies you already serve.</h1>
    <p class="lead">Approved benefits brokers, sales representatives and independent agencies offer InneRISE workplace packages to their clients and earn commission on what those clients pay. InneRISE handles the contract, the billing and the service.</p>
    <div class="ctas"><a class="btn btn-go" href="#/apply">Apply to Become a Partner</a><a class="btn" href="#/signin">Existing Partner Sign In</a></div>
  </div>
  <div class="glass hero-card">
    <div class="row"><span style="font-size:30px">🪪</span><div><b>Your own Vendor ID</b><p class="note">A permanent ID, referral link, code and QR code.</p></div></div>
    <div class="row"><span style="font-size:30px">🛡️</span><div><b>Protected leads</b><p class="note">Register a company before you close and it's yours while you keep working it.</p></div></div>
    <div class="row"><span style="font-size:30px">📈</span><div><b>See every dollar</b><p class="note">Pending, earned and paid commissions, sale by sale.</p></div></div>
  </div></section>

  <section class="glass section"><h2>Why partners join</h2><p class="sub">A product employers ask for, with nothing for you to deliver or support.</p>
  <div class="cards">
    <div class="tile"><span class="em">💼</span><h3>Something new to offer</h3><p>Challenges, rewards and focus tools employees actually use, on their own phones.</p></div>
    <div class="tile"><span class="em">🔁</span><h3>Earn on renewals</h3><p>Commission on first-year sales, renewals and added employees, set out in your own written agreement.</p></div>
    <div class="tile"><span class="em">🧰</span><h3>Everything to sell with</h3><p>Approved prices, brochures, a demo, proposal templates and training.</p></div>
    <div class="tile"><span class="em">🔒</span><h3>Privacy your clients can trust</h3><p>Nobody, partner or employer, ever sees an employee's health, activity or screen time.</p></div>
  </div></section>

  <section class="glass section"><h2>What you can sell</h2><p class="sub">Workplace packages first. More product lines open to partners over time, each with its own approval.</p>
  <div class="cards">${ready.map((p) => `<div class="tile"><h3>${esc(p.name)}</h3><p>${esc(p.note)}</p></div>`).join('')}
  ${later.map((p) => `<div class="tile soon"><h3>${esc(p.name)}</h3><p>Coming later</p></div>`).join('')}</div></section>

  <section class="glass section"><h2>How it works</h2><p class="sub">Simple from the first day.</p>
  <div class="steps">
    <div class="tile"><h3>Apply</h3><p>Tell us about your business, your clients and where you sell. It takes about ten minutes.</p></div>
    <div class="tile"><h3>Get approved</h3><p>InneRISE reviews every application. Once approved, you sign your agreement and set up payouts securely.</p></div>
    <div class="tile"><h3>Register and sell</h3><p>Register a company to protect it, use the approved materials, and bring InneRISE in to sign the contract.</p></div>
    <div class="tile"><h3>Get paid</h3><p>When your customer pays InneRISE, your commission shows up in your dashboard and is paid on schedule.</p></div>
  </div></section>

  <section class="glass section"><h2>Questions</h2><p class="sub">The short answers. Your partner agreement has the details.</p>
    ${[
      ['Who can apply?', 'Benefits brokers, sales representatives, consultants and agencies that sell to employers. Every application is reviewed by InneRISE.'],
      ['How much will I earn?', 'Commission is set in your written partner agreement for each product. It is paid on what your customer actually pays InneRISE, after any discounts, refunds or cancellations.'],
      ['When do I get paid?', 'On the schedule in your agreement, after the customer has paid. Your dashboard shows each commission as pending, approved or paid.'],
      ['What if another partner is talking to the same company?', 'The first partner to register an active lead keeps it for the protection period. If two claims overlap, InneRISE decides fairly, and no partner ever sees another partner\'s details.'],
      ['Can I set my own prices or discounts?', 'No. InneRISE sets prices, signs the contract and bills the customer. That keeps it simple and fair for everyone.'],
      ['Will I see my clients\' employee data?', 'Never. Partners see their own commercial accounts and sales only, never anything about individual employees.'],
      ['Do I need to handle tax forms?', 'You give your tax details once, through a secure payout provider, after approval. InneRISE never asks for them in the application.'],
    ].map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
    <div class="ctas"><a class="btn btn-go" href="#/apply">Apply to Become a Partner</a></div>
  </section></main>`;
}

// ---------- Application ----------
function apply() {
  if (S.applied) return applied();
  if (!S.invite) return gate();
  const opt = (list) => list.map((v) => `<option>${esc(v)}</option>`).join('');
  return `${top('apply')}<main><section class="glass section">
  <h2>Apply to become an Authorized Sales Partner</h2><p class="sub">Invitation ${esc(S.invite)}. About ten minutes. Nothing sensitive: no tax numbers or bank details here.</p>
  <form class="form" data-form="apply">
    <h3>Your business</h3>
    <label class="f">Legal business name<input class="in" name="business" required value="Lakeshore Benefit Advisors"></label>
    <label class="f">Business structure<select class="in" name="structure">${opt(['Sole proprietor', 'LLC', 'Partnership', 'Corporation', 'Other'])}</select></label>
    <label class="f full">Business address<input class="in" name="address" value="410 Lake Ave, Suite 200, Grand Rapids, MI 49503"></label>
    <label class="f">Website<input class="in" name="site" value="lakeshorebenefits.example"></label>
    <label class="f">Are you a licensed benefits broker?<select class="in" name="broker">${opt(['Yes', 'No'])}</select></label>
    <h3>Primary contact</h3>
    <label class="f">Name<input class="in" name="contact" required value="Jamie Torres"></label>
    <label class="f">Title<input class="in" name="title" value="Principal"></label>
    <label class="f">Email<input class="in" type="email" name="email" value="jamie@lakeshorebenefits.example"></label>
    <label class="f">Phone<input class="in" type="tel" name="phone" value="(616) 555-0142"></label>
    <h3>Your sales</h3>
    <label class="f full">Sales experience<textarea class="in" name="experience">12 years selling employee benefits to mid-size employers in West Michigan.</textarea></label>
    <label class="f">Industries you serve<input class="in" name="industries" value="Manufacturing, healthcare, credit unions"></label>
    <label class="f">Where you sell<input class="in" name="territory" value="Michigan"></label>
    <label class="f">Estimated customer base<select class="in" name="customers">${opt(['1-10 companies', '11-50 companies', '51-200 companies', 'More than 200 companies'])}</select></label>
    <label class="f">Typical company size<select class="in" name="size">${opt(['Under 50 employees', '50-250 employees', '250-1,000 employees', 'Over 1,000 employees'])}</select></label>
    <div class="f full"><span class="f" style="display:block;margin-bottom:6px">Products you'd like to sell</span><div class="checks">
      ${PRODUCTS.filter((p) => p.first).map((p, i) => `<label class="chk"><input type="checkbox" name="products" value="${p.id}"${i === 0 ? ' checked' : ''}> ${esc(p.name)}</label>`).join('')}</div></div>
    <label class="f full">Business references (optional)<textarea class="in" name="refs" placeholder="Name, company, phone or email">Mark Ellis, Ellis Tool & Die, (616) 555-0108</textarea></label>
    <h3>Conflicts of interest</h3>
    <div class="full lock" style="background:rgba(255,196,90,.14)"><span>⚖️</span><div><b>Partners can't work for the companies whose challenges they sell.</b> You may not be employed by, own part of, or be paid by any company that runs or sponsors the InneRISE challenges or programs you sell, and you must tell us about any tie you have now or later.</div></div>
    <label class="f full">List any company you work for, own part of, or are paid by (other than your own business)<textarea class="in" name="ties" placeholder="None">None</textarea></label>
    <label class="chk full"><input type="checkbox" name="coi" required checked> I confirm I have no conflict of interest, and I'll tell InneRISE right away if that changes.</label>
    <div class="full lock"><span>🔒</span><div><b>Tax and payment details come later.</b> If you're approved, you'll sign your agreement and give your tax ID and payout details through a secure payout provider. InneRISE never stores them with your application.</div></div>
    <label class="chk full"><input type="checkbox" name="agree" checked> I confirm this information is accurate and that InneRISE may contact me about my application.</label>
    <div class="full ctas"><button class="btn btn-go" type="submit">Send application</button></div>
  </form></section></main>`;
}
function applied() {
  const a = S.applied;
  return `${top('apply')}<main><section class="glass section">
  <h2>Thanks, ${esc(a.contact.split(' ')[0])}. Your application is in.</h2>
  <p class="sub">Application ${esc(a.id)} for ${esc(a.business)}. We'll email you at each step. You can check here any time.</p>
  <div class="track">${STATUSES.slice(0, 4).map((s, i) => `<span class="${i === 0 ? 'on' : ''}">${esc(s)}</span>`).join('')}</div>
  <div class="cards">
    <div class="tile"><h3>1. We review it</h3><p>Usually within five business days. We may ask for more information or references.</p></div>
    <div class="tile"><h3>2. You sign and set up payouts</h3><p>After approval: your partner agreement, then your tax and bank details through the secure payout provider.</p></div>
    <div class="tile"><h3>3. You start selling</h3><p>You get your Vendor ID, referral link, code and QR code, and your dashboard opens.</p></div>
  </div>
  <div class="ctas"><a class="btn" href="#/admin">See it from the InneRISE side</a><a class="btn" href="#/">Back to the program</a></div>
  </section></main>`;
}

// ---------- Sign in (test: pick an example) ----------
function signin() {
  return `${top('signin')}<main><section class="glass section"><h2>Partner Sign In</h2>
  <p class="sub">In the real version this is the normal InneRISE sign-in. In this test version, pick an example account.</p>
  <div class="pick">
    <a class="glass" href="#/v/overview?vendor=new"><b>Northpoint Benefits Group</b><span>Newly approved partner · IR-V-000214 · 2 leads, no customers yet</span></a>
    <a class="glass" href="#/v/overview?vendor=established"><b>Summit Workplace Solutions</b><span>Established partner · IR-V-000127 · 3 representatives, 6 corporate customers</span></a>
    <a class="glass" href="#/admin"><b>InneRISE Admin</b><span>Applications, partners, leads and disputes, payouts, audit history</span></a>
  </div></section></main>`;
}

// ---------- Vendor dashboard ----------
const VNAV = [['overview', '🏠', 'Overview'], ['leads', '🎯', 'My Leads'], ['customers', '🏢', 'My Customers'], ['commissions', '💵', 'Commissions & Payments'], ['resources', '🧰', 'Sales Resources'], ['settings', '⚙️', 'Account Settings']];
// Inside My dashboard (Ethan 12-22 1:17 PM): the same left column as /me, not a site of its own. Sales Partners is open there
// with its parts underneath, like Challenges & Adventures, and every other button goes straight back to the dashboard.
const ART = (n) => `<img class="art nav-art" src="../assets/app-art/${n}.webp" alt="" loading="lazy" decoding="async">`;
const ME_NAV = [['home', 'Home', 'activity-today'], ['challenges', 'Challenges & Adventures', 'challenge-steps'], ['stats', 'My Stats', 'stat-body-measurements'],
  ['connections', 'Connections', 'grid-connections'], ['join', 'Join an Organization', 'org-location'], ['account', 'Settings', 'settings-gear'], ['partners', 'Sales Partners', 'grid-partners']];
// The Personal dashboard switcher on top, exactly as on My dashboard (Ethan 12-22 3:01 PM: never a different menu).
const WHO = { email: '', name: '', photo: '', orgs: [], staff: true, here: 'partners', icon };
async function loadWho() {
  try {
    const ses = await auth.session(); const u = (ses && ses.user) || {};
    WHO.email = u.email || u.phone || '';
    const [orgs, ov] = await Promise.all([rpc.mine().catch(() => []), rpc.connectOverview().catch(() => ({}))]);
    WHO.orgs = (orgs || []).filter((o) => (o.roles || []).length && o.member_status !== 'pending' && ['active', 'pending'].includes(o.status));
    WHO.name = (ov && ov.me && ov.me.first_name) || '';
    route();
    loadMenuLogos(WHO.orgs, { rpc, logos }).then((got) => { if (got) route(); }).catch(() => {});
  } catch { /* the switcher still shows Personal dashboard */ }
}
const meUrl = (id) => (id === 'home' ? '../me/' : `../me/?section=${id}`) ;
function side(kind, page) {
  const sub = [...ANAV.map(([id, e, n]) => [`#/admin/${id}`, e, n, kind === 'admin' && id === page]), ['#/v/overview', '🤝', 'What a partner sees', kind === 'v']];
  const subHtml = `<div class="nav-sub">${sub.map(([h, e, n, on]) => `<a class="nav-sub-link${on ? ' is-on' : ''}" href="${h}"${on ? ' aria-current="true"' : ''}><span class="nav-sub-emo" aria-hidden="true">${e}</span><span>${esc(n)}</span></a>`).join('')}</div>`;
  return `<aside class="sidebar" id="sidebar" aria-label="Main"><div class="side-brand"><div class="side-brand-row"><span class="wordmark wordmark-md" aria-label="InneRISE"><span class="w-inne">Inne</span><span class="w-rise">RISE</span></span><button class="icon-btn nav-close" data-act="nav-close" aria-label="Close menu">${icon('x')}</button></div></div>
  <div class="side-org">${dashSwitcher(WHO)}</div>
  <nav class="nav" aria-label="Personal dashboard">${ME_NAV.map(([id, label, pic]) => id === 'partners'
    ? `<a class="nav-link active nav-apart has-sub is-open" href="#/admin/invitations" aria-current="page">${ART(pic)}<span>${esc(label)}</span><span class="nav-chev" aria-hidden="true"></span></a>${subHtml}`
    : `<a class="nav-link${id === 'challenges' ? ' has-sub' : ''}" href="${meUrl(id)}">${ART(pic)}<span>${esc(label)}</span>${id === 'challenges' ? '<span class="nav-chev" aria-hidden="true"></span>' : ''}</a>`).join('')}</nav></aside>`;
}
function meShell(kind, page, body) {
  return `<div class="shell me-shell sp-in-me${S.navOpen ? ' nav-open' : ''}">
  <header class="topbar"><button class="icon-btn" data-act="nav-toggle" aria-label="Open menu">${icon('menu')}</button><a class="topbar-brand" href="../me/"><span class="wordmark" aria-label="InneRISE"><span class="w-inne">Inne</span><span class="w-rise">RISE</span></span><span class="for-biz">Personal</span></a></header>
  ${side(kind, page)}<div class="scrim" data-act="nav-close"></div>
  <main class="main" id="main"><div class="content sp-content"><p class="sp-test">Test version with sample data. Nothing here is live, no payments are made, and the commission rates shown are an example only, not approved.</p>
  ${S.flash ? `<div class="flash">${esc(S.flash)}</div>` : ''}${body}</div></main></div>`;
}
function vshell(page, body) {
  const v = VENDORS[S.vendor];
  return meShell('v', page, `<div class="pill-tabs sp-vtabs">${VNAV.map(([id, e, n]) => `<a href="#/v/${id}" class="${id === page ? 'on' : ''}"><span aria-hidden="true">${e}</span> ${esc(n)}</a>`).join('')}</div>
  <p class="example">Example partner: <b>${esc(v.name)}</b> · ${esc(v.id)} · ${esc(v.person)} · <a href="#/v/${page}?vendor=${S.vendor === 'new' ? 'established' : 'new'}">${S.vendor === 'new' ? 'Show an established partner' : 'Show a newly approved partner'}</a></p>
  ${body}`);
}
const stageClass = (s) => (/Won|Protected|Approved|Paid/.test(s) ? 'st-green' : /Negotiat|Proposal|Pending|Waiting/.test(s) ? 'st-gold' : /Lost|Expired|Claimed|Declined|Suspended|Adjust|Cancel/.test(s) ? 'st-red' : 'st-blue');
function leadsOf(v) { return [...S.newLeads.filter((l) => l.vendor === S.vendor), ...v.leads]; }

function vOverview() {
  const v = VENDORS[S.vendor], isNew = S.vendor === 'new';
  const sum = (st) => v.commissions.filter((c) => c.state === st).reduce((a, c) => a + c.amount, 0);
  const paid = v.payments.reduce((a, p) => a + p.amount, 0);
  const active = v.customers.filter((c) => !/Cancel/.test(c.renewal));
  const opps = leadsOf(v).filter((l) => !/Lost|Expired/.test(l.stage));
  const total = active.reduce((a, c) => a + c.value, 0);
  const max = Math.max(1, ...v.monthly); const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const link = `innerise.app/r/${v.code.toLowerCase()}`;
  return vshell('overview', `<div class="page-h"><div><h1>${isNew ? `Welcome, ${esc(v.person.split(' ')[0])}` : `Good morning, ${esc(v.person.split(' ')[0])}`}</h1><p>${esc(v.name)} · Partner since ${date(v.since)}</p></div><a class="btn btn-go" href="#/v/leads/new">Register a lead</a></div>
  ${isNew ? `<div class="warn"><b>Getting started:</b> ✓ Application approved · ✓ Agreement signed · ✓ Payout details set up with the payout provider · Next: register your first lead.</div>` : ''}
  <div class="glass card" style="margin-bottom:14px"><div class="idrow">${qr(v.id)}
    <div><small class="note">Vendor ID</small><div class="vid">${esc(v.id)}</div><span class="st st-green">● ${esc(v.status)}</span></div>
    <div><small class="note">Referral link</small><div class="copy">${esc(link)}</div><small class="note">Referral code</small><div class="copy">${esc(v.code)}</div></div>
    <div><button class="btn btn-sm" data-act="copy" data-v="${esc(link)}">Copy link</button></div></div></div>
  <div class="kpis">
    <div class="glass kpi blue"><small>Active corporate customers</small><b>${active.length}</b><i>${active.reduce((a, c) => a + c.seats, 0).toLocaleString()} licensed employees</i></div>
    <div class="glass kpi"><small>Registered leads</small><b>${leadsOf(v).length}</b><i>${opps.length} active opportunities</i></div>
    <div class="glass kpi"><small>Total sales (active contracts)</small><b>${money(total)}</b><i>Contract value</i></div>
    <div class="glass kpi gold"><small>Upcoming renewals</small><b>${active.filter((c) => /days|due/.test(c.renewal)).length}</b><i>In the next 12 months</i></div>
    <div class="glass kpi gold"><small>Pending commissions</small><b>${money(sum('Pending'), true)}</b><i>Waiting for the customer-paid period</i></div>
    <div class="glass kpi green"><small>Approved (earned)</small><b>${money(sum('Approved'), true)}</b><i>In the next payment</i></div>
    <div class="glass kpi green"><small>Paid this year</small><b>${money(paid, true)}</b><i>${v.payments.length} payments</i></div>
    <div class="glass kpi"><small>Representatives</small><b>${v.reps.length}</b><i>Under ${esc(v.id)}</i></div>
  </div>
  <div class="two" style="margin-top:14px">
    <div class="glass card"><h2>Monthly commission, 2026</h2>${isNew ? '<p class="empty">Your first commission will show here after your first customer pays.</p>' : `<div class="bars">${v.monthly.map((m) => `<div style="height:${Math.round((m / max) * 100)}%" title="${money(m)}"></div>`).join('')}</div><div class="bars-l">${months.map((m) => `<span>${m}</span>`).join('')}</div><p class="note" style="margin-top:10px">Year to date: ${money(v.monthly.reduce((a, b) => a + b, 0))} · Annual 2025: $58,410</p>`}</div>
    <div class="glass card"><h2>Follow up next</h2><div class="list">${opps.slice(0, 4).map((l) => `<div class="li"><span class="em">🎯</span><div><b>${esc(l.company)}</b><small>${esc(l.stage)} · follow up ${date(l.follow)}</small></div></div>`).join('') || '<p class="empty">No open leads.</p>'}</div></div>
  </div>`);
}

function vLeads() {
  const v = VENDORS[S.vendor];
  const stages = ['all', 'Registered', 'First meeting', 'Demo scheduled', 'Proposal sent', 'Negotiating', 'Lost'];
  const q = S.leadQ.trim().toLowerCase();
  const rows = leadsOf(v).filter((l) => (S.leadStage === 'all' || l.stage === S.leadStage) && (!q || `${l.company} ${l.contact}`.toLowerCase().includes(q)));
  return vshell('leads', `<div class="page-h"><div><h1>My Leads</h1><p>Register a company to protect it while you work it. Protection lasts ${DEMO_AGREEMENT.leadDays} days and renews when you log activity.</p></div><a class="btn btn-go" href="#/v/leads/new">Register a new lead</a></div>
  <div class="glass card"><div class="filters"><input class="in" data-in="leadQ" type="search" placeholder="Search companies or contacts" value="${esc(S.leadQ)}">
  <div class="pill-tabs">${stages.map((s) => `<button data-act="stage" data-v="${esc(s)}" class="${S.leadStage === s ? 'on' : ''}">${s === 'all' ? 'All' : esc(s)}</button>`).join('')}</div></div>
  <div class="tbl"><table class="t sstack"><thead><tr><th>Company</th><th>Stage</th><th class="hide-s">Products</th><th class="n">Est. value</th><th>Follow up</th><th>Protection</th></tr></thead><tbody>
  ${rows.map((l) => `<tr><td><b>${esc(l.company)}</b><small>${esc(l.contact)} · ${l.employees.toLocaleString()} employees${l.rep ? ` · ${esc(l.rep)}` : ''}</small></td><td class="st ${stageClass(l.stage)}">${esc(l.stage)}</td>
  <td class="hide-s">${l.products.map(prod).map(esc).join('<br>')}</td><td class="n">${money(l.value)}</td><td>${date(l.follow) || '—'}</td>
  <td><span class="st ${stageClass(l.approval)}">${esc(l.approval)}</span><small>${l.expires ? `Until ${date(l.expires)}` : ''}</small></td></tr>`).join('') || '<tr><td colspan="6" class="empty">No leads match.</td></tr>'}
  </tbody></table></div></div>`);
}

function vLeadNew() {
  return vshell('leads', `<div class="page-h"><div><h1>Register a new lead</h1><p>We check it right away against existing customers and other registrations. You'll only see whether it's available, never another partner's details.</p></div></div>
  <div class="glass card"><form class="form" data-form="lead">
    <label class="f">Company name<input class="in" name="company" required placeholder="Company name" value="Maple Valley Credit Union"></label>
    <label class="f">Company website<input class="in" name="site" value="maplevalleycu.example"></label>
    <label class="f">Primary business contact<input class="in" name="contact" value="Grace Kim, HR Manager"></label>
    <label class="f">Estimated employees<input class="in" name="employees" type="number" min="1" value="130"></label>
    <div class="f full"><span style="margin-bottom:6px;display:block">Products of interest</span><div class="checks">${PRODUCTS.filter((p) => p.first).map((p, i) => `<label class="chk"><input type="checkbox" name="products" value="${p.id}"${i === 0 ? ' checked' : ''}> ${esc(p.name)}</label>`).join('')}</div></div>
    <label class="f">Estimated contract value (per year)<input class="in" name="value" type="number" min="0" value="11700"></label>
    <label class="f">Sales stage<select class="in" name="stage">${['Registered', 'First meeting', 'Demo scheduled', 'Proposal sent', 'Negotiating'].map((s) => `<option>${s}</option>`).join('')}</select></label>
    <label class="f">Next follow-up<input class="in" name="follow" type="date" value="2027-01-05"></label>
    <label class="f full">Notes<textarea class="in" name="notes">Met at the chamber breakfast; interested in a spring step challenge.</textarea></label>
    <p class="note full">Test version: try "Ellis Tool & Die" (a declared tie, so a conflict of interest), "Blue Lake Software" to see what happens when another partner already registered a company, or "Meridian Insurance Group" for an existing InneRISE customer.</p>
    <div class="full ctas"><button class="btn btn-go" type="submit">Register lead</button><a class="btn" href="#/v/leads">Cancel</a></div>
  </form></div>`);
}

function vCustomers() {
  const v = VENDORS[S.vendor];
  return vshell('customers', `<div class="page-h"><div><h1>My Customers</h1><p>Corporate accounts credited to you. InneRISE holds the contract and the billing.</p></div></div>
  <div class="glass card">${v.customers.length ? `<div class="tbl"><table class="t sstack"><thead><tr><th>Customer</th><th class="hide-s">Package</th><th class="n">Employees</th><th>Contract</th><th class="n">Value / year</th><th>Renewal</th><th>Commission</th></tr></thead><tbody>
  ${v.customers.map((c) => { const r = DEMO_AGREEMENT.rules.find((x) => x.product === c.product); const pct = r ? r.years[Math.min(c.year, r.years.length) - 1] : 0;
    return `<tr><td><b>${esc(c.company)}</b><small>${esc(c.rep)}</small></td><td class="hide-s">${esc(prod(c.product))}</td><td class="n">${c.seats.toLocaleString()}</td><td>${date(c.start)}<small>to ${date(c.end)}</small></td><td class="n">${money(c.value)}</td>
    <td class="st ${stageClass(c.renewal)}">${esc(c.renewal)}</td><td>${/Cancel/.test(c.renewal) ? '<span class="st st-grey">None after cancellation</span>' : `Year ${c.year}: ${pct}%<small>Example rate</small>`}</td></tr>`; }).join('')}
  </tbody></table></div><p class="note" style="margin-top:10px">You see company names, packages, seat counts and contract dates only. You never see anything about individual employees.</p>`
  : '<div class="empty"><p style="font-size:30px">🏢</p><b>No customers yet</b><p class="note">When a company you registered signs with InneRISE, it shows up here.</p></div>'}</div>`);
}

function vCommissions() {
  const v = VENDORS[S.vendor];
  const ag = DEMO_AGREEMENT;
  return vshell('commissions', `<div class="page-h"><div><h1>Commissions & Payments</h1><p>Every commission line, from the customer's payment to your payout.</p></div><button class="btn" data-act="statement">Download statement</button></div>
  <div class="glass card" style="margin-bottom:14px"><h2>Your agreement</h2><p>${esc(ag.label)}: Year 1 ${ag.rules[0].years[0]}%, year 2 ${ag.rules[0].years[1]}%, year 3 and after ${ag.rules[0].years[2]}% of what the customer pays.</p>
  <p class="note">Paid: ${esc(ag.payoutSchedule)}. Minimum payout ${money(ag.minPayout)}. A refund or cancellation within ${ag.clawbackDays} days of a payment takes that commission back.</p></div>
  <div class="glass card" style="margin-bottom:14px"><h2>Commission transactions</h2>${v.commissions.length ? `<div class="tbl"><table class="t sstack"><thead><tr><th>Date</th><th>Customer</th><th class="hide-s">What happened</th><th class="n hide-s">Customer paid</th><th class="hide-s">Rate</th><th class="n">Commission</th><th>Status</th></tr></thead><tbody>
  ${v.commissions.map((c) => `<tr><td>${date(c.date)}<small>${esc(c.id)}</small></td><td><b>${esc(c.company)}</b></td><td class="hide-s">${esc(c.what)}</td><td class="n hide-s">${money(c.base, true)}</td><td class="hide-s">${esc(c.rate)}</td><td class="n"><b>${money(c.amount, true)}</b></td><td><span class="st ${stageClass(c.state)}">${esc(c.state)}</span><small>${esc(c.why)}</small></td></tr>`).join('')}
  </tbody></table></div>` : '<p class="empty">No commissions yet.</p>'}</div>
  <div class="two"><div class="glass card"><h2>Payment history</h2>${v.payments.length ? `<div class="list">${v.payments.map((p) => `<div class="li"><span class="em">🏦</span><div><b>${money(p.amount, true)} · ${date(p.date)}</b><small>${p.items} commissions · ${esc(p.method)}</small></div><button class="btn btn-sm" data-act="statement">${esc(p.statement)}</button></div>`).join('')}</div>` : '<p class="empty">No payments yet.</p>'}</div>
  <div class="glass card"><h2>Tax documents</h2><div class="list">
  <div class="li"><span class="em">📄</span><div><b>W-9 on file</b><small>Held by the payout provider, not by InneRISE</small></div></div>
  <div class="li"><span class="em">🧾</span><div><b>2026 Form 1099-NEC</b><small>Available by January 31, 2027</small></div></div>
  ${S.vendor === 'established' ? '<div class="li"><span class="em">🧾</span><div><b>2025 Form 1099-NEC</b><small>Issued Jan 30, 2026</small></div><button class="btn btn-sm" data-act="statement">Download</button></div>' : ''}</div></div></div>`);
}

function vResources() {
  const v = VENDORS[S.vendor];
  return vshell('resources', `<div class="page-h"><div><h1>Sales Resources</h1><p>Approved materials only. Please don't change prices or claims.</p></div></div>
  <div class="two"><div class="glass card"><h2>Materials</h2><div class="list">${RESOURCES.map((r) => `<div class="li"><span class="em">${{ Pricing: '💲', Comparison: '📊', Brochure: '📘', Presentation: '🖥️', Demo: '🎬', Proposal: '📝', Training: '🎓' }[r.kind] || '📄'}</span><div><b>${esc(r.name)}</b><small>${esc(r.note)}</small></div><button class="btn btn-sm" data-act="statement">Open</button></div>`).join('')}</div></div>
  <div class="glass card"><h2>Your referral link and QR code</h2><div style="display:grid;gap:12px;justify-items:start">${qr(v.id)}<div class="copy">innerise.app/r/${esc(v.code.toLowerCase())}</div><div class="ctas" style="margin:0"><button class="btn btn-sm" data-act="copy" data-v="innerise.app/r/${esc(v.code.toLowerCase())}">Copy link</button><button class="btn btn-sm" data-act="statement">Download QR code</button></div>
  <p class="note">Companies that sign up through your link or code are credited to ${esc(v.id)} automatically.</p></div></div></div>`);
}

function vSettings() {
  const v = VENDORS[S.vendor];
  return vshell('settings', `<div class="page-h"><div><h1>Account Settings</h1></div></div>
  <div class="two"><div class="grid">
  <div class="glass card"><h2>Business profile</h2><div class="list"><div class="li"><div><b>${esc(v.name)}</b><small>${esc(v.structure)} · ${esc(v.territory)}</small></div><button class="btn btn-sm">Edit</button></div></div></div>
  <div class="glass card"><h2>Authorized representatives</h2><div class="list">${v.reps.map((r) => `<div class="li"><span class="em">👤</span><div><b>${esc(r.name)}</b><small>${esc(r.role)} · ${esc(r.id)}</small></div></div>`).join('')}</div><div class="ctas"><button class="btn btn-sm">Add a representative</button></div></div>
  </div><div class="grid">
  <div class="glass card"><h2>Agreements</h2><div class="list"><div class="li"><span class="em">📑</span><div><b>Authorized Sales Partner Agreement</b><small>Signed ${date(v.since)}</small></div></div><div class="li"><span class="em">📑</span><div><b>${esc(DEMO_AGREEMENT.label)}</b><small>Commission schedule</small></div></div></div></div>
  <div class="glass card"><h2>Tax and payment</h2><div class="list"><div class="li"><span class="em">🔒</span><div><b>Managed by the payout provider</b><small>Bank account ending ••42 · W-9 on file. InneRISE never stores these.</small></div><button class="btn btn-sm">Update</button></div></div></div>
  <div class="glass card"><h2>Notifications</h2><div class="checks"><label class="chk"><input type="checkbox" checked> Lead protection ending</label><label class="chk"><input type="checkbox" checked> Commission approved</label><label class="chk"><input type="checkbox" checked> Payment sent</label><label class="chk"><input type="checkbox"> Renewal coming up</label></div></div>
  </div></div>`);
}

// ---------- InneRISE admin ----------
const ANAV = [['invitations', '✉️', 'Invitations'], ['applications', '📥', 'Applications'], ['vendors', '🪪', 'Partners'], ['leads', '⚖️', 'Leads & disputes'], ['payouts', '💵', 'Commission payouts'], ['agreements', '📑', 'Agreements'], ['audit', '🕘', 'Audit history']];
function ashell(page, body) {
  return meShell('admin', page, body);
}
function aApplications() {
  const tabs = STATUSES;
  const list = S.apps.filter((a) => a.status === S.appTab);
  return ashell('applications', `<div class="page-h"><div><h1>Applications</h1><p>No one can sell until InneRISE approves them.</p></div></div>
  <div class="pill-tabs" style="margin-bottom:12px">${tabs.map((t) => `<button data-act="apptab" data-v="${esc(t)}" class="${S.appTab === t ? 'on' : ''}">${esc(t)} (${S.apps.filter((a) => a.status === t).length})</button>`).join('')}</div>
  <div class="grid">${list.map((a) => `<div class="glass card"><div class="page-h" style="margin:0"><div><h2 style="margin:0">${esc(a.business)}</h2><p class="note">${esc(a.id)} · ${esc(a.contact)} · sent ${date(a.sent)}</p></div><span class="st ${stageClass(a.status)}">${esc(a.status)}</span></div>
    <p style="margin-top:10px">${esc(a.experience)} · ${esc(a.industries)} · ${esc(a.territory)} · ${esc(a.customers)}</p><p class="note">Wants to sell: ${a.products.map(prod).map(esc).join(', ')}${a.broker ? ' · Licensed broker: check licence and disclosure' : ''}</p>
    <p class="note">Conflict of interest: ${a.coi ? `<span class="st st-red">${esc(a.coi)}</span>` : '<span class="st st-green">None declared, no match with customers or sponsors</span>'}</p>
    ${a.ask ? `<div class="warn" style="margin:10px 0 0">Asked: ${esc(a.ask)}</div>` : ''}${a.vendor ? `<p class="st st-green" style="margin-top:8px">Vendor ID ${esc(a.vendor)}</p>` : ''}
    ${['Pending', 'Under Review', 'Additional Information Required'].includes(a.status) ? `<div class="ctas" style="margin-top:14px"><button class="btn btn-go btn-sm" data-act="app" data-id="${a.id}" data-v="Approved">Approve</button><button class="btn btn-sm" data-act="app" data-id="${a.id}" data-v="Under Review">Under review</button><button class="btn btn-sm" data-act="app" data-id="${a.id}" data-v="Additional Information Required">Ask for more</button><button class="btn btn-sm" data-act="app" data-id="${a.id}" data-v="Declined">Decline</button></div>` : ''}
    ${a.status === 'Approved' ? `<div class="ctas" style="margin-top:14px"><button class="btn btn-sm" data-act="app" data-id="${a.id}" data-v="Suspended">Suspend</button></div>` : ''}
    ${a.status === 'Suspended' ? `<div class="ctas" style="margin-top:14px"><button class="btn btn-sm" data-act="app" data-id="${a.id}" data-v="Approved">Reactivate</button></div>` : ''}
  </div>`).join('') || '<div class="glass card empty">Nothing here.</div>'}</div>`);
}
function aInvitations() {
  return ashell('invitations', `<div class="page-h"><div><h1>Invitations</h1><p>The program isn't public. Only people you invite can see it and apply.</p></div></div>
  <div class="glass card" style="margin-bottom:14px"><h2>Invite someone</h2><form class="form" data-form="invite">
    <label class="f">Name<input class="in" name="name" required value="Priya Raman"></label><label class="f">Email<input class="in" name="email" type="email" required value="priya@ramanpartners.example"></label>
    <label class="f">Type<select class="in" name="type"><option>Independent partner</option><option>InneRISE team member</option></select></label>
    <label class="f">Region<input class="in" name="region" value="Texas"></label>
    <div class="full ctas"><button class="btn btn-go" type="submit">Create invitation link</button></div></form></div>
  <div class="glass card"><h2>Sent</h2><div class="tbl"><table class="t sstack"><thead><tr><th>Person</th><th>Invitation link</th><th>Sent</th><th>Status</th></tr></thead><tbody>
  ${S.invites.map((i) => `<tr><td><b>${esc(i.name)}</b><small>${esc(i.email)}${i.type ? ` · ${esc(i.type)}` : ''}</small></td><td><span class="copy">innerise.app/sales-partners/#/?invite=${esc(i.code)}</span></td><td>${date(i.sent)}</td><td class="st ${i.state === 'Applied' ? 'st-green' : 'st-gold'}">${esc(i.state)}</td></tr>`).join('')}
  </tbody></table></div><p class="note" style="margin-top:10px">Each link works once, for that person, and expires after 30 days.</p></div>`);
}
function aVendors() {
  const rows = [
    ['IR-V-000127', 'Summit Workplace Solutions', 'Approved', 6, 3, 74120],
    ['IR-V-000098', 'Prairie Benefit Partners', 'Approved', 4, 2, 31800],
    ['IR-V-000101', 'Lakeview Sales', 'Approved', 2, 1, 9400],
    ['IR-V-000214', 'Northpoint Benefits Group', 'Approved', 0, 1, 0],
    ['IR-V-000073', 'Metro Wellness Brokers', 'Suspended', 1, 4, 2100],
    ['IR-T-0001', 'InneRISE team · Alex Moreno', 'Approved', 3, 1, 12600],
    ['IR-T-0002', 'InneRISE team · Sam Whitaker', 'Approved', 1, 1, 4100],
  ];
  return ashell('vendors', `<div class="page-h"><div><h1>Partners</h1><p>Independent partners (IR-V) and your own sales team (IR-T), tracked the same way. Search by name or ID.</p></div><button class="btn" data-act="statement">Export report</button></div>
  <div class="glass card"><div class="filters"><input class="in" type="search" placeholder="Name or Vendor ID"></div><div class="tbl"><table class="t sstack"><thead><tr><th>ID</th><th>Partner</th><th>Status</th><th class="n">Customers</th><th class="n">Reps</th><th class="n">Commission 2026</th><th></th></tr></thead><tbody>
  ${rows.map(([id, n, st, c, r, m]) => `<tr><td><b>${id}</b><small>${id.startsWith('IR-T') ? 'InneRISE team' : 'Independent partner'}</small></td><td>${esc(n)}</td><td class="st ${stageClass(st)}">${st}</td><td class="n">${c}</td><td class="n">${r}</td><td class="n">${money(m)}</td><td><a class="btn btn-sm" href="#/v/overview?vendor=${id === 'IR-V-000214' ? 'new' : 'established'}">Open</a></td></tr>`).join('')}
  </tbody></table></div></div>`);
}
function aLeads() {
  return ashell('leads', `<div class="page-h"><div><h1>Leads & disputes</h1><p>Duplicate claims, house accounts and attribution corrections. Partners never see each other's details.</p></div></div>
  <div class="grid">${DISPUTES.map((d) => `<div class="glass card"><div class="page-h" style="margin:0"><h2 style="margin:0">${esc(d.company)}</h2><span class="st ${d.state === 'Open' ? 'st-gold' : 'st-green'}">${esc(d.state)}</span></div>
  <p style="margin-top:8px">First claim: ${esc(d.first)}<br>Second claim: ${esc(d.second)}</p><p class="note">${esc(d.note)}</p>
  ${d.state === 'Open' ? '<div class="ctas" style="margin-top:12px"><button class="btn btn-sm btn-go" data-act="dispute">Keep with first claim</button><button class="btn btn-sm" data-act="dispute">Give to second claim</button><button class="btn btn-sm" data-act="dispute">Split / house account</button></div>' : ''}</div>`).join('')}
  <div class="glass card"><h2>House accounts</h2><p class="note">Companies InneRISE sells to directly. No partner can claim them.</p><div class="list"><div class="li"><span class="em">🏠</span><div><b>Woodland Grill</b><small>Direct customer</small></div></div><div class="li"><span class="em">🏠</span><div><b>Newberry Country Club</b><small>Direct customer</small></div></div></div></div></div>`);
}
function aPayouts() {
  return ashell('payouts', `<div class="page-h"><div><h1>Commission payouts</h1><p>January 15 run. Only commissions on money customers have actually paid.</p></div><button class="btn" data-act="statement">Export</button></div>
  <div class="glass card" style="margin-bottom:14px"><div class="tbl"><table class="t sstack"><thead><tr><th>Partner</th><th class="n">Lines</th><th class="n">Amount</th><th>Check</th><th></th></tr></thead><tbody>
  ${PAYOUT_QUEUE.map((p, i) => `<tr><td><b>${esc(p.vendor)}</b></td><td class="n">${p.items}</td><td class="n">${money(p.amount, true)}</td><td>${esc(p.check)}</td><td>${p.amount ? `<button class="btn btn-sm${i === 0 ? ' btn-go' : ''}" data-act="payout">Approve</button>` : ''}</td></tr>`).join('')}
  </tbody></table></div><p class="note" style="margin-top:10px">Test version: approving does nothing. Real payouts would go through the payout provider after your approval.</p></div>
  <div class="glass card"><h2>Refunds and adjustments to review</h2><div class="list"><div class="li"><span class="em">↩️</span><div><b>Oakmont Hotels · refund of 1 month</b><small>Takes back $1,320.00 from IR-V-000127 (already applied)</small></div></div><div class="li"><span class="em">➕</span><div><b>Oakmont Hotels · 40 seats added</b><small>$240.00 commission on the upgrade, approved</small></div></div></div></div>`);
}
function aAgreements() {
  const ag = DEMO_AGREEMENT;
  return ashell('agreements', `<div class="page-h"><div><h1>Agreements</h1><p>Commission rules are set per partner and per product. Nothing is fixed in the code.</p></div><button class="btn btn-go">New agreement</button></div>
  <div class="glass card"><h2>${esc(ag.label)}</h2><div class="tbl"><table class="t"><thead><tr><th>Product</th><th>Type</th><th>Year 1</th><th>Year 2</th><th>Year 3+</th></tr></thead><tbody>
  ${ag.rules.map((r) => `<tr><td>${esc(prod(r.product))}</td><td>Percent of collected revenue, by contract year</td><td>${r.years[0]}%</td><td>${r.years[1]}%</td><td>${r.years[2]}%</td></tr>`).join('')}</tbody></table></div>
  <p class="note" style="margin-top:10px">Also supported: flat amounts, volume tiers, performance bonuses, renewal-only rates and seat upgrades. Take-back period ${ag.clawbackDays} days · minimum payout ${money(ag.minPayout)} · lead protection ${ag.leadDays} days · ${esc(ag.currency)}.</p>
  <div class="warn" style="margin-top:12px">These rates are a demonstration example and are not approved.</div></div>
  <div class="glass card" style="margin-top:14px"><h2>Terms in every agreement</h2><div class="list">
  <div class="li"><span class="em">⚖️</span><div><b>No conflicts of interest</b><small>The partner may not be employed by, own part of, or be paid by any company that runs or sponsors the challenges or programs they sell, and must report any tie right away. A breach can suspend the partner and stop commission on that account.</small></div></div>
  <div class="li"><span class="em">💲</span><div><b>InneRISE sets prices and terms</b><small>No discounts, contract changes or collecting payments on InneRISE's behalf.</small></div></div>
  <div class="li"><span class="em">🔒</span><div><b>No employee data</b><small>Partners never see individual employees' health, activity, screen time or challenge data.</small></div></div>
  <div class="li"><span class="em">🗣️</span><div><b>Approved claims only</b><small>No health promises; approved materials and logo rules.</small></div></div></div></div>
  <div class="glass card" style="margin-top:14px"><h2>InneRISE team agreement</h2><p class="note">For your own employees who sell. Same tracking and lead protection; their pay is set separately from partner commission.</p></div>`);
}
function aAudit() {
  return ashell('audit', `<div class="page-h"><div><h1>Audit history</h1><p>Every admin change, who made it and when. Nothing can be deleted.</p></div></div>
  <div class="glass card"><div class="list">${AUDIT.map((a) => `<div class="li"><span class="em">🕘</span><div><b>${esc(a.what)}</b><small>${esc(a.when)} · ${esc(a.who)}</small></div></div>`).join('')}</div></div>`);
}

// ---------- Router ----------
function route() {
  const [path, qs] = (location.hash.slice(1) || '/').split('?');
  const q = new URLSearchParams(qs || '');
  if (q.get('invite')) S.invite = q.get('invite');
  if (q.get('vendor')) S.vendor = q.get('vendor') === 'new' ? 'new' : 'established';
  const p = path.split('/').filter(Boolean);
  let html;
  if (!p.length) html = home();
  else if (p[0] === 'apply') html = apply();
  else if (p[0] === 'signin') html = signin();
  else if (p[0] === 'v') html = p[1] === 'leads' && p[2] === 'new' ? vLeadNew() : ({ overview: vOverview, leads: vLeads, customers: vCustomers, commissions: vCommissions, resources: vResources, settings: vSettings }[p[1]] || vOverview)();
  else if (p[0] === 'admin') html = ({ invitations: aInvitations, applications: aApplications, vendors: aVendors, leads: aLeads, payouts: aPayouts, agreements: aAgreements, audit: aAudit }[p[1]] || aApplications)();
  else html = home();
  app.innerHTML = html;
}
function go(h) { if (location.hash === h) route(); else location.hash = h; }
window.addEventListener('hashchange', () => { S.flash = ''; route(); window.scrollTo(0, 0); });

app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'nav-toggle') { S.navOpen = !S.navOpen; route(); return; }
  if (a === 'nav-close') { S.navOpen = false; route(); return; }
  if (a === 'stage') { S.leadStage = b.dataset.v; route(); }
  else if (a === 'apptab') { S.appTab = b.dataset.v; route(); }
  else if (a === 'app') {
    const x = S.apps.find((y) => y.id === b.dataset.id); x.status = b.dataset.v;
    if (x.status === 'Approved' && !x.vendor) x.vendor = `IR-V-000${215 + S.apps.filter((y) => y.vendor).length}`;
    if (x.status === 'Additional Information Required') x.ask = 'Please add two business references.';
    S.flash = x.status === 'Approved' ? `${x.business} approved. Vendor ID ${x.vendor} created; agreement and payout setup sent to ${x.contact}.` : `${x.business}: ${x.status}.`;
    S.appTab = x.status; route();
  } else if (a === 'copy') { S.flash = 'Link copied.'; navigator.clipboard && navigator.clipboard.writeText(b.dataset.v).catch(() => {}); route(); }
  else if (a === 'statement') { S.flash = 'Test version: files open here in the real version.'; route(); }
  else if (a === 'dispute') { S.flash = 'Test version: the decision would be saved to the audit history and both partners told only the outcome.'; route(); }
  else if (a === 'payout') { S.flash = 'Test version: approved for the January 15 run. No money moves in this test.'; route(); }
});
app.addEventListener('input', (e) => {
  if (e.target.dataset.in === 'leadQ') { S.leadQ = e.target.value; const pos = e.target.selectionStart; route(); const i = app.querySelector('[data-in="leadQ"]'); if (i) { i.focus(); i.setSelectionRange(pos, pos); } }
});
app.addEventListener('submit', (e) => {
  const f = e.target; if (!f.dataset.form) return; e.preventDefault();
  const d = new FormData(f);
  if (f.dataset.form === 'apply') {
    S.applied = { id: 'APP-0452', business: d.get('business'), contact: d.get('contact') };
    S.apps.unshift({ id: 'APP-0452', business: d.get('business'), contact: d.get('contact'), sent: '2026-12-22', territory: d.get('territory'), experience: d.get('experience'), industries: d.get('industries'), customers: d.get('customers'), products: d.getAll('products'), status: 'Pending', broker: d.get('broker') === 'Yes' });
    route(); window.scrollTo(0, 0);
  } else if (f.dataset.form === 'invite') {
    const code = `${String(d.get('name') || 'X').replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    S.invites.unshift({ name: d.get('name'), email: d.get('email'), type: d.get('type'), code, sent: '2026-12-22', state: 'Not opened yet' });
    S.flash = `Invitation link created for ${d.get('name')}. In the real version it's emailed to them.`; route();
  } else if (f.dataset.form === 'lead') {
    const company = String(d.get('company') || '').trim();
    const taken = /blue lake/i.test(company), customer = /meridian|woodland|newberry/i.test(company);
    // Conflict of interest (Ethan 12-22 11:17 AM): checked against the ties the partner declared.
    if (/ellis tool/i.test(company)) { const box = f.querySelector('.form-msg') || f.insertAdjacentElement('afterbegin', Object.assign(document.createElement('div'), { className: 'warn full form-msg' }));
      box.textContent = `${company} is on the list of ties you declared (you're paid by them). Partners can't sell to a company they work for, so this goes to InneRISE to review before it can be registered.`; return; }
    if (taken || customer) { S.flash = ''; const box = f.querySelector('.form-msg') || f.insertAdjacentElement('afterbegin', Object.assign(document.createElement('div'), { className: 'warn full form-msg' }));
      box.textContent = customer ? `${company} is already an InneRISE customer, so it can't be registered as a new lead. Talk to your InneRISE contact about an upgrade.` : `${company} is already registered by another partner and protected for now. You'll be told if it becomes available. Want InneRISE to review it? We'll look at both claims fairly.`; return; }
    S.newLeads.unshift({ vendor: S.vendor, id: 'L-3120', company, site: d.get('site'), contact: d.get('contact'), employees: Number(d.get('employees')) || 0, products: d.getAll('products'), value: Number(d.get('value')) || 0, stage: d.get('stage'), registered: '2026-12-22', expires: '2027-03-22', follow: d.get('follow'), approval: 'Protected', notes: d.get('notes') });
    S.flash = `${company} is registered and protected until Mar 22, 2027.`; go('#/v/leads');
  }
});
// For now only Ethan sees this, signed in to his InneRISE account (Ethan 12-22 11:24 AM): the page checks that the
// signed-in account is InneRISE staff (innerise_is_staff(), checked by the server). The sample demo (?demo) only works off innerise.app.
async function allowed() {
  if (DEMO) return !/(^|\.)innerise\.app$/.test(location.hostname);
  try { await connect(); const ses = await auth.session(); if (!ses) return 'signin'; return (await rpc.isStaff()) === true; } catch { return false; }
}
allowed().then((ok) => {
  if (ok === true) { route(); wireAccountMenu(); loadWho(); return; }
  app.innerHTML = `<header class="top"><a class="logo" href="../index.html"><img src="../assets/img/innerise-icon.png" alt=""><span>Inne<b>RISE</b></span></a></header>
  <main><section class="glass section" style="max-width:560px;margin:60px auto 0;text-align:center"><p style="font-size:40px">🔒</p><h2>This page isn't available</h2>
  <p class="sub" style="margin-top:8px">${ok === 'signin' ? 'Sign in to your InneRISE account first, then come back to this page.' : 'It is only open to invited accounts.'}</p>
  ${ok === 'signin' ? '<div class="ctas" style="justify-content:center"><a class="btn btn-go" href="../me/">Sign in</a></div>' : ''}</section></main>`;
});
