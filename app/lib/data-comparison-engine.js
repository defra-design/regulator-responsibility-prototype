// ============================================
// DATA COMPARISON ENGINE
// ============================================
// Pure analysis for the "Compare data across reporting periods" caseworking
// proof of concept. Reads every producer's comparison data from
// lib/generated-submissions.js (built from the same model as its files), and
// the thresholds and three hand-set producers from data/data-comparison-poc.json.
// Returns computed view models. No session access, no request objects. The route (routes/v3/data-comparison.js) does all session/
// render work; this lib is just the comparison maths.
//
// What it does: given a chosen submission (packaging or registration) and a
// comparison mode (year-on-year, H1 vs H2, resubmission, reconcile against the
// other process), it builds:
//   - a SUMMARY of issues the system found (so the caseworker doesn't trawl), and
//   - a side-by-side DIFF (GitHub-PR style: added / removed / changed / unchanged).
//
// Thresholds are PROVISIONAL (per the evidence base — research confirms the need
// to flag swings, not the exact figure). They live in the fixture so they are a
// single source of truth.
//
// Exports: listSubmissions, getProducer, getSubmission, getCompareOptions,
//          buildComparison.
//
// A comparison whose base or current period has no submission is never
// compared against zero: the result has notFound: true and
// missingPeriod: { label } (e.g. '2025 H2'), with no rows or issues.
// ============================================

const path = require('path');
const fs = require('fs');

const generated = require('./generated-submissions');

const DATA_PATH = path.join(__dirname, '../data/data-comparison-poc.json');

// Built once and cached: no session state depends on it. The fixture keeps the
// thresholds and the hand-set producers (generated.PINNED); every other
// producer comes from the generator, so its comparison agrees with its files.
let _cache = null;
function load () {
  if (!_cache) {
    const fixture = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
    const pinned = fixture.producers.filter(function (p) { return generated.PINNED.indexOf(p.orgId) !== -1; });
    const others = generated.producerIds()
      .filter(function (id) { return generated.PINNED.indexOf(id) === -1; })
      .map(generated.comparison)
      .filter(Boolean);
    _cache = Object.assign({}, fixture, { producers: pinned.concat(others) });
  }
  return _cache;
}

// GOV.UK tag colour per severity.
const TAG = {
  red: { label: 'Investigate', tagClass: 'govuk-tag--red' },
  amber: { label: 'Check', tagClass: 'govuk-tag--yellow' }
};

// GOV.UK tag colour per submission status (for the single-view history table).
const STATUS_COLOUR = {
  'Accepted': 'green',
  'Awaiting review': 'blue',
  'Rejected': 'red',
  'Cancelled': 'grey',
  'Queried': 'yellow'
};

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------
function fmtTonnes (v) { return Number(v).toLocaleString('en-GB') + ' t'; }
function fmtMoney (v) { return '£' + Number(v).toLocaleString('en-GB'); }
function fmtValue (v, unit) {
  if (unit === '£') return fmtMoney(v);
  if (unit === 't') return fmtTonnes(v);
  return String(v);
}
function pctChange (base, current) {
  if (base === 0) return null;
  return ((current - base) / base) * 100;
}
function changeLabel (base, current) {
  const p = pctChange(base, current);
  if (p === null) return '—';
  const rounded = Math.abs(p) < 1 ? Math.abs(p).toFixed(1) : String(Math.round(Math.abs(p)));
  return (p > 0 ? '+' : (p < 0 ? '−' : '')) + rounded + '%';
}

// ---------------------------------------------------------------------------
// Producer / submission lookup
// ---------------------------------------------------------------------------
function getProducer (orgId) {
  return load().producers.find(function (p) { return p.orgId === orgId; }) || null;
}

// True when we hold comparison history for this org (so a "Compare" button is
// worth showing on a real submission detail page).
function hasComparison (orgId) {
  return !!getProducer(orgId);
}

// The current (most recent) submission of a process for a producer. Packaging
// prefers the latest year's H2; registration is the latest year.
function currentSubmission (producer, type) {
  if (type === 'packaging') {
    const maxYear = String(Math.max.apply(null, producer.packaging.map(function (s) { return parseInt(s.year, 10); })));
    return producer.packaging.find(function (s) { return s.year === maxYear && s.period === 'H2'; }) ||
      producer.packaging.find(function (s) { return s.year === maxYear; }) ||
      producer.packaging[producer.packaging.length - 1];
  }
  const maxYearR = String(Math.max.apply(null, producer.registration.map(function (s) { return parseInt(s.year, 10); })));
  return producer.registration.find(function (s) { return s.year === maxYearR; }) ||
    producer.registration[producer.registration.length - 1];
}

// Resolve a submission from orgId + type, using an explicit ref when given and
// valid, otherwise falling back to the current submission of that process. This
// is what lets the entry points (allocation detail pages, producer view) link
// in with just orgId + type.
function resolve (orgId, type, ref) {
  const p = getProducer(orgId);
  if (!p) return null;
  const list = type === 'packaging' ? p.packaging : p.registration;
  let sub = ref ? list.find(function (s) { return s.ref === ref; }) : null;
  if (!sub) sub = currentSubmission(p, type);
  if (!sub) return null;
  return { producer: p, submission: sub, type: type };
}

