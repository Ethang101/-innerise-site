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
    { slot: 'hoodie-innerise', go: 'originals', at: { x: 54.55, y: 27.65, w: 16.15, h: 46.62 } },
    { slot: 'tumblers', go: 'drinkware', at: { x: 25.42, y: 60.61, w: 8.97, h: 19.29 } },
    { slot: 'glasses-summit', product: 'everest_glass', at: { x: 36.18, y: 67.52, w: 14.65, h: 12.86 } },
    { slot: 'mugs-innerise', product: 'sunrise_mug', at: { x: 54.55, y: 65.43, w: 14.95, h: 11.25 } },
    { slot: 'print-appalachian', product: 'at_print', at: { x: 72.07, y: 28.46, w: 16.15, h: 32.96 } },
    { slot: 'caps', go: 'apparel', at: { x: 75.66, y: 59.81, w: 16.15, h: 11.25 } },
    { slot: 'patch-everest', go: 'summit', at: { x: 72.97, y: 77.49, w: 4.49, h: 12.86 } },
    { slot: 'patch-appalachian', go: 'trails', at: { x: 78.05, y: 77.49, w: 4.49, h: 12.86 } },
    { slot: 'patch-route66', product: 'route66_patches', at: { x: 83.31, y: 77.49, w: 4.31, h: 12.86 } },
    { slot: 'patch-world', go: 'world', at: { x: 88.22, y: 77.49, w: 4.78, h: 12.86 } },
    { slot: 'folded-left', go: 'apparel', at: { x: 26.32, y: 83.12, w: 25.12, h: 12.06 } },
    { slot: 'folded-right', go: 'apparel', at: { x: 53.83, y: 79.10, w: 15.85, h: 12.86 } },
    { slot: 'globe', go: 'world', at: { x: 91.51, y: 26.05, w: 7.48, h: 22.51 } },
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
//   standins: other stand-in picture names (until the real pictures exist).
//   onMain: sign number on the main store wall; departments without one are listed below the main wall.
//   status: 'open' or 'coming'.
export const DEPARTMENTS = [
  { id: 'summit', name: 'The Summit Wall', onMain: 1, status: 'open', blurb: 'Glassware, apparel, prints, models and gifts, organized by mountain.',
    featured: ['everest_glass', 'everest_topo'],
    destinations: [['everest', 'Mount Everest', ['everest_glass', 'everest_print', 'everest_topo', 'everest_miniature', 'summit_hoodie']], ['set', 'Summit sets', ['summit_set']]],
    wall: { bg: 'images/store/wall-summit.webp', standin: 'images/store/standin/wall-summit.webp', ratio: 2.3246,
      items: [
        { slot: 'summit-shelves-left', go: 'apparel', at: { x: 0.00, y: 5.27, w: 25.66, h: 73.68 } },
        { slot: 'summit-shelves-right', go: 'apparel', at: { x: 72.45, y: 5.27, w: 28.68, h: 73.68 } },
        { slot: 'summit-tees-left', product: 'sunrise_tee', at: { x: 26.04, y: 29.83, w: 15.09, h: 19.30 } },
        { slot: 'summit-tees-right', product: 'summit_hoodie', at: { x: 58.87, y: 29.83, w: 13.58, h: 19.30 } },
        { slot: 'summit-caps', go: 'apparel', at: { x: 47.55, y: 40.35, w: 6.42, h: 14.03 } },
        { slot: 'summit-table', go: 'patches', at: { x: 33.58, y: 66.67, w: 31.70, h: 19.30 } },
      ] },
    standins: { display: 'display-summit-s' } },
  { id: 'trails', name: 'Trails & Adventures', onMain: 2, status: 'open', blurb: 'The Appalachian Trail and the long trails of InneRISE Virtual Adventures.',
    featured: ['at_marker_set'],
    destinations: [['at', 'Appalachian Trail', ['at_tee', 'at_print', 'at_marker_set', 'at_marker_stand', 'at_marker_springer', 'at_marker_maxpatch', 'at_marker_mcafee', 'at_marker_harpers', 'at_marker_greylock', 'at_marker_katahdin']]],
    wall: null },
  { id: 'routes', name: 'Historic Routes', onMain: 3, status: 'open', blurb: 'Route 66 and the great roads. Patches by state, tees for the road.',
    featured: ['route66_patches'], destinations: [['route66', 'Route 66', ['route66_tee', 'route66_patches']]], wall: { bg: 'images/store/wall-routes.webp', standin: 'images/store/standin/wall-routes.webp', ratio: 2.1702,
      items: [
        { slot: 'routes-caps', product: 'route66_tee', at: { x: 1.57, y: 40.43, w: 22.55, h: 42.55 } },
        { slot: 'routes-mugs', go: 'drinkware', at: { x: 36.38, y: 51.06, w: 34.32, h: 21.28 } },
        { slot: 'routes-shield', product: 'route66_patches', at: { x: 46.18, y: 34.04, w: 8.33, h: 19.15 } },
        { slot: 'routes-bin', href: '?store=routes&d=route66', label: 'Route 66', at: { x: 17.25, y: 87.23, w: 27.45, h: 12.77 } },
        { slot: 'routes-postcards', href: '?store=routes&d=route66', label: 'Route 66 by state', at: { x: 83.92, y: 0.00, w: 13.24, h: 55.32 } },
      ] },
    standins: { display: 'display-routes-r', tile: 'tile-routes-r' } },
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
