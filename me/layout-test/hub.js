// TEST LAYOUT ONLY (Ethan 12-21 6:34 PM): My Challenges & Adventures, with future sections, on made-up sample data.
// Nothing here reads or writes the server. ?p=1..5 picks the sample account; ?tab= picks the section.
import '../../dashboard/world.js';
const ART = '../../assets/app-art/';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = (name, cls = '') => `<img class="art ${cls}" src="${ART}${name}.webp" alt="" loading="eager" decoding="async">`;
const q = new URLSearchParams(location.search);
const P = Math.min(5, Math.max(1, Number(q.get('p')) || 1));
let tab = q.get('tab') || 'overview';
const state = { filter: 'all', sort: 'ending', search: '', org: 0, more: {} };

// ---------- sample data (made up) ----------
const FRIENDS = ['Michelle', 'Jules', 'Victoria', 'Olivia', 'William', 'Jennifer', 'Erin', 'Kevin', 'Casey', 'Morgan', 'Taylor', 'Jordan'];
const pick = (n, k = 0) => FRIENDS.slice(k, k + n);
const ADV = [
  { dest: 'Appalachian Trail', art: 'adventure-appalachian_trail', len: '2,198 mi', unit: 'mi', target: 2198, stops: [[31.7, 'Neels Gap'], [165.7, 'Fontana Dam'], [470.5, 'Damascus'], [1025, 'Harpers Ferry']],
    rows: [{ mode: 'Just you', ppl: [], done: 34.2, since: 'Dec 11' }, { mode: 'Side by Side', ppl: ['Michelle'], done: 34.2, since: 'Dec 11' },
      { mode: 'Compete', ppl: pick(7, 1), done: 34.2, since: 'Dec 11', place: '4th of 8' }] },
  { dest: 'Mount Everest', art: 'mountain-everest', len: '29,032 ft', unit: 'ft', target: 29032, stops: [[17598, 'Base Camp'], [19900, 'Camp 1'], [21300, 'Camp 2']],
    rows: [{ mode: 'Side by Side', ppl: ['Michelle'], done: 787, since: 'Dec 15' }, { mode: 'Just you', ppl: [], done: 787, since: 'Dec 14' }] },
  { dest: 'Around the World', art: 'adventure-around_the_world', len: '24,901 mi', unit: 'mi', target: 24901, stops: [[310, 'Chicago'], [1200, 'Denver']],
    rows: [{ mode: 'Just you', ppl: [], done: 237, since: 'Dec 1' }] },
];
const ADV_MORE = [
  { dest: 'Camino de Santiago', art: 'adventure-camino_de_santiago', len: '500 mi', unit: 'mi', target: 500, stops: [[100, 'Burgos']], rows: [{ mode: 'Shared Goal', ppl: pick(3, 4), done: 212, since: 'Nov 20' }] },
  { dest: 'Kilimanjaro', art: 'mountain-kilimanjaro', len: '19,341 ft', unit: 'ft', target: 19341, stops: [[12500, 'Shira Camp']], rows: [{ mode: 'Just you', ppl: [], done: 6100, since: 'Dec 2' }] },
  { dest: 'Tour du Mont Blanc', art: 'adventure-tour_du_mont_blanc', len: '106 mi', unit: 'mi', target: 106, stops: [[40, 'Courmayeur']], rows: [{ mode: 'Compete', ppl: pick(4, 6), done: 61, since: 'Dec 5', place: '2nd of 5' }] },
];
const PAUSED = [{ dest: 'Colorado Trail', art: 'adventure-colorado_trail', len: '486 mi', unit: 'mi', target: 486, stops: [], rows: [{ mode: 'Just you', ppl: [], done: 18, since: 'Nov 30', paused: true }] }];

