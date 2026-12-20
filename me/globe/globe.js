/* Our own globe: CesiumJS drawing our own picture tiles. No Cesium ion, no outside service: the page may load only its own files. */
// Nothing loads, not even Cesium, until startGlobe() runs, so a page can check membership first (Ethan 12-18 2:32 PM: the
// globe is for Plus and Family only; Free accounts load no globe files at all). The test page starts it at once.
//   window.GLOBE_BASE  where every globe file lives, ending in "/" ('' = beside this page); later a members-only address
//   window.GLOBE_TOKEN  optional; added to every file address as ?t=… for a members-only file server
//   window.GLOBE_RACE  the person's real race (see GLOBE_RACE below); without it the sample journey shows
//   window.GLOBE_WAIT  true = wait for startGlobe() instead of starting at once
window.startGlobe = async (o = {}) => {
if (window.startGlobe.started) return; window.startGlobe.started = true;
const BASE = o.base ?? window.GLOBE_BASE ?? '', TOKEN = o.token ?? window.GLOBE_TOKEN ?? '', RACE = o.race ?? window.GLOBE_RACE ?? null;
const A = p => BASE + p + (TOKEN ? (p.includes('?') ? '&' : '?') + 't=' + encodeURIComponent(TOKEN) : '');
if (!window.Cesium) await new Promise((ok, no) => { window.CESIUM_BASE_URL = BASE + 'cesium/'; const sc = document.createElement('script'); sc.src = A('cesium/Cesium.js'); sc.onload = ok; sc.onerror = () => no(new Error('cesium')); document.head.appendChild(sc); });
await (async () => {
const app = window.webkit?.messageHandlers?.page ? m => window.webkit.messageHandlers.page.postMessage(m) : null; if (app) document.body.classList.add('native');   // in the test app the page around the globe is InneRISE's own (RealPage.swift)
const C = Cesium, $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), rad = C.Math.toRadians, deg = C.Math.toDegrees;
// window.GLOBE_3D (set by the page of a package that holds the 3D Wonders and their ground) switches them all on; ?flat leaves them out
if (window.GLOBE_3D && !Q.has('flat')) for (const k of ['models', 'plateau', 'wonders3d']) Q.set(k, '');
C.Ion.defaultAccessToken = '';
for (const k of ['top', 'bottom']) if (Q.has(k)) document.documentElement.style.setProperty('--' + k, Q.get(k) + 'px');
const PLACES = { world: [12, 24, 0], home: [-83.4690,42.3640,2600], machu: [-72.545, -13.1633, 14000], rome: [12.4924, 41.8903, 14000] };
// GLOBE_RACE, the person's real Around the World race (fields as InneRISE's own: adventure_home / adventure_start_point / by_activity):
//   { route: 'classic' | 'around_the_equator' | 'world_capitals' | 'wonders_of_the_world' | 'seven_continents' (or the short ids below),
//     start: { lat, lon, name } (the server's saved start; name = the town on the start pin), metres: the one verified total, spans: { kinds: 'wcp…', to_m: [...] }
//     (w on foot, c bike, p water, as AdventureActivity.swift), others: [{ name, slot, metres }], units: 'mi' | 'km' }
const OTHER_COLORS = ['#FF3D7F', '#2EC5FF', '#FFB020', '#FF2E2E', '#FF6A2B', '#FFE14D', '#FF8A80', '#00E5C8'];   // the map engine's colours by slot (trailmap.js)
const ROUTE_IDS = { around_the_equator: 'equator', world_capitals: 'capitals', wonders_of_the_world: 'wonders', seven_continents: 'continents' };
const ADV = await (await fetch(A('adventures.json'))).json(), HOME = RACE?.start ? [+RACE.start.lon, +RACE.start.lat] : [-87.6298, 41.8781], MI = 1609.344;        // the established Around the World adventures; home is a sample
if (RACE) document.getElementById('sample')?.remove();
let total = RACE ? Math.max(0, +RACE.metres || 0) : +(Q.get('miles') || 3919.6) * MI;                                                                                  // one verified total across all of them, as in InneRISE (sample number)

// The Earth sits in the middle of the space the header and card leave free; the picture itself still fills the whole screen.
const STILL = Q.has('still'), CLEAR = STILL && Q.has('clear');   // ?still&clear: the Earth on nothing (see-through), for pictures
 if (STILL) document.body.classList.add('still');   // ?still: only the Earth, centred, for pictures
const EDGE = 40;                                                                                          // the picture reaches this far behind the page above and below, and melts into it
function place() { if (app) { place.room = [innerWidth, innerHeight - 2 * EDGE]; return; } const W = innerWidth, H = innerHeight, c = $(document.body.classList.contains('visit') ? '#stop' : '#card').getBoundingClientRect(), h = $('#head').getBoundingClientRect(), side = c.left > W * .5 && W > H, e = $('#earth').style;
  const y = side || STILL ? H / 2 : (h.bottom + c.top) / 2, x = side && !STILL ? c.left / 2 : W / 2, hh = 2 * Math.max(y, H - y), ww = 2 * Math.max(x, W - x); e.top = y - hh / 2 + 'px'; e.height = hh + 'px'; e.left = x - ww / 2 + 'px'; e.width = ww + 'px'; place.room = STILL ? [W * .92, H * .92] : side ? [c.left, H] : [W, c.top - h.bottom]; }
place();
const w = new C.CesiumWidget('earth', { baseLayer: false, skyBox: false, requestRenderMode: true, maximumRenderTimeChange: Infinity, msaaSamples: +(Q.get('msaa') || 1), useBrowserRecommendedResolution: false,
  creditContainer: document.createElement('div'), orderIndependentTranslucency: false, contextOptions: { webgl: { alpha: !!app || CLEAR, powerPreference: 'low-power', preserveDrawingBuffer: STILL } }, terrainProvider: new C.EllipsoidTerrainProvider() });
const s = w.scene, g = s.globe, cam = s.camera, ctl = s.screenSpaceCameraController, dpr = Math.min(window.devicePixelRatio || 1, +(Q.get('dpr') || 3));          // the screen's own sharpness, never more
w.resolutionScale = dpr / (window.devicePixelRatio || 1); s.backgroundColor = app || CLEAR ? C.Color.TRANSPARENT : C.Color.fromCssColorString('#050a19'); s.sun = s.moon = undefined; s.fog.enabled = false; s.highDynamicRange = false;
g.baseColor = C.Color.fromCssColorString('#071226'); g.showWaterEffect = false; g.tileCacheSize = 40; g.maximumScreenSpaceError = +(Q.get('sse') || .66); g.preloadAncestors = true; g.preloadSiblings = false; g.loadingDescendantLimit = 12;
g.enableLighting = true; g.dynamicAtmosphereLighting = true; g.showGroundAtmosphere = false; g.lambertDiffuseMultiplier = 1.7; g.vertexShadowDarkness = .22;
g.atmosphereLightIntensity = 3.2; g.atmosphereSaturationShift = .05; s.skyAtmosphere.atmosphereLightIntensity = 30; s.skyAtmosphere.atmosphereRayleighScaleHeight = 13000; s.skyAtmosphere.perFragmentAtmosphere = false; if (!Q.has("air")) g.nightFadeOutDistance = 1e12, g.nightFadeInDistance = 2e12;   // the air is worked out per corner, not per point of the screen: same look, far less work

const scheme = new C.GeographicTilingScheme(), PLACE = await (await fetch(A('tiles/places.json'))).json();
// ---- the shape of the land: only around the places we hold close up; its small file is read when you first fly there. Everywhere else the Earth is smooth.
const grids = {}, part = (name, o) => grids[name] ||= (async () => { const b = new Uint8Array(await new Response((await fetch(A(`tiles/heights/${name}.hgt`))).body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), { w, h, unit = 1 } = o, n = w * h, v = new Float32Array(n);
  for (let y = 0, i = 0; y < h; y++) { let a = 0; for (let x = 0; x < w; x++, i++) { let d = b[i] | b[n + i] << 8; if (d > 32767) d -= 65536; a += d; v[i] = a * unit; } } return o.grid = v; })(), grid = p => Promise.all([part(p.name, p.heights), p.fine && part(p.name + '-fine', p.fine)]);
// finer, laser-scanned heights (where a place has them) are used for the closest ground; the 30 m ones for everything around it
const up = (p, lon, lat, close = true) => { const f = p.fine, o = close && f && lon > f.box[0] && lon < f.box[2] && lat > f.box[1] && lat < f.box[3] ? f : p.heights; return at_(o, lon, lat); }, at_ = (o, lon, lat) => { const { box: [W, S, E, N], w, h } = o, x = (lon - W) / (E - W) * (w - 1), y = (N - lat) / (N - S) * (h - 1); if (x < 0 || y < 0 || x > w - 1 || y > h - 1) return 0;
  const i = Math.min(w - 2, x | 0), j = Math.min(h - 2, y | 0), f = x - i, g = y - j, v = o.grid, k = j * w + i; return (v[k] * (1 - f) + v[k + 1] * f) * (1 - g) + (v[k + w] * (1 - f) + v[k + w + 1] * f) * g; };
const ground = new C.CustomHeightmapTerrainProvider({ width: 33, height: 33, tilingScheme: scheme, callback: (x, y, l) => { const a = new Float32Array(1089); if (l < 6) return a; const t = scheme.tileXYToRectangle(x, y, l), W = deg(t.west), S = deg(t.south), E = deg(t.east), N = deg(t.north);
  const p = PLACE.find(p => p.heights && W < p.heights.box[2] && E > p.heights.box[0] && S < p.heights.box[3] && N > p.heights.box[1]); if (!p) return a;
  return grid(p).then(() => { for (let j = 0, i = 0; j < 33; j++) for (let k = 0; k < 33; k++) a[i++] = up(p, W + (E - W) * k / 32, N - (N - S) * j / 32, l > 13); return a; }).catch(() => a); } });
const step0 = C.TerrainProvider.getEstimatedLevelZeroGeometricErrorForAHeightmap(C.Ellipsoid.WGS84, 64, 2); ground.getLevelMaximumGeometricError = l => step0 / (1 << l); w.terrainProvider = ground;
// The website package keeps every picture layer in a few large files (Cloudflare Pages: 25 MB a file, 20,000 files); each picture is read
// from its file by its place in it (a range request). Without tiles/packs/index.json (the test page on the Mac) the loose pictures are read.
const PACKS = await fetch(A('tiles/packs/index.json')).then(r => r.ok ? r.json() : null, () => null);
// Only what the view needs is read, when it needs it: a layer's own list of pictures (tiles/packs/<layer>.json) the first time that layer is
// on screen, then each picture by its range. At most 16 at once; while that many are on their way Cesium is told to ask again, so it always
// asks for what is on screen now and never for places already flown past. A server that answers a range request with the whole 25 MB file is
// stopped at once: the rest is never downloaded.
let busy = 0; const lists = {}, list = name => lists[name] ||= PACKS[name].t ? Promise.resolve(PACKS[name]) : fetch(A(`tiles/packs/${name}.json`)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete lists[name]; throw e; });
const read = async (P, e) => { const stop = new AbortController(), r = await fetch(A('tiles/packs/' + P.files[e[0]]), { headers: { Range: `bytes=${e[1]}-${e[1] + e[2] - 1}` }, signal: stop.signal });
  if (r.status !== 206) { stop.abort(); throw new Error(r.status === 200 ? 'the server does not give parts of a file' : r.status); } return createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); };
const packed = (pv, name) => { if (!PACKS?.[name]) return pv; pv.requestImage = (x, y, z) => { if (busy >= 16) return undefined; busy++;
  return list(name).then(P => { const e = P.t[`${z}/${x}/${y}`]; if (!e) throw new Error('no picture'); return read(P, e); }).finally(() => { busy--; s.requestRender(); }); }; return pv; };
const add = (name, lo, hi, box, o = {}) => { const l = new C.ImageryLayer(packed(new C.UrlTemplateImageryProvider({ url: A(`tiles/${name}/{z}/{x}/{y}.webp`), tilingScheme: scheme, tileWidth: 512, tileHeight: 512, minimumLevel: lo, maximumLevel: hi, rectangle: box ? C.Rectangle.fromDegrees(...box) : C.Rectangle.MAX_VALUE, hasAlphaChannel: !!box }), name), o); s.imageryLayers.add(l); return l; };
const day = [add('day', 0, 6)], boxes = [];     // no haze over the land: it washed the colours out; the thin blue edge of air stays
for (const p of PLACE) {            // every detailed area we host, finest last
  const l = add(p.name, 0, p.zmax, p.box); l.show = false;   // version 4: every picture is cut with its final look, so the screen changes nothing
  day.push(l); boxes.push({ ...p, l });
}
const night = add('night', 0, 4); night.dayAlpha = 0; night.nightAlpha = 1; night.brightness = 4.6; night.contrast = 1.2; night.gamma = 1.05;

// ---- sunlight: Live is where the sun really is now; Day and Night put it before and behind the view; the test slider picks an hour
let from = null, mode = Q.get('light') || 'day', hour = Q.has('sun') ? +Q.get('sun') : null; const sunDir = new C.Cartesian3(), m3 = new C.Matrix3();
s.light = new C.DirectionalLight({ direction: new C.Cartesian3(-1, 0, 0), intensity: 2 });
function sun() {
  if (hour !== null || mode === 'live') {
    const t = new Date(); if (hour !== null) t.setUTCHours(0, hour * 60, 0, 0); const j = C.JulianDate.fromDate(t);
    C.Simon1994PlanetaryPositions.computeSunPositionInEarthInertialFrame(j, sunDir); C.Matrix3.multiplyByVector(C.Transforms.computeTemeToPseudoFixedMatrix(j, m3), sunDir, sunDir);
  } else {
    const c = C.Cartographic.fromCartesian(cam.positionWC), a = mode === 'day' ? -38 : 180 - 24;           // a little to the side, so the Earth looks round
    C.Cartesian3.fromRadians(c.longitude + rad(a), mode === 'day' ? C.Math.clamp(c.latitude * .5 + .25, -.6, .6) : -c.latitude * .4, 1e7, undefined, sunDir);
  }
  C.Cartesian3.normalize(sunDir, sunDir); s.light.direction = C.Cartesian3.negate(sunDir, new C.Cartesian3()); clouds.appearance.material.uniforms.sun = dusk.appearance.material.uniforms.sun = rim.appearance.material.uniforms.sun = aurora.appearance.material.uniforms.sun = sunDir;
}

// ---- sunrise and sunset: a soft warm band where day meets night, easing into blue dusk. It follows the sun's real place, all the way round.
const shell = (h, material) => new C.Primitive({ asynchronous: false, geometryInstances: new C.GeometryInstance({ geometry: new C.EllipsoidGeometry({ radii: new C.Cartesian3(6378137 + h, 6378137 + h, 6356752 + h), stackPartitions: 96, slicePartitions: 128, vertexFormat: C.VertexFormat.POSITION_NORMAL_AND_ST }) }), appearance: new C.MaterialAppearance({ flat: true, faceForward: false, closed: true, translucent: true, materialSupport: C.MaterialAppearance.MaterialSupport.TEXTURED, material }) });
const dusk = s.primitives.add(shell(9e3, new C.Material({ translucent: true, fabric: { uniforms: { sun: new C.Cartesian3(1, 0, 0), strength: 1 }, source: `czm_material czm_getMaterial(czm_materialInput i){czm_material m=czm_getDefaultMaterial(i);vec3 p=normalize((czm_inverseView*vec4(-i.positionToEyeEC,1.)).xyz);float d=dot(p,normalize(sun));
  float a=exp(-pow((d-.085)/.08,2.)),b=exp(-pow((d+.05)/.10,2.));m.diffuse=mix(vec3(.06,.19,.40),mix(vec3(1.,.40,.12),vec3(1.,.70,.30),smoothstep(.02,.15,d)),a/(a+b+1e-4));m.alpha=(.36*a+.14*b)*strength;return m;}` } })));
// ---- the air seen edge-on: blue along the lit rim, gold where the sun is rising or setting behind it, nothing on the dark side
const rim = s.primitives.add(shell(16e4, new C.Material({ translucent: true, fabric: { uniforms: { sun: new C.Cartesian3(1, 0, 0), strength: 1 }, source: `czm_material czm_getMaterial(czm_materialInput i){czm_material m=czm_getDefaultMaterial(i);const float R=6371000.;vec3 p=(czm_inverseView*vec4(-i.positionToEyeEC,1.)).xyz/R,e=czm_viewerPositionWC/R,v=normalize(p-e);
  vec3 c=e-v*dot(e,v);float b=length(c);vec3 n=c/b,q=normalize(sun);float d=dot(n,q),t=b-1.;float a=t>0.?exp(-t*190.)*(1.-smoothstep(.014,.024,t)):exp(t*34.)*.62;
  float day=smoothstep(-.20,.30,d),low=exp(-pow((d+.03)/.15,2.)),near=pow(max(dot(v,q),0.),26.);m.diffuse=mix(vec3(.40,.70,1.),mix(vec3(1.,.46,.14),vec3(1.,.84,.56),near),clamp(low*(.9+near),0.,1.));m.alpha=clamp(a*(day*.85+low*(.55+1.5*near)),0.,1.)*strength;return m;}` } })));
// ---- the northern and southern lights: a soft, uneven green ring around each magnetic pole, about 110 km up, only where it is night. Faint on purpose; it drifts slowly, gone as you come close.
// phones get a lighter drawing of the lights by themselves: a few less steps through the air, a few less pictures a second; all the fine rays stay (Ethan 12-20 7:34 AM: the globe spins nice on the iPhone, so more detail on the lights)
const PHONE = Q.has('phone') ? Q.get('phone') !== '0' : matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
const aurora = s.primitives.add(shell(72e4, new C.Material({ translucent: true, fabric: { uniforms: { sun: new C.Cartesian3(1, 0, 0), strength: 0, t: 0 }, source: `
  float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n2(vec2 p,float w){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,w),b=mod(i.x+1.,w);return mix(mix(h1(vec2(a,i.y)),h1(vec2(b,i.y)),f.x),mix(h1(vec2(a,i.y+1.)),h1(vec2(b,i.y+1.)),f.x),f.y);}
  czm_material czm_getMaterial(czm_materialInput i){czm_material m=czm_getDefaultMaterial(i);const float R=6371000.,TOP=1.1125,LOW=1.012;vec3 p0=(czm_inverseView*vec4(-i.positionToEyeEC,1.)).xyz/R,o=czm_viewerPositionWC/R,v=normalize(p0-o),q=normalize(sun);
  const vec3 pole=vec3(.0481,-.1543,.9868);float b=dot(p0,v),c0=dot(p0,p0),near=max(0.,-b-sqrt(max(b*b-c0+TOP*TOP,0.))),far=-b+sqrt(max(b*b-c0+TOP*TOP,0.)),g=b*b-c0+1.;if(g>0.&&-b-sqrt(g)>0.)far=min(far,-b-sqrt(g));   // in through the top, out at the ground or on the other side
  vec3 A=normalize(p0+v*near),B=normalize(p0+v*far),M=normalize(p0+v*(near+far)*.5);if(max(abs(dot(A,pole)),max(abs(dot(B,pole)),abs(dot(M,pole))))<.83)discard;
  vec3 e=normalize(cross(vec3(0.,1.,0.),pole)),f=cross(pole,e),col=vec3(0.);const int S=${PHONE ? 28 : 34};float ds=(far-near)/float(S),jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int k=0;k<S;k++){vec3 p=p0+v*(near+ds*(float(k)+jit));float r=length(p),z=(r-LOW)/(TOP-LOW);if(z<0.||z>1.)continue;vec3 n=p/r;float c=dot(n,pole),lat=degrees(asin(min(abs(c),1.)));if(lat<56.||lat>81.5)continue;
    float night=smoothstep(.04,-.16,dot(n,q));if(night<=0.)continue;float hemi=sign(c),a=atan(dot(n,f),dot(n,e))/6.2831853+.5,away=dot(normalize(n-pole*c),-q);
    float fold=5.2*(n2(vec2(a*8.+t*.012,hemi+3.+t*.02),8.)-.5)+3.4*(n2(vec2(a*23.-t*.03,hemi+9.+t*.03),23.)-.5)+1.7*(n2(vec2(a*61.+t*.07,hemi+13.+t*.05),61.)-.5)+.8*(n2(vec2(a*170.-t*.10,hemi+17.+t*.06),170.)-.5),mid=68.5-2.4*away+fold;
    float d1=(lat-mid)/.27,d2=(lat-mid-3.4-1.6*n2(vec2(a*11.-t*.02,hemi+31.),11.))/.34;                                  // two curtains, one behind the other
    float w=exp(-d1*d1)+.6*exp(-d2*d2)+.10*exp(-d1*d1*.05);if(w<.015)continue;                                     // nothing here: the rest is not worked out
    float ray=n2(vec2(a*900.+t*.5,hemi+41.+t*.12),900.)*.34+n2(vec2(a*370.-t*.25,hemi+43.+t*.07),370.)*.36+n2(vec2(a*110.+t*.08,hemi+47.),110.)*.30,live=smoothstep(.28,.70,n2(vec2(a*6.-t*.020,hemi+21.+t*.015),6.)*.6+n2(vec2(a*19.+t*.05,hemi+27.),19.)*.4);
    float reach=mix(.25,1.15,smoothstep(.25,.80,ray))*(.55+.60*live),y=z/reach;
    float base=smoothstep(0.,.05,z)*exp(-y*2.6),crown=smoothstep(.12,.75,y)*exp(-pow((y-.70)/.36,2.));
    float s=w*night*(.07+1.15*live)*(.10+2.6*ray*ray*ray*1.6)*(.5+.5*smoothstep(-.3,.8,away))*ds;
    col+=s*(vec3(.16,1.,.42)*base*1.55+vec3(.10,.85,.62)*base*base*.45+vec3(1.,.20,.34)*crown*.56);}
  col*=150.;float a=1.-exp(-max(col.r,max(col.g,col.b)));m.diffuse=col/max(max(col.r,max(col.g,col.b)),1e-4);m.diffuse=mix(m.diffuse,vec3(.80,1.,.88),.5*smoothstep(.86,1.,a)*m.diffuse.g);m.alpha=a*.95*strength;return m;}` } })));
// it moves only while it can be seen and nothing else is asked of the screen: about 10 pictures a second, none at all by day or close up
setInterval(() => { if (document.hidden || !aurora.show || STILL) return; const u = aurora.appearance.material.uniforms; u.t = performance.now() / 1e3; s.requestRender(); }, PHONE ? 120 : 100);

// ---- thin clouds over the oceans: one of five patterns, by the day, gone before the coast and as you come closer; no shadows
const pattern = d => Math.floor(d / 3) % 5; let cloudDay = Q.has('day') ? +Q.get('day') : Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const clouds = s.primitives.add(new C.Primitive({ asynchronous: false, geometryInstances: new C.GeometryInstance({ geometry: new C.EllipsoidGeometry({ radii: new C.Cartesian3(6378137 + 14e3, 6378137 + 14e3, 6356752 + 14e3), stackPartitions: 96, slicePartitions: 128, vertexFormat: C.VertexFormat.POSITION_NORMAL_AND_ST }) }),
  appearance: new C.MaterialAppearance({ flat: true, faceForward: false, closed: true, translucent: true, materialSupport: C.MaterialAppearance.MaterialSupport.TEXTURED, material: new C.Material({ fabric: { uniforms: { image: A(`clouds/clouds-${pattern(cloudDay)}.webp`), sun: new C.Cartesian3(1, 0, 0), strength: 1 },
    source: `czm_material czm_getMaterial(czm_materialInput i){czm_material m=czm_getDefaultMaterial(i);vec3 p=normalize((czm_inverseView*vec4(-i.positionToEyeEC,1.)).xyz);
      float a=textureLod(image,vec2(atan(p.y,p.x)/6.2831853+.5,asin(clamp(p.z,-1.,1.))/3.1415927+.5),0.).r;float d=smoothstep(-.12,.35,dot(p,normalize(sun)));
      m.diffuse=mix(vec3(.10,.14,.24),vec3(.97,.985,1.),d);m.alpha=a*strength*mix(.28,.78,d);return m;}` } }) }) }));

// ---- the journey: the chosen adventure's own line. Done: solid and bright with a faint glow. Still to go: thin, soft dashes. Small dots: its destinations
const hav = (a, b) => { const la = rad(a[1]), lb = rad(b[1]), h = Math.sin((lb - la) / 2) ** 2 + Math.cos(la) * Math.cos(lb) * Math.sin(rad(b[0] - a[0]) / 2) ** 2; return 2 * 6371008.8 * Math.asin(Math.min(1, Math.sqrt(h))); };
const unit = p => { const a = rad(p[0]), b = rad(p[1]); return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]; };
// Each leg follows the Earth's own shortest way and bows gently to its left, more on a longer leg, meeting both stops exactly. Looks only: the miles stay those of the shortest way. One point about every 50 km.
const BOW = Q.has('bow') ? +Q.get('bow') : .075;
function arc(a, b) { const p = unit(a), q = unit(b), t = Math.acos(C.Math.clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1)), n = Math.max(2, Math.ceil(deg(t) * 2.2)), o = [], c = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], L = Math.hypot(...c) || 1;
  for (let i = 0; i <= n; i++) { const f = i / n, A = t < 1e-9 ? 1 - f : Math.sin((1 - f) * t) / Math.sin(t), B = t < 1e-9 ? f : Math.sin(f * t) / Math.sin(t), e = BOW * t * Math.sin(Math.PI * f), v = p.map((x, k) => (A * x + B * q[k]) * Math.cos(e) + c[k] / L * Math.sin(e)); o.push([deg(Math.atan2(v[1], v[0])), deg(Math.atan2(v[2], Math.hypot(v[0], v[1])))]); } return o; }
