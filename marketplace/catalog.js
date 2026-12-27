// InneRISE Marketplace catalog (display). Prices and what each person may buy are decided by the InneRISE server
// (mk_products / mk_skus); this file is what the store shows and the preview's copy of the catalog.
// Photos: drop real product photos in marketplace/photos/<product id>-1.webp (-2, -3 ...) and list them in `photos`.
// Until then each product shows its drawn design on a plain studio colour.
import { summitGlass, mugStack, framedMap, patch, tee, sticker, miniature, marker } from './art.js?v=mk1228o';

export const COLLECTIONS = [
  ['apparel', 'Apparel'], ['drinkware', 'Drinkware'], ['summit', 'Summit Collection'], ['adventures', 'Virtual Adventures'],
  ['emoji', 'Emoji & Characters'], ['gifts', 'Accessories & Gifts'],
];
const SIZES = ['S', 'M', 'L', 'XL', '2XL'];
const sized = (id, price, extra = 0) => SIZES.map((s, i) => ({ sku: `${id}_${s.toLowerCase()}`, label: s, price_cents: price + (i > 3 ? extra : 0) }));
const one = (id, label, price) => [{ sku: `${id}_one`, label, price_cents: price }];

const fmtDate = (d) => d ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '';
const upper = (s) => String(s || '').toUpperCase();

export const STATES66 = [['IL', 'Illinois', '#1F4A84'], ['MO', 'Missouri', '#2C6A55'], ['KS', 'Kansas', '#7A5A1E'], ['OK', 'Oklahoma', '#8F3B2E'],
  ['TX', 'Texas', '#6B2A43'], ['NM', 'New Mexico', '#2B5F73'], ['AZ', 'Arizona', '#8A4B22'], ['CA', 'California', '#3A4F8A']];
export const stopState = (stop) => (/,\s*([A-Z]{2})\b/.exec(stop || '') || [])[1] || null;

