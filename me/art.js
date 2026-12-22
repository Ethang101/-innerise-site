// The InneRISE app's own pictures, for the personal dashboard (copied from the iPhone app's asset catalogs at 240 px, WebP).
// Never a circle or a disc behind a picture (Ethan's rule for the app holds here too).
const HAVE = new Set(['settings-gear', 'activity-cycling', 'activity-hiking', 'activity-running', 'activity-today', 'activity-walking', 'adventure-across_america', 'adventure-across_canada', 'adventure-across_mexico', 'adventure-appalachian_trail', 'adventure-arizona_trail', 'adventure-around_the_world', 'adventure-camino_de_santiago', 'adventure-colorado_trail', 'adventure-continental_divide_trail', 'adventure-cycle_across_america', 'adventure-great_divide_trail', 'adventure-great_ocean_walk', 'adventure-gulf_to_pacific', 'adventure-inca_trail', 'adventure-john_muir_trail', 'adventure-million_step_club', 'adventure-north_country_trail', 'adventure-pacific_crest_trail', 'adventure-route_66', 'adventure-te_araroa', 'adventure-tour_du_mont_blanc', 'adventure-trans_canada_trail', 'adventure-west_highland_way', 'badge-streak-21', 'badge-streak-30', 'badge-streak-7', 'category-personal-growth', 'challenge-better-sleep', 'challenge-daily-walk', 'challenge-floors-climbed', 'challenge-phone-free-evenings', 'challenge-steps', 'mountain-bukit-timah', 'mountain-cadillac-mountain', 'mountain-camelback-mountain', 'mountain-cat-bells', 'mountain-cerro-de-la-silla', 'mountain-conic-hill', 'mountain-default', 'mountain-denali', 'mountain-enchanted-rock', 'mountain-everest', 'mountain-fuji', 'mountain-gros-morne', 'mountain-guadalupe-peak', 'mountain-hakodate', 'mountain-hallasan', 'mountain-huascaran', 'mountain-inwangsan', 'mountain-k2', 'mountain-kangchenjunga', 'mountain-katahdin', 'mountain-kennesaw-mountain', 'mountain-kilimanjaro', 'mountain-kinabalu', 'mountain-kunanyi', 'mountain-kuwohi', 'mountain-lion-rock', 'mountain-lions-head', 'mountain-longs-peak', 'mountain-matterhorn', 'mountain-mauao', 'mountain-mont-blanc', 'mountain-mont-jacques-cartier', 'mountain-mount-arvon', 'mountain-mount-battie', 'mountain-mount-carleton', 'mountain-mount-elbert', 'mountain-mount-kenya', 'mountain-mount-logan', 'mountain-mount-meru', 'mountain-mount-mitchell', 'mountain-mount-monadnock', 'mountain-mount-robson', 'mountain-mount-royal', 'mountain-mount-washington', 'mountain-pikes-peak', 'mountain-rainier', 'mountain-rock-of-gibraltar', 'mountain-roseberry-topping', 'mountain-scafell-pike', 'mountain-stone-mountain', 'mountain-sugarloaf', 'mountain-table-mountain', 'mountain-takao', 'mountain-vesuvius', 'mountain-vinson', 'mountain-whitney', 'mountain-yushan', 'nav-rewards', 'org-classroom', 'org-location', 'partners-store', 'people-contacts', 'rewards-my-rewards', 'stat-active-minutes', 'stat-arms', 'stat-blood-pressure', 'stat-body-fat', 'stat-body-measurements', 'stat-chest', 'stat-hips', 'stat-lean-mass', 'stat-phone-free-hours', 'stat-resting-heart-rate', 'stat-sleep', 'stat-thighs', 'stat-waist', 'stat-weight']);
const ROOT = new URL('../assets/app-art/', import.meta.url).href;
export const artUrl = (name) => (HAVE.has(name) ? `${ROOT}${name}.webp` : null);
export const art = (name, cls = '', alt = '') => {
  const u = artUrl(name);
  return u ? `<img class="art ${cls}" src="${u}" alt="${alt}" loading="lazy" decoding="async">` : '';
};

// A Challenge's picture, from what it measures and its name (Steps shows steps, a hike shows a hiker), as in the app.
export function challengeArt(c) {
  const t = String(c.title || '').toLowerCase();
  if (/hik|trail/.test(t)) return 'activity-hiking';
  if (/run|5k|mile/.test(t)) return 'activity-running';
  if (/cycl|ride|bike/.test(t)) return 'activity-cycling';
  if (/sleep|bed/.test(t)) return 'challenge-better-sleep';
  if (/floor|stair/.test(t)) return 'challenge-floors-climbed';
  if (/phone|screen/.test(t) || c.measure === 'phone_free') return 'challenge-phone-free-evenings';
  if (c.measure === 'distance' || /walk/.test(t)) return 'challenge-daily-walk';
  if (c.measure === 'active_minutes') return 'stat-active-minutes';
  return 'challenge-steps';
}

// An adventure's picture: its template id, else its name, as the app's AdventureArt names them.
const slug = (s, sep) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, sep).replace(new RegExp(`^\\${sep}|\\${sep}$`, 'g'), '');
export function adventureArt(t) {
  const id = String(t.id || '');
  const title = String(t.title || '').replace(/:.*$/, '');
  const tries = [`adventure-${id}`, `mountain-${id}`, `adventure-${slug(title, '_')}`, `mountain-${slug(title, '-')}`,
    `mountain-${slug(title.replace(/^mount(ain)?\s+/i, ''), '-')}`];
  const hit = tries.find((n) => HAVE.has(n));
  return hit || (t.measure === 'elevation' ? 'mountain-default' : 'adventure-around_the_world');
}

// My Stats pictures, one per stat (the app's stat-* art where it has one).
const STAT_ART = { weight: 'stat-weight', waist: 'stat-waist', chest: 'stat-chest', hips: 'stat-hips', arms: 'stat-arms', thighs: 'stat-thighs',
  body_fat: 'stat-body-fat', muscle_mass: 'stat-lean-mass', steps: 'challenge-steps', distance: 'activity-walking', workouts: 'stat-active-minutes',
  active_minutes: 'stat-active-minutes', run_distance: 'activity-running', run_time: 'activity-running', ride_distance: 'activity-cycling',
  ride_time: 'activity-cycling', record_fastest_mile: 'activity-running', record_fastest_5k: 'activity-running', record_longest_run: 'activity-running',
  record_longest_walk: 'activity-walking', record_most_steps: 'challenge-steps', record_longest_ride: 'activity-cycling',
  resting_heart_rate: 'stat-resting-heart-rate', blood_pressure_systolic: 'stat-blood-pressure', sleep: 'stat-sleep',
  screen_time: 'stat-phone-free-hours', phone_free: 'stat-phone-free-hours' };
export const statArt = (key) => STAT_ART[key] || 'category-personal-growth';
