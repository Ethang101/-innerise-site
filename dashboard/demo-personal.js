// InneRISE Dashboard demo: the personal dashboard (/me/), in memory, with made-up sample people. Plugs into demo.js the way
// demo-founding.js does, on the same database. The same argument names, answers and error codes as the SQL:
//   my_family_role (016_family.sql): 'owner', 'parent' or 'child' ('child' only in ?demo=child).
//   connect_overview (008_groups_challenges.sql): me, connections, groups, challenges and inbox.
//   org_invite_preview and org_join (068_organizations.sql): join an organization with its 8-character invite code; under 13
//   can't join by themselves; a teen or a child account waits (pending) in a school or district.
// Nothing here is a real person: every name is made up.

const DAY = 864e5;
const err = (code) => ({ error: code });

export const PERSONAL_SIGNATURES = {
  my_family_role: { args: [], required: [] },
  connect_overview: { args: [], required: [] },
  org_invite_preview: { args: ['code_in'], required: ['code_in'] },
  org_join: { args: ['code_in', 'band', 'consents'], required: ['code_in', 'band'] },
};

const day = (d) => new Date(Date.now() + d * DAY).toISOString().slice(0, 10);

export function seedPersonal(db, start) {
  const child = start === 'child';
  db.personal = {
    child,
    joins: 0,
    connections: [
      { first_name: 'Casey', my_label: 'Friend' },
      { first_name: 'Morgan', my_label: 'Sister' },
      { first_name: 'Taylor', my_label: 'Friend' },
    ],
    challenges: child ? [
      { title: 'Most steps this week', status: 'active', measure: 'steps', scoring: 'most', days: 7, starts_on: day(-2), ends_on: day(4), prize: 'Pick Saturday breakfast', my_status: 'accepted' },
    ] : [
      { title: 'Walk to Win', status: 'active', measure: 'steps', scoring: 'most', days: 14, starts_on: day(-5), ends_on: day(8), prize: 'Loser buys coffee', my_status: 'accepted' },
      { title: 'Phone-Free Evenings', status: 'active', measure: 'phone_free', scoring: 'goal', days: 7, starts_on: day(-1), ends_on: day(5), prize: null, my_status: 'accepted' },
      { title: 'Weekend Hike Hours', status: 'invited', measure: 'active_minutes', scoring: 'most', days: 2, starts_on: day(2), ends_on: day(3), prize: 'Winner picks the trail', my_status: 'invited' },
    ],
  };
  return db;
}

// h: { db(), me(), org(id), newId() }
export function personalFunctions(h) {
  const P = () => h.db().personal;
  const codeOf = (c) => String(c || '').trim().toUpperCase();
  const openInvite = (c) => {
    const inv = h.db().invitations.find((x) => x.code === codeOf(c));
    if (!inv || inv.status !== 'open' || Date.parse(inv.expires_at) < Date.now() || inv.uses >= inv.max_uses) return null;
    const g = h.org(inv.org_id);
    return g && g.status === 'active' ? { inv, g } : null;
  };
  const fns = {
    my_family_role() { return P().child ? 'child' : 'owner'; },

    connect_overview() {
      const u = h.db().users[h.me()];
      return {
        me: { user_id: h.me(), first_name: u.first_name, avatar_path: null, invite_code: 'K7M2QX', discoverable: true },
        connections: P().connections.map((c, i) => ({ id: `c${i}`, status: 'accepted', incoming: false, user_id: `u${i}`, first_name: c.first_name,
          avatar_path: null, my_label: c.my_label, their_label: null })),
        groups: [],
        challenges: P().challenges.map((c, i) => ({ id: `ch${i}`, group_id: null, ...c })),
        inbox: [],
      };
    },

    org_invite_preview({ code_in }) {
      const f = openInvite(code_in);
      if (!f) return err('invalid_code');
      const unit = f.inv.unit_id ? h.db().units.find((u) => u.id === f.inv.unit_id) : null;
      return { ok: true, org_name: f.g.name, org_kind: f.g.kind, unit_name: unit ? unit.name : null, member_type: f.inv.member_type,
        offers_workplace: !!f.g.offers_workplace, offers_challenges: !!f.g.offers_challenges };
    },

    org_join({ code_in, band, consents = {} }) {
      if (!['adult', 'teen', 'under13'].includes(band)) return err('age_band');
      const f = openInvite(code_in);
      if (!f) return err('invalid_code');
      if (band === 'under13') return err('needs_guardian');
      const school = ['school', 'district'].includes(f.g.kind);
      let status = 'active';
      if (school && (band === 'teen' || P().child)) status = 'pending';
      else if (P().child) return err('needs_guardian');
      const db = h.db();
      const prev = db.members.find((m) => m.org_id === f.g.id && m.user_id === h.me());
      if (prev && ['active', 'pending'].includes(prev.status)) return err('already_member');
      if (prev && prev.status === 'removed') return err('not_allowed');
      if (prev) Object.assign(prev, { member_type: f.inv.member_type, age_band: band, status, joined_at: new Date().toISOString(), ended_at: null });
      else db.members.push({ org_id: f.g.id, user_id: h.me(), member_type: f.inv.member_type, age_band: band, status, joined_at: new Date().toISOString(), ended_at: null });
      if (f.inv.unit_id && !db.unitMembers.some((x) => x.unit_id === f.inv.unit_id && x.user_id === h.me())) {
        db.unitMembers.push({ unit_id: f.inv.unit_id, user_id: h.me(), org_id: f.g.id });
      }
      f.inv.uses += 1;
      P().lastConsents = consents; // what the flow test checks: only the answers given
      return { ok: true, org_id: f.g.id, status };
    },
  };
  return { fns };
}
