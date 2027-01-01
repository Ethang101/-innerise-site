// Made-up sample partners for the private demo (Ethan, 12-17): Woodland Grill and Newberry Country Club, each with three
// campaigns. Everything here is sample data, labelled as such wherever it shows. Nothing is sent anywhere.
// demo.js seeds these as organizations and campaigns; partner-insights.js draws their results from the same list.

export const WOODLAND = '5a7e0c11-2b3d-4c5e-8f60-0000000000a1';
export const NEWBERRY = '5a7e0c11-2b3d-4c5e-8f60-0000000000b2';

const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);

// start / end are days from today. cap: most people who can join (sponsored) or codes (offers). kind as in 074.
export const SAMPLE_PARTNERS = {
  [WOODLAND]: {
    name: 'Woodland Grill', city: 'Traverse City', region: 'MI', about: 'A family grill with two locations, open for lunch and dinner.',
    plan: { name: 'Regional partner (sample plan)', monthly: 149, months: 4 },
    locations: ['Downtown', 'Lakeside'],
    photo: 'grill',
    campaigns: [
      { id: 'e7b20000-0000-4000-8000-0000000000a1', kind: 'sponsored_challenge', title: 'Walk to Woodland: 50 Miles in December',
        summary: 'Walk 50 miles in December. Everyone who finishes earns a free dessert at Woodland Grill.', category: 'distance',
        start: -16, end: 15, cap: 1.25, art: 'activity-walking' },
      { id: 'e7b20000-0000-4000-8000-0000000000a2', kind: 'reward_offer', reward_type: 'achievement', title: 'Free dessert for finishers',
        summary: 'One free dessert for everyone who finishes Walk to Woodland.', category: 'reward', start: -16, end: 45, cap: 1.0, art: 'result-prize',
        for: 'e7b20000-0000-4000-8000-0000000000a1' },
      { id: 'e7b20000-0000-4000-8000-0000000000a3', kind: 'reward_offer', reward_type: 'offer', title: '15% off weekday lunch',
        summary: 'Show your code at the counter for 15% off lunch, Monday to Friday.', category: 'offer', start: -40, end: 50, cap: 0.6, art: 'partners-offer' },
    ],
  },
  [NEWBERRY]: {
    name: 'Newberry Country Club', city: 'Newberry', region: 'MI', about: 'A member golf club with a clubhouse grill and a pro shop.',
    plan: { name: 'National partner (sample plan)', monthly: 299, months: 4 },
    locations: ['Clubhouse grill', 'Pro shop'],
    photo: 'golf',
    campaigns: [
      { id: 'e7b20000-0000-4000-8000-0000000000b1', kind: 'sponsored_challenge', title: 'Fairway 100K Steps',
        summary: 'Walk 100,000 steps in 30 days. Finishers get a free bucket of range balls.', category: 'steps', target: 100000,
        start: -24, end: 6, cap: 1.1, art: 'challenge-steps' },
      { id: 'e7b20000-0000-4000-8000-0000000000b2', kind: 'sponsored_challenge', title: 'Saturday Morning Walks',
        summary: 'Reach 5,000 steps on four days. Finishers get a coffee and pastry at the clubhouse.', category: 'steps', mode: 'goal', daily_goal: 5000, target: 4,
        start: -9, end: 21, cap: 0.5, art: 'challenge-phone-free-evenings' },
      { id: 'e7b20000-0000-4000-8000-0000000000b3', kind: 'reward_offer', reward_type: 'offer', title: '20% off a pro shop item',
        summary: 'One item at 20% off in the pro shop.', category: 'offer', start: -30, end: 60, cap: 0.4, art: 'partners-store' },
    ],
  },
};

export const isSamplePartner = (orgId) => !!SAMPLE_PARTNERS[orgId];

// For demo.js: the organizations, Alex as administrator, their locations and their campaigns (as 074's rows).
export function seedSamplePartners(db, { alex, now, newId, unit }) {
  for (const [id, p] of Object.entries(SAMPLE_PARTNERS)) {
    if (db.orgs.some((o) => o.id === id)) continue;
    db.orgs.push({ id, kind: 'partner', name: p.name, status: 'active', verified_at: new Date(now - 130 * DAY).toISOString(),
      offers_workplace: true, offers_challenges: true, min_report_group: 5, time_zone: 'America/Detroit', created_by: alex,
      created_at: new Date(now - 140 * DAY).toISOString(), legal_name: null, website: null, contact_email: null, contact_phone: null,
      street: null, city: p.city, region: p.region, postal_code: null, country: 'US' });
    db.members.push({ org_id: id, user_id: alex, member_type: 'employee', age_band: 'adult', status: 'active',
      joined_at: new Date(now - 140 * DAY).toISOString(), ended_at: null });
    db.roles.push({ id: newId(), org_id: id, user_id: alex, role: 'admin', unit_id: null, granted_by: alex,
      granted_at: new Date(now - 140 * DAY).toISOString() });
    for (const l of p.locations) unit(id, null, 'location', l, { city: p.city, region: p.region, country: 'US' });
    if (db.pprofiles) db.pprofiles.push({ org_id: id, about: p.about, logo_path: null, plan_requested: 'regional',
      plan_requested_at: new Date(now - 120 * DAY).toISOString(), updated_at: new Date(now - 120 * DAY).toISOString() });
    if (!db.campaigns) continue;
    for (const c of p.campaigns) {
      const made = new Date(now + (c.start - 10) * DAY).toISOString();
      const sponsored = c.kind === 'sponsored_challenge';
      const starts = iso(now + c.start * DAY);
      const ends = iso(now + c.end * DAY);
      const days = c.end - c.start + 1;
      db.campaigns.push({ id: c.id, org_id: id, kind: c.kind, reward_type: c.reward_type || null, status: 'approved', paused: false,
        paused_at: null, revision: null, revision_at: null, title: c.title, summary: c.summary, link: null, image_path: null,
        country: 'US', region: p.region, city: null, starts_on: c.for ? null : starts, ends_on: c.for ? null : ends,
        rules: sponsored ? { unit_id: null, metric: c.category === 'screen_free' ? 'phone_free' : c.category === 'distance' ? 'distance' : 'steps',
          mode: c.mode || 'total', scoring: 'health_total', engine_goal: null, daily_goal: c.daily_goal || null, target: c.target || null, days, starts_on: starts, sides: null,
          max_people: null } : null,
        challenge_id: null, for_campaign: c.for || null, earns: c.for ? 'finish' : null, quantity: sponsored ? null : 10000,
        per_person: c.reward_type === 'offer' ? 1 : null, code_source: sponsored ? null : 'generated', reward_id: null,
        review_note: 'Approved as sent.', created_by: alex, created_at: made, updated_at: made, submitted_by: alex, submitted_at: made,
        reviewed_at: made, approved_at: made });
    }
  }
  return db;
}