function routeOf(r) {
  let pts = [], along = null; const at = [];
  if (r.loop) for (let i = 0; i <= 360; i++) { const p1 = rad(HOME[1]), d = rad(i), p2 = Math.asin(Math.sin(p1) * Math.cos(d)); pts.push([HOME[0] + deg(Math.atan2(Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2))), deg(p2)]); }
  else if (!r.home) for (let i = 0; i <= 360; i++) pts.push([r.stops[0].lon + i, 0]);
  else { const c = [HOME, ...r.stops.map(x => [x.lon, x.lat]), HOME]; let L = 0; along = [0]; for (let i = 1; i < c.length; i++) { const l = arc(c[i - 1], c[i]), m = hav(c[i - 1], c[i]); for (let j = 1; j < l.length; j++) along.push(L + m * j / (l.length - 1)); pts.push(...l.slice(i > 1 ? 1 : 0)); L += m; if (i < c.length - 1) at.push(L); } }
  let L = 0; along ||= pts.map((p, i) => L += i ? hav(pts[i - 1], p) : 0); L = along.at(-1); const k = (r.metres || L) / L;
  return { r, pts, along: along.map(x => x * k), L: L * k, at: r.home && !r.loop ? at : r.stops.map(x => x.along || 0), xyz: pts.map(p => C.Cartesian3.fromDegrees(p[0], p[1], 0)) };
}
// Each line smooths its own edges (one screen point wide), so the whole picture needs no extra smoothing pass: full sharpness for less than half the work.
const line = (width, c, a, dash = 0) => { const q = C.Color.fromCssColorString(c), W = width + 1; return { width: W, material: new C.Material({ translucent: true, fabric: { uniforms: { color: q.withAlpha(a), px: W, dash }, source:
  `in float v_polylineAngle;mat2 turn(float r){float c=cos(r),s=sin(r);return mat2(c,s,-s,c);}
  czm_material czm_getMaterial(czm_materialInput i){czm_material m=czm_getDefaultMaterial(i);float e=(.5-abs(i.st.t-.5))*px,a=smoothstep(0.,1.,e);
  if(dash>0.){float u=fract((turn(v_polylineAngle)*gl_FragCoord.xy).x/(dash*czm_pixelRatio))*dash;a*=smoothstep(0.,.6,u)*smoothstep(0.,.6,dash*.5-u);}
  m.diffuse=color.rgb;m.alpha=color.a*a;return m;}` } }) }; };
