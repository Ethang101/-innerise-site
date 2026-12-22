// InneRISE Dashboard demo: Founding Partners (founding-partners-2026-12-01: founding_partner_get, founding_partner_request,
// founding_partner_withdraw, founding_staff_list, founding_staff_set), in memory, with made-up sample data. Plugs into demo.js
// the way demo-staff.js does, on the same database. The same argument names, rules and error codes as the SQL:
//   an organization's administrators ask (category local | regional | national | education_enterprise, an optional note up to
//   500 characters), change a waiting request, or take it back; a designated or removed one can't ask again.
//   InneRISE staff list requests (requested first, oldest first) and decide: designated (a waiting or removed one, and only a
//   verified, active organization), declined (a waiting one) or removed (a designated one); a note of 5 to 200 characters to
//   decline or remove, up to 200 otherwise. The badge is on only while designated and the organization is active.
// Nothing here orders or places anything: the badge is a label only.
import { SUMMIT } from './demo-staff.js?v=inv1222';

const DAY = 864e5;
const err = (code, more = {}) => ({ error: code, ...more });
const CATEGORIES = ['local', 'regional', 'national', 'education_enterprise'];
const STATUSES = ['requested', 'designated', 'declined', 'withdrawn', 'removed'];

export const FOUNDING_SIGNATURES = {
  founding_partner_get: { args: ['o'], required: ['o'], uuids: ['o'] },
  founding_partner_request: { args: ['o', 'd'], required: ['o', 'd'], uuids: ['o'] },
  founding_partner_withdraw: { args: ['o'], required: ['o'], uuids: ['o'] },
  founding_staff_list: { args: ['st'], required: [] },
  founding_staff_set: { args: ['o', 'st', 'note'], required: ['o', 'st', 'note'], uuids: ['o'] },
};

// ?demo=sponsor (and counter, gymdesk): Peak Fitness is a Founding Partner. ?demo=staff: Peak Fitness (verified) and Summit
// Climbing Gym (still being verified) are waiting. Everywhere else: no requests yet.
export function seedFounding(db, start, refs) {
  db.founding = [];
  if (!refs) return db;
  const now = Date.now();
  const at = (days) => new Date(now + days * DAY).toISOString();
  const row = (o) => db.founding.push({ requested_by: refs.me, decided_by: null, decided_at: null, decision_note: null, designated_at: null,
    request_note: null, ...o, updated_at: o.updated_at || o.requested_at });
  if (['sponsor', 'counter', 'gymdesk'].includes(start)) {
    row({ org_id: refs.peak, status: 'designated', category: 'local', request_note: 'We sponsor family Challenges every season.',
      requested_at: at(-21), decided_at: at(-19), designated_at: at(-19), decision_note: 'Welcome aboard.', updated_at: at(-19) });
  }
  if (start === 'staff') {
    row({ org_id: refs.peak, status: 'requested', category: 'local', request_note: 'We sponsor family Challenges every season.', requested_at: at(-2) });
    row({ org_id: SUMMIT, status: 'requested', category: 'regional', request_note: 'Climbing nights for families across three cities.',
      requested_at: at(-1) });
  }
  return db;
}

