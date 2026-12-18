// The InneRISE World Collection (Ethan, 12-17 4:06 PM): the website's photographic backgrounds.
// Collections: free, premium, earned (Virtual Adventures and Around the World stops), seasonal; Background of the Day, My
// Favorites and Surprise Me. Earned backgrounds stay on the account for good.
// Ethan supplies every picture (no stock photography). Until a picture is in assets/world/<id>/, it shows as "Picture coming".
// Each background loads only when it is shown: a small preview first, then the size that fits the screen. Nothing here is in the
// page's first download except this list.
// For now the choice, favourites and what's earned live in this browser (the private preview). Before this goes live the
// server keeps them per account (the list of backgrounds, what each person earned, their favourites and choice).

const KEY = 'innerise.world';
const EARNED_KEY = 'innerise.world.earned';
const ROOT = new URL('../assets/world/', import.meta.url).href;

// ready: Ethan's pictures are in assets/world/<id>/: landscape.webp and portrait.webp (each composed on its own) and thumb.webp
// for the gallery, all as he supplied them.
export const WORLD = [
  // Free: Ethan's first package (12-17 5:05 PM), all seven approved. Each has its own landscape and portrait picture and a
  // gallery thumbnail. pos = where the landscape picture is anchored when the screen is narrower than the picture.
  { id: 'superior-sunrise', name: 'Superior Sunrise', place: 'Michigan', collection: 'free', tint: '#E9A878', ready: true, pos: '75% 50%' },
  { id: 'alpine-awakening', name: 'Alpine Awakening', place: 'Switzerland', collection: 'free', tint: '#D9A47E', ready: true, pos: '72% 50%' },
  { id: 'pacific-solitude', name: 'Pacific Solitude', place: 'Oregon', collection: 'free', tint: '#5E9BC0', ready: true, pos: '22% 50%' },
  { id: 'tuscan-morning', name: 'Tuscan Morning', place: 'Italy', collection: 'free', tint: '#C99A4E', ready: true, pos: '78% 50%' },
  { id: 'arctic-midnight', name: 'Arctic Midnight', place: 'Norway', collection: 'free', tint: '#5B8FD0', ready: true, pos: '45% 50%' },
  { id: 'desert-glow', name: 'Desert Glow', place: 'Arizona', collection: 'free', tint: '#DC8B6C', ready: true, pos: '28% 50%' },
  { id: 'emerald-escape', name: 'Emerald Escape', place: 'Ireland', collection: 'free', tint: '#79A25A', ready: true, pos: '24% 50%' },
  // Ethan's 12-17 7:53 PM collection of 11 (tier not decided: shown free in the private preview)
  { id: 'still-morning', name: 'Still Morning', place: 'Alpine yoga studio', collection: 'free', tint: '#968C7F', ready: true, pos: '50% 50%' },
  { id: 'cove-retreat', name: 'Cove Retreat', place: 'Hawaii massage room', collection: 'free', tint: '#887B65', ready: true, pos: '50% 50%' },
  { id: 'cap-martin', name: 'Cap Martin', place: 'Riviera villa', collection: 'free', tint: '#8E8D88', ready: true, pos: '50% 50%' },
  { id: 'harbor-studio', name: 'Harbor Studio', place: 'Monaco office', collection: 'free', tint: '#948B84', ready: true, pos: '50% 50%' },
  { id: 'harbor-steps', name: 'Harbor Steps', place: 'Manarola, Italy', collection: 'free', tint: '#807D7B', ready: true, pos: '50% 50%' },
  { id: 'seine-at-dawn', name: 'Seine at Dawn', place: 'Paris, France', collection: 'free', tint: '#979A9E', ready: true, pos: '50% 50%' },
  { id: 'spring-in-osaka', name: 'Spring in Osaka', place: 'Osaka, Japan', collection: 'free', tint: '#718FA0', ready: true, pos: '50% 50%' },
  { id: 'west-lake-mist', name: 'West Lake Mist', place: 'Hangzhou, China', collection: 'free', tint: '#878D86', ready: true, pos: '50% 50%' },
  { id: 'first-light', name: 'First Light', place: 'Private jet', collection: 'free', tint: '#AE908B', ready: true, pos: '50% 50%' },
  { id: 'after-hours', name: 'After Hours', place: 'Grand tourer', collection: 'free', tint: '#5A5458', ready: true, pos: '50% 50%' },
  { id: 'midnight-reserve', name: 'Midnight Reserve', place: 'Mechanical watch', collection: 'free', tint: '#322E30', ready: true, pos: '50% 50%' },
  // Earned on Virtual Adventures and Around the World (his examples first)
  { id: 'himalayan-sunrise', name: 'Himalayan sunrise', place: 'Nepal', collection: 'earned', tint: '#F0B27A', ready: false,
    earn: { adventure: 'everest', words: 'Reach the summit of Mount Everest' } },
  { id: 'smoky-overlook', name: 'Smoky Mountains overlook', place: 'Tennessee and North Carolina', collection: 'earned', tint: '#8FA7C9', ready: false,
    earn: { adventure: 'appalachian', words: 'Finish the Appalachian Trail' } },
  { id: 'tuscany', name: 'Tuscan hills', place: 'Italy', collection: 'earned', tint: '#D9A65B', ready: false,
    earn: { stop: 'Italy', words: 'Reach Italy on Around the World' } },
  { id: 'highland-glen', name: 'Highland glen', place: 'Scotland', collection: 'earned', tint: '#6C9A7D', ready: false,
    earn: { adventure: 'west_highland_way', words: 'Finish the West Highland Way' } },
  { id: 'andes-dawn', name: 'Andes at dawn', place: 'Peru', collection: 'earned', tint: '#C9A26E', ready: false,
    earn: { stop: 'Machu Picchu', words: 'Reach Machu Picchu on Around the World' } },
  { id: 'fuji-morning', name: 'Morning at Fuji', place: 'Japan', collection: 'earned', tint: '#E3A6A0', ready: false,
    earn: { adventure: 'fuji', words: 'Reach the summit of Mount Fuji' } },
  // Seasonal: shown in their months
  { id: 'winter-pines', name: 'Winter pines', place: 'Snowy forest', collection: 'seasonal', tint: '#A9C6E8', ready: false, months: [12, 1, 2] },
  { id: 'spring-blossom', name: 'Spring blossom', place: 'Orchard valley', collection: 'seasonal', tint: '#E8A9C0', ready: false, months: [3, 4, 5] },
  { id: 'summer-meadow', name: 'Summer meadow', place: 'Alpine meadow', collection: 'seasonal', tint: '#9CCB6B', ready: false, months: [6, 7, 8] },
  { id: 'autumn-maples', name: 'Autumn maples', place: 'Maple ridge', collection: 'seasonal', tint: '#E08A4B', ready: false, months: [9, 10, 11] },
  // Premium (which plan includes them isn't decided: no prices here)
  { id: 'fjord-light', name: 'Fjord light', place: 'Norway', collection: 'premium', tint: '#7FB2C9', ready: false },
  { id: 'glacier-lagoon', name: 'Glacier lagoon', place: 'Iceland', collection: 'premium', tint: '#9AD0E0', ready: false },
  { id: 'patagonia-peaks', name: 'Patagonia peaks', place: 'Argentina and Chile', collection: 'premium', tint: '#B9A3C9', ready: false },
  { id: 'aegean-evening', name: 'Aegean evening', place: 'Greece', collection: 'premium', tint: '#6FA0D8', ready: false },
];