const ch = (o) => ({ left: '3 days left', kind: 'Steps', ...o });
const FF = [
  ch({ name: 'Christmas Step Challenge', art: 'challenge-steps', who: 'Family · 6', place: '2nd of 6', pct: 72, left: '4 days left', lead: true }),
  ch({ name: 'Phone-Free Evenings', art: 'challenge-phone-free-evenings', who: 'Michelle', kind: 'Phone-free', place: 'Together', pct: 58, left: '9 days left' }),
  ch({ name: 'Weekend Warriors', art: 'activity-hiking', who: 'Friends · 4', kind: 'Distance', place: '1st of 4', pct: 81, left: '1 day left', lead: true }),
];
const SPONSORED = [
  { name: 'Woodland Grill 100-Mile December', art: 'partners-offer', by: 'Woodland Grill', prize: 'Free dinner for two', pct: 44, left: '10 days left', entries: '312 people' },
  { name: 'Newberry Country Club Winter Walk', art: 'activity-golf', by: 'Newberry Country Club', prize: '1 free round of golf', pct: 63, left: '3 weeks left', entries: '88 people' },
];
// Sample sponsored challenges. Reward rule, minimum and dates are each sponsor's own settings (nothing built in).
const FIND = [
  { name: 'Woodland Grill Camino Walk', art: 'adventure-camino_de_santiago', by: 'Woodland Grill', near: 'Newberry, MI', len: '500 mi', prize: 'Free dinner for two',
    rule: 'Everyone who completes it', min: 50, reg: 32, closes: 'January 15', starts: 'January 20', state: 'awaiting' },
  { name: 'Newberry Country Club Kilimanjaro Climb', art: 'mountain-kilimanjaro', by: 'Newberry Country Club', near: 'Newberry, MI', len: '19,341 ft', prize: '1 free round of golf',
    rule: 'Top 10 finishers', min: 25, reg: 41, closes: 'January 3', starts: 'January 5', state: 'reached' },
  { name: 'Lakeshore Gym West Highland Way', art: 'adventure-west_highland_way', by: 'Lakeshore Gym', near: 'Marquette, MI', len: '96 mi', prize: '1 month free membership',
    rule: 'First 100 qualifying finishers', min: 0, reg: 156, day: 6, days: 30, state: 'underway' },
  { name: 'Harbor Bikes Great Divide Ride', art: 'adventure-great_divide_trail', by: 'Harbor Bikes', near: 'Munising, MI', len: '2,700 mi', prize: '1st: new bike · 2nd: tune-up · 3rd: $50',
    rule: '1st, 2nd and 3rd place', min: 20, reg: 12, closes: 'February 1', starts: 'February 3', state: 'awaiting' },
  { name: 'Pictured Rocks Outfitters Kilimanjaro Race', art: 'mountain-kilimanjaro', by: 'Pictured Rocks Outfitters', near: 'Munising, MI', len: '19,341 ft', prize: 'Kayak tour for two',
    rule: 'One winner: first to the summit', min: 10, reg: 10, closes: 'January 8', starts: 'January 10', state: 'reached' },
  { name: 'Cedar Credit Union Team Tour du Mont Blanc', art: 'adventure-tour_du_mont_blanc', by: 'Cedar Credit Union', near: 'Upper Peninsula', len: '106 mi', prize: '$500 to the winning team\'s charity',
    rule: 'Team reward: the first team of 5 to finish', min: 0, reg: 64, teams: 13, day: 9, days: 21, state: 'underway' },
];
const STATE = { awaiting: ['Awaiting participants', 'st-wait'], reached: ['Minimum reached', 'st-ok'], underway: ['Underway', 'st-go'] };
const WORK = [
  { org: 'Acme Manufacturing', art: 'org-department', groups: [
    ['Company-wide', [{ name: 'Acme Move Month', art: 'challenge-steps', place: '41st of 380', pct: 52, left: '9 days left', who: '380 people' }]],
    ['Grand Rapids plant', [{ name: 'Plant vs Plant Steps', art: 'org-location', place: 'Your plant: 2nd of 4', pct: 61, left: '2 weeks left', who: '4 locations' }]],
    ['Engineering', [{ name: 'Engineering Stair Climb', art: 'challenge-floors-climbed', place: '3rd of 22', pct: 70, left: '5 days left', who: '22 people' }]],
    ['Team: Line 3', [{ name: 'Line 3 Daily Walk', art: 'challenge-daily-walk', place: 'Team total 84%', pct: 84, left: '6 days left', who: '9 people' }]],
  ] },
];
const SCHOOL = [
  { org: 'Lincoln Elementary', sub: 'Newberry Public Schools · Parent of Ava, Grade 3', art: 'org-classroom', groups: [
    ['District', [{ name: 'District Reading Month', art: 'book-ereader', place: 'Lincoln: 3rd of 7 schools', pct: 47, left: '12 days left', who: '7 schools' }]],
    ['Grade 3', [{ name: 'Grade 3 Steps Relay', art: 'org-grade', place: 'Mrs. Lee\'s class: 1st of 4', pct: 76, left: '4 days left', who: '4 classrooms' }]],
    ['Mrs. Lee\'s classroom', [{ name: 'Screen-Free Weekends', art: 'challenge-phone-free-evenings', place: 'Class goal 68%', pct: 68, left: '2 weekends left', who: '24 students' }]],
  ] },
];
const DONE = [
  { cat: 'adventures', name: 'West Highland Way', art: 'adventure-west_highland_way', result: 'Finished · 96 mi', when: 'Dec 9' },
  { cat: 'friends', name: 'Thanksgiving Turkey Trot', art: 'challenge-steps', result: '1st of 5', when: 'Nov 30', medal: 'gold' },
  { cat: 'sponsored', name: 'Woodland Grill Fall 50', art: 'partners-offer', result: 'Prize earned: $20 gift card', when: 'Nov 15', medal: 'gold' },
  { cat: 'friends', name: 'Sleep Better Week', art: 'challenge-better-sleep', result: '2nd of 3', when: 'Nov 8', medal: 'silver' },
  { cat: 'adventures', name: 'Mount Washington', art: 'mountain-mount-washington', result: 'Summit · 6,288 ft', when: 'Oct 28' },
];

