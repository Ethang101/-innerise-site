// Earned by You trophy room (Ethan 12-26 17:11Z "Expanded Earned By You Trophy Room" picture, 17:12Z: shelves must grow
// as members earn). The page is built from pieces cut from his picture (room, shelf, sign, each item), placed per member:
//   earned + not ordered yet  -> "Unlocked · Ready to order"
//   earned + ordered          -> its own collection shelf, marked Collected
//   not earned yet            -> "Your next adventures", with a live bar when the member's account has progress for it
// Prices are the preview prices printed in his picture. Final prices are his call.
const SEVEN = ['climb_everest', 'climb_aconcagua', 'climb_denali', 'climb_kilimanjaro', 'climb_elbrus', 'climb_vinson', 'climb_puncak_jaya'];

// h = display height on the shelf, relative to a 1.0 row. sec = the collection shelf it lives on once collected.
export const ROOM_ITEMS = [
  { id: 'everest_glass_personal', img: 'everest_glass', title: 'Mount Everest Summit Glass, personalized', price_cents: 4200, sec: 'summit', h: 0.95, goal: 'Everest', requires: { kind: 'adventure_finish', key: 'climb_everest' }, prog: 'climb_everest' },
  { id: 'everest_model_personal', img: 'everest_model', title: 'Everest Summit Model, 3D Printed, personalized', price_cents: 7900, sec: 'summit', h: 0.8, goal: 'Everest', requires: { kind: 'adventure_finish', key: 'climb_everest' }, prog: 'climb_everest' },
  { id: 'everest_print_personal', img: 'everest_print', title: 'Everest Route Print, personalized', price_cents: 7900, sec: 'trail', h: 1.0, goal: 'Everest', requires: { kind: 'adventure_finish', key: 'climb_everest' }, prog: 'climb_everest' },
  { id: 'k2_sculpture', img: 'k2_sculpture', title: 'K2 Terrain Sculpture, personalized', price_cents: 8900, sec: 'summit', h: 0.95, goal: 'K2', requires: { kind: 'adventure_finish', key: 'climb_k2' }, prog: 'climb_k2' },
  { id: 'denali_sculpture', img: 'denali_sculpture', title: 'Denali Terrain Sculpture, personalized', price_cents: 8900, sec: 'summit', h: 0.75, goal: 'Denali', requires: { kind: 'adventure_finish', key: 'climb_denali' }, prog: 'climb_denali' },
  { id: 'kili_sculpture', img: 'kili_sculpture', title: 'Kilimanjaro Terrain Sculpture, personalized', price_cents: 8900, sec: 'summit', h: 0.75, goal: 'Kilimanjaro', requires: { kind: 'adventure_finish', key: 'climb_kilimanjaro' }, prog: 'climb_kilimanjaro' },
  { id: 'aconcagua_model', img: 'aconcagua_model', title: 'Aconcagua Terrain Model', price_cents: 7900, sec: 'summit', h: 0.7, goal: 'Aconcagua', requires: { kind: 'adventure_finish', key: 'climb_aconcagua' }, prog: 'climb_aconcagua' },
  { id: 'vinson_model', img: 'vinson_model', title: 'Vinson Terrain Model', price_cents: 7900, sec: 'summit', h: 0.7, goal: 'Vinson', requires: { kind: 'adventure_finish', key: 'climb_vinson' }, prog: 'climb_vinson' },
  { id: 'elbrus_model', img: 'elbrus_model', title: 'Elbrus Terrain Model', price_cents: 7900, sec: 'summit', h: 0.65, goal: 'Elbrus', requires: { kind: 'adventure_finish', key: 'climb_elbrus' }, prog: 'climb_elbrus' },
  { id: 'seven_summits_base', img: 'seven_base', title: 'Seven Summits Base', price_cents: 24900, sec: 'summit', h: 0.7, goal: 'all Seven Summits', requires: { kind: 'adventure_finish_all', keys: SEVEN }, prog: 'seven_summits' },
  { id: 'seven_summits_collection', img: 'seven_collection', title: 'Seven Summits Collection', price_cents: 34900, sec: 'summit', h: 0.5, goal: 'all Seven Summits', requires: { kind: 'adventure_finish_all', keys: SEVEN }, prog: 'seven_summits' },
  { id: 'at_milestone_set', img: 'at_milestones', title: 'Appalachian Trail Milestone Set', price_cents: 12900, sec: 'trail', h: 0.95, wide: 2, goal: 'the Appalachian Trail', requires: { kind: 'adventure_finish', key: 'appalachian_trail' }, prog: 'appalachian_trail' },
  { id: 'at_print_personal', img: 'at_finisher_print', title: 'Appalachian Trail Finisher Print', price_cents: 4900, sec: 'trail', h: 1.0, goal: 'the Appalachian Trail', verb: 'Reach Katahdin', requires: { kind: 'adventure_finish', key: 'appalachian_trail' }, prog: 'appalachian_trail' },
  { id: 'route66_state_patch', img: 'r66_state_patch', title: 'Route 66 State Patch', price_cents: 700, sec: 'trail', h: 0.8, goal: 'a Route 66 state', verb: 'Reach a Route 66 state', requires: { kind: 'adventure_stop', key_prefix: 'route_66:' }, prog: 'route_66', perState: true },
  { id: 'route66_finisher_patch', img: 'r66_finisher_patch', title: 'Route 66 Finisher Patch', price_cents: 1400, sec: 'trail', h: 0.6, goal: 'Route 66', requires: { kind: 'adventure_finish', key: 'route_66' }, prog: 'route_66' },
  { id: 'route66_finisher_plaque', img: 'r66_finisher', title: 'Route 66 Finisher', price_cents: 14900, sec: 'trail', h: 0.8, goal: 'Route 66', requires: { kind: 'adventure_finish', key: 'route_66' }, prog: 'route_66' },
  // Featured lifetime collectible (Ethan 12-26 17:23Z): its own display under the header, never on the shelves.
  { id: 'atw_trophy', img: 'atw_globe', featured: true, title: 'Around the World Finisher’s Globe, personalized', price_cents: 39900, sec: 'trail', h: 1, goal: 'Around the World', verb: 'Complete Around the World', requires: { kind: 'adventure_finish', key: 'around_the_world' }, prog: 'around_the_world' },
  { id: 'champion_trophy', img: 'champion_trophy', title: 'Challenge Champion Trophy', price_cents: 14900, sec: 'challenge', h: 0.95, goal: 'a Challenge', verb: 'Win a Challenge', requires: { kind: 'challenge_place', max_place: 1 } },
  { id: 'champion_mug', img: 'champion_mug', title: 'Challenge Champion Mug', price_cents: 2400, sec: 'challenge', h: 0.8, goal: 'a Challenge', verb: 'Win a Challenge', requires: { kind: 'challenge_place', max_place: 1 } },
  { id: 'goat_champion', img: 'goat_champion', title: 'Challenge Goat Champion', price_cents: 19900, sec: 'challenge', h: 1.0, goal: 'a Challenge', verb: 'Win a Challenge', requires: { kind: 'challenge_place', max_place: 1 } },
  { id: 'summit_medal', img: 'summit_medal', title: 'Summit Challenge Medal', price_cents: 3900, sec: 'challenge', h: 1.0, goal: 'a Challenge', verb: 'Finish a Challenge', requires: { kind: 'challenge_place' } },
  { id: 'triple_medal', img: 'triple_medal', title: 'Triple Peaks Medal', price_cents: 3900, sec: 'challenge', h: 0.95, goal: 'a Challenge', verb: 'Finish 3 Challenges', requires: { kind: 'challenge_place', count: 3 } },
  { id: 'expedition_medal', img: 'expedition_medal', title: 'Expedition Challenge Medal', price_cents: 3900, sec: 'challenge', h: 0.85, goal: 'a Challenge', verb: 'Finish 5 Challenges', requires: { kind: 'challenge_place', count: 5 } },
  { id: 'global_medal', img: 'global_medal', title: 'Global Hiker Medal', price_cents: 3900, sec: 'challenge', h: 1.0, goal: 'a Challenge', verb: 'Finish 10 Challenges', requires: { kind: 'challenge_place', count: 10 } },
];

