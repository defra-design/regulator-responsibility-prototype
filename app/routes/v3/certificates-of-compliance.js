// ============================================
// CERTIFICATES OF COMPLIANCE ROUTES
// ============================================
// Handles the CoC list page with a single combined table
// showing all organisations, their submission status,
// obligation status, and review status.
// ============================================

const { getVersion } = require('../../utils/route-utils')
const certificatesData = require('../../data/certificates.json')
const prnData = require('../../data/prn-obligations.json')
const slaConfig = require('../../data/sla-config.json')
var teamConfig = require('../../data/team-config.json')
const { getObligationStatus, isAutoApproveCandidate, getMaterialBreakdown, needsAttention } = require('../../lib/coc-utils')
const { getOrgObligations, getObligationSummary } = require('../../lib/prn-obligations')
const { buildPagination } = require('../../lib/registration-filtering')
const { getCompanyProfile, getCompanyOfficers } = require('../../lib/companies-house')
const { validatePerson, buildCompanyStatus } = require('../../lib/person-validator')
const submissionsData = require('../../data/submissions.json')
const {
  getCocFilterValues,
  filterCocCertificates,
  hasActiveCocFilters,
  clearCocFilters
} = require('../../lib/coc-filtering')

const version = 'v3'

/**
 * Format today's date as "D Month YYYY" (e.g., "17 March 2026").
 */
function todayFormatted () {
  return new Date().toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })
}

/**
 * Build seed activity log data for first visit.
 * Returns an object keyed by orgId with arrays of log entries.
 */