// Flat list of producers for the search/landing page.
function listProducers () {
  const data = load();
  const rows = data.producers.map(function (p) {
    const pkg = currentSubmission(p, 'packaging');
    return {
      orgId: p.orgId,
      orgName: p.orgName,
      typeLabel: p.typeLabel,
      companyNumber: p.companyNumber,
      packagingStatus: pkg ? pkg.status : null,
      pending: !!(pkg && pkg.status !== 'Accepted'),
      isHero: p.orgId === data.heroOrgId
    };
  });
  // Surface the most relevant first: hero, then producers with a pending
  // submission, then the rest alphabetically.
  rows.sort(function (a, b) {
    if (a.isHero !== b.isHero) return a.isHero ? -1 : 1;
    if (a.pending !== b.pending) return a.pending ? -1 : 1;
    return a.orgName.localeCompare(b.orgName);
  });
  return rows;
}

// Filter producers by name, org ID or company number.
function searchProducers (term) {
  const t = (term || '').trim().toLowerCase();
  const all = listProducers();
  if (!t) return all;
  return all.filter(function (p) {
    return p.orgName.toLowerCase().indexOf(t) !== -1 ||
      String(p.orgId).indexOf(t) !== -1 ||
      (p.companyNumber || '').toLowerCase().indexOf(t) !== -1;
  });
}

// Single producer view model: identity + this year's submissions, each with a
// status and whether it can be compared.
function getProducerView (orgId) {
  const p = getProducer(orgId);
  if (!p) return null;
  const maxYear = String(Math.max.apply(null, p.packaging.map(function (s) { return parseInt(s.year, 10); })));
  const submissions = [];
  p.packaging.filter(function (s) { return s.year === maxYear; })
    .sort(function (a, b) { return b.period.localeCompare(a.period); })
    .forEach(function (s) {
      submissions.push({
        type: 'packaging',
        process: 'Packaging data',
        label: s.periodLabel,
        ref: s.ref,
        status: s.status,
        pending: s.status !== 'Accepted',
        figure: fmtTonnes(s.totalTonnage)
      });
    });
  const reg = p.registration.find(function (s) { return s.year === maxYear; });
  if (reg) {
    submissions.push({
      type: 'registration',
      process: 'Registration',
      label: 'Registration ' + reg.year,
      ref: reg.ref,
      status: reg.status,
      pending: reg.status !== 'Accepted',
      figure: fmtMoney(reg.fields['Annual turnover'].value)
    });
  }
  return {
    orgId: p.orgId,
    orgName: p.orgName,
    companyNumber: p.companyNumber,
    typeLabel: p.typeLabel,
    homeNation: p.homeNation,
    registeredAddress: p.registeredAddress,
    organisationSize: p.organisationSize,
    currentYear: maxYear,
    submissions: submissions
  };
}

// Default state for the producer view's "Compare historical data" tab: bound to
// the producer's current (latest) packaging submission, with the comparison
// modes available for it. Lets the producer page embed the same selection the
// standalone /compare page offers, without the intermediate step.
function getProducerCompareDefaults (orgId) {
  const p = getProducer(orgId);
  if (!p) return null;
  const sub = currentSubmission(p, 'packaging');
  if (!sub) return null;
  return {
    orgId: p.orgId,
    type: 'packaging',
    ref: sub.ref,
    submissionLabel: sub.periodLabel,
    options: getCompareOptions(p.orgId, 'packaging', sub.ref),
    yearsAvailable: yearsAvailable(p.orgId, 'packaging', sub.ref)
  };
}

// History rows for the single producer view's "Previous submissions" table.
// One row per submission of the chosen process, newest first, carrying the ref
// (so a comparison can target it), status + colour, the headline figure and a
// resubmission flag (so the table can mark resubmitted submissions). This lets
// the single view drive its multi-select "Compare submissions" journey straight
// from the comparison data, keeping refs aligned with the engine.
function getSingleViewHistory (orgId, type) {
  const p = getProducer(orgId);
  if (!p) return [];
  const list = type === 'packaging' ? p.packaging : p.registration;
  const rows = list.map(function (s) {
    return {
      ref: s.ref,
      label: type === 'packaging' ? s.periodLabel : ('Registration ' + s.year),
      orgName: p.orgName,
      orgId: p.orgId,
      producerType: p.typeLabel,
      producerSize: p.organisationSize,
      year: s.year,
      period: s.period || null,
      periodLabel: s.periodLabel || null,
      submitted: s.submittedDate || '—',
      status: s.status,
      statusColour: STATUS_COLOUR[s.status] || 'blue',
      figure: type === 'packaging' ? fmtTonnes(s.totalTonnage) : fmtMoney(s.fields['Annual turnover'].value),
      hasResubmission: !!s.resubmission
    };
  });
  rows.sort(function (a, b) {
    if (a.year !== b.year) return b.year.localeCompare(a.year);
    return (b.period || '').localeCompare(a.period || '');
  });
  return rows;
}

