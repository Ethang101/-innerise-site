// The Global Treasure Hunt (TEST) — where everything is hidden. Never sent to a player before they have found it.
// TEST ONLY: in a public repository anyone can read this file on GitHub. The real version must keep it in the database
// (a Supabase table only the server can read) or in a Cloudflare secret, never in the website's code.
//
// region: the area the riddle leads to (centre and radius in metres) — "It's here" must land inside it.
// sites:  possible spots for the exclusive landmark (each player gets one, chosen by the server). Checked against the
//         rendered InneRISE globe (0.15) from 40 km and 10 km up: every spot is on land (or ice) in the globe's own picture.
// ground: how the ground right round the landmark is drawn (to match the globe's own photo there).
// treasure: which object hides there; decoys of the same kind lie around the landmark in other directions.
export const SOLUTIONS = {
  jokulsarlon: { region: [-16.20, 64.05, 40e3], treasure: 'compass', sites: [
    { ground: 'blacksand', kind: 'cabin', at: [-16.150, 64.066], where: 'On the sand plain east of the lagoon, between the turquoise water and the sea.' },
    { ground: 'blacksand', kind: 'wreck', at: [-16.233, 64.032], where: 'On the black-sand shore west of the lagoon’s mouth, close to the sea.' } ] },
  baikal: { region: [107.40, 53.20, 60e3], treasure: 'bottle', sites: [
    { ground: 'steppe', kind: 'arch', at: [107.754, 53.373], where: 'Near the island’s northern tip, where it narrows into the open lake.' },
    { ground: 'steppe', kind: 'cabin', at: [107.351, 53.179], where: 'On the island’s north-west shore, about halfway along it.' } ] },
  shiretoko: { region: [145.10, 44.10, 50e3], treasure: 'chest', sites: [
    { ground: 'forest', kind: 'cabin', at: [145.104, 44.105], where: 'In the forest on the peninsula’s north-west side, a little above the coast.' },
    { ground: 'forest', kind: 'arch', at: [145.172, 44.033], where: 'In the forest on the peninsula’s south-east side, above the strait.' } ] },
  sognefjord: { region: [6.70, 61.25, 50e3], treasure: 'bottle', sites: [
    { ground: 'meadow', kind: 'cabin', at: [6.770, 61.430], where: 'At the head of the northern arm, on the valley floor where the fjord ends below the ice.' },
    { ground: 'meadow', kind: 'arch', at: [6.512, 61.203], where: 'On the west shore, right where the northern arm leaves the main fjord.' } ] },
  peritomoreno: { region: [-73.00, -50.47, 45e3], treasure: 'compass', sites: [
    { ground: 'snowrock', kind: 'cabin', at: [-72.985, -50.456], where: 'On the mountain peninsula the ice front touches, near its western end.' },
    { ground: 'steppe', kind: 'arch', at: [-72.829, -50.495], where: 'On the brown shore east of the southern arm, the arm the ice dams.' } ] },
  aletsch: { region: [8.05, 46.48, 35e3], treasure: 'chest', sites: [
    { ground: 'snowrock', kind: 'cabin', at: [8.0992, 46.4925], where: 'On the east side of the great ice stream, where it starts to bend south.' },
    { ground: 'snowrock', kind: 'arch', at: [8.055, 46.500], where: 'Out on the ice, in the wide square where the ice streams meet.' } ] },
  ilulissat: { region: [-50.60, 69.17, 60e3], treasure: 'bottle', sites: [
    { ground: 'tundra', kind: 'cabin', at: [-51.073, 69.2116], where: 'On the rocky land just north of the icefjord’s mouth, above the stranded icebergs.' },
    { ground: 'tundra', kind: 'wreck', at: [-51.073, 69.108], where: 'On the land south of the icefjord, near where it opens into the bay.' } ] },
  svalbard: { region: [15.60, 78.22, 60e3], treasure: 'chest', sites: [
    { ground: 'tundra', kind: 'cabin', at: [15.850, 78.190], where: 'In the wide brown valley that runs south-east, inland from the town.' },
    { ground: 'tundra', kind: 'wreck', at: [15.720, 78.250], where: 'On the far shore of the small side fjord the town looks out across.' } ] },
};
