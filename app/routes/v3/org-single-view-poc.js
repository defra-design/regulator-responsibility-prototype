// ============================================
// ORGANISATION SINGLE VIEW — PROOF OF CONCEPT
// ============================================
// Self-contained proof of concept for the redesigned organisation single view.
// ISOLATED: own route, own views folder (views/v3/caseworking/producer-view/version-2/), and
// own mock data file (data/org-single-view-poc.json). It does NOT read or
// modify any shared dataset or the existing org-single-view.
//
// Two-level model (agreed 10 June 2026):
//   Level 1 — Overview: "Things to action" (dynamic task list) + "Activity"
//             (static, information-only timeline).
//   Level 2 — Process tabs: full history, year-on-year comparison, data flags.
//
// URL: /v3/caseworking/producer-view/version-2?section=overview|registration|packaging|approved-persons|certificate
// ============================================

const path = require('path');
const fs = require('fs');
const { getVersion } = require('../../utils/route-utils');

const DATA_PATH = path.join(__dirname, '../../data/org-single-view-poc.json');

// Map a tone keyword to a GOV.UK tag colour class.
const TAG_CLASS = {
  green: 'govuk-tag--green',
  amber: 'govuk-tag--yellow',
  red: 'govuk-tag--red',
  blue: 'govuk-tag--blue',
  grey: 'govuk-tag--grey'
};

function loadPoc () {
  return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
}

// ---------------------------------------------------------------------------
// Session state (prototype only). Decisions, notes and timeline events made in
// the demo live in the Prototype Kit session, so the loop — task → review →
// decide → record — persists across pages and resets with "Clear data".
// ---------------------------------------------------------------------------
const SK = {
  decisions: 'osv-poc-decisions', // { 'reg-2026': {…}, 'pkg-<ref>': {…}, 'ap-<id>': {…} }
  notes: 'osv-poc-notes',         // { '<contextKey>': [ { date, author, text } ] }
  events: 'osv-poc-events',       // session entries prepended to the activity log
  flash: 'osv-poc-flash',         // one-shot success banner (check → display → clear)
  errors: 'osv-poc-errors',       // one-shot validation errors for a review page
  removals: 'osv-poc-removals',   // [ '<person name>' ] people removed this session
  nominateDraft: 'osv-poc-nominate-draft', // in-progress nomination before check answers
  nomination: 'osv-poc-nomination'         // confirmed new nominee awaiting verification
};

function sessionData (req) {
  req.session.data = req.session.data || {};
  return req.session.data;
}

function getDecisions (req) { return sessionData(req)[SK.decisions] || {}; }

function recordDecision (req, key, decision) {
  const all = sessionData(req)[SK.decisions] || {};
  all[key] = decision;
  sessionData(req)[SK.decisions] = all;
}

function getNotes (req, key) { return (sessionData(req)[SK.notes] || {})[key] || []; }

function addNote (req, key, note) {
  const all = sessionData(req)[SK.notes] || {};
  all[key] = (all[key] || []).concat([note]);
  sessionData(req)[SK.notes] = all;
}

function getEvents (req) { return sessionData(req)[SK.events] || []; }

function addEvent (req, event) {
  const events = getEvents(req);
  events.unshift(event);
  sessionData(req)[SK.events] = events;
}

// Approved-person changes made this session (remove and nominate journeys).
function getRemovals (req) { return sessionData(req)[SK.removals] || []; }

function addRemoval (req, name) {
  const all = getRemovals(req);
  if (all.indexOf(name) === -1) all.push(name);
  sessionData(req)[SK.removals] = all;
}

function getDraft (req) { return sessionData(req)[SK.nominateDraft] || null; }
function setDraft (req, draft) { sessionData(req)[SK.nominateDraft] = draft; }
function clearDraft (req) { delete sessionData(req)[SK.nominateDraft]; }

function getNomination (req) { return sessionData(req)[SK.nomination] || null; }
function setNomination (req, nomination) { sessionData(req)[SK.nomination] = nomination; }

// Flash and errors are one-shot: the GET reads and clears them. The flash is a
// data object (key + params) — the markup lives in includes/flash-banner.njk.
function setFlash (req, flash) { sessionData(req)[SK.flash] = flash; }
function setErrors (req, key, list, fields) { sessionData(req)[SK.errors] = { key: key, list: list, fields: fields }; }

function takeFlash (req) {
  const f = sessionData(req)[SK.flash] || null;
  delete sessionData(req)[SK.flash];
  return f;
}

function takeErrors (req) {
  const e = sessionData(req)[SK.errors] || null;
  delete sessionData(req)[SK.errors];
  return e;
}

// ---------------------------------------------------------------------------
// Apply session decisions to the mock data, so every panel — matrix, history,
// people, tasks, header facts, timeline — reflects what the caseworker has
// done this session.
// ---------------------------------------------------------------------------
function applyRegDecisions (data, decisions, user, dateLabel) {
  data.registration.history.forEach(function (h) {
    const d = decisions['reg-' + h.year];
    if (!d) return;
    h.status = d.decision === 'grant' ? 'Granted' : 'Rejected';
    h.actioned = dateLabel;
    h.actionedBy = user;
    if (d.decision === 'grant') {
      h.files.org = 'Accepted';
      h.files.packaging = 'Accepted';
    }
    h.comments = (h.comments || []).concat([{
      date: dateLabel,
      author: user,
      text: d.decision === 'grant'
        ? 'Registration granted.'
        : 'Registration rejected. Reason sent to the organisation: ' + d.reason
    }]);
  });
}

