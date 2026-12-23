// innerise.app/j/<code>: every address under /j/ shows the one page in /j/index.html (the page reads the code from the
// address itself). _redirects' 200 rewrite fell back to the home page on Pages (12-23 live check), so this serves it directly.
export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  url.pathname = '/j/';
  return env.ASSETS.fetch(new Request(url.toString(), request));
}