// tone = the studio colour behind the drawn design until photos arrive.
export const PRODUCTS = [
  { id: 'sunrise_tee', col: 'apparel', title: 'Sunrise Tee', tag: 'best', tone: '#DCD6CC', options: sized('sunrise_tee', 3000, 300),
    colors: [['Heather Grey', '#8E8E8E'], ['Navy', '#1E2E44'], ['Olive', '#4E5A34']],
    blurb: 'Heavyweight 100% cotton tee with the InneRISE sunrise.', details: ['6.5 oz ring-spun cotton', 'Relaxed fit', 'Printed in the USA'],
    art: (o) => tee({ title: 'INNERISE', sub: 'THE RISE BEGINS WITHIN', art: 'custom-sun', w: o.w }) },
  { id: 'summit_hoodie', col: 'apparel', title: 'Summit Hoodie', tag: 'new', tone: '#C9CFD3', options: sized('summit_hoodie', 6200, 400),
    colors: [['Navy', '#1E2E44'], ['Slate', '#3B4652'], ['Forest', '#2F4A3A']], blurb: 'Midweight fleece hoodie with a stitched mountain line across the chest.',
    details: ['80/20 cotton-poly fleece', 'Kangaroo pocket', 'Embroidered, not printed'],
    art: (o) => tee({ title: 'SUMMIT', sub: 'INNERISE · 2026', art: 'mountain-everest', w: o.w }) },
  { id: 'route66_tee', col: 'adventures', title: 'Route 66 Tee', tag: 'best', tone: '#D9CDBD', options: sized('route66_tee', 3000, 300),
    colors: [['Black', '#1C1C1C'], ['Rust', '#8F3B2E']], blurb: 'Chicago to Santa Monica, 2,448 miles. A tee for the road.', details: ['100% cotton', 'Vintage wash', 'Classic fit'],
    art: (o) => tee({ title: 'ROUTE 66', sub: 'CHICAGO · SANTA MONICA', art: 'adventure-route_66', w: o.w }) },
  { id: 'at_tee', col: 'adventures', title: 'Appalachian Trail Tee', tone: '#CFD6CB', options: sized('at_tee', 3000, 300),
    colors: [['Heather', '#8D9399'], ['Pine', '#2F4A3A']], blurb: 'Springer Mountain to Katahdin, 2,197.9 miles.', details: ['100% cotton', 'Soft hand print', 'Classic fit'],
    art: (o) => tee({ title: 'APPALACHIAN', sub: 'TRAIL · 2,197.9 MI', art: 'adventure-appalachian_trail', w: o.w }) },
  { id: 'everest_glass', col: 'summit', title: 'Mount Everest Summit Glass', tag: 'best', tone: '#9FB0BE', options: one('everest_glass', '12 oz', 3400),
    blurb: 'A heavy rocks glass with Mount Everest raised in the base and its height etched on the side.', details: ['12 oz lead-free crystal', 'Raised mountain base', 'Hand-wash recommended'],
    art: (o) => summitGlass({ w: o.w, name: '', line2: '' }), personal: 'everest_glass_personal' },
  { id: 'summit_set', col: 'summit', title: 'Summit Collection Set of 4', tag: 'new', tone: '#A9B6C0', options: one('summit_set', 'Everest, K2, Denali, Kilimanjaro', 11900),
    blurb: 'Four summit glasses: Everest, K2, Denali and Kilimanjaro, in a gift box.', details: ['4 x 12 oz crystal glasses', 'Each with its own raised peak', 'Gift box'],
    art: (o) => summitGlass({ w: o.w, peak: 'K2', elev: '28,251 FT', name: '', line2: '' }) },
  { id: 'everest_print', col: 'summit', title: 'Everest Route Print, Framed', tone: '#E4DED3', options: [{ sku: 'everest_print_framed', label: 'Framed', price_cents: 11900 }],
    blurb: 'The South Col route from Base Camp to the summit, drawn from the InneRISE map.', details: ['Archival matte paper', 'Black wood frame', 'Ready to hang'],
    art: (o) => framedMap({ w: o.w, name: '', dates: 'South Col route', title: 'MOUNT EVEREST', img: 'everest-route.svg', foot: 'Base Camp to the summit · 29,032 ft' }), personal: 'everest_print_personal' },
  { id: 'at_print', col: 'adventures', title: 'Appalachian Trail Map Print', tone: '#E4DED3', options: [{ sku: 'at_print_framed', label: 'Framed', price_cents: 12900 }],
    blurb: 'All 2,197.9 miles across 14 states, Georgia to Maine.', details: ['Archival matte paper', 'Black wood frame', 'Ready to hang'],
    art: (o) => framedMap({ w: o.w, name: '', dates: 'Springer Mountain to Katahdin' }) },
  { id: 'sunrise_mug', col: 'drinkware', title: 'Sunrise Mug', tag: 'best', tone: '#E6DDD0', options: one('sunrise_mug', '15 oz', 1800),
    blurb: 'Stackable stoneware mug. Achievement mugs stack right on top.', details: ['15 oz stoneware', 'Dishwasher safe', 'Stacks with every InneRISE mug'],
    art: (o) => mugStack(['custom-sun'], o.w * 0.9) },
  { id: 'achievement_mug_stack', col: 'drinkware', title: 'Mug Stack of 3', tag: 'new', tone: '#E0D6C8', options: one('achievement_mug_stack', 'Sun, Leaf, Moon', 4800),
    blurb: 'Three stackable mugs: sunrise, leaf and moon.', details: ['3 x 15 oz stoneware', 'Dishwasher safe'],
    art: (o) => mugStack(['custom-sun', 'custom-leaf', 'custom-moon'], o.w * 0.9) },
  { id: 'smack_stickers', col: 'emoji', title: 'Smack Talk Sticker Pack', tag: 'best', tone: '#D8DEE4', options: one('smack_stickers', '6 stickers', 1495),
    blurb: 'The goat, the clown, the popcorn and friends. Weatherproof vinyl.', details: ['6 die-cut vinyl stickers', 'Dishwasher and weather safe'],
    art: (o) => sticker('reaction-goat', o.w * 0.75) },
  { id: 'goat_tee', col: 'emoji', title: 'G.O.A.T. Tee', tone: '#D6D9DC', options: sized('goat_tee', 2800, 300), colors: [['Heather Grey', '#8E8E8E'], ['White', '#F2F1EE'], ['Navy', '#1E2E44']],
    blurb: 'For the one who won the Challenge and won\'t let anyone forget it.', details: ['100% cotton', 'Classic fit'],
    art: (o) => tee({ title: 'G.O.A.T.', sub: 'INNERISE CHALLENGES', art: 'reaction-goat', w: o.w }) },
  { id: 'route66_patches', col: 'adventures', title: 'Route 66 Patch Set', tone: '#DDD3C4', options: one('route66_patches', '8 state patches', 4900),
    blurb: 'All eight Route 66 states, embroidered.', details: ['8 x 2.5 in embroidered patches', 'Iron-on backing'],
    art: (o) => patch({ state: 'OK', label: 'OKLAHOMA', hue: '#8F3B2E', w: o.w * 0.7 }) },
  { id: 'everest_miniature', col: 'gifts', title: 'Mount Everest Miniature', tone: '#C8D0D6', options: one('everest_miniature', '6 in', 4200),
    blurb: 'A cast-stone miniature of Everest on a walnut base.', details: ['6 in cast stone', 'Walnut base with brass plate'],
    art: (o) => miniature({ art: 'mountain-everest', title: 'MOUNT EVEREST', w: o.w }) },
];


