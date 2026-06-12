// ============================================
// ORGANISATION SINGLE VIEW — PROOF OF CONCEPT
// ============================================
// Self-contained proof of concept for the redesigned organisation single view.
// ISOLATED: own route, own views folder (views/v3/org-single-view-poc/), and
// own mock data file (data/org-single-view-poc.json). It does NOT read or
// modify any shared dataset or the existing org-single-view.
//
// Two-level model (agreed 10 June 2026):
//   Level 1 — Overview: "Things to action" (dynamic task list) + "Activity"
//             (static, information-only timeline).
//   Level 2 — Process tabs: full history, year-on-year comparison, data flags.
//
// URL: /v3/org-single-view-poc?section=overview|registration|packaging|approved-persons|certificate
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

// Turn a task's action keys into ready-to-render { label, href } links.
function buildActionLinks (task, version) {
  const section = PROCESS_SECTION[task.process] || 'overview';
  const base = '/' + version + '/org-single-view-poc';
  return (task.actions || []).map(function (a) {
    switch (a) {
      case 'review': return { label: 'Review', href: base + '?section=' + section };
      case 'contact': return { label: 'Contact producer', href: '#' };
      case 'outreach': return { label: 'Record outreach', href: '#' };
      case 'support': return { label: 'Flag for support', href: '#' };
      case 'note': return { label: 'Add note', href: '#' };
      default: return { label: a, href: '#' };
    }
  });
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
  const base = '/' + version + '/org-single-view-poc';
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
      { label: 'Organisation details', status: h.files.org, statusTag: regTag(h.files.org) },
      { label: 'Packaging data', status: h.files.packaging, statusTag: regTag(h.files.packaging) },
      { label: 'Registration fee', status: h.files.payment, statusTag: regTag(h.files.payment) }
    ]
  };
}

const SECTIONS = ['overview', 'registration', 'packaging', 'approved-persons', 'certificate'];

function registerOrgSingleViewPocRoutes (router) {
  router.get('/org-single-view-poc', function (req, res) {
    const version = getVersion(req);
    const data = loadPoc();
    const section = SECTIONS.indexOf(req.query.section) !== -1 ? req.query.section : 'overview';

    const tasks = data.tasks.map(function (t) {
      return Object.assign({}, t, { tag: taskTag(t.type), actionLinks: buildActionLinks(t, version) });
    });

    // Registration: matrix of files by year, the org/fee comparisons, and —
    // when a year is selected via ?submission= — that submission's detail.
    const regMatrix = buildRegMatrix(data.registration.history, version);
    const regSubmission = req.query.submission
      ? buildRegSubmission(data.registration.history, req.query.submission)
      : null;

    res.render(version + '/org-single-view-poc/index', {
      version: version,
      activeSection: section,
      org: data.org,
      demoDateLabel: data.demoDateLabel,
      currentComplianceYear: data.currentComplianceYear,
      tasks: tasks,
      activity: data.activity,
      registration: data.registration,
      regMatrix: regMatrix,
      regPending: regMatrix.years.find(function (y) { return y.isPending; }) || null,
      orgCompareRows: buildOrgCompare(data.registration.history),
      feeCompareRows: buildFeeCompare(data.registration.history),
      regSubmission: regSubmission,
      packagingHistory: data.packagingData.history,
      compareRows: buildCompareRows(data.packagingData.compare),
      compareMeta: { previousYear: data.packagingData.compare.previousYear, currentYear: data.packagingData.compare.currentYear },
      prn: data.prnPurchase,
      prnRows: buildPrnRows(data.prnPurchase),
      approvedPersons: data.approvedPersons,
      certificate: data.certificate
    });
  });
}

module.exports = {
  registerOrgSingleViewPocRoutes: registerOrgSingleViewPocRoutes
};
