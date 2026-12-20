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
  return grid(p).then(() => { for (let j = 0, i = 0; j < 33; j++) for (let k = 0; k < 33; k++) a[i++] = up(p, W + (E - W) * k / 32, N - (N - S) * j / 32, l > (p.name === 'taj' ? 11 : 13)); return a; }).catch(() => a); } });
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
  appearance: new C.MaterialAppearance({ flat: true, faceForward: false, closed: true, translucent: true, materialSupport: C.MaterialAppearance.MaterialSupport.TEXTURED, material: new C.Material({ fabric: { uniforms: { image: A(`clouds/clouds-new-${pattern(cloudDay)}.webp`), sun: new C.Cartesian3(1, 0, 0), strength: 1 },
    source: `czm_material czm_getMaterial(czm_materialInput i){czm_material m=czm_getDefaultMaterial(i);vec3 p=normalize((czm_inverseView*vec4(-i.positionToEyeEC,1.)).xyz);
      float a=textureLod(image,vec2(atan(p.y,p.x)/6.2831853+.5,asin(clamp(p.z,-1.,1.))/3.1415927+.5),0.).r;float d=smoothstep(-.12,.35,dot(p,normalize(sun)));
      vec3 q=normalize(sun),k=normalize(p+(q-p*dot(q,p))*.006);float r2=textureLod(image,vec2(atan(k.y,k.x)/6.2831853+.5,asin(clamp(k.z,-1.,1.))/3.1415927+.5),0.).r,lit=clamp(1.+(a-r2)*.9,.74,1.06);
      m.diffuse=mix(vec3(.10,.14,.24),vec3(.97,.985,1.)*lit,d);m.alpha=smoothstep(.02,.85,a)*strength*mix(.30,.90,d);return m;}` } }) }) }));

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
  R = routeOf(ADV.find(a => a.id === id) || ADV[0]); KEEP.set('route', R.r.id); $('#name').textContent = R.r.name; document.querySelectorAll('#pick button').forEach(b => b.classList.toggle('on', b.dataset.a === R.r.id)); menu(false); stop.hidden = true; if (from) leave(false);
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

// ---- the whole Great Wall (Ethan 12-20 "I don't see one inch of it"): every stretch OpenStreetMap really has, from far up down to Badaling, where the 3D wall takes over. Stretches nobody has mapped stay empty.
const WALL = { at: [116.0069, 40.3542], list: [], on: false }, stone = (px, core) => new C.Material({ translucent: true, fabric: { type: 'WallLine' + px, uniforms: { px, core, a: 0 }, source:
  `czm_material czm_getMaterial(czm_materialInput i){czm_material m=czm_getDefaultMaterial(i);float d=abs(i.st.t-.5)*px,in_=1.-smoothstep(core*.5-.4,core*.5+.4,d),out_=1.-smoothstep(core*.5,px*.5,d);m.diffuse=mix(vec3(.06,.05,.03),vec3(.93,.82,.62),in_);m.alpha=a*max(in_,out_*.5);return m;}` } });