// How each product is made and shipped. A product can change method later (e.g. supplier -> our own 3D printing)
// without touching the store pages; the server routes each order line to the right maker (mk_fulfillment_options).
export const MAKE = {
  print3d: 'Made to order in the InneRISE workshop on our 3D printers',
  stock: 'In stock at the InneRISE warehouse',
  custom: 'Made to order for you',
  supplier: 'Made by one of our partner makers',
  pod: 'Printed to order by one of our partner makers',
};
const MAKE_OF = { sunrise_tee: ['pod', 6], summit_hoodie: ['pod', 7], route66_tee: ['pod', 6], at_tee: ['pod', 6], goat_tee: ['pod', 6],
  everest_glass: ['stock', 2], summit_set: ['stock', 2], everest_print: ['pod', 6], at_print: ['pod', 6], sunrise_mug: ['pod', 6],
  achievement_mug_stack: ['pod', 7], smack_stickers: ['stock', 2], route66_patches: ['stock', 2], everest_miniature: ['custom', 14] };

// Collectible series: single pieces, the complete set, and a display stand to add pieces to over time.
const AT_STOPS = [['springer', 'Springer Mountain', 'GEORGIA'], ['maxpatch', 'Max Patch', 'NORTH CAROLINA'], ['mcafee', 'McAfee Knob', 'VIRGINIA'],
  ['harpers', 'Harpers Ferry', 'WEST VIRGINIA'], ['greylock', 'Mount Greylock', 'MASSACHUSETTS'], ['katahdin', 'Mount Katahdin', 'MAINE']];
export const SERIES = [
  { id: 'at_markers', title: 'Appalachian Trail Markers', blurb: 'Six places along the trail, Georgia to Maine. Collect them one at a time or as a set.',
    pieces: AT_STOPS.map(([k]) => 'at_marker_' + k), stand: 'at_marker_stand', set: 'at_marker_set' },
];
const COLLECTIBLES = [
  ...AT_STOPS.map(([k, place, st], i) => ({ id: 'at_marker_' + k, col: 'gifts', type: 'collectibles', title: `Trail Marker: ${place}`, tone: '#D9D2C4', series: 'at_markers', seriesNo: i + 1,
    options: one('at_marker_' + k, '3 in tall', 2400), make: 'print3d', lead: 7,
    blurb: `A miniature Appalachian Trail marker for ${place}, ${st.charAt(0) + st.slice(1).toLowerCase()}. Piece ${i + 1} of 6.`,
    details: ['Multicolor 3D print', '3 in tall', 'Fits the AT Marker Display Stand'], art: (o) => marker({ place, sub: st, w: o.w }) })),
  { id: 'at_marker_stand', col: 'gifts', type: 'collectibles', title: 'AT Marker Display Stand', tone: '#D9D2C4', series: 'at_markers', options: one('at_marker_stand', 'Holds 6 markers', 3800), make: 'print3d', lead: 7,
    blurb: 'A walnut-finish stand with six slots, Georgia to Maine. Add markers as you collect them.', details: ['Holds all 6 trail markers', '14 in wide', 'Engraved trail line'],
    art: (o) => marker({ place: 'Display Stand', sub: 'HOLDS 6 MARKERS', w: o.w }) },
  { id: 'at_marker_set', col: 'gifts', type: 'collectibles', title: 'AT Markers: Complete Set with Stand', tag: 'new', tone: '#D9D2C4', series: 'at_markers', options: one('at_marker_set', '6 markers + stand', 10900), make: 'print3d', lead: 10,
    blurb: 'All six trail markers and the display stand, together.', details: ['6 multicolor 3D-printed markers', 'Display stand', 'Gift box'],
    art: (o) => marker({ place: 'Complete Set', sub: 'GEORGIA TO MAINE', w: o.w }) },
  { id: 'goat_figure', col: 'emoji', type: 'collectibles', title: 'G.O.A.T. Figure', tag: 'new', tone: '#D6D9DC', options: one('goat_figure', '4 in', 6800), make: 'print3d', lead: 7,
    blurb: 'The InneRISE goat, crown and all, as a multicolor 3D-printed figure.', details: ['Multicolor 3D print', '4 in tall', 'Original InneRISE character'],
    art: (o) => miniature({ art: 'reaction-goat', title: 'G.O.A.T.', w: o.w }) },
  { id: 'everest_topo', col: 'summit', type: 'collectibles', title: 'Mount Everest Topographic Model', tone: '#C8D0D6', options: [{ sku: 'everest_topo_6', label: '6 in', price_cents: 5900 }, { sku: 'everest_topo_10', label: '10 in', price_cents: 8900 }], make: 'print3d', lead: 10,
    blurb: 'Everest and its ridges in raised relief, printed from real elevation data.', details: ['Multicolor 3D print', 'Snow line and glaciers in white', 'Walnut-finish base'],
    art: (o) => miniature({ art: 'mountain-everest', title: 'MOUNT EVEREST', w: o.w }) },
];


