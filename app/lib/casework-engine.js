// ============================================
// CASEWORK SIGNAL ENGINE (scheme scale)
// ============================================
//
// Runs the single producer view signal engine LIVE across every producer and all
// four submission processes (packaging data, registration, approved/delegated
// person, certificate of compliance). Derives the per-process risk signals,
// collapses them into a cross-process case model keyed <process>-<orgId>-<period>,
// and computes the auto-approvable (zero signals) vs flagged (one or more) split.
//
// All functions are pure — they read the static fixture and return computed
// results. No session access, no request objects, no async I/O. The route in
// casework.js does the session/persona work; this lib is just the analysis.
//
// ISOLATION (E2E-03 / D-11): the engine (TAG_CLASS, parseUkDate, monthsBetween,
// buildCompareRows, buildSignals) is COPIED verbatim from
// app/routes/v3/org-single-view-poc.js — NOT imported — so this lib never depends
// on a route, on CoC main, on CoC allocation, or on the per-process allocation
// tools. The Companies House mismatch is read SYNCHRONOUSLY from the data's
// `chMatch` flag (D-05) — the async Companies House / person-validation lib
// clients are never imported or called (that would force the whole engine
// async and reach outside the fixture).
//
// Data source: app/data/casework-poc.json (40-producer scheme fixture, plan 30-01).
//
// Exports: buildAllCases, getSplit, THRESHOLDS, buildSignals, buildCompareRows,
//          buildProducerSignals, TAG_CLASS, parseUkDate, monthsBetween
//
// ============================================

const dataset = require('../data/casework-poc.json');

// ---------------------------------------------------------------------------
// PROVISIONAL thresholds (D-09 / FLAG-04).
//
// EVERY value below is PROVISIONAL — awaiting sign-off. They are gathered into
// one config object so they are the single source of truth the engine reads
// (no magic numbers inline) and so a later UI (Phase 31) can show and change
// them. Do not hard-code these numbers anywhere else in this lib.
// ---------------------------------------------------------------------------
const THRESHOLDS = {
  yoyVariancePercent: 20, // ± year-on-year movement that flags packaging data (provisional)
  yoyAbsoluteFloorTonnes: 10, // suppress the YoY flag below this absolute change (provisional)
  yoyRedPercent: 50, // YoY movement at/above this is red, not amber (provisional)
  // PRN pace: a material is "behind" when the % acquired falls below the pace
  // expected for the time of year. The expected pace currently lives per-producer
  // as prnPurchase.expectedPacePercent (~50% at the half-year demo date); this
  // value documents the scheme-wide default and is the cutoff a UI would expose.
  prnExpectedPacePercent: 50, // PRN acquired % below the expected pace = behind (provisional)
  registrationMonthsWaiting: 3 // months a registration decision can be outstanding before flagging (provisional)
};

// Process tokens used in the case key <process>-<orgId>-<period> (D-06).
const PROCESS = {
  PACKAGING: 'packaging',
  REGISTRATION: 'registration',
  APPROVED_PERSON: 'approved-person',
  CERTIFICATE: 'certificate'
};

// Map a tone keyword to a GOV.UK tag colour class.
// COPIED VERBATIM from org-single-view-poc.js (note amber -> yellow).
const TAG_CLASS = {
  green: 'govuk-tag--green',
  amber: 'govuk-tag--yellow',
  red: 'govuk-tag--red',
  blue: 'govuk-tag--blue',
  grey: 'govuk-tag--grey'
};