function account() {
  const a = { name: ['Ethan', 'Dana', 'Chris', 'Sam', 'Jordan'][P - 1], adv: [...ADV], paused: [...PAUSED], ff: [...FF], sp: [...SPONSORED], work: [], school: [], done: [...DONE] };
  if (P === 1) a.sp = a.sp.slice(0, 1);
  if (P === 2 || P === 4 || P === 5) a.work = [...WORK];
  if (P === 4) a.work = [...WORK, { org: 'Newberry Volunteer Fire Dept', art: 'org-location', groups: [['Whole department', [{ name: 'Fit for Duty Steps', art: 'challenge-steps', place: '5th of 31', pct: 55, left: '8 days left', who: '31 people' }]]] }];
  if (P === 3 || P === 4 || P === 5) a.school = [...SCHOOL];
  if (P === 4) a.done.push({ cat: 'workplace', name: 'Acme Hydration Week', art: 'org-department', result: 'Team 2nd of 6', when: 'Nov 20', medal: 'silver' },
    { cat: 'school', name: 'Lincoln Fall Fun Run', art: 'org-classroom', result: 'Grade 3 won', when: 'Oct 31', medal: 'gold' });
  if (P === 5) {
    a.adv = [...ADV, ...ADV_MORE];
    const kinds = [['Steps', 'challenge-steps'], ['Distance', 'activity-walking'], ['Phone-free', 'challenge-phone-free-evenings'], ['Sleep', 'challenge-better-sleep'], ['Floors', 'challenge-floors-climbed'], ['Daily walk', 'challenge-daily-walk']];
    const names = ['Morning Movers', 'Cousins Cup', 'Book Club Steps', 'Office Friends', 'Neighborhood League', 'Sunday Walkers', 'College Roommates', 'Family Reunion Race',
      'Lunch Break Laps', 'Couch to 5K Crew', 'Lake Trail Gang', 'Snow Day Shuffle', 'Grandma\'s Step-Off', 'New Year Head Start', 'Dog Walk Club', 'Sister Showdown',
      'Golf Buddies Walk', 'Church Group Miles', 'Brothers Bet', 'Early Birds', 'Night Owls Unplugged', 'Holiday Cookie Burn', 'Hockey Dads', 'Book Swap Readers',
      'Ski Trip Prep', 'Pickleball Pals'];
    for (let i = 0; i < 26; i++) {
      const [kind, art] = kinds[i % kinds.length], n = 3 + (i * 7) % 9, place = 1 + (i * 5) % n;
      a.ff.push(ch({ name: names[i], art, kind, who: `${i % 3 ? 'Friends' : 'Family'} · ${n}`,
        place: `${['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'][place - 1]} of ${n}`, pct: 15 + (i * 37) % 80, left: ((d) => `${d} day${d === 1 ? '' : 's'} left`)(1 + (i * 3) % 20), lead: place === 1 }));
    }
    for (let i = 0; i < 6; i++) a.sp.push({ name: ['Riverside Coffee 5K a Day', 'Lakeshore Gym Winter Climb', 'Main St Books Reading Steps', 'Harbor Bikes Ride Month', 'Pine Dental Smile Steps', 'Cedar Credit Union Walk'][i],
      art: ['partners-store', 'challenge-floors-climbed', 'book-ereader', 'activity-cycling', 'partners-offer', 'activity-walking'][i], by: ['Riverside Coffee', 'Lakeshore Gym', 'Main St Books', 'Harbor Bikes', 'Pine Dental', 'Cedar Credit Union'][i],
      prize: ['Free coffee for a week', '1 month free', '$15 off', 'Free tune-up', 'Free whitening', '$25 account bonus'][i], pct: 20 + i * 11, left: `${2 + i * 3} days left`, entries: `${40 + i * 23} people` });
    a.work = [...WORK, { org: 'Newberry Volunteer Fire Dept', art: 'org-location', groups: [['Whole department', [{ name: 'Fit for Duty Steps', art: 'challenge-steps', place: '5th of 31', pct: 55, left: '8 days left', who: '31 people' }]]] }];
    a.done = [...DONE, ...DONE.map((d) => ({ ...d, when: d.when.replace('Nov', 'Sep').replace('Dec', 'Oct').replace('Oct 28', 'Aug 30') }))];
  }
  return a;
}
const A = account();
const count = {
  adventures: A.adv.reduce((n, d) => n + d.rows.length, 0) + A.paused.length,
  friends: A.ff.length, sponsored: A.sp.length,
  workplace: A.work.reduce((n, o) => n + o.groups.reduce((m, g) => m + g[1].length, 0), 0),
  school: A.school.reduce((n, o) => n + o.groups.reduce((m, g) => m + g[1].length, 0), 0), completed: A.done.length,
};
// Conditional visibility: an empty Sponsored, Workplace or School never shows.
const TABS = [['overview', 'Overview', 'nav-goals'], ['adventures', 'My Adventures', 'adventure-around_the_world'], ['friends', 'Friends & Family', 'people-contacts'],
  ['sponsored', 'Sponsored', 'partners-offer'], ['workplace', 'Workplace', 'org-department'], ['school', 'School', 'org-classroom'], ['completed', 'Completed', 'result-prize']]
  .filter(([k]) => k === 'overview' || k === 'completed' || count[k] > 0);