function applyPackagingDecisions (data, decisions, user, dateLabel) {
  data.packagingData.history.forEach(function (s) {
    const d = decisions['pkg-' + s.ref];
    if (!d) return;
    s.status = d.decision === 'accept' ? 'Accepted' : 'Rejected';
    s.actioned = dateLabel;
    s.actionedBy = user;
  });
}

function applyApDecision (data, decisions, user, dateLabel) {
  const change = data.approvedPersons.pendingChange;
  if (!change) return;
  const d = decisions['ap-' + change.id];
  if (!d) return;
  change.decided = d.decision;
  change.decidedBy = user;
  change.decidedOn = dateLabel;

  const nominee = data.approvedPersons.people.find(function (p) { return p.name === change.nominee; });
  const outgoing = data.approvedPersons.people.find(function (p) { return p.name === change.replaces; });

  if (d.decision === 'accept') {
    if (nominee) { nominee.status = 'Accepted'; nominee.since = dateLabel; }
    if (outgoing) { outgoing.status = 'Removed'; }
    // The header facts follow the change: the nominee is now the approved person.
    data.org.contactName = change.nominee;
    if (nominee && nominee.email) data.org.email = nominee.email;
    if (nominee && nominee.telephone) data.org.telephone = nominee.telephone;
    data.approvedPersons.changes.unshift({
      date: dateLabel,
      change: 'Change accepted — ' + change.nominee + ' replaces ' + change.replaces + ' as approved person.'
    });
  } else {
    if (nominee) nominee.status = 'Rejected';
    data.approvedPersons.changes.unshift({
      date: dateLabel,
      change: 'Change rejected — ' + change.replaces + ' remains the approved person.'
    });
  }
}

// Reflect this session's remove and nominate journeys in the people list and
// the change history, so the approved-persons tab shows what the caseworker did.
function applyPeopleChanges (data, removals, nomination, dateLabel) {
  removals.forEach(function (name) {
    const person = data.approvedPersons.people.find(function (p) { return p.name === name; });
    if (person && person.status !== 'Removed') {
      person.status = 'Removed';
      data.approvedPersons.changes.unshift({
        date: dateLabel,
        change: name + ' removed as ' + (person.type || 'approved person').toLowerCase() + '.'
      });
    }
  });

  if (nomination && !data.approvedPersons.people.find(function (p) { return p.name === nomination.name; })) {
    data.approvedPersons.people.push({
      name: nomination.name,
      type: 'Approved person',
      role: nomination.role,
      status: 'Awaiting verification',
      since: '—',
      email: nomination.email,
      telephone: nomination.telephone
    });
    data.approvedPersons.changes.unshift({
      date: dateLabel,
      change: nomination.name + ' nominated as approved person — awaiting verification.'
    });
  }
}

function formatTonnes (v) {
  return v.toLocaleString('en-GB') + ' t';
}

function formatMoney (v) {
  return '£' + (v / 1000000).toFixed(1) + 'm';
}

// Build the year-on-year packaging comparison rows with a ±20% flag.
// Suppress flags below a 10-tonne absolute change so tiny materials don't
// trip on a meaningless few tonnes.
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

// Build the PRN purchase monitor rows, judging each material against the
// pace expected for the time of year (~50% at the half-year demo date).
function buildPrnRows (prn) {
  return prn.materials.map(function (m) {
    const pct = m.obligation ? (m.acquired / m.obligation) * 100 : 0;
    let status;
    if (pct >= 60) {
      status = { label: 'On track', tagClass: TAG_CLASS.green };
    } else if (pct >= 50) {
      status = { label: 'Slightly behind', tagClass: TAG_CLASS.amber };
    } else {
      status = { label: 'Behind', tagClass: TAG_CLASS.red };
    }
    return {
      material: m.material,
      obligation: formatTonnes(m.obligation),
      acquired: formatTonnes(m.acquired) + ' (' + Math.round(pct) + '%)',
      status: status
    };
  });
}

// Tag tone for a Things-to-action task type.
function taskTag (type) {
  if (type === 'review') return { label: 'Review', tagClass: TAG_CLASS.blue };
  if (type === 'support') return { label: 'Support', tagClass: TAG_CLASS.amber };
  if (type === 'contact') return { label: 'Contact', tagClass: TAG_CLASS.amber };
  return { label: 'Action', tagClass: TAG_CLASS.grey };
}

// Which process tab a task's "Review" action opens.
const PROCESS_SECTION = {
  'packaging-data': 'packaging',
  'approved-persons': 'approved-persons',
  'certificate': 'certificate',
  'registration': 'registration'
};