// Items in Ethan's approved store picture (12-25 20:18Z) that weren't in the catalog: everything on the wall can be bought.
// Prices are placeholders until Ethan sets them; the server sets the real price at checkout.
const WALL_ITEMS = [
  ['summit_crystals', 'summit', 'gifts', 'Mountain Mineral Specimens', 4900, 'stock', 2, 'Amethyst and quartz specimens, the kind you find on a summit shelf.', ['Natural specimens, each one different', 'About 3 in', 'Gift box']],
  ['trail_lantern', 'adventures', 'gifts', 'Trailhead Lantern', 4600, 'supplier', 6, 'A small brass camp lantern with a warm LED flame.', ['Brass finish', 'Rechargeable LED', '7 in tall']],
  ['route66_cap', 'adventures', 'apparel', 'Route 66 Trucker Cap', 2800, 'pod', 6, 'A black trucker cap with the Route 66 shield.', ['Mesh back, snap closure', 'Embroidered shield', 'One size']],
  ['route66_mug', 'adventures', 'drinkware', 'Route 66 Mug', 1800, 'pod', 6, 'White stoneware with the Route 66 shield.', ['15 oz stoneware', 'Dishwasher safe']],
  // From Ethan's department wall pictures (12-26): prices as printed there
  ['summit_highball', 'summit', 'drinkware', 'Summit Highball Glass', 3200, 'stock', 2, 'A tall highball glass with Mount Everest etched in the base.', ['12 oz', 'Etched mountain base', 'Dishwasher safe']],
  ['travel_cup', 'drinkware', 'drinkware', 'Insulated Travel Coffee Cup', 3600, 'supplier', 6, 'A black insulated cup with the InneRISE sunrise, for the trailhead coffee.', ['16 oz', 'Double-wall stainless', 'Slide lid']],
  ['sunrise_bottle', 'drinkware', 'drinkware', 'Sunrise Mountain Bottle (Stainless)', 3800, 'supplier', 6, 'A navy stainless bottle with the sunrise and mountains.', ['24 oz', 'Double-wall insulated', 'Leak-proof cap']],
  ['straw_bottle', 'drinkware', 'drinkware', 'Insulated Straw Bottle', 4200, 'supplier', 6, 'A forest green insulated bottle with a flip straw lid.', ['32 oz', 'Flip straw lid', 'Carry loop']],
  ['carry_bottle', 'drinkware', 'drinkware', 'Wide Mouth Carry Bottle', 4000, 'supplier', 6, 'A sand-coloured wide mouth bottle with a carry handle.', ['32 oz', 'Wide mouth', 'Carry handle']],
  ['slim_tumbler', 'drinkware', 'drinkware', 'Slim Stainless Tumbler', 3400, 'supplier', 6, 'A slim black tumbler that fits any cup holder.', ['20 oz', 'Double-wall stainless']],
  ['trail_bottle', 'drinkware', 'drinkware', 'Trail Bottle (Lightweight)', 2800, 'supplier', 6, 'A clear lightweight trail bottle with measure marks.', ['32 oz', 'BPA-free', 'Loop cap']],
  ['collapsible_bottle', 'drinkware', 'drinkware', 'Collapsible Adventure Bottle', 2600, 'supplier', 6, 'A sage silicone bottle that folds flat in your pack.', ['20 oz', 'Food-grade silicone', 'Carabiner clip']],
  ['handled_tumbler', 'drinkware', 'drinkware', 'Handled Insulated Tumbler', 4400, 'supplier', 6, 'A big black tumbler with a handle and straw lid.', ['40 oz', 'Double-wall stainless', 'Straw lid']],
  ['pct_patch', 'adventures', 'patches', 'Pacific Crest Trail Patch', 1200, 'stock', 2, 'An embroidered Pacific Crest Trail patch.', ['Embroidered', 'Iron-on backing']],
  ['jmt_patch', 'adventures', 'patches', 'John Muir Trail Patch', 1200, 'stock', 2, 'An embroidered John Muir Trail patch.', ['Embroidered', 'Iron-on backing']],
  ['cdt_patch', 'adventures', 'patches', 'Continental Divide Trail Patch', 1200, 'stock', 2, 'An embroidered Continental Divide Trail patch.', ['Embroidered', 'Iron-on backing']],
  ...[['il', 'Illinois'], ['mo', 'Missouri'], ['ks', 'Kansas'], ['ok', 'Oklahoma'], ['tx', 'Texas'], ['nm', 'New Mexico'], ['az', 'Arizona'], ['ca', 'California']].map(([k, s]) => ['r66_' + k + '_patch', 'adventures', 'patches', `Route 66 ${s} Patch`, 895, 'stock', 2, `An embroidered Route 66 shield patch for ${s}.`, ['Embroidered', 'Iron-on backing']]),
  ...[['goat', 'G.O.A.T.'], ['popcorn', 'Popcorn'], ['flame', 'On Fire'], ['clown', 'Clown'], ['flex', 'Flex'], ['laugh', 'Crying Laughing']].map(([k, s]) => ['smack_' + k, 'emoji', 'patches', `Smack Talk Sticker: ${s}`, 395, 'stock', 2, `A ${s} Smack Talk vinyl sticker.`, ['Vinyl', 'Weatherproof']]),
  ['patch_pack_3', 'originals', 'patches', 'InneRISE Patch Pack (3 Pieces)', 1695, 'stock', 2, 'Three InneRISE embroidered patches in one pack.', ['3 patches', 'Iron-on backing']],
  ['patch_board', 'originals', 'patches', 'Reusable Patch Collector Board', 2495, 'supplier', 6, 'A canvas board to show off the patches you collect.', ['Canvas on wood frame', 'Hook-and-loop patch spots']],
  ['patch_pack_5', 'originals', 'patches', 'InneRISE Patch Pack (5 Pieces)', 2495, 'stock', 2, 'Five InneRISE embroidered patches in one pack.', ['5 patches', 'Iron-on backing']],
  // From Ethan's "InneRISE Adventure Shop Showcase" picture (12-26): prices as printed there (preview prices)
  ['innerise_bottle', 'drinkware', 'drinkware', 'InneRISE Bottle', 4000, 'supplier', 6, 'An olive insulated bottle with the InneRISE mountain mark.', ['32 oz', 'Double-wall stainless', 'Loop cap']],
  ['sunrise_bottle_orange', 'drinkware', 'drinkware', 'Sunrise Bottle', 3600, 'supplier', 6, 'A sunset-orange insulated bottle with the InneRISE sunrise.', ['32 oz', 'Double-wall stainless', 'Loop cap']],
  ['summit_bottle', 'summit', 'drinkware', 'Summit Bottle', 4400, 'supplier', 6, 'A navy insulated bottle with the summit range.', ['32 oz', 'Double-wall stainless', 'Loop cap']],
  ['stainless_bottle', 'drinkware', 'drinkware', 'Stainless Bottle', 3800, 'supplier', 6, 'A brushed stainless bottle with an etched mountain.', ['24 oz', 'Double-wall stainless']],
  ['trail_marker_set_5', 'adventures', 'collectibles', 'Trail Marker Set (5)', 14900, 'print3d', 10, 'Five wooden-look markers for the Appalachian, Pacific Crest, Continental Divide, John Muir and Colorado trails, on one stand.', ['5 markers + stand', 'Multicolor 3D print']],
  ['emoji_cool_hiker', 'emoji', 'collectibles', 'Cool Hiker Emoji', 2400, 'print3d', 7, 'A sunglasses emoji figure on a log base.', ['Multicolor 3D print', '3 in tall']],
  ['emoji_trail_buddy', 'emoji', 'collectibles', 'Trail Buddy Emoji', 2400, 'print3d', 7, 'A little snowcapped mountain buddy on a log base.', ['Multicolor 3D print', '3 in tall']],
  ['emoji_backpacker', 'emoji', 'collectibles', 'Backpacker Emoji', 2400, 'print3d', 7, 'A backpacker emoji with a headlamp and pack.', ['Multicolor 3D print', '3 in tall']],
  ['trail_park_maps', 'adventures', 'art', 'Trail & Park Maps', 1200, 'pod', 5, 'Folded maps of famous trails and parks: Appalachian Trail, Mount Rainier, Yellowstone, Pacific Crest Trail.', ['Folded map', 'Matte paper']],
  ['sticker_set', 'originals', 'patches', 'InneRISE Sticker Set', 1200, 'stock', 2, 'InneRISE vinyl stickers: logo, sunrise, pine, bear and canyon.', ['5 stickers', 'Weatherproof vinyl']],
  ['keychains', 'originals', 'gifts', 'Adventure Keychains', 1600, 'stock', 2, 'Brass trail keychains: compass, mountain, pine and Route 66.', ['Solid brass', 'Split ring']],
  ['route66_sign', 'adventures', 'collectibles', 'Route 66 Shield Sign', 7900, 'print3d', 7, 'A 3D-printed Route 66 highway shield for the wall or shelf.', ['Multicolor 3D print', '8 in tall', 'Wall hanger and stand']],
  ['world_globe', 'gifts', 'gifts', 'Desk Globe', 6800, 'supplier', 6, 'An antique-style desk globe on a brass stand.', ['8 in globe', 'Brass meridian and stand']],
  ['eiffel_mini', 'gifts', 'collectibles', 'Eiffel Tower Miniature', 3600, 'print3d', 7, 'A detailed 3D-printed Eiffel Tower in antique brass.', ['Multicolor 3D print', '6 in tall']],
  ['moai_mini', 'gifts', 'collectibles', 'Moai Miniature', 4500, 'print3d', 7, 'A stone-look 3D-printed Moai from Rapa Nui.', ['Stone-finish 3D print', '6 in tall']],
  ['brass_compass', 'gifts', 'gifts', 'Brass Explorer Compass', 3800, 'supplier', 6, 'A solid brass pocket compass with a hinged lid.', ['Solid brass', '2.5 in', 'Gift box']],
  ['world_postcards', 'gifts', 'art', 'Around the World Postcards', 1200, 'pod', 5, 'Ten postcards of famous places from the InneRISE globe.', ['10 postcards', '4 x 6 in, matte']],
  ['sunrise_cap', 'apparel', 'apparel', 'Sunrise Cap', 2800, 'pod', 6, 'A navy structured cap with the InneRISE sunrise.', ['Structured six-panel', 'Embroidered sunrise', 'Adjustable strap']],
  ['flame_trophy', 'gifts', 'collectibles', 'Flame Trophy', 3900, 'print3d', 8, 'A multicolor 3D-printed flame on a stone base, for the one who never quits.', ['Multicolor 3D print', '7 in tall', 'Blank plate for a name']],
  ['hiker_sign', 'adventures', 'collectibles', 'Hiker Crossing Sign', 2800, 'print3d', 7, 'A miniature yellow hiker-crossing trail sign on a post.', ['Multicolor 3D print', '5 in tall']],
  ['innerise_tumbler', 'drinkware', 'drinkware', 'InneRISE Steel Tumbler', 3600, 'pod', 6, 'A black insulated steel tumbler with the InneRISE mountain mark.', ['20 oz, double-wall steel', 'Keeps cold 24 h, hot 8 h', 'Slide lid']],
  ['innerise_hoodie', 'apparel', 'apparel', 'InneRISE Hoodie', 6200, 'pod', 7, 'An olive midweight hoodie with the InneRISE mountain and "The rise begins within".', ['Midweight fleece', 'Kangaroo pocket', 'Relaxed fit']],
  ['everest_patch', 'summit', 'patches', 'Mount Everest Patch', 1200, 'stock', 2, 'An embroidered Everest shield patch.', ['3 in embroidered patch', 'Iron-on backing']],
  ['at_patch', 'adventures', 'patches', 'Appalachian Trail Patch', 1200, 'stock', 2, 'An embroidered Appalachian Trail shield patch.', ['3 in embroidered patch', 'Iron-on backing']],
  ['world_patch', 'gifts', 'patches', 'Around the World Patch', 1200, 'stock', 2, 'An embroidered round globe patch.', ['3 in embroidered patch', 'Iron-on backing']],
  ['mountain_mug', 'drinkware', 'drinkware', 'Mountain Camp Mug', 1800, 'pod', 6, 'White enamel-look mug with a pine and mountain line.', ['15 oz', 'Dishwasher safe']],
].map(([id, col, type, title, price, make, lead, blurb, details]) => ({ id, col, type, title, tone: '#E4DED3', options: one(id, 'One', price), make, lead, blurb, details,
  art: (o) => miniature({ art: 'mountain-everest', title: title.toUpperCase(), w: o.w }) }));