// A flat list of every submission across producers, newest first, for the index.
function listSubmissions () {
  const data = load();
  const out = [];
  data.producers.forEach(function (p) {
    p.packaging.forEach(function (s) {
      out.push({
        orgId: p.orgId,
        orgName: p.orgName,
        type: 'packaging',
        typeLabel: 'Packaging data',
        ref: s.ref,
        year: s.year,
        period: s.period,
        label: s.periodLabel,
        status: s.status,
        figure: fmtTonnes(s.totalTonnage),
        hasResubmission: !!s.resubmission
      });
    });
    p.registration.forEach(function (s) {
      out.push({
        orgId: p.orgId,
        orgName: p.orgName,
        type: 'registration',
        typeLabel: 'Registration',
        ref: s.ref,
        year: s.year,
        period: null,
        label: 'Registration ' + s.year,
        status: s.status,
        figure: fmtMoney(s.fields['Annual turnover'].value),
        hasResubmission: !!s.resubmission
      });
    });
  });
  // Newest year first; packaging before registration within a year.
  out.sort(function (a, b) {
    if (a.year !== b.year) return b.year.localeCompare(a.year);
    if (a.type !== b.type) return a.type === 'packaging' ? -1 : 1;
    return (b.period || '').localeCompare(a.period || '');
  });
  return out;
}

function getSubmission (orgId, type, ref) {
  const p = getProducer(orgId);
  if (!p) return null;
  const list = type === 'packaging' ? p.packaging : p.registration;
  const sub = list.find(function (s) { return s.ref === ref; });
  if (!sub) return null;
  return { producer: p, submission: sub, type: type };
}

// ---------------------------------------------------------------------------
// Which comparisons can this submission offer?
// ---------------------------------------------------------------------------
function getCompareOptions (orgId, type, ref) {
  const found = resolve(orgId, type, ref);
  if (!found) return [];
  const p = found.producer;
  const sub = found.submission;
  const opts = [];

  // Year-on-year is available when an earlier year exists for the same series.
  const earlierExists = type === 'packaging'
    ? p.packaging.some(function (s) { return s.period === sub.period && parseInt(s.year, 10) < parseInt(sub.year, 10); })
    : p.registration.some(function (s) { return parseInt(s.year, 10) < parseInt(sub.year, 10); });
  if (earlierExists) {
    opts.push({ value: 'year-on-year', label: 'Year on year', hint: 'Compare against the same period in previous years' });
  }

  // H1 vs H2 — packaging only, when both halves of the year exist.
  if (type === 'packaging') {
    const otherHalf = sub.period === 'H1' ? 'H2' : 'H1';
    if (p.packaging.some(function (s) { return s.year === sub.year && s.period === otherHalf; })) {
      opts.push({ value: 'h1-h2', label: 'H1 against H2', hint: 'Compare the two reporting windows of ' + sub.year });
    }
  }

  // Resubmission — only when this submission was resubmitted.
  if (sub.resubmission) {
    opts.push({ value: 'resubmission', label: 'What changed on resubmission', hint: 'Compare this version against the one it replaced' });
  }

  // Reconcile against the other process.
  opts.push(type === 'packaging'
    ? { value: 'reconcile', label: 'Reconcile against registration', hint: 'Check reported tonnage against the figure declared at registration' }
    : { value: 'reconcile', label: 'Reconcile against packaging data', hint: 'Check the declared tonnage against what was reported in packaging data' });

  return opts;
}

// How many prior years are available for the year-on-year selector.
function yearsAvailable (orgId, type, ref) {
  const found = resolve(orgId, type, ref);
  if (!found) return 0;
  const p = found.producer;
  const sub = found.submission;
  const years = (type === 'packaging'
    ? p.packaging.filter(function (s) { return s.period === sub.period; })
    : p.registration).map(function (s) { return parseInt(s.year, 10); });
  const min = Math.min.apply(null, years);
  return parseInt(sub.year, 10) - min;
}

// ---------------------------------------------------------------------------
// DIFF — packaging rows (material × household/non-household)
// ---------------------------------------------------------------------------
function rowKey (r) { return r.material + '|' + r.packagingType; }

// Classify a single base→current tonnage move into status + flag severity.
// Shared by the two-way diff and the multi-year diff so both stay consistent.
function classifyTonnage (base, current, thresholds) {
  let status = 'unchanged';
  if (base > 0 && current === 0) status = 'removed';
  else if (base === 0 && current > 0) status = 'added';
  else if (base !== current) status = 'changed';

  const p = pctChange(base, current);
  const absChange = Math.abs(current - base);
  let flag = null;
  if (status === 'removed' && base >= thresholds.yoyAbsoluteFloorTonnes) flag = 'red';
  else if (status === 'added' && current >= thresholds.yoyAbsoluteFloorTonnes) flag = 'amber';
  else if (status === 'changed' && p !== null && Math.abs(p) >= thresholds.yoyVariancePercent && absChange >= thresholds.yoyAbsoluteFloorTonnes) {
    flag = Math.abs(p) >= thresholds.yoyRedPercent ? 'red' : 'amber';
  }
  return { status: status, flag: flag, p: p };
}

// Flag-first (red, amber), then current-tonnage desc. Used by both diff builders.
function sortDiffRows (rows) {
  rows.sort(function (a, b) {
    const fa = a.flag === 'red' ? 0 : (a.flag === 'amber' ? 1 : 2);
    const fb = b.flag === 'red' ? 0 : (b.flag === 'amber' ? 1 : 2);
    if (fa !== fb) return fa - fb;
    return b.currentRaw - a.currentRaw;
  });
  return rows;
}

