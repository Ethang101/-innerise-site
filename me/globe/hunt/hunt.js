// The Global Treasure Hunt (TEST) — the page around the shared globe (globe.js, unchanged). The server (/api/hunt/) decides
// everything: this page only shows the step the player is on and asks the server about every answer.
const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s);
const PLAYER = (Q.get('player') || 'ethan').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32) || 'ethan';
const KEY = 'innerise.hunt.test.' + PLAYER, PICS = 'innerise.hunt.test.pictures.' + PLAYER;
const MODELS = 'hunt/models/', MV = 'm1';

// ---------------------------------------------------------------- the globe, without its journey drawing
const say0 = (t) => { const e = $('#say'); e.hidden = !t; e.textContent = t || ''; };
new MutationObserver(() => { if (document.body.dataset.error) say0('The globe could not load. Please refresh the page.'); }).observe(document.body, { attributes: true, attributeFilter: ['data-error'] });
new MutationObserver(() => { document.body.classList.add('on'); say0(''); }).observe(document.querySelector('#card strong'), { childList: true });
// the globe needs a journey to start; this one is never shown (its line, dots and traveler are hidden below)
await window.startGlobe({ base: window.GLOBE_DATA, race: { route: 'classic', start: { lat: -48.8767, lon: -123.3933, name: 'Point Nemo' }, metres: 0, units: 'mi' } });
while (!window.G || !document.body.dataset.ready) { if (document.body.dataset.error) throw new Error('globe'); await new Promise((r) => setTimeout(r, 60)); }
const C = Cesium, s = G.scene, cam = s.camera, ctl = s.screenSpaceCameraController, rad = C.Math.toRadians, deg = C.Math.toDegrees;
for (let i = 0; i < s.primitives.length; i++) { const p = s.primitives.get(i); if (p instanceof C.PolylineCollection && p.length === 4 || p instanceof C.PointPrimitiveCollection || p instanceof C.BillboardCollection) { p.show = false; p.update = ((u) => function (f) { this.show = false; return u.call(this, f); })(p.update); } }
s.requestRender();

// ---------------------------------------------------------------- talking to the server
let token = null, V = null, busy = false;
try { token = localStorage.getItem(KEY); } catch {}
async function api(what, body = {}) {
  busy = true; document.body.classList.add('busy');
  try {
    const r = await fetch('/api/hunt/' + what, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, token }) });
    const o = await r.json().catch(() => ({ error: 'The treasure hunt server did not answer.' }));
    if (o.token) { token = o.token; try { localStorage.setItem(KEY, token); } catch {} }
    if (o.view) V = o.view;
    o.status = r.status; return o;
  } catch { return { error: 'No connection to the treasure hunt server.' }; }
  finally { busy = false; document.body.classList.remove('busy'); }
}

// ---------------------------------------------------------------- the page's own pieces
document.body.insertAdjacentHTML('beforeend', `
<button class="glass" id="hhead" aria-label="Your expedition"><b>The Global Treasure Hunt</b><span></span><div class="marks"><i></i><i></i><i></i></div></button>
<button class="glass" id="hbtn" aria-label="The riddle" title="The riddle"><svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" opacity=".0"/><path d="M14.8 9.2l-1.9 4.7-4.7 1.9 1.9-4.7z"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4"/></svg></button>
<section class="glass" id="hpanel" hidden></section>
<div id="hcross" hidden></div><div id="hlabels"></div>
<p class="glass" id="hsay" role="status" hidden></p>
<aside class="glass" id="hdialog" hidden></aside>
<aside class="glass" id="hreveal" hidden></aside>`);
const panel = $('#hpanel'), sayEl = $('#hsay'), dialog = $('#hdialog'), reveal = $('#hreveal');
let sayT = 0; function say(t, ms = 5200) { clearTimeout(sayT); sayEl.textContent = t; sayEl.hidden = !t; if (t) sayT = setTimeout(() => { sayEl.hidden = true; }, ms); }
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mmss = (n) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
const NAMES = { ethan: 'Ethan', michelle: 'Michelle', jules: 'Jules' };
let show = 'riddle';                         // which page of the panel is open: riddle | journal
$('#hbtn').onclick = () => { if (!panel.hidden && show === 'riddle') panel.hidden = true; else { show = 'riddle'; draw(); panel.hidden = false; } };
$('#hhead').onclick = () => { if (!panel.hidden && show === 'journal') panel.hidden = true; else { show = 'journal'; draw(); panel.hidden = false; } };

