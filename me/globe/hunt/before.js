// The Global Treasure Hunt (TEST). Runs before the shared globe.js, which stays exactly as the live globe page uses it.
// 1. The hunt keeps the globe's own saved route and view (innerise.globe.*) out of reach, so playing never changes where the Around the World page opens.
{ const S = Storage.prototype, get = S.getItem, set = S.setItem; S.getItem = function (k) { return String(k).startsWith('innerise.globe.') ? null : get.call(this, k); }; S.setItem = function (k, v) { if (!String(k).startsWith('innerise.globe.')) set.call(this, k, v); }; }
// 2. The globe starts on the plain Classic loop (no stops to tap), its journey drawing hidden by hunt.js; the hunt page owns everything else on screen.
//    (No ?light is added: on the globe page ?light also means the lighter phone files. Daylight is already the globe's default.)
{ const q = new URLSearchParams(location.search); if (q.get('route') !== 'classic') { q.set('route', 'classic'); history.replaceState(null, '', location.pathname + '?' + q.toString().replace(/=(&|$)/g, '$1') + location.hash); } }
window.GLOBE_3D = false; window.GLOBE_WAIT = true; window.GLOBE_DATA = '/globe-files/web/0.15-2026-12-21/';
