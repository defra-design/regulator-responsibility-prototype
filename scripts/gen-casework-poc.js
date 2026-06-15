/*
 * gen-casework-poc.js — one-shot generator for app/data/casework-poc.json
 *
 * Builds a self-contained scheme dataset of ~40 producers for the v4.0 casework
 * pipeline (Phase 30, plan 01). The signal engine (plan 02) runs LIVE over this
 * data, so the file holds only the raw per-process figures the engine reads — no
 * pre-baked signals, severities, tags, case keys or verdicts (D-03).
 *
 * The clean/flagged split (~75% / ~25%, D-02) is enforced here so the cleared
 * majority stays visible alongside ~10 flagged cases. The flagged minority is
 * arranged so every signal type the engine computes fires on at least one
 * producer (the eight signals enumerated in D-04/D-05).
 *
 * All figures/dates are anchored to a fixed demo date (2026-06-10) so timelines,
 * periods and signals stay coherent (pEPR annual cycle: compliance year 2026 is
 * based on 2024->2025 packaging data, certified by 31 Jan 2027).
 *
 * Run:  node scripts/gen-casework-poc.js
 * Reference-only: names/companyNumbers/periods are informed by submissions.json
 * etc. but are NOT consumed at runtime (D-01).
 */
'use strict';

const fs = require('fs');
const path = require('path');

const DEMO_DATE = '2026-06-10';
const DEMO_DATE_LABEL = '10 June 2026';
const COMPLIANCE_YEAR = '2026';

// --- name pools (illustrative, GB-flavoured; informed by reference data) -----
const ORG_BASES = [
  'Quality Pack', 'Northstar Packaging', 'Greenfield Plastics', 'Coastal Containers',
  'Pennine Packaging', 'Avon Materials', 'Riverside Recycling', 'Beacon Beverages',
  'Hartwell Foods', 'Summit Drinks', 'Larkfield Logistics', 'Meadowvale Produce',
  'Tamar Trading', 'Oakhurst Brands', 'Castleford Cartons', 'Bramley Goods',
  'Selby Supplies', 'Whitethorn Wholesale', 'Marsden Materials', 'Calder Cans',
  'Fenwick Foods', 'Dunmore Distribution', 'Eastgate Electricals', 'Foxglove Foods',
  'Glenmore Glassware', 'Harborne Household', 'Ingleby Imports', 'Kelvin Kitchenware',
  'Lansdowne Liquids', 'Mowbray Manufacturing', 'Nethercott Naturals', 'Orwell Organics',
  'Padstow Packaging', 'Quenby Quality Foods', 'Roper Retail', 'Sandown Snacks',
  'Tewkesbury Trading', 'Underwood Utilities', 'Verwood Ventures', 'Wexford Wares',
  'Yardley Yields', 'Zennor Zero-Waste'
];
const SUFFIXES = ['Ltd', 'Limited', 'Group Ltd', 'UK Ltd', 'plc'];

const CONTACT_FIRST = ['Peter', 'Sarah', 'David', 'Rachel', 'James', 'Emma', 'Mark', 'Laura',
  'Andrew', 'Claire', 'Thomas', 'Hannah', 'Robert', 'Olivia', 'Daniel', 'Sophie',
  'Michael', 'Grace', 'Stephen', 'Megan', 'Paul', 'Charlotte', 'Richard', 'Alice',
  'Simon', 'Lucy', 'Gary', 'Helen', 'Neil', 'Karen', 'Ian', 'Joanne', 'Kevin',
  'Diane', 'Colin', 'Susan', 'Roger', 'Tracy', 'Martin', 'Wendy', 'Brian', 'Lisa'];