// ---------------------------------------------------------------------------
// Date helpers — COPIED VERBATIM from org-single-view-poc.js (needed by the
// "submitted late" and "registration awaiting a decision" signals).
// ---------------------------------------------------------------------------
function parseUkDate (s) {
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function monthsBetween (a, b) {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
}

// ---------------------------------------------------------------------------
// Figure formatters — COPIED VERBATIM from org-single-view-poc.js (used by
// buildCompareRows to render the year-on-year comparison cells).
// ---------------------------------------------------------------------------
function formatTonnes (v) {
  return v.toLocaleString('en-GB') + ' t';
}

function formatMoney (v) {
  return '£' + (v / 1000000).toFixed(1) + 'm';
}

// ---------------------------------------------------------------------------
// Build the year-on-year packaging comparison rows with a ±20% flag.
// Suppress flags below a 10-tonne absolute change so tiny materials don't
// trip on a meaningless few tonnes.
// COPIED VERBATIM from org-single-view-poc.js (the ±20% / 10-tonne-floor /
// red-at-50% logic is preserved exactly). Already takes one producer's
// `compare` slice, so it is called once per producer.
// ---------------------------------------------------------------------------
function buildCompareRows (compare) {
  return compare.rows.map(function (r) {
    const isMoney = r.unit === '£';
    const change = r.previous ? ((r.current - r.previous) / r.previous) * 100 : null;
    const absChange = Math.abs(r.current - r.previous);
    const floorOk = isMoney ? true : absChange >= THRESHOLDS.yoyAbsoluteFloorTonnes;

    let flag = null;
    if (change !== null && Math.abs(change) >= THRESHOLDS.yoyVariancePercent && floorOk) {
      const dir = change > 0 ? 'Up ' : 'Down ';
      flag = {
        label: dir + Math.abs(Math.round(change)) + '%',
        tagClass: Math.abs(change) >= THRESHOLDS.yoyRedPercent ? TAG_CLASS.red : TAG_CLASS.amber
      };
    }

    return {
      figure: r.figure,
      previous: isMoney ? formatMoney(r.previous) : formatTonnes(r.previous),
      current: isMoney ? formatMoney(r.current) : formatTonnes(r.current),
      change: change === null ? '—' : (change > 0 ? '+' : '−') + Math.abs(change).toFixed(1) + '%',
      flag: flag
    };
  });
}

// ---------------------------------------------------------------------------
// Risk and compliance signals. Each signal is derived from the producer's
// data — automated file checks, historical comparison, deadlines, behaviour —
// and carries its evidence and a link to where the caseworker can verify it.
// Red ("Investigate") needs looking at now; amber ("Check") informs a review.
// No scores: every flag states what was noticed and why, so the reasoning is
// always visible to the caseworker.
//
// FLAG-02 / D-07 signal object contract — PRESERVED VERBATIM:
//   { severity: 'red'|'amber', title, detail, href, linkText }
//   then sorted red-first and decorated with
//   .tag = { label: 'Investigate'|'Check', tagClass }
//
// COPIED from org-single-view-poc.js then generalised: the original takes a
// single producer's slice + its compareRows + a deep-link base, so the new work
// is to call it once per producer (see buildProducerSignals). `data.demoDate`
// is injected onto each producer slice before this runs (see buildProducerSignals)
// so the late + registration-awaiting signals read the fixed demo date.
// ---------------------------------------------------------------------------
function buildSignals (data, compareRows, base) {
  const signals = [];
  const demoDate = parseUkDate(data.demoDate);

  // Submission errors: failed automated checks on anything awaiting review.
  data.packagingData.history.forEach(function (s) {
    if (s.status.indexOf('awaiting review') === -1 || !s.fileChecks) return;
    s.fileChecks.filter(function (c) { return c.outcome === 'Failed'; }).forEach(function (c) {
      signals.push({
        process: PROCESS.PACKAGING,
        severity: 'red',
        title: s.period + ' packaging data failed an automated check',
        detail: c.detail,
        href: base + '?section=packaging&review=' + s.ref,
        linkText: 'Review the submission'
      });
    });
  });

  // PRN purchases behind the pace expected for the time of year.
  const prn = data.prnPurchase;
  const behind = prn.materials.filter(function (m) {
    return m.obligation && (m.acquired / m.obligation) * 100 < prn.expectedPacePercent;
  });
  behind.forEach(function (m) {
    const pct = Math.round((m.acquired / m.obligation) * 100);
    signals.push({
      process: PROCESS.CERTIFICATE,
      severity: 'red',
      title: 'Behind on ' + m.material.toLowerCase() + ' PRN purchases for ' + prn.complianceYear,
      detail: pct + '% of the obligation acquired with about ' + prn.monthsLeft + ' months left.',
      href: base + '?section=certificate',
      linkText: 'View PRN monitor'
    });
  });

  // Historical comparison: sharp year-on-year movement in packaging figures.
  const flagged = compareRows.filter(function (r) { return r.flag; });
  if (flagged.length > 0) {
    const anyRed = flagged.some(function (r) { return r.flag.tagClass === TAG_CLASS.red; });
    const parts = flagged.map(function (r) { return r.figure + ' ' + r.flag.label.toLowerCase(); });
    signals.push({
      process: PROCESS.PACKAGING,
      severity: anyRed ? 'red' : 'amber',
      title: 'Sharp year-on-year movement in packaging data',
      detail: parts.join('; ') + ' (' + data.packagingData.compare.currentYear + ' compared with ' + data.packagingData.compare.previousYear + ').',
      href: base + '?section=packaging',
      linkText: 'View the comparison'
    });
  }

  // Behaviour: packaging data changed and resubmitted after first review.
  data.packagingData.history.forEach(function (s) {
    if (!s.supersedes || s.status.indexOf('awaiting review') === -1) return;
    signals.push({
      process: PROCESS.PACKAGING,
      severity: 'amber',
      title: s.period + ' packaging data changed after first review',
      detail: 'Resubmitted ' + (s.resubmitted || s.actioned) + ', superseding the upload of ' + s.submitted + '.',
      href: base + '?section=packaging&review=' + s.ref,
      linkText: 'Review the changes'
    });
  });

  // Timeliness: packaging data submitted after its deadline.
  data.packagingData.history.forEach(function (s) {
    if (s.status === 'Superseded' || !s.due) return;
    const sub = parseUkDate(s.submitted);
    const due = parseUkDate(s.due);
    if (sub && due && sub > due) {
      signals.push({
        process: PROCESS.PACKAGING,
        severity: 'amber',
        title: s.period + ' packaging data submitted late',
        detail: 'Submitted ' + s.submitted + ' — due by ' + s.due + '.',
        href: base + '?section=packaging',
        linkText: 'View the history'
      });
    }
  });

  // Compliance history: a previous certificate outcome of "not met".
  data.certificate.history.forEach(function (c) {
    if (c.outcome !== 'Not met') return;
    signals.push({
      process: PROCESS.CERTIFICATE,
      severity: 'amber',
      title: 'Recycling obligations not met in ' + c.year,
      detail: 'The ' + c.year + ' certificate of compliance recorded a not met outcome.',
      href: base + '?section=certificate',
      linkText: 'View certificate history'
    });
  });

  // Caseworking: a registration decision outstanding for months.
  data.registration.history.forEach(function (h) {
    if (h.status !== 'Pending review' || !demoDate) return;
    const sub = parseUkDate(h.submitted);
    if (!sub) return;
    const months = monthsBetween(sub, demoDate);
    if (months >= THRESHOLDS.registrationMonthsWaiting) {
      signals.push({
        process: PROCESS.REGISTRATION,
        severity: 'amber',
        title: h.year + ' registration awaiting a decision',
        detail: 'Submitted ' + h.submitted + ' — waiting ' + months + ' months.',
        href: base + '?section=registration&submission=' + h.year,
        linkText: 'Review the submission'
      });
    }
  });

  // NEW SIGNAL (D-05) — Companies House mismatch on a named approved/delegated
  // person. Read synchronously from the data's `chMatch` flag (false = mismatch);
  // the async Companies House / person-validation lib clients are never called.
  // Conceptual source for the wording: the existing person-validation red status =
  // "No matching name found among Companies House officers".
  data.approvedPersons.people.forEach(function (person) {
    if (person.chMatch !== false) return;
    signals.push({
      process: PROCESS.APPROVED_PERSON,
      severity: 'red',
      title: person.name + ' does not match Companies House records',
      detail: 'No matching name found among Companies House officers for the named ' + person.type.toLowerCase() + '.',
      href: base + '?section=approved-persons',
      linkText: 'Review the approved person'
    });
  });

  // Red first, then amber; tag each for rendering.
  signals.sort(function (a, b) {
    if (a.severity === b.severity) return 0;
    return a.severity === 'red' ? -1 : 1;
  });
  signals.forEach(function (s) {
    s.tag = s.severity === 'red'
      ? { label: 'Investigate', tagClass: TAG_CLASS.red }
      : { label: 'Check', tagClass: TAG_CLASS.amber };
  });
  return signals;
}

// ---------------------------------------------------------------------------
// Generalisation layer — run the copied engine over ONE producer.
//
// The copied engine reads `data.demoDate` (for the late / registration-awaiting
// signals) but the per-producer slices in casework-poc.json carry no demoDate —
// it lives at the top level of the dataset. So inject the dataset-level demoDate
// onto the slice before calling buildSignals (Wave 1 note). The deep-link `base`
// points OUT to the single producer view for this producer — the engine never imports
// the target journey, it only builds the href string (verify links deep-link out).
// ---------------------------------------------------------------------------
function producerBase (producer) {
  // Deep-link OUT to the single producer view POC for this producer. Keeps the
  // existing ?section=... shape the copied signals build. NEVER imports the
  // target route — this is a plain string.
  return '/v3/caseworking/producer-view/version-2?org=' + producer.org.orgId;
}

function buildProducerSignals (producer) {
  // Inject the dataset-level demo date so the copied engine's date-based
  // signals compute the same way the single-producer engine did.
  const slice = Object.assign({}, producer, { demoDate: dataset.demoDate });
  const compareRows = buildCompareRows(producer.packagingData.compare);
  return buildSignals(slice, compareRows, producerBase(producer));
}

// ---------------------------------------------------------------------------
// CASE MODEL (D-06) — the genuinely new Phase 30 logic on top of the copied
// engine. A case unit is one process's submission for one org in one period,
// keyed <process>-<orgId>-<period>. All signals for a (process, orgId, period)
// collapse into a SINGLE case item, so a producer can hold up to four cases.
//
// <period> token convention (D-06 — documented here, one per process):
//   packaging      => the packaging DATA YEAR being compared (compare.currentYear, e.g. "2025")
//   certificate    => the COMPLIANCE YEAR (dataset.currentComplianceYear / prnPurchase.complianceYear, e.g. "2026")
//   registration   => the most recent REGISTRATION YEAR on file (history[0].year, e.g. "2026")
//   approved-person => the APPLICATION PERIOD/YEAR (the current compliance year, e.g. "2026")
// ---------------------------------------------------------------------------
function periodFor (process, producer) {
  switch (process) {
    case PROCESS.PACKAGING:
      return (producer.packagingData.compare && producer.packagingData.compare.currentYear) || dataset.currentComplianceYear;
    case PROCESS.CERTIFICATE:
      return (producer.prnPurchase && producer.prnPurchase.complianceYear) || dataset.currentComplianceYear;
    case PROCESS.REGISTRATION:
      return (producer.registration.history[0] && producer.registration.history[0].year) || dataset.currentComplianceYear;
    case PROCESS.APPROVED_PERSON:
      return dataset.currentComplianceYear;
    default:
      return dataset.currentComplianceYear;
  }
}

// The four process units a producer always has, in a stable order. Each unit is
// auto-approvable if the engine found no signals for it, flagged otherwise.
const PROCESS_ORDER = [
  PROCESS.PACKAGING,
  PROCESS.REGISTRATION,
  PROCESS.APPROVED_PERSON,
  PROCESS.CERTIFICATE
];

// Build a single case item for one (process, orgId, period) unit.
function buildCaseItem (producer, process, unitSignals) {
  const period = periodFor(process, producer);
  const flagged = unitSignals.length > 0;
  const topSeverity = unitSignals.some(function (s) { return s.severity === 'red'; }) ? 'red' : (flagged ? 'amber' : null);
  return {
    key: process + '-' + producer.org.orgId + '-' + period,
    process: process,
    orgId: producer.org.orgId,
    orgName: producer.org.orgName,
    period: period,
    signals: unitSignals,
    flagged: flagged,
    severity: topSeverity,
    // Flagged cases are routed to the team lead (D-08). Data only — Phase 31
    // surfaces it. Auto-approvable units are not team-lead-bound.
    teamLeadBound: flagged
  };
}

// Build every case unit across the whole scheme: four per producer (one per
// process), with that process's signals collapsed into a single case item.
function buildAllCases () {
  const cases = [];
  dataset.producers.forEach(function (producer) {
    const signals = buildProducerSignals(producer);
    PROCESS_ORDER.forEach(function (process) {
      const unitSignals = signals.filter(function (s) { return s.process === process; });
      cases.push(buildCaseItem(producer, process, unitSignals));
    });
  });
  return cases;
}

// Auto-vs-flagged split (D-06), computed live over the case units: a unit with
// ZERO signals is auto-approvable; one or more is flagged. Deterministic — the
// engine runs over the static fixture, nothing is pre-baked.
function getSplit () {
  const cases = buildAllCases();
  const autoApprovable = cases.filter(function (c) { return !c.flagged; });
  const flagged = cases.filter(function (c) { return c.flagged; });
  return {
    autoApprovable: autoApprovable,
    flagged: flagged,
    counts: {
      total: cases.length,
      autoApprovable: autoApprovable.length,
      flagged: flagged.length
    }
  };
}

module.exports = {
  THRESHOLDS: THRESHOLDS,
  PROCESS: PROCESS,
  TAG_CLASS: TAG_CLASS,
  parseUkDate: parseUkDate,
  monthsBetween: monthsBetween,
  buildCompareRows: buildCompareRows,
  buildSignals: buildSignals,
  buildProducerSignals: buildProducerSignals,
  periodFor: periodFor,
  buildCaseItem: buildCaseItem,
  buildAllCases: buildAllCases,
  getSplit: getSplit
};
