// Demo only: Bonus Challenges and results confirmation (BONUS_CHALLENGES.sql, RESULTS_CONFIRM.sql, commercial launch
// 2027-01-01), made up, in the browser. The same answers and refusals the server gives for what the dashboard uses.
// Nothing here picks real winners: a demo bonus that has ended shows made-up provisional winners to confirm.

export const BONUS_SIGNATURES = {
  challenge_bonus_create: { args: ['ch', 'd'], required: ['ch', 'd'], uuids: ['ch'] },
  challenge_bonus_submit: { args: ['b'], required: ['b'], uuids: ['b'] },
  challenge_bonus_cancel: { args: ['b'], required: ['b'], uuids: ['b'] },
  challenge_bonus_list: { args: ['ch'], required: ['ch'], uuids: ['ch'] },
  challenge_bonus_confirm: { args: ['b', 'hold', 'why'], required: ['b'], uuids: ['b'] },
  results_status: { args: ['ch'], required: ['ch'], uuids: ['ch'] },
  results_confirm: { args: ['ch', 'hold', 'why'], required: ['ch'], uuids: ['ch'] },
};

const err = (e, extra = {}) => ({ error: e, ...extra });
const WORDS = 'Your results are being verified. We\'re allowing time for all participating devices to synchronize so everyone has a fair chance. Winners will be notified once verification is complete.';
const NAMES = ['Avery', 'Jordan', 'Sam', 'Riley', 'Casey'];