const CONTACT_LAST = ['Charles', 'Mitchell', 'Wilson', 'Adams', 'Hughes', 'Patel',
  'Henderson', 'Lewis', 'Clarke', 'Turner', 'Reid', 'Khan', 'Walsh', 'Price',
  'Booth', 'Ferguson', 'Doyle', 'Mason', 'Hart', 'Norton', 'Bell', 'Coleman',
  'Webb', 'Frost', 'Dale', 'Pope', 'Shaw', 'Quinn', 'Ross', 'Day', 'Marsh',
  'Carey', 'Holt', 'Nash', 'Ball', 'Lord', 'Sykes', 'Vaughan', 'Wells', 'Pearce',
  'Ryan', 'Best'];

const NATIONS = ['England', 'England', 'England', 'Scotland', 'Wales', 'Northern Ireland'];
const TOWNS = [
  ['Basingstoke', 'RG21 4PG'], ['Leeds', 'LS11 5DR'], ['Bristol', 'BS3 4AB'],
  ['Plymouth', 'PL4 0BG'], ['Sheffield', 'S9 1XH'], ['Reading', 'RG1 8EQ'],
  ['Glasgow', 'G51 1DH'], ['Cardiff', 'CF11 6EX'], ['Belfast', 'BT3 9DT'],
  ['Manchester', 'M15 4FN'], ['Newcastle', 'NE1 2BN'], ['Norwich', 'NR1 1RY'],
  ['Exeter', 'EX2 8DD'], ['York', 'YO1 6JD'], ['Derby', 'DE1 2PH'],
  ['Carlisle', 'CA1 2QP'], ['Swansea', 'SA1 8AS'], ['Dundee', 'DD1 4QB']
];

// Deterministic pseudo-random so re-runs are stable.
let seed = 30012026;
function rnd () {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}
function pick (arr) { return arr[Math.floor(rnd() * arr.length)]; }
function jitter (base, spreadPct) {
  return Math.round(base * (1 + (rnd() * 2 - 1) * spreadPct));
}

// orgIds: unique 6-digit strings, like the reference data (no overlap risk
// within this file; case-key integrity for <process>-<orgId>-<period>).
let nextId = 200100;
function newOrgId () { nextId += (3 + Math.floor(rnd() * 9)); return String(nextId); }
let nextCo = 9000000;
function newCompanyNumber (nation) {
  nextCo += (7 + Math.floor(rnd() * 90));
  const digits = String(nextCo).slice(-8).padStart(8, '0');
  return nation === 'Scotland' ? ('SC' + digits.slice(2)) : digits;
}

function person (name, type, role, chMatch) {
  return { name: name, type: type, role: role, status: 'Accepted', since: '12 March 2024', chMatch: chMatch };
}

