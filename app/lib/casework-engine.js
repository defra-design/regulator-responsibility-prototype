// ============================================
// CASEWORK SIGNAL ENGINE (scheme scale)
// ============================================
//
// Runs the org single view signal engine LIVE across every producer and all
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
    const floorOk = isMoney ? true : absChange >= 10;

    let flag = null;
    if (change !== null && Math.abs(change) >= 20 && floorOk) {
      const dir = change > 0 ? 'Up ' : 'Down ';
      flag = {
        label: dir + Math.abs(Math.round(change)) + '%',
        tagClass: Math.abs(change) >= 50 ? TAG_CLASS.red : TAG_CLASS.amber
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
    if (months >= 3) {
      signals.push({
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
// points OUT to the org single view for this producer — the engine never imports
// the target journey, it only builds the href string (verify links deep-link out).
// ---------------------------------------------------------------------------
function producerBase (producer) {
  // Deep-link OUT to the org single view POC for this producer. Keeps the
  // existing ?section=... shape the copied signals build. NEVER imports the
  // target route — this is a plain string.
  return '/v3/org-single-view-poc?org=' + producer.org.orgId;
}

function buildProducerSignals (producer) {
  // Inject the dataset-level demo date so the copied engine's date-based
  // signals compute the same way the single-producer engine did.
  const slice = Object.assign({}, producer, { demoDate: dataset.demoDate });
  const compareRows = buildCompareRows(producer.packagingData.compare);
  return buildSignals(slice, compareRows, producerBase(producer));
}

module.exports = {
  TAG_CLASS: TAG_CLASS,
  parseUkDate: parseUkDate,
  monthsBetween: monthsBetween,
  buildCompareRows: buildCompareRows,
  buildSignals: buildSignals,
  buildProducerSignals: buildProducerSignals
};