if (!['find', 'create', 'short'].includes(tab) && !TABS.some(([k]) => k === tab)) tab = 'overview';

// ---------- pieces ----------
const ring = (pct, pic, size) => {
  const r = 44, C = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct));
  return `<div class="pring" style="--s:${size}px"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="hr${size}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#FFE08A"/><stop offset=".35" stop-color="#9FF0C8"/><stop offset=".7" stop-color="#35C48D"/><stop offset="1" stop-color="#52D6CF"/></linearGradient></defs>
    <circle cx="50" cy="50" r="${r}" class="pring-track"/><circle cx="50" cy="50" r="${r}" class="pring-fill" stroke="url(#hr${size})" stroke-dasharray="${(C * p / 100).toFixed(2)} ${C.toFixed(2)}"/></svg>${img(pic, 'pring-art')}</div>`;
};
const bar = (pct, cls = '') => `<div class="track ${cls}"><span style="width:${Math.max(1, pct).toFixed(1)}%"></span></div>`;
const faces = (names) => `<span class="adv-faces">${['You', ...names].slice(0, 5).map((n) => `<span class="adv-face">${esc(n === 'You' ? A.name[0] : n[0])}</span>`).join('')}</span>`;
const fmt = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });
const viewAll = (k, n) => `<button type="button" class="hub-link" data-tab="${k}">View all ${n}</button>`;

function advCard(d) {
  const best = Math.max(...d.rows.map((r) => (r.done / d.target) * 100));
  const next = d.rows.length === 1 ? d.stops.find(([at]) => at > d.rows[0].done) : null;
  return `<article class="adv-card adv-dest hub-dest">
    <div class="adv-top">${img(d.art, 'hub-dest-art')}<div class="adv-head"><h3 class="adv-title">${esc(d.dest)}</h3>
      <div class="adv-of">${esc(d.len)}${d.rows.length > 1 ? ` · ${d.rows.length} adventures` : ''}</div></div></div>
    ${d.rows.map((r) => {
      const pct = (r.done / d.target) * 100;
      return `<div class="adv-row${r.paused ? ' paused' : ''}"><div class="adv-row-top">${faces(r.ppl)}
        <span class="adv-row-who"><span>${esc(r.mode)}${r.ppl.length ? ` · ${r.ppl.length + 1}` : ''}${r.paused ? ' <span class="adv-mini-tag">PAUSED</span>' : ''}${r.place ? ` <span class="hub-place">${esc(r.place)}</span>` : ''}</span>
          ${r.ppl.length ? `<span class="adv-row-names">You, ${esc(r.ppl.slice(0, 3).join(', '))}${r.ppl.length > 3 ? ` +${r.ppl.length - 3}` : ''}</span>` : ''}</span>
        <button type="button" class="adv-mapbtn">Map</button><button type="button" class="adv-more" aria-label="More">•••</button></div>
        <div class="adv-row-nums"><b>${fmt(r.done)} ${d.unit}</b><span class="adv-row-pct">${pct.toFixed(1)}%</span><span class="adv-row-since">since ${esc(r.since)}</span></div>
        <div class="hub-route">${bar(pct, 'adv-row-track')}${d.stops.map(([at, nm]) => `<i style="left:${Math.min(100, (at / d.target) * 100).toFixed(2)}%" class="${at <= r.done ? 'hit' : ''}" title="${esc(nm)}"></i>`).join('')}</div></div>`;
    }).join('')}
    ${next ? `<div class="adv-foot"><b>Next:</b> ${esc(next[1])} in ${fmt(next[0] - d.rows[0].done)} ${d.unit}</div>` : ''}
  </article>`;
}
function chCard(c, extra = '') {
  return `<article class="hub-ch">${img(c.art, 'hub-ch-art')}<div class="hub-ch-main">
    <div class="hub-ch-top"><h3>${esc(c.name)}</h3><span class="hub-left">${esc(c.left)}</span></div>
    <div class="hub-ch-sub">${extra || esc([c.kind, c.who].filter(Boolean).join(' · '))}</div>
    ${bar(c.pct)}<div class="hub-ch-foot"><span class="${c.lead ? 'hub-lead' : ''}">${esc(c.place || '')}</span><b>${c.pct}%</b></div></div></article>`;
}
function chRow(c, extra = '') {
  return `<div class="hub-row">${img(c.art, 'hub-row-art')}<div class="hub-row-name"><b>${esc(c.name)}</b><small>${extra || esc([c.kind, c.who].filter(Boolean).join(' · '))}</small></div>
    <span class="hub-row-place${c.lead ? ' hub-lead' : ''}">${esc(c.place || '')}</span><div class="hub-row-bar">${bar(c.pct)}</div><span class="hub-left">${esc(c.left)}</span></div>`;
}
const spExtra = (s) => `<span class="hub-by">${esc(s.by)}</span> · <span class="hub-prize">${img('result-prize', 'hub-prize-art')}${esc(s.prize)}</span>`;
const sec = (title, body, right = '') => `<section class="hub-sec"><div class="hub-sec-head"><h2 class="group-title">${esc(title)}</h2>${right}</div>${body}</section>`;