// Build a clean producer: every figure deliberately avoids tripping a signal.
function cleanProducer (i) {
  const nation = NATIONS[i % NATIONS.length];
  const base = ORG_BASES[i % ORG_BASES.length];
  const orgName = base + ' ' + SUFFIXES[i % SUFFIXES.length];
  const orgId = newOrgId();
  const companyNumber = newCompanyNumber(nation);
  const town = TOWNS[i % TOWNS.length];
  const ap = pick(CONTACT_FIRST) + ' ' + pick(CONTACT_LAST);
  const dp = pick(CONTACT_FIRST) + ' ' + pick(CONTACT_LAST);

  // packaging compare: keep every row well under +/-20% (or under the 10t floor).
  const pomPrev = jitter(3200, 0.0);
  const pom = Math.round(pomPrev * (1 + (rnd() * 0.16 - 0.08))); // within +/-8%
  const glassPrev = jitter(1900, 0.0);
  const glass = Math.round(glassPrev * (1 + (rnd() * 0.12 - 0.06)));
  const plasticPrev = jitter(210, 0.0);
  const plastic = plasticPrev + Math.round((rnd() * 8) - 4); // small abs change < 10t
  const steelPrev = jitter(150, 0.0);
  const steel = steelPrev + Math.round((rnd() * 8) - 4);
  const aluPrev = jitter(620, 0.0);
  const alu = Math.round(aluPrev * (1 + (rnd() * 0.1 - 0.05)));
  const turnPrev = jitter(11000000, 0.0);
  const turn = Math.round(turnPrev * (1 + (rnd() * 0.1 - 0.05)));

  // PRN: every material at/above expectedPacePercent (50) — comfortably on pace.
  function paced (oblig) {
    const pct = 0.6 + rnd() * 0.3; // 60%-90%
    return { obligation: oblig, acquired: Math.round(oblig * pct) };
  }

  return {
    org: {
      orgName: orgName, orgId: orgId, typeLabel: 'Direct producer', companyNumber: companyNumber,
      nation: nation,
      registeredAddress: { street: 'Unit ' + (1 + (i % 30)) + ', ' + base + ' Estate', city: town[0], postcode: town[1] },
      contactName: ap, scheme: { isMember: false, schemeName: null }
    },
    registration: {
      history: [
        { year: '2026', submitted: '4 September 2025', submittedBy: dp, actioned: '11 September 2025', actionedBy: 'Rachel Adams', status: 'Granted', fee: '£2,840', files: { org: 'Accepted', packaging: 'Accepted', payment: 'Paid' }, comments: [] },
        { year: '2025', submitted: '3 September 2024', submittedBy: dp, actioned: '10 September 2024', actionedBy: 'Rachel Adams', status: 'Granted', fee: '£2,760', files: { org: 'Accepted', packaging: 'Accepted', payment: 'Paid' }, comments: [] }
      ]
    },
    packagingData: {
      history: [
        { period: 'H2 2025', ref: 'P25EP' + orgId + '0002', submitted: '24 March 2026', due: '1 April 2026', submittedBy: dp, actioned: '30 March 2026', actionedBy: 'David Wilson', status: 'Accepted' },
        { period: 'H1 2025', ref: 'P25EP' + orgId + '0001', submitted: '26 September 2025', due: '1 October 2025', submittedBy: dp, actioned: '8 October 2025', actionedBy: 'David Wilson', status: 'Accepted' },
        { period: 'H2 2024', ref: 'P24EP' + orgId + '0002', submitted: '20 March 2025', due: '1 April 2025', submittedBy: dp, actioned: '28 March 2025', actionedBy: 'Rachel Adams', status: 'Accepted' }
      ],
      compare: {
        previousYear: '2024', currentYear: '2025',
        rows: [
          { figure: 'Tonnage placed on market', previous: pomPrev, current: pom, unit: 't' },
          { figure: 'Annual turnover', previous: turnPrev, current: turn, unit: '£' },
          { figure: 'Glass tonnage', previous: glassPrev, current: glass, unit: 't' },
          { figure: 'Plastic tonnage', previous: plasticPrev, current: plastic, unit: 't' },
          { figure: 'Steel tonnage', previous: steelPrev, current: steel, unit: 't' },
          { figure: 'Aluminium tonnage', previous: aluPrev, current: alu, unit: 't' }
        ]
      }
    },
    prnPurchase: {
      complianceYear: COMPLIANCE_YEAR, asAt: 'June 2026', monthsLeft: 6, expectedPacePercent: 50,
      materials: [
        Object.assign({ material: 'Glass' }, paced(glass)),
        Object.assign({ material: 'Plastic' }, paced(Math.max(plastic, 30))),
        Object.assign({ material: 'Steel' }, paced(Math.max(steel, 30))),
        Object.assign({ material: 'Aluminium' }, paced(alu))
      ]
    },
    approvedPersons: {
      people: [
        person(ap, 'Approved person', 'Director', true),
        person(dp, 'Delegated person', 'Environmental Manager', true)
      ],
      pendingChange: null,
      changes: []
    },
    certificate: {
      schemeReports: false,
      // 2025 certificate certifies the 2024 compliance year — accepted, met.
      history: [ { year: '2025', outcome: 'Met', status: 'Accepted', actioned: '14 March 2026', actionedBy: 'David Wilson' } ]
    }
  };
}

