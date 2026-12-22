// Authorized Sales Partner Program: TEST DATA ONLY (Ethan 12-22 11:14 AM). Every company, person and number here is made up.
// The commission rates are a demonstration example that has NOT been approved: they live in one agreement record,
// never in the code's rules, and the public page never shows them.

export const PRODUCTS = [
  { id: 'corp_wellness', name: 'Corporate wellness package', group: 'Workplaces', first: true, note: 'Challenges, rewards and the company dashboard for every employee who joins.' },
  { id: 'workplace_focus', name: 'Workplace Focus', group: 'Workplaces', first: true, note: 'Focus time and fewer distractions at work, measured privately.' },
  { id: 'employee_challenges', name: 'Employee challenge programs', group: 'Workplaces', first: true, note: 'Seasonal and company-wide challenges, run for the customer.' },
  { id: 'schools', name: 'School and district packages', group: 'Education', note: 'Coming later.' },
  { id: 'colleges', name: 'College and university packages', group: 'Education', note: 'Coming later.' },
  { id: 'sponsored', name: 'Sponsored challenges', group: 'Partnerships', note: 'Coming later.' },
  { id: 'rewards', name: 'Business rewards partnerships', group: 'Partnerships', note: 'Coming later.' },
  { id: 'tourism', name: 'Destination and tourism partnerships', group: 'Partnerships', note: 'Coming later.' },
];

// Demo agreement: one record, editable by InneRISE per partner and per product (never hardcoded in the rules).
export const DEMO_AGREEMENT = {
  id: 'AGR-DEMO-01', label: 'Demonstration agreement (not approved)', currency: 'USD',
  rules: [
    { product: 'corp_wellness', kind: 'percent_by_year', years: [20, 10, 5] },
    { product: 'workplace_focus', kind: 'percent_by_year', years: [20, 10, 5] },
    { product: 'employee_challenges', kind: 'percent_by_year', years: [20, 10, 5] },
  ],
  clawbackDays: 90, minPayout: 100, payoutSchedule: 'Monthly, 30 days after the customer pays', leadDays: 90,
};

export const STATUSES = ['Pending', 'Under Review', 'Additional Information Required', 'Approved', 'Suspended', 'Declined'];

