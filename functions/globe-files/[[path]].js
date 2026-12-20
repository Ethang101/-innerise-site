// functions/globe-files/[[path]].js for the website: hands out the globe's files from the private R2 bucket "innerise-globe".
// The bucket is in the same Cloudflare account as the website, connected by the R2 binding saved in the Pages project settings.
// No keys or secrets in code. The bucket stays private; only files under web/<version>/ can be read.
const pickBucket = (env) => env.GLOBE || env.INNERISE_GLOBE || env.innerise_globe ||
  Object.values(env).find((v) => v && typeof v.get === 'function' && typeof v.head === 'function' && typeof v.list === 'function');

function parseRange(h) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(h || '');
  if (!m || (m[1] === '' && m[2] === '')) return null;
  if (m[1] === '') return { suffix: Number(m[2]) };
  return m[2] === '' ? { offset: Number(m[1]) } : { offset: Number(m[1]), length: Number(m[2]) - Number(m[1]) + 1 };
}

export async function onRequest({ request, env, params }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  const key = (Array.isArray(params.path) ? params.path : [params.path || '']).join('/');
  if (!/^web\/[\w.-]+\/[^\\]+$/.test(key) || key.split('/').some((p) => p === '..' || p === '.')) return new Response('Not found', { status: 404 });
  const bucket = pickBucket(env);
  if (!bucket) return new Response('Globe storage not connected', { status: 503 });

  const range = parseRange(request.headers.get('range'));
  const obj = request.method === 'HEAD'
    ? await bucket.head(key)
    : await bucket.get(key, { range: range || undefined, onlyIf: request.headers });
  if (!obj) return new Response('Not found', { status: 404 });

  const out = new Headers({ 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=31536000, immutable' });
  obj.writeHttpMetadata(out);
  out.set('etag', obj.httpEtag);
  if (request.method === 'HEAD') { out.set('content-length', String(obj.size)); return new Response(null, { status: 200, headers: out }); }
  if (!('body' in obj) || !obj.body) return new Response(null, { status: 304, headers: out });   // If-None-Match matched
  if (range && obj.range) {
    const r = obj.range, start = 'suffix' in r ? obj.size - r.suffix : r.offset, len = 'suffix' in r ? r.suffix : (r.length ?? obj.size - r.offset);
    out.set('content-range', `bytes ${start}-${start + len - 1}/${obj.size}`);
    out.set('content-length', String(len));
    return new Response(obj.body, { status: 206, headers: out });
  }
  out.set('content-length', String(obj.size));
  return new Response(obj.body, { status: 200, headers: out });
}