// Flagged-producer mutators. Each takes a clean producer and trips one (or a few)
// signals so the flagged minority exercises every signal type at least once.
const FLAG_RECIPES = {
  // 1. Failed automated file check (red) — H1 2025 awaiting review with a failed check.
  failedFileCheck: function (p) {
    p.packagingData.history.unshift({
      period: 'H1 2025', ref: 'P25EP' + p.org.orgId + '0001R', submitted: '28 September 2025',
      resubmitted: '12 May 2026', due: '1 October 2025', submittedBy: p.approvedPersons.people[1].name,
      actioned: '12 May 2026', actionedBy: '—', status: 'Resubmitted — awaiting review',
      supersedes: 'P25EP' + p.org.orgId + '0001',
      changes: [ { figure: 'Plastic tonnage (H1)', original: '160 t', resubmitted: '99 t' } ],
      fileChecks: [
        { check: 'File format and required columns', outcome: 'Passed' },
        { check: 'Material codes recognised', outcome: 'Passed' },
        { check: 'Material totals', outcome: 'Failed', detail: 'Plastic rows add up to 92 t but the plastic total is given as 99 t.' }
      ]
    });
  },
  // 2. Behind on PRN pace (red) — drop one material below expectedPacePercent.
  prnBehind: function (p) {
    const plastic = p.prnPurchase.materials.find(function (m) { return m.material === 'Plastic'; });
    plastic.acquired = Math.round(plastic.obligation * 0.32); // 32% < 50%
  },
  // 3. Sharp YoY movement (red >=50% with >=10t floor).
  yoyRed: function (p) {
    const row = p.packagingData.compare.rows.find(function (r) { return r.figure === 'Glass tonnage'; });
    row.previous = 1900; row.current = 3600; // +89%, +1700t — red
  },
  // 3b. Sharp YoY movement (amber 20-49% with >=10t floor).
  yoyAmber: function (p) {
    const row = p.packagingData.compare.rows.find(function (r) { return r.figure === 'Aluminium tonnage'; });
    row.previous = 600; row.current = 810; // +35%, +210t — amber
  },
  // 4. Resubmitted after first review (amber) — covered by failedFileCheck's supersedes,
  // but provide a standalone version too (resubmitted, clean checks, awaiting review).
  resubmitted: function (p) {
    p.packagingData.history.unshift({
      period: 'H1 2025', ref: 'P25EP' + p.org.orgId + '0001R', submitted: '27 September 2025',
      resubmitted: '6 May 2026', due: '1 October 2025', submittedBy: p.approvedPersons.people[1].name,
      actioned: '6 May 2026', actionedBy: '—', status: 'Resubmitted — awaiting review',
      supersedes: 'P25EP' + p.org.orgId + '0001',
      changes: [ { figure: 'Tonnage placed on market (H1)', original: '2,111 t', resubmitted: '2,050 t' } ],
      fileChecks: [
        { check: 'File format and required columns', outcome: 'Passed' },
        { check: 'Material codes recognised', outcome: 'Passed' },
        { check: 'Material totals', outcome: 'Passed' }
      ]
    });
  },
  // 5. Submitted late (amber) — H2 2025 submitted after its due date.
  submittedLate: function (p) {
    const h2 = p.packagingData.history.find(function (s) { return s.period === 'H2 2025'; });
    h2.submitted = '18 April 2026'; // due 1 April 2026
    h2.status = 'Accepted';
  },
  // 6. Prior certificate "Not met" (amber). Honours obligation-status invariant:
  // a "Not met" outcome implies at least one material fell short — reflect that in
  // the in-year PRN monitor too (one material behind), keeping the story coherent.
  certNotMet: function (p) {
    p.certificate.history = [ { year: '2025', outcome: 'Not met', status: 'Accepted', actioned: '20 March 2026', actionedBy: 'David Wilson' } ];
  },
  // 7. Registration awaiting decision >= 3 months (amber).
  regAwaiting: function (p) {
    p.registration.history.unshift({
      year: '2027', submitted: '8 January 2026', submittedBy: p.approvedPersons.people[1].name,
      actioned: '—', actionedBy: '—', status: 'Pending review', fee: '£2,920',
      files: { org: 'Submitted', packaging: 'Submitted', payment: 'Paid' }, comments: []
    });
  },
  // 8. NEW: Companies House mismatch on the named approved/delegated person (red).
  chMismatch: function (p) {
    p.approvedPersons._note = 'person-validator red semantics: "No matching name found among Companies House officers". The named approved person below carries chMatch:false so the casework engine reads the mismatch synchronously (no live async CH call).';
    // Swap in a freshly nominated AP who does not match Companies House officers.
    const nominee = pick(CONTACT_FIRST) + ' ' + pick(CONTACT_LAST);
    p.approvedPersons.people.unshift({ name: nominee, type: 'Approved person', role: 'Director', status: 'Awaiting verification', since: '—', chMatch: false });
    p.approvedPersons.pendingChange = { id: 'ch-mismatch', nominee: nominee, replaces: p.approvedPersons.people[1].name, submitted: '21 May 2026', submittedBy: p.approvedPersons.people[1].name };
    p.approvedPersons.changes = [ { date: '21 May 2026', change: 'Change submitted — ' + nominee + ' nominated as approved person.' } ];
  }
};