(async () => {
  const data = await fetch('great-wall-line.json?v=wall1220').then(r => r.ok ? r.json() : null).catch(() => null); if (!data) return;
  const put = (lines_, px, core, ground) => { const inst = lines_.map(f => { const p = C.Cartesian3.fromDegreesArray(f); return new C.GeometryInstance({ geometry: ground ? new C.GroundPolylineGeometry({ positions: p, width: px }) : new C.PolylineGeometry({ positions: p, width: px, vertexFormat: C.PolylineMaterialAppearance.VERTEX_FORMAT }) }); }), m = stone(px, core), P = ground ? C.GroundPolylinePrimitive : C.Primitive;
    const prim = s.primitives.add(new P({ geometryInstances: inst, appearance: new C.PolylineMaterialAppearance({ material: m, translucent: true }), asynchronous: true, show: false })); return { prim, m }; };
  WALL.far = put(data.far, 5, 2.2, false); WALL.mid = put(data.mid, 5, 2.2, false);
  WALL.near = () => { WALL.near = null; C.GroundPolylinePrimitive.initializeTerrainHeights().then(() => { WALL.close = put(data.near, 6, 2.8, true); wallLine(); s.requestRender(); }).catch(() => {});
    // over the 3D land of Badaling the draped line would lie under that land, so there it is drawn on the land's own heights
    (async () => { const [x0, y0] = WALL.at, p = landAt(x0, y0); if (!p) return; await grid(p); const kx = 111320 * Math.cos(rad(y0)), [W, E, S, N] = SPOTS.wall.box, runs = [];
      for (const f of data.near) { let run = []; const end = () => { if (run.length > 1) runs.push(run); run = []; };
        for (let i = 2; i < f.length; i += 2) { const n = Math.max(1, Math.ceil(Math.hypot((f[i] - f[i - 2]) * kx, (f[i + 1] - f[i - 1]) * 111070) / 25));
          for (let j = i > 2 ? 1 : 0; j <= n; j++) { const lon = f[i - 2] + (f[i] - f[i - 2]) * j / n, lat = f[i - 1] + (f[i + 1] - f[i - 1]) * j / n, x = (lon - x0) * kx, y = (lat - y0) * 111070;
            if (x > W && x < E && y > S && y < N) run.push(C.Cartesian3.fromDegrees(lon, lat, up(p, lon, lat) + 42)); else end(); } }
        end(); }
      const m = stone(6, 2.8); WALL.over = { m, prim: s.primitives.add(new C.Primitive({ show: false, appearance: new C.PolylineMaterialAppearance({ material: m, translucent: true }), geometryInstances: runs.map(q => new C.GeometryInstance({ geometry: new C.PolylineGeometry({ positions: q, width: 6, arcType: C.ArcType.NONE, vertexFormat: C.PolylineMaterialAppearance.VERTEX_FORMAT }) })) })) }; wallLine(); s.requestRender(); })().catch(() => {}); };
  let was = 0; s.postRender.addEventListener(() => { const n = ['far', 'mid', 'close', 'over'].filter(k => WALL[k]?.prim?.ready).length; if (n !== was) { was = n; wallLine(); s.requestRender(); } });      // each part comes in by itself the moment it is ready
  wallLine(); s.requestRender();
})();
function wallLine() {
  if (!WALL.far) return; const [lon, lat, D] = focus(), h = cam.positionCartographic.height, by = Math.hypot((lon - WALL.at[0]) * .76, lat - WALL.at[1]) * 111e3, around = by < 4.5e6 && h < 1.1e7, set = (w, a) => { if (!w) return; w.m.uniforms.a = a; w.prim.show = a > .01 || !w.prim.ready; };
  if (by < 2e5 && D < 4e5) WALL.near?.();
  const up_ = around ? 1 - C.Math.clamp((h - 7e6) / 4e6, 0, 1) : 0, close = WALL.close?.prim.ready ? 1 - C.Math.clamp((D - 1.2e5) / 1.2e5, 0, 1) : 0, solid = built['wall/wall-stone']?.show ? C.Math.clamp((Math.max(D, by) - 2600) / 3600, 0, 1) : 1;
  set(WALL.far, up_); set(WALL.mid, up_ * (1 - close)); set(WALL.close, close * solid); set(WALL.over, D < 1.4e4 ? close * solid : 0); WALL.on = up_ > .01;
}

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
// phones and tablets (a finger, no mouse) get lighter copies of the heavy pieces (tiles/models/phone/: smaller pictures, plainer land, fewer trees and stones) and give every place back when you leave, Giza too. Computers keep everything. (?full, ?light: the other one, to compare)
const LIGHT = !Q.has('full') && (Q.has('light') || matchMedia('(pointer: coarse)').matches), SLIM = new Set(LIGHT ? 'chichen/chichen-far-land-00 chichen/chichen-far-land-01 chichen/chichen-far-land-10 chichen/chichen-far-land-11 chichen/chichen-land-00 chichen/chichen-land-01 chichen/chichen-land-02 chichen/chichen-land-10 chichen/chichen-land-11 chichen/chichen-land-12 land/sphinx-ground land/sphinx-rocks land/sphinx-temples machu/machu-land-00 machu/machu-land-01 machu/machu-land-02 machu/machu-land-10 machu/machu-land-11 machu/machu-land-20 machu/machu-land-21 machu/machu-land-22 machu/machu-land-cliff plateau/giza-00 plateau/giza-01 plateau/giza-02 plateau/giza-03 plateau/giza-10 plateau/giza-11 plateau/giza-12 plateau/giza-13 plateau/giza-20 plateau/giza-21 plateau/giza-22 plateau/giza-23 plateau/giza-30 plateau/giza-31 plateau/giza-32 plateau/giza-33 plateau/giza-stones redeemer-area rome/rome-land-00 rome/rome-land-01 rome/rome-land-10 rome/rome-land-11 rome/rome-site-stone rome/rome-stone romecity/romecity-00-stone romecity/romecity-01-stone romecity/romecity-10-stone romecity/romecity-11-stone sphinx tajcity/tajcity-east-stone tajcity/tajcity-ganj-stone tajcity/tajcity-land tajcity/tajcity-north-stone tajcity/tajcity-west-stone tajland/tajland-floor-land tajland/tajland-land-00 tajland/tajland-land-01 tajland/tajland-land-02 tajland/tajland-land-03 tajland/tajland-land-10 tajland/tajland-land-11 tajland/tajland-land-12 tajland/tajland-land-13 wall/wall-far-land-00 wall/wall-far-land-01 wall/wall-far-land-10 wall/wall-far-land-11 wall/wall-land-00 wall/wall-land-01 wall/wall-land-10 wall/wall-land-11'.split(' ') : []), file = k => A(`tiles/models/${SLIM.has(k) ? 'phone/' : ''}${k}.glb`);
if (Q.has('plateau')) { MODELS.push(['queen1a', 31.13632, 29.979], ['land/sphinx-temples', 31.13765, 29.97527, 5.5]); const at = { khufu: 43.85, khafre: 54.33, menkaure: 54.8, queen1a: 41.0, queen1b: 40.37, queen1c: 39.05, queen3a: 49.27, queen3b: 51.21, queen3c: 52.69 }; for (const m of MODELS) if (at[m[0]]) m[3] = at[m[0]]; for (const j of '0123') for (const i of '0123') MODELS.push([`plateau/giza-${j}${i}`, 31.1325, 29.9755, .5]); MODELS.push(['plateau/giza-stones', 31.1325, 29.9755, .5], ['plateau/giza-tombs', 31.1325, 29.9755, .5]); }
// the terrace on Corcovado (without the statue: Ethan 12-19, 11:32 PM) and the Taj Mahal, each at the height of its own ground
if (Q.has('wonders3d')) MODELS.push(['redeemer-area', -43.21042, -22.95196, 703.1], ['taj', 78.0421707, 27.1750278, 161.5]);
// first the pyramids and their land; the small things (tombs, loose stones, the Sphinx and what is around it) are fetched once you are near enough to see them
// ---- the other Wonders, each with its own land. With distance (metres from the eye) their detail melts into the globe's own picture of the same ground, so no edge or patch can be seen and nothing pops in.
// One entry a place; a new place (Petra next) is a new entry and its files in tiles/models/<place>/. What an entry may hold:
//   at, box      where it stands; the box of its ground picture (<place>-ground.jpg) in metres (west, east, south, north)
//   parts        its model files; names ending in "stone" melt later than the land. land, stone: where the melting starts and ends. firm: stone that stays to be seen longer
//   small,within pieces only seen from nearby (steps, spouts, boulders, cars), fetched and drawn within `within` metres
//   city         houses and land fetched only within CLOSE and given back once LEAVE away
//   fine         close-up grain of what the ground is made of (-kind.jpg, -detail.jpg); grain: the box with close-up grain after a cover picture (-cover.jpg, -grain.jpg)
//   rock, haze   a land with cliffs (-cliff.jpg, -wood.jpg, -fine.png); bluer air with distance (metres)
//   plants       single trees on their own places: which planting (PLANTS), the middle green of the woods in the ground picture, how far each form of the trees reaches, and the same on a phone
//   credit       what its licences ask to be shown, besides the plans' own credit
const SPOTS = {
  rome: { at: [12.49225, 41.89022], box: [-392, 330, -330, 300], parts: ['stone', 'site-stone', 'trees-stone', ...pieces('land', 2, 2)], city: true, fine: true, land: [1000, 3400], stone: [1800, 4800] },
  // the houses of Rome round it, to 1.3 km, plain and merged, with the ground they stand on
  romecity: { at: [12.49225, 41.89022], box: [-1400, 1400, -1400, 1400], parts: ['land', ...pieces('', 2, 2).map(p => p.slice(1) + '-stone'), 'trees-stone'], city: true, land: [1000, 3400], stone: [1200, 3800] },
  // the land round the Taj Mahal: the near part in fine pieces (woods, Mehtab Bagh, the river, the two gates' approach), then the city, the far woods and the fields to 1.9 km
  tajland: { at: [78.0421707, 27.1750278], box: [-430, 430, -1010, 760], parts: ['floor-land', ...pieces('land', 2, 4)], city: true, fine: true, land: [1500, 4600], stone: [1700, 5000], credit: 'Building footprints: Microsoft (ODbL)' },
  tajcity: { at: [78.0421707, 27.1750278], box: [-1900, 1900, -1900, 1900], parts: ['land', 'trees-stone', ...['ganj', 'west', 'east', 'north'].map(p => p + '-stone')], city: true, land: [1500, 4600], stone: [1700, 5000], credit: 'Building footprints: Microsoft (ODbL)' },
  chichen: { at: [-88.56885, 20.68318], box: [-1080, 1040, -1280, 1200], parts: ['stone', 'cenotes', ...pieces('land', 2, 3), ...pieces('far-land', 2, 2)], land: [1100, 3600], stone: [2000, 5400], firm: [9500, 11900], plants: { as: 'jungle', leaf: [.0454, .0779, .0202], reach: [380, 1700], phone: [220, 800] } },
  machu: { at: [-72.5454, -13.1633], box: [-560, 860, -620, 1180], parts: ['stone', ...pieces('land', 3, 3), 'land-cliff', 'trees'], land: [1500, 5200], stone: [2200, 5800], rock: true, haze: 6500, credit: 'Walls at Machu Picchu after photos by McKay Savage and Jason Hollinger (CC BY 2.0), changed' },
  wall: { at: [116.0069, 40.3542], box: [-2300, 2900, -2500, 2500], parts: ['stone', 'far-stone', ...pieces('land', 2, 2), ...pieces('far-land', 2, 2)], land: [1300, 4200], stone: [2400, 6400], small: ['near'], within: 3400, plants: { as: 'hills', leaf: [.0169, .0335, .0060], reach: [170, 620, 2500], phone: [93.5, 341, 1375] }, grain: [-470, 1080, -920, 860], credit: 'Stone colours of the Great Wall after photos by Keith Roper and cattan2011 (CC BY 2.0), changed' } };