export const ROOM_SECTIONS = [
  ['unlocked', 'Unlocked · Ready to order'], ['next', 'Your next adventures'],
  ['summit', 'Summit Collection'], ['trail', 'Trail Milestones'], ['challenge', 'Challenge Collection']];

// Preview members. ?demo = a big earner (like the picture), ?demo&member=new = someone who just joined.
const t = (key, d, extra = {}) => ({ kind: 'adventure_finish', key, earned_on: d, details: {}, ...extra });
const wins = (n, first) => Array.from({ length: n }, (_, i) => ({ kind: 'challenge_place', key: 'c' + i, earned_on: '2026-1' + (i % 2) + '-0' + (i % 9 + 1), details: { place: i === 0 && first ? 1 : 3 } }));
export const DEMO_ROOM = {
  big: {
    trophies: [t('climb_everest', '2026-12-02'), t('climb_k2', '2026-11-12'), t('climb_kilimanjaro', '2026-10-30'), t('appalachian_trail', '2026-10-14'),
      { kind: 'adventure_stop', key: 'route_66:Amarillo, TX', earned_on: '2026-12-03', details: { stop: 'Amarillo, TX' } }, ...wins(6, true)],
    collected: ['k2_sculpture', 'kili_sculpture', 'at_milestone_set', 'at_print_personal', 'summit_medal', 'triple_medal', 'expedition_medal', 'goat_champion'],
    progress: { climb_denali: { done: 12860, total: 20310, unit: 'ft' }, route_66: { done: 1448, total: 2448, unit: 'mi' }, climb_aconcagua: { done: 0, total: 22838, unit: 'ft' },
      climb_vinson: { done: 0, total: 16050, unit: 'ft' }, climb_elbrus: { done: 0, total: 18510, unit: 'ft' }, around_the_world: { done: 9562, total: 24901, unit: 'mi' } },
  },
  new: { trophies: [], collected: [], progress: { climb_kilimanjaro: { done: 2140, total: 19341, unit: 'ft' }, appalachian_trail: { done: 37, total: 2197, unit: 'mi' } } },
};
export const SEVEN_SUMMITS = SEVEN;
