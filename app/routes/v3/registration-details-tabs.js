// ============================================
// V3 DIRECT-REGISTRANTS DETAILS — DESIGN OPTION 1: TABBED SUB-NAVIGATION
// ============================================
//
// Exploration variant of the registration details page:
// a sectioned layout using MoJ sub-navigation (Submission details / Compliance
// checks / Payment details / Submission history) instead of the canonical
// page's single long scroll. The canonical page
// (app/views/v3/cdp-migration/registration/registration-details.njk)
// is untouched.
//
// Reads the same submissions.json record as option 2's registration pages.
// This route adds no grant/refuse handlers of its own — the action buttons
// link into option 2's decision pages, which key a decision by reference
// number rather than organisation ID.
//
// It used to read option 3's registration journey and its dr3-* session keys.
// Those pages were taken out on 17 September 2026 while option 2's design is
// settled, so a decision taken here no longer shows on a list beside it.
//
// Compliance checks section is net-new and read-only: it renders the stored
// outcomes from app/data/compliance-checking.json for the registration
// submission's "details" part, grouped into the same three bands the
// compliance-checking POC uses (system / flags / manual). It does not run
// live Companies House lookups.
//
// Exports: registerRegistrationDetailsTabsRoutes
// ============================================

var allSubmissions = require('../../lib/data/current-shape').submissions
var complianceData = require('../../data/compliance-checking.json')
var dataComparison = require('../../lib/data-comparison-engine')

var version = 'v3'
// These pages are a future-facing exploration and live in their own root
// folder. JOURNEY is the registration journey they read and act on — grant,
// refuse and the list itself still belong to it.
var BASE = '/' + version + '/compliance-checks'
// Registration was taken out of option 3 while option 2's design is settled,
// so the journey these explorations read and act on is option 2's. Option 2
// has no persona segment and keys a decision by reference number rather than
// organisation ID, so JOURNEY carries no '/admin-user' and the grant and
// refuse links pass ref.
var JOURNEY = '/' + version + '/cdp-migration/registration'
var VIEW = version + '/compliance-checks'
var ROUTE_PATH = '/compliance-checks/registration-details--tabs'

var SESSION_KEYS = {
  // Registration decisions are shared, keyed by reference number
  // (lib/state/decisions.js), so a grant or refuse on option 2 shows here.
  STATUS_OVERRIDES: require('../../lib/state/decisions').STORES.registration,
  COMMENTS: 'dr3-case-comments',
  COMMENT_ERROR: 'dr3-comment-error',
  GRANT_SUCCESS: 'dr3-grant-success',
  REFUSE_SUCCESS: 'dr3-refuse-success'
}

// This design option renders only as the admin user (team lead) persona.
var ADMIN_PERSONA = {
  id: 'cs-tl-01',
  name: 'Rachel Adams',
  role: 'team-lead',
  team: 'compliance-schemes',
  teamLabel: 'Environment Agency',
  roleLabel: 'Admin user'
}

var STATUS_TAG_CLASSES = {
  'Pending': '',
  'Queried': 'govuk-tag--purple',
  'Granted': 'govuk-tag--green',
  'Refused': 'govuk-tag--red'
}

var SECTIONS = ['submission-details', 'compliance-checks', 'payment-details', 'submission-history', 'decision']

// ============================================
// HELPERS — mirrors registration.js
// ============================================

function applyAdminPersona (req) {
  var current = req.session.data['currentUser']
  if (!current || current.id !== ADMIN_PERSONA.id || current.role !== ADMIN_PERSONA.role) {
    req.session.data['currentUser'] = ADMIN_PERSONA
  }
}

function findSubmissionRaw (orgId) {
  if (!orgId) return null
  return allSubmissions.find(function (s) { return s.orgId === orgId }) || null
}