export function foundingFunctions(h) {
  const D = () => h.db();
  const rows = () => (D().founding = D().founding || []);
  const isStaff = () => !!h.me() && (D().staff || []).includes(h.me());
  const notStaff = () => { throw Object.assign(new Error('not_staff'), { code: 'P0001' }); };
  const orgOf = (o) => D().orgs.find((g) => g.id === o) || null;
  const rowOf = (o) => rows().find((f) => f.org_id === o) || null;
  // 068's org_has_role with no roles: an active administrator of the whole organization, while it is active or pending.
  const isAdmin = (o) => {
    const g = orgOf(o);
    return !!g && ['active', 'pending'].includes(g.status) && h.hasRole(o, h.me(), [], null);
  };
  const badge = (o) => { const f = rowOf(o); const g = orgOf(o); return !!f && !!g && f.status === 'designated' && g.status === 'active'; };
  const now = () => new Date().toISOString();
  const fns = {
    founding_partner_get({ o }) {
      if (!isAdmin(o)) return err('not_allowed');
      const f = rowOf(o);
      const has = !!f;
      return { ok: true, org_id: o, org_status: orgOf(o).status, status: has ? f.status : 'none', category: has ? f.category : null,
        request_note: has ? f.request_note : null, requested_at: has ? f.requested_at : null, decided_at: has ? f.decided_at : null,
        decision_note: has ? f.decision_note : null, designated_at: has ? f.designated_at : null, badge: badge(o),
        can_request: !has || ['declined', 'withdrawn'].includes(f.status), can_change: has && f.status === 'requested',
        can_withdraw: has && f.status === 'requested', categories: [...CATEGORIES] };
    },
    founding_partner_request({ o, d }) {
      if (!isAdmin(o)) return err('not_allowed');
      if (!d || typeof d !== 'object' || Array.isArray(d)) return err('details');
      if (!CATEGORIES.includes(d.category)) return err('category');
      if ('note' in d && d.note != null && typeof d.note !== 'string') return err('note');
      const nt = String(d.note || '').trim() || null;
      if (nt && nt.length > 500) return err('note');
      const f = rowOf(o);
      if (f && f.status === 'designated') return err('already_designated');
      if (f && f.status === 'removed') return err('removed');
      if (f) {
        const waiting = f.status === 'requested';
        Object.assign(f, { status: 'requested', category: d.category, request_note: nt, requested_by: h.me(),
          requested_at: waiting ? f.requested_at : now(), decided_by: waiting ? f.decided_by : null, decided_at: waiting ? f.decided_at : null,
          decision_note: waiting ? f.decision_note : null, updated_at: now() });
      } else {
        rows().push({ org_id: o, status: 'requested', category: d.category, request_note: nt, requested_by: h.me(), requested_at: now(),
          decided_by: null, decided_at: null, decision_note: null, designated_at: null, updated_at: now() });
      }
      return { ok: true, status: 'requested', category: d.category };
    },
    founding_partner_withdraw({ o }) {
      if (!isAdmin(o)) return err('not_allowed');
      const f = rowOf(o);
      if (!f || f.status !== 'requested') return err('not_requested');
      Object.assign(f, { status: 'withdrawn', updated_at: now() });
      return { ok: true, status: 'withdrawn' };
    },
    founding_staff_list({ st = 'requested' } = {}) {
      if (!isStaff()) notStaff();
      if (st != null && !STATUSES.includes(st)) return err('status');
      const list = rows().filter((f) => st == null || f.status === st).map((f) => ({ f, g: orgOf(f.org_id) })).filter((x) => x.g);
      list.sort((a, b) => {
        const ra = a.f.status === 'requested' ? a.f.requested_at : null;
        const rb = b.f.status === 'requested' ? b.f.requested_at : null;
        if (ra !== rb) return ra == null ? 1 : rb == null ? -1 : ra < rb ? -1 : 1;
        return a.f.updated_at > b.f.updated_at ? -1 : a.f.updated_at < b.f.updated_at ? 1 : 0;
      });
      return { ok: true, requests: list.map(({ f, g }) => ({ org_id: g.id, name: g.name, kind: g.kind, org_status: g.status,
        verified_at: g.verified_at ?? null, legal_name: g.legal_name ?? null, website: g.website ?? null, city: g.city ?? null,
        region: g.region ?? null, country: g.country ?? null, status: f.status, category: f.category, request_note: f.request_note,
        requested_at: f.requested_at, decided_at: f.decided_at, decision_note: f.decision_note, designated_at: f.designated_at,
        badge: badge(g.id) })) };
    },
    founding_staff_set({ o, st, note }) {
      if (!isStaff()) notStaff();
      const g = orgOf(o);
      if (!g) return err('not_found');
      const nt = String(note ?? '').trim() || null;
      const f = rowOf(o);
      if (!['designated', 'declined', 'removed'].includes(st)) return err('status');
      if ((['declined', 'removed'].includes(st) && (!nt || nt.length < 5)) || (nt && nt.length > 200)) return err('note');
      if (!f) return err('no_request');
      if ((st === 'designated' && !['requested', 'removed'].includes(f.status)) || (st === 'declined' && f.status !== 'requested')) return err('not_requested');
      if (st === 'removed' && f.status !== 'designated') return err('not_designated');
      if (st === 'designated' && g.status !== 'active') return err('not_verified');
      Object.assign(f, { status: st, decided_by: h.me(), decided_at: now(), decision_note: nt,
        designated_at: st === 'designated' ? f.designated_at || now() : f.designated_at, updated_at: now() });
      return { ok: true, status: st, badge: badge(o) };
    },
  };
  return { fns, badge };
}
