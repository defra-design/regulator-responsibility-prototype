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

const SECTIONS = ['overview', 'registration', 'packaging', 'approved-persons', 'certificate'];

function registerOrgSingleViewPocRoutes (router) {
  router.get('/org-single-view-poc', function (req, res) {
    const version = getVersion(req);
    const data = loadPoc();
    const section = SECTIONS.indexOf(req.query.section) !== -1 ? req.query.section : 'overview';

    const tasks = data.tasks.map(function (t) {
      return Object.assign({}, t, { tag: taskTag(t.type), actionLinks: buildActionLinks(t, version) });
    });

    res.render(version + '/org-single-view-poc/index', {
      version: version,
      activeSection: section,
      org: data.org,
      demoDateLabel: data.demoDateLabel,
      currentComplianceYear: data.currentComplianceYear,
      tasks: tasks,
      activity: data.activity,
      registration: data.registration,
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