export const COLLECTIONS = [
  ['all', 'All'], ['free', 'Free'], ['earned', 'Earned'], ['seasonal', 'Seasonal'], ['premium', 'Premium'], ['favorites', 'My Favorites'],
];

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };
const state = () => ({ chosen: 'superior-sunrise', mode: 'chosen', favorites: [], ...read(KEY, {}) });
const save = (s) => write(KEY, s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const month = () => new Date().getMonth() + 1;

// What this account earned. The personal dashboard tells us from its adventures (setProgress); kept, never taken back.
export function earnedIds() { return read(EARNED_KEY, []); }
export function setProgress(adventures = []) {
  const had = new Set(earnedIds());
  const finished = (a) => a && (a.status === 'completed' || a.my_state === 'completed' || a.completed_on);
  for (const b of WORLD.filter((x) => x.earn)) {
    if (b.earn.adventure && adventures.some((a) => finished(a) && String((a.template && a.template.id) || a.template_id || '').includes(b.earn.adventure))) had.add(b.id);
    if (b.earn.stop && adventures.some((a) => (a.reached || []).some((r) => r.name === b.earn.stop))) had.add(b.id);
  }
  write(EARNED_KEY, [...had]);
}
// Premium: no plan decided yet, so nobody has it in the preview.
const hasPremium = () => false;
export function unlocked(b) {
  if (b.collection === 'free') return true;
  if (b.collection === 'seasonal') return true;
  if (b.collection === 'earned') return earnedIds().includes(b.id);
  if (b.collection === 'premium') return hasPremium();
  return false;
}
const inSeason = (b) => b.collection !== 'seasonal' || (b.months || []).includes(month());
const usable = () => WORLD.filter((b) => b.ready && unlocked(b) && inSeason(b));
const dayNumber = () => Math.floor(Date.now() / 86400000);
export const backgroundOfTheDay = () => { const u = usable(); return u.length ? u[dayNumber() % u.length] : WORLD[0]; };

export function current() {
  const s = state();
  if (s.mode === 'daily') return backgroundOfTheDay();
  const b = WORLD.find((x) => x.id === s.chosen);
  return b && unlocked(b) ? b : WORLD[0];
}

// Show a background: the small thumbnail at once, then only the one full picture this screen needs: portrait when the
// window is taller than it is wide (phones upright, tablets upright), landscape otherwise. Rotating or resizing the window
// switches it; the other picture is never downloaded until it's needed.
const orient = () => (window.innerHeight > window.innerWidth ? 'portrait' : 'landscape');
const files = (b, o = orient()) => ({ thumb: `${ROOT}${b.id}/thumb.webp`, full: `${ROOT}${b.id}/${o}.webp` });
// The sign-in page shows no photograph and downloads none (Ethan 12-18 8:55 AM): backgrounds start once signed in.
const onSignIn = () => !!document.querySelector('.signin-split');
export function applyBackground(b = current()) {
  if (onSignIn()) return;
  const root = document.documentElement;
  const o = orient();
  root.style.setProperty('--world-tint', b.tint);
  root.dataset.world = b.id;
  root.dataset.worldOrient = o;
  if (!b.ready) { ['--world-img', '--world-low', '--world-pos'].forEach((v) => root.style.removeProperty(v)); return; }
  const f = files(b, o);
  root.style.setProperty('--world-pos', o === 'landscape' ? (b.pos || '50% 50%') : '50% 50%');
  if (root.dataset.worldShown !== `${b.id}/${o}`) root.style.setProperty('--world-low', `url("${f.thumb}")`);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    if (root.dataset.world === b.id && root.dataset.worldOrient === o) {
      root.style.setProperty('--world-img', `url("${f.full}")`);
      root.dataset.worldShown = `${b.id}/${o}`;
    }
  };
  img.src = f.full;
}
// Rotation or a window resize that crosses portrait/landscape: swap to the matching picture.
let lastOrient = null;
const onResize = () => { const o = orient(); if (o !== lastOrient) { lastOrient = o; applyBackground(); } };
window.addEventListener('resize', () => { clearTimeout(onResize.t); onResize.t = setTimeout(onResize, 150); });
window.addEventListener('orientationchange', onResize);