// Long lists (40+): slim one-line rows, search and sort, 10 at a time.
function bigList(key, items, rowFn, cardFn) {
  if (items.length <= 6) return `<div class="hub-grid">${items.map((c) => cardFn(c)).join('')}</div>`;
  const s = state.search.toLowerCase();
  let list = items.filter((c) => !s || c.name.toLowerCase().includes(s));
  const days = (c) => parseInt(c.left, 10) || 99;
  if (state.sort === 'ending') list = [...list].sort((a, b) => days(a) - days(b));
  if (state.sort === 'leading') list = [...list].sort((a, b) => Number(!!b.lead) - Number(!!a.lead) || b.pct - a.pct);
  const n = state.more[key] || 10;
  return `<div class="hub-tools"><input type="search" class="hub-search" data-search placeholder="Search ${items.length}" value="${esc(state.search)}">
    <div class="hub-chips">${[['ending', 'Ending soon'], ['leading', "I'm leading"], ['newest', 'Newest']].map(([k, w]) => `<button type="button" class="hub-chip${state.sort === k ? ' is-on' : ''}" data-sort="${k}">${w}</button>`).join('')}</div></div>
    <div class="side-card hub-rows">${list.slice(0, n).map((c) => rowFn(c)).join('')}</div>
    ${list.length > n ? `<button type="button" class="btn hub-more" data-more="${key}">Show ${Math.min(10, list.length - n)} more of ${list.length - n}</button>` : ''}`;
}
function orgSwitch(list) {
  if (list.length < 2) return '';
  return `<div class="hub-chips hub-orgs">${list.map((o, i) => `<button type="button" class="hub-chip${state.org === i ? ' is-on' : ''}" data-org="${i}">${img(o.art, 'hub-chip-art')}${esc(o.org)}</button>`).join('')}</div>`;
}
function orgPage(list) {
  const o = list[Math.min(state.org, list.length - 1)];
  return `${orgSwitch(list)}<div class="hub-orghead">${img(o.art, 'hub-org-art')}<div><b>${esc(o.org)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</div></div>
    <div class="hub-groups">${o.groups.map(([g, items]) => sec(g, `<div class="hub-stack">${items.map((c) => chCard(c, esc(c.who))).join('')}</div>`)).join('')}</div>`;
}