// a postage stamp for each find: drawn here, from the server's own code and date
function stamp(f, w = 74) {
  const h = Math.round(w * 1.22), id = 'st' + Math.random().toString(36).slice(2, 7), hole = [];
  for (let x = 6; x < w - 2; x += 6.2) hole.push(`<circle cx="${x}" cy="0" r="2.2"/><circle cx="${x}" cy="${h}" r="2.2"/>`);
  for (let y = 6; y < h - 2; y += 6.2) hole.push(`<circle cx="0" cy="${y}" r="2.2"/><circle cx="${w}" cy="${y}" r="2.2"/>`);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Stamp ${esc(f.stamp.code)}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe9f5"/><stop offset="1" stop-color="#b8cbe2"/></linearGradient><mask id="${id}m"><rect width="${w}" height="${h}" rx="5" fill="#fff"/><g fill="#000">${hole.join('')}</g></mask></defs>
  <g mask="url(#${id}m)"><rect width="${w}" height="${h}" rx="5" fill="#f4f7fb"/><rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="4" fill="url(#${id})"/>
  <path d="M5 ${h * .62} L${w * .3} ${h * .36} L${w * .45} ${h * .5} L${w * .62} ${h * .28} L${w - 5} ${h * .58} L${w - 5} ${h - 5} L5 ${h - 5}Z" fill="#2c4a72"/><path d="M${w * .52} ${h * .36} L${w * .62} ${h * .28} L${w * .72} ${h * .38} L${w * .66} ${h * .35} L${w * .6} ${h * .4}Z" fill="#f4f7fb"/>
  <text x="${w / 2}" y="${h * .2}" text-anchor="middle" font-family="Inter,-apple-system,sans-serif" font-size="${w * .12}" font-weight="700" fill="#1d3557">${esc(f.stamp.country.toUpperCase())}</text>
  <text x="${w / 2}" y="${h - 16}" text-anchor="middle" font-family="Inter,-apple-system,sans-serif" font-size="${w * .1}" font-weight="600" fill="#eef3fb">${esc(f.stamp.code)}</text>
  <text x="${w / 2}" y="${h - 8}" text-anchor="middle" font-family="Inter,-apple-system,sans-serif" font-size="${w * .085}" fill="#cfdcec">${esc(f.stamp.date)}</text></g></svg>`;
}
function medal(m, w = 120) {
  return `<svg width="${w}" height="${w}" viewBox="0 0 120 120" role="img" aria-label="${esc(m.name)}"><defs><radialGradient id="md" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c9d4e2"/><stop offset="1" stop-color="#7d8ea6"/></radialGradient><linearGradient id="mr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef3fa"/><stop offset="1" stop-color="#5d6f88"/></linearGradient></defs>
  <circle cx="60" cy="60" r="57" fill="url(#mr)"/><circle cx="60" cy="60" r="49" fill="url(#md)"/>
  <path d="M60 24 L64 52 L92 60 L64 68 L60 96 L56 68 L28 60 L56 52Z" fill="#3a5577" opacity=".85"/><path d="M60 24 L64 52 L60 60Z M92 60 L64 68 L60 60Z M60 96 L56 68 L60 60Z M28 60 L56 52 L60 60Z" fill="#dfe8f3" opacity=".6"/>
  <path id="arc" d="M22 62 A38 38 0 0 1 98 62" fill="none"/><text font-family="Inter,-apple-system,sans-serif" font-size="9" font-weight="700" letter-spacing="2" fill="#2b4262"><textPath href="#arc" startOffset="50%" text-anchor="middle">${esc(m.name.replace(' medallion', '').toUpperCase())}</textPath></text>
  <text x="60" y="104" text-anchor="middle" font-family="Inter,-apple-system,sans-serif" font-size="7.5" fill="#2b4262">${esc(m.month.toUpperCase())}</text></svg>`;
}
const pics = () => { try { return JSON.parse(localStorage.getItem(PICS) || '{}'); } catch { return {}; } };

// ---------------------------------------------------------------- what the panel shows
const STEPS = { riddle: 0, landmark: 1, treasure: 2 }, STEP_NAMES = ['Solve the riddle and find the place', 'Explore it and find the landmark', 'Follow its clue to the treasure'];
let hintTimer = 0, pauseTimer = 0, shownAt = 0;
function draw() {
  if (!V) return;
  $('#hhead span').textContent = `${V.theme} · ${V.monthName}`;
  $('#hhead .marks').innerHTML = V.slots.map((x) => `<i class="${x}"></i>`).join('');
  const c = V.current, P = pics();
  $('#hcross').hidden = !(c && c.stage === 'riddle') || !panel.hidden && innerWidth < 700;
  if (show === 'journal' || V.done) {
    panel.innerHTML = `<h2>${esc(V.theme)}</h2><p class="sub">${esc(V.themeLine)} · ${esc(V.monthName)}</p>
      <p>Three mysteries this month, one after another. Each one you solve opens the next. Find all three for the ${esc(V.theme)} medallion.</p>
      <h3>My Discoveries</h3>${V.found.length ? V.found.map((f) => `<div class="find">${stamp(f, 54)}${P[f.n] ? `<img alt="" src="${P[f.n]}">` : ''}<div><b>${esc(f.name)}</b><span>${esc(f.place)}</span><span>${esc(f.artifact.name)} · ${esc(f.artifact.serial)}</span></div></div>`).join('') : '<p class="note">Nothing yet. Your first find will be kept here, with its stamp and artifact.</p>'}
      ${V.medallion ? `<div class="find">${medal(V.medallion, 64)}<div><b>${esc(V.medallion.name)}</b><span>${esc(V.medallion.month)} · ${esc(V.medallion.serial)}</span></div></div>` : ''}
      <h3>Previous expeditions</h3><p class="note">${V.previous.length ? '' : 'This is your first expedition.'}</p>
      <div class="row">${V.done ? '' : '<button class="hb main" data-a="riddle">The riddle</button>'}${V.share ? '<button class="hb" data-a="share">Share</button>' : ''}</div>
      <div class="test">TEST · playing as ${esc(V.name)}. <div class="row">${Object.keys(NAMES).map((p) => `<button class="hb" data-p="${p}">${NAMES[p]}</button>`).join('')}<button class="hb" data-a="restart">Start over</button></div></div>
      <p class="credits">Treasure hunt objects made in code for InneRISE. ${esc($('#credit')?.textContent || '')}</p>`;
  } else {
    const k = STEPS[c.stage];
    panel.innerHTML = `<h2>Mystery ${c.n} of 3</h2><p class="sub">${esc(V.theme)} · ${esc(V.monthName)}</p>
      <div class="steps">${[0, 1, 2].map((i) => `<i class="${i < k ? 'on' : i === k ? 'now' : ''}"></i>`).join('')}</div><p class="stepname">Step ${k + 1} of 3: ${STEP_NAMES[k]}</p>
      <p class="riddle">${esc(c.riddle)}</p>
      <p>${esc(c.task)}</p>
      ${c.pausedFor ? `<p class="note" id="hpause">Paused: you can try again in ${mmss(c.pausedFor)}.</p>` : c.tries && c.wrong ? `<p class="note">${c.tries - c.wrong} ${c.tries - c.wrong === 1 ? 'try' : 'tries'} left before a short pause.</p>` : ''}
      <h3>Hints</h3>${c.hints.length ? `<ol>${c.hints.map((h) => `<li>${esc(h)}</li>`).join('')}</ol>` : ''}
      <p class="next" id="hnext">${c.nextHintIn !== null ? `Hint ${c.hints.length + 1} of ${c.hintsTotal} in ${mmss(c.nextHintIn)}` : `All ${c.hintsTotal} hints are open.`}</p>
      <div class="row">${c.stage === 'riddle' ? `<button class="hb main" data-a="here" ${c.pausedFor ? 'disabled' : ''}>It’s here</button>` : '<button class="hb main" data-a="area">Back to the area</button>'}<button class="hb" data-a="explore">Explore the globe</button></div>`;
    shownAt = performance.now(); clearInterval(hintTimer);
    hintTimer = setInterval(() => { const t = (performance.now() - shownAt) / 1000, n = $('#hnext'), p = $('#hpause');
      if (c.nextHintIn !== null && n) { const left = c.nextHintIn - t; if (left <= 0) { clearInterval(hintTimer); refresh(); } else n.textContent = `Hint ${c.hints.length + 1} of ${c.hintsTotal} in ${mmss(left)}`; }
      if (c.pausedFor && p) { const left = c.pausedFor - t; if (left <= 0) { clearInterval(hintTimer); refresh(); } else p.textContent = `Paused: you can try again in ${mmss(left)}.`; } }, 500);
  }
}
async function refresh() { const o = await api('state'); if (o.error) return say(o.error); draw(); sync(); }
panel.onclick = async (e) => {
  const b = e.target.closest('button'); if (!b || busy) return;
  if (b.dataset.p) { location.search = '?player=' + b.dataset.p; return; }
  const a = b.dataset.a;
  if (a === 'riddle') { show = 'riddle'; draw(); }
  else if (a === 'explore') { panel.hidden = true; draw(); }
  else if (a === 'area') { const r = V.current.region; panel.hidden = innerWidth < 700; G.look(r.lon, r.lat, Math.min(90e3, r.r * 2.2), 35, 0); }
  else if (a === 'here') await here();
  else if (a === 'share') { const t = V.share; try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); say('Copied. It says what you achieved, never where.'); } } catch {} }
  else if (a === 'restart') { try { localStorage.removeItem(KEY); localStorage.removeItem(PICS); } catch {} token = null; clear(); await start(); }
};

// ---------------------------------------------------------------- where the player is looking
function centre() {   // the ground in the middle of the screen, and how high the camera is above it
  const r = s.canvas.getBoundingClientRect(), p = cam.pickEllipsoid(new C.Cartesian2(innerWidth / 2 - r.left, innerHeight / 2 - r.top));
  const h = cam.positionCartographic.height; if (!p) return null; const g = C.Cartographic.fromCartesian(p); return { lon: deg(g.longitude), lat: deg(g.latitude), h };
}
const flat = (a, b, x, y) => { const k = 111320; return Math.hypot((x - a) * k * Math.cos(rad((b + y) / 2)), (y - b) * k); };
async function here() {
  const c = centre(); if (!c) return say('Turn the globe so the place is in the middle of the screen.');
  const o = await api('here', c); if (o.error) return say(o.error);
  say(o.message || ''); draw();
  if (o.result === 'region') { const r = V.current.region; panel.hidden = innerWidth < 700; await G.look(r.lon, r.lat, Math.min(90e3, r.r * 2.2), 35, 0); show = 'riddle'; draw(); }
}

// ---------------------------------------------------------------- how close you may come: near the found place, right down to the ground
let near = null;                              // the landmark the server showed, once it is in view
function closest() {
  const c = V?.current; if (!c || c.stage === 'riddle') return 15e3;           // the riddle: everywhere down to 15 km
  const p = cam.positionCartographic, lon = deg(p.longitude), lat = deg(p.latitude);
  if (near && flat(near.lon, near.lat, lon, lat) < 3000) return c.stage === 'treasure' ? 12 : 60;
  if (flat(c.region.lon, c.region.lat, lon, lat) < c.region.r + 40e3) return 600;
  return 15e3;
}
const force = () => { ctl.minimumZoomDistance = closest(); };
s.canvas.addEventListener('wheel', force, { capture: true, passive: true });
s.canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') force(); }, { capture: true, passive: true });
s.postRender.addEventListener(force); cam.changed.addEventListener(force);
// the globe keeps the eye at least 250 m above open ground; at the hunt's landmark it may come lower (the globe's own rule stays everywhere else)
{ const lift = [...s.preRender._listeners.keys()].find((f) => f && f.name === 'lift'); if (lift) { const sc = [...s.preRender._listeners.get(lift)][0]; s.preRender.removeEventListener(lift, sc);
  s.preRender.addEventListener(() => { const p = cam.positionCartographic; if (near && flat(near.lon, near.lat, deg(p.longitude), deg(p.latitude)) < 3000) { if (p.height < 3) cam.setView({ destination: C.Cartesian3.fromRadians(p.longitude, p.latitude, 3), orientation: { heading: cam.heading, pitch: cam.pitch, roll: 0 } }); return; } lift.call(sc); }); } }

// ---------------------------------------------------------------- the step's own objects, only near the camera, one copy of each model
const objs = new Map(), told = new Set(); let disc = null, smoke = null, asked = 0, lastAsk = null;
const enu = (lon, lat, z = 0, hd = 0) => C.Matrix4.multiply(C.Transforms.eastNorthUpToFixedFrame(C.Cartesian3.fromDegrees(lon, lat, z)), C.Matrix4.fromRotationTranslation(C.Matrix3.fromRotationZ(-rad(hd))), new C.Matrix4());
async function sync(force_ = false) {
  const c = V?.current; if (!c || c.stage === 'riddle' || V.done) { clear(); return; }
  const at = centre(); if (!at || at.h > 15e3 || flat(c.region.lon, c.region.lat, at.lon, at.lat) > c.region.r + 30e3) { if (objs.size && at && at.h > 20e3) clear(); return; }
  if (!force_ && lastAsk && Math.abs(at.h - lastAsk.h) < at.h * .15 && flat(at.lon, at.lat, lastAsk.lon, lastAsk.lat) < Math.max(80, at.h * .25)) return;
  const me = ++asked; lastAsk = at; const o = await api('near', at); if (me !== asked || o.error || !o.objects) return;
  const want = new Map(o.objects.map((x) => [x.id, x]));
  const same = (a, b) => JSON.stringify({ ...a, wind: 0 }) === JSON.stringify({ ...b, wind: 0 });
  for (const [id, x] of objs) { const w = want.get(id); if (w && same(w, x.d)) { x.d = w; if (near?.id === id) near = w; continue; } if (x.m) s.primitives.remove(x.m); objs.delete(id); if (x.d.kind in LANDMARK) { near = null; dropDisc(); } }
  for (const [id, d] of want) if (!objs.has(id)) {
    const x = { d, m: null }; objs.set(id, x);
    C.Model.fromGltfAsync({ url: MODELS + d.kind + '.glb?v=' + MV, modelMatrix: enu(d.lon, d.lat, 0, d.heading), scene: s, upAxis: C.Axis.Y, id: 'hunt:' + id, backFaceCulling: false })
      .then((m) => { if (objs.get(id) !== x) { m.destroy(); return; } x.m = s.primitives.add(m); m.id = 'hunt:' + id; s.requestRender(); }).catch((e) => console.warn('hunt model', e));
    if (d.kind in LANDMARK) { near = d; d.base = groundColour(d); makeDisc(d); if (V.current.stage === 'landmark' && !told.has(id)) { told.add(id); say(`There is ${LANDMARK[d.kind]} down there. Zoom in and tap it.`, 6500); } }
  }
  if (near) { const l = objs.get(near.id)?.d; makeSmoke(l); } else dropSmoke();
  shadows(); s.requestRender();
}
const LANDMARK = { cabin: 'an old cabin', wreck: 'a wreck', arch: 'a stone arch' };
function clear() { for (const [, x] of objs) if (x.m) s.primitives.remove(x.m); objs.clear(); near = null; dropDisc(); dropSmoke(); lastAsk = null; label(); s.requestRender(); }
let moving = 0; cam.moveEnd.addEventListener(() => sync()); cam.changed.addEventListener(() => { const n = performance.now(); if (n - moving > 900) { moving = n; sync(); } });

// the ground right round the landmark: drawn by the graphics chip from noise (no pictures), fading into the globe's own photo
const GROUND = {   // patterns laid over the globe's own colour at that spot (read from the screen), so the edge melts into the photo
  blacksand: 'col=b*g;col=mix(col,b*.6,smoothstep(.55,.8,f2)*.45*ps);col=mix(col,vec3(.74,.83,.89),smoothstep(.968,.985,n(p*.45+3.))*.45*k*ps);',
  tundra: 'col=b*g;col=mix(col,vec3(.42,.41,.39),smoothstep(.74,.84,f2)*.35*ps);col=mix(col,vec3(.84,.87,.91),smoothstep(.6,.76,f3)*(.5+.5*n(p*.22))*.6*ps);',
  steppe: 'col=b*g;col=mix(col,b*1.2,smoothstep(.6,.8,f2)*.35*ps);col=mix(col,vec3(.84,.86,.89),smoothstep(.58,.76,f3)*(.5+.5*n(p*.22))*.5*ps);',
  meadow: 'col=b*g;col=mix(col,vec3(.42,.42,.40),smoothstep(.74,.84,f2)*.35*ps);col=mix(col,vec3(.84,.87,.91),smoothstep(.6,.76,f3)*(.5+.5*n(p*.22))*.6*ps);',
  forest: 'col=b*g*.96;col=mix(col,b*.55,smoothstep(.55,.72,n(p*.09))*.5*ps);col=mix(col,vec3(.82,.85,.89),smoothstep(.6,.76,f3)*(.5+.5*n(p*.22))*.55*ps);',
  snowrock: 'col=b*(.95+.09*f1)*(1.+(n(p*1.3)-.5)*.05*k);float rk=smoothstep(.72,.82,f2+(n(p*.3)-.5)*.12);col=mix(col,vec3(.46,.45,.44)*(.85+.3*n(p*1.7)),rk*.55*ps);',
};
const DISC = 700;
function makeDisc(d) {
  dropDisc(); const g = GROUND[d.ground] || GROUND.tundra;
  const uni = { u_o0: new C.Cartesian4(0, 0, 0, 0), u_o1: new C.Cartesian4(), u_o2: new C.Cartesian4(), u_o3: new C.Cartesian4(), u_o4: new C.Cartesian4(), u_o5: new C.Cartesian4(), u_o6: new C.Cartesian4(), u_o7: new C.Cartesian4() };
  uni.u_base = d.base || new C.Color(.35, .35, .3, 1);
  const material = new C.Material({ translucent: true, fabric: { uniforms: uni, source: `
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(17.1,9.3);a*=.5;}return s;}
float sh(vec4 o,vec2 p){if(o.z<=0.)return 0.;float d=length(p-o.xy)/o.z;return o.w*(1.-smoothstep(.25,1.,d));}
czm_material czm_getMaterial(czm_materialInput mi){czm_material m=czm_getDefaultMaterial(mi);vec2 st=mi.st-.5;vec2 p=st*${(2 * DISC).toFixed(1)};float r=length(st)*2.;if(r>1.){m.alpha=0.;return m;}float ed=fbm(p*.007)-.5;
 float w=fwidth(p.x)+fwidth(p.y);float k=1.-smoothstep(.6,3.,w);
 float f1=fbm(p*.0125),f2=fbm(p*.045+3.1),f3=fbm(p*.02+11.7);vec3 b=u_base.rgb,col;
 float e=smoothstep(.3,.95,r+ed*.4),ps=1.-e;
 float g=1.+((f1-.5)*.26+(f2-.5)*.14+((n(p*.6)-.5)*.16+(n(p*2.3)-.5)*.14+(n(p*7.)-.5)*.1)*k)*ps;
 ${g}
 float o=sh(u_o0,p)+sh(u_o1,p)+sh(u_o2,p)+sh(u_o3,p)+sh(u_o4,p)+sh(u_o5,p)+sh(u_o6,p)+sh(u_o7,p);col*=1.-min(.55,o);
 m.diffuse=mix(col,b,e*.6);m.alpha=1.-smoothstep(.55,1.,r+ed*.3);return m;}` } });
  const geom = new C.EllipseGeometry({ center: C.Cartesian3.fromDegrees(d.lon, d.lat), semiMajorAxis: DISC, semiMinorAxis: DISC, height: .25, granularity: rad(.02), vertexFormat: C.MaterialAppearance.MaterialSupport.TEXTURED.vertexFormat });
  // a flat disc just above the ground, drawn with the solid things (blended, not sorted with the see-through ones), so the smoke above it is never washed out
  material.translucent = false;
  disc = s.primitives.add(new C.Primitive({ geometryInstances: new C.GeometryInstance({ geometry: geom }), appearance: new C.MaterialAppearance({ material, translucent: false, flat: true, renderState: { blending: C.BlendingState.ALPHA_BLEND, depthTest: { enabled: true }, depthMask: false } }), asynchronous: false }));
  disc.at = d; disc.mat = material;
}
const grounds = new Map();
function groundColour(d) {     // the globe's own colour round the spot, read from the screen once per landmark with nothing laid over it
  if (grounds.has(d.id)) return grounds.get(d.id);
  const hidden = []; const P = s.primitives; for (let i = 0; i < P.length; i++) { const p = P.get(i); if ((p === disc || p instanceof C.Model || p instanceof C.BillboardCollection) && p.show) { p.show = false; hidden.push(p); } }
  try { s.requestRender(); s.render(); const gl = s.context._gl, w = C.SceneTransforms.worldToWindowCoordinates(s, C.Cartesian3.fromDegrees(d.lon, d.lat, 0));
    if (!w || w.x < 8 || w.y < 8 || w.x > s.canvas.clientWidth - 8 || w.y > s.canvas.clientHeight - 8) return null;
    const k = s.canvas.width / s.canvas.clientWidth, x = Math.round(w.x * k), y = Math.round(s.canvas.height - w.y * k), n = 9, px = new Uint8Array(n * n * 4);
    gl.readPixels(Math.max(0, x - 4), Math.max(0, y - 4), n, n, gl.RGBA, gl.UNSIGNED_BYTE, px); let r = 0, g = 0, b = 0; for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; } const m = n * n * 255;
    const c = new C.Color(r / m, g / m, b / m, 1); grounds.set(d.id, c); return c; } catch { return null; } finally { hidden.forEach((p) => p.show = true); s.requestRender(); } }
function dropDisc() { if (disc) { s.primitives.remove(disc); disc = null; } }
function shadows() {           // a soft darker patch under every object, so nothing floats
  if (!disc) return; const k = 111320, at = disc.at, list = [...objs.values()].map((x) => x.d).slice(0, 8);
  for (let i = 0; i < 8; i++) { const d = list[i], u = disc.mat.uniforms['u_o' + i]; if (!d) { u.z = 0; continue; } u.x = (d.lon - at.lon) * k * Math.cos(rad(at.lat)); u.y = (d.lat - at.lat) * k; u.z = { cabin: 9, wreck: 10, arch: 5 }[d.kind] || 1.6; u.w = { cabin: .45, wreck: .35, arch: .4 }[d.kind] || .5; }
}

// chimney smoke: soft puffs (drawn here on a small canvas), rising, and once the clue is open, carried away by the wind
function puff() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 26; i++) { const r = 6 + Math.random() * 12, a = Math.random() * 6.28, d = Math.random() * 14; const g = x.createRadialGradient(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 0, 32 + Math.cos(a) * d, 32 + Math.sin(a) * d, r); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } return c.toDataURL('image/png'); }
let smokeTick = 0;
function makeSmoke(d) {
  if (!d || d.kind !== 'cabin') return dropSmoke();
  const key = d.id + '|' + (d.wind ?? 'calm'); if (smoke?.key === key) return; dropSmoke();
  const bb = s.primitives.add(new C.BillboardCollection({ scene: s })), img = puff(), N = 96, M = enu(d.lon, d.lat, 0, d.heading), top = C.Matrix4.multiplyByPoint(M, new C.Cartesian3(-3.55, 0, 5.8), new C.Cartesian3());
  const E = C.Transforms.eastNorthUpToFixedFrame(top), wind = d.wind === undefined ? null : rad(d.wind);
  const list = []; for (let i = 0; i < N; i++) list.push(bb.add({ image: img, position: top, width: 2, height: 2, color: new C.Color(1, 1, 1, .8), sizeInMeters: true }));
  const rnd = list.map((_, i) => [0, 1, 2].map((k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }));
  smoke = { key, bb, E, wind, list, t0: performance.now() };
  const step = () => { if (!smoke || smoke.bb !== bb) return; const t = (performance.now() - smoke.t0) / 1000;
    list.forEach((b, i) => { const r1 = rnd[i][0], r2 = rnd[i][1], r3 = rnd[i][2], f = ((t / 16 + i / N) % 1), up = 1 + f * 30 - (wind === null ? 0 : f * f * 8) + (r2 - .5) * f * 7, side = wind === null ? 0 : Math.pow(f, 1.4) * 110 + f * 8 + (r3 - .5) * f * 10, sway = Math.sin(t * .6 + i * 1.7) * f * 3 + (r1 - .5) * f * 14;
      const e = wind === null ? sway : Math.sin(wind) * side + Math.cos(wind) * sway, nn = wind === null ? Math.cos(i) * f * 2 : Math.cos(wind) * side - Math.sin(wind) * sway;
      b.position = C.Matrix4.multiplyByPoint(E, new C.Cartesian3(e, nn, wind === null ? up * 1.4 : up), new C.Cartesian3()); const sz = (1.6 + f * 12) * (.75 + .5 * r1); b.width = b.height = sz; b.color = new C.Color(.8, .82, .85, .55 * Math.sin(Math.PI * Math.min(1, f * 1.1)) * (1 - f * .45)); });
    s.requestRender(); };
  step(); clearInterval(smokeTick); smokeTick = setInterval(() => { const p = cam.positionCartographic; if (smoke && C.Cartesian3.distance(cam.positionWC, top) < 6000) step(); }, 70);   // about 14 frames a second, only while you are within 6 km
}
function dropSmoke() { clearInterval(smokeTick); if (smoke) { s.primitives.remove(smoke.bb); smoke = null; } }

// a plain-text word over the landmark while you are still high above it, so it can be found at all
const lab = document.createElement('span'); $('#hlabels').append(lab);
function label() { if (!near || V?.current?.stage !== 'landmark') { lab.style.opacity = 0; return; } const w = C.SceneTransforms.worldToWindowCoordinates(s, C.Cartesian3.fromDegrees(near.lon, near.lat, 4)); const h = cam.positionCartographic.height;
  if (!w) { lab.style.opacity = 0; return; } const r = s.canvas.getBoundingClientRect(); lab.textContent = 'Something here'; lab.style.transform = `translate(${w.x + r.left}px, ${w.y + r.top}px) translate(-50%,-140%)`; lab.style.opacity = h > 900 ? 1 : 0; }
s.postRender.addEventListener(label);

// ---------------------------------------------------------------- tapping an object
new C.ScreenSpaceEventHandler(s.canvas).setInputAction(async (e) => {
  if (busy || !V?.current || V.current.stage === 'riddle') return;
  const find = (w) => s.drillPick(e.position, 6, w, w).map((p) => p?.id).find((id) => typeof id === 'string' && id.startsWith('hunt:')), hit = find(28) || find(64);   // a little forgiving: a finger is not a mouse
  if (!hit) return; const id = hit.slice(5), x = objs.get(id); if (!x) return;
  if (x.d.kind in LANDMARK) { if (V.current.stage !== 'landmark') return say(V.current.task, 7000); return pick(id); }
  const c = V.current, left = c.tries - c.wrong, name = { chest: 'Open the chest?', compass: 'Pick up the compass?', bottle: 'Take the bottle?' }[x.d.kind];
  dialog.innerHTML = `<p>${name}</p><span>${c.pausedFor ? 'Paused for now.' : `If it is not the treasure, that uses a try (${left} left).`}</span><div class="row"><button class="hb main" data-y="1" ${c.pausedFor ? 'disabled' : ''}>Yes</button><button class="hb" data-y="0">Not yet</button></div>`;
  const was = panel.hidden; panel.hidden = true;   // one thing on screen at a time
  dialog.hidden = false; dialog.onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; dialog.hidden = true; panel.hidden = was; if (b.dataset.y === '1') pick(id); };
}, C.ScreenSpaceEventType.LEFT_CLICK);

async function pick(id) {
  const at = centre() || { lon: 0, lat: 0, h: 1e9 }, n = V.current.n, t = objs.get(id)?.d, l = near;
  document.body.classList.add('busy');   // until the answer is back
  // the picture for the discovery: the object where it lies, seen from just above, drawn now (no stored photographs).
  // The camera settles on it before the answer comes back, so a wrong pick looks the same as a right one.
  let pic = null;
  if (t && l && id.startsWith('T')) try { const b = (Math.atan2((l.lon - t.lon) * Math.cos(rad(t.lat)), l.lat - t.lat) * 180 / Math.PI + 360) % 360; await G.look(t.lon, t.lat, 10, 70, b); for (let i = 0; i < 3; i++) { s.requestRender(); s.render(); await new Promise((r) => setTimeout(r, 60)); }
    s.requestRender(); s.render(); const c = document.createElement('canvas'), k = 720 / s.canvas.width; c.width = 720; c.height = Math.round(s.canvas.height * k); const x = c.getContext('2d'), w = Math.min(c.width, c.height * 16 / 9), h = w * 9 / 16; c.getContext('2d').drawImage(s.canvas, 0, 0, c.width, c.height); const o2 = document.createElement('canvas'); o2.width = Math.round(w); o2.height = Math.round(h); o2.getContext('2d').drawImage(c, (c.width - w) / 2, (c.height - h) / 2, w, h, 0, 0, w, h); pic = o2.toDataURL('image/jpeg', .8); } catch {}
  const o = await api('pick', { id, ...at }); if (o.error) return say(o.error);
  if (o.result !== 'found') pic = null;
  if (o.result === 'landmark') { say(o.message); lastAsk = null; await sync(true); show = 'riddle'; draw(); panel.hidden = false; return; }
  if (o.result === 'found') {
    if (pic) { const P = pics(); P[n] = pic; try { localStorage.setItem(PICS, JSON.stringify(P)); } catch {} }
    clear(); draw(); return showReveal(V.found.find((f) => f.n === n), pic);
  }
  say(o.message || ''); draw(); if (o.result === 'wrong' && V.current?.pausedFor) { lastAsk = null; sync(true); }
}

function showReveal(f, pic) {
  panel.hidden = true; $('#hcross').hidden = true;
  reveal.innerHTML = `${pic ? `<img class="pic" alt="" src="${pic}">` : ''}<p class="kicker">Discovery ${f.n} of 3</p><h2>${esc(f.name)}</h2><p class="place">${esc(f.place)}</p><p>${esc(f.fact)}</p>
    <div class="keep">${stamp(f, 70)}<div><b>${esc(f.artifact.name)}</b><span>${esc(f.artifact.serial)} · ${esc(f.artifact.edition)}</span><span>Your stamp and artifact are kept in My Discoveries.</span></div></div>
    ${V.medallion ? `<div class="medal">${medal(V.medallion, 130)}<b>${esc(V.medallion.name)}</b><span class="place">All three treasures found · ${esc(V.medallion.serial)}</span></div>` : ''}
    <div class="row"><button class="hb main" data-a="next">${V.done ? 'My Discoveries' : 'The next mystery'}</button>${V.share ? '<button class="hb" data-a="share">Share</button>' : ''}</div>`;
  reveal.hidden = false;
  reveal.onclick = async (e) => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'share') { try { if (navigator.share) await navigator.share({ text: V.share }); else { await navigator.clipboard.writeText(V.share); say('Copied. It says what you achieved, never where.'); } } catch {} return; }
    reveal.hidden = true; show = V.done ? 'journal' : 'riddle'; draw(); panel.hidden = false; const p = cam.positionCartographic; G.go([deg(p.longitude), deg(p.latitude), 9e6], 2.4); };
}

// ---------------------------------------------------------------- start
async function start() {
  const o = await api('start', { player: PLAYER });
  if (o.error) { say(o.error, 15000); return; }
  draw(); panel.hidden = false;
  const c = V.current; if (c && c.stage !== 'riddle') await G.look(c.region.lon, c.region.lat, Math.min(90e3, c.region.r * 2.2), 35, 0); else G.go([10, 30, 1.8e7], 0);
  sync(true);
}
document.title = 'The Global Treasure Hunt · InneRISE (test)';
await start();
window.HUNT = { api, get V() { return V; }, get token() { return token; }, set token(t) { token = t; }, objs, centre, sync, pick, draw, get near() { return near; }, clear };
