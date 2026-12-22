// The Global Treasure Hunt (TEST) — the reusable library: monthly themes, destinations, riddles, hints, facts, artifacts.
// Everything here is safe to show once a player has reached that step. Where things are hidden lives in solutions.js.
// TEST ONLY: this repository is public, so both files can be read on GitHub. The real version keeps the library and
// the solutions in the database (or a Cloudflare secret) and never in the website's code.

export const CONFIG = {
  month: '2027-01',                       // the expedition this test plays (January = Frozen Frontiers)
  hintAfter: [0, 60, 180, 360, 600],      // seconds after a mystery opens when hint 1, 2, 3... unlock (the real version: hours or days)
  regionTries: 3,                         // wrong "It's here" guesses before a pause
  treasureTries: 2,                       // wrong treasure picks before a pause; after a pause the treasure is hidden again elsewhere
  pauseSeconds: 120,                      // the pause after too many wrong tries (test: 2 minutes)
  regionMaxHeight: 900e3,                 // "It's here" only counts when you are this close (metres above the ground)
  landmarkSeeHeight: 12e3,                // the landmark shows when you are this low ...
  landmarkSeeRadius: 3000,                //  ... and the middle of the screen is this close to it (metres)
  treasureSeeHeight: 3000,                // the treasures show when you are this low and close to the landmark
  treasureSeeRadius: 2500,
};

// Ethan's themes, one per month (configurable; only January is built in this test)
export const THEMES = {
  '01': { name: 'Frozen Frontiers', line: 'Ice, fjords and the edges of the map' },
  '02': { name: 'Hearts of Stone', line: 'Ancient stones and the people who raised them' },
  '03': { name: 'Rivers of Life', line: 'Follow the water to the sea' },
  '04': { name: 'Islands Apart', line: 'Lonely shores and hidden harbours' },
  '05': { name: 'Bloom Season', line: 'Valleys in flower' },
  '06': { name: 'Midnight Sun', line: 'Where the summer sun never sets' },
  '07': { name: 'Lost Cities', line: 'Ruins the jungle and sand kept' },
  '08': { name: 'Desert Crossings', line: 'Dunes, oases and caravan roads' },
  '09': { name: 'Mountain Passes', line: 'High roads between the peaks' },
  '10': { name: 'Ocean Wanderers', line: 'Capes, straits and lighthouses' },
  '11': { name: 'Trails of the Ancients', line: 'Pilgrim roads and old paths' },
  '12': { name: 'The Golden Expedition', line: 'The year’s finest finds' },
};

