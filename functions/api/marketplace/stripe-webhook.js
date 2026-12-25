// POST /api/marketplace/stripe-webhook  (Stripe sends checkout.session.completed here; TEST MODE only in Phase 1)
// 1. Checks Stripe's signature. 2. Reads the real Stripe fee. 3. mk_order_paid: the server checks again that every earned
// piece is still earned, marks the order paid and picks a maker per line (or holds it for a person). 4. Prepares each
// maker's draft order (sent only when MK_SEND_TO_MAKERS is "yes").
import { json, stripe, stripeKey, verifyStripeSignature, rpc, select } from './_lib.js';
import { dispatch } from './_makers.js';

export async function onRequestPost({ request, env }) {
  if (stripeKey(env).error || !env.STRIPE_TEST_WEBHOOK_SECRET || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not_configured' }, 503);
  const payload = await request.text();
  if (!(await verifyStripeSignature(payload, request.headers.get('stripe-signature'), env.STRIPE_TEST_WEBHOOK_SECRET)))
    return json({ error: 'bad_signature' }, 400);
  const event = JSON.parse(payload);
  if (event.livemode) return json({ error: 'live_event_refused' }, 400);
  if (event.type !== 'checkout.session.completed') return json({ ignored: event.type });
  const s = event.data.object;
  const order = s.metadata?.mk_order || s.client_reference_id;
  if (!order || s.payment_status !== 'paid') return json({ ignored: 'not_paid' });

  let fee = null;
  try {
    const pi = await stripe(env, 'GET', `payment_intents/${s.payment_intent}?expand[]=latest_charge.balance_transaction`);
    fee = pi?.latest_charge?.balance_transaction?.fee ?? null;
  } catch { /* the fee is filled in later from Stripe's payout report */ }

  const ship = s.shipping_details || s.collected_information?.shipping_details || null;
  const paid = await rpc(env, 'mk_order_paid', {
    o: order, session: s.id, payment_intent: s.payment_intent, total: s.amount_total, tax: s.total_details?.amount_tax ?? 0,
    shipping: s.total_details?.amount_shipping ?? 0, ship, fee, live: false,
  }, { service: true });
  if (paid?.already || paid?.held) return json({ ok: true, paid });

  const [o] = await select(env, 'mk_orders', `id=eq.${encodeURIComponent(order)}&select=id,user_id,ship_to`);
  const lines = await select(env, 'mk_order_lines', `order_id=eq.${encodeURIComponent(order)}&select=id,sku_id,qty,supplier_id,mode,personalization`);
  const sent = await dispatch(o, lines, env);
  console.log('mk dispatch', order, JSON.stringify({ makers: Object.fromEntries(Object.entries(sent.makers).map(([k, v]) => [k, v.status])) }));
  return json({ ok: true, paid, makers: Object.fromEntries(Object.entries(sent.makers).map(([k, v]) => [k, v.status])) });
}

export const onRequest = () => json({ error: 'method' }, 405);