const lines = s.primitives.add(new C.PolylineCollection()), under = lines.add(line(3.2, '#0a1730', .34)), ahead = lines.add(line(1.5, '#eaf2ff', .82, 9)), glow = lines.add(line(5, '#7fb6ff', .2)), done = lines.add(line(1.9, '#f4f9ff', .97));
const dots = s.primitives.add(new C.PointPrimitiveCollection()); let R, here, how = '';
// Ethan, 2026-12-17: a quarter of the earlier size (.58) on the full globe, growing as you come closer, never more than half of it
// the traveler, seen from above and turned the way they are going: the boat on water; on land the activity of that stretch (made-up stretches here)
const people = s.primitives.add(new C.BillboardCollection({ scene: s })), me = {}; for (const k of ['walker', 'cyclist', 'sailboat']) me[k] = people.add({ image: A(`art/above-${k}.webp`), width: 92, height: 92, show: false, disableDepthTestDistance: 2e6, scaleByDistance: new C.NearFarScalar(3.3e5, .85, 1.5e7, .26) });
// below 330 km, near a place held close up, the traveler grows with the zoom, up to 1.9 times at 36 km and closer
// the drawing is 288 pixels wide and shown at 15 to 90: shrunk in one go it broke into speckles, so it is made smaller here in clean halves, and the nearest size above is shown
const smaller = {}, sizeNow = {}, sharp = h => { const px = 92 * grown(h) * C.Math.lerp(.85, .26, C.Math.clamp((h - 3.3e5) / (1.5e7 - 3.3e5), 0, 1)) * devicePixelRatio, n = px > 144 ? 0 : px > 72 ? 1 : px > 36 ? 2 : 3;
  for (const w in smaller) if (sizeNow[w] !== n) { sizeNow[w] = n; me[w].setImage(w + n, smaller[w][n]); s.requestRender(); } };