// Where each process's pending work can be actioned. Deep links land on the
// live review page (the place a decision can actually be recorded), falling
// back to the process tab when nothing is pending.
function buildDeepLinks (data, base) {
  const links = {};
  Object.keys(PROCESS_SECTION).forEach(function (p) {
    links[p] = base + '?section=' + PROCESS_SECTION[p];
  });

  const pendingPkg = data.packagingData.history.find(function (s) { return s.status.indexOf('awaiting review') !== -1; });
  if (pendingPkg) links['packaging-data'] = base + '?section=packaging&review=' + pendingPkg.ref;

  const change = data.approvedPersons.pendingChange;
  if (change && !change.decided) links['approved-persons'] = base + '?section=approved-persons&review=' + change.id;

  const pendingReg = data.registration.history.find(function (h) { return h.status === 'Pending review'; });
  if (pendingReg) links.registration = base + '?section=registration&submission=' + pendingReg.year;

  return links;
}

// Turn a task's action keys into ready-to-render { label, href } links.
// "Review" goes to the place the task can be completed; "Add note" goes to the
// notes block on the same page.
function buildActionLinks (task, deepLinks, base) {
  const reviewHref = deepLinks[task.process] || (base + '?section=overview');
  return (task.actions || []).map(function (a) {
    switch (a) {
      case 'review': return { label: 'Review', href: reviewHref };
      case 'note': return { label: 'Add note', href: reviewHref + '#notes' };
      case 'contact': return { label: 'Contact producer', href: base + '?action=contact-producer' };
      case 'outreach': return { label: 'Record outreach', href: base + '?action=record-outreach' };
      case 'support': return { label: 'Flag for support', href: base + '?action=flag-for-support' };
      default: return { label: a, href: '#' };
    }
  });
}

// A review-type task is complete once its process has nothing left pending —
// decisions made this session resolve their task. Support/monitoring tasks
// stay open (closing them is a future outreach pattern, not built here).
function taskStillOpen (task, data) {
  if (task.type !== 'review') return true;
  if (task.process === 'packaging-data') {
    return data.packagingData.history.some(function (s) { return s.status.indexOf('awaiting review') !== -1; });
  }
  if (task.process === 'approved-persons') {
    const change = data.approvedPersons.pendingChange;
    return !!(change && !change.decided);
  }
  if (task.process === 'registration') {
    return data.registration.history.some(function (h) { return h.status === 'Pending review'; });
  }
  return true;
}