// ---------- pages ----------
function overview() {
  const tiles = TABS.filter(([k]) => k !== 'overview').map(([k, w, art]) => {
    const top = k === 'adventures' ? A.adv.slice(0, 2).map((d) => d.dest) : k === 'friends' ? A.ff.slice(0, 2).map((c) => c.name) : k === 'sponsored' ? A.sp.slice(0, 2).map((c) => c.name)
      : k === 'workplace' ? A.work.map((o) => o.org).slice(0, 2) : k === 'school' ? A.school.map((o) => o.org).slice(0, 2) : A.done.slice(0, 2).map((c) => c.name);
    return `<button type="button" class="hub-tile" data-tab="${k}">${img(art, 'hub-tile-art')}<span class="hub-tile-text"><b>${esc(w)}</b>
      <span class="hub-count">${count[k]}<small>${k === 'completed' ? ' finished' : ' active'}</small></span>
      <span class="hub-top">${top.map((t) => `<span>${esc(t)}</span>`).join('')}</span></span></button>`;
  }).join('');
  const now = [...A.ff].sort((a, b) => (parseInt(a.left, 10) || 99) - (parseInt(b.left, 10) || 99)).slice(0, 3);
  const totalActive = count.adventures + count.friends + count.sponsored + count.workplace + count.school;
  return `<p class="hub-hello">Hi ${esc(A.name)}. You have <b>${totalActive}</b> going right now.</p>
    <div class="hub-tiles" style="--n:${TABS.length - 1}">${tiles}</div>
    ${sec('Ending soon', `<div class="hub-grid">${now.map((c) => chCard(c)).join('')}</div>`, viewAll('friends', A.ff.length))}
    ${sec('My Adventures', `<div class="hub-grid hub-grid-2">${A.adv.slice(0, 2).map(advCard).join('')}</div>`, viewAll('adventures', count.adventures))}`;
}
function adventures() {
  return sec('In progress', `<div class="hub-grid hub-grid-2">${A.adv.map(advCard).join('')}</div>`)
    + (A.paused.length ? sec('Paused', `<div class="hub-grid hub-grid-2">${A.paused.map(advCard).join('')}</div>`) : '');
}
function friends() {
  const f = state.filter;
  const list = A.ff.filter((c) => f === 'all' || (f === 'family' ? /Family/.test(c.who) : f === 'friends' ? /Friends|Michelle/.test(c.who) : true));
  return `<div class="hub-chips">${[['all', 'All'], ['family', 'Family'], ['friends', 'Friends']].map(([k, w]) => `<button type="button" class="hub-chip${f === k ? ' is-on' : ''}" data-filter="${k}">${w}</button>`).join('')}</div>
    ${bigList('friends', list, (c) => chRow(c), (c) => chCard(c))}`;
}
function sponsored() {
  return bigList('sponsored', A.sp, (s) => chRow({ ...s, place: s.entries }, spExtra(s)), (s) => chCard({ ...s, place: s.entries }, spExtra(s)));
}
function completed() {
  const f = state.filter;
  const cats = [['all', 'All'], ['adventures', 'Adventures'], ['friends', 'Friends & Family'], ['sponsored', 'Sponsored'], ['workplace', 'Workplace'], ['school', 'School']]
    .filter(([k]) => k === 'all' || A.done.some((d) => d.cat === k));
  const list = A.done.filter((d) => f === 'all' || d.cat === f);
  return `<div class="hub-chips">${cats.map(([k, w]) => `<button type="button" class="hub-chip${f === k ? ' is-on' : ''}" data-filter="${k}">${w}</button>`).join('')}</div>
    <div class="side-card hub-rows">${list.map((d) => `<div class="hub-row">${img(d.art, 'hub-row-art')}<div class="hub-row-name"><b>${esc(d.name)}</b><small>${esc(cats.find(([k]) => k === d.cat)?.[1] || '')}</small></div>
      <span class="hub-row-place ${d.medal ? `hub-${d.medal}` : ''}">${d.medal ? img('result-leader', 'hub-medal') : ''}${esc(d.result)}</span><span class="hub-left">${esc(d.when)}</span></div>`).join('')}</div>`;
}
function regBlock(f) {
  if (f.state === 'underway') return `<div class="hub-reg"><div class="hub-reg-line"><b>Day ${f.day} of ${f.days}</b><span>${fmt(f.reg)} taking part${f.teams ? ` in ${f.teams} teams` : ''}</span></div>${bar((f.day / f.days) * 100)}</div>`;
  const need = Math.max(0, f.min - f.reg);
  return `<div class="hub-reg"><div class="hub-reg-line"><b>${fmt(f.reg)} registered · minimum ${fmt(f.min)}</b><span>${need ? `${need} more needed` : 'Ready to start'}</span></div>${bar(Math.min(100, (f.reg / f.min) * 100), need ? 'track-gold' : '')}
    <div class="hub-reg-dates">Registration closes ${esc(f.closes)} · Starts ${esc(f.starts)}</div></div>`;
}
function findCard(f) {
  const [w, cls] = STATE[f.state];
  return `<article class="hub-ch hub-find">${img(f.art, 'hub-ch-art')}<div class="hub-ch-main">
    <div class="hub-ch-top"><h3>${esc(f.name)}</h3></div>
    <div class="hub-ch-sub"><span class="hub-by">${esc(f.by)}</span> · ${esc(f.near)} · <span class="hub-nb">${esc(f.len)}</span></div>
    <div class="hub-prize hub-find-prize">${img('result-prize', 'hub-prize-art')}${esc(f.prize)}</div><div class="hub-qual">${esc(f.rule)}</div>
    ${regBlock(f)}
    <div class="hub-find-foot"><span class="hub-status ${cls}">${w}</span><button type="button" class="hub-joinbtn">${f.state === 'underway' ? 'Join late' : 'Register'}</button></div></div></article>`;
}
function find() {
  const s = state.search.toLowerCase(), list = FIND.filter((f) => !s || (f.name + f.by).toLowerCase().includes(s));
  return `<p class="hub-hello">Adventures local businesses are sponsoring. Each card says what you can win and who earns it.</p>
    <div class="hub-tools"><input type="search" class="hub-search" data-search placeholder="Search adventures or businesses" value="${esc(state.search)}">
    <div class="hub-chips">${[['near', 'Near me'], ['ending', 'Ending soon'], ['popular', 'Most joined']].map(([k, w]) => `<button type="button" class="hub-chip${state.sort === k ? ' is-on' : ''}" data-sort="${k}">${w}</button>`).join('')}</div></div>
    <div class="hub-grid hub-grid-2 hub-find-grid">${list.map(findCard).join('')}</div>`;
}
// Sponsor side (business dashboard), shown here for review only.
function create() {
  const f = { name: 'Lakeshore Gym West Highland Way', art: 'adventure-west_highland_way', by: 'Lakeshore Gym', near: 'Marquette, MI', len: '96 mi', prize: '1 month free membership',
    rule: 'Everyone who completes it', min: 50, reg: 0, closes: 'January 15', starts: 'January 20', state: 'awaiting' };
  const field = (label, body, note = '') => `<label class="cf"><span class="cf-l">${label}</span>${body}${note ? `<small>${note}</small>` : ''}</label>`;
  const rules = ['Everyone who completes it', 'Top finishers (you choose how many)', 'First finishers (you choose how many)', '1st, 2nd and 3rd place', 'One winner', 'Team reward'];
  return `<p class="hub-hello">Sponsor view: what a business sees when it creates a sponsored challenge.</p>
    <div class="cf-wrap"><div class="cf-form side-card">
      <h3 class="cf-h">The challenge</h3>
      ${field('Name', `<input class="cf-in" value="${esc(f.name)}">`)}
      ${field('Adventure', `<div class="cf-in cf-pick">${img(f.art, 'cf-art')}West Highland Way · 96 mi<span>▾</span></div>`)}
      ${field('Who can join', `<div class="cf-seg"><span class="is-on">Anyone</span><span>Near our location</span><span>Our members</span></div>`)}
      <h3 class="cf-h">The reward</h3>
      ${field('Prize', `<input class="cf-in" value="${esc(f.prize)}">`)}
      ${field('Who earns it', `<div class="cf-rules">${rules.map((r, i) => `<span class="cf-rule${i === 0 ? ' is-on' : ''}">${esc(r)}</span>`).join('')}</div>`)}
      <h3 class="cf-h">Participation</h3>
      <div class="cf-row">${field('Minimum participants', `<input class="cf-in cf-num" value="50" inputmode="numeric">`, 'The challenge only starts once this many have registered. Leave empty for no minimum.')}
        ${field('Maximum participants', `<input class="cf-in cf-num" placeholder="No limit" inputmode="numeric">`, 'Optional.')}</div>
      <div class="cf-row">${field('Registration closes', `<input class="cf-in" value="January 15, 2027">`)}${field('Starts', `<input class="cf-in" value="January 20, 2027">`)}</div>
      ${field('If the minimum isn\'t reached by the deadline', `<div class="cf-radios"><span class="is-on">Ask me to extend or cancel</span><span>Extend registration automatically by <input class="cf-in cf-mini" value="7"> days, once</span><span>Cancel and let everyone know</span></div>`, 'Participants are told the outcome either way.')}
      <div class="cf-acts"><button type="button" class="cf-ghost">Save draft</button><button type="button" class="hub-joinbtn">Publish challenge</button></div>
    </div>
    <div class="cf-preview"><div class="group-title">How people will see it</div>${findCard(f)}</div></div>`;
}
function short() {
  const f = FIND[3];
  return `<p class="hub-hello">Sponsor view: registration is closing and the minimum hasn't been reached.</p>
    <div class="cf-wrap"><div class="side-card cf-form">
      <div class="cf-alert">${img(f.art, 'cf-alert-art')}<div><h3>${esc(f.name)}</h3><p><b>${f.reg} of ${f.min}</b> registered. Registration closes <b>${esc(f.closes)}</b>, in 2 days.</p>${bar((f.reg / f.min) * 100, 'track-gold')}</div></div>
      <h3 class="cf-h">What would you like to do?</h3>
      <div class="cf-choice is-on"><b>Extend registration</b><span>New deadline <input class="cf-in cf-date" value="February 15, 2027"> Start moves to <b>February 17</b></span></div>
      <div class="cf-choice"><b>Cancel the challenge</b><span>Everyone registered is told it was cancelled. Nothing is charged and no progress is lost.</span></div>
      <div class="cf-acts"><button type="button" class="hub-joinbtn">Confirm</button></div>
    </div>
    <div class="cf-preview"><div class="group-title">What participants see</div>
      <div class="side-card cf-notice"><b>Registration extended</b><p>Harbor Bikes extended registration for the Great Divide Ride to February 15, because 8 more people are needed to start. You're still registered. Invite a friend to help it start sooner.</p></div>
      <div class="side-card cf-notice"><b>Challenge cancelled</b><p>Harbor Bikes cancelled the Great Divide Ride: not enough people registered. Nothing was charged, and your steps still count everywhere else.</p></div>
    </div></div>`;
}
const PAGES = { create, short, find, overview, adventures, friends, sponsored, workplace: () => orgPage(A.work), school: () => orgPage(A.school), completed };
const PERSONA = ['Regular personal account', 'Workplace member', 'School parent', 'Workplace and school', 'Busy account: 40+ challenges'];