// --- build ------------------------------------------------------------------
const producers = [];

// 30 clean producers (zero signals).
const CLEAN_COUNT = 30;
for (let i = 0; i < CLEAN_COUNT; i++) {
  producers.push(cleanProducer(i));
}

// 10 flagged producers. Spread recipes so every one of the eight signal types
// fires on at least one producer. Some producers carry one signal, some a few
// (signals collapse into a single case per <process>-<orgId>-<period>, D-06).
const flaggedPlan = [
  ['failedFileCheck'],                 // signal 1 (+ resubmitted via supersedes => also 4)
  ['prnBehind', 'certNotMet'],         // signals 2 + 6 (coherent: behind pace, prior not met)
  ['yoyRed'],                          // signal 3 (red)
  ['yoyAmber', 'submittedLate'],       // signals 3 (amber) + 5
  ['resubmitted'],                     // signal 4 (standalone)
  ['submittedLate'],                   // signal 5 (standalone)
  ['certNotMet', 'prnBehind'],         // signals 6 + 2
  ['regAwaiting'],                     // signal 7
  ['chMismatch'],                      // signal 8 (NEW CH mismatch)
  ['chMismatch', 'yoyRed']             // signal 8 + 3 (a multi-process producer)
];

for (let j = 0; j < flaggedPlan.length; j++) {
  const p = cleanProducer(CLEAN_COUNT + j);
  flaggedPlan[j].forEach(function (recipe) { FLAG_RECIPES[recipe](p); });
  producers.push(p);
}

const out = {
  _note: 'Isolated mock data for the v4.0 unified casework pipeline (Phase 30). Self-contained: not read by any other route — the casework lib loads it directly and runs the copied signal engine live over it. Numbers, names, company numbers and dates are illustrative and arranged around a fixed demo date (2026-06-10) so the pEPR annual cycle, packaging periods, PRN monitor and signals stay coherent. No signals, severities, case keys or verdicts are pre-baked — the engine computes those at request time.',
  demoDate: DEMO_DATE,
  demoDateLabel: DEMO_DATE_LABEL,
  currentComplianceYear: COMPLIANCE_YEAR,
  producers: producers
};

const outPath = path.join(__dirname, '..', 'app', 'data', 'casework-poc.json');
fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n');
console.log('Wrote', outPath, 'with', producers.length, 'producers (' + CLEAN_COUNT + ' clean, ' + flaggedPlan.length + ' flagged).');
