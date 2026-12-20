// Serves the 3D globe files from the private R2 bucket "innerise-globe" at innerise.app/globe-files/...
// Same-origin, read-only, versioned paths (never change in place), Range requests passed through.
// Members-only gate (Plus/Family) goes here when paid limits are switched on; while testing, everyone gets the globe.
const TYPES = {
  json: 'application/json', js: 'text/javascript', css: 'text/css', html: 'text/html; charset=utf-8',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', ktx2: 'image/ktx2',
  glb: 'model/gltf-binary', gltf: 'model/gltf+json', b3dm: 'application/octet-stream', terrain: 'application/vnd.quantized-mesh',
  pmtiles: 'application/octet-stream', bin: 'application/octet-stream', wasm: 'application/wasm', geojson: 'application/geo+json',
};

export async function onRequest({ request, env, params }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  const parts = Array.isArray(params.path) ? params.path : [params.path || ''];
  const key = parts.join('/');
  if (!key.startsWith('web/') || key.includes('..')) return new Response('Not found', { status: 404 });
  if (!env.GLOBE) return new Response('Globe storage not connected', { status: 503 });

  const obj = await env.GLOBE.get(key, { range: request.headers, onlyIf: request.headers });
  if (obj === null) return new Response('Not found', { status: 404 });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  const ext = key.split('.').pop().toLowerCase();
  if (!headers.get('content-type') && TYPES[ext]) headers.set('content-type', TYPES[ext]);
  headers.set('etag', obj.httpEtag);
  headers.set('accept-ranges', 'bytes');
  headers.set('cache-control', 'public, max-age=31536000, immutable');

  if (!('body' in obj)) return new Response(null, { status: 304, headers }); // conditional request matched
  let status = 200;
  if (obj.range && request.headers.has('range')) {
    const r = obj.range;
    const start = 'suffix' in r ? obj.size - r.suffix : (r.offset ?? 0);
    const len = 'suffix' in r ? r.suffix : (r.length ?? obj.size - start);
    headers.set('content-range', `bytes ${start}-${start + len - 1}/${obj.size}`);
    headers.set('content-length', String(len));
    status = 206;
  } else {
    headers.set('content-length', String(obj.size));
  }
  return new Response(request.method === 'HEAD' ? null : obj.body, { status, headers });
}