for (const w in me) (async () => { const i = new Image(); i.src = A(`art/above-${w}.webp`); await i.decode(); let c = i; smaller[w] = [288, 144, 72, 36].map(n => { const d = document.createElement('canvas'); d.width = d.height = n; const x = d.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, n, n); return c = d; }); sharp(cam.positionCartographic.height); })();
// Ethan 12-20 6:55 AM: up close you could barely see who it was, so it keeps growing down to 5 km, up to 3.5 times
const grown = h => 1 + 1.05 * C.Math.clamp(Math.log(3.3e5 / h) / Math.log(3.3e5 / 5e3), 0, 1);
const sea = await (async () => { const i = new Image(); i.src = A('water.png'); await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, i.width, i.height).data; return (lon, lat) => d[4 * (Math.min(i.height - 1, Math.floor((90 - lat) / 180 * i.height)) * i.width + Math.floor((((lon + 180) % 360 + 360) % 360) / 360 * i.width))] > 127; })();
const KM = RACE?.units === 'km', miles = m => Math.floor(m / (KM ? 1000 : MI)).toLocaleString('en-US') + (KM ? ' km' : ' mi');
// the real race: the activity of the stretch the person is on (spans), else on foot; on water the boat, as in the app
function spanHow(t) { const k = RACE.spans?.kinds || '', to = RACE.spans?.to_m || []; if (k.length && k.length === to.length) { const i = to.findIndex(x => x >= t); const c = k[i < 0 ? k.length - 1 : i]; if (c === 'p') return 'sailboat'; if (c === 'c') return 'cyclist'; } return sea(...here) ? 'sailboat' : 'walker'; }
function progress() {
  const t = Math.min(total, R.L); let i = R.along.findIndex(x => x >= t); if (i < 1) i = t <= 0 ? 1 : R.pts.length - 1;
  const f = C.Math.clamp((t - R.along[i - 1]) / (R.along[i] - R.along[i - 1] || 1), 0, 1), p = C.Cartesian3.lerp(R.xyz[i - 1], R.xyz[i], f, new C.Cartesian3()), c = C.Cartographic.fromCartesian(p); here = [deg(c.longitude), deg(c.latitude)];
  const h = C.Cartesian3.fromDegrees(...here, 0); done.positions = glow.positions = [...R.xyz.slice(0, i), h]; ahead.positions = under.positions = [h, ...R.xyz.slice(i)];
  how = RACE ? spanHow(t) : sea(...here) ? 'sailboat' : Q.get('mode') || (Math.floor(t / MI / 500) % 3 === 1 ? 'cyclist' : 'walker'); const face = C.Cartesian3.normalize(C.Cartesian3.subtract(R.xyz[i], R.xyz[i - 1], new C.Cartesian3()), new C.Cartesian3());
  for (const k in me) { me[k].show = k === how; me[k].position = h; me[k].alignedAxis = face; }
  if (RACE?.others?.length) { if (!progress.dots) progress.dots = s.primitives.add(new C.PointPrimitiveCollection()); progress.dots.removeAll();   // the others in the race, in their own colour from their slot, as the app's list and maps
    for (const o of RACE.others) { const m = Math.min(Math.max(0, +o.metres || 0), R.L); let j = R.along.findIndex(x => x >= m); if (j < 1) j = m <= 0 ? 1 : R.pts.length - 1;
      const f2 = C.Math.clamp((m - R.along[j - 1]) / (R.along[j] - R.along[j - 1] || 1), 0, 1);
      progress.dots.add({ position: C.Cartesian3.lerp(R.xyz[j - 1], R.xyz[j], f2, new C.Cartesian3()), pixelSize: 9, color: C.Color.fromCssColorString(OTHER_COLORS[((+o.slot || 0) % 8 + 8) % 8]), outlineColor: C.Color.WHITE, outlineWidth: 2, disableDepthTestDistance: 0, id: 'other:' + (o.name || '') }); } }
  trim.t = t; trim.h = 0; trim();
  const n = R.at.findIndex(x => x > t), next = n >= 0 ? R.r.stops[n].name : t < R.L ? (R.r.home ? 'Home' : R.r.stops[0].name) : null, left = (n >= 0 ? R.at[n] : R.L) - t;
  $('#card strong').textContent = miles(t); $('#of').textContent = 'of ' + miles(R.L); $('#next').textContent = next ? `Next: ${next}, ${miles(left)}` : 'You made it all the way around'; $('#card .bar i').style.width = 100 * t / R.L + '%';
  app?.({ route: R.r.id, metres: R.L, total, next: next || '', left });
  return t;
}
// the route line stops short of the traveler on both sides (about the traveler's own size on screen), so the line never covers them
function trim() { if (!R || trim.t === undefined) return; const H = cam.positionCartographic.height; if (trim.h && Math.abs(H - trim.h) / trim.h < .04) return; trim.h = H;
  // Ethan 12-18 8:33 AM: the line thins as you zoom in (full width from 2,000 km up, about half at 100 km and closer)
  const k = .5 + .5 * C.Math.clamp((Math.log(H) - Math.log(1e5)) / (Math.log(2e6) - Math.log(1e5)), 0, 1);
  for (const [l, w0] of [[done, 1.9], [glow, 5], [ahead, 1.5], [under, 3.2]]) { const W = w0 * k + 1; l.width = W; l.material.uniforms.px = W; }
  for (const k in me) me[k].scale = grown(H);
  sharp(H);
  const gap = H * .016 * grown(H), at = v => { v = C.Math.clamp(v, 0, R.L); let i = R.along.findIndex(x => x >= v); if (i < 1) i = 1; const f = C.Math.clamp((v - R.along[i - 1]) / (R.along[i] - R.along[i - 1] || 1), 0, 1); return [i, C.Cartesian3.lerp(R.xyz[i - 1], R.xyz[i], f, new C.Cartesian3())]; };
  const [i0, p0] = at(trim.t - gap), [i1, p1] = at(trim.t + gap); done.positions = glow.positions = trim.t - gap > 0 ? [...R.xyz.slice(0, i0), p0] : [];
  ahead.positions = under.positions = trim.t + gap < R.L ? [p1, ...R.xyz.slice(i1)] : []; }
function choose(id, secs = 1.6) {
  R = routeOf(ADV.find(a => a.id === id) || ADV[0]); $('#name').textContent = R.r.name; document.querySelectorAll('#pick button').forEach(b => b.classList.toggle('on', b.dataset.a === R.r.id)); menu(false); stop.hidden = true; if (from) leave(false);
  dots.removeAll(); for (const q of R.r.stops) dots.add({ id: q.name, position: C.Cartesian3.fromDegrees(q.lon, q.lat), pixelSize: 4.5, color: C.Color.WHITE, outlineColor: C.Color.fromCssColorString('#12233f').withAlpha(.85), outlineWidth: 1 });
  progress(); s.requestRender(); return go([here[0], here[1] * .7, 0], secs);
}
// more verified miles came in: the marker moves on, and a destination reached on the way shows its card
async function travel(m, secs = 3) { const a = total, t0 = performance.now(); let k = 0; while (k < 1) { k = secs ? Math.min(1, (performance.now() - t0) / 1e3 / secs) : 1; const was = total; total = a + (m - a) * k * k * (3 - 2 * k); const hit = R.at.findIndex(x => x > was && x <= total); progress(); s.requestRender(); if (hit >= 0) card(R.r.stops[hit], R.at[hit], true); await new Promise(r => requestAnimationFrame(r)); } }

// ---- the start pin and the city names, as on InneRISE's own page (MapEngine/engine.js, 05aca4fcf): the same pin, the same list of places, the same rules for which names show
const CITIES = (await (await fetch(A('cities.json'))).json()).places, names = document.createElement('div'); names.id = 'names'; $('#earth').after(names);
const flag = document.createElement('div'); flag.className = 'flag'; flag.innerHTML = '<svg viewBox="0 0 24 34" width="24" height="34"><defs><radialGradient id="pinhead" cx="0.36" cy="0.32" r="0.72"><stop offset="0" stop-color="#ff7a6e"/><stop offset="0.45" stop-color="#f20c02"/><stop offset="1" stop-color="#8c0100"/></radialGradient><linearGradient id="pinshaft" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f969f"/><stop offset="0.5" stop-color="#f1f3f6"/><stop offset="1" stop-color="#8f969f"/></linearGradient></defs><path d="M6 33.2 L12.4 15.5" stroke="rgba(0,0,0,.45)" stroke-width="3" stroke-linecap="round"/><path d="M6 33.2 L12.4 15.5" stroke="url(#pinshaft)" stroke-width="1.8" stroke-linecap="round"/><circle cx="14.5" cy="9.5" r="8" fill="url(#pinhead)" stroke="rgba(90,0,0,.55)" stroke-width="0.8"/><ellipse cx="11.6" cy="6.6" rx="2.6" ry="1.7" fill="rgba(255,255,255,.8)" transform="rotate(-30 11.6 6.6)"/></svg><span></span>'; names.append(flag); const cityEls = [], hits = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const panels = () => ['#head', '#pick', '#card', '#stop'].map(q => $(q)).filter(e => e && !e.hidden && e.offsetWidth && getComputedStyle(e).visibility !== 'hidden').map(e => { const b = e.getBoundingClientRect(); return { left: b.left - 6, right: b.right + 6, top: b.top - 6, bottom: b.bottom + 6 }; });
const stopEls = [], SHORT = n => n.replace(/ \(.*\)$/, '');
function label() {
  const c = cam.positionCartographic, h = c.height, on = R && !(from && h < 9e4); names.hidden = !on; if (!on) return;
  const lat0 = c.latitude, edge = 6371e3 / (6371e3 + h), see = (lon, lat) => Math.sin(lat0) * Math.sin(rad(lat)) + Math.cos(lat0) * Math.cos(rad(lat)) * Math.cos(rad(lon) - c.longitude), ox = $('#earth').offsetLeft - names.offsetLeft, oy = $('#earth').offsetTop - names.offsetTop, xy = (lon, lat) => { const p = C.SceneTransforms.worldToWindowCoordinates(s, C.Cartesian3.fromDegrees(lon, lat)); if (p) { p.x += ox; p.y += oy; } return p; };   // in the names' own box: on a wide screen the Earth's box is moved aside for the card
  const a = R.pts[0], f = see(...a) > edge + .004 && xy(...a); flag.style.visibility = f ? 'visible' : 'hidden'; if (f) { flag.style.transform = `translate(${f.x - 6}px, ${f.y - 33}px)`; flag.lastChild.textContent = 'Start · ' + (R.r.home ? (RACE ? RACE.start?.name || 'Home' : 'Chicago, Illinois') : R.r.stops[0].name); const lw = flag.lastChild.offsetWidth; flag.classList.toggle('left', f.x - 6 + 26 + lw > innerWidth - 8 && f.x - 6 - lw - 2 > 8); }
  // the zoom at which the real page's camera (its lens is 1.5 screen heights) would show the Earth just as big
  const L = 1.5 * s.canvas.clientHeight, big = s.canvas.clientHeight / 2 / Math.tan(cam.frustum.fovy / 2) * Math.tan(Math.asin(edge)), q = Math.sin(Math.atan(big / L)), z = Math.log2(L * q / (1 - q) * 2 * Math.PI * Math.cos(lat0) / 512), lim = z + 2.4, W = innerWidth, H = innerHeight, top = app ? EDGE : 0, taken = app ? [{ left: W - 64, right: W, top, bottom: top + 124 }] : panels(); let n = 0;       // the app's own two buttons; on the website its own panels: no name slides under them
  if (f) taken.push(flag.getBoundingClientRect(), flag.lastChild.getBoundingClientRect()); const p = see(...here) > edge && xy(...here); if (p) taken.push({ left: p.x - 24, right: p.x + 24, top: p.y - 24, bottom: p.y + 24 });
  // the journey's own places come before any city: their names are a little larger
  let m = 0; for (let i = 0; i < R.r.stops.length; i++) { const q = R.r.stops[i]; if (see(q.lon, q.lat) < edge + (1 - edge) * .08) continue; const p = xy(q.lon, q.lat); if (!p) continue; const name = SHORT(q.name), w = name.length * 7.4 + 10;
    const y = p.y, box = { left: p.x - w / 2, right: p.x + w / 2, top: y - 21, bottom: y + 3 }; if (box.left < 4 || box.right > W - 4 || box.top < top + 4 || box.bottom > H - 4 || taken.some(t => hits(t, box))) continue; taken.push(box);
    let el = stopEls[m]; if (!el) { el = document.createElement('div'); el.className = 'city place'; el.innerHTML = '<span></span>'; names.append(el); stopEls.push(el); } if (el.lastChild.textContent !== name) el.lastChild.textContent = name; el.style.display = ''; el.style.transform = `translate(${p.x}px, ${y}px)`; m++; }
  for (let i = m; i < stopEls.length; i++) stopEls[i].style.display = 'none';
  for (const [name, lon, lat, mz] of CITIES) { if (mz > lim || n >= 28) break; if (see(lon, lat) < Math.max(.25, edge + .05)) continue; const p = xy(lon, lat); if (!p) continue;
    const w = name.length * 6.2 + 8, box = { left: p.x - w / 2, right: p.x + w / 2, top: p.y - 16, bottom: p.y + 3 }; if (box.left < 4 || box.right > W - 4 || box.top < top + 4 || box.bottom > H - top - 4 || taken.some(t => hits(t, box))) continue; taken.push(box);
    let el = cityEls[n]; if (!el) { el = document.createElement('div'); el.className = 'city'; el.innerHTML = '<b></b><span></span>'; names.append(el); cityEls.push(el); } if (el.lastChild.textContent !== name) el.lastChild.textContent = name; el.style.display = ''; el.style.transform = `translate(${p.x}px, ${p.y}px)`; n++; }
  for (let i = n; i < cityEls.length; i++) cityEls[i].style.display = 'none';
}
s.postRender.addEventListener(label);

