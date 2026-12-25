// What each Marketplace piece looks like and says. Prices, eligibility and makers live on the InneRISE server
// (mk_products / mk_skus); the prices here are only used by the preview when the server's catalog isn't switched on yet.
import { summitGlass, mugStack, framedMap, patch, tee, sticker } from './art.js?v=mk1225a';

const fmtDate = (d) => d ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '';
const upper = (s) => String(s || '').toUpperCase();

export const STATES66 = [['IL', 'Illinois', '#1F4A84'], ['MO', 'Missouri', '#2C6A55'], ['KS', 'Kansas', '#7A5A1E'], ['OK', 'Oklahoma', '#8F3B2E'],
  ['TX', 'Texas', '#6B2A43'], ['NM', 'New Mexico', '#2B5F73'], ['AZ', 'Arizona', '#8A4B22'], ['CA', 'California', '#3A4F8A']];
export const stopState = (stop) => (/,\s*([A-Z]{2})\b/.exec(stop || '') || [])[1] || null;

export const PRODUCTS = {
  innerise_tee: { blurb: 'Soft heavyweight cotton with the InneRISE sunrise.', line: 'orange',
    art: (o) => tee({ title: 'INNERISE', sub: 'THE RISE BEGINS WITHIN', art: 'custom-sun', w: o.w }) },
  innerise_mug: { blurb: 'A stackable 15 oz mug with the InneRISE sunrise. Achievement mugs stack on top.', line: 'orange',
    art: (o) => mugStack(['custom-sun', 'custom-leaf', 'custom-moon'], o.w) },
  sticker_pack: { blurb: 'Six weatherproof stickers drawn from the app.', line: 'orange', art: (o) => sticker('reaction-goat', o.w * 0.8) },
  everest_summit_glass: { blurb: 'A rocks glass with Everest raised in the base, engraved with your name and summit day.', line: 'gold', personalize: true,
    how: 'Unlocks when you finish the Everest climb.', art: (o) => summitGlass({ w: o.w, name: o.name || 'Your name', line2: o.date ? 'SUMMITED ' + upper(fmtDate(o.date).replace(/,? \d{4}$/, '')) + ', ' + o.date.slice(0, 4) : 'YOUR SUMMIT DAY' }) },
  everest_patch: { blurb: 'Embroidered Everest finisher patch.', line: 'gold', how: 'Unlocks when you finish the Everest climb.',
    art: (o) => patch({ state: 'EV', label: 'EVEREST', art: 'mountain-everest', hue: '#2B5F73', w: o.w * 0.8, finisher: true }) },
  everest_map: { blurb: 'Your Everest route, printed and framed with your dates.', line: 'gold', personalize: true, how: 'Unlocks when you finish the Everest climb.',
    art: (o) => framedMap({ w: o.w, name: o.name || 'Your name', dates: o.date ? 'Summit day ' + fmtDate(o.date) : 'Your summit day', title: 'MOUNT EVEREST',
      img: 'everest-route.svg', foot: 'Base Camp to the summit · 29,032 ft' }) },
  route66_finisher_patch: { blurb: 'Gold finisher patch for reaching Santa Monica.', line: 'gold', how: 'Unlocks when you reach the end of Route 66.',
    art: (o) => patch({ state: 'FIN', label: 'ROUTE 66', art: 'adventure-route_66', hue: '#8A6420', w: o.w * 0.8, finisher: true }) },
  route66_stop_patch: { blurb: 'A patch for each state your miles carry you into.', line: 'green', personalize: true, how: 'Each state unlocks when you reach it on Route 66.',
    art: (o) => { const s = STATES66.find((x) => x[0] === o.state) || STATES66[0]; return patch({ state: s[0], label: upper(s[1]), hue: s[2], w: o.w * 0.8 }); } },
  challenge_champion_mug: { blurb: 'A stackable mug for each Challenge you win, with its name and date.', line: 'gold', personalize: true, how: 'Unlocks when you win a Challenge.',
    art: (o) => mugStack(['result-winner', 'custom-sun', 'mountain-everest'], o.w) },
};

// Preview-only copy of the server's starter catalog (MK1_MAIN). Used when the server's Marketplace isn't on yet.
export const DEMO_CATALOG = {
  products: [
    ['innerise_tee', 'InneRISE apparel', 'Sunrise tee', 'open', null], ['innerise_mug', 'InneRISE originals', 'Sunrise mug', 'open', null],
    ['sticker_pack', 'Stickers and patches', 'Smack Talk stickers', 'open', null],
    ['everest_summit_glass', 'Summit Collection', 'Mount Everest summit glass', 'earned', { kind: 'adventure_finish', key: 'climb_everest' }],
    ['everest_patch', 'Stickers and patches', 'Everest finisher patch', 'earned', { kind: 'adventure_finish', key: 'climb_everest' }],
    ['everest_map', 'Maps and artwork', 'Everest route print, framed', 'earned', { kind: 'adventure_finish', key: 'climb_everest' }],
    ['route66_finisher_patch', 'Stickers and patches', 'Route 66 finisher patch', 'earned', { kind: 'adventure_finish', key: 'route_66' }],
    ['route66_stop_patch', 'Stickers and patches', 'Route 66 state patch', 'earned', { kind: 'adventure_stop', key_prefix: 'route_66:' }],
    ['challenge_champion_mug', 'Achievement mugs', 'Challenge champion mug', 'earned', { kind: 'challenge_place', max_place: 1 }],
  ].map(([id, collection, title, kind, requires], i) => ({ id, collection, title, kind, requires, sort: i })),
  skus: [
    ['innerise_tee_s', 'innerise_tee', 'Small', 2800], ['innerise_tee_m', 'innerise_tee', 'Medium', 2800], ['innerise_tee_l', 'innerise_tee', 'Large', 2800],
    ['innerise_tee_xl', 'innerise_tee', 'XL', 2800], ['innerise_mug_one', 'innerise_mug', '15 oz', 1800], ['sticker_pack_one', 'sticker_pack', '6 stickers', 800],
    ['everest_summit_glass_one', 'everest_summit_glass', '12 oz', 3400], ['everest_patch_one', 'everest_patch', '3 in', 1200],
    ['everest_map_12x16', 'everest_map', '12 x 16 framed', 7900], ['route66_finisher_patch_one', 'route66_finisher_patch', '3.5 in', 1400],
    ['route66_stop_patch_one', 'route66_stop_patch', '2.5 in', 700], ['challenge_champion_mug_one', 'challenge_champion_mug', '15 oz', 2400],
  ].map(([id, product_id, option_label, price_cents]) => ({ id, product_id, option_label, price_cents })),
};
// A sample person for the preview: finished Everest, 5 Route 66 states, won one Challenge. Clearly labelled on screen.
export const DEMO_TROPHIES = [
  { kind: 'adventure_finish', key: 'climb_everest', earned_on: '2026-12-02', details: { title: 'Mount Everest' } },
  ...['Chicago, IL', 'St. Louis, MO', 'Galena, KS', 'Tulsa, OK', 'Amarillo, TX'].map((s, i) => ({ kind: 'adventure_stop', key: 'route_66:' + s, earned_on: ['2026-10-09', '2026-10-21', '2026-10-24', '2026-11-14', '2026-12-03'][i], details: { stop: s } })),
  { kind: 'challenge_place', key: 'demo-challenge', earned_on: '2026-11-30', details: { place: 1, title: 'November steps' } },
];
export const money = (c) => '$' + (c / 100).toFixed(c % 100 ? 2 : 0);
export { fmtDate };