function pieces(n, a, b) { const L = []; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) L.push(`${n}-${i}${j}`); return L; }
if (Q.has('wonders3d')) for (const k in SPOTS) { const w = SPOTS[k]; for (const p of w.parts) MODELS.push([`${k}/${k}-${p}`, ...w.at, .5]); for (const p of w.small ?? []) MODELS.push([`${k}/${k}-${p}`, ...w.at, .5, w.within]); }
const home = path => path.split('/')[0], FEWER = LIGHT || innerWidth < 900;
// the Taj's own file stays as it is; its old round trees outside the walls are not drawn, the new ones stand there
const TAJ = new C.CustomShader({ fragmentShaderText: `void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) { vec3 p = fsInput.attributes.positionMC; vec2 l = vec2(p.x - .0067 * p.z, -p.z - .0067 * p.x);
  if (abs(l.x) > 160. || l.y > 62. || l.y < -516. || ((abs(l.x) > 151.5 || l.y > 58.5 || l.y < -506.) && material.diffuse.g > .96 * material.diffuse.r)) discard; }` });
// ---- the pieces the places' shaders are put together from
// `fine`: close by, the grain of what the ground is made of (setts, earth and grass, asphalt: the three colours of -kind.jpg and -detail.jpg), gone before it could repeat or shimmer
const SETTS = `
  float e = length(fsInput.attributes.positionEC), n = 1. - smoothstep(25., 130., e), m = 1. - smoothstep(90., 420., e), l = 1. - smoothstep(300., 900., e); vec3 kind = texture(u_k, g).rgb; vec2 q = mat2(.94, .34, -.34, .94) * p.xz;
  material.diffuse *= 1. + 1.5 * n * dot(kind, texture(u_d, q / 1.3).rgb - .5) + 1.1 * m * (texture(u_d, mat2(.8, -.6, .6, .8) * q / 8.7).g - .5) * (kind.r + kind.g) + .9 * l * (texture(u_d, mat2(.5, .86, -.86, .5) * q / 37.).g - .5) * (kind.r + kind.g);`;
// `grain`: the ground close by: grass and litter, rock, or slabs, as the cover picture says, at the sharpness of the wall; further off only the land's own picture is left
const COVER = ([W, E, S, N]) => `  { float e = length(fsInput.attributes.positionEC), a = 1. - smoothstep(120., 420., e), b = 1. - smoothstep(350., 1300., e); if (b > 0.) { vec2 m = p.xz, t = mat2(.83, .56, -.56, .83) * m, u = mat2(.89, .46, -.46, .89) * m; vec3 c = texture(u_c, vec2((m.x - (${W.toFixed(1)})) / ${(E - W).toFixed(1)}, 1. - (${N.toFixed(1)} + m.y) / ${(N - S).toFixed(1)})).rgb;
  vec3 d1 = texture(u_d, m / 8.).rgb * 2., d2 = texture(u_d, t / 17.).rgb * 2., d3 = texture(u_d, t.yx / 97.).rgb * 2.; float slab = texture(u_d, u / 8.).b * 2., bay = texture(u_d, u / 21.).b * 2., g_ = max(0., 1. - c.r - c.g - c.b), dry = smoothstep(.70, 1.20, d2.r * .6 + d1.g * .4);
  vec3 near = g_ * mix(1., pow(d1.r, 1.9), a) * mix(1., d2.r, .8) * mix(1., d3.g, .5) * mix(vec3(.92, .98, .80), vec3(1.42, 1.16, .88), dry) + c.r * mix(1., pow(d1.g, 1.8), a) * pow(d2.g, 1.7) * pow(d3.g, 1.3) + c.g * mix(1., pow(slab, 1.7), a) * pow(bay, .9) * mix(1., d2.g, .5) + c.b * mix(1., d1.g, .3 * a) * mix(1., d2.g, .35); material.diffuse *= mix(vec3(1.), near / max(.2, g_ + c.r + c.g + c.b), b); } }\n`;
// `rock`: the place's own picture gives the colour and the light; real rock and forest pictures give the grain close by, laid on from the side where it is steep so nothing stretches.
// each corner's colour says how much of it is cliff (red) and mown grass (green); no blue = a rock wall whose picture, laid on from the side, already holds its cracks, ledges, plants and light
const GROUND = `vec3 k = fsInput.attributes.color_0.rgb, w = clamp((k - .2) / .8, 0., 1.), n = abs(normalize(cross(dFdx(p), dFdy(p)))), o = material.diffuse / max(k, vec3(.05)); float q = smoothstep(.3, .7, n.x / (n.x + n.z + .001)), r = length(fsInput.attributes.positionEC), cl = w.r * smoothstep(.30, .62, 1. - n.y);
  vec3 rk = mix(texture(u_rock, vec2(p.x / 150., -p.y / 168.)).rgb, texture(u_rock, vec2(p.z / 150. + .37, -p.y / 168.)).rgb, q); rk = pow(rk, vec3(2.2)) / vec3(.105, .128, .105);
  vec3 wd = pow(texture(u_wood, vec2(p.x / 118., p.z / 79.)).rgb, vec3(2.2)) / vec3(.060, .115, .066); vec3 f1 = texture(u_fine, p.xz / 7.).rgb, f2 = texture(u_fine, p.xz / 31.).rgb, f3 = texture(u_fine, mix(vec2(p.x, p.y), vec2(p.z, p.y), q) / 19.).rgb; float nr = 1. - smoothstep(120., 700., r);
  float lo = dot(o, vec3(.3, .55, .15)); vec3 forest = mix(vec3(1.), min(wd, vec3(1.9)), .22 * (1. - smoothstep(.10, .24, lo))) * (1. + nr * (f2.b - .5) * .35), grass = vec3(1. + (texture(u_fine, p.xz / 2.3).r - .5) * 1.1 * (1. - smoothstep(30., 160., r)) + (f1.r - .5) * .55 * nr + (f2.r - .5) * .14), cliff = mix(vec3(1.), rk, .9) * (1. + nr * (f3.g - .5) * .7);
  vec2 e2 = min(p.xz - u_box.xz, u_box.yw - p.xz); float rim = smoothstep(0., 130., min(e2.x, e2.y)); material.diffuse = o * mix(vec3(1.), mix(mix(mix(forest, grass, w.g), cliff, cl), vec3(1. + nr * (f3.g - .5) * .7), 1. - w.b), rim); f = max(f, 1. - rim); `;
