// Demo only: members-only Challenges (MEMBERS_ONLY.sql, Ethan 01-01 16:29Z), made up, in the browser. The same answers and
// refusals the server gives for what the dashboard uses. The people on the list are made up.

export const MEMBERS_SIGNATURES = {
  partner_roster_get: { args: ['o'], required: ['o'], uuids: ['o'] },
  partner_roster_settings_set: { args: ['o', 'code_on', 'approve'], required: ['o', 'code_on', 'approve'], uuids: ['o'] },
  partner_roster_code_replace: { args: ['o'], required: ['o'], uuids: ['o'] },
  partner_roster_invite: { args: ['o', 'label', 'days'], required: ['o'], uuids: ['o'] },
  partner_roster_invite_revoke: { args: ['o', 'invite'], required: ['o', 'invite'], uuids: ['o', 'invite'] },
  partner_roster_decide: { args: ['o', 'person', 'yes'], required: ['o', 'person', 'yes'], uuids: ['o', 'person'] },
  partner_roster_remove: { args: ['o', 'person'], required: ['o', 'person'], uuids: ['o', 'person'] },
  partner_roster_note: { args: ['o', 'person', 'note'], required: ['o', 'person'], uuids: ['o', 'person'] },
  partner_campaign_members_only_set: { args: ['campaign', 'yes'], required: ['campaign', 'yes'], uuids: ['campaign'] },
  partner_roster_join: { args: ['code'], required: ['code'] },
  partner_roster_mine: { args: [], required: [] },
  partner_roster_leave: { args: ['o'], required: ['o'], uuids: ['o'] },
};

const err = (e, extra = {}) => ({ error: e, ...extra });
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = (n) => Array.from({ length: n }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');
const SAMPLE = [['Avery', 'avery.g', 'member', 'invite', 'Member 1042'], ['Jordan', 'jordan_p', 'member', 'code', null],
  ['Sam', 'sam.golfs', 'member', 'code', null], ['Riley', null, 'requested', 'code', null]];

export function membersFunctions(h) {
  const D = h.db;
  const rosters = () => (D().rosters = D().rosters || {});
  const mo = () => (D().membersOnly = D().membersOnly || {});
  const can = (o) => h.hasRole(o, h.me(), ['challenge_coordinator']);
  const partner = (o) => (D().orgs || []).find((g) => g.id === o && g.kind === 'partner');
  const roster = (o) => {
    const all = rosters();
    if (!all[o]) {
      const day = (k) => new Date(Date.now() - k * 864e5).toISOString();
      all[o] = { code: code(8), code_on: true, approve: true, invites: [],
        // Made-up members only for the ready-made samples; a business registered now starts with an empty list.
        members: ((D().sampleOrgs || []).includes(o) ? SAMPLE : []).map(([first_name, username, status, how, note], k) => ({ user_id: h.newId(), first_name, username, status, how, note, since: day(40 - k * 9) })) };
    }
    return all[o];
  };
  const fns = {
    partner_roster_get({ o }) {
      if (!partner(o) || !can(o)) return err('not_allowed');
      const r = roster(o);
      const now = Date.now();
      return { code: r.code, code_on: r.code_on, approve: r.approve, plan_ok: true,
        members: [...r.members].sort((a, b) => (a.status === b.status ? 0 : a.status === 'requested' ? -1 : 1)),
        invites: r.invites.filter((v) => !v.used && !v.revoked && Date.parse(v.expires_at) > now),
        members_only: Object.keys(mo()).filter((id) => (D().campaigns || []).some((c) => c.id === id && c.org_id === o)) };
    },
    partner_roster_settings_set({ o, code_on, approve }) {
      if (!partner(o) || !can(o)) return err('not_allowed');
      Object.assign(roster(o), { code_on: !!code_on, approve: !!approve });
      return { ok: true };
    },
    partner_roster_code_replace({ o }) {
      if (!partner(o) || !can(o)) return err('not_allowed');
      roster(o).code = code(8);
      return { ok: true, code: roster(o).code };
    },
    partner_roster_invite({ o, label, days }) {
      if (!partner(o) || !can(o)) return err('not_allowed');
      const d = days == null ? 30 : Number(days);
      if (!Number.isInteger(d) || d < 1 || d > 365) return err('days');
      const v = { id: h.newId(), code: code(10), label: (label || '').trim().slice(0, 60) || null, expires_at: new Date(Date.now() + d * 864e5).toISOString() };
      roster(o).invites.unshift(v);
      return { ok: true, ...v };
    },
    partner_roster_invite_revoke({ o, invite }) {
      if (!partner(o) || !can(o)) return err('not_allowed');
      const v = roster(o).invites.find((x) => x.id === invite && !x.used && !x.revoked);
      if (!v) return err('not_found');
      v.revoked = true;
      return { ok: true };
    },
    partner_roster_decide({ o, person, yes }) {
      if (!partner(o) || !can(o)) return err('not_allowed');
      const r = roster(o);
      const m = r.members.find((x) => x.user_id === person && x.status === 'requested');
      if (!m) return err('not_found');
      if (yes) Object.assign(m, { status: 'member', since: new Date().toISOString() });
      else r.members = r.members.filter((x) => x !== m);
      return { ok: true };
    },
    partner_roster_remove({ o, person }) {
      if (!partner(o) || !can(o)) return err('not_allowed');
      const r = roster(o);
      const n = r.members.length;
      r.members = r.members.filter((x) => x.user_id !== person);
      return r.members.length < n ? { ok: true } : err('not_found');
    },
    partner_roster_note({ o, person, note }) {
      if (!partner(o) || !can(o)) return err('not_allowed');
      const m = roster(o).members.find((x) => x.user_id === person);
      if (!m) return err('not_found');
      m.note = (note || '').trim().slice(0, 60) || null;
      return { ok: true };
    },
    partner_campaign_members_only_set({ campaign, yes }) {
      const c = (D().campaigns || []).find((x) => x.id === campaign);
      if (!c || !can(c.org_id)) return err('not_allowed');
      if (c.kind !== 'sponsored_challenge') return err('not_a_challenge');
      if (!['draft', 'rejected'].includes(c.status)) return err('locked');
      if (yes) mo()[campaign] = true; else delete mo()[campaign];
      return { ok: true, members_only: !!yes };
    },
    partner_roster_join({ code: c }) {
      const k = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const o = Object.keys(rosters()).find((id) => rosters()[id].code_on && rosters()[id].code === k)
        || Object.keys(rosters()).find((id) => rosters()[id].invites.some((v) => v.code === k && !v.used && !v.revoked));
      if (!o) return err('not_found');
      const r = rosters()[o];
      const inv = r.invites.find((v) => v.code === k);
      if (inv) inv.used = true;
      const status = inv || !r.approve ? 'member' : 'requested';
      (D().myRosters = D().myRosters || []).push({ org_id: o, status });
      return { ok: true, status, partner: { name: (partner(o) || {}).name || 'The business' } };
    },
    partner_roster_mine() { return (D().myRosters || []).map((m) => ({ partner: { name: (partner(m.org_id) || {}).name || 'A business' }, status: m.status })); },
    partner_roster_leave() { return err('not_found'); },
  };
  return { fns };
}
