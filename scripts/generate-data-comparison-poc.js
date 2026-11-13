// ============================================
// GENERATE data-comparison-poc.json
// ============================================
// Builds the mock dataset for the "Compare data across reporting periods"
// caseworking proof of concept (isolated milestone).
//
// Anchored to REAL producers so the comparison can be reached from the existing
// caseworker submission pages and the producer single view:
//   - Organisation identities (orgId, name, company number, type, address) come
//     from app/data/submissions.json — the same records the allocation lists and
//     single producer view use. Every distinct producer (Compliance scheme / Large /
//     Small) is covered, so a "Compare data" button works on any of them.
//   - The packaging material distribution is derived from the REAL
//     app/assets/submission-files/packaging-data/sample-2025-h2.csv (aggregated by material +
//     household/non-household, scaled per producer size).
//
// From that base year the script generates the previous 5 years (2021-2025),
// each split into H1 and H2, with small deterministic year-on-year drift — plus
// PLANTED anomalies on the hero producer 123456 (VALPAK LIMITED, the single
// producer view worked example), a milder one on a second producer, and on
// 000114 (Betapack Limited, the v4 organisation view example), so the
// comparison checks have real issues to surface.
//
// Deterministic: a seeded PRNG (mulberry32) makes the committed JSON stable.
// Re-run with: node scripts/generate-data-comparison-poc.js
// ============================================

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SUBMISSION_FILES = path.join(ROOT, 'app', 'assets', 'submission-files');
const SUBMISSIONS = path.join(ROOT, 'app', 'data', 'submissions.json');
const COMPLIANCE_CHECKING = path.join(ROOT, 'app', 'data', 'compliance-checking.json');
const OUT = path.join(ROOT, 'app', 'data', 'data-comparison-poc.json');

const HERO_ORG_ID = '123456';      // dramatic anomalies (single producer view worked example)
const SECONDARY_INDEX = 2;          // a second producer with a milder, single flag
// Covered even though their typeLabel is not a producer type below (v4
// organisation view example, brief 2026-11-12-organisation-view S24).
const EXTRA_ORG_IDS = ['000114'];