// small uneven light on leaves and grass, the same at the same place
const SPECK = `float dot3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float speck(vec3 p) { vec3 i = floor(p), f = p - i; f *= f * (3. - 2. * f); vec2 o = vec2(0., 1.); return mix(mix(mix(dot3(i), dot3(i + o.yxx), f.x), mix(dot3(i + o.xyx), dot3(i + o.yyx), f.x), f.y), mix(mix(dot3(i + o.xxy), dot3(i + o.yxy), f.x), mix(dot3(i + o.xyy), dot3(i + 1.), f.x), f.y), f.z); }`;
const pic = (k, f, o = {}) => ({ type: C.UniformType.SAMPLER_2D, value: new C.TextureUniform({ url: A(`tiles/models/${k}/${k}-${f}`), ...o }) }), MIP = { minificationFilter: C.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR }, SHARP = { ...MIP, maximumAnisotropy: 8 }, ground_ = k => pic(k, 'ground.jpg', { repeat: false });
const melts = {}; function melt(path) { const k = home(path), w = SPOTS[k]; if (!w) return undefined;
  const part = /(stone|near)$/.test(path) ? 'stone' : 'land', own = /land-/.test(path), fine = w.fine && part === 'land', grain = w.grain && /-land-/.test(path) && !/far-land/.test(path), rock = w.rock && own, wood = w.plants?.as === 'jungle' && own, firm = w.firm && part === 'stone', [W, E, S, N] = w.box.map(v => v.toFixed(1)), [a, b] = w[part].map(v => v.toFixed(1)), last = w.plants && reach(w).at(-1);
  return (melts[k] ??= {})[[part, !!fine, !!grain, !!rock, wood]] ??= new C.CustomShader({ uniforms: { u_g: ground_(k), ...(fine ? { u_k: pic(k, 'kind.jpg', { repeat: false }), u_d: pic(k, 'detail.jpg') } : {}), ...(grain ? { u_c: pic(k, 'cover.jpg', { ...MIP, repeat: false }), u_d: pic(k, 'grain.jpg', MIP) } : {}), ...(rock ? { u_rock: pic(k, 'cliff.jpg', SHARP), u_wood: pic(k, 'wood.jpg', SHARP), u_fine: pic(k, 'fine.png', SHARP) } : {}) }, fragmentShaderText: `${wood ? SPECK : ''}
void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
  vec3 p = fsInput.attributes.positionMC; float far_ = length(fsInput.attributes.positionEC), f = smoothstep(${a}, ${b}, far_); vec2 g = vec2((p.x - (${W})) / (${E} - (${W})), 1. - (${N} + p.z) / (${N} - (${S})));
${fine ? SETTS : ''}${grain ? COVER(w.grain) : ''}${rock ? GROUND.replace(/u_box/g, `vec4(${W}, ${E}, ${(-w.box[3]).toFixed(1)}, ${(-w.box[2]).toFixed(1)})`) : ''}${wood ? `  material.diffuse *= mix(1., (.80 + .40 * speck(p * 2.3)) * (.86 + .28 * speck(p * 7.)), 1. - smoothstep(70., 320., far_));
  material.diffuse /= mix(1., max(fsInput.attributes.color_0.r, .05), smoothstep(${(last * .75).toFixed(1)}, ${last.toFixed(1)}, far_));
` : ''}${firm ? `  f = .3 * f + .7 * smoothstep(${w.firm.map(v => v.toFixed(1)).join(', ')}, far_);      // the stone takes on a little of the ground's colour, but stays to be seen as long as the plaza
` : ''}  if (textureSize(u_g, 0).x < 2) { if (f > .5) discard; return; }      // the ground picture is late or did not come: the globe's own picture shows, never a white sheet
  material.diffuse = mix(material.diffuse, pow(texture(u_g, g).rgb, vec3(2.2)), f); }` }); }
// ---- trees and shrubs, each on its own place, for every place that has `plants`. One small list (tiles/models/<place>/<place>-trees.bin: squares of 220 m, a few bytes a plant) and a few shapes (<place>-tree.glb).
// The plants of a square, or of a few squares together, are put together here when you come near, drawn as copies of those shapes, and let go again when you leave. Each planting has its own forms, distances and look:
// head, each: bytes a square and a plant take in the list; tall: what one step of a square's height is; cells: how many squares (a side) go together in each form, close to far; keep: metres past its reach before a form is let go;
// cross: where a form starts under the one before it; slack: how far plants may stand above or below their square's height; sow: shape, place, size and turn of each plant; look: their shader
const PLANTS = {
  // Chichén Itzá's jungle: nine close shapes and a bush, three plain crowns further off; further still the land's own picture shows the same crowns from above. Close trees four squares together, the far ones nine: far fewer things to draw
  jungle: { head: 8, each: 6, tall: .1, cells: [2, 3], keep: 800, cross: .8, slack: 40, look: jungle, sow(q, t, size, put) { const n = q.n, d = q.d; for (let i = 0; i < n; i++) put(t ? 9 + i % 3 : d[5 * n + i], q.x + d[i] / 255 * size, q.z + d[2 * n + i] / 10, -q.y - d[n + i] / 255 * size, d[4 * n + i] / 30, d[3 * n + i] / 8, d[4 * n + i] / 30); } },
  // the hills at the Great Wall: leaf by leaf close by, fewer sprays in the middle distance, the simplest far off. There a square keeps at most 1,300 and 520 plants, a little wider, so the woods stay closed
  hills: { head: 10, each: 7, tall: 1, cells: [1, 1, 1], keep: 500, cross: .78, slack: 90, look: hills, sow(q, t, size, put, { near, mid }) { if (t && !q.trees) return; const at = i => q.d.subarray(i * q.n, i * q.n + q.n), [x, y, z, h, r, kind, up] = [0, 1, 2, 3, 4, 5, 6].map(at), n = t ? Math.min(q.trees, t === 1 ? 1300 : 520) : q.n, wide = t ? Math.min(1.8, Math.sqrt(q.trees / n)) : 1;
    for (let i = 0; i < n; i++) put(t === 0 ? kind[i] : t === 1 ? near + (kind[i] > 5 ? 3 : kind[i] === 3 || kind[i] === 4 ? 2 : i % 2) : near + mid + q.i % 2, q.x + x[i] / 255 * size, q.z + (z[i] + 256 * up[i]) / 10, -q.y - y[i] / 255 * size, r[i] / 30 * wide * (i & 1 ? -1 : 1), h[i] / 12, r[i] / 30 * wide, ((i * 137 + q.i * 61) % 101 / 101 - .5) * .6); } } };      // turned a little, every second one mirrored: the light in the colours still comes from the sun's side
function reach(w) { return FEWER ? w.plants.phone : w.plants.reach; }
function jungle(k, t) { const w = SPOTS[k], far = t > 0, [NEARBY, AFAR] = reach(w), [W, E, S, N] = w.box.map(v => v.toFixed(1)), m = v => v.toFixed(1); return new C.CustomShader({ uniforms: { u_g: ground_(k) }, varyings: { v_tint: C.VaryingType.VEC3 },
  // a tree's own tone: the true colour of the ground picture there, and uneven light from bough to bough (worked out at the corners, which is far cheaper than at every point)
  vertexShaderText: `${SPECK}
  void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput) { vec3 p = vsInput.attributes.positionMC; float d = length((czm_modelView * vec4(p, 1.)).xyz); v_tint = vec3(1.);
  if (${far ? `d < ${m(NEARBY * .74)} || d > ${m(AFAR * 1.04)}` : `d > ${m(NEARBY * 1.06)}`}) { vsOutput.positionMC = vec3(0., -60., 0.); return; }
  vec2 g = vec2((p.x - (${W})) / (${E} - (${W})), 1. - (${N} + p.z) / (${N} - (${S})));
  v_tint = (${far ? '.62 + .78' : '.8 + .4'} * speck(p * .5 + 7.))${far ? '' : ' * (.72 + .56 * speck(p * 3.1))'} * mix(vec3(1.), clamp(pow(textureLod(u_g, g, 0.).rgb, vec3(2.2)) / vec3(${w.plants.leaf.join(', ')}), vec3(.6), vec3(1.3)), .6) * ${far ? '.46' : '.56'} * (1. + .16 * sin(p.x * .33 + 2. * sin(p.z * .21)) * sin(p.z * .29 + 2. * sin(p.x * .17))); }`,
  fragmentShaderText: `${far ? SPECK : ''}
  void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) { vec3 p = fsInput.attributes.positionMC, v = fsInput.attributes.positionEC; float d = length(v), o = 1.;
  ${far ? '' : 'if (fsInput.attributes.color_0.a > .9) { vec3 q = cross(dFdx(v), dFdy(v)); o = abs(dot(normalize(q), v)) / d; }      // a leaf card seen from its side would be a streak: it is left out\n  if (material.alpha < .42 || o < .22) discard;'}
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), e = smoothstep(${m(NEARBY * .82)}, ${m(NEARBY)}, d);
  if (${far ? `n >= e || n < smoothstep(${m(AFAR * .8)}, ${m(AFAR)}, d)` : 'n < e'}) discard;
  ${far ? `float l = mix(.5, speck(p * 1.7), 1. - smoothstep(300., 1100., d)), c = 1. - smoothstep(450., 1000., d); material.diffuse *= (.42 + 1.16 * l) * v_tint * vec3(.99, 1., 1.); if (c > 0.) material.diffuse *= 1. + c * (1.5 * speck(p * vec3(4.6, 6.2, 4.6)) - .75);`
    : 'if (o < .2 + .5 * material.diffuse.g) discard; material.diffuse *= v_tint;'} }` }); }
