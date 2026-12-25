// The store wall: one empty store picture (images/store/wall-desktop.webp) plus each piece of merchandise as its own
// transparent picture (images/store/items/<slot>.webp) placed by % of the wall. Add, move or remove a piece here
// without remaking the store. Until the real pictures exist, the page shows Ethan's mockup as a stand-in with the
// same click areas. Positions below match the stand-in; re-measure when the real empty-store picture arrives.
export const WALL = {
  bg: 'images/store/wall-desktop.webp', standin: 'images/store/standin/wall-desktop.webp', ratio: 2.6881,
  signs: [
    { go: 'summit', label: 'The Summit Wall', at: { x: 2.69, y: 11.58, w: 18.54, h: 15.27 } },
    { go: 'trails', label: 'Trails & Adventures', at: { x: 2.69, y: 25.24, w: 20.04, h: 14.47 } },
    { go: 'routes', label: 'Historic Routes', at: { x: 2.69, y: 38.91, w: 19.14, h: 13.67 } },
    { go: 'world', label: 'Around the World', at: { x: 2.39, y: 52.57, w: 20.33, h: 13.67 } },
    { go: 'originals', label: 'InneRISE Originals', at: { x: 2.39, y: 65.92, w: 19.74, h: 13.67 } },
    { go: 'earned', label: 'Earned by You', at: { x: 2.39, y: 79.10, w: 19.74, h: 12.86 } },
  ],
  items: [
    { slot: 'hoodie-everest', product: 'summit_hoodie', at: { x: 25.00, y: 25.24, w: 16.27, h: 48.23 } },
    { slot: 'tee-appalachian', product: 'at_tee', at: { x: 40.37, y: 27.65, w: 14.95, h: 45.02 } },
    { slot: 'hoodie-innerise', product: 'innerise_hoodie', at: { x: 54.55, y: 27.65, w: 16.15, h: 46.62 } },
    { slot: 'tumblers', product: 'innerise_tumbler', at: { x: 25.42, y: 60.61, w: 8.97, h: 19.29 } },
    { slot: 'glasses-summit', product: 'everest_glass', at: { x: 36.18, y: 67.52, w: 14.65, h: 12.86 } },
    { slot: 'mugs-innerise', product: 'sunrise_mug', at: { x: 54.55, y: 65.43, w: 14.95, h: 11.25 } },
    { slot: 'print-appalachian', product: 'at_print', at: { x: 72.07, y: 28.46, w: 16.15, h: 32.96 } },
    { slot: 'caps', product: 'sunrise_cap', at: { x: 75.66, y: 59.81, w: 16.15, h: 11.25 } },
    { slot: 'patch-everest', product: 'everest_patch', at: { x: 72.97, y: 77.49, w: 4.49, h: 12.86 } },
    { slot: 'patch-appalachian', product: 'at_patch', at: { x: 78.05, y: 77.49, w: 4.49, h: 12.86 } },
    { slot: 'patch-route66', product: 'route66_patches', at: { x: 83.31, y: 77.49, w: 4.31, h: 12.86 } },
    { slot: 'patch-world', product: 'world_patch', at: { x: 88.22, y: 77.49, w: 4.78, h: 12.86 } },
    { slot: 'folded-left', product: 'sunrise_tee', at: { x: 26.32, y: 83.12, w: 25.12, h: 12.06 } },
    { slot: 'folded-right', product: 'sunrise_tee', at: { x: 53.83, y: 79.10, w: 15.85, h: 12.86 } },
    { slot: 'globe', product: 'world_globe', at: { x: 91.51, y: 26.05, w: 7.48, h: 22.51 } },
  ],
  // Seasonal decorations: transparent pieces shown only between the dates (MM-DD). Missing files are skipped.
  season: [
    { slot: 'season-christmas-garland', from: '12-01', to: '01-01', at: { x: 0, y: 0, w: 100, h: 14 } },
  ],
};