function diffPackaging (baseRows, currentRows, thresholds, materialOrder) {
  const baseMap = {}; baseRows.forEach(function (r) { baseMap[rowKey(r)] = r.tonnage; });
  const curMap = {}; currentRows.forEach(function (r) { curMap[rowKey(r)] = r.tonnage; });
  const keys = Object.keys(baseMap).concat(Object.keys(curMap)).filter(function (v, i, a) { return a.indexOf(v) === i; });

  const rows = keys.map(function (k) {
    const parts = k.split('|');
    const base = baseMap[k] || 0;
    const current = curMap[k] || 0;
    const c = classifyTonnage(base, current, thresholds);

    return {
      label: parts[0],
      sublabel: parts[1],
      base: c.status === 'added' ? '—' : fmtTonnes(base),
      current: c.status === 'removed' ? '—' : fmtTonnes(current),
      baseRaw: base,
      currentRaw: current,
      change: changeLabel(base, current),
      changeNum: c.p,
      status: c.status,
      flag: c.flag
    };
  });

  return sortDiffRows(rows);
}

// ---------------------------------------------------------------------------
// DIFF — packaging across MANY years (year-on-year, "previous N years").
// One column per year (oldest → newest), one row per material. Status, change
// and flag are computed on the latest pair (current year vs the year before),
// so the summary and gutter markers match the two-way view. Returns null when
// fewer than 3 year-columns exist, so the caller falls back to the two-way
// diff and existing demos (yearsBack 1 / unset) are unaffected.
// ---------------------------------------------------------------------------
function diffPackagingMultiYear (producer, sub, yearsBack, thresholds) {
  const cols = [];
  for (let i = yearsBack; i >= 0; i--) {
    const y = String(parseInt(sub.year, 10) - i);
    const s = producer.packaging.find(function (x) { return x.year === y && x.period === sub.period; });
    if (s) cols.push({ year: y, period: sub.period, label: y + ' ' + sub.period, sub: s });
  }
  if (cols.length < 3) return null;

  const maps = cols.map(function (c) {
    const m = {};
    c.sub.rows.forEach(function (r) { m[rowKey(r)] = r.tonnage; });
    return m;
  });

  const keys = [];
  maps.forEach(function (m) {
    Object.keys(m).forEach(function (k) { if (keys.indexOf(k) === -1) keys.push(k); });
  });

  const lastIdx = cols.length - 1;   // current year
  const prevIdx = cols.length - 2;   // year immediately before

  const rows = keys.map(function (k) {
    const parts = k.split('|');
    const cells = maps.map(function (m) {
      const v = m[k] || 0;
      return { raw: v, display: v > 0 ? fmtTonnes(v) : '—' };
    });
    const base = maps[prevIdx][k] || 0;
    const current = maps[lastIdx][k] || 0;
    const c = classifyTonnage(base, current, thresholds);

    return {
      label: parts[0],
      sublabel: parts[1],
      cells: cells,
      base: c.status === 'added' ? '—' : fmtTonnes(base),
      current: c.status === 'removed' ? '—' : fmtTonnes(current),
      baseRaw: base,
      currentRaw: current,
      change: changeLabel(base, current),
      changeNum: c.p,
      status: c.status,
      flag: c.flag
    };
  });

  sortDiffRows(rows);
  return {
    columns: cols.map(function (c) { return { year: c.year, period: c.period, label: c.label }; }),
    rows: rows
  };
}

// ---------------------------------------------------------------------------
// DIFF — registration fields
// ---------------------------------------------------------------------------
const FIELD_ORDER = ['Annual turnover', 'Total tonnage declared', 'Registration type', 'Organisation size',
  'Sells under own brand', 'Packer / filler', 'Importer', 'Distributor / seller', 'Online marketplace',
  'Primary contact', 'Registered postcode'];
const ACTIVITY_FIELDS = ['Sells under own brand', 'Packer / filler', 'Importer', 'Distributor / seller', 'Online marketplace'];

function diffRegistration (baseFields, currentFields, thresholds) {
  return FIELD_ORDER.filter(function (name) { return currentFields[name] || baseFields[name]; }).map(function (name) {
    const bf = baseFields[name] || { value: '—', unit: null };
    const cf = currentFields[name] || { value: '—', unit: null };
    const unit = cf.unit || bf.unit;
    const changed = String(bf.value) !== String(cf.value);
    let flag = null;
    let p = null;
    if (changed && unit === '£') {
      p = pctChange(bf.value, cf.value);
      if (p !== null && Math.abs(p) >= thresholds.yoyVariancePercent) flag = Math.abs(p) >= thresholds.yoyRedPercent ? 'red' : 'amber';
    } else if (changed && unit === 't') {
      p = pctChange(bf.value, cf.value);
      if (p !== null && Math.abs(p) >= thresholds.yoyVariancePercent) flag = 'amber';
    } else if (changed && (ACTIVITY_FIELDS.indexOf(name) !== -1 || name === 'Registration type')) {
      flag = 'amber';
    }
    return {
      label: name,
      sublabel: null,
      base: fmtValue(bf.value, bf.unit),
      current: fmtValue(cf.value, cf.unit),
      change: (unit === '£' || unit === 't') && changed ? changeLabel(bf.value, cf.value) : (changed ? 'Changed' : '—'),
      changeNum: p,
      status: changed ? 'changed' : 'unchanged',
      flag: flag
    };
  });
}