function hills(k, t) { const w = SPOTS[k], R = reach(w), [W, E, S, N] = w.box.map(v => v.toFixed(1)), n = v => v.toFixed(1), a = t ? R[t - 1] : 0, b = R[t]; return new C.CustomShader({ uniforms: { u_g: ground_(k) },
  vertexShaderText: `void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput) { vec3 p = vsInput.attributes.positionMC; float d = length((czm_modelView * vec4(p, 1.)).xyz); if (d > ${n(b * 1.05)} || d < ${n(a * .72)}) vsOutput.positionMC = vec3(0., -90., 0.); }`,
  fragmentShaderText: `${SPECK}
  void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) { vec3 p = fsInput.attributes.positionMC, e = fsInput.attributes.positionEC; float d = length(e), n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  if (n < smoothstep(${n(b * .88)}, ${n(b)}, d)${t ? ` || n >= smoothstep(${n(a * .88)}, ${n(a)}, d)` : ''}) discard;
  if (fsInput.attributes.color_0.a > .98) { vec3 q = normalize(cross(dFdx(e), dFdy(e))); if (n > smoothstep(.10, .34, abs(dot(q, e / d)))) discard; }      // a spray of leaves seen from its edge is only a streak: leave it out
  float cover = clamp(material.alpha / fsInput.attributes.color_0.a, .12, 1.); material.diffuse *= pow(cover, -2.2);      // empty dots of the leaf sheet count as black in its smaller pictures: give the leaves their own colour back
  material.alpha = min(1., material.alpha * (1. + d * ${['.0035', '.0022', '.0009'][t]}));      // small pictures of leaves thin out: keep the crowns as full as close by
  vec3 far = pow(texture(u_g, vec2((p.x - (${W})) / (${E} - (${W})), 1. - (${N} + p.z) / (${N} - (${S})))).rgb, vec3(2.2)) / vec3(${w.plants.leaf.join(', ')});
  float own = speck(vec3(p.x * .23, 3., p.z * .23)), patch_ = speck(vec3(p.x * .03, 9., p.z * .03)), k = .65 * own + .35 * patch_;      // neighbours differ: darker blue-green to lighter yellow-green
  material.diffuse *= mix(vec3(.66, .80, .80), vec3(1.26, 1.14, .90), smoothstep(.22, .78, k)) * mix(vec3(1.), clamp(far, vec3(.55), vec3(1.5)), .6) * ${['.38', '.33', '.27'][t]};
  material.diffuse = mix(material.diffuse, far * vec3(${w.plants.leaf.join(', ')}), .85 * smoothstep(${n(w.land[0])}, ${n(w.land[1])}, d)); }` }); }
async function planting(k, F) { const get = async f => new Uint8Array(await new Response(f).arrayBuffer()), url = f => A(`tiles/models/${k}/${k}-${f}`), [z, t] = await Promise.all([fetch(url('trees.bin')).then(r => get(r.body.pipeThrough(new DecompressionStream('deflate')))), fetch(url('tree.glb')).then(r => get(r.body))]);
  const v = new DataView(z.buffer), n = v.getUint16(0, true), size = v.getUint16(2, true), squares = []; for (let i = 0, o = 4 + F.head * n; i < n; i++) { const q = 4 + F.head * i, c = v.getUint16(q + 6, true); squares.push({ x: v.getInt16(q, true), y: v.getInt16(q + 2, true), z: v.getInt16(q + 4, true) * F.tall, n: c, trees: F.head > 8 ? v.getUint16(q + 8, true) : c, i, d: z.subarray(o, o += F.each * c) }); }
  const cells = n => { if (n === 1) return squares.map(q => ({ x: q.x, y: q.y, w: size, of: [q] })); const M = {}, w = size * n; for (const q of squares) { const x = Math.floor(q.x / w) * w, y = Math.floor(q.y / w) * w; (M[x + ',' + y] ??= { x, y, w, of: [] }).of.push(q); } return Object.values(M); };
  const forms = F.cells.map(cells); for (const c of forms.flat()) { c.lo = Math.min(...c.of.map(q => q.z)) - F.slack; c.hi = Math.max(...c.of.map(q => q.z)) + F.slack; }
  const j = new DataView(t.buffer).getUint32(12, true); return { size, forms, tree: JSON.parse(new TextDecoder().decode(t.subarray(20, 20 + j))), base: t.length - 28 - j, url: URL.createObjectURL(new Blob([t.subarray(28 + j)])), coming: 0 }; }
function grove(W, F, cell, t) {      // the shapes, each with the places, sizes (and turns) of its own plants: an ordinary model file, made in memory. Shapes and leaves have one address for all cells, so the graphics chip holds them once
  const by = W.tree.nodes.map(() => []); for (const q of cell.of) F.sow(q, t, W.size, (node, ...v) => by[node].push(v), W.tree.extras ?? {});
  const J = structuredClone(W.tree), f = []; let o = 0; const put = (a, type, c) => { J.bufferViews.push({ buffer: 1, byteOffset: o, byteLength: a.byteLength }); J.accessors.push({ bufferView: J.bufferViews.length - 1, componentType: 5126, count: a.length / c, type }); f.push(a); o += a.byteLength; return J.accessors.length - 1; };
  J.nodes = J.nodes.flatMap((m, s_) => { const L = by[s_]; if (!L.length) return []; const turned = L[0].length > 6, T = new Float32Array(L.length * 3), S = new Float32Array(L.length * 3), U = new Float32Array(turned ? L.length * 4 : 0); L.forEach((v, e) => { T.set(v.slice(0, 3), 3 * e); S.set(v.slice(3, 6), 3 * e); if (turned) U.set([0, Math.sin(v[6]), 0, Math.cos(v[6])], 4 * e); });
    return [{ ...m, extensions: { EXT_mesh_gpu_instancing: { attributes: { TRANSLATION: put(T, 'VEC3', 3), ...(turned ? { ROTATION: put(U, 'VEC4', 4) } : {}), SCALE: put(S, 'VEC3', 3) } } } }]; }); if (!o) return null;
  J.scenes[0].nodes = J.nodes.map((_, i) => i); (J.extensionsUsed ??= []).push('EXT_mesh_gpu_instancing'); (J.extensionsRequired ??= []).push('EXT_mesh_gpu_instancing'); const own = URL.createObjectURL(new Blob(f)); J.buffers = [{ byteLength: W.base, uri: W.url }, { byteLength: o, uri: own }];
  return [URL.createObjectURL(new Blob([JSON.stringify(J)])), own]; }