// ---- the Wonders' own spots. Nothing is drawn or modelled there (Ethan 12-19 "Just looks fake... make this look real"): only real photos, lying on the real shape of the land.
const WONDERS = [['Taj Mahal', 27.17295, 78.0421], ['Colosseum', 41.89022, 12.49225], ['Christ the Redeemer', -22.95196, -43.21042], ['Chichén Itzá', 20.68318, -88.56885], ['Petra', 30.325, 35.4474], ['Great Pyramid of Giza', 29.9764, 31.1326], ['Machu Picchu', -13.1633, -72.5454], ['Great Wall of China (Badaling)', 40.3542, 116.0069]].map(([name, lat, lon]) => ({ name, lat, lon }));
const landAt = (lon, lat) => PLACE.find(p => p.heights && lon > p.heights.box[0] && lon < p.heights.box[2] && lat > p.heights.box[1] && lat < p.heights.box[3]);
const heightAt = async (lon, lat) => { const p = landAt(lon, lat); if (!p) return 0; await grid(p); return up(p, lon, lat); };

// ---- real 3D buildings where we have them (Ethan 12-19: "realistic... 3D tours"). Built from published survey measurements; loaded only when you come close.
// the sand close up: ripples, grit and small stones over the photographed colour, fading out with distance so nothing shimmers or repeats
// `free`: how many metres a spot is inside the edges of the piece, so the pattern dies out where the piece ends
const SPHINX = 'min(min(165. - p.x, p.x + 165.), min(140. - p.y, p.y + 130.))', PLATEAU = 'min(min(690. - p.x, p.x + 748.), min(628. - p.y, p.y + 708.))';
const sand = (free, east = 0, south = 0) => new C.CustomShader({ uniforms: { u_g: { type: C.UniformType.SAMPLER_2D, value: new C.TextureUniform({ url: A('tiles/models/land/sand-detail.png') }) } }, fragmentShaderText: `void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
  vec2 p = fsInput.attributes.positionMC.xz; float d = length(fsInput.attributes.positionEC), rim = smoothstep(6., 40., ${free}), near = rim * (1. - smoothstep(25., 130., d)), mid = rim * (1. - smoothstep(90., 420., d));
  p += vec2(${east.toFixed(2)}, ${south.toFixed(2)}); float a = texture(u_g, p / 5.).r - .5, b = texture(u_g, mat2(.8, -.6, .6, .8) * p / 17.3).r - .5, c = texture(u_g, mat2(.5, .86, -.86, .5) * p / 61.).r - .5;
  material.diffuse *= 1. + a * 1.5 * near + b * 1.1 * mid + c * .7 * rim; }` });
const MODELS = [['khufu', 31.13426, 29.979075], ['khafre', 31.13082, 29.97591], ['menkaure', 31.12833, 29.97245], ['queen1b', 31.13632, 29.978270], ['queen1c', 31.13632, 29.977801], ['queen3a', 31.12836, 29.971534], ['queen3b', 31.12789, 29.971551], ['queen3c', 31.12743, 29.971569], ['sphinx', 31.13765 - .0001089, 29.97527 - .0000379, 4.6], ['land/sphinx-ground', 31.13765, 29.97527, 5.5], ['land/sphinx-rocks', 31.13765, 29.97527, 5.5]], built = {};
// the whole plateau's land (12-19, a test: ?models&plateau): 16 pieces, the tombs as buildings and the loose stones; the pyramids then stand at the height of that land
if (Q.has('plateau')) { MODELS.push(['queen1a', 31.13632, 29.979], ['land/sphinx-temples', 31.13765, 29.97527, 5.5]); const at = { khufu: 43.85, khafre: 54.33, menkaure: 54.8, queen1a: 41.0, queen1b: 40.37, queen1c: 39.05, queen3a: 49.27, queen3b: 51.21, queen3c: 52.69 }; for (const m of MODELS) if (at[m[0]]) m[3] = at[m[0]]; for (const j of '0123') for (const i of '0123') MODELS.push([`plateau/giza-${j}${i}`, 31.1325, 29.9755, .5]); MODELS.push(['plateau/giza-stones', 31.1325, 29.9755, .5], ['plateau/giza-tombs', 31.1325, 29.9755, .5]); }
// the Colosseum, the terrace on Corcovado (without the statue: Ethan 12-19, 11:32 PM) and the Taj Mahal, each at the height of its own ground
if (Q.has('wonders3d')) MODELS.push(['colosseum', 12.49225, 41.89022, 23.5], ['redeemer-area', -43.21042, -22.95196, 703.1], ['taj', 78.0421707, 27.1750278, 161.5]);
// first the pyramids and their land; the small things (tombs, loose stones, the Sphinx and what is around it) are fetched once you are near enough to see them
// the other Wonders, each with its own land. With distance (metres from the eye) their detail melts into the globe's own picture of the same ground, so no edge or patch can be seen and nothing pops in:
// place, the box of that picture in metres (west, east, south, north), the pieces, and where the melting starts and ends for the land and for the stone
const SPOTS = { chichen: { at: [-88.56885, 20.68318], box: [-1080, 1040, -1280, 1200], parts: ['stone', ...pieces('land', 2, 3), ...pieces('far-land', 2, 2)], land: [1100, 3600], stone: [2000, 5400] }, machu: { at: [-72.5454, -13.1633], box: [-270, 350, -400, 290], parts: ['stone', ...pieces('land', 2, 2)], land: [1100, 3600], stone: [2000, 5400] }, wall: { at: [116.0069, 40.3542], box: [-2300, 2900, -2500, 2500], parts: ['stone', 'far-stone', ...pieces('land', 2, 2), ...pieces('far-land', 2, 2)], land: [1300, 4200], stone: [2400, 6400] } };
function pieces(n, a, b) { const L = []; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) L.push(`${n}-${i}${j}`); return L; }
if (Q.has('wonders3d')) for (const k in SPOTS) for (const p of SPOTS[k].parts) MODELS.push([`${k}/${k}-${p}`, ...SPOTS[k].at, .5]);
const melts = {}; function melt(path) { const k = path.split('/')[0], w = SPOTS[k]; if (!w) return undefined; const part = /stone$/.test(path) ? 'stone' : 'land', [W, E, S, N] = w.box.map(v => v.toFixed(1)), [a, b] = w[part].map(v => v.toFixed(1)); return melts[k + part] ??= new C.CustomShader({ uniforms: { u_g: { type: C.UniformType.SAMPLER_2D, value: new C.TextureUniform({ url: A(`tiles/models/${k}/${k}-ground.jpg`), repeat: false }) } }, fragmentShaderText: `void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
  vec3 p = fsInput.attributes.positionMC; float f = smoothstep(${a}, ${b}, length(fsInput.attributes.positionEC)); vec2 g = vec2((p.x - (${W})) / (${E} - (${W})), 1. - (${N} + p.z) / (${N} - (${S})));
  material.diffuse = mix(material.diffuse, pow(texture(u_g, g).rgb, vec3(2.2)), f); }` }); }