// ---------------------------------------------------------------------------
// SUMMARY — turn flagged diff rows into plain-English issues.
// ---------------------------------------------------------------------------
function packagingIssues (rows, baseLabel, currentLabel) {
  const issues = [];
  rows.forEach(function (r) {
    if (!r.flag) return;
    // A small producer's rows have no household split, so no bracket.
    const name = r.sublabel ? (r.label + ' (' + r.sublabel.toLowerCase() + ')') : r.label;
    if (r.status === 'removed') {
      issues.push({ severity: r.flag, title: name + ' no longer reported', detail: r.base + ' reported in ' + baseLabel + ', none in ' + currentLabel + '.' });
    } else if (r.status === 'added') {
      issues.push({ severity: r.flag, title: 'New material reported: ' + name, detail: r.current + ' in ' + currentLabel + ', none in ' + baseLabel + '.' });
    } else {
      const dir = r.changeNum > 0 ? 'up' : 'down';
      issues.push({ severity: r.flag, title: name + ' ' + dir + ' ' + Math.abs(Math.round(r.changeNum)) + '%', detail: r.base + ' in ' + baseLabel + ', ' + r.current + ' in ' + currentLabel + '.' });
    }
  });
  return issues;
}

function registrationIssues (rows, baseLabel, currentLabel) {
  const issues = [];
  rows.forEach(function (r) {
    if (!r.flag) return;
    if (r.label === 'Annual turnover' || r.label === 'Total tonnage declared') {
      const dir = r.changeNum > 0 ? 'rose' : 'fell';
      issues.push({ severity: r.flag, title: r.label + ' ' + dir + ' ' + Math.abs(Math.round(r.changeNum)) + '%', detail: r.base + ' in ' + baseLabel + ', ' + r.current + ' in ' + currentLabel + '.' });
    } else {
      issues.push({ severity: r.flag, title: r.label + ' changed', detail: 'Was "' + r.base + '" in ' + baseLabel + ', now "' + r.current + '" in ' + currentLabel + '.' });
    }
  });
  return issues;
}

// ---------------------------------------------------------------------------
// RECONCILIATION — reported packaging total vs registration declared tonnage.
// ---------------------------------------------------------------------------
function reportedFullYear (producer, year) {
  return producer.packaging
    .filter(function (s) { return s.year === year; })
    .reduce(function (a, s) { return a + s.totalTonnage; }, 0);
}

// `year` is the packaging data year. A registration matches it on its dataYear
// (the year of packaging data it is based on) when it has one, else its year.
function buildReconcile (producer, year, thresholds) {
  const reg = producer.registration.find(function (r) { return (r.dataYear || r.year) === year; });
  const declaredVal = reg ? reg.fields['Total tonnage declared'].value : 0;
  const reported = reportedFullYear(producer, year);
  const gapPct = reported === 0 ? null : ((declaredVal - reported) / reported) * 100;

  const rows = [
    { label: 'Tonnage declared at registration', base: '', current: fmtTonnes(declaredVal), status: 'unchanged', flag: null, change: '' },
    { label: 'Tonnage reported in packaging data (' + year + ' full year)', base: '', current: fmtTonnes(reported), status: 'unchanged', flag: null, change: '' }
  ];

  const issues = [];
  if (gapPct !== null && Math.abs(gapPct) >= thresholds.reconciliationGapPercent) {
    if (gapPct > 0) {
      issues.push({
        severity: Math.abs(gapPct) >= 30 ? 'red' : 'amber',
        title: 'Reported tonnage is ' + Math.round(Math.abs(gapPct)) + '% below the declared figure',
        detail: 'Registration declared ' + fmtTonnes(declaredVal) + ' for ' + year + ', but only ' + fmtTonnes(reported) + ' was reported in packaging data. This can indicate under-reporting.'
      });
    } else {
      issues.push({
        severity: 'amber',
        title: 'Reported tonnage is ' + Math.round(Math.abs(gapPct)) + '% above the declared figure',
        detail: 'Packaging data reported ' + fmtTonnes(reported) + ' for ' + year + ', above the ' + fmtTonnes(declaredVal) + ' declared at registration.'
      });
    }
  }
  return { rows: rows, issues: issues, declared: declaredVal, reported: reported, gapPct: gapPct };
}