function buildSeedActivityLog () {
  return {
    '554433': [
      { date: '10 November 2026', user: 'Sarah Sheridan', type: 'Note', subject: 'H2 submission timeline', note: 'Called to discuss H2 packaging data submission timeline. Producer confirmed they expect to submit by end of January.' },
      { date: '5 January 2027', user: 'Sarah Sheridan', type: 'Email', emailTemplate: 'Reminder', subject: 'Reminder: Certificate of compliance deadline', note: 'Sent reminder about 31 January deadline for 2026 compliance year certificate.' },
      { date: '18 January 2027', user: 'James Walker', type: 'Note', subject: 'Packaging data review', note: 'Reviewed packaging data submission. H1 and H2 data accepted. Ready for certificate review once submitted.' }
    ],
    '667788': [
      { date: '2 December 2026', user: 'Priya Patel', type: 'Note', subject: 'Aluminium PRN evidence', note: 'Spoke with compliance manager. They are gathering PRN evidence for aluminium shortfall.' },
      { date: '10 January 2027', user: 'Priya Patel', type: 'Email', emailTemplate: 'Query', subject: 'Query regarding your certificate of compliance', note: 'Requested clarification on steel PRN acquisition timeline.' },
      { date: '25 January 2027', user: 'Priya Patel', type: 'Note', subject: 'Aluminium shortfall ongoing', note: 'Aluminium obligation still showing shortfall of 12 tonnes. Awaiting producer response to query.' }
    ],
    '112233': [
      { date: '15 November 2026', user: 'James Walker', type: 'Email', emailTemplate: 'Guidance', subject: 'Your recycling obligation requirements under EPR', note: 'Sent guidance on PRN acquisition requirements for 2026 compliance year.' },
      { date: '12 January 2027', user: 'James Walker', type: 'Note', subject: 'Glass PRN guidance call', note: 'Producer called asking about glass PRN requirements. Explained per-material targets.' },
      { date: '1 March 2027', user: 'Sarah Sheridan', type: 'Note', subject: 'Overdue submission follow-up', note: 'Left voicemail reminding about overdue certificate submission.' }
    ],
    '998877': [
      { date: '8 December 2026', user: 'Sarah Sheridan', type: 'Note', subject: 'Scheme member reporting', note: 'Discussed compliance scheme member reporting requirements. Producer confirmed they will submit through their scheme.' },
      { date: '22 January 2027', user: 'James Walker', type: 'Note', subject: 'Ready for expedited review', note: 'Certificate submitted with all obligations met. Flagged for expedited review.' }
    ],
    '445566': [
      { date: '3 January 2027', user: 'Priya Patel', type: 'Email', emailTemplate: 'Warning', subject: 'Warning: Non-compliance with recycling obligations', note: 'Sent warning regarding significant plastic obligation shortfall.' },
      { date: '15 January 2027', user: 'Priya Patel', type: 'Note', subject: 'Producer response to warning', note: 'Producer acknowledged warning. Claim they have acquired additional PRNs not yet reflected in system.' },
      { date: '28 February 2027', user: 'Priya Patel', type: 'Note', subject: 'Evidence request', note: 'Requested evidence of additional PRN acquisitions claimed by producer.' }
    ],
    '424344': [
      { date: '12 January 2027', user: 'James Walker', type: 'Email', emailTemplate: 'Query', subject: 'Query regarding plastic obligation shortfall', note: 'Queried plastic PRN shortfall of 45 tonnes. Requested evidence of pending acquisitions.' },
      { date: '20 January 2027', user: 'James Walker', type: 'Queried', note: 'Plastic obligation not met. Producer has not responded to query about PRN shortfall.', queriedMaterials: ['plastic'], queriedMaterialLabels: 'Plastic' }
    ],
    '600004': [
      { date: '8 January 2027', user: 'Sarah Sheridan', type: 'Note', subject: 'Obligation shortfall discussion', note: 'Called to discuss glass and paper obligation shortfalls. Producer expects additional PRNs by end of month.' },
      { date: '25 January 2027', user: 'Sarah Sheridan', type: 'Queried', note: 'Glass and paper obligations not met. Certificate queried pending evidence of PRN acquisitions.', queriedMaterials: ['glass', 'paper'], queriedMaterialLabels: 'Glass, Paper / Card' }
    ],
    '727374': [
      { date: '8 January 2027', user: 'Priya Patel', type: 'Email', emailTemplate: 'Guidance', subject: 'PRN acquisition requirements for 2026 compliance year', note: 'Sent guidance on aluminium PRN acquisition requirements and approved reprocessor list. Producer had not previously acquired PRNs for aluminium.' },
      { date: '15 January 2027', user: 'Priya Patel', type: 'Email', emailTemplate: 'Query', subject: 'Query regarding aluminium obligation shortfall', note: 'Queried aluminium PRN shortfall. Requested update on acquisition plans.' },
      { date: '2 February 2027', user: 'Priya Patel', type: 'Queried', note: 'Aluminium obligation not met. Producer provided partial evidence but shortfall remains.', queriedMaterials: ['aluminium'], queriedMaterialLabels: 'Aluminium' }
    ],
    '123456': [
      { date: '20 December 2026', user: 'James Walker', type: 'Note', subject: 'Annual review preparation', note: 'Scheme has good track record. All member data submitted on time. No concerns anticipated for 2026 compliance year.' },
      { date: '29 January 2027', user: 'James Walker', type: 'Note', subject: 'Certificate received', note: 'Certificate submitted with all obligations met across all materials. Scheme members all reporting correctly.' }
    ],
    '131415': [
      { date: '15 November 2026', user: 'Sarah Sheridan', type: 'Email', emailTemplate: 'Guidance', subject: 'Updated reporting requirements for 2026', note: 'Sent updated guidance on plastic recycling targets for 2026 compliance year following regulatory changes.' },
      { date: '22 January 2027', user: 'Sarah Sheridan', type: 'Note', subject: 'Submission confirmed', note: 'Certificate received. All plastic obligations met. Reviewed member reporting — no discrepancies found.' }
    ],
    '600001': [
      { date: '5 December 2026', user: 'Priya Patel', type: 'Note', subject: 'New producer — first compliance year', note: 'First year reporting under EPR. Producer may need additional guidance on PRN acquisition process.' },
      { date: '10 January 2027', user: 'Priya Patel', type: 'Email', emailTemplate: 'Guidance', subject: 'Guide to PRN acquisition for new producers', note: 'Sent introductory guidance pack covering PRN types, approved reprocessors, and acquisition deadlines.' },
      { date: '30 January 2027', user: 'Priya Patel', type: 'Note', subject: 'Certificate submitted on time', note: 'Producer submitted certificate before deadline. All obligations met — good first year.' }
    ],
    '600002': [
      { date: '18 January 2027', user: 'James Walker', type: 'Note', subject: 'Signer role query', note: 'Company secretary signed certificate but registered as director on Companies House. Flagged for review — may need to confirm authority to sign.' }
    ],
    '600003': [
      { date: '27 January 2027', user: 'Sarah Sheridan', type: 'Note', subject: 'Clean submission', note: 'Certificate submitted with all obligations met. No issues identified.' }
    ],
    '600005': [
      { date: '12 January 2027', user: 'James Walker', type: 'Email', emailTemplate: 'Reminder', subject: 'Reminder: Certificate of compliance deadline approaching', note: 'Sent standard reminder about 31 January deadline.' },
      { date: '29 January 2027', user: 'James Walker', type: 'Note', subject: 'Submitted after reminder', note: 'Certificate received following reminder email. All obligations met.' }
    ],
    '600006': [
      { date: '31 January 2027', user: 'Priya Patel', type: 'Note', subject: 'Last day submission', note: 'Certificate submitted on deadline day. All paper obligations met. Producer is large-scale paper manufacturer.' }
    ],
    '600007': [
      { date: '14 January 2027', user: 'Sarah Sheridan', type: 'Note', subject: 'Role mismatch flagged', note: 'Company secretary signed but listed as director on CH. Similar to 600002. May be standard practice for this company type.' },
      { date: '26 January 2027', user: 'Sarah Sheridan', type: 'Note', subject: 'Certificate received', note: 'All obligations met. Role mismatch noted but not blocking — approved person confirmation pending.' }
    ],
    '600008': [
      { date: '23 January 2027', user: 'James Walker', type: 'Note', subject: 'Glass specialist review', note: 'Major glass producer. All glass and steel obligations met comfortably. No concerns.' }
    ],
    '600009': [
      { date: '21 January 2027', user: 'Priya Patel', type: 'Note', subject: 'Routine submission', note: 'Certificate received. All obligations met. No follow-up required.' }
    ],
    '600010': [
      { date: '1 December 2026', user: 'Sarah Sheridan', type: 'Email', emailTemplate: 'Guidance', subject: 'Certificate of compliance requirements for 2026', note: 'Sent guidance on CoC requirements. Cooperative has not submitted packaging data for H2 yet.' },
      { date: '20 January 2027', user: 'Sarah Sheridan', type: 'Email', emailTemplate: 'Reminder', subject: 'Reminder: Outstanding packaging data and certificate', note: 'Reminded about H2 data submission and upcoming certificate deadline.' },
      { date: '10 February 2027', user: 'Sarah Sheridan', type: 'Note', subject: 'Still awaiting submission', note: 'No response to reminder. H2 data still outstanding. Certificate cannot be submitted until data is accepted.' }
    ],
    '600011': [
      { date: '15 January 2027', user: 'James Walker', type: 'Email', emailTemplate: 'Reminder', subject: 'Reminder: Certificate deadline 31 January', note: 'Standard deadline reminder sent.' },
      { date: '5 February 2027', user: 'James Walker', type: 'Note', subject: 'No response to reminder', note: 'Producer has not submitted certificate or responded to reminder. Monitoring.' }
    ],
    '600012': [
      { date: '8 February 2027', user: 'Priya Patel', type: 'Note', subject: 'Significant obligation shortfall', note: 'Only 57% of obligations met. Timber products producer — may be struggling with paper/card PRN acquisition.' }
    ],
    '600013': [
      { date: '10 January 2027', user: 'Sarah Sheridan', type: 'Email', emailTemplate: 'Guidance', subject: 'Getting started with PRN obligations', note: 'New small producer. Sent guidance on where to acquire PRNs. No obligations met yet — 0% acquired.' },
      { date: '1 February 2027', user: 'Sarah Sheridan', type: 'Email', emailTemplate: 'Warning', subject: 'Warning: No PRN acquisitions recorded', note: 'Zero PRN acquisitions recorded. Deadline has passed. Warning sent about potential enforcement action.' }
    ],
    '600014': [
      { date: '20 January 2027', user: 'James Walker', type: 'Email', emailTemplate: 'Reminder', subject: 'Certificate submission deadline approaching', note: 'Standard reminder. Producer has 66% of obligations met.' },
      { date: '12 February 2027', user: 'James Walker', type: 'Note', subject: 'Partial progress noted', note: 'Producer has made some PRN acquisitions but still short on glass and aluminium. May need further support.' }
    ],
    '600015': [
      { date: '5 January 2027', user: 'Priya Patel', type: 'Note', subject: 'Scheme monitoring', note: 'Compliance scheme — monitoring member submissions. Scheme coordinator confirmed all members on track.' },
      { date: '25 January 2027', user: 'Priya Patel', type: 'Note', subject: 'Awaiting scheme certificate', note: 'Members have submitted data. Scheme certificate expected by mid-February.' }
    ],
    '600016': [
      { date: '28 January 2027', user: 'Sarah Sheridan', type: 'Email', emailTemplate: 'Reminder', subject: 'Certificate of compliance deadline', note: 'Small craft spirits producer. Reminded about upcoming deadline. 69% of obligations met.' }
    ],
    '600017': [
      { date: '17 January 2027', user: 'James Walker', type: 'Note', subject: 'Certificate review', note: 'Alliance submitted certificate with all obligations met. CEO signed — role shows differently on CH but authority confirmed.' }
    ],
    '600018': [
      { date: '16 January 2027', user: 'Priya Patel', type: 'Note', subject: 'Metals recycling specialist', note: 'Certificate submitted. All steel and aluminium obligations met. Producer is approved reprocessor as well as obligated producer.' }
    ],
    '600019': [
      { date: '30 January 2027', user: 'Sarah Sheridan', type: 'Note', subject: 'Deadline day submission', note: 'Certificate received on deadline day. All obligations met. Company secretary signed as per their usual practice.' }
    ],
    '606162': [
      { date: '10 December 2026', user: 'James Walker', type: 'Email', emailTemplate: 'Guidance', subject: 'PRN requirements for food packaging producers', note: 'Sent tailored guidance on PRN requirements for food packaging materials including paper and plastic.' },
      { date: '20 January 2027', user: 'James Walker', type: 'Note', subject: 'Obligation shortfall identified', note: 'Producer has significant shortfalls in paper and glass. May need support identifying approved reprocessors.' },
      { date: '5 February 2027', user: 'James Walker', type: 'Email', emailTemplate: 'Query', subject: 'Query regarding obligation shortfalls', note: 'Queried the paper and glass shortfalls. Asked for evidence of any pending PRN acquisitions.' }
    ],
    '700001': [
      { date: '14 January 2027', user: 'Sarah Sheridan', type: 'Note', subject: 'Large scheme — routine check', note: 'Major compliance scheme. All member reporting on track. No concerns for 2026 compliance year.' }
    ],
    '700002': [
      { date: '20 January 2027', user: 'Priya Patel', type: 'Note', subject: 'Clean submission', note: 'All obligations met. No issues with approved person verification.' }
    ],
    '700003': [
      { date: '22 January 2027', user: 'James Walker', type: 'Note', subject: 'CH signer mismatch', note: 'Company secretary signed but not found on Companies House officer list. May need to request confirmation of signing authority.' }
    ],
    '700004': [
      { date: '18 January 2027', user: 'Sarah Sheridan', type: 'Note', subject: 'Dairy cooperative review', note: 'Certificate submitted with all obligations met. Cooperative structure confirmed — director signed on behalf of members.' }
    ],
    '700005': [
      { date: '11 January 2027', user: 'Priya Patel', type: 'Note', subject: 'Signer not on CH', note: 'Angela Frost signed as Chief Executive but not listed on Companies House. Flagged for review — may need to confirm appointment.' },
      { date: '25 January 2027', user: 'Priya Patel', type: 'Email', emailTemplate: 'Query', subject: 'Query regarding certificate signatory', note: 'Requested confirmation of Angela Frost\'s appointment as Chief Executive. Not currently listed on Companies House officer register.' }
    ],
    '700006': [
      { date: '25 January 2027', user: 'James Walker', type: 'Note', subject: 'Biotech packaging review', note: 'Specialist packaging producer. All obligations met. Dr Okonkwo verified as director on Companies House.' }
    ],
    '700007': [
      { date: '28 January 2027', user: 'Sarah Sheridan', type: 'Note', subject: 'PLC submission received', note: 'Large PLC. Certificate submitted with all obligations met across all materials. Straightforward review expected.' }
    ],
    '700008': [
      { date: '16 January 2027', user: 'Priya Patel', type: 'Note', subject: 'Collective scheme review', note: 'Packaging collective submitted certificate. All member obligations met. Director signed — verified on CH.' }
    ],
    '787980': [
      { date: '3 December 2026', user: 'James Walker', type: 'Note', subject: 'North West scheme check', note: 'Small regional compliance scheme. Confirmed all members have submitted H1 and H2 data.' },
      { date: '19 January 2027', user: 'James Walker', type: 'Note', subject: 'Certificate submitted', note: 'Scheme certificate received. All obligations met. No issues anticipated.' }
    ]
  }
}

