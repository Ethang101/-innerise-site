// InneRISE Marketplace fulfillment router (Phase 1 = Model A: the maker makes and ships). No routes in this file.
// The server (mk_order_paid / mk_route) already chose a maker and a mode for every line. This file groups the lines by
// maker and turns each group into that maker's order. Model B (warehouse) and C (in-house) lines are never sent to a
// maker: they wait in the order list for our own team. Every maker gets a DRAFT that a person confirms, and nothing is
// sent unless MK_SEND_TO_MAKERS is "yes" and that maker's key is set. Request shapes follow each maker's public API
// (Printful /orders, Printify /v1/shops/{id}/orders.json, Gelato /v4/orders) and must be checked against a sandbox
// account before the first real order.

const splitName = (n = '') => { const p = n.trim().split(/\s+/); return { first: p[0] || '', last: p.slice(1).join(' ') || '' }; };

export const MAKERS = {
  printful: {
    ready: (env) => !!env.PRINTFUL_TOKEN,
    build(order, lines) {
      const a = order.ship_to || {}, ad = a.address || {};
      return {
        url: 'https://api.printful.com/orders?confirm=false',
        body: {
          external_id: order.id.replace(/-/g, '').slice(0, 32),
          recipient: { name: a.name, address1: ad.line1, address2: ad.line2 || undefined, city: ad.city, state_code: ad.state,
                       country_code: ad.country || 'US', zip: ad.postal_code },
          items: lines.map((l) => ({ external_variant_id: l.supplier_sku || l.sku_id, quantity: l.qty,
                                     ...(l.print_file ? { files: [{ url: l.print_file }] } : {}) })),
        },
        headers: (env) => ({ authorization: `Bearer ${env.PRINTFUL_TOKEN}` }),
      };
    },
  },
  printify: {
    ready: (env) => !!(env.PRINTIFY_TOKEN && env.PRINTIFY_SHOP_ID),
    build(order, lines, env) {
      const a = order.ship_to || {}, ad = a.address || {}, n = splitName(a.name);
      return {
        url: `https://api.printify.com/v1/shops/${env.PRINTIFY_SHOP_ID || 'SHOP'}/orders.json`,
        body: {
          external_id: order.id, label: `InneRISE ${order.id.slice(0, 8)}`, shipping_method: 1, send_shipping_notification: false,
          address_to: { first_name: n.first, last_name: n.last, country: ad.country || 'US', region: ad.state, address1: ad.line1,
                        address2: ad.line2 || '', city: ad.city, zip: ad.postal_code },
          line_items: lines.map((l) => ({ sku: l.supplier_sku || l.sku_id, quantity: l.qty })),
        },
        headers: (env) => ({ authorization: `Bearer ${env.PRINTIFY_TOKEN}` }),
      };
    },
  },
  gelato: {
    ready: (env) => !!env.GELATO_API_KEY,
    build(order, lines) {
      const a = order.ship_to || {}, ad = a.address || {}, n = splitName(a.name);
      return {
        url: 'https://order.gelatoapis.com/v4/orders',
        body: {
          orderType: 'draft', orderReferenceId: order.id, customerReferenceId: order.user_id, currency: 'USD',
          items: lines.map((l) => ({ itemReferenceId: l.id, productUid: l.supplier_sku || l.sku_id, quantity: l.qty,
                                     ...(l.print_file ? { files: [{ type: 'default', url: l.print_file }] } : {}) })),
          shippingAddress: { firstName: n.first, lastName: n.last, addressLine1: ad.line1, addressLine2: ad.line2 || '',
                             city: ad.city, postCode: ad.postal_code, state: ad.state, country: ad.country || 'US' },
        },
        headers: (env) => ({ 'X-API-KEY': env.GELATO_API_KEY }),
      };
    },
  },
};

// Lines -> one package of work per maker (supplier_ships), plus the lines our own warehouse or workshop handles.
export function plan(order, lines) {
  const byMaker = {}, ours = [], unrouted = [];
  for (const l of lines) {
    if (!l.supplier_id || !l.mode) unrouted.push(l);
    else if (l.mode !== 'supplier_ships') ours.push(l);
    else (byMaker[l.supplier_id] ||= []).push(l);
  }
  return { byMaker, ours, unrouted };
}

// Sends (or, by default, only prepares) each maker's draft. Returns what happened per maker, for the log.
export async function dispatch(order, lines, env, fetcher = fetch) {
  const { byMaker, ours, unrouted } = plan(order, lines);
  const live = env.MK_SEND_TO_MAKERS === 'yes';
  const out = { makers: {}, ours: ours.map((l) => l.id), unrouted: unrouted.map((l) => l.id) };
  for (const [maker, group] of Object.entries(byMaker)) {
    const m = MAKERS[maker];
    if (!m) { out.makers[maker] = { status: 'no_adapter', lines: group.length }; continue; }
    const req = m.build(order, group, env);
    if (!live || !m.ready(env)) { out.makers[maker] = { status: 'prepared_not_sent', lines: group.length, request: req.body }; continue; }
    try {
      const r = await fetcher(req.url, { method: 'POST', headers: { 'content-type': 'application/json', ...req.headers(env) }, body: JSON.stringify(req.body) });
      const data = await r.json().catch(() => null);
      out.makers[maker] = r.ok ? { status: 'draft_created', lines: group.length, ref: String(data?.result?.id ?? data?.id ?? '') }
                               : { status: 'maker_refused', lines: group.length, http: r.status };
    } catch (e) { out.makers[maker] = { status: 'maker_unreachable', lines: group.length, error: String(e.message || e) }; }
  }
  return out;
}