function render() {
  const t = tab === 'find' ? ['find', 'Find an adventure'] : tab === 'create' ? ['create', 'Create a sponsored challenge'] : tab === 'short' ? ['short', 'Not enough participants yet'] : TABS.find(([k]) => k === tab);
  document.getElementById('app').innerHTML = `<div class="me-shell hub-shell"><div class="hub-wrap">
    <div class="hub-test">TEST LAYOUT · SAMPLE DATA · NOT LIVE <span><a href="?p=${P}&tab=create" class="${tab === 'create' ? 'is-on' : ''}">Sponsor: create</a><a href="?p=${P}&tab=short" class="${tab === 'short' ? 'is-on' : ''}">Sponsor: not enough people</a></span><span>${[1, 2, 3, 4, 5].map((n) => `<a href="?p=${n}&tab=${tab}" class="${n === P ? 'is-on' : ''}">${n}. ${esc(PERSONA[n - 1])}</a>`).join('')}</span></div>
    <header class="page-head"><div class="page-head-text"><h1 class="page-title">My Challenges &amp; Adventures</h1></div><div class="hub-actions"><button type="button" class="btn stat-edit${tab === 'find' ? ' is-on' : ''}" data-tab="find">Find an adventure</button><button type="button" class="btn stat-edit">Create a Challenge</button></div></header>
    <div class="hub-body"><div class="hx-mnav" style="--m:${TABS.length <= 4 ? TABS.length : Math.ceil(TABS.length / 2)}">${TABS.map(([k, w, art]) => `<button type="button" class="hx-mnav-btn${k === tab ? ' is-on' : ''}" data-tab="${k}">${img(art, 'hx-mnav-art')}<span>${esc(w.replace('Friends & Family', 'Friends').replace('My Adventures', 'Adventures'))}</span></button>`).join('')}</div><nav class="hub-nav" aria-label="Sections">${TABS.map(([k, w, art]) => `<button type="button" class="hub-nav-btn${k === tab ? ' is-on' : ''}" data-tab="${k}">${img(art, 'hub-nav-art')}<span>${esc(w)}</span>${k !== 'overview' ? `<small>${count[k]}</small>` : ''}</button>`).join('')}</nav>
    <main class="hub-main"><h2 class="hub-h2">${esc(t[1])}</h2>${PAGES[tab]()}</main></div></div></div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab],[data-filter],[data-sort],[data-org],[data-more]'); if (!b) return;
  if (b.dataset.tab) { tab = b.dataset.tab; state.filter = 'all'; state.search = ''; history.replaceState(null, '', `?p=${P}&tab=${tab}`); window.scrollTo(0, 0); }
  if (b.dataset.filter) state.filter = b.dataset.filter;
  if (b.dataset.sort) state.sort = b.dataset.sort;
  if (b.dataset.org) state.org = Number(b.dataset.org);
  if (b.dataset.more) state.more[b.dataset.more] = (state.more[b.dataset.more] || 10) + 10;
  render();
});
document.addEventListener('input', (e) => { if (e.target.matches('[data-search]')) { state.search = e.target.value; const pos = e.target.selectionStart; render(); const s = document.querySelector('[data-search]'); s.focus(); s.setSelectionRange(pos, pos); } });
render();