// ---------------------------------------------------------------------------
// MAIN — build the full comparison view model.
// opts: { orgId, type, ref, mode, yearsBack }
// ---------------------------------------------------------------------------
function buildComparison (opts) {
  const data = load();
  const thresholds = data.thresholds;
  const found = resolve(opts.orgId, opts.type, opts.ref);
  if (!found) return null;
  const producer = found.producer;
  const sub = found.submission;
  const mode = opts.mode;

  const result = {
    orgId: producer.orgId,
    orgName: producer.orgName,
    companyNumber: producer.companyNumber,
    homeNation: producer.homeNation,
    type: opts.type,
    mode: mode,
    submissionRef: sub.ref,
    submissionLabel: opts.type === 'packaging' ? sub.periodLabel : ('Registration ' + sub.year),
    unit: opts.type === 'packaging' ? 't' : null,
    baseLabel: '',
    currentLabel: '',
    diffRows: [],
    issues: [],
    trend: null,
    reconcile: null,
    notFound: false,
    missingPeriod: null
  };
  function missing (label) { result.notFound = true; result.missingPeriod = { label: label }; return result; }

  if (mode === 'reconcile') {
    const dataYear = opts.type === 'registration' ? (sub.dataYear || sub.year) : sub.year;
    if (!producer.registration.some(function (r) { return (r.dataYear || r.year) === dataYear; })) return missing('Registration ' + dataYear);
    if (!producer.packaging.some(function (s) { return s.year === dataYear; })) return missing(dataYear);
    const r = buildReconcile(producer, dataYear, thresholds);
    result.fileRefs = {
      base: producer.registration.find(function (x) { return (x.dataYear || x.year) === dataYear; }).ref,
      current: producer.packaging.find(function (s) { return s.year === dataYear; }).ref
    };
    result.reconcile = r;
    result.issues = r.issues;
    result.baseLabel = 'Registration';
    result.currentLabel = 'Packaging data';
    decorate(result);
    return result;
  }

  // Determine base and current submissions for the chosen mode.
  let baseSub = null;
  let currentSub = sub;
  let multiYear = null;

  if (mode === 'year-on-year') {
    const yearsBack = Math.max(1, parseInt(opts.yearsBack, 10) || 1);
    const prevYear = String(parseInt(sub.year, 10) - 1);
    if (opts.type === 'packaging') {
      baseSub = producer.packaging.find(function (s) { return s.period === sub.period && s.year === prevYear; });
      // Trend across the selected span (same period each year).
      result.trend = buildPackagingTrend(producer, sub, yearsBack);
      // When the span covers 3+ years, show a year-per-column side-by-side.
      multiYear = diffPackagingMultiYear(producer, sub, yearsBack, thresholds);
    } else {
      baseSub = producer.registration.find(function (s) { return s.year === prevYear; });
      result.trend = buildRegistrationTrend(producer, sub, yearsBack);
    }
    if (!baseSub) return missing(opts.type === 'packaging' ? (prevYear + ' ' + sub.period) : ('Registration ' + prevYear));
  } else if (mode === 'h1-h2') {
    if (opts.type !== 'packaging') { result.notFound = true; return result; }
    const h1 = producer.packaging.find(function (s) { return s.year === sub.year && s.period === 'H1'; });
    const h2 = producer.packaging.find(function (s) { return s.year === sub.year && s.period === 'H2'; });
    if (!h1) return missing(sub.year + ' H1');
    if (!h2) return missing(sub.year + ' H2');
    baseSub = h1; currentSub = h2;
  } else if (mode === 'resubmission') {
    if (!sub.resubmission) { result.notFound = true; return result; }
    // base = the original version, current = the submission as it stands.
    if (opts.type === 'packaging') {
      baseSub = { periodLabel: 'First submission (' + sub.resubmission.originalSubmittedDate + ')', rows: sub.resubmission.originalRows };
    } else {
      baseSub = { fields: sub.resubmission.originalFields };
    }
  }

  if (!baseSub) { result.notFound = true; return result; }

  // The file behind each side. On a re-submission the base is the first file of the same submission.
  result.fileRefs = mode === 'resubmission'
    ? { base: sub.ref, baseVersion: 1, current: sub.ref }
    : { base: baseSub.ref, current: currentSub.ref };

  // Labels for the two sides.
  if (opts.type === 'packaging') {
    result.baseLabel = mode === 'resubmission' ? baseSub.periodLabel : (mode === 'h1-h2' ? (sub.year + ' H1') : baseSub.periodLabel);
    result.currentLabel = mode === 'resubmission' ? ('Current submission (' + (sub.submittedDate) + ')') : (mode === 'h1-h2' ? (sub.year + ' H2') : currentSub.periodLabel);
    if (multiYear) {
      result.yearColumns = multiYear.columns;
      result.diffRows = multiYear.rows;
    } else {
      result.diffRows = diffPackaging(baseSub.rows, currentSub.rows, thresholds, data.materialOrder);
    }
    if (mode === 'resubmission') {
      result.issues = resubmissionIssues(result.diffRows, result.baseLabel, result.currentLabel);
    } else {
      result.issues = packagingIssues(result.diffRows, result.baseLabel, result.currentLabel);
      // Add a total-tonnage swing issue if the headline moved sharply.
      const baseTotal = baseSub.rows.reduce(function (a, r) { return a + r.tonnage; }, 0);
      const curTotal = currentSub.rows.reduce(function (a, r) { return a + r.tonnage; }, 0);
      const tp = pctChange(baseTotal, curTotal);
      if (tp !== null && Math.abs(tp) >= thresholds.yoyVariancePercent && Math.abs(curTotal - baseTotal) >= thresholds.yoyAbsoluteFloorTonnes) {
        result.issues.unshift({ severity: Math.abs(tp) >= thresholds.yoyRedPercent ? 'red' : 'amber', title: 'Total tonnage ' + (tp > 0 ? 'up' : 'down') + ' ' + Math.abs(Math.round(tp)) + '%', detail: fmtTonnes(baseTotal) + ' in ' + result.baseLabel + ', ' + fmtTonnes(curTotal) + ' in ' + result.currentLabel + '.' });
      }
    }
  } else {
    result.baseLabel = mode === 'resubmission' ? ('First submission (' + sub.resubmission.originalSubmittedDate + ')') : ('Registration ' + baseSub.year);
    result.currentLabel = mode === 'resubmission' ? ('Current submission (' + sub.submittedDate + ')') : ('Registration ' + sub.year);
    result.diffRows = diffRegistration(baseSub.fields, currentSub.fields, thresholds);
    result.issues = mode === 'resubmission'
      ? resubmissionIssues(result.diffRows, result.baseLabel, result.currentLabel)
      : registrationIssues(result.diffRows, result.baseLabel, result.currentLabel);
  }

  decorate(result);
  return result;
}