function formatCurrency (amount) {
  if (typeof amount !== 'number') return amount
  return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function formatRegistrationFees (sub) {
  if (!sub.registrationFees) return
  var fees = sub.registrationFees
  if (fees.applicationFee && fees.applicationFee.breakdown) {
    fees.applicationFee.breakdown.forEach(function (item) {
      item.formattedAmount = formatCurrency(item.amount)
    })
  }
  if (fees.applicationFee) {
    fees.applicationFee.formattedTotal = formatCurrency(fees.applicationFee.total)
  }
  if (fees.lateFees) {
    fees.lateFees.formattedTotal = formatCurrency(fees.lateFees.total)
  }
  fees.formattedSubTotal = formatCurrency(fees.subTotal)
  fees.formattedTotalOutstanding = formatCurrency(fees.totalOutstanding)
}

function enrichSubmission (sub, sessionOverrides) {
  var override = (sessionOverrides || {})[sub.refNumber]
  var status = (override && override.registrationStatus) || sub.registrationStatus || 'Pending'
  return Object.assign({}, sub, {
    registrationStatus: status,
    displayStatus: status,
    displayStatusClass: STATUS_TAG_CLASSES[status] || '',
    actionedBy: (override && override.actionedBy) || null,
    actionDate: (override && override.actionDate) || null,
    actionTime: (override && override.actionTime) || null,
    refuseReason: (override && override.refuseReason) || null
  })
}

// ============================================
// HELPER: Case comments (shared with the canonical route — 'dr3-case-comments')
// ============================================

function getCommentsFor (req, orgId) {
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  var list = bag[orgId] || []
  return list.slice().sort(function (a, b) {
    return new Date(b.timestamp) - new Date(a.timestamp)
  })
}

function addCommentForUser (req, orgId, text, currentUser) {
  var trimmed = (text || '').trim()
  if (!trimmed || !orgId) return false
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  if (!bag[orgId]) bag[orgId] = []
  var stampMs = Math.max(Date.now(), _latestActivityMs(req, orgId) + 60000)
  bag[orgId].push({
    id: 'c-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    author: currentUser.name || 'Unknown user',
    roleLabel: currentUser.roleLabel || '',
    teamLabel: currentUser.teamLabel || '',
    region: currentUser.region || '',
    timestamp: new Date(stampMs).toISOString(),
    text: trimmed
  })
  req.session.data[SESSION_KEYS.COMMENTS] = bag
  return true
}

function takeCommentError (req) {
  var flag = req.session.data[SESSION_KEYS.COMMENT_ERROR]
  delete req.session.data[SESSION_KEYS.COMMENT_ERROR]
  return !!flag
}

// ============================================
// HELPER: Build the activity timeline for a submission
// ============================================
// Faithful subset of buildActivityFor in registration.js:
// the submitted event, the status-override history (Granted/Refused) and
// live case notes. Unassign events are omitted — this design option has no
// allocation UI of its own.

function _activitySortTime (dateText, timeText) {
  return new Date((dateText || '') + ' ' + (timeText || '')).getTime() || 0
}

function _latestActivityMs (req, orgId) {
  var max = 0
  function bump (t) { if (t > max) max = t }
  var sub = findSubmissionRaw(orgId)
  if (sub) bump(_activitySortTime(sub.date, sub.time))
  var overrides = req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}
  var override = sub ? overrides[sub.refNumber] : null
  ;((override && override.historyEntries) || []).forEach(function (e) {
    bump(_activitySortTime(e.date, e.time))
  })
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  ;(bag[orgId] || []).forEach(function (c) { bump(new Date(c.timestamp).getTime() || 0) })
  return max
}

function _displayTime (value) {
  if (!value) return ''
  var m = String(value).match(/^(\d{1,2}):(\d{2})/)
  if (!m) return String(value)
  var h = parseInt(m[1], 10)
  var min = parseInt(m[2], 10)
  if (isNaN(h) || isNaN(min)) return String(value)
  var period = h < 12 ? 'am' : 'pm'
  var h12 = h % 12
  if (h12 === 0) h12 = 12
  return min === 0 ? (h12 + period) : (h12 + ':' + (min < 10 ? '0' + min : min) + period)
}

function _systemActivityItem (event, e) {
  return {
    kind: 'system',
    event: event,
    to: e.to || '',
    by: e.by || '',
    reason: e.reason || '',
    dateText: e.date || '',
    timeText: _displayTime(e.time),
    sortTime: _activitySortTime(e.date, e.time)
  }
}

function buildActivityFor (req, orgId, sub) {
  var items = []

  if (sub && sub.date) {
    items.push(_systemActivityItem('submitted', { date: sub.date, time: sub.time }))
  }

  var overrides = req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}
  // Decisions are keyed by the submission's reference number.
  var override = sub ? overrides[sub.refNumber] : null
  ;((override && override.historyEntries) || []).forEach(function (e) {
    items.push(_systemActivityItem((e.action || '').toLowerCase(), e))
  })

  getCommentsFor(req, orgId).forEach(function (c) {
    items.push({
      kind: 'note',
      author: c.author || 'Unknown user',
      roleLabel: c.roleLabel || '',
      teamLabel: c.teamLabel || '',
      region: c.region || '',
      text: c.text || '',
      timestamp: c.timestamp,
      timeText: _displayTime((c.timestamp || '').substring(11, 16)),
      sortTime: new Date(c.timestamp).getTime() || 0
    })
  })

  items.sort(function (a, b) { return b.sortTime - a.sortTime })
  return items
}