export function bonusFunctions(h) {
  const D = h.db;
  const bonuses = () => (D().bonuses = D().bonuses || []);
  const confirmed = () => (D().resultsConfirmed = D().resultsConfirmed || {});
  // A sample Sponsored Challenge in the demo has no engine Challenge of its own: it stands in for one here.
  const ch = (id) => (D().challenges || []).find((c) => c.id === id)
    || (() => { const k = (D().campaigns || []).find((x) => x.id === id && x.kind === 'sponsored_challenge' && x.status === 'approved');
      return k ? { id: k.id, org_id: k.org_id, status: 'active', ends_on: k.ends_on, starts_on: k.starts_on, title: k.title } : null; })();
  const can = (c) => !!c && h.hasRole(c.org_id, h.me(), ['challenge_coordinator']);
  const stage = (b) => {
    const now = Date.now();
    if (b.status === 'finished') return 'confirmed';
    if (b.status !== 'approved') return b.status;
    if (b.demoSettled) return 'verifying'; // the demo shortcut: ended, and the 24 hours for late syncs counted as passed
    if (now < Date.parse(b.starts_at)) return 'upcoming';
    if (now < Date.parse(b.ends_at)) return 'live';
    if (now < Date.parse(b.ends_at) + 864e5) return 'pending';
    return 'verifying';
  };
  const words = (b) => `The first ${b.winners} to reach ${Number(b.target).toLocaleString('en-US')} ${b.metric === 'steps' ? 'steps' : b.metric === 'floors' ? 'floors' : 'km'} win ${b.reward.title.replace(/^(A|An|The) /, (m) => m.toLowerCase())}. Separate from the Challenge's own score. Results are confirmed after 24 hours, so every device can sync.${b.tie_extras > 0 ? ` If the order can't be told apart, everyone tied wins, up to ${b.tie_extras} more; past that, the higher total in the bonus, then who joined first.` : ''}`;
  const row = (b) => {
    const st = stage(b);
    const list = ['verifying', 'confirmed'].includes(st) ? (b.winnersList = b.winnersList
      || NAMES.slice(0, Math.min(b.winners + 1, 5)).map((n, i) => ({ user_id: `demo-${b.id}-${i}`, place: i + 1, tie: i >= b.winners - 1, held: false, first_name: n }))) : null;
    return { id: b.id, challenge_id: b.challenge_id, title: b.title, description: b.description, metric: b.metric, target: b.target, starts_at: b.starts_at, ends_at: b.ends_at,
      winners: b.winners, tie_extras: b.tie_extras, status: b.status, stage: st, note: null, words: words(b), reward: { id: `${b.id}-r`, title: b.reward.title, description: b.reward.description, kind: 'prize' },
      winners_list: list && list.map((x) => ({ ...x, held_why: x.held ? x.held_why || null : null })) };
  };
  const fns = {
    challenge_bonus_create({ ch: id, d }) {
      const c = ch(id);
      if (!can(c)) return err('not_allowed');
      if (!d || typeof d !== 'object') return err('details');
      const title = String(d.title || '').trim();
      if (title.length < 1 || title.length > 60) return err('title');
      if (!['steps', 'walk_run_distance', 'cycling_distance', 'floors'].includes(d.metric || 'steps')) return err('metric');
      const target = Number(d.target); if (!(target > 0)) return err('target');
      const winners = Number(d.winners ?? 3); if (!Number.isInteger(winners) || winners < 1 || winners > 100) return err('winners');
      const te = Number(d.tie_extras ?? 2); if (!Number.isInteger(te) || te < 0 || te > 10) return err('tie_extras');
      const sa = Date.parse(d.starts_at), ea = Date.parse(d.ends_at);
      if (!sa || sa < Date.now() - 300000) return err('starts_at');
      if (!ea || ea < sa + 900000 || ea > sa + 7 * 864e5) return err('ends_at');
      if (!d.reward || !String(d.reward.title || '').trim()) return err('reward');
      const b = { id: h.newId(), challenge_id: id, org_id: c.org_id, title, description: d.description || null, metric: d.metric || 'steps', target, winners, tie_extras: te,
        starts_at: new Date(sa).toISOString(), ends_at: new Date(ea).toISOString(), status: 'draft', reward: { title: String(d.reward.title).trim(), description: d.reward.description || null } };
      bonuses().push(b);
      return { ok: true, bonus_id: b.id, status: 'draft' };
    },
    challenge_bonus_submit({ b: bid }) {
      const b = bonuses().find((x) => x.id === bid); const c = b && ch(b.challenge_id);
      if (!b || !c || !h.hasRole(c.org_id, h.me(), [])) return err('not_allowed');
      if (!['draft', 'rejected'].includes(b.status)) return err('already_sent');
      b.status = h.org(c.org_id).kind === 'partner' ? 'submitted' : 'approved';
      return { ok: true, status: b.status };
    },
    challenge_bonus_cancel({ b: bid }) {
      const b = bonuses().find((x) => x.id === bid); const c = b && ch(b.challenge_id);
      if (!b || !can(c)) return err('not_allowed');
      if (['cancelled', 'verifying', 'finished'].includes(b.status)) return err('not_open');
      if (b.status === 'approved' && Date.now() >= Date.parse(b.starts_at)) return err('started');
      b.status = 'cancelled';
      return { ok: true, status: 'cancelled' };
    },
    challenge_bonus_list({ ch: id }) {
      const c = ch(id);
      if (!can(c)) return err('not_allowed');
      // Made-up: each demo Challenge starts with one bonus that ended two days ago, waiting for its winners to be confirmed.
      const seeded = (D().bonusSeeded = D().bonusSeeded || {});
      // Only for the ready-made sample businesses: a business registered just now has no past bonus (walkthrough round 3).
      const g = h.org(c.org_id);
      if (!seeded[id] && g && (D().sampleOrgs || []).includes(g.id)) {
        seeded[id] = true;
        const end = new Date(Date.now() - 2 * 864e5); end.setHours(18, 0, 0, 0);
        const start = new Date(end); start.setHours(8, 0, 0, 0);
        bonuses().push({ id: h.newId(), challenge_id: id, org_id: c.org_id, title: 'Step sprint', description: null, metric: 'steps', target: 12000, winners: 3, tie_extras: 2,
          starts_at: start.toISOString(), ends_at: end.toISOString(), status: 'approved', reward: { title: 'A free smoothie', description: 'Any size' } });
      }
      return { ok: true, bonuses: bonuses().filter((b) => b.challenge_id === id && b.status !== 'cancelled').map(row) };
    },
    challenge_bonus_confirm({ b: bid, hold, why }) {
      const b = bonuses().find((x) => x.id === bid); const c = b && ch(b.challenge_id);
      if (!b || !can(c)) return err('not_allowed');
      if (stage(b) !== 'verifying') return err('not_verifying');
      const held = new Set(hold || []);
      if (held.size && String(why || '').trim().length < 3) return err('reason');
      (b.winnersList || []).forEach((x) => { if (held.has(x.user_id)) { x.held = true; x.held_why = String(why).trim(); } });
      // As the server re-picks: each held place goes to the next person (made up here).
      const spare = NAMES.filter((n) => !(b.winnersList || []).some((x) => x.first_name === n));
      for (let k = 0; k < held.size && spare[k]; k++) b.winnersList.push({ user_id: `demo-next-${k}`, first_name: spare[k], tie: false, moved_up: true });
      b.status = 'finished';
      return { ok: true, won: (b.winnersList || []).filter((x) => !x.held).length };
    },
    results_status({ ch: id }) {
      const c = ch(id);
      if (!c || !c.org_id) return err('not_found');
      const biz = can(c);
      const today = new Date().toISOString().slice(0, 10);
      const st = c.status === 'cancelled' ? 'cancelled' : confirmed()[id] ? 'confirmed'
        : c.status === 'finished' || (c.ends_on && c.ends_on < today) ? (c.status === 'finished' ? 'verifying' : 'pending') : 'live';
      const label = { pending: 'Results pending', verifying: 'Verification in progress', confirmed: 'Winners confirmed', live: 'In progress' }[st] || st;
      return { ok: true, stage: st, label, words: ['pending', 'verifying'].includes(st) ? WORDS : null, can_confirm: biz && st === 'verifying' && !c.hunt, held: biz ? 0 : null };
    },
    results_confirm({ ch: id }) {
      const c = ch(id);
      if (!can(c)) return err('not_allowed');
      if (c.hunt) return err('hunt_review');
      if (confirmed()[id] || c.status !== 'finished') return err('not_verifying');
      confirmed()[id] = true;
      return { ok: true, earned: 0 };
    },
  };
  return { fns };
}
