# The Global Treasure Hunt — TEST (branch treasure-hunt-2026-12-22 only)

A test of the monthly treasure hunt on the website globe. Not for publishing: it lives only on this branch and its preview.

Play: `/me/globe/hunt/?player=ethan` (or `michelle`, `jules`; any short lowercase id works). The test player switch and
"Start over" are in the expedition panel (tap the title at the top).

## Files
- `index.html`, `before.js`, `hunt.js`, `hunt.css` — the page. It loads the shared `../globe.js` unchanged; the live globe page is not touched.
  `before.js` keeps the hunt from changing the globe page's saved route and view (`innerise.globe.*` in this browser).
- `models/*.glb` — the landmark and treasure objects (cabin, wreck, arch, chest, compass, bottle), modelled in code by
  `models/make-models.py` (numpy only; vertex colours, no pictures). Made for InneRISE, free to use (CC0).
- `/functions/api/hunt/` — the server (Cloudflare Pages Function): `[[path]].js` (assigns, checks, signs), `library.js`
  (themes, riddles, hints, facts, artifacts), `solutions.js` (regions, landmark spots, treasure kinds).

## How it is fair
- The server picks each player's three destinations (one easier, one middle, one harder) and where everything hides,
  from a keyed hash of the player and the month: no two players need share a combination, and nothing is made per person.
- The page only ever gets the step the player is on. The region's centre comes only after "It's here" lands inside it;
  the landmark only when the camera is low and close to it; the treasures only after the landmark is found, and only
  close to it. Which treasure is real is never sent: the server checks the pick.
- Wrong tries are limited (3 region guesses, 2 treasure picks), then a pause; after a pause the treasure is hidden
  again in another direction. A found treasure cannot be credited twice. Shared text says what was achieved, never where.

## Test limits (must change before real use)
- This repository is public: `library.js`, `solutions.js` and the fallback signing key are readable on GitHub.
  Real version: solutions and progress in Supabase tables only the server reads; the signing key as a Cloudflare secret (HUNT_KEY).
- No server storage: progress travels in a signed token kept in the browser. An older token can be sent again, so the
  wrong-try limit can be dodged by someone who copies tokens, and progress does not follow the player to another device.
  Real version: one row per player and month in Supabase (stage, tries, pause, finds), read and written only by the function.
- The globe's own picture outside the Wonders is NASA Blue Marble (about 1 km a pixel) on smooth ground. Close up, the ground
  round each landmark is drawn from noise over the globe's own colour there. Real photo tiles and heights for each hunt spot
  (as the Wonders have) would need an upload to the globe's storage.
- The pages.dev preview serves the repository root as the site, so anything under `/functions/` may also be readable
  as a plain file there. Real version: solutions out of this repository altogether.

## Checked on a Mac in headless Chrome (Dec 21, 2026)
Same views on this page and on the plain globe page; frame = time to draw one frame (half the frames are faster).
- 1440 x 900: whole globe 2.4 ms (plain 3.2), 260 km up 2.4 ms (plain 4.4); at a landmark 4.2 ms, close at the treasure 5.6 ms.
  Graphics memory 175–310 MB (plain 185–335 MB); page memory 51–75 MB (plain 51–71 MB).
- 393 x 852 phone size with ?light: whole globe 2.6 ms (plain 3.7), 260 km up 2.3 ms (plain 2.8); close at the treasure 5.0 ms.
  Graphics memory 190–224 MB (plain 200–229 MB); page memory 42–58 MB (plain 45–50 MB).
- Close up there are 6–7 objects, 4,400–7,700 triangles, 0.6 MB of shapes, no pictures. A real phone will be slower than this Mac.
