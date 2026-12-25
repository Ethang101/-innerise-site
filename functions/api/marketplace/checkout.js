// POST /api/marketplace/checkout  (InneRISE Marketplace, Phase 1, Stripe TEST MODE only)
// Body: {"lines":[{"sku":"everest_summit_glass_one","qty":1,"personalization":{...}}]}, Authorization: Bearer <InneRISE sign-in>.
// The InneRISE server checks the person (signed in, 18+, earned it) and prices every line from the catalog
// (mk_order_start); the browser never sets a price. Then a Stripe Checkout page is made for exactly those lines.
import { json, stripe, stripeKey, checkoutSessionBody, rpc, startError } from './_lib.js';

export async function onRequestPost({ request, env }) {
  const sk = stripeKey(env);
  if (sk.error === 'live_key_refused') return json({ error: 'live_key_refused', message: 'Checkout is in test mode only.' }, 503);
  if (sk.error || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return json({ error: 'not_configured', demo: true, message: 'Checkout is not switched on yet.' }, 503);
  const auth = request.headers.get('authorization') || '';
  if (!/^Bearer \S+$/.test(auth)) return json({ error: 'sign_in', message: 'Sign in to check out.' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const lines = Array.isArray(body?.lines) ? body.lines.slice(0, 30).map((l) => ({
    sku: String(l?.sku || '').slice(0, 80), qty: Math.max(1, Math.min(20, parseInt(l?.qty, 10) || 1)),
    personalization: l?.personalization && typeof l.personalization === 'object' ? l.personalization : {},
  })) : [];
  if (!lines.length) return json({ error: 'empty', message: 'Your bag is empty.' }, 400);

  let started;
  try { started = await rpc(env, 'mk_order_start', { lines }, { userJwt: auth.slice(7) }); }
  catch (e) { return json({ error: 'cannot_start', ...startError(e.message) }, e.status === 401 ? 401 : 409); }

  try {
    const origin = new URL(request.url).origin;
    const session = await stripe(env, 'POST', 'checkout/sessions', checkoutSessionBody(started, origin, env));
    return json({ url: session.url, order: started.order, test_mode: true });
  } catch (e) {
    return json({ error: 'stripe', message: "Checkout couldn't open. Nothing was charged." }, 502);
  }
}

export const onRequest = () => json({ error: 'method' }, 405);