// Resubmission framing: every changed line is a "Check", since a value moved
// after the producer first submitted.
function resubmissionIssues (rows, baseLabel, currentLabel) {
  return rows.filter(function (r) { return r.status !== 'unchanged'; }).map(function (r) {
    const name = r.sublabel ? (r.label + ' (' + r.sublabel.toLowerCase() + ')') : r.label;
    return { severity: 'amber', title: name + ' changed on resubmission', detail: 'Was ' + r.base + ', now ' + r.current + '.' };
  });
}

// Multi-year trend (same period across the selected span), newest first.
function buildPackagingTrend (producer, sub, yearsBack) {
  const out = [];
  for (let i = 0; i <= yearsBack; i++) {
    const y = String(parseInt(sub.year, 10) - i);
    const s = producer.packaging.find(function (x) { return x.year === y && x.period === sub.period; });
    if (s) out.push({ year: y, period: sub.period, total: fmtTonnes(s.totalTonnage), totalRaw: s.totalTonnage });
  }
  return { unit: 't', label: sub.period + ' total tonnage', points: out };
}

function buildRegistrationTrend (producer, sub, yearsBack) {
  const out = [];
  for (let i = 0; i <= yearsBack; i++) {
    const y = String(parseInt(sub.year, 10) - i);
    const s = producer.registration.find(function (x) { return x.year === y; });
    if (s) out.push({ year: y, total: fmtMoney(s.fields['Annual turnover'].value), totalRaw: s.fields['Annual turnover'].value });
  }
  return { unit: '£', label: 'Annual turnover', points: out };
}

// The sample file for each process: the fallback when a side of a comparison
// has no file of its own (lib/generated-submissions.js builds each producer's).
const DOWNLOAD_FILES = {
  packaging: '/public/submission-files/packaging-data/sample-2025-h2.csv',
  registration: '/public/submission-files/organisation-details/sample-registration.csv'
};

// Decorate: sort issues red-first, attach tags, compute counts, attach the
// full-file downloads for each side of the comparison.
function decorate (result) {
  result.issues.sort(function (a, b) {
    if (a.severity === b.severity) return 0;
    return a.severity === 'red' ? -1 : 1;
  });
  result.issues.forEach(function (s) { s.tag = TAG[s.severity]; });

  // Reconcile compares the two processes; every other mode compares two
  // submissions of the same process.
  const baseType = result.mode === 'reconcile' ? 'registration' : result.type;
  const currentType = result.mode === 'reconcile' ? 'packaging' : result.type;
  const refs = result.fileRefs || {};
  result.downloads = {
    base: { label: result.baseLabel, href: (refs.base && generated.downloadFor(result.orgId, baseType, refs.base, refs.baseVersion)) || DOWNLOAD_FILES[baseType] },
    current: { label: result.currentLabel, href: (refs.current && generated.downloadFor(result.orgId, currentType, refs.current)) || DOWNLOAD_FILES[currentType] }
  };

  result.counts = {
    issues: result.issues.length,
    red: result.issues.filter(function (s) { return s.severity === 'red'; }).length,
    amber: result.issues.filter(function (s) { return s.severity === 'amber'; }).length,
    changed: result.diffRows.filter(function (r) { return r.status === 'changed'; }).length,
    added: result.diffRows.filter(function (r) { return r.status === 'added'; }).length,
    removed: result.diffRows.filter(function (r) { return r.status === 'removed'; }).length,
    unchanged: result.diffRows.filter(function (r) { return r.status === 'unchanged'; }).length
  };
}