const SMALL = /^(land\/|sphinx|plateau\/giza-(stones|tombs)|chichen|wall|machu)/, NEAR = 1.2e4;
async function models() { const [lon, lat, D] = focus(); if (!Q.has('models') || D > 9e4) { g.depthTestAgainstTerrain = false; for (const k in built) if (built[k].show !== undefined) built[k].show = false; return; }
  g.depthTestAgainstTerrain = true;      // what is under the sand stays hidden
  for (const [k, x, y, z] of MODELS) { if (Math.abs(lon - x) > 1 || Math.abs(lat - y) > 1) continue; if (built[k]) { built[k].show = true; continue; } if (D > NEAR && SMALL.test(k)) continue;
    built[k] = {}; const h = z ?? await heightAt(x, y).catch(() => 0), m = await C.Model.fromGltfAsync({ url: A(`tiles/models/${k}.glb`), modelMatrix: C.Transforms.eastNorthUpToFixedFrame(C.Cartesian3.fromDegrees(x, y, h - .5)), upAxis: C.Axis.Y, forwardAxis: C.Axis.X, scene: s, backFaceCulling: false, customShader: k === 'land/sphinx-ground' ? (Q.has('plateau') ? sand('99.', 496.79, 25.5) : sand(SPHINX)) : /^plateau.*\d$/.test(k) ? sand(PLATEAU) : melt(k) }).catch(e => { console.warn(k, e); return null; });
    if (!m) { delete built[k]; continue; } built[k] = s.primitives.add(m); m.readyEvent.addEventListener(() => s.requestRender()); s.requestRender(); } }

// ---- far, faint stars: they stand still in space while the Earth turns under you
const sky = s.primitives.add(new C.PointPrimitiveCollection({ blendOption: C.BlendOption.TRANSLUCENT })); { let a = 20261216; const rnd = () => (a = (a * 1664525 + 1013904223) % 4294967296) / 4294967296;
  for (let i = 0; i < 3000; i++) { const z = 2 * rnd() - 1, t = 6.2831853 * rnd(), q = Math.sqrt(1 - z * z), b = rnd() ** 5, D = 3.2e8; sky.add({ position: new C.Cartesian3(D * q * Math.cos(t), D * q * Math.sin(t), D * z), pixelSize: 1 + 1.1 * b, color: C.Color.fromCssColorString(rnd() < .2 ? '#ffe9d2' : '#dbe7ff').withAlpha(.2 + .5 * b) }); } }

// ---- camera: the Earth fills the screen; how close you can come depends on how much detail we hold for that place
// Ethan 12-19: lean the view over and turn it, anywhere, on the real land. Two fingers, or the right mouse button (or Ctrl and drag): up and down leans, side to side turns.
// Up to 60 degrees from straight above; from far out it eases back, so the whole Earth always sits in the middle.
const LEAN = 60; ctl.enableTilt = true; ctl.tiltEventTypes = [C.CameraEventType.RIGHT_DRAG, C.CameraEventType.MIDDLE_DRAG, C.CameraEventType.PINCH, { eventType: C.CameraEventType.LEFT_DRAG, modifier: C.KeyboardEventModifier.CTRL }]; ctl.zoomEventTypes = [C.CameraEventType.WHEEL, C.CameraEventType.PINCH];
s.canvas.addEventListener('contextmenu', e => e.preventDefault());
ctl.enableLook = false; ctl.inertiaSpin = 0; ctl._maximumRotateRate = .9; ctl.inertiaZoom = .85; ctl.minimumCollisionTerrainHeight = 0;
const far = () => { const c = s.canvas, f = cam.frustum.fovy || 1, [rw, rh] = place.room, size = app ? Math.min(rw * .9, rh * .97) : rw < 600 && rw < rh ? rw * 1.12 : Math.min(rh * .97, rw); return 6378137 / Math.sin(Math.atan(Math.tan(f / 2) * size / c.clientHeight)) - 6378137; };
// what the middle of the screen looks at, and from how far: with the view leaned over, that place (not the one under the camera) decides what is shown and how close you can come
const eye3 = new C.Cartesian3(), eye2 = new C.Cartesian2(), seen = new C.Cartesian3();
function focus() { const c = cam.positionCartographic; if (cam.pitch < -1.55) return [deg(c.longitude), deg(c.latitude), c.height]; eye2.x = s.canvas.clientWidth / 2; eye2.y = s.canvas.clientHeight / 2; const p = cam.pickEllipsoid(eye2, C.Ellipsoid.WGS84, seen); if (!p) return [deg(c.longitude), deg(c.latitude), c.height]; const q = C.Cartographic.fromCartesian(p); return [deg(q.longitude), deg(q.latitude), C.Cartesian3.distance(p, cam.positionWC)]; }
const heading_ = () => ({ heading: cam.heading, pitch: cam.pitch, roll: cam.roll });
// never through the side of a mountain; beside the 3D buildings you may come right down to the sand (there the land is level and the buildings are what you came to see)
const beside = (lon, lat) => Q.has('models') && MODELS.some(([k, x, y]) => built[k]?.show && Math.hypot((lon - x) * .866, lat - y) < .012);
function lift() { const c = cam.positionCartographic; if (c.height > 1.2e4) return; const lon = deg(c.longitude), lat = deg(c.latitude), p = landAt(lon, lat); if (!p?.heights.grid) return; const low = up(p, lon, lat, false) + (beside(lon, lat) ? 6 : 250); if (c.height < low) cam.setView({ destination: C.Cartesian3.fromRadians(c.longitude, c.latitude, low), orientation: heading_() }); }
s.preRender.addEventListener(lift);
function tick() {
  trim(); models();
  const c = cam.positionCartographic, h = c.height, [lon, lat, D] = focus(), H = far(); let near = 330e3;
  const lean = 1 - C.Math.clamp((h - 2.5e6) / 4.5e6, 0, 1); ctl.maximumTiltAngle = beside(lon, lat) && D < 4e3 ? rad(84) : rad(Math.max(.5, LEAN * lean * lean * (3 - 2 * lean)));
  for (const b of boxes) { const [W, S, E, N] = b.box, in_ = lon > W && lon < E && lat > S && lat < N;
    // Ethan 12-18 8:33 AM "it's not even scalable": the close-up limit used to switch on only once the camera stood exactly over a small detail
    // area (Chichén Itzá's is 60 km), so near one you stopped at 330 km. Now the limit eases down over the last 250 km toward the area.
    const gap = in_ ? 0 : 111e3 * Math.hypot(Math.max(0, W - lon, lon - E) * Math.cos(rad(lat)), Math.max(0, S - lat, lat - N)), t = C.Math.clamp(gap / 250e3, 0, 1);
    near = Math.min(near, near_(b) + (330e3 - near_(b)) * t * t * (3 - 2 * t));
    const top = b.zmax > 13 ? 70e3 : 1.6e6, a = C.Math.clamp((top - D) / (top * .55), 0, 1), show = a > 0 && Math.abs(lat - (S + N) / 2) < 12 && Math.abs(((lon - (W + E) / 2 + 540) % 360) - 180) < 14; b.l.alpha = a * a * (3 - 2 * a); if (b.l.show !== show) { b.l.show = show; s.requestRender(); } }
  const by = [...new Set(boxes.filter(b => b.l.show && BY[b.name] && Math.abs(lat - b.box[1]) < .6 && Math.abs(lon - b.box[0]) < .6).map(b => BY[b.name]))].map(t => ' · Close photo: ' + t + ', adapted').join('') + (D < NEAR && Object.keys(SPOTS).some(k => built[`${k}/${k}-stone`]?.show && Math.hypot(lon - SPOTS[k].at[0], lat - SPOTS[k].at[1]) < .1) ? ' · Plans © OpenStreetMap contributors' : ''); if (by !== credited) { credited = by; $('#credit').textContent = CREDIT + by; }
  if (Q.has('wonders3d') && beside(lon, lat)) near = 180;      // beside a Wonder in 3D you may come right up to it
  ctl.minimumZoomDistance = near; ctl.maximumZoomDistance = H * 1.12;
  lines.show = dots.show = people.show = !(from && h < 9e4) && !STILL; dusk.appearance.material.uniforms.strength = C.Math.clamp((h - 3e5) / 2e6, 0, 1); dusk.show = h > 3e5; rim.appearance.material.uniforms.strength = C.Math.clamp((h - 6e5) / 3e6, 0, 1); rim.show = h > 6e5; { const v = C.Math.clamp((h - 1.5e6) / 4.5e6, 0, 1), P = cam.positionWC, up_ = C.Cartesian3.normalize(P, eye3), near_pole = Math.abs(lat) > 12 || h > 5e6, dark = C.Cartesian3.dot(up_, sunDir) < .75; aurora.appearance.material.uniforms.strength = v; aurora.show = v > 0 && near_pole && dark && !Q.has('noaurora'); } s.skyAtmosphere.show = h < 3e6; sky.show = h > 2e5;
  const k = C.Math.clamp((h - 5e5) / 3.5e6, 0, 1), was = clouds.appearance.material.uniforms.strength; clouds.appearance.material.uniforms.strength = k; clouds.show = k > 0;
  const n = C.Math.clamp((h - 2.5e5) / 1.5e6, 0, 1); for (const l of day) { l.nightAlpha = 1 - .9 * n; l.brightness = .93 + .16 * C.Math.clamp((h - 1e6) / 8e6, 0, 1); } night.nightAlpha = n; g.lightingFadeOutDistance = 6378137 + 2e5; g.lightingFadeInDistance = 6378137 + 1.8e6; 
  if (mode !== 'live' && hour === null) sun(); if (was !== k) s.requestRender();
}
// Ethan, 2026-12-17: full sharpness at all times. This globe never drops sharpness while it moves.
cam.percentageChanged = .002; cam.changed.addEventListener(tick);
function go(p, secs = 3.2) { const [x, y, h] = Array.isArray(p) ? p : PLACES[p], to = C.Cartesian3.fromDegrees(x, y, h || far()); cam.cancelFlight(); ctl.minimumZoomDistance = 1; return new Promise(r => secs ? cam.flyTo({ destination: to, duration: secs, complete: () => { tick(); r(); } }) : (cam.setView({ destination: to }), tick(), s.requestRender(), r())); }
// ---- a calm spin: the Earth stays under your finger, then glides on a little and comes softly to rest. Never faster than 30 degrees a second.
const GLIDE = { most: 30, ease: .55 }; let trail = [], gliding = 0, down = false; const spot = () => { const c = cam.positionCartographic; return [performance.now(), deg(c.longitude), deg(c.latitude), c.height]; }, still = () => { gliding++; };
const turn = new C.ScreenSpaceEventHandler(s.canvas), E = C.ScreenSpaceEventType;
turn.setInputAction(() => { still(); cam.cancelFlight(); down = true; trail = [spot()]; }, E.LEFT_DOWN); turn.setInputAction(() => { still(); down = false; trail = []; }, E.PINCH_START); turn.setInputAction(still, E.WHEEL);
s.postRender.addEventListener(() => { if (down) { trail.push(spot()); while (trail.length > 2 && performance.now() - trail[0][0] > 110) trail.shift(); } });
turn.setInputAction(() => { down = false; if (from) { trail = []; return; } const a = trail[0], b = trail[trail.length - 1]; trail = []; if (!a || a === b || performance.now() - b[0] > 70 || b[0] - a[0] < 12) return;
  const dt = (b[0] - a[0]) / 1e3, dx = ((b[1] - a[1] + 540) % 360) - 180, far_ = C.Math.clamp(b[3] / far(), .02, 1); let vx = dx / dt, vy = (b[2] - a[2]) / dt; const v = Math.hypot(vx, vy), k = Math.min(1, GLIDE.most * far_ / (v || 1)); glide(vx * k * .8, vy * k * .8); }, E.LEFT_UP);
