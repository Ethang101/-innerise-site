// InneRISE Marketplace (Phase 1): shared helpers for the checkout and Stripe webhook functions. No routes in this file.
// Stripe runs in TEST MODE ONLY in Phase 1: any live key is refused. Makers (Printful, Printify, Gelato) get DRAFT orders
// only, and only when MK_SEND_TO_MAKERS is "yes"; otherwise the order each maker would get is logged and nothing is sent.
// Settings the Pages project needs (none are in code): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
// STRIPE_TEST_SECRET_KEY, STRIPE_TEST_WEBHOOK_SECRET; optional MK_STRIPE_TAX=on, MK_SEND_TO_MAKERS=yes,
// PRINTFUL_TOKEN, PRINTIFY_TOKEN + PRINTIFY_SHOP_ID, GELATO_API_KEY.

export const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
});

// ---------- Stripe (test mode only) ----------
export function stripeKey(env) {
  const k = env.STRIPE_TEST_SECRET_KEY || '';
  if (!k) return { error: 'not_configured' };
  if (!/^(sk|rk)_test_/.test(k)) return { error: 'live_key_refused' };   // Phase 1 never takes real money
  return { key: k };
}

// Stripe wants form encoding with brackets for nested values.
export function form(obj, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const name = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v, name, out); else out.append(name, String(v));
  }
  return out;
}

export async function stripe(env, method, path, body, fetcher = fetch) {
  const sk = stripeKey(env);
  if (sk.error) throw new Error(sk.error);
  const r = await fetcher(`https://api.stripe.com/v1/${path}`, {
    method, headers: { authorization: `Bearer ${sk.key}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: body ? form(body).toString() : undefined,
  });
  const data = await r.json();
  if (!r.ok) throw new Error(`stripe ${r.status}: ${data?.error?.message || 'error'}`);
  return data;
}

// Example shipping rates until Ethan sets real ones (US only in Phase 1).
export function shippingOptions(subtotalCents) {
  const std = subtotalCents >= 7500 ? 0 : 595;
  return [
    { shipping_rate_data: { display_name: std ? 'Standard' : 'Standard (free over $75)', type: 'fixed_amount',
      fixed_amount: { amount: std, currency: 'usd' },
      delivery_estimate: { minimum: { unit: 'business_day', value: 5 }, maximum: { unit: 'business_day', value: 9 } } } },
    { shipping_rate_data: { display_name: 'Faster', type: 'fixed_amount', fixed_amount: { amount: 1495, currency: 'usd' },
      delivery_estimate: { minimum: { unit: 'business_day', value: 2 }, maximum: { unit: 'business_day', value: 4 } } } },
  ];
}

export function checkoutSessionBody({ order, lines, subtotal_cents: subtotal }, origin, env) {
  const body = {
    mode: 'payment',
    client_reference_id: order,
    metadata: { mk_order: order },
    payment_intent_data: { metadata: { mk_order: order } },
    success_url: `${origin}/marketplace/?v=orders&paid=${order}`,
    cancel_url: `${origin}/marketplace/?v=bag`,
    shipping_address_collection: { allowed_countries: { 0: 'US' } },
    shipping_options: Object.fromEntries(shippingOptions(subtotal).map((o, i) => [i, o])),
    line_items: Object.fromEntries(lines.map((l, i) => [i, {
      quantity: l.qty,
      price_data: { currency: 'usd', unit_amount: l.unit_price_cents,
        product_data: { name: l.title + (l.option ? ` (${l.option})` : ''), metadata: { sku: l.sku } } },
    }])),
  };
  if (env.MK_STRIPE_TAX === 'on') body.automatic_tax = { enabled: true };
  return body;
}

// Stripe-Signature: t=<time>,v1=<hex hmac of "t.body">. Checked with the webhook secret; 5 minutes of leeway.
export async function verifyStripeSignature(payload, header, secret, now = Date.now()) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(',').map((p) => p.split('=')).filter((p) => p.length === 2).map(([k, v]) => [k, v]));
  const sigs = header.split(',').filter((p) => p.startsWith('v1=')).map((p) => p.slice(3));
  const t = Number(parts.t);
  if (!t || !sigs.length || Math.abs(now / 1000 - t) > 300) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${payload}`)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
  return sigs.some((s) => s.length === hex.length && timingSafeEqual(s, hex));
}
function timingSafeEqual(a, b) { let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

// ---------- InneRISE server (Supabase) ----------
export async function rpc(env, fn, args, { userJwt, service } = {}, fetcher = fetch) {
  const key = service ? env.SUPABASE_SERVICE_ROLE_KEY : env.SUPABASE_ANON_KEY;
  if (!env.SUPABASE_URL || !key) throw new Error('not_configured');
  const r = await fetcher(`${env.SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: key, authorization: `Bearer ${service ? key : userJwt}`, 'content-type': 'application/json' },
    body: JSON.stringify(args),
  });
  const text = await r.text();
  const data = text ? JSON.parse(text) : null;
  if (!r.ok) { const e = new Error(data?.message || `rpc ${fn} ${r.status}`); e.status = r.status; e.code = data?.code; throw e; }
  return data;
}

export async function select(env, table, query, fetcher = fetch) {
  const r = await fetcher(`${env.SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
  });
  if (!r.ok) throw new Error(`select ${table} ${r.status}`);
  return r.json();
}

// Why an order could not start, in plain words for the bag page.
export function startError(message = '') {
  const m = /mk:(\w+):(\S+)/.exec(message);
  const why = m ? m[1] : '';
  const words = {
    not_earned: "One of these pieces isn't unlocked on your account yet.",
    under_18: 'Ordering is for adults. A parent can order from their own account.',
    age_unknown: 'Please confirm you are 18 or older first.',
    unavailable: "One of these pieces isn't available right now.",
    sign_in: 'Sign in to check out.',
  };
  return { reason: why || 'error', sku: m ? m[2] : null, message: words[why] || "Checkout couldn't start. Nothing was charged." };
}
