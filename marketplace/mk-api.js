// InneRISE Marketplace: the page's only door to the server. Uses the same sign-in as the dashboard (same site, same
// Supabase session), so nobody signs in twice. When the server's Marketplace isn't switched on yet (MK1 not run), or
// with ?demo, the page shows a clearly labelled preview with a sample person and never calls checkout.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../dashboard/config.js';
import { DEMO_TROPHIES } from './catalog.js?v=mk1228v';

const SUPABASE_JS = '/vendor/supabase-js-2.45.4.mjs'; // bundled copy (security audit W2, 12-31): no outside script at runtime
const q = new URLSearchParams(location.search);
let sb = null, mode = q.has('demo') ? 'demo' : null;

async function client() {
  if (sb) return sb;
  const { createClient } = await import(SUPABASE_JS);
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  return sb;
}

// 'live' = the server has the Marketplace; 'demo' = preview with sample data.
export async function start() {
  if (mode) return mode;
  try {
    const c = await client();
    const { error } = await c.from('mk_products').select('id').limit(1);
    mode = error ? 'demo' : 'live';
  } catch { mode = 'demo'; }
  return mode;
}
export const isDemo = () => mode === 'demo';

export async function me() {
  if (isDemo()) return { id: 'demo', name: 'Alex Rivera', demo: true };
  const { data } = await (await client()).auth.getSession();
  const u = data?.session?.user;
  return u ? { id: u.id, name: u.user_metadata?.full_name || u.user_metadata?.name || '', token: data.session.access_token } : null;
}

export async function trophies() {
  if (isDemo()) return DEMO_TROPHIES;
  const { data, error } = await (await client()).rpc('my_trophies');
  return error ? [] : data;
}

// The same rule the server uses (mk_check), for showing what's unlocked. The server checks again at checkout and payment.
export function earnedBy(requires, list) {
  if (!requires) return null;
  return list.filter((t) => t.kind === requires.kind
    && (requires.key ? t.key === requires.key : requires.key_prefix ? t.key.startsWith(requires.key_prefix) : true)
    && (requires.max_place == null || Number(t.details?.place) <= requires.max_place))
    .sort((a, b) => String(b.earned_on).localeCompare(String(a.earned_on)));
}

export async function canBuy(skus) {
  if (isDemo()) return Object.fromEntries(skus.map((s) => [s, { ok: true }]));
  const { data, error } = await (await client()).rpc('mk_can_buy', { skus });
  if (error) throw new Error("Couldn't check your account. Try again.");
  return data;
}

export async function confirmAdult() {
  const { error } = await (await client()).rpc('partner_age_confirm', { is_adult: true });
  if (error) throw new Error("Couldn't save that. Try again.");
}

// Anyone can check out: signed-in members with their own sign-in, guests with the public key (Stripe asks for their email).
export async function checkout(lines) {
  if (isDemo()) return { demo: true };
  const u = await me();
  // The InneRISE server's mk-checkout function (Stripe test mode only in Phase 1). Prices are set there, never here.
  const r = await fetch(`${SUPABASE_URL}/functions/v1/mk-checkout`, { method: 'POST',
    headers: { 'content-type': 'application/json', apikey: SUPABASE_ANON_KEY, authorization: `Bearer ${u ? u.token : SUPABASE_ANON_KEY}` }, body: JSON.stringify({ lines }) });
  return r.json().catch(() => ({ error: 'error', message: "Checkout couldn't start. Nothing was charged." }));
}

export async function myOrders() {
  if (isDemo()) return [];
  const { data, error } = await (await client()).rpc('mk_my_orders');
  if (error) throw new Error("Couldn't load your orders.");
  return data;
}

// The bag lives in this browser only until checkout.
const BAG = 'innerise.marketplace.bag';
export const bag = {
  get() { try { return JSON.parse(localStorage.getItem(BAG)) || []; } catch { return []; } },
  set(v) { try { localStorage.setItem(BAG, JSON.stringify(v.slice(0, 30))); } catch { /* private window */ } },
  add(line) { const b = this.get(); const k = JSON.stringify([line.sku, line.personalization || {}]);
    const hit = b.find((x) => JSON.stringify([x.sku, x.personalization || {}]) === k);
    if (hit) hit.qty = Math.min(20, hit.qty + (line.qty || 1)); else b.push({ sku: line.sku, qty: line.qty || 1, personalization: line.personalization || {} });
    this.set(b); return b; },
  clear() { this.set([]); },
};

// Progress toward editions not earned yet (Ethan 12-26 16:59Z: the bar and percentage matter).
// Preview: sample numbers. Live: needs the server function my_adventure_progress (not on the server yet), until then none.
export async function progress() {
  if (isDemo()) return { climb_denali: { done: 12860, total: 20310, unit: 'ft' }, appalachian_trail: { done: 1626, total: 2197, unit: 'mi' } };
  try { const { data, error } = await (await client()).rpc('my_adventure_progress'); if (error || !data) return {};
    return Object.fromEntries(data.map((r) => [r.key, { done: r.done, total: r.total, unit: r.unit }])); } catch { return {}; }
}

// Unlock codes (event or partner codes). Server function mk_redeem_code is written and tested on a private copy, not on the server yet.
export async function redeemCode(code) {
  if (isDemo()) return { ok: false, reason: 'preview' };
  const { data, error } = await (await client()).rpc('mk_redeem_code', { code });
  if (error) throw new Error(error.message);
  return data;
}