// Personalized editions: the same pieces with the member's own name, date and achievement. Only in My Achievements.
export const EDITIONS = [
  { id: 'everest_glass_personal', engrave: { x: 50, y: 44, w: 44, color: '#3E4954', prefix: 'Summited ' }, of: 'everest_glass', title: 'Mount Everest Summit Glass, personalized', price_cents: 4200,
    requires: { kind: 'adventure_finish', key: 'climb_everest' }, how: 'Finish the Everest climb.',
    art: (o) => summitGlass({ w: o.w, name: o.name || 'Your name', line2: o.date ? 'SUMMITED ' + upper(fmtDate(o.date)) : 'YOUR SUMMIT DAY' }) },
  { id: 'everest_print_personal', engrave: { x: 50, y: 74, w: 46, color: '#15202B', prefix: 'Summit day ' }, of: 'everest_print', title: 'Everest Route Print, personalized', price_cents: 7900,
    requires: { kind: 'adventure_finish', key: 'climb_everest' }, how: 'Finish the Everest climb.',
    art: (o) => framedMap({ w: o.w, name: o.name || 'Your name', dates: o.date ? 'Summit day ' + fmtDate(o.date) : 'Your summit day', title: 'MOUNT EVEREST', img: 'everest-route.svg', foot: 'Base Camp to the summit · 29,032 ft' }) },
  { id: 'at_print_personal', engrave: { x: 50, y: 74, w: 46, color: '#15202B', prefix: 'Finished ' }, of: 'at_print', title: 'Appalachian Trail Finisher Print', price_cents: 7900,
    requires: { kind: 'adventure_finish', key: 'appalachian_trail' }, how: 'Reach Katahdin on the Appalachian Trail.',
    art: (o) => framedMap({ w: o.w, name: o.name || 'Your name', dates: o.date ? 'Finished ' + fmtDate(o.date) : 'Your finish day' }) },
  { id: 'route66_finisher_patch', of: 'route66_patches', title: 'Route 66 Gold Finisher Patch', price_cents: 1400,
    requires: { kind: 'adventure_finish', key: 'route_66' }, how: 'Reach Santa Monica on Route 66.',
    art: (o) => patch({ state: 'FIN', label: 'ROUTE 66', art: 'adventure-route_66', hue: '#8A6420', w: o.w * 0.7, finisher: true }) },
  { id: 'route66_state_patch', of: 'route66_patches', title: 'Route 66 State Patch', price_cents: 700, perState: true,
    requires: { kind: 'adventure_stop', key_prefix: 'route_66:' }, how: 'Each state unlocks when you reach it on Route 66.',
    art: (o) => { const s = STATES66.find((x) => x[0] === o.state) || STATES66[0]; return patch({ state: s[0], label: upper(s[1]), hue: s[2], w: o.w * 0.7 }); } },
  { id: 'champion_mug', engrave: { x: 47, y: 52, w: 30, color: '#15202B', prefix: 'Won ' }, of: 'sunrise_mug', title: 'Challenge Champion Mug', price_cents: 2400,
    requires: { kind: 'challenge_place', max_place: 1 }, how: 'Win a Challenge.',
    art: (o) => mugStack(['result-winner'], o.w * 0.9) },
];

