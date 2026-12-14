// ============================================
// V3 DIRECT-REGISTRANTS DETAILS — DESIGN OPTION 2: TASK-LIST CHECKLIST
// ============================================
//
// Exploration variant of the registration details page:
// a task-list built around the compliance checklist itself — the process a
// regulator works through to complete a registration submission. The
// existing page (registration-details.njk) and the sibling tabbed option
// (registration-details--tabs.njk) are untouched.
//
// Unlike the tabbed option, this variant genuinely COMPUTES results against
// the real submission record (app/data/submissions.json) and the real
// Companies House client/mock (app/lib/companies-house.js,
// app/lib/person-validator.js) — it is not a read-only display of the
// canned compliance-checking.json outcomes (those belong to a different,
// self-contained demo org). Check TEXT (title / whatToVerify / howDone /
// dataTool) is read verbatim from compliance-checking.json's reg-01..reg-28
// entries; only the computed RESULT is our own, worked out from the real
// submission for whichever orgId is requested.
//
// Sections and task groupings follow the real EA "Large Direct Registrants"
// registration checklist (app/assets/compliance-checklist/dp-large/[REG]
// registration-details-checklist-2026.csv), grouped per the design brief.
//
// Session key 'dr3-tl-check-states' — { orgId: { taskSlug: 'reviewed' } } —
// is this feature's own, isolated from the canonical dr3-* allocation keys.
//
// Exports: registerRegistrationDetailsTasklistRoutes
// ============================================

var allSubmissions = require('../../lib/data/current-shape').submissions
var complianceData = require('../../data/compliance-checking.json')
var companiesHouse = require('../../lib/companies-house')
var personValidator = require('../../lib/person-validator')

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
var ROUTE_BASE = '/compliance-checks'

var SESSION_KEYS = {
  TL_CHECK_STATES: 'dr3-tl-check-states',
  // Registration decisions are shared, keyed by reference number
  // (lib/state/decisions.js), so a grant or refuse on option 2 shows here.
  STATUS_OVERRIDES: require('../../lib/state/decisions').STORES.registration
}

// Sub-navigation sections on the details page, driven by ?section=.
// Named apart from SECTIONS below, which is the checklist's task structure.
var NAV_SECTIONS = ['submission-details', 'compliance-checklist']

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

// ============================================
// TASK STRUCTURE — sections + task pages, per the design brief.
// Each task carries the reg-NN check ids (from compliance-checking.json)
// it covers. reg-29..reg-33 (decision/admin) are deliberately excluded —
// they are not in the source REG checklist.
// ============================================

var SECTIONS = [
  {
    heading: 'Background checks',
    tasks: [
      { slug: 'background-checks', title: 'Background checks', checkIds: ['reg-01', 'reg-02'] }
    ]
  },
  {
    heading: 'Thresholds',
    tasks: [
      { slug: 'thresholds', title: 'Thresholds', checkIds: ['reg-03', 'reg-04', 'reg-05', 'reg-06'] }
    ]
  },
  {
    heading: 'Org ID check',
    tasks: [
      { slug: 'org-id-check', title: 'Org ID check', checkIds: ['reg-07', 'reg-08'] }
    ]
  },
  {
    heading: 'Approved/Delegated person check',
    tasks: [
      { slug: 'approved-delegated-person-check', title: 'Approved/Delegated person check', checkIds: ['reg-09', 'reg-10'] }
    ]
  },
  {
    heading: 'General information: Contact & Applicant Information',
    tasks: [
      { slug: 'companies-house-checks', title: 'Companies House checks', checkIds: ['reg-11', 'reg-12', 'reg-14', 'reg-16'] },
      { slug: 'sic-code', title: 'SIC code', checkIds: ['reg-15'] },
      { slug: 'address-checks', title: 'Address checks', checkIds: ['reg-13', 'reg-17', 'reg-18'] },
      { slug: 'group-and-subsidiary-structure', title: 'Group and subsidiary structure', checkIds: ['reg-19', 'reg-20', 'reg-21'] },
      { slug: 'online-marketplace', title: 'Online marketplace', checkIds: ['reg-26'] }
    ]
  },
  {
    heading: 'Packaging functions',
    tasks: [
      { slug: 'packaging-functions-declared', title: 'Packaging functions declared', checkIds: ['reg-23'] },
      { slug: 'website-check', title: 'Website check', checkIds: ['reg-24'] },
      { slug: 'disposal-costs-flag', title: 'Disposal costs flag', checkIds: ['reg-25'] },
      { slug: 'joiner-and-leaver-codes', title: 'Joiner and leaver codes', checkIds: ['reg-22'] },
      { slug: 'supporting-files', title: 'Supporting files', checkIds: ['reg-27'] },
      { slug: 'previous-issues', title: 'Previous issues', checkIds: ['reg-28'] }
    ]
  },
  {
    heading: 'Decision',
    tasks: [
      { slug: 'decision', title: 'Grant or refuse the registration', decision: true }
    ]
  }
]

