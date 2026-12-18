// InneRISE shared 3D engine: the ONE lighting definition (prototype).
// A preset is values only: sky, fog, atmosphere, light direction and colour, hillshade direction and colours, imagery
// brightness / saturation / contrast / hue, route and marker colours, the space colour around the globe and how many
// stars show there. The terrain, imagery, route and marker layers are the same in every preset; switching a preset
// never reloads terrain, never adds or removes a layer or a source, and adds nothing to any data pack.
// lighting.json is a copy of PRESETS for the apps' native side (tests check that the two are the same).
//
// Colours keep the InneRISE family: navy, blue and the teal accent #75d5dc. No lavender or purple anywhere.

const TEAL = '#75d5dc';

export const ORDER = ['day', 'night', 'sunrise', 'sunset'];

export const PRESETS = {
  day: {
    label: 'Day', status: 'default',
    // sky over 3D terrain: a clear blue sky, pale haze at the horizon, light distance fog
    sky: {
      terrain: { 'sky-color': '#3f86d6', 'horizon-color': '#cfe5fa', 'fog-color': '#d9e7f4', 'sky-horizon-blend': 0.55, 'horizon-fog-blend': 0.55, 'fog-ground-blend': 0.85, 'atmosphere-blend': 0 },
      globe: { 'sky-color': '#3f86d6', 'horizon-color': '#9fd0ff', 'fog-color': '#0b1730', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] },
    },
    light: { anchor: 'map', position: [1.15, 315, 40], color: '#ffffff', intensity: 0.5 },   // sun from the north-west, 50° up
    space: '#0b1730', stars: 0,
    paint: {
      bg: { 'background-color': '#0b1730' },
      tex: { 'raster-brightness-min': 0, 'raster-brightness-max': 1, 'raster-saturation': 0.1, 'raster-contrast': 0.08, 'raster-hue-rotate': 0 },
      hillshade: { 'hillshade-illumination-direction': 315, 'hillshade-illumination-anchor': 'map', 'hillshade-exaggeration': 0.28,
        'hillshade-shadow-color': 'rgba(18,30,52,0.55)', 'hillshade-highlight-color': 'rgba(255,250,238,0.35)', 'hillshade-accent-color': 'rgba(18,30,52,0.25)' },
      borders: { 'line-color': '#ffffff', 'line-opacity': 0.3 },
      casing: { 'line-color': '#062a35', 'line-opacity': 0.95 },
      'casing-todo': { 'line-color': '#062a35', 'line-opacity': 0.45 },
      todo: { 'line-color': '#ffffff', 'line-opacity': 0.95 },
      glow: { 'line-color': TEAL, 'line-opacity': 0.3 },
      done: { 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#159aaa', 0.6, TEAL, 1, '#f2feff'] },
      'band-glow': { 'line-color': TEAL, 'line-opacity': 0.45 },
      band: { 'line-color': '#e9fdff', 'line-opacity': 1 },
      'band-casing': { 'line-color': '#062a35', 'line-opacity': 0.75 },
    },
    css: { '--dot-core': '#ffffff', '--dot-rim': '#c9f3f6', '--dot-halo': 'rgba(117,213,220,.9)', '--dot-halo2': 'rgba(6,42,53,.55)',
      '--pin-fill': '#ffffff', '--pin-ring': 'rgba(6,30,45,.85)', '--pin-done': '#9fe6eb',
      '--label-bg': 'rgba(8,24,44,.62)', '--label-line': 'rgba(255,255,255,.28)', '--label-fg': '#ffffff', '--label-next': 'rgba(10,52,66,.82)' },
  },
  night: {
    label: 'Night', status: 'proposed',
    // moonlight: a deep navy sky, cool blue light from a high moon, the same imagery dimmed and cooled, a glowing route
    sky: {
      terrain: { 'sky-color': '#050d22', 'horizon-color': '#1c3560', 'fog-color': '#0a1630', 'sky-horizon-blend': 0.5, 'horizon-fog-blend': 0.5, 'fog-ground-blend': 0.8, 'atmosphere-blend': 0 },
      globe: { 'sky-color': '#0a1a3c', 'horizon-color': '#2a4d86', 'fog-color': '#050b18', 'sky-horizon-blend': 0.5, 'horizon-fog-blend': 0.5, 'fog-ground-blend': 0.75, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.55, 5, 0.55, 7, 0] },
    },
    light: { anchor: 'map', position: [1.15, 300, 50], color: '#a9c4ff', intensity: 0.35 },
    space: '#040a18', stars: 1,
    paint: {
      bg: { 'background-color': '#040a18' },
      tex: { 'raster-brightness-min': 0.02, 'raster-brightness-max': 0.48, 'raster-saturation': -0.55, 'raster-contrast': 0.18, 'raster-hue-rotate': 0 },
      hillshade: { 'hillshade-illumination-direction': 300, 'hillshade-illumination-anchor': 'map', 'hillshade-exaggeration': 0.55,
        'hillshade-shadow-color': 'rgba(1,4,14,0.8)', 'hillshade-highlight-color': 'rgba(160,195,250,0.5)', 'hillshade-accent-color': 'rgba(2,8,24,0.5)' },
      borders: { 'line-color': '#9fc3ff', 'line-opacity': 0.32 },
      casing: { 'line-color': '#01060f', 'line-opacity': 0.6 },
      'casing-todo': { 'line-color': '#01060f', 'line-opacity': 0.35 },
      todo: { 'line-color': '#d6f6ff', 'line-opacity': 0.75 },
      glow: { 'line-color': '#5fe3ec', 'line-opacity': 0.9 },
      done: { 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#1fb9c8', 0.6, '#8ff0f5', 1, '#ffffff'] },
      'band-glow': { 'line-color': '#5fe3ec', 'line-opacity': 0.9 },
      band: { 'line-color': '#f2feff', 'line-opacity': 1 },
      'band-casing': { 'line-color': '#01060f', 'line-opacity': 0.45 },
    },
    css: { '--dot-core': '#ffffff', '--dot-rim': '#bff7fb', '--dot-halo': 'rgba(95,227,236,1)', '--dot-halo2': 'rgba(95,227,236,.45)',
      '--pin-fill': '#eafcff', '--pin-ring': 'rgba(2,10,26,.9)', '--pin-done': '#8ff0f5',
      '--label-bg': 'rgba(4,14,34,.66)', '--label-line': 'rgba(143,240,245,.32)', '--label-fg': '#ffffff', '--label-next': 'rgba(8,48,62,.86)' },
  },
  sunrise: {
    label: 'Sunrise', status: 'explore, optional future',
    // a low sun from the east: warm gold light on east-facing slopes, blue sky fading to amber at the horizon
    sky: {
      terrain: { 'sky-color': '#2f5fa8', 'horizon-color': '#ffc58a', 'fog-color': '#f2d2b0', 'sky-horizon-blend': 0.7, 'horizon-fog-blend': 0.65, 'fog-ground-blend': 0.85, 'atmosphere-blend': 0 },
      globe: { 'sky-color': '#2f5fa8', 'horizon-color': '#ffc58a', 'fog-color': '#0b1730', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 5, 0.9, 7, 0] },
    },
    light: { anchor: 'map', position: [1.15, 95, 78], color: '#ffd6a6', intensity: 0.45 },
    space: '#0a1630', stars: 0.25,
    paint: {
      bg: { 'background-color': '#0a1630' },
      tex: { 'raster-brightness-min': 0.01, 'raster-brightness-max': 0.9, 'raster-saturation': 0.05, 'raster-contrast': 0.1, 'raster-hue-rotate': 0 },
      hillshade: { 'hillshade-illumination-direction': 95, 'hillshade-illumination-anchor': 'map', 'hillshade-exaggeration': 0.6,
        'hillshade-shadow-color': 'rgba(16,26,58,0.7)', 'hillshade-highlight-color': 'rgba(255,190,120,0.55)', 'hillshade-accent-color': 'rgba(16,26,58,0.35)' },
      borders: { 'line-color': '#ffffff', 'line-opacity': 0.28 },
      casing: { 'line-color': '#082430', 'line-opacity': 0.95 },
      'casing-todo': { 'line-color': '#082430', 'line-opacity': 0.42 },
      todo: { 'line-color': '#ffffff', 'line-opacity': 0.9 },
      glow: { 'line-color': TEAL, 'line-opacity': 0.4 },
      done: { 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#159aaa', 0.6, TEAL, 1, '#f2feff'] },
      'band-glow': { 'line-color': TEAL, 'line-opacity': 0.55 },
      band: { 'line-color': '#effeff', 'line-opacity': 1 },
      'band-casing': { 'line-color': '#082430', 'line-opacity': 0.7 },
    },
    css: { '--dot-core': '#ffffff', '--dot-rim': '#c9f3f6', '--dot-halo': 'rgba(117,213,220,.95)', '--dot-halo2': 'rgba(8,36,48,.5)',
      '--pin-fill': '#ffffff', '--pin-ring': 'rgba(8,30,48,.85)', '--pin-done': '#9fe6eb',
      '--label-bg': 'rgba(8,24,44,.62)', '--label-line': 'rgba(255,214,166,.4)', '--label-fg': '#ffffff', '--label-next': 'rgba(10,52,66,.82)' },
  },
  sunset: {
    label: 'Sunset', status: 'explore, optional future',
    // a low sun from the west: deeper orange light, longer shadows, the sky going to dusk blue
    sky: {
      terrain: { 'sky-color': '#1d3f7c', 'horizon-color': '#ff9a5a', 'fog-color': '#d99a76', 'sky-horizon-blend': 0.75, 'horizon-fog-blend': 0.7, 'fog-ground-blend': 0.85, 'atmosphere-blend': 0 },
      globe: { 'sky-color': '#1d3f7c', 'horizon-color': '#ff9a5a', 'fog-color': '#0b1730', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.85, 5, 0.85, 7, 0] },
    },
    light: { anchor: 'map', position: [1.15, 270, 80], color: '#ffb27a', intensity: 0.45 },
    space: '#081227', stars: 0.4,
    paint: {
      bg: { 'background-color': '#081227' },
      tex: { 'raster-brightness-min': 0.01, 'raster-brightness-max': 0.8, 'raster-saturation': 0, 'raster-contrast': 0.12, 'raster-hue-rotate': 0 },
      hillshade: { 'hillshade-illumination-direction': 270, 'hillshade-illumination-anchor': 'map', 'hillshade-exaggeration': 0.65,
        'hillshade-shadow-color': 'rgba(12,20,48,0.75)', 'hillshade-highlight-color': 'rgba(255,150,90,0.55)', 'hillshade-accent-color': 'rgba(12,20,48,0.35)' },
      borders: { 'line-color': '#ffffff', 'line-opacity': 0.28 },
      casing: { 'line-color': '#061c28', 'line-opacity': 0.95 },
      'casing-todo': { 'line-color': '#061c28', 'line-opacity': 0.4 },
      todo: { 'line-color': '#ffffff', 'line-opacity': 0.88 },
      glow: { 'line-color': '#6fdbe3', 'line-opacity': 0.4 },
      done: { 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#18a9b8', 0.6, '#7fe0e6', 1, '#ffffff'] },
      'band-glow': { 'line-color': '#6fdbe3', 'line-opacity': 0.65 },
      band: { 'line-color': '#f2feff', 'line-opacity': 1 },
      'band-casing': { 'line-color': '#061c28', 'line-opacity': 0.6 },
    },
    css: { '--dot-core': '#ffffff', '--dot-rim': '#c9f3f6', '--dot-halo': 'rgba(111,219,227,1)', '--dot-halo2': 'rgba(6,28,40,.5)',
      '--pin-fill': '#ffffff', '--pin-ring': 'rgba(6,28,40,.85)', '--pin-done': '#9fe6eb',
      '--label-bg': 'rgba(8,22,42,.64)', '--label-line': 'rgba(255,178,122,.42)', '--label-fg': '#ffffff', '--label-next': 'rgba(10,52,66,.82)' },
  },
};