// A sample member for the preview: finished Everest, 5 Route 66 states, won one Challenge. Labelled on screen.
// Editions shown on Ethan's "Earned by You" picture (12-26), preview prices as printed there.
EDITIONS.push(
  { id: 'everest_model_personal', of: 'everest_topo', title: 'Everest Summit Model, 3D Printed, personalized', price_cents: 7900, requires: { kind: 'adventure_finish', key: 'climb_everest' }, how: 'Finish the Everest climb.', art: (o) => '' },
  { id: 'champion_trophy', of: 'flame_trophy', title: 'Challenge Champion Trophy', price_cents: 14900, requires: { kind: 'challenge_place', max_place: 1 }, how: 'Win a Challenge.', art: (o) => '' },
);
export const DEMO_TROPHIES = [
  { kind: 'adventure_finish', key: 'climb_everest', earned_on: '2026-12-02', details: { title: 'Mount Everest' } },
  ...['Chicago, IL', 'St. Louis, MO', 'Galena, KS', 'Tulsa, OK', 'Amarillo, TX'].map((s, i) => ({ kind: 'adventure_stop', key: 'route_66:' + s, earned_on: ['2026-10-09', '2026-10-21', '2026-10-24', '2026-11-14', '2026-12-03'][i], details: { stop: s } })),
  { kind: 'challenge_place', key: 'demo-challenge', earned_on: '2026-11-30', details: { place: 1, title: 'November steps' } },
];
export const money = (c) => '$' + (c / 100).toFixed(c % 100 ? 2 : 0);
export { fmtDate };