function glide(vx, vy) { const me = ++gliding; let t = performance.now(); (function f() { if (me !== gliding) return; const n = performance.now(), d = Math.min(.05, (n - t) / 1e3); t = n; const q = Math.exp(-d / GLIDE.ease); vx *= q; vy *= q; const c = cam.positionCartographic; if (Math.hypot(vx, vy) < .25 * c.height / far()) return;
  cam.setView({ destination: C.Cartesian3.fromDegrees(deg(c.longitude) + vx * d, C.Math.clamp(deg(c.latitude) + vy * d, -82, 82), c.height), orientation: heading_() }); s.requestRender(); requestAnimationFrame(f); })(); }
function light(m) { mode = m; hour = null; sun(); if (scene) sceneLight(scene.q); document.querySelectorAll('#light button').forEach(b => b.classList.toggle('on', b.dataset.m === m)); s.requestRender(); }
$('#light').onclick = e => e.target.dataset.m && light(e.target.dataset.m);
const menu = on => { $('#pick').hidden = !on; $('#head').setAttribute('aria-expanded', on); for (const k of ['#home', '#hint']) { const e = $(k); if (e) e.style.visibility = on ? 'hidden' : ''; } }; /* crosshair and how-to line step aside while the route list is open */ $('#pick').innerHTML = ADV.map(a => `<button data-a="${a.id}">${a.name}</button>`).join(''); $('#head').onclick = () => { stop.hidden = true; menu($('#pick').hidden); }; $('#pick').onclick = e => e.target.dataset.a && choose(e.target.dataset.a);
$('#sun').oninput = e => { hour = +e.target.value; document.querySelectorAll('#light button').forEach(b => b.classList.remove('on')); sun(); s.requestRender(); }; if (Q.has('sun')) document.body.classList.add('sun');
setInterval(() => { if (mode === 'live' && hour === null) { sun(); if (scene) sceneLight(scene.q); s.requestRender(); } }, 60e3);
const stop = $('#stop');
// Ethan 12-20 7:12 AM: on phones the how-to line takes too much room (pinch and drag come naturally), so it shows only with a mouse or trackpad
if (matchMedia('(pointer: coarse)').matches) $('#hint').remove();
else $('#hint').innerHTML = 'Drag to move. Scroll to zoom. <b>Turn all the way around or tilt:</b> right-click and drag with a mouse (Mac or Windows), or on a Mac trackpad hold Control and drag. <b>Crosshair:</b> back to where you are.';
// back to where I am on the route, however far you have wandered (Ethan 12-20 6:55 AM)
$('#home').onclick = () => { menu(false); stop.hidden = true; if (from) leave(false); still(); go([here[0], here[1], 2.2e6], 1.6); };   // close enough to see the traveler on the route
// ---- visiting a place: fly in, tip the view so its hills and valleys stand up, then move, zoom, turn and tilt it freely (two fingers). Leaving flies back to the same view of the globe.
function leave(fly = true) { if (!from) return; const p = from; from = null; sceneOut(); stop.hidden = true; document.body.classList.remove('visit'); ctl.inertiaSpin = 0; place(); w.resize(); app?.({ visit: false }); if (fly) return go([p[1], p[2], 0], 2.2); }
stop.querySelector('button').onclick = () => { stop.hidden = true; leave(); };
// the closest you can come: where the ground photo is still sharp on screen (Ethan 12-18 8:49 AM: zoom in clear, never blurred).
// About 1,000 screen points per ground pixel: 36 km over a zoom-12 area (Chichén Itzá, Taj Mahal, Petra...), 2.5 km over the zoom-16 close-ups.
// the close photos' own credits (their licences ask for them), shown while such a photo is on screen
const SAT = 'Satellogic EarthView (CC BY 4.0)', RIO = 'Prefeitura do Rio, IPP (CC BY 4.0)', BY = { 'giza-close': SAT + ' · Tomb and temple plans © OpenStreetMap contributors', 'rome-close': SAT + (Q.has('wonders3d') ? ' · Colosseum plan © OpenStreetMap contributors' : ''), 'petra-close': 'Contains CBERS-4 imagery, INPE, Brazil (CC BY 4.0)', 'taj-mid': 'Contains modified Copernicus Sentinel data 2021–2026', 'taj-photo': 'fine detail: image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center (ISS022-E-99822 to 99830, 2010)', 'taj-close': 'ground drawn from the plan © OpenStreetMap contributors', 'redeemer-mid': RIO, 'redeemer-close': RIO, 'redeemer-near': RIO, 'machu-close': 'CBERS-4A, INPE (CC BY 4.0)' }, CREDIT = $('#credit')?.textContent; let credited = '';
function near_(b) { return Math.max(2500, 156543 * Math.cos(rad((b.box[1] + b.box[3]) / 2)) / 2 ** b.zmax * 1000); }      // the closest you can come: as near as the ground stays clear
// ---- Wonder scenes (Ethan 12-18 6:41 AM, test only): at Rio and Agra the view gently zooms and crossfades into the whole picture, over the globe
// (never laid on the ground as a tile). Only the chosen picture is loaded, and it is let go on the way back. Its light follows the globe's
// own sun at that place, so Day, Night and Live never jump. No flyovers, no orbits: the picture only grows a little as it fades in.
// scenes/scenes.json: one line per Wonder scene (id, the Wonder's name, picture, coordinates); a new picture just drops in there
const SCENES = Q.has('noscenes') || Q.has('wonders3d') ? [] : await fetch(A('scenes/scenes.json')).then(r => r.json()).catch(() => []); let scene = null, sceneGo = 0;
// in the dark (Night, or Live after sunset) the globe's close-up ground is daylight imagery, so the scene takes over while the view is still high:
// in earlier and slower, out later, and the bright close-up ground is never seen on its own (12-18 v2)
function sceneLight(q) { const up = C.Cartesian3.normalize(C.Cartesian3.fromDegrees(q.lon, q.lat), new C.Cartesian3()), d = C.Cartesian3.dot(up, sunDir), k = C.Math.clamp((d + .12) / .27, 0, 1), e = k * k * (3 - 2 * k);
  scene.img.style.filter = `brightness(${(.34 + .66 * e).toFixed(3)}) saturate(${(.55 + .45 * e).toFixed(3)})`; scene.dim.style.opacity = ((1 - e) * .38).toFixed(3); scene.dark = e < .9; }
async function sceneIn(q, secs) { const sc = SCENES.find(x => x.wonder === q.name); if (!sc) return; q = { ...q, lat: sc.lat, lon: sc.lon }; const f = sc.picture.replace(/\.webp$/, ''); sceneOut(true); const me = ++sceneGo, el = document.createElement('div'), img = new Image(), dim = document.createElement('i'); el.id = 'scene'; img.alt = ''; img.src = A(`scenes/${f}.webp`); el.append(img, dim); scene = { el, img, dim, q };
  sceneLight(q); try { await img.decode(); } catch { return; } if (me !== sceneGo) return; document.body.append(el); document.body.classList.add('scened'); const dark = scene.dark; el.style.setProperty('--fade', dark ? '1.6s' : '1.1s'); await new Promise(r => setTimeout(r, dark ? 350 : Math.max(0, secs * 1e3 - 1100)));
  if (me !== sceneGo) return; sceneLight(q); el.getBoundingClientRect(); el.classList.add('in'); }
function sceneOut(now) { if (!scene) return; const { el, img, dark } = scene; scene = null; sceneGo++; const bye = () => { img.removeAttribute('src'); img.src = ''; el.remove(); document.body.classList.remove('scened'); };
  if (now) { bye(); return; } el.style.setProperty('--fade', dark ? '1.3s' : '1.1s'); setTimeout(() => el.classList.remove('in'), dark ? 900 : 0); setTimeout(bye, dark ? 2300 : 1200); }
async function visit(q, secs = 2.8) { still(); if (!from) from = spot(); sceneIn(q, secs); document.body.classList.add('visit'); app?.({ visit: true }); place(); w.resize(); const d = WONDERS.find(d => d.name === q.name); if (!d) return go([q.lon, q.lat, 7e5], secs); const g_ = await heightAt(d.lon, d.lat).catch(() => 0); if (from && Q.has('wonders3d') && VIEWS[q.name]) return side(VIEWS[q.name], secs); if (from) return go([d.lon, d.lat, g_ + Math.max(9e3, limAt(d.lon, d.lat))], secs); }
// with the Wonders in 3D a visit ends beside the place, seen from an angle, so its buildings stand up (Ethan 12-19, 11:52 PM: the better globe on the main site). lon, lat, distance, lean, turn
const VIEWS = { 'Great Pyramid of Giza': [31.1325, 29.9755, 1900, 55, 20], 'Colosseum': [12.4922, 41.8902, 900, 55, 0], 'Taj Mahal': [78.0421, 27.1738, 1100, 55, 0], 'Christ the Redeemer': [-43.2105, -22.9519, 1500, 55, 20], 'Chichén Itzá': [-88.56885, 20.68318, 1100, 50, 0], 'Petra': [35.4474, 30.325, 5000, 52, 20], 'Machu Picchu': [-72.545, -13.1631, 1500, 50, 0], 'Great Wall of China (Badaling)': [116.0069, 40.3542, 2200, 52, 0] };
async function side([lon, lat, dist, lean, turn_], secs) { const z = await heightAt(lon, lat).catch(() => 0), p = rad(90 - lean), h = rad(turn_), m = C.Transforms.eastNorthUpToFixedFrame(C.Cartesian3.fromDegrees(lon, lat, z)), k = innerHeight > innerWidth ? 1.5 : 1, r = dist * k, to = C.Matrix4.multiplyByPoint(m, new C.Cartesian3(-r * Math.sin(h) * Math.cos(p), -r * Math.cos(h) * Math.cos(p), r * Math.sin(p)), new C.Cartesian3()), o = { heading: h, pitch: -p, roll: 0 };
  cam.cancelFlight(); ctl.minimumZoomDistance = 1; return new Promise(ok => secs ? cam.flyTo({ destination: to, orientation: o, duration: secs, complete: () => { tick(); ok(); } }) : (cam.setView({ destination: to, orientation: o }), tick(), s.requestRender(), ok())); }