// ============================================
// HELPER: Get all certificates with enriched data
// ============================================

/**
 * Build a single combined list of all organisations with their
 * certificate, obligation, and review data merged.
 *
 * @param {object} allCerts - Certificates keyed by orgId from certificates.json
 * @param {object} sessionOverrides - Session status overrides
 * @param {boolean} scenarioActive - Whether late submissions scenario is active
 * @returns {Array} Enriched certificate array
 */
function getAllCertificates (allCerts, sessionOverrides, scenarioActive) {
  var overrides = sessionOverrides || {}
  var certs = Object.values(allCerts)

  // Scenario mode: convert up to 2 "Not submitted" certs to "Late"
  if (scenarioActive) {
    var notSubmitted = certs.filter(c => c.submissionStatus === 'Not submitted')
    var lateConverts = []
    for (var i = 0; i < Math.min(2, notSubmitted.length); i++) {
      lateConverts.push(Object.assign({}, notSubmitted[i], {
        submissionStatus: 'Late',
        submissionDate: '3 February 2026'
      }))
    }
    certs = certs.map(function (c) {
      var replaced = lateConverts.find(function (ns) { return ns.orgId === c.orgId })
      return replaced || c
    })
  }

  // Apply session overrides (actioned certificates)
  certs = certs.map(function (c) {
    var override = overrides[c.orgId]
    if (override) {
      return Object.assign({}, c, {
        reviewStatus: override.reviewStatus,
        reviewedBy: override.reviewedBy || c.reviewedBy,
        reviewDate: override.actionDate || c.reviewDate
      })
    }
    return c
  })

  // Enrich each certificate
  return certs.map(cert => {
    var rawObligationStatus = getObligationStatus(cert.materials)
    // Submitted/Late certs: partial collapses to not-met (either met or not met)
    // Not submitted certs: partial is valid (shows in-progress PRN acquisition)
    var obligationStatus
    if (cert.submissionStatus === 'Not submitted') {
      obligationStatus = rawObligationStatus
    } else {
      obligationStatus = rawObligationStatus === 'partial' ? 'not-met' : rawObligationStatus
    }
    var autoApprove = isAutoApproveCandidate(cert)
    var breakdown = getMaterialBreakdown(cert.materials)
    var metCount = breakdown.filter(m => m.status === 'met').length
    var totalCount = breakdown.length
    var materialsSummary = totalCount > 0 ? metCount + ' of ' + totalCount + ' met' : ''

    // Calculate total obligation percentage across all materials
    var totalObligation = 0
    var totalAcquired = 0
    breakdown.forEach(function (m) {
      totalObligation += m.obligationTonnes || 0
      totalAcquired += Math.min(m.acquiredTonnes || 0, m.obligationTonnes || 0)
    })
    var obligationPercent = totalObligation > 0 ? Math.round((totalAcquired / totalObligation) * 100) : 0

    return Object.assign({}, cert, {
      obligationStatus: obligationStatus,
      isAutoApprove: autoApprove,
      materialsSummary: materialsSummary,
      obligationPercent: obligationPercent
    })
  })
}

// ============================================
// HELPER: Format CH officer name
// ============================================

function formatOfficerName (chName) {
  if (!chName) return ''
  var parts = chName.split(',')
  if (parts.length < 2) return chName
  var surname = parts[0].trim()
  var forename = parts[1].trim()
  surname = surname.charAt(0).toUpperCase() + surname.slice(1).toLowerCase()
  return forename + ' ' + surname
}

// ============================================
// HELPER: Get all regulators from team config
// ============================================

function getAllRegulators () {
  var regulators = []
  var seen = {}
  for (var teamKey in teamConfig.teams) {
    var team = teamConfig.teams[teamKey]
    for (var roleKey in team.members) {
      var members = team.members[roleKey]
      for (var i = 0; i < members.length; i++) {
        if (!seen[members[i].id]) {
          regulators.push({ name: members[i].name, id: members[i].id })
          seen[members[i].id] = true
        }
      }
    }
  }
  return regulators
}

/**
 * Get email template subject and body for a given template type.
 * Templates are pre-populated starting points — regulator can edit all content.
 */
function getEmailTemplateContent (template, cert, currentUser) {
  var userName = (currentUser && currentUser.name) || 'Regulator'
  var complianceYear = cert.complianceYear || 2026
  var templates = {
    'guidance': {
      subject: 'Your recycling obligation requirements under EPR',
      body: 'Dear ' + cert.orgName + ',\n\nThis email is to provide guidance on your recycling obligation requirements under the Producer Responsibility Obligations (Packaging and Packaging Waste) Regulations 2024.\n\n[Add specific guidance details]\n\nIf you have any questions, please reply to this email.\n\nRegards,\n' + userName
    },
    'reminder': {
      subject: 'Reminder: Certificate of compliance deadline',
      body: 'Dear ' + cert.orgName + ',\n\nThis is a reminder that your certificate of compliance for the ' + complianceYear + ' compliance year is due by 31 January ' + (complianceYear + 1) + '.\n\nPlease submit your certificate as soon as possible to avoid enforcement action.\n\nIf you have already submitted, please disregard this message.\n\nRegards,\n' + userName
    },
    'query': {
      subject: 'Query regarding your certificate of compliance',
      body: 'Dear ' + cert.orgName + ',\n\nFollowing our review of your certificate of compliance for the ' + complianceYear + ' compliance year, we require further information.\n\n[Specify the information required]\n\nPlease respond within 10 working days.\n\nRegards,\n' + userName
    },
    'warning': {
      subject: 'Warning: Non-compliance with recycling obligations',
      body: 'Dear ' + cert.orgName + ',\n\nWe are writing to inform you that your organisation has not met its recycling obligations for the ' + complianceYear + ' compliance year.\n\n[Specify the shortfall and required action]\n\nFailure to comply may result in enforcement action under the Producer Responsibility Obligations (Packaging and Packaging Waste) Regulations 2024.\n\nRegards,\n' + userName
    }
  }
  return templates[template] || templates['guidance']
}

// ============================================
// ROUTE REGISTRATION
// ============================================

