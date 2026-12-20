# The globe's page for the website

`index.html` (start here), `globe.js` (a copy of `../web/globe.js`; change that one and copy it again), `globe.css`, `site.css`.
Everything else, Cesium included, comes from `GLOBE_DATA`, which must be on the same site as the page (the private bucket behind a members-only path).
Keep the folder's paths, the content types from the bucket, and byte ranges.

The page's security policy needs `'unsafe-eval'`, `blob:` scripts and `blob:` workers for Cesium (see the meta line in `index.html`); a stricter header from the site would stop it.

## The race
The page asks `/api/globe-race` (or `window.GLOBE_RACE_LOADER`, an async function set before the first script). 404 or `null` = no race: a sentence, no globe files loaded.

    { "route": "classic | around_the_equator | world_capitals | wonders_of_the_world | seven_continents",
      "start":  { "lat": 41.8781, "lon": -87.6298, "name": "Chicago, Illinois" },   // the server's saved start
      "metres": 1234567,                                                            // the one verified total
      "spans":  { "kinds": "wcp", "to_m": [1000, 5000, 9000] },                     // w on foot, c bike, p water; may be left out
      "others": [ { "name": "Sam", "slot": 1, "metres": 400000 } ],                 // the others in the same race; may be left out
      "units":  "mi" }                                                              // or "km"