function limAt(lon, lat) { return near_(boxes.filter(b => lon > b.box[0] && lon < b.box[2] && lat > b.box[1] && lat < b.box[3]).sort((x, y) => y.zmax - x.zmax)[0] || { box: [lat, lat, lat, lat], zmax: 0 }); }
function card(q, m, now) { const got = total >= m, el = k => stop.querySelector(k); menu(false); el('img').hidden = !q.art; if (q.art) el('img').src = A(`art/${q.art}.webp`); el('b').textContent = q.name; el('span').textContent = q.place || ''; el('em').textContent = q.extra ? '' : (m > 0 ? `${miles(m)} along the route · ` : '') + (now ? 'You made it!' : got ? 'Reached' : `${miles(m - total)} to go`); el('p').textContent = [q.about, q.fact].filter(Boolean).join(' '); el('p').hidden = !q.about; stop.hidden = !!app; app?.({ card: { name: q.name, place: q.place || '', art: q.art || '', state: el('em').textContent, about: el('p').textContent } }); }
function traveler() { const t = { walker: 'On foot', cyclist: 'On the bike', sailboat: 'On the water' }[how]; menu(false); app?.({ card: { name: t, place: `${miles(total)} along ${R.r.name}`, art: 'side-' + how, state: $('#next').textContent, about: '' } }); if (!app) { card({ name: t, art: 'side-' + how, place: `${miles(total)} along ${R.r.name}` }, 0); stop.querySelector('em').textContent = $('#next').textContent; } }
new C.ScreenSpaceEventHandler(s.canvas).setInputAction(e => {
  let best = 26, hit = -1; const eye = new C.EllipsoidalOccluder(C.Ellipsoid.WGS84, cam.positionWC);
  R.r.stops.forEach((q, i) => { const p = C.Cartesian3.fromDegrees(q.lon, q.lat); if (!eye.isPointVisible(p)) return; const c = C.SceneTransforms.worldToWindowCoordinates(s, p); if (!c) return; const d = Math.hypot(c.x - e.position.x, c.y - e.position.y); if (d < best) { best = d; hit = i; } });
  const my = !from && eye.isPointVisible(me[how].position) && C.SceneTransforms.worldToWindowCoordinates(s, me[how].position); if (my && Math.hypot(my.x - e.position.x, my.y - e.position.y) < Math.min(best + 8, 48)) return traveler();
  menu(false); if (from && cam.positionCartographic.height < 5e5) return; if (hit < 0) { if (!from) { stop.hidden = true; app?.({ card: null }); } } else { card(R.r.stops[hit], R.at[hit]); visit(R.r.stops[hit]); }
}, C.ScreenSpaceEventType.LEFT_CLICK);

// ---- measuring and pictures
const settled = () => new Promise(r => { const t0 = performance.now(); (function f() { performance.now() - t0 > 600 && g.tilesLoaded ? r(Math.round(performance.now() - t0)) : performance.now() - t0 > 2e4 ? r(-1) : (s.requestRender(), setTimeout(f, 120)); })(); });
const frames = async (secs, step) => { const d = []; let last = performance.now(), t0 = last; await new Promise(r => (function f() { const n = performance.now(); d.push(n - last); last = n; if (n - t0 > secs * 1e3) return r(); step && step((n - t0) / 1e3 / secs); s.requestRender(); requestAnimationFrame(f); })()); d.shift(); d.sort((a, b) => a - b); return { fps: +(1e3 * d.length / d.reduce((a, b) => a + b, 0)).toFixed(1), p95: +d[Math.floor(d.length * .95)].toFixed(1), worst: +d.at(-1).toFixed(0), frames: d.length }; };
let drawn = 0; s.postRender.addEventListener(() => drawn++);
window.G = { look: async (lon, lat, far_, lean = 0, turn_ = 0) => { const z = await heightAt(lon, lat).catch(() => 0); ctl.minimumZoomDistance = 1; cam.lookAt(C.Cartesian3.fromDegrees(lon, lat, z), new C.HeadingPitchRange(rad(turn_), rad(lean - 90), far_)); cam.lookAtTransform(C.Matrix4.IDENTITY); tick(); s.requestRender(); }, wonder: () => scene && { name: scene.q.name, shown: scene.el.classList.contains('in'), filter: scene.img.style.filter, dim: scene.dim.style.opacity }, sceneImgs: () => document.querySelectorAll('#scene img').length, here: () => here, scene: s, go, light, choose, travel, leave, traveler, recenter: () => { leave(false); still(); return go([here[0], here[1] * .7, 0], 1.6); }, tilt: () => [deg(cam.heading), deg(cam.pitch)], tap: (n, secs) => { const i = R.r.stops.findIndex(q => q.name === n); card(R.r.stops[i], R.at[i]); return visit(R.r.stops[i], secs); }, glide, flick: async (x0, x1, ms) => { const c = s.canvas, y = c.clientHeight / 2, ev = (t, x) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, pointerType: 'mouse', button: t === 'pointermove' ? -1 : 0, buttons: 1, clientX: x + c.getBoundingClientRect().left, clientY: y + c.getBoundingClientRect().top })), log = []; ev('pointerdown', x0); const t0 = performance.now(); while (performance.now() - t0 < ms) { await new Promise(r => requestAnimationFrame(r)); ev('pointermove', x0 + (x1 - x0) * Math.min(1, (performance.now() - t0) / ms)); } const a = spot(); ev('pointerup', x1); for (let i = 0; i < 12; i++) { const p = spot(); await new Promise(r => setTimeout(r, 250)); const q = spot(); log.push(Math.round(Math.abs((((q[1] - p[1] + 540) % 360) - 180) / (q[0] - p[0]) * 1e3) * 10) / 10); } return { turnedWhileDragging: 0, after: log, total: Math.round((((spot()[1] - a[1] + 540) % 360) - 180) * 10) / 10 }; }, menu, total: m => { total = m * MI; progress(); s.requestRender(); }, settled, frames, sun: h => { hour = h; sun(); s.requestRender(); }, clouds: d => { cloudDay = d; clouds.appearance.material.uniforms.image = A(`clouds/clouds-${pattern(d)}.webp`); s.requestRender(); }, spin: (secs, turn = 360) => { const step = rad(turn); let last = 0; return frames(secs, t => { cam.rotate(C.Cartesian3.UNIT_Z, -(t - last) * step); last = t; }); },
  drawn: () => drawn, view: () => { const c = cam.positionCartographic; return [deg(c.longitude), deg(c.latitude), c.height]; }, size: () => s.canvas.width + 'x' + s.canvas.height + ' msaa ' + s.msaaSamples, at: p => p.map(([x, y]) => { const c = C.SceneTransforms.worldToWindowCoordinates(s, C.Cartesian3.fromDegrees(x, y)); return c ? [Math.round(c.x * 10) / 10 + $('#earth').offsetLeft, Math.round(c.y * 10) / 10 + $('#earth').offsetTop] : null; }), tiles: () => g._surface._tileLoadQueueHigh.length };
const at0 = Q.get('at'); app?.({ routes: ADV.map(a => { const r = routeOf(a); return { id: a.id, name: a.name, metres: r.L }; }) }); light(mode); if (Q.has('sun')) { hour = +Q.get('sun'); $('#sun').value = hour; sun(); } await choose(RACE ? (ROUTE_IDS[RACE.route] || RACE.route || 'classic') : Q.get('route') || 'wonders', 0); place(); w.resize(); await go([here[0], here[1], 2.2e6], 0);;   // Ethan 12-18 8:40 AM: it opens where you have got to on the route
if (at0) { { const v = PLACES[at0] || at0.split(',').map(Number); if (v[3] || v[4]) await G.look(...v); else await go(v, 0); } sun(); s.requestRender(); }   // ?at= (a place name or lon,lat,height) for pictures and checks; it was hidden inside the comment above
let wide = innerWidth; new ResizeObserver(() => { place(); w.resize(); if (wide !== innerWidth) { wide = innerWidth; if (cam.positionCartographic.height > 4e6) { const c = cam.positionCartographic; go([deg(c.longitude), deg(c.latitude), 0], 0); } } tick(); s.requestRender(); }).observe(document.body);
s.primitives.raiseToTop(people);   // the traveler is drawn last, so the route line never covers it
  window.G.warmed = 0;
if (STILL) { lines.show = dots.show = people.show = false; if (progress.dots) progress.dots.show = false; document.body.classList.add('still'); s.requestRender(); window.GLOBE_SHOT = (type = 'image/png') => w.canvas.toDataURL(type); }   // ?still: the Earth alone, for pictures (website thumbnail); the drawing is kept, so the last frame can be read at any time
const t = window.G.warmed ? 0 : await settled(); document.body.dataset.ready = t; const say = m => { window.webkit?.messageHandlers?.globe?.postMessage(m); window.AndroidGlobe?.say(JSON.stringify(m)); }; window.G.say = say; say({ ready: t, errors: window.__err || 0 });
})().catch(e => { document.body.dataset.error = String(e && e.stack || e); window.webkit?.messageHandlers?.globe?.postMessage({ error: document.body.dataset.error }); window.AndroidGlobe?.say(JSON.stringify({ error: document.body.dataset.error })); });
};
// The test page (and the test apps) start at once; a members-only page sets GLOBE_WAIT and calls startGlobe() itself.
if (!window.GLOBE_WAIT && !new URLSearchParams(location.search).has('wait')) window.startGlobe();