// ---------------------------------------------------------------------------
// Seeded PRNG so output is reproducible.
// ---------------------------------------------------------------------------
function mulberry32 (seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashSeed (s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// ---------------------------------------------------------------------------
// Decode RPD packaging codes to human labels.
// ---------------------------------------------------------------------------
const MATERIAL_LABEL = {
  PC: 'Paper/card', FC: 'Fibre-based composite', GL: 'Glass', WD: 'Wood',
  OT: 'Other', AL: 'Aluminium', ST: 'Steel', PL: 'Plastic'
};
const MATERIAL_ORDER = ['Plastic', 'Glass', 'Aluminium', 'Steel', 'Paper/card', 'Fibre-based composite', 'Wood', 'Other'];

// ---------------------------------------------------------------------------
// 1. Read the real packaging CSV -> base distribution { 'Plastic|Household': t }.
//    The single org's weights are very skewed, so compress with a power
//    transform and scale the largest to ~1,800 t.
// ---------------------------------------------------------------------------
function readPackagingBase () {
  const txt = fs.readFileSync(path.join(SUBMISSION_FILES, 'packaging-data', 'sample-2025-h2.csv'), 'utf8').trim().split(/\r?\n/);
  const agg = {};
  txt.slice(1).forEach(function (l) {
    const c = l.split(',');
    const material = MATERIAL_LABEL[c[7]];
    if (!material) { return; }
    const household = (c[5] === 'HH') ? 'Household' : 'Non-household';
    agg[material + '|' + household] = (agg[material + '|' + household] || 0) + (parseFloat(c[11]) || 0);
  });
  const transformed = {};
  Object.keys(agg).forEach(function (k) { transformed[k] = Math.pow(agg[k], 0.45); });
  const max = Math.max.apply(null, Object.values(transformed));
  const scale = 1800 / max;
  const base = {};
  Object.keys(transformed).forEach(function (k) {
    base[k] = Math.max(5, Math.round((transformed[k] * scale) / 5) * 5);
  });
  return base;
}

// ---------------------------------------------------------------------------
// 2. Read distinct producers from submissions.json (real identities).
// ---------------------------------------------------------------------------
function readProducers () {
  const all = JSON.parse(fs.readFileSync(SUBMISSIONS, 'utf8'));
  const PRODUCER_TYPES = ['Compliance scheme', 'Large producer', 'Small producer'];
  const byOrg = {};
  all.forEach(function (s) {
    if (PRODUCER_TYPES.indexOf(s.typeLabel) === -1 && EXTRA_ORG_IDS.indexOf(s.orgId) === -1) { return; }
    if (byOrg[s.orgId]) { return; }
    byOrg[s.orgId] = {
      orgId: s.orgId,
      orgName: s.orgName,
      companyNumber: s.companyNumber || null,
      typeLabel: s.typeLabel,
      registeredAddress: s.registeredAddress || null
    };
  });
  // Hero first, then the rest in their natural order.
  let list = Object.values(byOrg);
  list.sort(function (a, b) {
    if (a.orgId === HERO_ORG_ID) return -1;
    if (b.orgId === HERO_ORG_ID) return 1;
    return 0;
  });

  // Keep the producers the comparison already covers, in the same order, so
  // the seeded figures (seeded by position) do not move. Their names and
  // details are refreshed from submissions.json. submissions.json grew to
  // every organisation with a certificate on 16 Oct 2026 (scripts/
  // join-organisation-data.js); covering them all would make this file about
  // 10 MB, and the Compare data link only shows for producers covered here.
  if (fs.existsSync(OUT)) {
    const covered = JSON.parse(fs.readFileSync(OUT, 'utf8')).producers
      .map(function (p) { return p.orgId; })
      .filter(function (id) { return byOrg[id]; });
    if (covered.length) list = covered.map(function (id) { return byOrg[id]; });
  }
  // Appended after the covered list so the seeded positions above do not move.
  EXTRA_ORG_IDS.forEach(function (id) {
    if (byOrg[id] && list.indexOf(byOrg[id]) === -1) list.push(byOrg[id]);
  });
  return list;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const YEARS = ['2022', '2023', '2024', '2025'];
// 2021 was added later with its own seed (earlyRng in buildProducer), so the
// 2022-2025 figures and references stay as they were.
const EARLY_YEAR = '2021';
const PERIODS = [
  { period: 'H1', label: 'January to June', due: '01 Oct' },
  { period: 'H2', label: 'July to December', due: '01 Apr' }
];
const TYPE_FACTOR = { 'Compliance scheme': 2.2, 'Large producer': 1.0, 'Small producer': 0.22 };

function refNum (rng, prefix, year) {
  let n = '';
  for (let k = 0; k < 7; k++) { n += Math.floor(rng() * 10); }
  return prefix + year.slice(2) + 'EP' + n;
}
function drift (rng, value, spreadPct) {
  const pct = (rng() * 2 - 1) * spreadPct;
  return Math.max(0, Math.round((value * (1 + pct / 100)) / 5) * 5);
}

// ---------------------------------------------------------------------------
// 3. Build one producer's full history.
// ---------------------------------------------------------------------------
function buildProducer (org, base, index) {
  const rng = mulberry32(hashSeed(org.orgId));
  const isHero = org.orgId === HERO_ORG_ID;
  const isSecondary = index === SECONDARY_INDEX;
  const isOrgView = EXTRA_ORG_IDS.indexOf(org.orgId) !== -1;
  const earlyRng = mulberry32(hashSeed(org.orgId + '-' + EARLY_YEAR));

  const typeFactor = TYPE_FACTOR[org.typeLabel] || 1;
  const sizeFactor = typeFactor * (0.7 + rng() * 0.6);
  const sizeLabel = org.typeLabel === 'Small producer' ? 'Small' : 'Large';
  // Whether this producer's latest packaging submission is still awaiting review.
  // Hero always is; ~35% of the rest, decided by an orgId hash so it does not
  // disturb the rng stream that drives the figures.
  const pendingReview = isHero || isOrgView || (hashSeed(org.orgId + '-pending') % 100 < 35);

  const matKeys = Object.keys(base).filter(function (k) { return base[k] > 0; });
  const baseVector = {};
  matKeys.forEach(function (k) { baseVector[k] = Math.max(5, Math.round((base[k] * sizeFactor) / 5) * 5); });

  // ---- PACKAGING SUBMISSIONS ----
  const packaging = [];
  function addPackagingYear (year, yi, r) {
    const yearTrend = 1 + (yi - 3) * 0.04;
    PERIODS.forEach(function (p) {
      const periodMul = p.period === 'H1' ? 0.46 : 0.54;
      const rows = matKeys.map(function (k) {
        const parts = k.split('|');
        const tonnage = Math.max(0, Math.round((drift(r, baseVector[k] * yearTrend, 8) * periodMul) / 5) * 5);
        return { material: parts[0], packagingType: parts[1], tonnage: tonnage };
      });
      packaging.push({ year: year, period: p.period, periodLabel: p.label + ' ' + year, rows: rows });
    });
  }
  addPackagingYear(EARLY_YEAR, -1, earlyRng);
  YEARS.forEach(function (year, yi) { addPackagingYear(year, yi, rng); });

  // ---- PLANTED ANOMALIES (2025 H2) ----
  const cur = packaging.find(function (s) { return s.year === '2025' && s.period === 'H2'; });
  if (isHero) {
    const ranked = cur.rows.slice().sort(function (a, b) { return b.tonnage - a.tonnage; });
    if (ranked[0]) { ranked[0].tonnage = Math.round(ranked[0].tonnage * 0.56 / 5) * 5; }  // sharp drop ~-44%
    if (ranked[1]) { ranked[1].tonnage = Math.round(ranked[1].tonnage * 1.62 / 5) * 5; }  // sharp jump ~+62%
    if (ranked[2]) { ranked[2].tonnage = 0; }                                              // no longer reported
    let steel = cur.rows.find(function (x) { return x.material === 'Steel' && x.packagingType === 'Non-household'; });
    if (!steel) { steel = { material: 'Steel', packagingType: 'Non-household', tonnage: 0 }; cur.rows.push(steel); }
    steel.tonnage = 180;                                                                   // new material
  } else if (isSecondary) {
    const ranked = cur.rows.slice().sort(function (a, b) { return b.tonnage - a.tonnage; });
    if (ranked[1]) { ranked[1].tonnage = Math.round(ranked[1].tonnage * 1.28 / 5) * 5; }   // single amber jump ~+28%
  } else if (isOrgView) {
    // 2025 H2 against 2024 H2 and against 2025 H1: the largest material drops
    // ~60% (red), the third largest rises ~30% (amber).
    const ranked = cur.rows.slice().sort(function (a, b) { return b.tonnage - a.tonnage; });
    if (ranked[0]) { ranked[0].tonnage = Math.round(ranked[0].tonnage * 0.4 / 5) * 5; }
    if (ranked[2]) { ranked[2].tonnage = Math.round(ranked[2].tonnage * 1.3 / 5) * 5; }
  }

  // ---- RESUBMISSION on the hero's 2025 H2 packaging ----
  let heroResub = null;
  if (isHero) {
    const originalRows = cur.rows.map(function (r) { return { material: r.material, packagingType: r.packagingType, tonnage: r.tonnage }; });
    const byVal = originalRows.filter(function (r) { return r.tonnage > 0; }).sort(function (a, b) { return b.tonnage - a.tonnage; });
    if (byVal[0]) { byVal[0].tonnage = Math.round(byVal[0].tonnage * 1.28 / 5) * 5; }
    if (byVal[1]) { byVal[1].tonnage = Math.round(byVal[1].tonnage * 0.7 / 5) * 5; }
    heroResub = { originalSubmittedDate: '02 Feb 2026', originalRows: originalRows };
  }

  // ---- Submission metadata ----
  packaging.forEach(function (s) {
    s.ref = refNum(s.year === EARLY_YEAR ? earlyRng : rng, 'P', s.year);
    s.totalTonnage = s.rows.reduce(function (a, r) { return a + r.tonnage; }, 0);
    s.submittedDate = (s.period === 'H1' ? '24 Sep ' : '28 Mar ') + (s.period === 'H1' ? s.year : (parseInt(s.year, 10) + 1));
    s.dueDate = PERIODS.find(function (p) { return p.period === s.period; }).due + ' ' + (s.period === 'H1' ? s.year : (parseInt(s.year, 10) + 1));
    s.status = (s.year === '2025' && s.period === 'H2' && pendingReview) ? 'Awaiting review' : 'Accepted';
    s.resubmission = null;
  });
  if (heroResub) { cur.resubmission = heroResub; cur.submittedDate = '14 Mar 2026'; }

  // ---- REGISTRATION SUBMISSIONS (annual) ----
  const baseTurnover = Math.round((18000000 * sizeFactor) / 100000) * 100000;
  const baseDeclaredTonnage = Math.round(matKeys.reduce(function (a, k) { return a + baseVector[k]; }, 0) / 10) * 10;
  function registrationYear (year, yi, r) {
    const yearTrend = 1 + (yi - 3) * 0.05;
    const turnover = Math.round(drift(r, baseTurnover * yearTrend, 6) / 100000) * 100000;
    const declaredTonnage = Math.round((baseDeclaredTonnage * yearTrend) / 10) * 10;
    return {
      ref: refNum(r, 'R', year),
      year: year,
      submittedDate: '12 Mar ' + year,
      status: 'Accepted',
      fields: {
        'Annual turnover': { value: turnover, unit: '£' },
        'Total tonnage declared': { value: declaredTonnage, unit: 't' },
        'Registration type': { value: org.typeLabel === 'Compliance scheme' ? 'Compliance scheme' : 'Individual producer', unit: null },
        'Organisation size': { value: sizeLabel, unit: null },
        'Sells under own brand': { value: 'Yes', unit: null },
        'Packer / filler': { value: r() > 0.5 ? 'Yes' : 'No', unit: null },
        'Importer': { value: r() > 0.5 ? 'Yes' : 'No', unit: null },
        'Distributor / seller': { value: r() > 0.4 ? 'Yes' : 'No', unit: null },
        'Online marketplace': { value: r() > 0.7 ? 'Yes' : 'No', unit: null }
      },
      resubmission: null
    };
  }
  const registration = YEARS.map(function (year, yi) { return registrationYear(year, yi, rng); });
  registration.unshift(registrationYear(EARLY_YEAR, -1, earlyRng));

  if (isHero) {
    const cur2025 = registration.find(function (r) { return r.year === '2025'; });
    const reported2025 = packaging.filter(function (s) { return s.year === '2025'; }).reduce(function (a, s) { return a + s.totalTonnage; }, 0);
    cur2025.fields['Total tonnage declared'].value = Math.round(reported2025 * 1.35 / 10) * 10; // under-reporting gap
    cur2025.fields['Importer'].value = 'Yes';
    const prev2024 = registration.find(function (r) { return r.year === '2024'; });
    prev2024.fields['Importer'].value = 'No';
    cur2025.fields['Annual turnover'].value = Math.round(prev2024.fields['Annual turnover'].value * 0.72 / 100000) * 100000; // turnover drop
    const origFields = JSON.parse(JSON.stringify(cur2025.fields));
    origFields['Annual turnover'].value = Math.round(cur2025.fields['Annual turnover'].value * 1.15 / 100000) * 100000;
    cur2025.resubmission = { originalSubmittedDate: '28 Feb 2025', originalFields: origFields };
    cur2025.submittedDate = '19 Mar 2025';
  }

  return {
    orgId: org.orgId,
    orgName: org.orgName,
    companyNumber: org.companyNumber,
    typeLabel: org.typeLabel,
    homeNation: 'England',
    registeredAddress: org.registeredAddress,
    organisationSize: sizeLabel,
    packaging: packaging,
    registration: registration
  };
}

// ---------------------------------------------------------------------------
// 4. The compliance-checking POC's demo producer (orgId 552103, from
//    app/data/compliance-checking.json — NOT in submissions.json).
//    Its producer view has multi-select "Compare submissions" tables, so this
//    producer's periods, reference numbers, dates and statuses are taken from
//    the rows those tables render (producer.currentPackaging,
//    currentRegistration incl. h1Packaging, packagingDataHistory,
//    registrationHistory). The two current packaging rows carry no reference in
//    that data, so they use the same synthetic refs the section template sets:
//    'h2-current' (current H2) and 'h1-current' (H1 data sent with the
//    registration).
//    2025 figures are seeded from the POC's own rows (H2 packagingData, H1
//    data viewer); 2024 is derived with a small seeded drift. Planted: plastic
//    (household) up ~36% in 2025 H2 vs 2024 H2; Importer changes No -> Yes on
//    the 2026 registration; the 2026 registration declares ~20% more tonnage
//    than 2025 packaging data reports.
//    Registration year Y is based on packaging data from Y-1, so each
//    registration carries dataYear for reconciliation.
//    Appended AFTER every submissions.json producer with its own seeded PRNG,
//    so the existing producers' output is unchanged.
// ---------------------------------------------------------------------------
const CC_ORG_ID = '552103';
const CC_MATERIAL_LABEL = { 'Paper or board': 'Paper/card' };

function round1 (v) { return Math.round(v * 10) / 10; }
function shortDate (d) {
  // '1 October 2025' -> '1 Oct 2025' (history rows are already short).
  const parts = String(d || '').split(' ');
  if (parts.length === 3) { parts[1] = parts[1].slice(0, 3); }
  return parts.join(' ');
}
function parsePeriod (text) {
  const m = /(\d{4})\s*\((H[12])\)/.exec(text || '');
  return m ? { year: m[1], period: m[2] } : null;
}
function aggregateCcRows (rows) {
  const agg = {};
  const order = [];
  (rows || []).forEach(function (r) {
    const k = (CC_MATERIAL_LABEL[r.material] || r.material) + '|' + r.packagingType;
    if (!(k in agg)) { agg[k] = 0; order.push(k); }
    agg[k] += parseFloat(r.weightTonnes) || 0;
  });
  return order.map(function (k) {
    const parts = k.split('|');
    return { material: parts[0], packagingType: parts[1], tonnage: round1(agg[k]) };
  });
}

function buildComplianceCheckingProducer () {
  const cc = JSON.parse(fs.readFileSync(COMPLIANCE_CHECKING, 'utf8'));
  const org = cc.org;
  const pr = cc.producer;
  const rng = mulberry32(hashSeed(CC_ORG_ID));
  const cp = pr.currentPackaging;
  const cr = pr.currentRegistration;
  const h1 = cr.h1Packaging;
  const ccPackaging = (cc.submissions || []).find(function (s) { return s.type === 'packaging'; });

  // ---- PACKAGING — one submission per row in the "All packaging data" table ----
  const sources = [
    { ref: cp.refNumber || 'h2-current', periodText: cp.period, submitted: cp.submitted, status: cp.status, rows: aggregateCcRows(ccPackaging.packagingData) },
    { ref: 'h1-current', periodText: h1.submissionPeriod, submitted: h1.dateSubmitted, status: h1.status, rows: aggregateCcRows(cc.dataViewers[h1.dataset].rows) }
  ].concat((pr.packagingDataHistory || []).map(function (s) {
    return { ref: s.refNumber, periodText: s.submissionPeriod, submitted: s.dateSubmitted, status: s.status, rows: null };
  }));

  const packaging = sources.map(function (src) {
    const p = parsePeriod(src.periodText);
    const label = PERIODS.find(function (x) { return x.period === p.period; });
    return {
      year: p.year,
      period: p.period,
      periodLabel: label.label + ' ' + p.year,
      rows: src.rows,
      ref: src.ref,
      submittedDate: shortDate(src.submitted),
      status: src.status,
      _seeded: !!src.rows
    };
  });

  // Prior-year rows: the next year's same period, scaled back with a small drift.
  packaging.forEach(function (s) {
    if (s.rows) { return; }
    const next = packaging.find(function (x) { return x._seeded && x.period === s.period && parseInt(x.year, 10) === parseInt(s.year, 10) + 1; });
    s.rows = next.rows.map(function (r) {
      return { material: r.material, packagingType: r.packagingType, tonnage: round1(r.tonnage * 0.96 * (1 + (rng() * 2 - 1) * 0.06)) };
    });
  });

  // Planted: plastic (household) jumps ~36% from 2024 H2 to 2025 H2.
  const h2Now = packaging.find(function (s) { return s.year === '2025' && s.period === 'H2'; });
  const h2Prev = packaging.find(function (s) { return s.year === '2024' && s.period === 'H2'; });
  if (h2Now && h2Prev) {
    const nowPlastic = h2Now.rows.find(function (r) { return r.material === 'Plastic' && r.packagingType === 'Household'; });
    const prevPlastic = h2Prev.rows.find(function (r) { return r.material === 'Plastic' && r.packagingType === 'Household'; });
    if (nowPlastic && prevPlastic) { prevPlastic.tonnage = round1(nowPlastic.tonnage / 1.36); }
  }

  packaging.forEach(function (s) {
    delete s._seeded;
    s.totalTonnage = round1(s.rows.reduce(function (a, r) { return a + r.tonnage; }, 0));
    s.dueDate = PERIODS.find(function (p) { return p.period === s.period; }).due + ' ' + (s.period === 'H1' ? s.year : (parseInt(s.year, 10) + 1));
    s.resubmission = null;
  });
  // Oldest first, like every other producer.
  packaging.sort(function (a, b) {
    if (a.year !== b.year) return a.year.localeCompare(b.year);
    return a.period.localeCompare(b.period);
  });

  // ---- REGISTRATION — one per row in the "All submissions" table ----
  function reportedFullYear (year) {
    return packaging.filter(function (s) { return s.year === year; }).reduce(function (a, s) { return a + s.totalTonnage; }, 0);
  }
  const regSources = [
    { ref: cr.refNumber, year: cr.period, submitted: cr.submitted, status: cr.status }
  ].concat((pr.registrationHistory || []).map(function (s) {
    return { ref: s.refNumber, year: s.submissionPeriod, submitted: s.dateSubmitted, status: s.status };
  }));
  const latestPackagingYear = String(Math.max.apply(null, packaging.map(function (s) { return parseInt(s.year, 10); })));
  const baseTurnover = 41800000;

  const registration = regSources.map(function (src) {
    const dataYear = String(parseInt(src.year, 10) - 1);
    const yearsBack = parseInt(latestPackagingYear, 10) - parseInt(dataYear, 10);
    const turnover = Math.round((baseTurnover * (1 - yearsBack * 0.04) * (1 + (rng() * 2 - 1) * 0.02)) / 100000) * 100000;
    const reported = reportedFullYear(dataYear) || reportedFullYear(latestPackagingYear) * (1 - yearsBack * 0.04);
    // Planted: the latest registration declares ~20% more than was reported.
    const declaredFactor = dataYear === latestPackagingYear ? 1.2 : 1.03;
    return {
      ref: src.ref,
      year: src.year,
      dataYear: dataYear,
      submittedDate: shortDate(src.submitted),
      status: src.status,
      fields: {
        'Annual turnover': { value: turnover, unit: '£' },
        'Total tonnage declared': { value: Math.round((reported * declaredFactor) / 10) * 10, unit: 't' },
        'Registration type': { value: 'Individual producer', unit: null },
        'Organisation size': { value: 'Large', unit: null },
        'Sells under own brand': { value: 'Yes', unit: null },
        'Packer / filler': { value: 'Yes', unit: null },
        'Importer': { value: dataYear === latestPackagingYear ? 'Yes' : 'No', unit: null },
        'Distributor / seller': { value: 'No', unit: null },
        'Online marketplace': { value: 'No', unit: null }
      },
      resubmission: null
    };
  });
  registration.sort(function (a, b) { return a.year.localeCompare(b.year); });

  return {
    orgId: org.orgId,
    orgName: org.orgName,
    companyNumber: org.companyNumber,
    typeLabel: org.typeLabel,
    homeNation: org.nation,
    registeredAddress: org.registeredAddress,
    organisationSize: 'Large',
    packaging: packaging,
    registration: registration
  };
}

// ---------------------------------------------------------------------------
// Build & write.
// ---------------------------------------------------------------------------
function main () {
  const base = readPackagingBase();
  const orgs = readProducers();
  const producers = orgs.map(function (org, i) { return buildProducer(org, base, i); });
  // Appended last so it never shifts the index-based producers above.
  producers.push(buildComplianceCheckingProducer());

  const out = {
    _note: 'Mock data for the "Compare data across reporting periods" caseworking proof of concept. Generated by scripts/generate-data-comparison-poc.js from submissions.json (producer identities) and app/assets/submission-files/packaging-data/sample-2025-h2.csv (material distribution). Financials/tonnages are synthetic. Do not hand-edit — re-run the generator.',
    generatedFrom: ['app/data/submissions.json', 'app/assets/submission-files/packaging-data/sample-2025-h2.csv'],
    heroOrgId: HERO_ORG_ID,
    currentYear: '2025',
    materialOrder: MATERIAL_ORDER,
    thresholds: { yoyVariancePercent: 20, yoyAbsoluteFloorTonnes: 10, yoyRedPercent: 50, reconciliationGapPercent: 15 },
    producers: producers
  };

  fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
  console.log('Wrote ' + OUT);
  console.log('Producers: ' + producers.length + ' (hero ' + HERO_ORG_ID + ' = ' + producers[0].orgName + ')');
  const sizeKb = Math.round(fs.statSync(OUT).size / 1024);
  console.log('File size: ' + sizeKb + ' KB');
}

main();