export const VENDORS = {
  new: {
    id: 'IR-V-000214', name: 'Northpoint Benefits Group', person: 'Dana Whitfield', status: 'Approved', since: '2026-12-18',
    structure: 'LLC', territory: 'Michigan, Ohio', code: 'NORTHPOINT', reps: [{ id: 'IR-V-000214-01', name: 'Dana Whitfield', role: 'Owner' }],
    leads: [
      { id: 'L-3101', company: 'Lakeshore Dental Partners', site: 'lakeshoredental.example', contact: 'Priya Shah, HR Director', employees: 85, products: ['corp_wellness'], value: 9200, stage: 'First meeting', registered: '2026-12-19', expires: '2027-03-19', follow: '2026-12-29', approval: 'Protected', notes: 'Wants a January kickoff.' },
      { id: 'L-3102', company: 'Grand Traverse Logistics', site: 'gtlogistics.example', contact: 'Marcus Lee, Operations', employees: 240, products: ['corp_wellness', 'employee_challenges'], value: 24500, stage: 'Registered', registered: '2026-12-21', expires: '', follow: '2027-01-06', approval: 'Waiting for InneRISE review', notes: '' },
    ],
    customers: [], commissions: [], payments: [],
    monthly: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  established: {
    id: 'IR-V-000127', name: 'Summit Workplace Solutions', person: 'Jordan Ellis', status: 'Approved', since: '2025-03-04',
    structure: 'Corporation', territory: 'Midwest United States', code: 'SUMMITWS',
    reps: [
      { id: 'IR-V-000127-01', name: 'Jordan Ellis', role: 'Owner' },
      { id: 'IR-V-000127-02', name: 'Alicia Romero', role: 'Sales representative' },
      { id: 'IR-V-000127-03', name: 'Ben Okafor', role: 'Sales representative' },
    ],
    leads: [
      { id: 'L-2981', company: 'Riverbend Manufacturing', site: 'riverbendmfg.example', contact: 'Tom Hale, VP People', employees: 620, products: ['corp_wellness', 'workplace_focus'], value: 61000, stage: 'Proposal sent', registered: '2026-11-02', expires: '2027-01-31', follow: '2026-12-23', approval: 'Protected', rep: 'Alicia Romero', notes: 'Decision after budget meeting Jan 8.' },
      { id: 'L-3007', company: 'Harbor Credit Union', site: 'harborcu.example', contact: 'Elena Brooks, Benefits', employees: 150, products: ['corp_wellness'], value: 14800, stage: 'Negotiating', registered: '2026-11-20', expires: '2027-02-18', follow: '2026-12-22', approval: 'Protected', rep: 'Jordan Ellis', notes: '' },
      { id: 'L-3044', company: 'Cedar Ridge Health System', site: 'cedarridge.example', contact: 'Sam Patel, Wellness Lead', employees: 2100, products: ['corp_wellness', 'employee_challenges'], value: 188000, stage: 'Demo scheduled', registered: '2026-12-05', expires: '2027-03-05', follow: '2027-01-04', approval: 'Protected', rep: 'Ben Okafor', notes: 'Large: needs security review.' },
      { id: 'L-3060', company: 'Blue Lake Software', site: 'bluelake.example', contact: 'Nina Cho, CEO', employees: 45, products: ['workplace_focus'], value: 4300, stage: 'First meeting', registered: '2026-12-10', expires: '2027-03-10', follow: '2027-01-12', approval: 'Claimed by another partner', rep: 'Alicia Romero', notes: '' },
      { id: 'L-2870', company: 'Pine Street Grocers', site: 'pinestreet.example', contact: 'Ray Diaz, Owner', employees: 70, products: ['corp_wellness'], value: 6900, stage: 'Lost', registered: '2026-08-14', expires: '2026-11-12', follow: '', approval: 'Expired', rep: 'Ben Okafor', notes: 'Went with a payroll add-on.' },
    ],
    customers: [
      { company: 'Meridian Insurance Group', product: 'corp_wellness', seats: 1250, start: '2025-04-01', end: '2027-03-31', value: 112500, renewal: 'Renews in 99 days', year: 2, rep: 'Jordan Ellis' },
      { company: 'Westfield School Supply', product: 'employee_challenges', seats: 310, start: '2025-09-01', end: '2026-08-31', value: 18600, renewal: 'Renewed Sep 1', year: 2, rep: 'Alicia Romero' },
      { company: 'Oakmont Hotels', product: 'corp_wellness', seats: 880, start: '2026-01-15', end: '2027-01-14', value: 79200, renewal: 'Renewal talks: due Jan 14', year: 1, rep: 'Ben Okafor' },
      { company: 'Kestrel Engineering', product: 'workplace_focus', seats: 190, start: '2026-06-01', end: '2027-05-31', value: 17100, renewal: 'Renews in 160 days', year: 1, rep: 'Jordan Ellis' },
      { company: 'Hillcrest Senior Living', product: 'corp_wellness', seats: 420, start: '2026-10-01', end: '2027-09-30', value: 37800, renewal: 'Renews in 282 days', year: 1, rep: 'Alicia Romero' },
      { company: 'Lumen Architects', product: 'corp_wellness', seats: 60, start: '2025-05-01', end: '2026-04-30', value: 5400, renewal: 'Cancelled Apr 30', year: 1, rep: 'Ben Okafor' },
    ],
    commissions: [
      { id: 'C-88412', date: '2026-12-15', company: 'Hillcrest Senior Living', what: 'Year 1, December invoice paid', base: 3150, rate: '20% (year 1)', amount: 630, state: 'Pending', why: 'Payable after Jan 14 (30 days after the customer paid)' },
      { id: 'C-88290', date: '2026-12-01', company: 'Meridian Insurance Group', what: 'Year 2, December invoice paid', base: 9375, rate: '10% (year 2)', amount: 937.5, state: 'Approved', why: 'In the January 15 payment' },
      { id: 'C-88211', date: '2026-11-15', company: 'Oakmont Hotels', what: 'Year 1, 40 seats added', base: 1200, rate: '20% (year 1)', amount: 240, state: 'Approved', why: 'Upgrade: more employees' },
      { id: 'C-87950', date: '2026-11-01', company: 'Kestrel Engineering', what: 'Year 1, November invoice paid', base: 1425, rate: '20% (year 1)', amount: 285, state: 'Paid', why: 'Paid Dec 15' },
      { id: 'C-87731', date: '2026-10-20', company: 'Oakmont Hotels', what: 'Refund of 1 month (service credit)', base: -6600, rate: '20% (year 1)', amount: -1320, state: 'Adjustment', why: 'Customer refund: commission taken back' },
      { id: 'C-87600', date: '2026-10-01', company: 'Hillcrest Senior Living', what: 'Year 1, first invoice paid', base: 3150, rate: '20% (year 1)', amount: 630, state: 'Paid', why: 'Paid Nov 15' },
    ],
    payments: [
      { id: 'P-5521', date: '2026-12-15', amount: 4985.5, method: 'Bank transfer through the payout provider', items: 9, statement: 'December 2026 statement' },
      { id: 'P-5379', date: '2026-11-15', amount: 6120.0, method: 'Bank transfer through the payout provider', items: 11, statement: 'November 2026 statement' },
      { id: 'P-5214', date: '2026-10-15', amount: 5870.25, method: 'Bank transfer through the payout provider', items: 10, statement: 'October 2026 statement' },
    ],
    monthly: [5200, 5650, 6100, 5900, 6400, 7250, 6900, 7400, 6870, 7120, 6120, 4986],
  },
};

export const APPLICATIONS = [
  { id: 'APP-0451', business: 'Great Lakes HR Advisors', contact: 'Kim Novak', sent: '2026-12-21', territory: 'Michigan', experience: '12 years selling benefits to mid-size employers', industries: 'Manufacturing, healthcare', customers: '40-60 employers', products: ['corp_wellness', 'workplace_focus'], status: 'Pending', broker: true },
  { id: 'APP-0449', business: 'Ridgeline Sales Co.', contact: 'Owen Hart', sent: '2026-12-19', territory: 'Ohio, Indiana', experience: '6 years SaaS sales', industries: 'Logistics, retail', customers: '15-25 companies', products: ['corp_wellness'], status: 'Under Review', broker: false, coi: 'Declared: part-time paid consultant for Oakmont Hotels (an InneRISE customer). Review before approving.' },
  { id: 'APP-0446', business: 'Coastal Wellness Partners', contact: 'Maya Ruiz', sent: '2026-12-16', territory: 'Florida', experience: 'Wellness consultant', industries: 'Hospitality', customers: '10 companies', products: ['employee_challenges'], status: 'Additional Information Required', broker: false, ask: 'Please add two business references.' },
  { id: 'APP-0440', business: 'Northpoint Benefits Group', contact: 'Dana Whitfield', sent: '2026-12-10', territory: 'Michigan, Ohio', experience: '9 years benefits brokerage', industries: 'Dental, logistics', customers: '30 employers', products: ['corp_wellness'], status: 'Approved', broker: true, vendor: 'IR-V-000214' },
  { id: 'APP-0431', business: 'QuickLead Marketing', contact: 'Unlisted', sent: '2026-12-02', territory: 'Nationwide', experience: 'Lead lists', industries: 'Any', customers: 'Unknown', products: ['corp_wellness'], status: 'Declined', broker: false },
];

export const DISPUTES = [
  { id: 'D-118', company: 'Blue Lake Software', first: 'IR-V-000101 (Lakeview Sales), registered Nov 28', second: 'IR-V-000127 (Summit), registered Dec 10', note: 'Both have a meeting logged. First registration still protected until Feb 26.', state: 'Open' },
  { id: 'D-112', company: 'Harbor Credit Union', first: 'House account check', second: 'IR-V-000127 (Summit)', note: 'Not an existing InneRISE customer. Claim kept by Summit.', state: 'Resolved' },
];

export const PAYOUT_QUEUE = [
  { vendor: 'IR-V-000127 · Summit Workplace Solutions', items: 7, amount: 3912.5, check: 'All customers paid; no refunds pending' },
  { vendor: 'IR-V-000098 · Prairie Benefit Partners', items: 3, amount: 1180.0, check: '1 customer invoice 12 days late: hold that line' },
  { vendor: 'IR-V-000214 · Northpoint Benefits Group', items: 0, amount: 0, check: 'Below the $100 minimum: carried to next month' },
];

export const AUDIT = [
  { when: '2026-12-21 4:12 PM', who: 'InneRISE admin (Ethan)', what: 'Approved application APP-0440, created Vendor ID IR-V-000214' },
  { when: '2026-12-21 4:13 PM', who: 'InneRISE admin (Ethan)', what: 'Assigned Demonstration agreement (not approved) to IR-V-000214' },
  { when: '2026-12-20 10:02 AM', who: 'InneRISE admin', what: 'Resolved D-112: Harbor Credit Union stays with IR-V-000127' },
  { when: '2026-12-18 2:40 PM', who: 'InneRISE admin', what: 'Corrected attribution: Oakmont Hotels seat upgrade moved from rep 03 to rep 03 (no change in vendor)' },
  { when: '2026-12-15 9:00 AM', who: 'Payout run', what: 'Paid 14 partners, December payment batch' },
];

export const RESOURCES = [
  { kind: 'Pricing', name: 'Approved corporate price sheet', note: 'Placeholder: corporate prices are not approved yet' },
  { kind: 'Comparison', name: 'Corporate package comparison', note: 'Wellness, Workplace Focus, Employee challenges' },
  { kind: 'Brochure', name: 'InneRISE for Workplaces brochure (PDF)', note: '2 pages' },
  { kind: 'Presentation', name: 'Sales presentation (16 slides)', note: 'Approved wording only' },
  { kind: 'Demo', name: 'Product demonstration video', note: '4 minutes' },
  { kind: 'Proposal', name: 'Proposal template', note: 'Prices fill in from the approved sheet' },
  { kind: 'Training', name: 'Partner training: what you may and may not say', note: 'No health promises; privacy first' },
  { kind: 'Training', name: 'How commissions are counted', note: 'Collected revenue, refunds, renewals' },
];