function choose(id, mode = 'chosen') { const s = state(); s.chosen = id; s.mode = mode; save(s); applyBackground(); window.dispatchEvent(new Event('innerise:world')); }
function toggleFavorite(id) { const s = state(); s.favorites = s.favorites.includes(id) ? s.favorites.filter((x) => x !== id) : [...s.favorites, id]; save(s); }

// The gallery ------------------------------------------------------------------------------------------------------
let tab = 'all';
const lockWords = (b) => (b.collection === 'earned' ? b.earn.words : b.collection === 'premium' ? 'Included with InneRISE Premium' : '');
function card(b) {
  const s = state();
  const open = unlocked(b);
  const on = current().id === b.id;
  const fav = s.favorites.includes(b.id);
  const off = b.collection === 'seasonal' && !inSeason(b);
  const pic = b.ready ? `<img src="${esc(files(b).thumb)}" alt="" loading="lazy" decoding="async">` : '<span class="wc-soon">Picture coming</span>';
  return `<article class="wc-card${open ? '' : ' locked'}${on ? ' on' : ''}" style="--t:${esc(b.tint)}">
    <div class="wc-pic">${pic}${open ? '' : `<span class="wc-lock" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>`}
      <button type="button" class="wc-fav${fav ? ' on' : ''}" data-wc-fav="${esc(b.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove from' : 'Add to'} My Favorites"><svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.8a4.3 4.3 0 0 1 7.5 2.7c0 5.4-7.5 10-7.5 10Z"/></svg></button></div>
    <div class="wc-text"><div class="wc-name">${esc(b.name)}</div><div class="wc-place">${esc(b.place)}</div>
      ${open ? '' : `<div class="wc-how">${esc(lockWords(b))}</div>`}
      ${off ? `<div class="wc-how">In season ${esc(b.months.map((m) => new Date(2026, m - 1, 1).toLocaleString('en', { month: 'short' })).join(', '))}</div>` : ''}</div>
    ${open && !off && b.ready ? `<button type="button" class="wc-use${on ? ' on' : ''}" data-wc-use="${esc(b.id)}"${on ? ' aria-current="true"' : ''}>${on ? 'In use' : 'Use'}</button>` : ''}
  </article>`;
}
function galleryHtml() {
  const s = state();
  const list = WORLD.filter((b) => b.ready).filter((b) => tab === 'all' || (tab === 'favorites' ? s.favorites.includes(b.id) : b.collection === tab));
  const earned = WORLD.filter((b) => b.collection === 'earned' && b.ready);
  const got = earned.filter(unlocked).length;
  return `<div class="wc-head"><div><h2 class="wc-title">InneRISE World Collection</h2>
      <p class="wc-sub">Choose the scenery behind your dashboard. Earn more on your Virtual Adventures.${earned.length ? ` ${got} of ${earned.length} earned.` : ''}</p></div>
      <button type="button" class="wc-x" data-wc-close aria-label="Close">×</button></div>
    <div class="wc-quick"><button type="button" class="wc-pill${s.mode === 'daily' ? ' on' : ''}" data-wc-daily>Background of the Day</button>
      <button type="button" class="wc-pill" data-wc-surprise>Surprise Me</button></div>
    <div class="wc-tabs" role="tablist">${COLLECTIONS.map(([id, name]) => `<button type="button" role="tab" class="wc-tab${tab === id ? ' on' : ''}" aria-selected="${tab === id}" data-wc-tab="${id}">${name}</button>`).join('')}</div>
    <div class="wc-grid">${list.length ? list.map(card).join('') : `<p class="wc-empty">${tab === 'favorites' ? 'Tap the heart on a background to keep it in My Favorites.' : 'These backgrounds are on their way.'}</p>`}</div>
    <p class="wc-note">Preview: your choice and favourites are kept in this browser until they're saved to your account.</p>`;
}
let box = null;
export function openGallery() {
  if (!box) {
    box = document.createElement('div');
    box.className = 'wc-wrap';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'InneRISE World Collection');
    document.body.appendChild(box);
    box.addEventListener('click', (e) => {
      const t = e.target.closest('button') || e.target;
      if (t === box || t.matches('[data-wc-close]')) return closeGallery();
      if (t.dataset.wcTab) tab = t.dataset.wcTab;
      else if (t.dataset.wcUse) choose(t.dataset.wcUse);
      else if (t.dataset.wcFav) toggleFavorite(t.dataset.wcFav);
      else if (t.matches('[data-wc-daily]')) { const s = state(); s.mode = 'daily'; save(s); applyBackground(); }
      else if (t.matches('[data-wc-surprise]')) { const u = usable().filter((b) => b.id !== current().id); if (u.length) choose(u[Math.floor(Math.random() * u.length)].id); }
      else return;
      draw();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box && !box.hidden) closeGallery(); });
  }
  box.hidden = false;
  document.documentElement.classList.add('wc-open');
  draw();
  const first = box.querySelector('.wc-tab.on');
  if (first) first.focus();
}
function draw() { if (box) box.innerHTML = `<div class="wc-panel">${galleryHtml()}</div>`; }
export function closeGallery() { if (box) box.hidden = true; document.documentElement.classList.remove('wc-open'); }

// Preview only: ?glass=1, 2 or 3 tries the three levels of scenery and glass (Ethan, 12-17 4:08 PM), and is remembered here.
(() => {
  const q = new URLSearchParams(location.search).get('glass');
  if (q && /^[123]$/.test(q)) write('innerise.glass', q);
  document.documentElement.dataset.glass = read('innerise.glass', '2');

})();
lastOrient = orient();
// Wait until a signed-in page is on screen, then show the background once; later changes go through applyBackground.
const firstShow = () => { if (document.body && document.body.children.length && !onSignIn() && document.querySelector('main, .me-shell, .app-shell')) { watch.disconnect(); applyBackground(); return true; } return false; };
const watch = new MutationObserver(firstShow);
if (!firstShow()) watch.observe(document.documentElement, { childList: true, subtree: true });
