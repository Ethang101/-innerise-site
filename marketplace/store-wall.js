// The store wall: one empty store picture (images/store/wall-desktop.webp) plus each piece of merchandise as its own
// transparent picture (images/store/items/<slot>.webp) placed by % of the wall. Add, move or remove a piece here
// without remaking the store. Until the real pictures exist, the page shows Ethan's mockup as a stand-in with the
// same click areas. Positions below match the stand-in; re-measure when the real empty-store picture arrives.
export const WALL = {
  bg: 'images/store/wall-desktop.webp', standin: 'images/store/standin/wall-desktop.webp', ratio: 2.6881,
  signs: [
    { go: 'summit', label: 'The Summit Wall', at: { x: 2.69, y: 11.58, w: 18.54, h: 15.27 } },
    { go: 'trails', label: 'Trails & Routes', at: { x: 2.69, y: 25.24, w: 20.04, h: 14.47 } },
    { go: 'route66', label: 'Route 66', at: { x: 2.69, y: 38.91, w: 19.14, h: 13.67 } },
    { go: 'world', label: 'Around the World', at: { x: 2.39, y: 52.57, w: 20.33, h: 13.67 } },
    { go: 'innerise', label: 'InneRISE Collection', at: { x: 2.39, y: 65.92, w: 19.74, h: 13.67 } },
    { go: 'earned', label: 'Earned by You', at: { x: 2.39, y: 79.10, w: 19.74, h: 12.86 } },
  ],
  items: [
    { slot: 'hoodie-everest', product: 'summit_hoodie', at: { x: 25.00, y: 25.24, w: 16.27, h: 48.23 } },
    { slot: 'tee-appalachian', product: 'at_tee', at: { x: 40.37, y: 27.65, w: 14.95, h: 45.02 } },
    { slot: 'hoodie-innerise', go: 'innerise', at: { x: 54.55, y: 27.65, w: 16.15, h: 46.62 } },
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
};

// Store collections (the signs). Each has its own display; products can sit in more than one.
export const STORES = [
  ['summit', 'The Summit Wall', 'Glassware, apparel, prints and gifts, organized by mountain.', ['everest_glass', 'summit_set', 'everest_print', 'summit_hoodie', 'everest_miniature']],
  ['trails', 'Trails & Routes', 'The Appalachian Trail and the long trails of InneRISE Virtual Adventures.', ['at_tee', 'at_print']],
  ['route66', 'Route 66', 'Chicago to Santa Monica. Patches by state, tees for the road.', ['route66_tee', 'route66_patches']],
  ['world', 'Around the World', 'Countries, cities and landmarks from Around the World. Coming soon.', []],
  ['innerise', 'InneRISE Collection', 'Our own apparel, drinkware, emojis and characters.', ['sunrise_tee', 'sunrise_mug', 'achievement_mug_stack', 'smack_stickers', 'goat_tee']],
  ['earned', 'Earned by You', 'Personalized editions for what you actually finished.', []],
];
// Product types for the grid filters and the top menu.
export const TYPES = { sunrise_tee: 'apparel', summit_hoodie: 'apparel', route66_tee: 'apparel', at_tee: 'apparel', goat_tee: 'apparel',
  sunrise_mug: 'drinkware', achievement_mug_stack: 'drinkware', everest_glass: 'drinkware', summit_set: 'drinkware',
  everest_print: 'art', at_print: 'art', route66_patches: 'patches', smack_stickers: 'patches', everest_miniature: 'gifts' };
export const TYPE_NAMES = [['apparel', 'Apparel'], ['drinkware', 'Drinkware'], ['patches', 'Patches & Stickers'], ['art', 'Maps & Art'], ['gifts', 'Gifts']];