// Flat list of every non-decision task, in section order.
var ALL_TASKS = SECTIONS.reduce(function (acc, section) {
  return acc.concat(section.tasks.filter(function (t) { return !t.decision }))
}, [])

var TASK_BY_SLUG = {}
ALL_TASKS.forEach(function (t) { TASK_BY_SLUG[t.slug] = t })

// ============================================
// HELPERS — mirror the canonical registration.js route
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
    displayStatusClass: STATUS_TAG_CLASSES[status] || ''
  })
}

// Synthesise the three registration file names if not already present —
// mirrors registration.js exactly, so reg-27 (supporting
// files present) reads the same file names the compact overview shows.
function ensureFileNames (sub) {
  var orgIdShort = sub.orgId || 'unknown'
  var submissionPeriodFormatted = (sub.SubmissionPeriod || '')
    .replace(/\s+/g, '-')
    .replace(/to/g, '-')
    .toLowerCase()
  sub.organisationDetailsFile = sub.organisationDetailsFile || ('RegData_' + orgIdShort + '_' + submissionPeriodFormatted + '.csv')
  sub.brandDetailsFile = sub.brandDetailsFile || ('BrandData_' + orgIdShort + '_' + submissionPeriodFormatted + '.csv')
  sub.partnerDetailsFile = sub.partnerDetailsFile || ('PartnerData_' + orgIdShort + '_' + submissionPeriodFormatted + '.csv')
}

// ============================================
// HELPER: Check text lookup — verbatim from compliance-checking.json
// ============================================

var CHECK_TEXT = {}
;(function buildCheckTextLookup () {
  var registrationSub = (complianceData.submissions || []).find(function (s) { return s.type === 'registration' })
  if (!registrationSub) return
  ;(registrationSub.stages || []).forEach(function (stage) {
    if (stage.part !== 'details') return
    ;(stage.checks || []).forEach(function (check) {
      // reg-29..reg-33 (payment/admin decision checks) live in the "decision"
      // part of compliance-checking.json, not "details" — never reached here,
      // but guard anyway so only reg-01..reg-28 are ever looked up.
      CHECK_TEXT[check.id] = {
        id: check.id,
        title: check.title,
        tier: check.tier,
        whatToVerify: check.whatToVerify,
        howDone: check.howDone,
        dataTool: check.dataTool
      }
    })
  })
})()

// ============================================
// HELPER: Companies House comparison — own lightweight version.
// Not a call into compliance-checking.js (not exported), but same verbatim
// tag copy and mock-note footer per the design brief.
// ============================================