function registerCocRoutes (router) {
  const basePath = '/certificates-of-compliance/certificates-of-compliance'
  const baseRedirect = '/' + version + basePath
  const clearPath = '/certificates-of-compliance/certificates-of-compliance-clear'
  const templatePath = version + '/certificates-of-compliance/certificates-of-compliance'
  const itemsPerPage = 50

  // ============================================
  // SHARED: Build list page render context
  // Used by the main list page and all design variants —
  // all variants receive identical data, only presentation differs.
  // ============================================
  function buildListPageContext (req, targetBasePath) {
    // Scenario mode toggle
    if (req.query.scenario === 'late-submissions') {
      req.session.data['coc-scenario-late'] = true
    }
    if (req.query.scenario === 'clear') {
      delete req.session.data['coc-scenario-late']
    }
    var scenarioActive = req.session.data['coc-scenario-late'] || false

    const allCerts = certificatesData.certificates || {}
    var sessionOverrides = req.session.data['coc-status-overrides'] || {}
    var regulators = getAllRegulators()
    var regMap = {}
    regulators.forEach(function (r) { regMap[r.id] = r.name })

    // Build combined data
    var allData = getAllCertificates(allCerts, sessionOverrides, scenarioActive)

    // Seed allocations on first visit
    if (req.session.data['v3-coc-allocations'] === undefined) {
      var allocations = {}
      var submittedCerts = allData.filter(c => c.submissionStatus !== 'Not submitted' && c.reviewStatus === 'Pending')
      var seedCount = Math.min(6, submittedCerts.length)
      for (var si = 0; si < seedCount; si++) {
        allocations[submittedCerts[si].orgId] = regulators[si % 3].id
      }
      req.session.data['v3-coc-allocations'] = allocations
    }

    // Enrich with allocation data
    var currentAllocations = req.session.data['v3-coc-allocations'] || {}
    allData = allData.map(function (cert) {
      var regId = currentAllocations[cert.orgId]
      return Object.assign({}, cert, {
        assignedTo: regId ? (regMap[regId] || null) : null,
        assignedToId: regId || null
      })
    })

    // Apply filters
    const filterValues = getCocFilterValues(req.session.data || {})
    var tabData = filterCocCertificates(allData, filterValues)
    var hasFilters = hasActiveCocFilters(filterValues)
    var totalItems = tabData.length
    var totalUnfiltered = allData.length

    // Summary counts (before filtering)
    var notSubmittedCount = allData.filter(c => c.submissionStatus === 'Not submitted').length
    var pendingCount = allData.filter(c => c.reviewStatus === 'Pending' && c.submissionStatus !== 'Not submitted').length
    var completedCount = allData.filter(c => c.reviewStatus === 'Approved' || c.reviewStatus === 'Queried' || c.reviewStatus === 'Cancelled').length

    // Check for assignment success banner
    var justAssigned = req.session.data['coc-just-assigned']
    if (justAssigned) {
      delete req.session.data['coc-just-assigned']
    }

    // Pagination
    var resolvedBase = targetBasePath || baseRedirect
    const totalPages = Math.ceil(totalItems / itemsPerPage) || 1
    const currentPage = Math.max(1, Math.min(parseInt(req.query.page) || 1, totalPages))
    const startIndex = (currentPage - 1) * itemsPerPage
    const paginatedData = tabData.slice(startIndex, startIndex + itemsPerPage)
    const pagination = buildPagination(currentPage, totalPages, resolvedBase)

    return {
      version: version,
      tabData: paginatedData,
      hasFilters: hasFilters,
      pagination: pagination,
      currentPage: currentPage,
      totalPages: totalPages,
      totalItems: totalItems,
      totalUnfiltered: totalUnfiltered,
      notSubmittedCount: notSubmittedCount,
      pendingCount: pendingCount,
      completedCount: completedCount,
      scenarioActive: scenarioActive,
      regulators: regulators,
      justAssigned: justAssigned
    }
  }

  // ============================================
  // POST: Filter form submission (used by sidebar/MoJ filter variants)
  // ============================================
  router.post(basePath, function (req, res) {
    res.redirect(baseRedirect)
  })

  // ============================================
  // GET: Design variant — MoJ filter pattern
  // URL: /v3/certificates-of-compliance/certificates-of-compliance--moj-filters
  // ============================================
  var mojFiltersPath = '/certificates-of-compliance/certificates-of-compliance--moj-filters'
  var mojFiltersTemplate = version + '/certificates-of-compliance/certificates-of-compliance--moj-filters'

  router.get(mojFiltersPath, function (req, res) {
    try {
      var context = buildListPageContext(req, '/' + version + mojFiltersPath)
      res.render(mojFiltersTemplate, context)
    } catch (error) {
      console.error('Error in certificates-of-compliance--moj-filters route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  router.post(mojFiltersPath, function (req, res) {
    res.redirect('/' + version + mojFiltersPath)
  })

  // ============================================
  // GET: Design variant — Top filter bar
  // URL: /v3/certificates-of-compliance/certificates-of-compliance--top-filters
  // ============================================
  var topFiltersPath = '/certificates-of-compliance/certificates-of-compliance--top-filters'
  var topFiltersTemplate = version + '/certificates-of-compliance/certificates-of-compliance--top-filters'

  router.get(topFiltersPath, function (req, res) {
    try {
      var context = buildListPageContext(req, '/' + version + topFiltersPath)
      res.render(topFiltersTemplate, context)
    } catch (error) {
      console.error('Error in certificates-of-compliance--top-filters route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  router.post(topFiltersPath, function (req, res) {
    res.redirect('/' + version + topFiltersPath)
  })

  // ============================================
  // GET: Design variant — Unified status filter
  // URL: /v3/certificates-of-compliance/certificates-of-compliance--unified-status
  // ============================================
  var unifiedStatusPath = '/certificates-of-compliance/certificates-of-compliance--unified-status'
  var unifiedStatusTemplate = version + '/certificates-of-compliance/certificates-of-compliance--unified-status'

  router.get(unifiedStatusPath, function (req, res) {
    try {
      var context = buildListPageContext(req, '/' + version + unifiedStatusPath)
      res.render(unifiedStatusTemplate, context)
    } catch (error) {
      console.error('Error in certificates-of-compliance--unified-status route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  router.post(unifiedStatusPath, function (req, res) {
    res.redirect('/' + version + unifiedStatusPath)
  })

  // ============================================
  // GET: Design variant — Receipt + Decision two-filter
  // URL: /v3/certificates-of-compliance/certificates-of-compliance--receipt-decision
  // ============================================
  var receiptDecisionPath = '/certificates-of-compliance/certificates-of-compliance--receipt-decision'
  var receiptDecisionTemplate = version + '/certificates-of-compliance/certificates-of-compliance--receipt-decision'

  router.get(receiptDecisionPath, function (req, res) {
    try {
      var context = buildListPageContext(req, '/' + version + receiptDecisionPath)
      res.render(receiptDecisionTemplate, context)
    } catch (error) {
      console.error('Error in certificates-of-compliance--receipt-decision route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  router.post(receiptDecisionPath, function (req, res) {
    res.redirect('/' + version + receiptDecisionPath)
  })

  // ============================================
  // GET: Design variant — Task-first quick filters
  // URL: /v3/certificates-of-compliance/certificates-of-compliance--task-filters
  // ============================================
  var taskFiltersPath = '/certificates-of-compliance/certificates-of-compliance--task-filters'
  var taskFiltersTemplate = version + '/certificates-of-compliance/certificates-of-compliance--task-filters'

  router.get(taskFiltersPath, function (req, res) {
    try {
      // Map task segment to submission/review filter keys
      var segment = req.session.data['coc-task-segment'] || 'all'

      // Clear segment-derived filters before re-applying
      // (keep user-set filters like obligation, org-type, assigned-to)
      delete req.session.data['coc-submission-status']
      delete req.session.data['coc-review-status']

      if (segment === 'awaiting-review') {
        req.session.data['coc-review-status'] = 'Pending'
        req.session.data['coc-submission-status'] = ['Submitted', 'Late']
      } else if (segment === 'not-yet-submitted') {
        req.session.data['coc-submission-status'] = 'Not submitted'
      } else if (segment === 'submitted-late') {
        req.session.data['coc-submission-status'] = 'Late'
      } else if (segment === 'completed') {
        req.session.data['coc-review-status'] = ['Approved', 'Queried', 'Cancelled']
      }
      // 'all' leaves both unset — shows everything

      var context = buildListPageContext(req, '/' + version + taskFiltersPath)
      context.activeSegment = segment
      res.render(taskFiltersTemplate, context)
    } catch (error) {
      console.error('Error in certificates-of-compliance--task-filters route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  router.post(taskFiltersPath, function (req, res) {
    res.redirect('/' + version + taskFiltersPath)
  })

  // ============================================
  // GET: Design variant — Minimal filters (search + type only)
  // URL: /v3/certificates-of-compliance/certificates-of-compliance--minimal-filters
  // ============================================
  var minimalFiltersPath = '/certificates-of-compliance/certificates-of-compliance--minimal-filters'
  var minimalFiltersTemplate = version + '/certificates-of-compliance/certificates-of-compliance--minimal-filters'

  router.get(minimalFiltersPath, function (req, res) {
    try {
      var segment = req.session.data['coc-task-segment'] || 'all'

      delete req.session.data['coc-submission-status']
      delete req.session.data['coc-review-status']

      if (segment === 'awaiting-review') {
        req.session.data['coc-review-status'] = 'Pending'
        req.session.data['coc-submission-status'] = ['Submitted', 'Late']
      } else if (segment === 'not-yet-submitted') {
        req.session.data['coc-submission-status'] = 'Not submitted'
      } else if (segment === 'completed') {
        req.session.data['coc-review-status'] = ['Approved', 'Queried', 'Cancelled']
      }

      var context = buildListPageContext(req, '/' + version + minimalFiltersPath)
      context.activeSegment = segment
      res.render(minimalFiltersTemplate, context)
    } catch (error) {
      console.error('Error in certificates-of-compliance--minimal-filters route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  router.post(minimalFiltersPath, function (req, res) {
    res.redirect('/' + version + minimalFiltersPath)
  })

  router.get('/certificates-of-compliance/certificates-of-compliance-clear-minimal-filters', function (req, res) {
    clearCocFilters(req.session.data)
    delete req.session.data['coc-task-segment']
    res.redirect('/' + version + minimalFiltersPath)
  })

  // Clear filters for task-filters variant
  router.get('/certificates-of-compliance/certificates-of-compliance-clear-task-filters', function (req, res) {
    clearCocFilters(req.session.data)
    delete req.session.data['coc-task-segment']
    res.redirect('/' + version + taskFiltersPath)
  })

  // ============================================
  // GET: Main list page — Tab-based navigation
  // Server-driven tabs: filters data based on ?coc-tab= param
  // ============================================
  router.get(basePath, function (req, res) {
    try {
      // Read tab from query string directly — Prototype Kit stores query
      // params in session, so req.session.data['coc-tab'] persists across
      // requests. We need the fresh value from the current URL.
      var url = require('url')
      var parsedUrl = url.parse(req.url, true)
      var activeTab = parsedUrl.query['coc-tab'] || 'review'

      // Clear from session to prevent stale tab state
      delete req.session.data['coc-tab']

      // Scenario mode toggle
      if (req.query.scenario === 'late-submissions') {
        req.session.data['coc-scenario-late'] = true
      }
      if (req.query.scenario === 'clear') {
        delete req.session.data['coc-scenario-late']
      }
      var scenarioActive = req.session.data['coc-scenario-late'] || false

      var allCerts = certificatesData.certificates || {}
      var sessionOverrides = req.session.data['coc-status-overrides'] || {}
      var regulators = getAllRegulators()
      var regMap = {}
      regulators.forEach(function (r) { regMap[r.id] = r.name })

      // Build full combined data (no pagination, no filters)
      var allData = getAllCertificates(allCerts, sessionOverrides, scenarioActive)

      // Seed activity log if not yet initialised (before allocations so queried check works)
      if (req.session.data['coc-activity-log'] === undefined) {
        req.session.data['coc-activity-log'] = buildSeedActivityLog()
      }

      // Seed allocations on first visit
      if (req.session.data['v3-coc-allocations'] === undefined) {
        var allocations = {}
        var submittedCerts = allData.filter(c => c.submissionStatus !== 'Not submitted' && c.reviewStatus === 'Pending')
        var seedCount = Math.min(6, submittedCerts.length)
        for (var si = 0; si < seedCount; si++) {
          allocations[submittedCerts[si].orgId] = regulators[si % 3].id
        }

        // Ensure previously queried orgs are always assigned
        var seedLog = req.session.data['coc-activity-log'] || {}
        Object.keys(seedLog).forEach(function (orgId) {
          var wasQueried = seedLog[orgId].some(function (e) { return e.type === 'Queried' })
          if (wasQueried && !allocations[orgId]) {
            allocations[orgId] = regulators[Object.keys(allocations).length % 3].id
          }
        })

        req.session.data['v3-coc-allocations'] = allocations
      }

      // Enrich with allocation data
      var currentAllocations = req.session.data['v3-coc-allocations'] || {}
      allData = allData.map(function (cert) {
        var regId = currentAllocations[cert.orgId]
        return Object.assign({}, cert, {
          assignedTo: regId ? (regMap[regId] || null) : null,
          assignedToId: regId || null
        })
      })

      // Enrich with previously-queried flag from activity log
      var activityLog = req.session.data['coc-activity-log'] || {}
      allData = allData.map(function (cert) {
        var log = activityLog[cert.orgId] || []
        var wasQueried = log.some(function (entry) { return entry.type === 'Queried' })
        return Object.assign({}, cert, { previouslyQueried: wasQueried })
      })

      // Search filter (applied before tab filter so counts reflect search)
      var searchTerm = (parsedUrl.query['coc-search'] || '').trim()
      delete req.session.data['coc-search']

      var searchedData = allData
      if (searchTerm) {
        var term = searchTerm.toLowerCase()
        searchedData = allData.filter(function (c) {
          return c.orgName.toLowerCase().includes(term) ||
            c.orgId.toLowerCase().includes(term)
        })
      }

      // Counts from searched dataset (update when search narrows results)
      var reviewCount = searchedData.filter(function (c) {
        return c.submissionStatus !== 'Not submitted' && c.submissionStatus !== 'Late' && c.reviewStatus === 'Pending'
      }).length
      var inProgressCount = searchedData.filter(function (c) {
        return c.submissionStatus === 'Not submitted' || c.submissionStatus === 'Late'
      }).length
      var completedCount = searchedData.filter(function (c) {
        return c.reviewStatus === 'Approved' || c.reviewStatus === 'Queried' || c.reviewStatus === 'Cancelled'
      }).length

      // Filter data for the active tab
      var filteredData
      if (activeTab === 'in-progress') {
        filteredData = searchedData.filter(function (c) {
          return c.submissionStatus === 'Not submitted' || c.submissionStatus === 'Late'
        })

        // Sort by lowest obligation percentage first (most urgent)
        filteredData.sort(function (a, b) {
          return (a.obligationPercent || 0) - (b.obligationPercent || 0)
        })
      } else if (activeTab === 'completed') {
        filteredData = searchedData.filter(function (c) {
          return c.reviewStatus === 'Approved' || c.reviewStatus === 'Queried' || c.reviewStatus === 'Cancelled'
        })
      } else {
        filteredData = searchedData.filter(function (c) {
          return c.submissionStatus !== 'Not submitted' && c.submissionStatus !== 'Late' && c.reviewStatus === 'Pending'
        })

        // Sort: not-met first, then by submission date (earliest first)
        filteredData.sort(function (a, b) {
          // Obligation: not-met (0) before met (1)
          var aObl = a.obligationStatus === 'not-met' ? 0 : 1
          var bObl = b.obligationStatus === 'not-met' ? 0 : 1
          if (aObl !== bObl) return aObl - bObl

          // Then chronological (earliest submission first)
          var aDate = a.submissionDate ? new Date(a.submissionDate) : new Date(0)
          var bDate = b.submissionDate ? new Date(b.submissionDate) : new Date(0)
          return aDate - bDate
        })
      }

      // Check for assignment success banner
      var justAssigned = req.session.data['coc-just-assigned']
      if (justAssigned) {
        delete req.session.data['coc-just-assigned']
      }

      res.render(templatePath, {
        version: version,
        activeTab: activeTab,
        tabData: filteredData,
        totalItems: filteredData.length,
        reviewCount: reviewCount,
        inProgressCount: inProgressCount,
        completedCount: completedCount,
        scenarioActive: scenarioActive,
        regulators: regulators,
        justAssigned: justAssigned,
        searchTerm: searchTerm
      })
    } catch (error) {
      console.error('Error in certificates-of-compliance route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  // ============================================
  // GET: Legacy --tabs URL redirect
  // ============================================
  router.get('/certificates-of-compliance/certificates-of-compliance--tabs', function (req, res) {
    var qs = require('url').parse(req.url).search || ''
    res.redirect(baseRedirect + qs)
  })

  // ============================================
  // POST: Assign certificates to regulator
  // ============================================
  router.post('/certificates-of-compliance/assign-certificates', function (req, res) {
    // Read from session.data — Prototype Kit auto-store filters out _unchecked
    // values, whereas req.body still contains them raw
    var selectedOrgIds = req.session.data['selected-certificates'] || []
    if (typeof selectedOrgIds === 'string') selectedOrgIds = [selectedOrgIds]

    if (selectedOrgIds.length === 0) {
      return res.redirect(baseRedirect)
    }

    // Assign to current user
    var currentUser = req.session.data['currentUser']
    var assignToId = (currentUser && currentUser.id) || 'current-user'
    var assignToName = (currentUser && currentUser.name) || 'you'

    if (!req.session.data['v3-coc-allocations']) {
      req.session.data['v3-coc-allocations'] = {}
    }
    selectedOrgIds.forEach(function (orgId) {
      req.session.data['v3-coc-allocations'][orgId] = assignToId
    })

    req.session.data['coc-just-assigned'] = {
      count: selectedOrgIds.length,
      regulatorName: assignToName
    }

    // Clear form data from session
    delete req.session.data['selected-certificates']
    delete req.session.data['coc-assign-tab']

    // Redirect back to the correct page and tab
    var returnPath = req.body['coc-assign-return']
    var fromTab = req.body['coc-assign-tab']
    if (returnPath) {
      res.redirect('/' + version + returnPath)
    } else if (fromTab) {
      res.redirect(baseRedirect + '?coc-tab=' + fromTab)
    } else {
      res.redirect(baseRedirect)
    }
  })

  // ============================================
  // GET: Clear filters
  // ============================================
  router.get(clearPath, function (req, res) {
    clearCocFilters(req.session.data)
    res.redirect(baseRedirect)
  })

  // ============================================
  // GET: Certificate detail page
  // ============================================
  var detailPath = '/certificates-of-compliance/certificate-details'
  var detailTemplatePath = version + '/certificates-of-compliance/certificate-details'

  router.get(detailPath, async function (req, res) {
    try {
      var orgId = req.query.orgId
      var activeSection = req.query.section || 'materials'
      var allCerts = certificatesData.certificates || {}
      var cert = allCerts[orgId]

      if (!cert) {
        return res.redirect(baseRedirect)
      }

      // Seed activity log on first visit
      if (req.session.data['coc-activity-log'] === undefined) {
        req.session.data['coc-activity-log'] = buildSeedActivityLog()
      }

      // Apply session status override if actioned this session
      var sessionOverrides = req.session.data['coc-status-overrides'] || {}
      var actionData = sessionOverrides[orgId] || null
      if (actionData) {
        cert = Object.assign({}, cert, {
          reviewStatus: actionData.reviewStatus,
          reviewedBy: actionData.reviewedBy || cert.reviewedBy,
          reviewDate: actionData.actionDate || cert.reviewDate
        })
      }

      // Allocation lookup for assignee
      var detailAllocations = req.session.data['v3-coc-allocations'] || {}
      var detailRegulators = getAllRegulators()
      var detailRegMap = {}
      detailRegulators.forEach(function (r) { detailRegMap[r.id] = r.name })
      var assignedToName = detailAllocations[orgId] ? (detailRegMap[detailAllocations[orgId]] || null) : null

      // Material breakdown and obligation status
      var breakdown = getMaterialBreakdown(cert.materials)
      var obligationStatus = getObligationStatus(cert.materials)

      // CH validation for signer
      var validationResult = null
      var formattedOfficers = []
      var personResult = null

      if (cert.signer && cert.companyNumber) {
        try {
          var cacheKey = 'v3-coc-validation-results'
          if (!req.session.data[cacheKey]) {
            req.session.data[cacheKey] = {}
          }

          var cached = req.session.data[cacheKey][orgId]

          if (cached) {
            validationResult = cached.validationResult
            formattedOfficers = cached.formattedOfficers
            personResult = cached.personResult
          } else {
            var profileResult = await getCompanyProfile(cert.companyNumber)
            var officersResult = await getCompanyOfficers(cert.companyNumber)

            validationResult = {
              companyStatus: buildCompanyStatus(profileResult, cert.orgName)
            }

            var signerAsPerson = {
              id: 'signer-' + cert.orgId,
              name: cert.signer.name,
              type: 'Approved person',
              role: cert.signer.role
            }

            var officers = (officersResult.success && officersResult.data)
              ? officersResult.data.officers
              : []

            personResult = validatePerson(signerAsPerson, officers)

            formattedOfficers = []
            for (var i = 0; i < officers.length; i++) {
              formattedOfficers.push({
                formattedName: formatOfficerName(officers[i].name),
                role: officers[i].role,
                appointedOn: officers[i].appointedOn
              })
            }

            if (personResult.matchedOfficer) {
              personResult.formattedMatchedName = formatOfficerName(personResult.matchedOfficer.name)
            }

            req.session.data[cacheKey][orgId] = {
              validationResult: validationResult,
              formattedOfficers: formattedOfficers,
              personResult: personResult
            }
          }
        } catch (chError) {
          console.error('CH validation error for cert', orgId, ':', chError.message)
          validationResult = null
          formattedOfficers = []
          personResult = null
        }
      }

      // Signer vs registration approved person comparison
      var signerDiffers = false
      var submissions = submissionsData
      var registration = submissions.find(function (s) { return s.orgId === cert.orgId })

      if (registration && registration.persons && cert.signer) {
        var approvedPerson = registration.persons.find(function (p) {
          return p.type === 'Approved person'
        })
        if (approvedPerson && approvedPerson.name !== cert.signer.name) {
          signerDiffers = true
        }
      }

      // Session flag checks for banners
      var showApprovalBanner = req.session.data['coc-just-approved'] === orgId
      var showQueryBanner = req.session.data['coc-just-queried'] === orgId
      var showCancelBanner = req.session.data['coc-just-cancelled'] === orgId
      var showContactBanner = req.session.data['coc-just-contacted'] === orgId

      var showNoteBanner = req.session.data['coc-just-noted'] === orgId
      if (showNoteBanner) delete req.session.data['coc-just-noted']

      var showEmailBanner = req.session.data['coc-just-emailed'] === orgId
      if (showEmailBanner) delete req.session.data['coc-just-emailed']

      if (showContactBanner) delete req.session.data['coc-just-contacted']
      if (showApprovalBanner) delete req.session.data['coc-just-approved']
      if (showQueryBanner) delete req.session.data['coc-just-queried']
      if (showCancelBanner) delete req.session.data['coc-just-cancelled']

      res.render(detailTemplatePath, {
        version: version,
        cert: cert,
        breakdown: breakdown,
        obligationStatus: obligationStatus,
        personResult: personResult,
        validationResult: validationResult,
        formattedOfficers: formattedOfficers,
        signerDiffers: signerDiffers,
        showCompanyWarning: false,
        showApprovalBanner: showApprovalBanner,
        showQueryBanner: showQueryBanner,
        showCancelBanner: showCancelBanner,
        showContactBanner: showContactBanner,
        showNoteBanner: showNoteBanner,
        showEmailBanner: showEmailBanner,
        actionData: actionData,
        activityLog: (req.session.data['coc-activity-log'] || {})[orgId] || [],
        scenarioActive: req.session.data['coc-scenario-late'] || false,
        assignedToName: assignedToName,
        activeSection: activeSection
      })
    } catch (error) {
      console.error('Error in certificate-details route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  // ============================================
  // GET: Approve certificate confirm page
  // ============================================
  var approvePath = '/certificates-of-compliance/approve-certificate'
  router.get(approvePath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(baseRedirect)
    }
    res.render(version + '/certificates-of-compliance/approve-certificate', {
      version: version,
      cert: cert,
      orgId: orgId
    })
  })

  // ============================================
  // POST: Approve certificate
  // ============================================
  router.post(approvePath, function (req, res) {
    var orgId = req.body.orgId
    var allCerts = certificatesData.certificates || {}
    if (!orgId || !allCerts[orgId]) return res.redirect(baseRedirect)

    req.session.data['coc-just-approved'] = orgId
    if (!req.session.data['coc-status-overrides']) {
      req.session.data['coc-status-overrides'] = {}
    }
    var currentUser = req.session.data['currentUser']
    req.session.data['coc-status-overrides'][orgId] = {
      reviewStatus: 'Approved',
      actionDate: todayFormatted(),
      reviewedBy: (currentUser && currentUser.name) || 'Current user'
    }

    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: todayFormatted(),
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Approved',
      note: 'Certificate approved.'
    })
    req.session.data['coc-activity-log'] = log

    res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId)
  })

  // ============================================
  // GET: Query certificate form page
  // ============================================
  var queryPath = '/certificates-of-compliance/query-certificate'
  router.get(queryPath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(baseRedirect)
    }
    var breakdown = getMaterialBreakdown(cert.materials)
    res.render(version + '/certificates-of-compliance/query-certificate', {
      version: version,
      cert: cert,
      orgId: orgId,
      breakdown: breakdown
    })
  })

  // ============================================
  // POST: Query certificate
  // ============================================
  router.post(queryPath, function (req, res) {
    var orgId = req.body.orgId
    if (!orgId || !(certificatesData.certificates || {})[orgId]) return res.redirect(baseRedirect)

    var queriedMaterials = req.body['queried-materials'] || []
    if (typeof queriedMaterials === 'string') queriedMaterials = [queriedMaterials]
    var reason = req.body['query-reason'] || ''

    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    var breakdown = cert ? getMaterialBreakdown(cert.materials) : []
    var queriedMaterialLabels = breakdown
      .filter(function (m) { return queriedMaterials.indexOf(m.materialKey) !== -1 })
      .map(function (m) { return m.materialLabel })
      .join(', ')

    req.session.data['coc-just-queried'] = orgId
    if (!req.session.data['coc-status-overrides']) {
      req.session.data['coc-status-overrides'] = {}
    }
    var currentUser = req.session.data['currentUser']
    req.session.data['coc-status-overrides'][orgId] = {
      reviewStatus: 'Queried',
      actionDate: todayFormatted(),
      reviewedBy: (currentUser && currentUser.name) || 'Current user',
      reason: reason,
      queriedMaterials: queriedMaterials,
      queriedMaterialLabels: queriedMaterialLabels
    }

    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: todayFormatted(),
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Queried',
      note: reason,
      queriedMaterials: queriedMaterials,
      queriedMaterialLabels: queriedMaterialLabels
    })
    req.session.data['coc-activity-log'] = log

    res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId)
  })

  // ============================================
  // GET: Cancel certificate form page
  // ============================================
  var cancelPath = '/certificates-of-compliance/cancel-certificate'
  router.get(cancelPath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(baseRedirect)
    }
    res.render(version + '/certificates-of-compliance/cancel-certificate', {
      version: version,
      cert: cert,
      orgId: orgId
    })
  })

  // ============================================
  // POST: Cancel certificate
  // ============================================
  router.post(cancelPath, function (req, res) {
    var orgId = req.body.orgId
    if (!orgId || !(certificatesData.certificates || {})[orgId]) return res.redirect(baseRedirect)

    var reason = req.body['cancel-reason'] || ''
    var cancelNote = req.body['cancel-note'] || ''
    var resubmission = req.body['resubmission'] === 'yes'

    // Map reason codes to labels
    var reasonLabels = {
      'data-error': 'Packaging data has been resubmitted',
      'incorrect-signer': 'Signed by incorrect approved person',
      'obligation-change': 'Obligation has changed since submission',
      'duplicate': 'Duplicate submission',
      'other': 'Other'
    }
    var reasonLabel = reasonLabels[reason] || reason

    req.session.data['coc-just-cancelled'] = orgId
    if (!req.session.data['coc-status-overrides']) {
      req.session.data['coc-status-overrides'] = {}
    }
    var currentUser = req.session.data['currentUser']
    req.session.data['coc-status-overrides'][orgId] = {
      reviewStatus: 'Cancelled',
      actionDate: todayFormatted(),
      reviewedBy: (currentUser && currentUser.name) || 'Current user',
      reason: reasonLabel,
      cancelNote: cancelNote,
      resubmissionRequested: resubmission
    }

    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    log[orgId].push({
      date: todayFormatted(),
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Cancelled',
      note: 'Reason: ' + reasonLabel + (cancelNote ? '. Note to organisation: ' + cancelNote : ''),
      resubmissionRequested: resubmission
    })
    req.session.data['coc-activity-log'] = log

    // Clear form data from session
    delete req.session.data['cancel-reason']
    delete req.session.data['cancel-note']
    delete req.session.data['resubmission']

    res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId)
  })

  // ============================================
  // GET: Add note form
  // ============================================
  var addNotePath = '/certificates-of-compliance/add-note'
  router.get(addNotePath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(baseRedirect)
    }
    res.render(version + '/certificates-of-compliance/add-note', {
      version: version,
      cert: cert,
      orgId: orgId
    })
  })

  // ============================================
  // POST: Add note
  // ============================================
  router.post(addNotePath, function (req, res) {
    var orgId = req.body.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!orgId || !cert) return res.redirect(baseRedirect)

    var noteSubject = req.body['note-subject']
    var noteBody = req.body['note-body']

    // Validate required fields
    var errors = {}
    if (!noteSubject || noteSubject.trim() === '') errors['note-subject'] = 'Enter a subject'
    if (!noteBody || noteBody.trim() === '') errors['note-body'] = 'Enter a note'

    if (Object.keys(errors).length > 0) {
      return res.render(version + '/certificates-of-compliance/add-note', {
        version: version,
        cert: cert,
        orgId: orgId,
        errors: errors
      })
    }

    // Append to activity log
    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: todayFormatted(),
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Note',
      subject: noteSubject,
      note: noteBody
    })
    req.session.data['coc-activity-log'] = log

    // Set banner flag
    req.session.data['coc-just-noted'] = orgId

    // Clear form data from session
    delete req.session.data['note-subject']
    delete req.session.data['note-body']

    // Redirect to detail page Activity section
    res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId + '&section=activity')
  })

  // ============================================
  // GET: Email organisation — Step 1 (template selection)
  // ============================================
  var emailPath = '/certificates-of-compliance/email-organisation'
  router.get(emailPath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(baseRedirect)
    }
    res.render(version + '/certificates-of-compliance/email-organisation', {
      version: version,
      cert: cert,
      orgId: orgId
    })
  })

  // ============================================
  // POST: Email organisation — Step 1 (validate template, pre-populate, redirect to edit)
  // ============================================
  router.post(emailPath, function (req, res) {
    var orgId = req.body.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!orgId || !cert) return res.redirect(baseRedirect)

    var template = req.body['email-template']

    // Validate template selection
    if (!template) {
      return res.render(version + '/certificates-of-compliance/email-organisation', {
        version: version,
        cert: cert,
        orgId: orgId,
        errors: { 'email-template': 'Select an email template' }
      })
    }

    var currentUser = req.session.data['currentUser']
    var content = getEmailTemplateContent(template, cert, currentUser)

    req.session.data['coc-email-template'] = template
    req.session.data['coc-email-subject'] = content.subject
    req.session.data['coc-email-body'] = content.body
    req.session.data['coc-email-orgId'] = orgId

    res.redirect('/v3/certificates-of-compliance/email-edit?orgId=' + orgId)
  })

  // ============================================
  // GET: Email edit — Step 2
  // ============================================
  var emailEditPath = '/certificates-of-compliance/email-edit'
  router.get(emailEditPath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(baseRedirect)
    }

    var templateLabels = {
      'guidance': 'Guidance',
      'reminder': 'Reminder',
      'query': 'Query',
      'warning': 'Warning'
    }

    // Pass material breakdown for query template
    var breakdown = []
    var isQueryTemplate = req.session.data['coc-email-template'] === 'query'
    if (isQueryTemplate) {
      breakdown = getMaterialBreakdown(cert.materials)
    }

    res.render(version + '/certificates-of-compliance/email-edit', {
      version: version,
      cert: cert,
      orgId: orgId,
      emailTemplate: req.session.data['coc-email-template'],
      emailTemplateLabel: templateLabels[req.session.data['coc-email-template']] || req.session.data['coc-email-template'],
      emailSubject: req.session.data['coc-email-subject'] || '',
      emailBody: req.session.data['coc-email-body'] || '',
      isQueryTemplate: isQueryTemplate,
      breakdown: breakdown
    })
  })

  // ============================================
  // POST: Email edit — Step 2 (validate, store edits, redirect to check)
  // ============================================
  router.post(emailEditPath, function (req, res) {
    var orgId = req.body.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!orgId || !cert) return res.redirect(baseRedirect)

    var subject = req.body['coc-email-subject']
    var body = req.body['coc-email-body']

    // Validate
    var errors = {}
    if (!subject || subject.trim() === '') errors['coc-email-subject'] = 'Enter a subject'
    if (!body || body.trim() === '') errors['coc-email-body'] = 'Enter an email message'

    if (Object.keys(errors).length > 0) {
      var templateLabels = {
        'guidance': 'Guidance',
        'reminder': 'Reminder',
        'query': 'Query',
        'warning': 'Warning'
      }
      var isQueryTemplate = req.session.data['coc-email-template'] === 'query'
      var breakdown = isQueryTemplate ? getMaterialBreakdown(cert.materials) : []
      return res.render(version + '/certificates-of-compliance/email-edit', {
        version: version,
        cert: cert,
        orgId: orgId,
        emailTemplate: req.session.data['coc-email-template'],
        emailTemplateLabel: templateLabels[req.session.data['coc-email-template']] || req.session.data['coc-email-template'],
        emailSubject: subject || '',
        emailBody: body || '',
        isQueryTemplate: isQueryTemplate,
        breakdown: breakdown,
        errors: errors
      })
    }

    req.session.data['coc-email-subject'] = subject
    req.session.data['coc-email-body'] = body

    // Store query-specific fields
    if (req.session.data['coc-email-template'] === 'query') {
      var queriedMaterials = req.body['queried-materials'] || []
      if (typeof queriedMaterials === 'string') queriedMaterials = [queriedMaterials]
      req.session.data['coc-email-queried-materials'] = queriedMaterials
      req.session.data['coc-email-mark-queried'] = req.body['mark-as-queried']
    }

    res.redirect('/v3/certificates-of-compliance/email-check?orgId=' + orgId)
  })

  // ============================================
  // GET: Email check — Step 3 (check your email summary)
  // ============================================
  var emailCheckPath = '/certificates-of-compliance/email-check'
  router.get(emailCheckPath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(baseRedirect)
    }

    var templateLabels = {
      'guidance': 'Guidance',
      'reminder': 'Reminder',
      'query': 'Query',
      'warning': 'Warning'
    }

    res.render(version + '/certificates-of-compliance/email-check', {
      version: version,
      cert: cert,
      orgId: orgId,
      emailTemplate: req.session.data['coc-email-template'],
      emailTemplateLabel: templateLabels[req.session.data['coc-email-template']] || req.session.data['coc-email-template'],
      emailSubject: req.session.data['coc-email-subject'] || '',
      emailBody: req.session.data['coc-email-body'] || '',
      emailRecipient: cert.orgName
    })
  })

  // ============================================
  // POST: Email send — Step 3 confirm (record in activity log, redirect with banner)
  // ============================================
  router.post(emailCheckPath, function (req, res) {
    var orgId = req.body.orgId
    if (!orgId || !(certificatesData.certificates || {})[orgId]) return res.redirect(baseRedirect)

    var template = req.session.data['coc-email-template']
    var subject = req.session.data['coc-email-subject']
    var body = req.session.data['coc-email-body']

    var templateLabels = {
      'guidance': 'Guidance',
      'reminder': 'Reminder',
      'query': 'Query',
      'warning': 'Warning'
    }

    // Record in activity log
    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: todayFormatted(),
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Email',
      emailTemplate: templateLabels[template] || template,
      subject: subject,
      note: body
    })

    // If query template and "mark as queried" selected, change status
    if (template === 'query' && req.session.data['coc-email-mark-queried'] === 'yes') {
      if (!req.session.data['coc-status-overrides']) {
        req.session.data['coc-status-overrides'] = {}
      }

      var queriedMaterials = req.session.data['coc-email-queried-materials'] || []
      var allCertsForLabels = certificatesData.certificates || {}
      var certForLabels = allCertsForLabels[orgId]
      var breakdown = certForLabels ? getMaterialBreakdown(certForLabels.materials) : []
      var queriedMaterialLabels = breakdown
        .filter(function (m) { return queriedMaterials.indexOf(m.materialKey) !== -1 })
        .map(function (m) { return m.materialLabel })
        .join(', ')

      req.session.data['coc-status-overrides'][orgId] = {
        reviewStatus: 'Queried',
        actionDate: todayFormatted(),
        reviewedBy: (currentUser && currentUser.name) || 'Current user',
        reason: subject,
        queriedMaterials: queriedMaterials,
        queriedMaterialLabels: queriedMaterialLabels
      }

      log[orgId].push({
        date: todayFormatted(),
        user: (currentUser && currentUser.name) || 'Current user',
        type: 'Queried',
        note: 'Submission marked as queried. Materials: ' + (queriedMaterialLabels || 'none specified'),
        queriedMaterials: queriedMaterials,
        queriedMaterialLabels: queriedMaterialLabels
      })

      req.session.data['coc-just-queried'] = orgId
    } else {
      req.session.data['coc-just-emailed'] = orgId
    }

    req.session.data['coc-activity-log'] = log

    // Clear email flow session data
    delete req.session.data['coc-email-template']
    delete req.session.data['coc-email-subject']
    delete req.session.data['coc-email-body']
    delete req.session.data['coc-email-orgId']
    delete req.session.data['coc-email-queried-materials']
    delete req.session.data['coc-email-mark-queried']

    // Redirect to detail page Activity section
    res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId + '&section=activity')
  })

  // ============================================
  // DEPRECATED: Contact producer routes — replaced by email-organisation flow in Phase 21
  // contact-producer.njk template retained for reference
  // ============================================
  var contactPath = '/certificates-of-compliance/contact-producer'
  // router.get(contactPath, function (req, res) {
  //   var orgId = req.query.orgId
  //   var allCerts = certificatesData.certificates || {}
  //   var cert = allCerts[orgId]
  //   if (!cert) {
  //     return res.redirect(baseRedirect)
  //   }
  //   res.render(version + '/certificates-of-compliance/contact-producer', {
  //     version: version,
  //     cert: cert,
  //     orgId: orgId
  //   })
  // })

  // router.post(contactPath, function (req, res) {
  //   var orgId = req.body.orgId
  //   if (!orgId || !(certificatesData.certificates || {})[orgId]) return res.redirect(baseRedirect)
  //
  //   var method = req.body['contact-method']
  //   var notes = req.body['contact-notes']
  //
  //   // Validate required fields
  //   var errors = {}
  //   if (!method) errors['contact-method'] = 'Select how you contacted the producer'
  //   if (!notes || notes.trim() === '') errors['contact-notes'] = 'Enter details of the contact'
  //
  //   if (Object.keys(errors).length > 0) {
  //     var allCerts = certificatesData.certificates || {}
  //     var cert = allCerts[orgId]
  //     return res.render(version + '/certificates-of-compliance/contact-producer', {
  //       version: version,
  //       cert: cert || {},
  //       orgId: orgId,
  //       errors: errors
  //     })
  //   }
  //
  //   var log = req.session.data['coc-activity-log'] || {}
  //   if (!log[orgId]) log[orgId] = []
  //   var currentUser = req.session.data['currentUser']
  //   log[orgId].push({
  //     date: todayFormatted(),
  //     user: (currentUser && currentUser.name) || 'Current user',
  //     type: 'Contact',
  //     method: method,
  //     note: notes
  //   })
  //   req.session.data['coc-activity-log'] = log
  //
  //   req.session.data['coc-just-contacted'] = orgId
  //
  //   delete req.session.data['contact-method']
  //   delete req.session.data['contact-notes']
  //
  //   res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId)
  // })
}

module.exports = {
  registerCocRoutes
}
