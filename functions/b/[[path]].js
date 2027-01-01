// innerise.app/b/<code>: a business's own InneRISE link and QR code (commercial launch, 2027-01-01). Every address under
// /b/ shows the one page in /b/index.html, which reads the code from the address itself (same as /c/).
export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  url.pathname = '/b/';
  return env.ASSETS.fetch(new Request(url.toString(), request));
}