const woods = {}, invT = new C.Matrix4(); let coming = 0;
async function plants() { for (const k in SPOTS) { const w = SPOTS[k], F = w.plants && PLANTS[w.plants.as]; if (!F) continue;
  const st = built[`${k}/${k}-stone`]; if (!st?.full || w.parts.some(p => { const m = built[`${k}/${k}-${p}`]; return m && !m.full; })) continue;      // the plants wait until the stone and all its ground are there
  const R = reach(w), M = st.modelMatrix, eye = () => C.Matrix4.multiplyByPoint(C.Matrix4.inverseTransformation(M, invT), cam.positionWC, new C.Cartesian3()); if (!woods[k] && C.Cartesian3.magnitude(eye()) > R.at(-1) + 4e3) continue;
  const W = await (woods[k] ??= planting(k, F).catch(e => console.warn(k, e))); if (!W) { delete woods[k]; continue; } if (W.gone || built[`${k}/${k}-stone`] !== st) continue;      // not fetched: tried again at the next move; left meanwhile: nothing to do
  const e = eye(); for (let t = 0; t < R.length; t++) { const gap = q => Math.hypot(q.x + q.w / 2 - e.x, q.y + q.w / 2 - e.y); W.forms[t].sort((a, b) => gap(a) - gap(b));      // the nearest first
    for (const c of W.forms[t]) { if (c.none) continue; const d = Math.hypot(Math.max(c.x - e.x, 0, e.x - c.x - c.w), Math.max(c.y - e.y, 0, e.y - c.y - c.w), Math.max(c.lo - e.z, 0, e.z - c.hi)), end = Math.hypot(Math.max(Math.abs(c.x - e.x), Math.abs(c.x + c.w - e.x)), Math.max(Math.abs(c.y - e.y), Math.abs(c.y + c.w - e.y)), Math.max(Math.abs(c.lo - e.z), Math.abs(c.hi - e.z))), on = st.show && d < R[t] && (!t || end > R[t - 1] * F.cross);
      if (on && !c.m && coming < 12) { const made = grove(W, F, c, t); if (!made) { c.none = true; continue; } const me = c.m = { show: true }; coming++; W.coming++; let open = true; const done = () => { if (!open) return; open = false; coming--; W.coming--; made.forEach(u => URL.revokeObjectURL(u)); }; me.done = done;
        C.Model.fromGltfAsync({ url: made[0], modelMatrix: M, upAxis: C.Axis.Y, forwardAxis: C.Axis.X, scene: s, backFaceCulling: false, incrementallyLoadTextures: false, customShader: (melts[k] ??= {})['plants' + t] ??= F.look(k, t) }).then(a => { if (W.gone) { a.destroy(); done(); models(); return; } a.done = done; c.m = s.primitives.add(a); a.readyEvent.addEventListener(() => { done(); plants(); s.requestRender(); }); s.requestRender(); }).catch(x => { done(); console.warn('plants', x); }); }
      else if (c.m?.modelMatrix) { c.m.show = on; if (d > R[t] + F.keep) drop(c); } } } } }