// The January library. tier: 1 easier, 2 middle, 3 harder (every expedition gets one of each, easier first).
// hints: geographic, cultural or historical, regional, then the specific visual one.
export const DESTINATIONS = {
  jokulsarlon: {
    tier: 1, name: 'Jökulsárlón', place: 'Vatnajökull National Park, Iceland', country: 'Iceland', ground: 'blacksand',
    riddle: 'A lake not yet a century old fills with ice older than any kingdom. It reaches the sea through a channel so short a single bridge crosses it, and the ice that escapes rests on black sand like scattered jewels.',
    hints: [
      'Look for a volcanic island just below the Arctic Circle, between Greenland and Norway.',
      'The lagoon only began to form in the 1930s, as the glacier above it pulled back from the coast.',
      'Follow the south coast to the foot of Europe’s largest ice cap by volume.',
      'From high above, a small turquoise patch sits between the white ice and the blue sea.',
    ],
    fact: 'Jökulsárlón is Iceland’s deepest lake, more than 200 metres at its deepest, and it has more than doubled in size since the 1970s as the glacier Breiðamerkurjökull melts back.',
    artifact: 'Ice-polished brass compass',
  },
  baikal: {
    tier: 1, name: 'Olkhon Island, Lake Baikal', place: 'Irkutsk Oblast, Siberia, Russia', country: 'Russia', ground: 'steppe',
    riddle: 'The deepest and oldest lake on Earth freezes so clear in winter that you can look down through the ice. Find the largest island in it, where a rock with two peaks was sacred to the people of the steppe.',
    hints: [
      'Search southern Siberia, north of Mongolia.',
      'The lake is about 25 million years old and holds roughly a fifth of the world’s unfrozen fresh surface water.',
      'The island lies along the lake’s western shore, close to the land.',
      'From high above, a long tan island lies close to a forested shore, with deep blue water on its eastern side.',
    ],
    fact: 'Lake Baikal is more than 1,600 metres deep, the deepest lake in the world, and Olkhon is its largest island, about 70 kilometres long.',
    artifact: 'Shaman’s bronze mirror',
  },
  shiretoko: {
    tier: 1, name: 'Shiretoko Peninsula', place: 'Hokkaido, Japan', country: 'Japan', ground: 'snowforest',
    riddle: 'Its name in the Ainu language is said to mean “the end of the earth.” Each winter the sea ice drifts down to its shores, the farthest south that sea ice reaches in the Northern Hemisphere.',
    hints: [
      'Search the north-east corner of Japan’s northernmost main island.',
      'It became a UNESCO World Heritage Site in 2005, for the way sea, ice, forest and bears meet.',
      'A narrow peninsula points north-east, into the Sea of Okhotsk, towards the Kuril Islands.',
      'From high above, a long green finger of land with a sharp ridge down its middle.',
    ],
    fact: 'Shiretoko’s drift ice comes from the Amur River’s fresh water freezing on the Sea of Okhotsk, and it carries the nutrients that feed the peninsula’s salmon, eagles and brown bears.',
    artifact: 'Drift-ice lantern',
  },
  sognefjord: {
    tier: 2, name: 'Fjærland, Sognefjord', place: 'Vestland, Norway', country: 'Norway', ground: 'snowrock',
    riddle: 'The king of the fjords runs more than 200 kilometres inland and more than a kilometre deep. Follow it to the arm where a glacier village keeps second-hand books in its old houses.',
    hints: [
      'Search the west coast of Norway, north of Bergen.',
      'The village became a “book town” in the 1990s, with shelves in barns, ferry waiting rooms and old shops.',
      'Take the main fjord east, then turn north up a long side arm that ends under Mainland Europe’s largest glacier.',
      'From high above, a thin blue line runs north off the main fjord and stops at the white ice.',
    ],
    fact: 'Sognefjord is Norway’s longest and deepest fjord, about 205 kilometres long and 1,308 metres deep. Fjærlandsfjord reaches north from it to the foot of Jostedalsbreen.',
    artifact: 'Fjord pilot’s spyglass',
  },
  peritomoreno: {
    tier: 2, name: 'Perito Moreno Glacier', place: 'Los Glaciares National Park, Argentina', country: 'Argentina', ground: 'steppe',
    riddle: 'A wall of ice as tall as a twenty-storey building pushes across a lake until it touches the land and dams the water behind it. Every few years the water wins, and the ice bridge falls.',
    hints: [
      'Search the far south of South America, on the Argentine side of the Andes.',
      'The glacier is named after Francisco Moreno, the explorer who defended Argentina’s claim to this region.',
      'Find the largest lake in Argentina, fed by the Southern Patagonian Ice Field.',
      'From high above, a white tongue of ice reaches a blue lake and nearly cuts off one of its southern arms.',
    ],
    fact: 'Perito Moreno’s front is about 5 kilometres wide and some 70 metres above the water. When it reaches the Magallanes Peninsula it dams Brazo Rico, which rises until the water breaks through.',
    artifact: 'Explorer’s field compass',
  },
  aletsch: {
    tier: 2, name: 'Great Aletsch Glacier', place: 'Bernese Alps, Valais, Switzerland', country: 'Switzerland', ground: 'snowrock',
    riddle: 'Four rivers of ice meet in a wide frozen square and flow on as one, the longest glacier in the Alps. A railway climbs inside a mountain to a station above it, the highest in Europe.',
    hints: [
      'Search the middle of the Alps, south of Bern.',
      'Jungfrau, Aletsch and Bietschhorn were the first area of the Alps listed as a UNESCO World Heritage Site, in 2001.',
      'Look south of the Jungfrau, where the ice curves down towards the Rhône valley.',
      'From high above, a long white band bends south through dark mountains.',
    ],
    fact: 'The Great Aletsch Glacier is about 20 kilometres long, and at Konkordiaplatz, where its four ice streams meet, the ice is around 900 metres thick.',
    artifact: 'Alpine guide’s ice axe head',
  },
  ilulissat: {
    tier: 3, name: 'Ilulissat Icefjord', place: 'Disko Bay, Greenland', country: 'Greenland', ground: 'tundra',
    riddle: 'One of the fastest glaciers on Earth pours ice into a long fjord, and the largest icebergs run aground on a bank at its mouth before they are set free into a bay. Some say the iceberg that sank a famous liner began here.',
    hints: [
      'Search the west coast of the world’s largest island.',
      'The town’s name means “icebergs” in Greenlandic; the icefjord became a UNESCO World Heritage Site in 2004.',
      'Find Disko Bay, north of the Arctic Circle, then the fjord that runs straight in from the ice sheet.',
      'From high above, a long white channel crosses brown land from the ice sheet to the sea.',
    ],
    fact: 'Sermeq Kujalleq, the glacier at the head of Ilulissat Icefjord, is one of the fastest and most active on Earth, and it has been studied for more than 250 years.',
    artifact: 'Whaler’s scrimshaw compass',
  },
  svalbard: {
    tier: 3, name: 'Isfjorden, Svalbard', place: 'Spitsbergen, Svalbard, Norway', country: 'Norway', ground: 'tundra',
    riddle: 'In the northernmost town with more than a thousand people, the sun stays below the horizon for months. Into a mountain nearby, the world’s seeds are kept in a vault, a back-up for every farm on Earth.',
    hints: [
      'Search the Arctic Ocean, about halfway between mainland Norway and the North Pole.',
      'The vault opened in 2008 and holds more than a million seed samples from almost every country.',
      'Find the largest island of the archipelago and the wide fjord that cuts into its west coast.',
      'From high above, a broad blue fjord with a side valley running south-east from its southern shore.',
    ],
    fact: 'Longyearbyen lies at about 78 degrees north. Its polar night lasts from late October to mid-February, and the Svalbard Global Seed Vault is dug into the mountain beside the airport.',
    artifact: 'Polar explorer’s pocket sextant',
  },
};

// What each landmark and treasure is called on screen
export const KINDS = {
  cabin: { name: 'an abandoned trapper’s cabin', clue: 'Smoke still rises from the chimney. Follow the way the wind carries it: something was left behind about a hundred paces down the wind.' },
  wreck: { name: 'an old wreck, half buried', clue: 'Its bow still points the way the last crew walked. Follow the bow: something was hidden about a hundred paces on.' },
  arch: { name: 'a stone arch', clue: 'Look straight through the arch, the way its opening faces. Something lies beyond it, about a hundred paces on.' },
  chest: { name: 'an iron-bound chest' },
  compass: { name: 'a broken compass on a flat stone' },
  bottle: { name: 'a cairn with a message bottle' },
};
