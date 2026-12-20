// functions/globe-files/[[path]].js for the website: hands out the globe's files from the private bucket "innerise-globe".
// The bucket is in another Cloudflare account than the website, so a binding can't reach it; each request is signed instead (S3, AWS4-HMAC-SHA256).
// Needs two ENCRYPTED settings in the Pages project, entered by the owner, never written in code: R2_KEY_ID and R2_SECRET (a key that may only READ this one bucket).
const HOST = 'bb3767939ac057775aa8fea867861f7e.r2.cloudflarestorage.com', BUCKET = 'innerise-globe', EMPTY = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
const te = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const hmac = async (k, m) => crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), te.encode(m));
const enc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());

export async function signed(key, id, secret, now = new Date()) {
  const t = now.toISOString().replace(/[-:]|\.\d{3}/g, ''), day = t.slice(0, 8), scope = `${day}/auto/s3/aws4_request`, path = '/' + [BUCKET, ...key.split('/')].map(enc).join('/'), names = 'host;x-amz-content-sha256;x-amz-date';
  const ask = ['GET', path, '', `host:${HOST}`, `x-amz-content-sha256:${EMPTY}`, `x-amz-date:${t}`, '', names, EMPTY].join('\n');
  const text = ['AWS4-HMAC-SHA256', t, scope, hex(await crypto.subtle.digest('SHA-256', te.encode(ask)))].join('\n');
  let k = te.encode('AWS4' + secret); for (const s of [day, 'auto', 's3', 'aws4_request']) k = await hmac(k, s);
  return { url: `https://${HOST}${path}`, headers: { 'x-amz-date': t, 'x-amz-content-sha256': EMPTY, authorization: `AWS4-HMAC-SHA256 Credential=${id}/${scope}, SignedHeaders=${names}, Signature=${hex(await hmac(k, text))}` } };
}

export async function onRequest({ request, env, params }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  const key = (Array.isArray(params.path) ? params.path : [params.path || '']).join('/');
  if (!/^web\/[\w.-]+\/[^\\]+$/.test(key) || key.split('/').some(p => p === '..' || p === '.')) return new Response('Not found', { status: 404 });
  if (!env.R2_KEY_ID || !env.R2_SECRET) return new Response('Globe storage not connected', { status: 503 });
  const { url, headers } = await signed(key, env.R2_KEY_ID, env.R2_SECRET);
  for (const h of ['range', 'if-none-match']) { const v = request.headers.get(h); if (v) headers[h] = v; }
  const r = await fetch(url, { headers });
  if (![200, 206, 304, 416].includes(r.status)) { await r.body?.cancel(); return new Response(r.status === 404 ? 'Not found' : 'Globe storage error', { status: r.status === 404 ? 404 : 502 }); }   // the store's own message is never passed on
  const out = new Headers({ 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff', 'cache-control': r.status === 416 ? 'no-store' : 'public, max-age=31536000, immutable' });
  for (const h of ['content-type', 'content-length', 'content-range', 'etag']) { const v = r.headers.get(h); if (v) out.set(h, v); }
  return new Response(request.method === 'HEAD' || r.status === 304 || r.status === 416 ? null : r.body, { status: r.status, headers: out });
}