// ---------------------------------------------------------------------------
// SELECTED — compare an arbitrary set of submissions the caseworker ticked on
// the single producer view ("Compare submissions"). Produces the same
// multi-column view model the year-on-year multi-year diff uses (one column per
// selected submission, oldest → newest), so results.njk renders it unchanged.
// Status, change, flag and the issue summary are computed on the span endpoints
// (earliest selected vs latest selected).
//   opts: { orgId, type, refs: [] }
// One selected ref falls back to a sensible single-submission comparison:
// the resubmission diff if it was resubmitted, otherwise year-on-year.
// ---------------------------------------------------------------------------
function buildSelectedComparison (opts) {
  const data = load();
  const thresholds = data.thresholds;
  const p = getProducer(opts.orgId);
  if (!p) return null;
  const type = opts.type;
  const list = type === 'packaging' ? p.packaging : p.registration;
  const refs = (opts.refs || []).filter(Boolean);

  // Map the ticked refs to submissions, dropping any that don't resolve.
  const subs = refs
    .map(function (ref) { return list.find(function (s) { return s.ref === ref; }); })
    .filter(Boolean);

  if (subs.length === 0) return null;
  // Fewer than two: reuse the single-submission comparison.
  if (subs.length === 1) {
    const s = subs[0];
    return buildComparison({ orgId: opts.orgId, type: type, ref: s.ref, mode: s.resubmission ? 'resubmission' : 'year-on-year' });
  }

  // Oldest → newest, so the columns read left (earliest) to right (latest).
  subs.sort(function (a, b) {
    if (a.year !== b.year) return a.year.localeCompare(b.year);
    return (a.period || '').localeCompare(b.period || '');
  });
  const firstIdx = 0;
  const lastIdx = subs.length - 1;

  const result = {
    orgId: p.orgId, orgName: p.orgName, companyNumber: p.companyNumber, homeNation: p.homeNation,
    type: type, mode: 'selected',
    submissionRef: subs[lastIdx].ref,
    submissionLabel: type === 'packaging' ? subs[lastIdx].periodLabel : ('Registration ' + subs[lastIdx].year),
    unit: type === 'packaging' ? 't' : null,
    baseLabel: '', currentLabel: '',
    yearColumns: [], diffRows: [], issues: [], trend: null, reconcile: null, notFound: false
  };

  if (type === 'packaging') {
    result.yearColumns = subs.map(function (s) { return { year: s.year, period: s.period, label: s.year + ' ' + s.period }; });
    const maps = subs.map(function (s) { const m = {}; s.rows.forEach(function (r) { m[rowKey(r)] = r.tonnage; }); return m; });
    const keys = [];
    maps.forEach(function (m) { Object.keys(m).forEach(function (k) { if (keys.indexOf(k) === -1) keys.push(k); }); });
    result.diffRows = keys.map(function (k) {
      const parts = k.split('|');
      const cells = maps.map(function (m) { const v = m[k] || 0; return { raw: v, display: v > 0 ? fmtTonnes(v) : '—' }; });
      const base = maps[firstIdx][k] || 0;
      const current = maps[lastIdx][k] || 0;
      const c = classifyTonnage(base, current, thresholds);
      return {
        label: parts[0], sublabel: parts[1], cells: cells,
        base: c.status === 'added' ? '—' : fmtTonnes(base),
        current: c.status === 'removed' ? '—' : fmtTonnes(current),
        baseRaw: base, currentRaw: current,
        change: changeLabel(base, current), changeNum: c.p, status: c.status, flag: c.flag
      };
    });
    sortDiffRows(result.diffRows);
    result.baseLabel = result.yearColumns[firstIdx].label;
    result.currentLabel = result.yearColumns[lastIdx].label;
    result.issues = packagingIssues(result.diffRows, result.baseLabel, result.currentLabel);
    const baseTotal = subs[firstIdx].rows.reduce(function (a, r) { return a + r.tonnage; }, 0);
    const curTotal = subs[lastIdx].rows.reduce(function (a, r) { return a + r.tonnage; }, 0);
    const tp = pctChange(baseTotal, curTotal);
    if (tp !== null && Math.abs(tp) >= thresholds.yoyVariancePercent && Math.abs(curTotal - baseTotal) >= thresholds.yoyAbsoluteFloorTonnes) {
      result.issues.unshift({ severity: Math.abs(tp) >= thresholds.yoyRedPercent ? 'red' : 'amber', title: 'Total tonnage ' + (tp > 0 ? 'up' : 'down') + ' ' + Math.abs(Math.round(tp)) + '%', detail: fmtTonnes(baseTotal) + ' in ' + result.baseLabel + ', ' + fmtTonnes(curTotal) + ' in ' + result.currentLabel + '.' });
    }
  } else {
    result.yearColumns = subs.map(function (s) { return { year: s.year, period: null, label: s.year }; });
    const fieldNames = FIELD_ORDER.filter(function (name) { return subs.some(function (s) { return s.fields[name]; }); });
    result.diffRows = fieldNames.map(function (name) {
      const cells = subs.map(function (s) {
        const f = s.fields[name];
        return { raw: f ? f.value : null, display: f ? fmtValue(f.value, f.unit) : '—' };
      });
      const bf = subs[firstIdx].fields[name] || { value: '—', unit: null };
      const cf = subs[lastIdx].fields[name] || { value: '—', unit: null };
      const unit = cf.unit || bf.unit;
      const changed = String(bf.value) !== String(cf.value);
      let flag = null;
      let pc = null;
      if (changed && unit === '£') {
        pc = pctChange(bf.value, cf.value);
        if (pc !== null && Math.abs(pc) >= thresholds.yoyVariancePercent) flag = Math.abs(pc) >= thresholds.yoyRedPercent ? 'red' : 'amber';
      } else if (changed && unit === 't') {
        pc = pctChange(bf.value, cf.value);
        if (pc !== null && Math.abs(pc) >= thresholds.yoyVariancePercent) flag = 'amber';
      } else if (changed && (ACTIVITY_FIELDS.indexOf(name) !== -1 || name === 'Registration type')) {
        flag = 'amber';
      }
      return {
        label: name, sublabel: null, cells: cells,
        base: fmtValue(bf.value, bf.unit), current: fmtValue(cf.value, cf.unit),
        change: (unit === '£' || unit === 't') && changed ? changeLabel(bf.value, cf.value) : (changed ? 'Changed' : '—'),
        changeNum: pc, status: changed ? 'changed' : 'unchanged', flag: flag
      };
    });
    result.baseLabel = 'Registration ' + subs[firstIdx].year;
    result.currentLabel = 'Registration ' + subs[lastIdx].year;
    result.issues = registrationIssues(result.diffRows, result.baseLabel, result.currentLabel);
  }

  decorate(result);
  return result;
}

module.exports = {
  TAG: TAG,
  listSubmissions: listSubmissions,
  getSingleViewHistory: getSingleViewHistory,
  buildSelectedComparison: buildSelectedComparison,
  getProducer: getProducer,
  getSubmission: getSubmission,
  hasComparison: hasComparison,
  currentSubmission: currentSubmission,
  resolve: resolve,
  listProducers: listProducers,
  searchProducers: searchProducers,
  getProducerView: getProducerView,
  getProducerCompareDefaults: getProducerCompareDefaults,
  getCompareOptions: getCompareOptions,
  yearsAvailable: yearsAvailable,
  buildComparison: buildComparison,
  // The provisional flag thresholds, for a page that shows them.
  thresholds: function () { return load().thresholds; }
};