// Apply a preset to the map that is already showing a scene. Values only: setSky, setLight, setPaintProperty on the
// layers that exist, and CSS variables for the HTML markers. Returns the number of values set.
// opts.seeThrough: the page around the globe stays see-through (the app's own day or night page shows there), so the
//   background colour is not painted; stars still show on it. opts.activity: the done line keeps the app's activity
//   colours (the preset's own route gradient and glow colour would hide which activity earned each piece).
export function applyLighting(map, name, sceneKind, root, opts = {}) {
  const p = PRESETS[name];
  if (!p) throw new Error('unknown lighting preset');
  let n = 0;
  map.setSky(sceneKind === 'globe' ? p.sky.globe : p.sky.terrain); n++;
  map.setLight(p.light); n++;
  for (const [layer, props] of Object.entries(p.paint)) {
    if (!map.getLayer(layer)) continue;
    if (layer === 'bg' && opts.seeThrough) continue;
    for (const [k, v] of Object.entries(props)) {
      if (opts.activity && ((layer === 'done' && k === 'line-gradient') || (layer === 'glow' && k === 'line-color'))) continue;
      map.setPaintProperty(layer, k, v); n++;
    }
  }
  for (const [k, v] of Object.entries(p.css)) { root.style.setProperty(k, v); n++; }
  root.style.setProperty('--space', p.space); root.style.setProperty('--stars', String(p.stars)); n += 2;
  return n;
}