function drop(c) { if (c.m?.modelMatrix) { c.m.done(); s.primitives.remove(c.m); } c.m = undefined; }
// ---- fetching and giving back. CLOSE, LEAVE: houses and the trees, walls and ground round the Colosseum and the Taj. Everything else of a place is given back (memory too) once you are well away; what the browser keeps makes coming back quick.
// On a computer Giza's models are only hidden, as before
const city = k => SPOTS[home(k)]?.city && k !== 'rome/rome-stone', SMALL = k => /^(land\/|sphinx|plateau\/giza-(stones|tombs))/.test(k) || !!SPOTS[home(k)] && k !== 'rome/rome-stone', NEAR = 1.2e4, CLOSE = 7e3, LEAVE = 1.1e4;
const ours = k => LIGHT || !!SPOTS[home(k)] || k === 'taj', leaveAt = k => city(k) ? LEAVE : SMALL(k) ? 2.5e4 : 1.2e5, flat = (lon, lat, x, y) => Math.hypot((lon - x) * 111320 * Math.cos(rad(y)), (lat - y) * 111070);
const away = (x, y) => { const [lon, lat, D] = focus(); return Math.max(D, flat(lon, lat, x, y)); };      // how far what you look at is
const gone = (k, x, y) => { const c = cam.positionCartographic; return Math.min(away(x, y), Math.max(c.height, flat(deg(c.longitude), deg(c.latitude), x, y))) > leaveAt(k); };      // and you yourself are: looking up to the skyline does not count as leaving
function tidy() { for (const [k, x, y] of MODELS) if (ours(k) && built[k]?.modelMatrix && gone(k, x, y)) { s.primitives.remove(built[k]); delete built[k]; }
  if (LIGHT && !Object.keys(built).some(k => /^(plateau|land)\//.test(k))) for (const a in sands) { sands[a].destroy(); delete sands[a]; }
  for (const k in SPOTS) { if (!melts[k] && !woods[k] || [...SPOTS[k].parts, ...(SPOTS[k].small ?? [])].some(p => built[`${k}/${k}-${p}`])) continue;      // the last piece has gone: the plants, the lists and the pictures go too
    const W = woods[k]; if (W) { delete woods[k]; W.then(W => { if (!W) return; W.gone = true; W.forms.flat().forEach(drop); URL.revokeObjectURL(W.url); leaving[k] = W; tidy(); }); continue; } if (leaving[k]?.coming) continue; delete leaving[k];
    for (const m of Object.values(melts[k])) m.destroy(); delete melts[k]; } }
const sands = {}, grains = (...a) => LIGHT ? sands[a] ??= sand(...a) : sand(...a);      // on a phone Giza's pieces share one picture of sand grains
const leaving = {}; const slanted = k => SPOTS[home(k)]?.rock && !/trees$/.test(k);      // rock and walls are sharpened at a slant (when the shapes are there, and again when the last picture is); the trees stay soft, as they were approved
async function models() { let [lon, lat, D] = focus(); tidy(); if (!Q.has('models') || D > 9e4) { g.depthTestAgainstTerrain = false; for (const k in built) if (built[k].show !== undefined) built[k].show = false; plants(); return; }
  g.depthTestAgainstTerrain = true;      // what is under the sand stays hidden
  for (const [k, x, y, z, within] of MODELS) { if (Math.abs(lon - x) > 1 || Math.abs(lat - y) > 1) continue; if (built[k]) { built[k].show = !within || D < within * 1.15; continue; } if (D > (within ?? NEAR) && SMALL(k) || city(k) && away(x, y) > CLOSE || ours(k) && away(x, y) > leaveAt(k) * .8) continue;
    built[k] = {}; const h = z ?? await heightAt(x, y).catch(() => 0), m = await C.Model.fromGltfAsync({ url: file(k), modelMatrix: C.Transforms.eastNorthUpToFixedFrame(C.Cartesian3.fromDegrees(x, y, h - .5)), upAxis: C.Axis.Y, forwardAxis: C.Axis.X, scene: s, backFaceCulling: false, customShader: k === 'land/sphinx-ground' ? (Q.has('plateau') ? grains('99.', 496.79, 25.5) : grains(SPHINX)) : /^plateau.*\d$/.test(k) ? grains(PLATEAU) : k === 'taj' ? TAJ : melt(k) }).catch(e => { console.warn(k, e); return null; });
    if (!m) { delete built[k]; continue; } built[k] = s.primitives.add(m); m.readyEvent.addEventListener(() => { if (slanted(k)) crisp(m); s.requestRender(); }); m.texturesReadyEvent.addEventListener(() => { m.full = true; if (slanted(k)) crisp(m); if (SPOTS[home(k)]?.plants) plants(); s.requestRender(); }); s.requestRender();
    if (ours(k)) { [lon, lat, D] = focus(); tidy(); if (D > 9e4) return; } }      // you may have flown on while it was fetched
  plants(); }
// air between you and the mountains behind a Wonder: bluer and paler with distance, only beside a place that asks for it (haze: metres), gone again as you rise
let air; function haze(lon, lat, D) { const w = Q.has('wonders3d') && Object.values(SPOTS).find(w => w.haze && Math.hypot(lon - w.at[0], lat - w.at[1]) < .12), t = w && s.logarithmicDepthBuffer ? C.Math.clamp((1.1e4 - D) / 6e3, 0, 1) : 0, a = t * t * (3 - 2 * t); if (!a && !air) return; if (!w) { s.postProcessStages.remove(air); air = undefined; return; }      // at another place nothing of it is left
  air ??= s.postProcessStages.add(new C.PostProcessStage({ uniforms: { u_a: 0, u_L: 1e4 }, fragmentShader: `uniform sampler2D colorTexture, depthTexture; uniform float u_a, u_L; in vec2 v_textureCoordinates; void main() { vec4 c = texture(colorTexture, v_textureCoordinates); float d = texture(depthTexture, v_textureCoordinates).r; out_FragColor = c; if (d >= 1.) return; vec2 q = (v_textureCoordinates * 2. - 1.) / vec2(czm_projection[0][0], czm_projection[1][1]); float z = czm_currentFrustum.x + exp2(d * czm_log2FarDepthFromNearPlusOne) - 1., r = max(0., z * length(vec3(q, 1.)) - 350.); vec3 k = exp(-r / u_L * vec3(.80, .98, 1.30)); out_FragColor.rgb = mix(c.rgb, c.rgb * k + vec3(.56, .69, .84) * (1. - k), u_a); }` }));
  air.enabled = a > 0; air.uniforms.u_a = a; if (w) air.uniforms.u_L = Math.max(w.haze, D * 3.6); }
// walls seen at a slant keep their stones instead of a grey smear (Cesium has no public setting for a model's own pictures)
function crisp(m) { for (const { texture: t } of m._loader?._textureLoaders ?? []) if (t?.sampler) { const q = t.sampler; t.sampler = new C.Sampler({ wrapS: q.wrapS, wrapT: q.wrapT, minificationFilter: q.minificationFilter, magnificationFilter: q.magnificationFilter, maximumAnisotropy: 8 }); } }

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
  trim(); models(); wallLine();
  const c = cam.positionCartographic, h = c.height, [lon, lat, D] = focus(), H = far(); let near = 330e3; haze(deg(c.longitude), deg(c.latitude), Math.min(D, h));
  const lean = 1 - C.Math.clamp((h - 2.5e6) / 4.5e6, 0, 1); ctl.maximumTiltAngle = beside(lon, lat) && D < 4e3 ? rad(84) : rad(Math.max(.5, LEAN * lean * lean * (3 - 2 * lean)));
  for (const b of boxes) { const [W, S, E, N] = b.box, in_ = lon > W && lon < E && lat > S && lat < N;
    // Ethan 12-18 8:33 AM "it's not even scalable": the close-up limit used to switch on only once the camera stood exactly over a small detail
    // area (Chichén Itzá's is 60 km), so near one you stopped at 330 km. Now the limit eases down over the last 250 km toward the area.
    const gap = in_ ? 0 : 111e3 * Math.hypot(Math.max(0, W - lon, lon - E) * Math.cos(rad(lat)), Math.max(0, S - lat, lat - N)), t = C.Math.clamp(gap / 250e3, 0, 1);
    near = Math.min(near, near_(b) + (330e3 - near_(b)) * t * t * (3 - 2 * t));
    const top = b.zmax > 13 ? 70e3 : 1.6e6, a = C.Math.clamp((top - D) / (top * .55), 0, 1), show = a > 0 && Math.abs(lat - (S + N) / 2) < 12 && Math.abs(((lon - (W + E) / 2 + 540) % 360) - 180) < 14; b.l.alpha = a * a * (3 - 2 * a); if (b.l.show !== show) { b.l.show = show; s.requestRender(); } }
  let by = [...new Set(boxes.filter(b => b.l.show && BY[b.name] && Math.abs(lat - b.box[1]) < .6 && Math.abs(lon - b.box[0]) < .6).map(b => BY[b.name]))].map(t => ' · Close photo: ' + t + ', adapted').join('') + (here_ => (here_.length ? ' · Plans © OpenStreetMap contributors' : '') + [...new Set(here_.map(k => SPOTS[k].credit).filter(Boolean))].map(t => ' · ' + t).join(''))(Object.keys(SPOTS).filter(k => SPOTS[k].parts.some(p => built[`${k}/${k}-${p}`]?.show) && Math.min(away(...SPOTS[k].at), Math.max(h, flat(deg(c.longitude), deg(c.latitude), ...SPOTS[k].at))) < NEAR)); if (WALL.on && !by.includes('OpenStreetMap')) by += ' · Great Wall line © OpenStreetMap contributors'; if (by.split('OpenStreetMap contributors').length > 2) by = by.replace(' · Plans © OpenStreetMap contributors', ''); if (by !== credited) { credited = by; $('#credit').textContent = credits.lastChild.textContent = CREDIT + by; }
  if (Q.has('wonders3d') && beside(lon, lat)) near = 180;      // beside a Wonder in 3D you may come right up to it
  ctl.minimumZoomDistance = near; ctl.maximumZoomDistance = H * 1.12;
  lines.show = dots.show = people.show = !(from && h < 9e4) && !STILL; dusk.appearance.material.uniforms.strength = C.Math.clamp((h - 3e5) / 2e6, 0, 1); dusk.show = h > 3e5; rim.appearance.material.uniforms.strength = C.Math.clamp((h - 6e5) / 3e6, 0, 1); rim.show = h > 6e5; { const v = C.Math.clamp((h - 1.5e6) / 4.5e6, 0, 1), P = cam.positionWC, up_ = C.Cartesian3.normalize(P, eye3), near_pole = Math.abs(lat) > 12 || h > 5e6, dark = C.Cartesian3.dot(up_, sunDir) < .75; aurora.appearance.material.uniforms.strength = v; aurora.show = v > 0 && near_pole && dark && !Q.has('noaurora'); } s.skyAtmosphere.show = h < 3e6; sky.show = h > 2e5;
  const k = C.Math.clamp((h - 5e5) / 3.5e6, 0, 1), was = clouds.appearance.material.uniforms.strength; clouds.appearance.material.uniforms.strength = k; clouds.show = k > 0;
  const n = C.Math.clamp((h - 2.5e5) / 1.5e6, 0, 1); for (const l of day) { l.nightAlpha = 1 - .9 * n; l.brightness = .93 + .16 * C.Math.clamp((h - 1e6) / 8e6, 0, 1); } night.nightAlpha = n; g.lightingFadeOutDistance = 6378137 + 2e5; g.lightingFadeInDistance = 6378137 + 1.8e6; 
  if (mode !== 'live' && hour === null) sun(); if (was !== k) s.requestRender();
}
// Ethan, 2026-12-17: full sharpness at all times. This globe never drops sharpness while it moves.
cam.percentageChanged = .002; cam.changed.addEventListener(tick);
// Ethan 12-20 9:00 AM: a refresh comes back to the route and the view you were looking at (kept in this browser only)
const KEEP = { get: k => { try { return localStorage.getItem('innerise.globe.' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('innerise.globe.' + k, v); } catch {} },
  view() { const v = JSON.parse(KEEP.get('view') || 'null'); if (!v || Q.has('at')) return; cam.setView({ destination: C.Cartesian3.fromDegrees(v.lon, v.lat, v.h), orientation: { heading: v.hd, pitch: v.pt, roll: 0 } }); tick(); s.requestRender(); } };
cam.moveEnd.addEventListener(() => { if (from || !R) return; const c = cam.positionCartographic; KEEP.set('view', JSON.stringify({ lon: deg(c.longitude), lat: deg(c.latitude), h: c.height, hd: cam.heading, pt: cam.pitch })); });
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
// the credits while a place is open: the journey card with its credit line is away then, so the place's card carries the same text. Where there is room all of it, on phones the word Credits, which opens and closes it
const credits = document.createElement('div'); credits.className = 'credits'; credits.innerHTML = '<p role="button" tabindex="0" aria-expanded="false">Credits</p><p></p>'; credits.lastChild.textContent = $('#credit')?.textContent ?? ''; stop.append(credits);
const openCredits = on => { credits.classList.toggle('open', on); credits.firstChild.setAttribute('aria-expanded', on); if (!on) credits.lastChild.scrollTop = 0; };
credits.firstChild.onclick = () => openCredits(!credits.classList.contains('open')); credits.firstChild.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCredits(!credits.classList.contains('open')); } };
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
const SAT = 'Satellogic EarthView (CC BY 4.0)', RIO = 'Prefeitura do Rio, IPP (CC BY 4.0)', PERU = 'Ministerio de Defensa del Perú (PerúSAT-1, CC BY 2.0) and CBERS-4A, INPE (CC BY 4.0) · Contains modified Copernicus Sentinel data 2020–2026', BY = { 'chichen-mid': 'Contains modified Copernicus Sentinel data 2018–2026', 'chichen-photo': 'fine detail: Fuente: INEGI, Ortofotos 1:10 000 · tree heights: Meta and World Resources Institute (CC BY 4.0)', 'giza-close': SAT + ' · Tomb and temple plans © OpenStreetMap contributors', 'rome-close': SAT + (Q.has('wonders3d') ? ' · Colosseum plan © OpenStreetMap contributors' : ''), 'petra-close': 'Contains CBERS-4 imagery, INPE, Brazil (CC BY 4.0)', 'taj-mid': 'Contains modified Copernicus Sentinel data 2021–2026', 'taj-photo': 'fine detail: image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center (ISS022-E-99822 to 99830, 2010)', 'taj-close': 'ground drawn from the plan © OpenStreetMap contributors', 'redeemer-mid': RIO, 'redeemer-close': RIO, 'redeemer-near': RIO, 'machu-close': PERU, 'machu-mid': PERU }, CREDIT = $('#credit')?.textContent; let credited = '';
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
async function visit(q, secs = 2.8) { still(); if (!from) from = spot(); sceneIn(q, secs); document.body.classList.add('visit'); app?.({ visit: true }); place(); w.resize(); const d = WONDERS.find(d => d.name === q.name); if (!d) return go([q.lon, q.lat, 7e5], secs); const g_ = await heightAt(d.lon, d.lat).catch(() => 0); if (from && Q.has('wonders3d') && VIEWS[q.name]) return side(viewOf(q.name), secs, upright() && !!TALL[q.name]); if (from) return go([d.lon, d.lat, g_ + Math.max(9e3, limAt(d.lon, d.lat))], secs); }
// with the Wonders in 3D a visit ends beside the place, seen from an angle, so its buildings stand up (Ethan 12-19, 11:52 PM: the better globe on the main site). lon, lat, distance, lean, turn
const VIEWS = { 'Great Pyramid of Giza': [31.1325, 29.9755, 1900, 55, 20], 'Colosseum': [12.4922, 41.8902, 900, 55, 0], 'Taj Mahal': [78.0421, 27.1738, 1100, 55, 0], 'Christ the Redeemer': [-43.2105, -22.9519, 1500, 55, 20], 'Chichén Itzá': [-88.56885, 20.68318, 1100, 50, 0], 'Petra': [35.4474, 30.325, 5000, 52, 20], 'Machu Picchu': [-72.545, -13.1631, 1500, 50, 0], 'Great Wall of China (Badaling)': [116.0069, 40.3542, 2200, 52, 0] };
// an upright phone stands much closer, so the building itself fills the space above the card (Ethan 12-20: not a far-off patch). The computer's views above stay as they are
const TALL = { 'Colosseum': [12.49225, 41.89022, 520, 60, 100], 'Taj Mahal': [78.04217, 27.1746, 520, 66, 0], 'Chichén Itzá': [-88.56857, 20.68286, 230, 62, -29], 'Machu Picchu': [-72.5452, -13.1636, 620, 58, 340], 'Great Wall of China (Badaling)': [116.0086, 40.3556, 420, 62, 60] };
const upright = () => innerHeight > innerWidth, viewOf = n => upright() && TALL[n] || VIEWS[n];
async function side([lon, lat, dist, lean, turn_], secs, own) { const z = await heightAt(lon, lat).catch(() => 0), p = rad(90 - lean), h = rad(turn_), m = C.Transforms.eastNorthUpToFixedFrame(C.Cartesian3.fromDegrees(lon, lat, z)), k = upright() && !own ? 1.5 : 1, r = dist * k, to = C.Matrix4.multiplyByPoint(m, new C.Cartesian3(-r * Math.sin(h) * Math.cos(p), -r * Math.cos(h) * Math.cos(p), r * Math.sin(p)), new C.Cartesian3()), o = { heading: h, pitch: -p, roll: 0 };
  cam.cancelFlight(); ctl.minimumZoomDistance = 1; return new Promise(ok => secs ? cam.flyTo({ destination: to, orientation: o, duration: secs, complete: () => { tick(); ok(); } }) : (cam.setView({ destination: to, orientation: o }), tick(), s.requestRender(), ok())); }