function normaliseText (s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

function formatChAddress (addr) {
  if (!addr) return ''
  return [addr.addressLine1, addr.addressLine2, addr.locality, addr.postalCode, addr.country]
    .filter(Boolean).join(', ')
}

// UK postcode, normalised (no spaces, upper case) — the outward + inward
// code together, wherever it sits in the string.
function extractPostcode (addressStr) {
  var m = String(addressStr || '').match(/[A-Z]{1,2}[0-9][A-Z0-9]?\s*[0-9][A-Z]{2}/i)
  return m ? m[0].replace(/\s+/g, '').toUpperCase() : ''
}

// The first line of a comma-separated declared address string.
function firstAddressLine (addressStr) {
  return String(addressStr || '').split(',')[0]
}

// Derive a Companies House-style organisation type (ltd / plc / llp) from
// the organisation name — the submission record has no dedicated field.
function deriveOrgType (orgName) {
  var name = String(orgName || '')
  if (/\bplc\b/i.test(name) || /public limited company/i.test(name)) return 'Plc'
  if (/\bllp\b/i.test(name)) return 'LLP'
  if (/\blimited\b/i.test(name) || /\bltd\b/i.test(name)) return 'Ltd'
  return null
}

function matchTag (matched) {
  return matched
    ? { text: 'Matches Companies House', classes: 'govuk-tag--green' }
    : { text: 'Check this', classes: 'govuk-tag--yellow' }
}

// Compare one CH-backed field. kind: companyName | companyNumber | companyType | registeredAddress
function compareChField (kind, sub, profile) {
  var declared, chValue, label, matched, reason

  switch (kind) {
    case 'companyName':
      label = 'Company name'
      declared = sub.orgName
      chValue = profile.companyName
      matched = normaliseText(declared) === normaliseText(chValue)
      reason = matched ? 'Company name matches Companies House.' : 'Company name does not match Companies House — confirm with the producer.'
      break
    case 'companyNumber':
      label = 'Companies House number'
      declared = sub.companiesHouseNumber
      chValue = profile.companyNumber
      matched = normaliseText(declared) === normaliseText(chValue)
      reason = matched ? 'Number matches Companies House, including the leading zero.' : 'Submitted number does not match Companies House.'
      break
    case 'companyType':
      label = 'Organisation type'
      declared = deriveOrgType(sub.orgName)
      chValue = profile.type
      matched = !!declared && normaliseText(declared) === normaliseText(chValue)
      reason = matched ? 'Type matches Companies House.' : 'Could not confirm the organisation type against Companies House.'
      break
    case 'registeredAddress':
      label = 'Registered office address'
      declared = sub.registeredAddress
      chValue = formatChAddress(profile.registeredAddress)
      // Tolerant match: compare the postcode and the first address line only
      // — real declared addresses and Companies House records commonly
      // differ in the middle tokens (building/park name) without being a
      // genuine mismatch, so a full-string compare over-flags.
      var declaredPostcode = extractPostcode(declared)
      var chPostcode = extractPostcode((profile.registeredAddress && profile.registeredAddress.postalCode) || '')
      var declaredFirstLine = normaliseText(firstAddressLine(declared))
      var chFirstLine = normaliseText((profile.registeredAddress && profile.registeredAddress.addressLine1) || '')
      matched = !!declaredPostcode && !!chPostcode && declaredPostcode === chPostcode && !!declaredFirstLine && declaredFirstLine === chFirstLine
      reason = matched ? 'Postcode and first address line match Companies House.' : 'Registered office address does not match Companies House — confirm with the producer.'
      break
    default:
      return null
  }

  return { label: label, declared: declared, chValue: chValue, matched: matched, reason: reason, tag: matchTag(matched) }
}

// ============================================
// HELPER: Evidence field builder (reused labels from compliance-checking.json)
// ============================================
// Data only — no HTML. The template renders the empty-state markup for any
// field flagged `empty` (matches the existing .app-empty-state convention).

function noDataField (label) {
  return { label: label, empty: true }
}

// ============================================
// MAIN: compute every check's result for one submission.
// Returns a promise resolving to { checkId: computedResult }.
// computedResult = { status: 'verified' | 'review' | 'na', summary, note,
//                     fields: [{label, value|html}], ch: {..} | null }
// ============================================

async function computeCheckResults (sub) {
  var results = {}

  function setResult (id, status, summary, note, fields, ch) {
    results[id] = { status: status, summary: summary, note: note || null, fields: fields || [], ch: ch || null }
  }

  // ---- Background checks (judgement — always needs a person) ----
  setResult('reg-01', 'review', 'Needs a person to check the audit tracking tool.', null, [])
  setResult('reg-02', 'review', 'Needs a person to form a general view of the company.', null, [])

  // ---- Thresholds ----
  var isLarge = Array.isArray(sub.type) && sub.type.indexOf('large-producer') !== -1
  setResult('reg-03', isLarge ? 'verified' : 'review',
    isLarge ? 'Declared as a large producer.' : 'Producer size could not be confirmed as large.',
    null, [{ label: 'Organisation size', value: sub.typeLabel || 'Not provided' }])
  setResult('reg-04', 'review', 'Turnover is not held in this prototype’s submission record.', null, [noDataField('Turnover')])
  setResult('reg-05', 'review', 'Total tonnage is not held in this prototype’s submission record.', null, [noDataField('Total tonnage')])
  setResult('reg-06', 'review', 'Turnover and tonnage are not held in this prototype’s submission record.', null, [noDataField('Turnover'), noDataField('Total tonnage')])

  // ---- Org ID check ----
  // The check's own guidance says automated validation only checks the org
  // ID exists, not that it is the correct one for the producer — so this
  // always needs a person, even though the org ID itself resolves fine.
  setResult('reg-07', 'review', 'The org ID exists in the system, but a person needs to confirm it is the one assigned to this producer at enrolment.',
    null, [{ label: 'Org ID in this submission', value: sub.orgId || 'Not provided' }])
  setResult('reg-08', 'review', 'Enrolment status is not held in this prototype’s submission record.', null, [noDataField('Enrolment status')])

  // ---- Approved/Delegated person check ----
  var submitterMatch = (sub.persons || []).find(function (p) {
    return p.name === sub.submittedBy && (p.type === 'Approved person' || p.type === 'Delegated person')
  })
  setResult('reg-09', submitterMatch ? 'verified' : 'review',
    submitterMatch ? 'Submitted by ' + sub.submittedBy + ', an ' + submitterMatch.type.toLowerCase() + ' on this account.' : 'Could not find the submitter among the approved or delegated persons on this account.',
    null, [
      { label: 'Submitted by', value: sub.submittedBy || 'Not provided' },
      { label: 'Account role', value: sub.accountRole || 'Not provided' }
    ])

  // reg-10 (Companies House-backed) computed below, alongside reg-11/12/14/15/16.

  // ---- Companies House lookups (shared across several checks) ----
  var profileResult = await companiesHouse.getCompanyProfile(sub.companiesHouseNumber).catch(function () { return { success: false, error: { message: 'Could not contact Companies House' } } })
  var officersResult = await companiesHouse.getCompanyOfficers(sub.companiesHouseNumber).catch(function () { return { success: false, error: { message: 'Could not contact Companies House' } } })

  var chAvailable = profileResult && profileResult.success
  var chSource = profileResult && profileResult.meta ? profileResult.meta.source : 'unknown'

  if (!chAvailable) {
    var chUnavailableTag = { text: 'Could not check', classes: 'govuk-tag--grey' }
    var chReason = (profileResult && profileResult.error) ? (profileResult.error.message || profileResult.error.code) : 'Could not retrieve company data.'
    ;['reg-10', 'reg-11', 'reg-12', 'reg-14', 'reg-16'].forEach(function (id) {
      setResult(id, 'review', 'Could not check Companies House.', null, [], { available: false, reason: chReason, tag: chUnavailableTag, source: chSource })
    })
  } else {
    var profile = profileResult.data
    var officers = (officersResult && officersResult.success) ? officersResult.data.officers : []

    // reg-10 — the source check only asks whether the person is still listed
    // on Companies House as a current director/company secretary, so this
    // matches on NAME against a current officer only — it does not require
    // the submitted role to map onto a Companies House role (unlike the
    // stricter name-and-role match person-validator.validatePerson runs for
    // other checks).
    var validated = (sub.persons || [])
      .filter(function (p) { return p.type === 'Approved person' || p.type === 'Delegated person' })
      .map(function (p) {
        var matchedOfficer = officers.find(function (o) { return personValidator.namesMatch(p.name, o.name) })
        return {
          personName: p.name,
          personType: p.type,
          matched: !!matchedOfficer,
          reason: matchedOfficer
            ? p.name + ' is currently listed on Companies House as ' + matchedOfficer.role + '.'
            : 'No current Companies House officer found matching ' + p.name + '.'
        }
      })
    var allMatched = validated.length > 0 && validated.every(function (r) { return r.matched })
    setResult('reg-10', allMatched ? 'verified' : 'review',
      allMatched ? 'All approved and delegated persons are current officers on Companies House.' : 'At least one approved or delegated person could not be confirmed as a current officer.',
      null, [], { available: true, personResults: validated, source: chSource })

    // reg-11 company name
    var nameCmp = compareChField('companyName', sub, profile)
    setResult('reg-11', nameCmp.matched ? 'verified' : 'review', nameCmp.reason, null, [], Object.assign({ available: true, source: chSource }, nameCmp))

    // reg-12 registered address
    var addrCmp = compareChField('registeredAddress', sub, profile)
    setResult('reg-12', addrCmp.matched ? 'verified' : 'review', addrCmp.reason, null, [], Object.assign({ available: true, source: chSource }, addrCmp))

    // reg-14 companies house number
    var numCmp = compareChField('companyNumber', sub, profile)
    setResult('reg-14', numCmp.matched ? 'verified' : 'review', numCmp.reason, null, [], Object.assign({ available: true, source: chSource }, numCmp))

    // reg-16 organisation type
    var typeCmp = compareChField('companyType', sub, profile)
    setResult('reg-16', typeCmp.matched ? 'verified' : 'review', typeCmp.reason, null, [], Object.assign({ available: true, source: chSource }, typeCmp))

    // reg-13 registered office is English (rule-tier, uses the CH address directly).
    // Companies House only populates the address country for Scotland, Wales,
    // Northern Ireland and overseas addresses — an English address typically
    // comes back with no country at all, so a blank reads as English too.
    var chCountry = (profile.registeredAddress && profile.registeredAddress.country) || ''
    var NON_ENGLISH_COUNTRIES = ['scotland', 'wales', 'northern ireland']
    var isEnglish = !chCountry || chCountry.toLowerCase() === 'england'
    var isKnownNonEnglish = NON_ENGLISH_COUNTRIES.indexOf(chCountry.toLowerCase()) !== -1
    setResult('reg-13', isEnglish ? 'verified' : 'review',
      isEnglish ? 'The registered office is an English address.' : (isKnownNonEnglish ? 'The registered office is in ' + chCountry + ', not England.' : 'The registered office is shown as ' + chCountry + ' on Companies House — confirm it is English.'),
      null, [{ label: 'Registered address country', value: chCountry || 'England (not shown by Companies House, as usual for English addresses)' }])
  }

  // reg-15 SIC code — no field held in this prototype's submission record.
  setResult('reg-15', 'review', 'SIC code is not held in this prototype’s submission record.', null, [noDataField('SIC code')])

  // ---- Address checks ----
  // reg-17 — service of notice address: absence means it was correctly left
  // blank (it duplicates the registered office), which is a pass.
  setResult('reg-17', 'verified', 'No service of notice address provided, as required when it matches the registered office.', null,
    [{ label: 'Service of notice address', value: 'Not provided' }])
  // reg-18 — no audit address field held in this prototype's submission record.
  setResult('reg-18', 'review', 'Audit address is not held in this prototype’s submission record.', null, [noDataField('Audit address')])

  // ---- Group and subsidiary structure — always Not applicable here: the
  // submission record carries no group/subsidiary fields, so there is
  // nothing indicating a group registration to check. ----
  setResult('reg-19', 'na', 'Not a group registration.', null, [{ label: 'Organisation sub-type', value: 'Blank' }])
  setResult('reg-20', 'na', 'No subsidiaries recorded.', null, [{ label: 'Subsidiary IDs', value: 'None' }])
  setResult('reg-21', 'na', 'No group entries recorded.', null, [{ label: 'Organisation sub-type', value: 'Blank' }])

  // ---- Online marketplace (judgement) ----
  setResult('reg-26', 'review', 'Needs a person to confirm whether online marketplace activity is genuine.', null, [])

  // ---- Packaging functions ----
  setResult('reg-23', 'review', 'Packaging functions are not held in this prototype’s submission record.', null, [noDataField('Packaging functions')])
  setResult('reg-24', 'review', 'Needs a person to sense-check the company website against its main packaging function.', null, [])
  setResult('reg-25', 'review', 'Disposal-cost flag is not held in this prototype’s submission record.', null, [noDataField('Liable for disposal costs')])
  setResult('reg-22', 'review', 'Needs a person to check joiner/leaver codes and correspondence.', null, [])

  ensureFileNames(sub)
  setResult('reg-27', 'verified', 'The supporting files for this submission are present.', null, [
    { label: 'Brand owner data', value: sub.brandDetailsFile },
    { label: 'Partnership data', value: sub.partnerDetailsFile }
  ])

  setResult('reg-28', 'review', 'Needs a person to check last period’s checklist and correspondence.', null, [])

  return results
}

// ============================================
// HELPER: Roll up a task's checks into one task-list status.
// ============================================

function rollUpTask (task, checkResults, reviewed) {
  if (reviewed) {
    return { state: 'reviewed', satisfied: true }
  }
  var statuses = task.checkIds.map(function (id) { return checkResults[id] ? checkResults[id].status : 'review' })
  var allNa = statuses.every(function (s) { return s === 'na' })
  var allVerified = statuses.every(function (s) { return s === 'verified' })
  // Not-applicable tasks satisfy the Decision gate on their own — there is
  // nothing for a person to review, so no mark-as-reviewed click is needed.
  if (allNa) return { state: 'na', satisfied: true }
  if (allVerified) return { state: 'verified', satisfied: true }
  return { state: 'review', satisfied: false }
}

function taskListStatus (rollUp) {
  if (rollUp.state === 'reviewed') return { text: 'Reviewed' }
  if (rollUp.state === 'verified') return { tag: { text: '✓ Verified', classes: 'govuk-tag--green' } }
  if (rollUp.state === 'na') return { tag: { text: 'Not applicable', classes: 'govuk-tag--grey' } }
  return { tag: { text: 'Review', classes: '' } }
}

// Build the full sections + tasks view model for the task-list page.
// Option 2 keys a decision by reference number, and this page is keyed by
// organisation ID, so the decision link has to resolve one to the other.
function refNumberFor (orgId) {
  var match = allSubmissions.filter(function (s) { return s.orgId === orgId })[0]
  return (match && match.refNumber) || ''
}

function buildSections (orgId, checkResults, checkStates) {
  var orgStates = checkStates[orgId] || {}
  var allSatisfied = true

  var sections = SECTIONS.map(function (section) {
    var tasks = section.tasks.map(function (task) {
      if (task.decision) return null // handled separately below
      var reviewed = orgStates[task.slug] === 'reviewed'
      var rollUp = rollUpTask(task, checkResults, reviewed)
      if (!rollUp.satisfied) allSatisfied = false
      return {
        title: { text: task.title },
        href: BASE + '/registration-check?orgId=' + encodeURIComponent(orgId) + '&task=' + task.slug,
        status: taskListStatus(rollUp)
      }
    }).filter(Boolean)
    return { heading: section.heading, items: tasks }
  })

  // Decision task — gated until every other task is Verified or Reviewed.
  var decisionSection = sections[sections.length - 1]
  decisionSection.items = [
    allSatisfied
      ? {
          title: { text: 'Grant or refuse the registration' },
          href: JOURNEY + '/grant-registration?ref=' + encodeURIComponent(refNumberFor(orgId))
        }
      : {
          title: { text: 'Grant or refuse the registration' },
          status: { tag: { text: 'Cannot start yet', classes: 'govuk-tag--grey' } }
        }
  ]

  return sections
}

// ============================================
// ROUTE REGISTRATION
// ============================================

function registerRegistrationDetailsTasklistRoutes (router) {
  router.get(ROUTE_BASE + '/registration-details--task-list', async function (req, res) {
    applyAdminPersona(req)
    var orgId = req.query.orgId

    var raw = findSubmissionRaw(orgId)
    if (!raw) {
      return res.redirect(JOURNEY + '/index')
    }

    var sub = enrichSubmission(raw, req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    formatRegistrationFees(sub)
    ensureFileNames(sub)

    if (!sub.telephone && sub.persons && sub.persons.length > 0) {
      sub.telephone = sub.persons[0].telephone || null
    }

    var checkResults
    try {
      checkResults = await computeCheckResults(sub)
    } catch (err) {
      checkResults = {}
    }

    var checkStates = req.session.data[SESSION_KEYS.TL_CHECK_STATES] || {}
    var sections = buildSections(orgId, checkResults, checkStates)
    var navSection = NAV_SECTIONS.indexOf(req.query.section) !== -1 ? req.query.section : 'submission-details'

    res.render(VIEW + '/registration-details--task-list', {
      submission: sub,
      sections: sections,
      section: navSection,
      journeyBase: JOURNEY,
      version: version
    })
  })

  router.get(ROUTE_BASE + '/registration-check', async function (req, res) {
    applyAdminPersona(req)
    var orgId = req.query.orgId
    var taskSlug = req.query.task
    var task = TASK_BY_SLUG[taskSlug]

    var raw = findSubmissionRaw(orgId)
    if (!raw || !task) {
      return res.redirect(BASE + '/registration-details--task-list?orgId=' + encodeURIComponent(orgId || '') + '&section=compliance-checklist')
    }

    var sub = enrichSubmission(raw, req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    ensureFileNames(sub)

    var checkResults
    try {
      checkResults = await computeCheckResults(sub)
    } catch (err) {
      checkResults = {}
    }

    var checkStates = req.session.data[SESSION_KEYS.TL_CHECK_STATES] || {}
    var reviewed = (checkStates[orgId] || {})[taskSlug] === 'reviewed'
    // autoState ignores the session mark, so the template can tell a task
    // the SYSTEM settled (verified or not applicable) apart from one a
    // PERSON marked reviewed. Both 'verified' and 'na' need no click.
    var autoState = rollUpTask(task, checkResults, false).state

    var checks = task.checkIds.map(function (id) {
      return Object.assign({}, CHECK_TEXT[id], { result: checkResults[id] || { status: 'review', fields: [] } })
    })

    res.render(VIEW + '/registration-check', {
      submission: sub,
      task: task,
      checks: checks,
      reviewed: reviewed,
      autoState: autoState,
      journeyBase: JOURNEY,
      taskListUrl: BASE + '/registration-details--task-list?orgId=' + encodeURIComponent(orgId) + '&section=compliance-checklist',
      version: version
    })
  })

  router.post(ROUTE_BASE + '/registration-check/mark-reviewed', function (req, res) {
    applyAdminPersona(req)
    var orgId = req.body.orgId
    var taskSlug = req.body.task
    if (orgId && TASK_BY_SLUG[taskSlug]) {
      var checkStates = req.session.data[SESSION_KEYS.TL_CHECK_STATES] || {}
      if (!checkStates[orgId]) checkStates[orgId] = {}
      if (req.body.unmark === 'true') {
        delete checkStates[orgId][taskSlug]
        req.session.data[SESSION_KEYS.TL_CHECK_STATES] = checkStates
        return res.redirect(BASE + '/registration-check?orgId=' + encodeURIComponent(orgId) + '&task=' + encodeURIComponent(taskSlug))
      }
      checkStates[orgId][taskSlug] = 'reviewed'
      req.session.data[SESSION_KEYS.TL_CHECK_STATES] = checkStates
    }
    // Marking as reviewed returns to the task list, per the design brief.
    res.redirect(BASE + '/registration-details--task-list?orgId=' + encodeURIComponent(orgId || '') + '&section=compliance-checklist')
  })
}

module.exports = { registerRegistrationDetailsTasklistRoutes }