// DEPARTMENTS: every department of the store is one entry here. Add a department = add an entry (and its pictures).
//   wall: that department's own store wall, same format as WALL (empty store picture + pieces + signs). Until its
//         picture exists the department page opens with its display picture instead.
//   destinations: the department's own categories (by mountain, by state, by country...).
//   onMain: sign number on the main store wall; departments without one are listed below the main wall.
//   status: 'open' or 'coming'.
export const DEPARTMENTS = [
  { id: 'summit', name: 'The Summit Wall', onMain: 1, status: 'open', blurb: 'Glassware, apparel, prints, models and gifts, organized by mountain.',
    featured: ['everest_glass', 'everest_topo'],
    destinations: [['everest', 'Mount Everest', ['everest_glass', 'everest_print', 'everest_topo', 'everest_miniature', 'summit_hoodie']], ['set', 'Summit sets', ['summit_set']]],
    wall: null },
  { id: 'trails', name: 'Trails & Adventures', onMain: 2, status: 'open', blurb: 'The Appalachian Trail and the long trails of InneRISE Virtual Adventures.',
    featured: ['at_marker_set'],
    destinations: [['at', 'Appalachian Trail', ['at_tee', 'at_print', 'at_marker_set', 'at_marker_stand', 'at_marker_springer', 'at_marker_maxpatch', 'at_marker_mcafee', 'at_marker_harpers', 'at_marker_greylock', 'at_marker_katahdin']]],
    wall: null },
  { id: 'routes', name: 'Historic Routes', onMain: 3, status: 'open', blurb: 'Route 66 and the great roads. Patches by state, tees for the road.',
    featured: ['route66_patches'], destinations: [['route66', 'Route 66', ['route66_tee', 'route66_patches']]], wall: null },
  { id: 'world', name: 'Around the World', onMain: 4, status: 'coming', blurb: 'Countries, cities and landmarks from the InneRISE globe.', featured: [], destinations: [], wall: null },
  { id: 'originals', name: 'InneRISE Originals', onMain: 5, status: 'open', blurb: 'Our own apparel, drinkware, emojis and characters.',
    featured: ['goat_figure'], destinations: [['wear', 'Apparel', ['sunrise_tee', 'goat_tee']], ['drink', 'Drinkware', ['sunrise_mug', 'achievement_mug_stack']], ['chars', 'Emojis & characters', ['goat_figure', 'smack_stickers']]], wall: null },
  { id: 'earned', name: 'Earned by You', onMain: 6, status: 'open', blurb: 'Personalized editions for what you actually finished.', featured: [], destinations: [], wall: null, opens: '?v=achievements' },
  { id: 'parks', name: 'National Parks', status: 'coming', blurb: 'Park patches, maps and keepsakes.', featured: [], destinations: [], wall: null },
  { id: 'collectibles', name: 'Collectibles & 3D Creations', status: 'open', blurb: 'Trail markers, figures and topographic models, 3D printed in our own workshop. Collect a series piece by piece.',
    featured: ['at_marker_set', 'everest_topo', 'goat_figure'], destinations: [['series', 'Series', ['at_marker_set', 'at_marker_stand']], ['models', 'Models & figures', ['everest_topo', 'goat_figure']]], wall: null },
  { id: 'champions', name: 'Challenge Champions', status: 'coming', blurb: 'For the winners of InneRISE Challenges.', featured: [], destinations: [], wall: null },
  { id: 'seasonal', name: 'Seasonal & Special Editions', status: 'coming', blurb: 'Limited runs for the holidays and special events.', featured: [], destinations: [], wall: null },
  { id: 'partners', name: 'Partner & Sponsored', status: 'coming', blurb: 'Merchandise from InneRISE partners and sponsors.', featured: [], destinations: [], wall: null },
];
export const deptProducts = (d) => [...new Set(d.destinations.flatMap((x) => x[2]))];

// Product types for the grid filters and the top menu.
export const TYPES = { sunrise_tee: 'apparel', summit_hoodie: 'apparel', route66_tee: 'apparel', at_tee: 'apparel', goat_tee: 'apparel',
  sunrise_mug: 'drinkware', achievement_mug_stack: 'drinkware', everest_glass: 'drinkware', summit_set: 'drinkware',
  everest_print: 'art', at_print: 'art', route66_patches: 'patches', smack_stickers: 'patches', everest_miniature: 'gifts' };
export const typeOf = (p) => p.type || TYPES[p.id] || 'gifts';
export const TYPE_NAMES = [['apparel', 'Apparel'], ['drinkware', 'Drinkware'], ['patches', 'Patches & Stickers'], ['collectibles', 'Collectibles'], ['art', 'Maps & Art'], ['gifts', 'Gifts']];