function limAt(lon, lat) { return near_(boxes.filter(b => lon > b.box[0] && lon < b.box[2] && lat > b.box[1] && lat < b.box[3]).sort((x, y) => y.zmax - x.zmax)[0] || { box: [lat, lat, lat, lat], zmax: 0 }); }
// the place's own small picture, never the last place's: the space stays empty until it has loaded (12-20: going from Giza to the Colosseum showed the pyramids for up to 16 s)
function cardArt(i, art) { const u = art ? A(`art/${art}.webp`) : ''; i.hidden = !art; if (!art || i.dataset.art === art) return; i.dataset.art = art; i.style.visibility = 'hidden'; const get = left => { const n = new Image(); n.fetchPriority = 'high'; n.onload = () => { if (i.dataset.art === art) { i.src = n.src; i.decode().catch(() => {}).then(() => { if (i.dataset.art === art) i.style.visibility = ''; }); } }; n.onerror = () => { if (i.dataset.art !== art) return; if (left) setTimeout(get, 700, left - 1); else delete i.dataset.art; }; n.src = u; }; get(3); }
function card(q, m, now) { const got = total >= m, el = k => stop.querySelector(k); menu(false); openCredits(false); cardArt(el('img'), q.art); el('b').textContent = q.name; el('span').textContent = q.place || ''; el('em').textContent = q.extra ? '' : (m > 0 ? `${miles(m)} along the route · ` : '') + (now ? 'You made it!' : got ? 'Reached' : `${miles(m - total)} to go`); el('p').textContent = [q.about, q.fact].filter(Boolean).join(' '); el('p').hidden = !q.about; stop.hidden = !!app; app?.({ card: { name: q.name, place: q.place || '', art: q.art || '', state: el('em').textContent, about: el('p').textContent } }); }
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
const at0 = Q.get('at'); app?.({ routes: ADV.map(a => { const r = routeOf(a); return { id: a.id, name: a.name, metres: r.L }; }) }); light(mode); if (Q.has('sun')) { hour = +Q.get('sun'); $('#sun').value = hour; sun(); } await choose(Q.get('route') || KEEP.get('route') || 'wonders', 0); place(); w.resize(); await go([here[0], here[1], 2.2e6], 0); KEEP.view();   // Ethan 12-20 9:00 AM: opens on Seven Wonders, then on whatever route and view you last left it at;   // Ethan 12-18 8:40 AM: it opens where you have got to on the route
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