// From Ethan's Apparel wall picture (12-27). PREVIEW prices until Ethan sets them; the server sets the real price at checkout.
const APPAREL_WALL = [
  ['everest_tee', 'apparel', 'apparel', "Everest Tee", 3000, 'pod', 7, "A soft cotton tee with the design on the chest.", ["100% ring-spun cotton", "Screen printed", "Unisex fit"], true],
  ['denali_tee', 'apparel', 'apparel', "Denali Tee", 3000, 'pod', 7, "A soft cotton tee with the design on the chest.", ["100% ring-spun cotton", "Screen printed", "Unisex fit"], true],
  ['k2_tee', 'apparel', 'apparel', "K2 Tee", 3000, 'pod', 7, "A soft cotton tee with the design on the chest.", ["100% ring-spun cotton", "Screen printed", "Unisex fit"], true],
  ['kilimanjaro_tee', 'apparel', 'apparel', "Kilimanjaro Tee", 3000, 'pod', 7, "A soft cotton tee with the design on the chest.", ["100% ring-spun cotton", "Screen printed", "Unisex fit"], true],
  ['pct_tee', 'apparel', 'apparel', "Pacific Crest Trail Tee", 3000, 'pod', 7, "A soft cotton tee with the design on the chest.", ["100% ring-spun cotton", "Screen printed", "Unisex fit"], true],
  ['cdt_tee', 'apparel', 'apparel', "Continental Divide Trail Tee", 3000, 'pod', 7, "A soft cotton tee with the design on the chest.", ["100% ring-spun cotton", "Screen printed", "Unisex fit"], true],
  ['atw_tee', 'apparel', 'apparel', "Around the World Tee", 3000, 'pod', 7, "A soft cotton tee with the design on the chest.", ["100% ring-spun cotton", "Screen printed", "Unisex fit"], true],
  ['compass_tee', 'apparel', 'apparel', "Compass Rose Tee", 3000, 'pod', 7, "A soft cotton tee with the design on the chest.", ["100% ring-spun cotton", "Screen printed", "Unisex fit"], true],
  ['forest_tee', 'apparel', 'apparel', "Pine Forest Tee", 3000, 'pod', 7, "A soft cotton tee with the design on the chest.", ["100% ring-spun cotton", "Screen printed", "Unisex fit"], true],
  ['hiker_sign_tee', 'apparel', 'apparel', "Hiker Crossing Tee", 3000, 'pod', 7, "A soft cotton tee with the design on the chest.", ["100% ring-spun cotton", "Screen printed", "Unisex fit"], true],
  ['hiker_tee', 'apparel', 'apparel', "Summit Hiker Tee", 3000, 'pod', 7, "A soft cotton tee with the design on the chest.", ["100% ring-spun cotton", "Screen printed", "Unisex fit"], true],
  ['route66_hoodie', 'apparel', 'apparel', "Route 66 Hoodie", 6200, 'pod', 7, "A midweight fleece hoodie with the design across the chest.", ["80/20 cotton-poly fleece", "Kangaroo pocket", "Unisex fit"], true],
  ['trail_hoodie', 'apparel', 'apparel', "Trail Hoodie", 6200, 'pod', 7, "A midweight fleece hoodie with the design across the chest.", ["80/20 cotton-poly fleece", "Kangaroo pocket", "Unisex fit"], true],
  ['ridge_hoodie', 'apparel', 'apparel', "Mountain Ridge Hoodie", 6200, 'pod', 7, "A midweight fleece hoodie with the design across the chest.", ["80/20 cotton-poly fleece", "Kangaroo pocket", "Unisex fit"], true],
  ['pines_hoodie', 'apparel', 'apparel', "Three Pines Hoodie", 6200, 'pod', 7, "A midweight fleece hoodie with the design across the chest.", ["80/20 cotton-poly fleece", "Kangaroo pocket", "Unisex fit"], true],
  ['alpine_hoodie', 'apparel', 'apparel', "Alpine Hoodie", 6200, 'pod', 7, "A midweight fleece hoodie with the design across the chest.", ["80/20 cotton-poly fleece", "Kangaroo pocket", "Unisex fit"], true],
  ['mountain_cap', 'apparel', 'apparel', "Mountain Cap", 2800, 'pod', 7, "A structured cap with the design embroidered on the front.", ["Embroidered front", "Adjustable back", "One size"], false],
  ['pines_cap', 'apparel', 'apparel', "Pine Trees Cap", 2800, 'pod', 7, "A structured cap with the design embroidered on the front.", ["Embroidered front", "Adjustable back", "One size"], false],
  ['compass_cap', 'apparel', 'apparel', "Compass Cap", 2800, 'pod', 7, "A structured cap with the design embroidered on the front.", ["Embroidered front", "Adjustable back", "One size"], false],
  ['mountain_trucker', 'apparel', 'apparel', "Mountain Trucker Cap", 2800, 'pod', 7, "A structured cap with the design embroidered on the front.", ["Embroidered front", "Adjustable back", "One size"], false],
  ['pines_cap_blue', 'apparel', 'apparel', "Blue Pines Cap", 2800, 'pod', 7, "A structured cap with the design embroidered on the front.", ["Embroidered front", "Adjustable back", "One size"], false],
  ['world_cap', 'apparel', 'apparel', "Around the World Cap", 2800, 'pod', 7, "A structured cap with the design embroidered on the front.", ["Embroidered front", "Adjustable back", "One size"], false],
  ['softshell_jacket', 'apparel', 'apparel', "InneRISE Softshell Jacket", 11900, 'pod', 7, "An outdoor jacket with the InneRISE mountain on the chest.", ["Embroidered mountain", "Zip pockets", "Unisex fit"], true],
  ['puffer_jacket', 'apparel', 'apparel', "InneRISE Puffer Jacket", 13900, 'pod', 7, "An outdoor jacket with the InneRISE mountain on the chest.", ["Embroidered mountain", "Zip pockets", "Unisex fit"], true],
  ['rain_jacket', 'apparel', 'apparel', "InneRISE Rain Jacket", 10900, 'pod', 7, "An outdoor jacket with the InneRISE mountain on the chest.", ["Embroidered mountain", "Zip pockets", "Unisex fit"], true],
  ['joggers_gray', 'apparel', 'apparel', "Trail Joggers, Heather Gray", 4800, 'pod', 7, "Soft fleece joggers with cuffed ankles and a drawstring waist.", ["Cotton-poly fleece", "Side pockets", "Unisex fit"], true],
  ['joggers_black', 'apparel', 'apparel', "Trail Joggers, Black", 4800, 'pod', 7, "Soft fleece joggers with cuffed ankles and a drawstring waist.", ["Cotton-poly fleece", "Side pockets", "Unisex fit"], true],
  ['joggers_olive', 'apparel', 'apparel', "Trail Joggers, Olive", 4800, 'pod', 7, "Soft fleece joggers with cuffed ankles and a drawstring waist.", ["Cotton-poly fleece", "Side pockets", "Unisex fit"], true],
  ['joggers_navy', 'apparel', 'apparel', "Trail Joggers, Navy", 4800, 'pod', 7, "Soft fleece joggers with cuffed ankles and a drawstring waist.", ["Cotton-poly fleece", "Side pockets", "Unisex fit"], true],
].map(([id, col, type, title, price, make, lead, blurb, details, sizedOpt]) => ({ id, col, type, title, tone: '#E4DED3', options: sizedOpt ? sized(id, price, 400) : one(id, 'One size', price), make, lead, blurb, details,
  art: (o) => miniature({ art: 'mountain-everest', title: title.toUpperCase(), w: o.w }) }));
PRODUCTS.push(...COLLECTIBLES, ...WALL_ITEMS, ...APPAREL_WALL);
for (const p of PRODUCTS) { if (!p.make) { const m = MAKE_OF[p.id] || ['pod', 7]; p.make = m[0]; p.lead = m[1]; } p.avail ||= p.make === 'stock' ? 'in_stock' : 'made_to_order'; }