// ============================================
// HELPER: Compliance checks — read-only view of compliance-checking.json
// ============================================
// Groups the registration submission's "details" part checks into the same
// three bands the compliance-checking POC uses (system / flags / manual —
// see app/routes/v3/compliance-checking.js groupChecks). Renders the JSON's
// stored outcomes only — no Companies House lookups are run, so the three
// "ch"-tier rule checks that have no stored `auto` outcome (reg-11, reg-14,
// reg-16) are shown as "Could not check" with no reason (there is nothing in
// the JSON to report).

function buildComplianceGroups () {
  var registrationSub = (complianceData.submissions || []).find(function (s) { return s.type === 'registration' })
  var groups = { system: [], flags: [], manual: [] }
  if (!registrationSub) return groups

  ;(registrationSub.stages || []).forEach(function (stage) {
    if (stage.part !== 'details') return
    ;(stage.checks || []).forEach(function (check) {
      if (check.tier === 'rule') {
        var result = check.auto
          ? { outcome: check.auto.outcome, found: check.auto.found, reason: check.auto.reason }
          : { outcome: 'could-not-check', found: null, reason: null }
        groups.system.push({ id: check.id, title: check.title, result: result })
      } else if (check.tier === 'flag') {
        groups.flags.push({ id: check.id, title: check.title, rag: check.rag })
      } else {
        groups.manual.push({ id: check.id, title: check.title, tier: check.tier })
      }
    })
  })
  return groups
}

// ============================================
// ROUTE REGISTRATION
// ============================================

function registerRegistrationDetailsTabsRoutes (router) {
  router.get(ROUTE_PATH, function (req, res) {
    applyAdminPersona(req)
    var currentUser = req.session.data['currentUser'] || {}
    var orgId = req.query.orgId

    var raw = findSubmissionRaw(orgId)
    if (!raw) {
      return res.redirect(JOURNEY + '/index')
    }

    var sub = enrichSubmission(raw, req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    formatRegistrationFees(sub)

    // Synthesise file names if not present (mirrors registration.js).
    var orgIdShort = sub.orgId || 'unknown'
    var submissionPeriodFormatted = (sub.SubmissionPeriod || '')
      .replace(/\s+/g, '-')
      .replace(/to/g, '-')
      .toLowerCase()
    sub.organisationDetailsFile = sub.organisationDetailsFile || ('RegData_' + orgIdShort + '_' + submissionPeriodFormatted + '.csv')
    sub.brandDetailsFile = sub.brandDetailsFile || ('BrandData_' + orgIdShort + '_' + submissionPeriodFormatted + '.csv')
    sub.partnerDetailsFile = sub.partnerDetailsFile || ('PartnerData_' + orgIdShort + '_' + submissionPeriodFormatted + '.csv')

    if (!sub.telephone && sub.persons && sub.persons.length > 0) {
      sub.telephone = sub.persons[0].telephone || null
    }

    var section = SECTIONS.indexOf(req.query.section) !== -1 ? req.query.section : 'submission-details'

    var grantSuccess = req.session.data[SESSION_KEYS.GRANT_SUCCESS] === orgId
    var refuseSuccess = req.session.data[SESSION_KEYS.REFUSE_SUCCESS] === orgId
    if (grantSuccess) delete req.session.data[SESSION_KEYS.GRANT_SUCCESS]
    if (refuseSuccess) delete req.session.data[SESSION_KEYS.REFUSE_SUCCESS]

    var canCompare = dataComparison.hasComparison(sub.orgId)
    var compareUrl = '/' + version + '/caseworking/data-comparison/compare?orgId=' + encodeURIComponent(sub.orgId || '') + '&type=registration'

    res.render(VIEW + '/registration-details--tabs', {
      submission: sub,
      section: section,
      isTeamLead: true,
      grantSuccess: grantSuccess,
      refuseSuccess: refuseSuccess,
      canCompare: canCompare,
      compareUrl: compareUrl,
      journeyBase: JOURNEY,
      complianceGroups: buildComplianceGroups(),
      activity: buildActivityFor(req, orgId, sub),
      commentError: takeCommentError(req),
      addCommentUrl: BASE + '/registration-details--tabs/add-note',
      version: version
    })
  })

  router.post(ROUTE_PATH + '/add-note', function (req, res) {
    applyAdminPersona(req)
    var orgId = req.body.orgId
    var text = req.body['comment-text']
    var currentUser = req.session.data['currentUser'] || {}
    var detailsUrl = BASE + '/registration-details--tabs?orgId=' + encodeURIComponent(orgId) + '&section=submission-history'
    if (!text || !text.trim()) {
      req.session.data[SESSION_KEYS.COMMENT_ERROR] = true
      return res.redirect(detailsUrl + '#case-notes')
    }
    addCommentForUser(req, orgId, text, currentUser)
    res.redirect(detailsUrl + '#case-notes')
  })
}

module.exports = { registerRegistrationDetailsTabsRoutes }