// ---------------------------------------------------------------------------
// Risk and compliance signals. Each signal is derived from the producer's
// data — automated file checks, historical comparison, deadlines, behaviour —
// and carries its evidence and a link to where the caseworker can verify it.
// Red ("Investigate") needs looking at now; amber ("Check") informs a review.
// No scores: every flag states what was noticed and why, so the reasoning is
// always visible to the caseworker.
// ---------------------------------------------------------------------------
function parseUkDate (s) {
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function monthsBetween (a, b) {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
}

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

// Map a registration / file / payment status to a GOV.UK tag colour.
const REG_STATUS_TAG = {
  'Pending review': 'govuk-tag--blue',
  'Granted': 'govuk-tag--green',
  'Rejected': 'govuk-tag--red',
  'Submitted': 'govuk-tag--blue',
  'Accepted': 'govuk-tag--green',
  'Paid': 'govuk-tag--green'
};

function regTag (status) {
  return REG_STATUS_TAG[status] || 'govuk-tag--grey';
}

function feeToNumber (fee) {
  return Number(String(fee).replace(/[^0-9.]/g, ''));
}

// The three files that make up a registration submission. Packaging data is a
// separate process surfaced here for convenience; its year-on-year comparison
// lives in the Packaging data tab, not here.
const REG_FILE_TYPES = [
  { key: 'org', label: 'Organisation details' },
  { key: 'packaging', label: 'Packaging data' },
  { key: 'payment', label: 'Registration fee' }
];

// Build the files-by-year matrix: a column per year (with overall status), a
// row per file type. History is newest-first.
function buildRegMatrix (history, version) {
  const base = '/' + version + '/caseworking/producer-view/version-2';
  const years = history.map(function (h) {
    return {
      year: h.year,
      status: h.status,
      statusTag: regTag(h.status),
      isPending: h.status === 'Pending review',
      href: base + '?section=registration&submission=' + h.year
    };
  });

  const rows = REG_FILE_TYPES.map(function (ft) {
    return {
      label: ft.label,
      key: ft.key,
      cells: history.map(function (h) {
        if (ft.key === 'payment') {
          return { fee: h.fee, status: h.payment.status, statusTag: regTag(h.payment.status) };
        }
        const st = h.files[ft.key];
        return { status: st, statusTag: regTag(st) };
      })
    };
  });

  return { years: years, rows: rows };
}

// Compare the organisation-details file across years, flagging any field that
// changed from the preceding (older) year. History is newest-first.
function buildOrgCompare (history) {
  const fields = [
    { key: 'registeredAddress', label: 'Registered address' },
    { key: 'approvedPerson', label: 'Approved person' },
    { key: 'companyNumber', label: 'Companies House' },
    { key: 'businessType', label: 'Business type' }
  ];
  return fields.map(function (f) {
    return {
      field: f.label,
      values: history.map(function (h, i) {
        const older = history[i + 1];
        const changed = older ? (h.orgFile[f.key] !== older.orgFile[f.key]) : false;
        return { year: h.year, value: h.orgFile[f.key], changed: changed };
      })
    };
  });
}

// Compare the registration fee across years, with the change on the preceding
// (older) year. History is newest-first.
function buildFeeCompare (history) {
  return history.map(function (h, i) {
    const older = history[i + 1];
    let change = '—';
    if (older) {
      const a = feeToNumber(older.fee);
      const b = feeToNumber(h.fee);
      if (a) {
        const pct = ((b - a) / a) * 100;
        change = (pct > 0 ? '+' : '−') + Math.abs(pct).toFixed(1) + '%';
      }
    }
    return { year: h.year, fee: h.fee, change: change };
  });
}

// Shape a single year's submission for the detail page (summary cards, the
// three files as a task list, and any comments).
function buildRegSubmission (history, year) {
  const h = history.find(function (x) { return x.year === year; });
  if (!h) return null;
  return {
    year: h.year,
    submitted: h.submitted,
    submittedBy: h.submittedBy,
    actioned: h.actioned,
    actionedBy: h.actionedBy,
    status: h.status,
    statusTag: regTag(h.status),
    isPending: h.status === 'Pending review',
    fee: h.fee,
    payment: h.payment,
    comments: h.comments || [],
    files: [
      { label: 'Organisation details', type: 'org', status: h.files.org, statusTag: regTag(h.files.org) },
      { label: 'Packaging data', type: 'packaging', status: h.files.packaging, statusTag: regTag(h.files.packaging) },
      { label: 'Registration fee', type: 'payment', status: h.files.payment, statusTag: regTag(h.files.payment) }
    ]
  };
}

// Shape a packaging submission for its review page: what changed against the
// superseded upload, the automated file checks, and the decision state.
function buildPkgReview (data, ref, notes) {
  const s = data.packagingData.history.find(function (x) { return x.ref === ref; });
  if (!s) return null;
  return {
    ref: s.ref,
    period: s.period,
    submitted: s.submitted,
    resubmitted: s.resubmitted,
    due: s.due,
    submittedBy: s.submittedBy,
    actioned: s.actioned,
    actionedBy: s.actionedBy,
    status: s.status,
    isPending: s.status.indexOf('awaiting review') !== -1,
    supersedes: s.supersedes,
    supersededBy: s.supersededBy,
    changes: s.changes || [],
    fileChecks: s.fileChecks || [],
    notes: notes
  };
}

// Shape the pending change of approved person for its review page.
function buildApReview (data, id, notes) {
  const change = data.approvedPersons.pendingChange;
  if (!change || change.id !== id) return null;
  const nominee = data.approvedPersons.people.find(function (p) { return p.name === change.nominee; }) || {};
  let status = 'Awaiting verification';
  if (change.decided === 'accept') status = 'Accepted';
  if (change.decided === 'reject') status = 'Rejected';
  return {
    id: change.id,
    submitted: change.submitted,
    submittedBy: change.submittedBy,
    nominee: change.nominee,
    replaces: change.replaces,
    role: nominee.role,
    email: nominee.email,
    telephone: nominee.telephone,
    status: status,
    isPending: !change.decided,
    decided: change.decided,
    decidedBy: change.decidedBy,
    decidedOn: change.decidedOn,
    notes: notes
  };
}

// Shape a person for the remove confirm page. Only people currently on the
// account (status Accepted) can be removed.
function buildApRemove (data, index) {
  const i = parseInt(index, 10);
  const person = data.approvedPersons.people[i];
  if (!person || person.status !== 'Accepted') return null;
  return {
    index: i,
    name: person.name,
    type: person.type,
    role: person.role,
    isApprovedPerson: person.type === 'Approved person'
  };
}

// Existing account members who could be nominated (currently on the account).
function buildExistingMembers (data) {
  return data.approvedPersons.people
    .filter(function (p) { return p.status === 'Accepted'; })
    .map(function (p) { return { name: p.name, role: p.role, type: p.type }; });
}

const SECTIONS = ['overview', 'registration', 'packaging', 'approved-persons', 'certificate'];

// Lightweight placeholder destinations for actions not yet built as journeys.
// Reached via ?action=; the page copy is bracketed pending content design.
const ACTION_LABELS = {
  'contact-producer': 'Contact producer',
  'record-outreach': 'Record outreach',
  'flag-for-support': 'Flag for support',
  'open-file': 'Open file'
};

// Where a placeholder's back link returns to. File links carry a ?from= so they
// return to the submission they were opened from; task actions return to the
// overview.
function placeholderBack (from, base) {
  let m = /^registration-(\d{4})$/.exec(from || '');
  if (m) return base + '?section=registration&submission=' + m[1];
  m = /^packaging-(.+)$/.exec(from || '');
  if (m) return base + '?section=packaging&review=' + m[1];
  return base + '?section=overview';
}

// A submitted file's detail page (?file=KEY): metadata plus the data the file
// holds, rendered inline. Keys: reg-<year>-(org|packaging|payment), pkg-<ref>.
// Download is a placeholder — there are no real files in the prototype.
function buildFileDetail (data, key, base) {
  let m = /^reg-(\d{4})-(org|packaging|payment)$/.exec(key || '');
  if (m) {
    const year = m[1];
    const type = m[2];
    const h = data.registration.history.find(function (x) { return x.year === year; });
    if (!h) return null;
    const back = base + '?section=registration&submission=' + year;
    const download = base + '?action=open-file&from=registration-' + year;
    const meta = [
      { key: { text: 'Uploaded' }, value: { text: h.submitted } },
      { key: { text: 'Uploaded by' }, value: { text: h.submittedBy } }
    ];
    if (type === 'org') {
      return {
        title: 'Organisation details', subtitle: year + ' registration', back: back, download: download,
        meta: meta.concat([
          { key: { text: 'File type' }, value: { text: 'CSV' } },
          { key: { text: 'Size' }, value: { text: '14 KB' } },
          { key: { text: 'Status' }, value: { text: h.files.org } }
        ]),
        contentHeading: 'What the file contains',
        contentRows: [
          { key: { text: 'Registered address' }, value: { text: h.orgFile.registeredAddress } },
          { key: { text: 'Approved person' }, value: { text: h.orgFile.approvedPerson } },
          { key: { text: 'Companies House' }, value: { text: h.orgFile.companyNumber } },
          { key: { text: 'Business type' }, value: { text: h.orgFile.businessType } }
        ]
      };
    }
    if (type === 'payment') {
      return {
        title: 'Registration fee', subtitle: year + ' registration', back: back, download: download,
        meta: meta.concat([
          { key: { text: 'File type' }, value: { text: 'PDF' } },
          { key: { text: 'Size' }, value: { text: '48 KB' } },
          { key: { text: 'Status' }, value: { text: h.files.payment } }
        ]),
        contentHeading: 'What the file contains',
        contentRows: [
          { key: { text: 'Amount' }, value: { text: h.payment.amount } },
          { key: { text: 'Payment received' }, value: { text: h.payment.received } },
          { key: { text: 'Method' }, value: { text: h.payment.method } },
          { key: { text: 'Reference' }, value: { text: h.payment.reference } }
        ]
      };
    }
    return {
      title: 'Packaging data', subtitle: year + ' registration', back: back, download: download,
      meta: meta.concat([
        { key: { text: 'File type' }, value: { text: 'CSV' } },
        { key: { text: 'Size' }, value: { text: '32 KB' } },
        { key: { text: 'Status' }, value: { text: h.files.packaging } }
      ]),
      contentNote: 'The packaging figures for ' + year + ' are managed in the packaging data process.',
      contentLink: { href: base + '?section=packaging', text: 'View packaging data' }
    };
  }

  m = /^pkg-(.+)$/.exec(key || '');
  if (m) {
    const ref = m[1];
    const s = data.packagingData.history.find(function (x) { return x.ref === ref; });
    if (!s) return null;
    const detail = {
      title: 'Packaging data file', subtitle: s.period,
      back: base + '?section=packaging&review=' + ref,
      download: base + '?action=open-file&from=packaging-' + ref,
      meta: [
        { key: { text: 'Uploaded' }, value: { text: s.resubmitted || s.submitted } },
        { key: { text: 'Uploaded by' }, value: { text: s.submittedBy } },
        { key: { text: 'File type' }, value: { text: 'CSV' } },
        { key: { text: 'Size' }, value: { text: '32 KB' } },
        { key: { text: 'Reference' }, value: { text: ref } },
        { key: { text: 'Status' }, value: { text: s.status } }
      ]
    };
    if (s.changes && s.changes.length) {
      detail.contentHeading = 'Reported figures';
      detail.contentRows = s.changes.map(function (c) { return { key: { text: c.figure }, value: { text: c.resubmitted } }; });
    } else {
      detail.contentNote = 'The packaging data tab summarises the figures for this submission.';
      detail.contentLink = { href: base + '?section=packaging', text: 'View packaging data' };
    }
    return detail;
  }

  return null;
}

function registerOrgSingleViewPocRoutes (router) {
  router.get('/caseworking/producer-view/version-2', function (req, res) {
    const version = getVersion(req);
    const base = '/' + version + '/caseworking/producer-view/version-2';
    const data = loadPoc();
    const section = SECTIONS.indexOf(req.query.section) !== -1 ? req.query.section : 'overview';

    // Placeholder pages for actions not yet built (?action=). When set, the
    // template renders the placeholder instead of a section.
    const actionPlaceholder = ACTION_LABELS[req.query.action]
      ? { title: ACTION_LABELS[req.query.action], back: placeholderBack(req.query.from, base) }
      : null;

    // Reflect this session's decisions everywhere before building the view.
    const decisions = getDecisions(req);
    applyRegDecisions(data, decisions, data.signedInUser, data.demoDateLabel);
    applyPackagingDecisions(data, decisions, data.signedInUser, data.demoDateLabel);
    applyApDecision(data, decisions, data.signedInUser, data.demoDateLabel);
    applyPeopleChanges(data, getRemovals(req), getNomination(req), data.demoDateLabel);

    // A submitted file's detail page (?file=), reflecting any session decisions.
    const fileDetail = req.query.file ? buildFileDetail(data, req.query.file, base) : null;

    // Tasks: drop anything completed this session, derive a task for any
    // registration still awaiting a decision, and deep-link every action to
    // the page where it can actually be done.
    const deepLinks = buildDeepLinks(data, base);
    const openTasks = data.tasks.filter(function (t) { return taskStillOpen(t, data); });
    data.registration.history.filter(function (h) { return h.status === 'Pending review'; }).forEach(function (h) {
      openTasks.unshift({
        id: 'task-reg-' + h.year,
        type: 'review',
        title: 'Review the ' + h.year + ' registration submission',
        reason: 'Submitted ' + h.submitted + ' — awaiting a decision',
        process: 'registration',
        actions: ['review', 'note']
      });
    });
    const tasks = openTasks.map(function (t) {
      return Object.assign({}, t, { tag: taskTag(t.type), actionLinks: buildActionLinks(t, deepLinks, base) });
    });

    // Registration: matrix of files by year, the org/fee comparisons, and —
    // when a year is selected via ?submission= — that submission's detail.
    const regMatrix = buildRegMatrix(data.registration.history, version);
    const regSubmission = req.query.submission
      ? buildRegSubmission(data.registration.history, req.query.submission)
      : null;
    if (regSubmission) {
      regSubmission.comments = regSubmission.comments.concat(getNotes(req, 'reg-' + regSubmission.year));
    }

    // Query a registration submission (?query=1) — a secondary action that asks
    // the organisation something without granting or rejecting.
    const regQuery = (section === 'registration' && req.query.query && regSubmission)
      ? { year: regSubmission.year, back: base + '?section=registration&submission=' + regSubmission.year }
      : null;

    // Packaging and approved-persons review pages (?review=).
    const compareRows = buildCompareRows(data.packagingData.compare);
    const pkgReview = (section === 'packaging' && req.query.review)
      ? buildPkgReview(data, req.query.review, getNotes(req, 'pkg-' + req.query.review))
      : null;
    const apReview = (section === 'approved-persons' && req.query.review)
      ? buildApReview(data, req.query.review, getNotes(req, 'ap-' + req.query.review))
      : null;

    // Remove and nominate journeys on the approved-persons tab.
    const apRemove = (section === 'approved-persons' && req.query.remove !== undefined)
      ? buildApRemove(data, req.query.remove)
      : null;
    let apNominate = null;
    if (section === 'approved-persons' && req.query.nominate) {
      const step = req.query.nominate === 'check' ? 'check' : 'who';
      apNominate = {
        step: step,
        members: buildExistingMembers(data),
        draft: getDraft(req)
      };
    }

    // Banners for work waiting in a tab.
    const pkgPendingRec = data.packagingData.history.find(function (s) { return s.status.indexOf('awaiting review') !== -1; });
    const apChange = data.approvedPersons.pendingChange;

    res.render(version + '/caseworking/producer-view/version-2/index', {
      version: version,
      activeSection: section,
      actionPlaceholder: actionPlaceholder,
      fileDetail: fileDetail,
      org: data.org,
      demoDateLabel: data.demoDateLabel,
      currentComplianceYear: data.currentComplianceYear,
      signedInUser: data.signedInUser,
      tasks: tasks,
      activity: getEvents(req).concat(data.activity),
      signals: buildSignals(data, compareRows, base),
      pocFlash: takeFlash(req),
      pocErrors: takeErrors(req),
      registration: data.registration,
      regMatrix: regMatrix,
      regPending: regMatrix.years.find(function (y) { return y.isPending; }) || null,
      orgCompareRows: buildOrgCompare(data.registration.history),
      feeCompareRows: buildFeeCompare(data.registration.history),
      regSubmission: regSubmission,
      regQuery: regQuery,
      packagingHistory: data.packagingData.history,
      compareRows: compareRows,
      compareMeta: { previousYear: data.packagingData.compare.previousYear, currentYear: data.packagingData.compare.currentYear },
      pkgReview: pkgReview,
      pkgPending: pkgPendingRec ? { period: pkgPendingRec.period, href: base + '?section=packaging&review=' + pkgPendingRec.ref } : null,
      apReview: apReview,
      apRemove: apRemove,
      apNominate: apNominate,
      apPending: (apChange && !apChange.decided) ? { href: base + '?section=approved-persons&review=' + apChange.id } : null,
      prn: data.prnPurchase,
      prnRows: buildPrnRows(data.prnPurchase),
      approvedPersons: data.approvedPersons,
      certificate: data.certificate,
      certNotes: getNotes(req, 'certificate')
    });
  });

  // -------------------------------------------------------------------------
  // Decisions. Each handler validates, records the decision in the session,
  // appends a timeline event, sets a one-shot success banner and redirects
  // back to the page the decision was made on (PRG).
  // -------------------------------------------------------------------------
  router.post('/caseworking/producer-view/version-2/registration-decision', function (req, res) {
    const version = getVersion(req);
    const base = '/' + version + '/caseworking/producer-view/version-2';
    const data = loadPoc();
    const year = req.body['registration-year'];
    const decision = req.body['registration-decision'];
    const reason = (req.body['registration-reject-reason'] || '').trim();
    const backTo = base + '?section=registration&submission=' + year;

    if (!decision) {
      setErrors(req, 'reg-' + year,
        [{ text: 'Select whether to grant or reject this registration', href: '#registration-decision' }],
        { 'registration-decision': 'Select whether to grant or reject this registration' });
      return res.redirect(backTo);
    }
    if (decision === 'reject' && !reason) {
      setErrors(req, 'reg-' + year,
        [{ text: 'Enter the reason for rejecting this registration', href: '#registration-reject-reason' }],
        { 'registration-reject-reason': 'Enter the reason for rejecting this registration' });
      return res.redirect(backTo);
    }

    recordDecision(req, 'reg-' + year, { decision: decision, reason: reason });
    addEvent(req, {
      date: data.demoDateLabel,
      event: decision === 'grant'
        ? 'Registration ' + year + ' granted by ' + data.signedInUser + '.'
        : 'Registration ' + year + ' rejected by ' + data.signedInUser + ' — reason sent to the organisation.',
      section: 'registration',
      linkText: 'View registration'
    });
    setFlash(req, { key: decision === 'grant' ? 'registration-granted' : 'registration-rejected', year: year });
    res.redirect(backTo);
  });

  router.post('/caseworking/producer-view/version-2/packaging-decision', function (req, res) {
    const version = getVersion(req);
    const base = '/' + version + '/caseworking/producer-view/version-2';
    const data = loadPoc();
    const ref = req.body['packaging-ref'];
    const decision = req.body['packaging-decision'];
    const reason = (req.body['packaging-reject-reason'] || '').trim();
    const resubmission = req.body['packaging-resubmission'];
    const backTo = base + '?section=packaging&review=' + ref;
    const record = data.packagingData.history.find(function (s) { return s.ref === ref; });
    const period = record ? record.period : '';

    if (!decision) {
      setErrors(req, 'pkg-' + ref,
        [{ text: 'Select whether to accept or reject this submission', href: '#packaging-decision' }],
        { 'packaging-decision': 'Select whether to accept or reject this submission' });
      return res.redirect(backTo);
    }
    if (decision === 'reject') {
      const list = [];
      const fields = {};
      if (!reason) {
        list.push({ text: 'Enter the reason for rejecting this submission', href: '#packaging-reject-reason' });
        fields['packaging-reject-reason'] = 'Enter the reason for rejecting this submission';
      }
      if (!resubmission) {
        list.push({ text: 'Select whether you require a resubmission', href: '#packaging-resubmission' });
        fields['packaging-resubmission'] = 'Select whether you require a resubmission';
      }
      if (list.length > 0) {
        setErrors(req, 'pkg-' + ref, list, fields);
        return res.redirect(backTo);
      }
    }

    recordDecision(req, 'pkg-' + ref, { decision: decision, reason: reason, resubmission: resubmission });
    addEvent(req, {
      date: data.demoDateLabel,
      event: decision === 'accept'
        ? 'Packaging data ' + period + ' accepted by ' + data.signedInUser + '.'
        : 'Packaging data ' + period + ' rejected by ' + data.signedInUser + ' — reason sent to the organisation.' + (resubmission === 'yes' ? ' A resubmission is required.' : ''),
      section: 'packaging',
      linkText: 'View packaging data'
    });
    setFlash(req, { key: decision === 'accept' ? 'packaging-accepted' : 'packaging-rejected', period: period, resubmission: resubmission });
    res.redirect(backTo);
  });

  router.post('/caseworking/producer-view/version-2/ap-decision', function (req, res) {
    const version = getVersion(req);
    const base = '/' + version + '/caseworking/producer-view/version-2';
    const data = loadPoc();
    const id = req.body['ap-change-id'];
    const decision = req.body['ap-decision'];
    const reason = (req.body['ap-reject-reason'] || '').trim();
    const backTo = base + '?section=approved-persons&review=' + id;
    const change = data.approvedPersons.pendingChange || {};

    if (!decision) {
      setErrors(req, 'ap-' + id,
        [{ text: 'Select whether to accept or reject this change', href: '#ap-decision' }],
        { 'ap-decision': 'Select whether to accept or reject this change' });
      return res.redirect(backTo);
    }
    if (decision === 'reject' && !reason) {
      setErrors(req, 'ap-' + id,
        [{ text: 'Enter the reason for rejecting ' + change.nominee, href: '#ap-reject-reason' }],
        { 'ap-reject-reason': 'Enter the reason for rejecting ' + change.nominee });
      return res.redirect(backTo);
    }

    recordDecision(req, 'ap-' + id, { decision: decision, reason: reason });
    addEvent(req, {
      date: data.demoDateLabel,
      event: decision === 'accept'
        ? 'Change of approved person accepted by ' + data.signedInUser + ' — ' + change.nominee + ' replaces ' + change.replaces + '.'
        : 'Change of approved person rejected by ' + data.signedInUser + ' — ' + change.replaces + ' remains the approved person.',
      section: 'approved-persons',
      linkText: 'View approved persons'
    });
    setFlash(req, { key: decision === 'accept' ? 'ap-accepted' : 'ap-rejected', nominee: change.nominee, replaces: change.replaces });
    res.redirect(backTo);
  });

  // Remove an approved or delegated person. The confirm page carries the
  // consequence warnings; this records the removal and returns to the tab.
  router.post('/caseworking/producer-view/version-2/remove-person', function (req, res) {
    const version = getVersion(req);
    const base = '/' + version + '/caseworking/producer-view/version-2';
    const data = loadPoc();
    const name = (req.body['remove-person-name'] || '').trim();
    const backTo = base + '?section=approved-persons';
    if (!name) return res.redirect(backTo);

    addRemoval(req, name);
    addEvent(req, {
      date: data.demoDateLabel,
      event: name + ' removed as approved person by ' + data.signedInUser + '.',
      section: 'approved-persons',
      linkText: 'View approved persons'
    });
    setFlash(req, { key: 'person-removed', name: name });
    res.redirect(backTo);
  });

  // Nominate step 1: capture who the new approved person is, then go to the
  // check-answers page. The draft lives in the session until confirmed.
  router.post('/caseworking/producer-view/version-2/nominate-details', function (req, res) {
    const version = getVersion(req);
    const base = '/' + version + '/caseworking/producer-view/version-2';
    const data = loadPoc();
    const who = req.body['nominate-who'];
    const backTo = base + '?section=approved-persons&nominate=who';
    const list = [];
    const fields = {};
    let draft = null;

    if (who !== 'existing' && who !== 'new') {
      list.push({ text: 'Select who the new approved person is', href: '#nominate-who' });
      fields['nominate-who'] = 'Select who the new approved person is';
    } else if (who === 'existing') {
      const memberName = (req.body['nominate-existing-member'] || '').trim();
      if (!memberName) {
        list.push({ text: 'Select an existing account member', href: '#nominate-existing-member' });
        fields['nominate-existing-member'] = 'Select an existing account member';
      } else {
        const member = data.approvedPersons.people.find(function (p) { return p.name === memberName; }) || {};
        draft = { source: 'existing', name: memberName, role: member.role || '', email: member.email || '', telephone: member.telephone || '' };
      }
    } else if (who === 'new') {
      const name = (req.body['nominate-name'] || '').trim();
      const email = (req.body['nominate-email'] || '').trim();
      const role = (req.body['nominate-role'] || '').trim();
      if (!name) { list.push({ text: 'Enter the name of the new approved person', href: '#nominate-name' }); fields['nominate-name'] = 'Enter the name of the new approved person'; }
      if (!email) { list.push({ text: 'Enter an email address', href: '#nominate-email' }); fields['nominate-email'] = 'Enter an email address'; }
      if (!role) { list.push({ text: 'Enter their company role', href: '#nominate-role' }); fields['nominate-role'] = 'Enter their company role'; }
      if (list.length === 0) draft = { source: 'new', name: name, email: email, role: role, telephone: '' };
    }

    if (list.length > 0) {
      setErrors(req, 'nominate', list, fields);
      return res.redirect(backTo);
    }

    setDraft(req, draft);
    res.redirect(base + '?section=approved-persons&nominate=check');
  });

  // Nominate step 2: confirm the draft. This creates the nominee as awaiting
  // verification, so it comes back through the existing verification review.
  router.post('/caseworking/producer-view/version-2/nominate-confirm', function (req, res) {
    const version = getVersion(req);
    const base = '/' + version + '/caseworking/producer-view/version-2';
    const data = loadPoc();
    const draft = getDraft(req);
    if (!draft) return res.redirect(base + '?section=approved-persons&nominate=who');

    setNomination(req, draft);
    clearDraft(req);
    addEvent(req, {
      date: data.demoDateLabel,
      event: draft.name + ' nominated as approved person by ' + data.signedInUser + ' — awaiting verification.',
      section: 'approved-persons',
      linkText: 'View approved persons'
    });
    setFlash(req, { key: 'person-nominated', name: draft.name });
    res.redirect(base + '?section=approved-persons');
  });

  // Query a registration submission: record the question, notify by email
  // (prototype), and add it to the submission's comments and the timeline.
  router.post('/caseworking/producer-view/version-2/registration-query', function (req, res) {
    const version = getVersion(req);
    const base = '/' + version + '/caseworking/producer-view/version-2';
    const data = loadPoc();
    const year = req.body['registration-year'];
    const text = (req.body['registration-query'] || '').trim();
    const backTo = base + '?section=registration&submission=' + year;

    if (!text) {
      setErrors(req, 'reg-query-' + year,
        [{ text: 'Enter your question', href: '#registration-query' }],
        { 'registration-query': 'Enter your question' });
      return res.redirect(base + '?section=registration&submission=' + year + '&query=1');
    }

    addNote(req, 'reg-' + year, { date: data.demoDateLabel, author: data.signedInUser, text: 'Query sent to the organisation: ' + text });
    addEvent(req, {
      date: data.demoDateLabel,
      event: 'Query sent to the organisation about the ' + year + ' registration by ' + data.signedInUser + '.',
      section: 'registration',
      linkText: 'View registration'
    });
    setFlash(req, { key: 'registration-queried', year: year });
    res.redirect(backTo);
  });

  // Notes: append-only, kept per context (a submission, a change, the PRN
  // monitor) so the next caseworker sees them where they apply.
  router.post('/caseworking/producer-view/version-2/note', function (req, res) {
    const version = getVersion(req);
    const base = '/' + version + '/caseworking/producer-view/version-2';
    const data = loadPoc();
    const context = req.body['note-context'];
    const text = (req.body['note-text'] || '').trim();
    // Only return to pages within the POC.
    const returnQuery = String(req.body['note-return'] || '').indexOf('?') === 0 ? req.body['note-return'] : '';
    const backTo = base + returnQuery + '#notes';

    if (!text) {
      setErrors(req, 'note-' + context,
        [{ text: 'Enter a note', href: '#note-text' }],
        { 'note-text': 'Enter a note' });
      return res.redirect(backTo);
    }

    addNote(req, context, { date: data.demoDateLabel, author: data.signedInUser, text: text });
    res.redirect(backTo);
  });
}

module.exports = {
  registerOrgSingleViewPocRoutes: registerOrgSingleViewPocRoutes
};
