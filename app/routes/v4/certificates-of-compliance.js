// ============================================
// V4 — CERTIFICATES AND STATEMENTS OF COMPLIANCE, WITH ALLOCATION
// ============================================
//
// v4's own copy of the CSoC allocation journey (forked from
// app/routes/v3/allocation.js on 16 Oct 2026), so v4 can change it without
// touching v3. app/routes/v4/cdp-migration.js builds one instance of it, with
// the admin user and basic user journeys and bulk distribute.
//
// Exports: createCsocAllocation
// ============================================

var certificatesData = require('../../lib/data/current-shape').certificates
var allSubmissions = require('../../lib/data/current-shape').submissions
var cocUtils = require('../../lib/coc-utils')
var cocReport = require('../../lib/coc-report')
var pageContent = require('../../lib/page-content')
var teamConfig = require('../../data/team-config.json')
var formatDisplayDate = require('../../utils/date-utils').formatDisplayDate
var getObligationStatus = cocUtils.getObligationStatus
var getMaterialBreakdown = cocUtils.getMaterialBreakdown
var getObligationPercent = cocUtils.getObligationPercent
var filterBySearch = cocUtils.filterBySearch
var version = 'v4'

// Shared allocation view layer — the same components, column set and tab shape
// the registration, packaging data and approved persons lists render. What is
// particular to certificates is declared in allocation-workflows.js, not in a
// copy of the page. See app/views/v4/includes/allocation/.
var workflows = require('../../lib/v4/allocation-workflows')
var workloadLib = require('../../lib/v4/allocation-workload')
var listView = require('../../lib/v4/allocation-list-view')
var allocationLayer = require('../../lib/v4/allocation-layer')
var searchTermRules = require('../../lib/v4/search-term')
var certificateState = require('../../lib/state/certificates')
var caseIds = require('../../lib/v4/csoc-case-ids')
var WF = workflows.certificates
// The relevant year the list page is scoped to ("2026 relevant year" in the
// caption). Used to name export files.
var COMPLIANCE_YEAR = '2026'

// ============================================
// ONE CSoC ALLOCATION JOURNEY, AS A FACTORY
// ============================================
//
// Everything from here to module.exports is one CSoC allocation journey,
// built by createCsocAllocation(opts). A view is found at the route root's
// path under app/views/v4. The self-organising and preassigned personas came
// across with the fork and are not registered by v4.
// The body is left unindented so its history stays readable.
//
// opts:
//   routeRoot           URL root under /v4 (default /certificates-of-compliance/allocation)
//   keyPrefix           session key prefix for allocation state (default m3-)
//   statusOverridesKey  where accept and cancel decisions are held (default
//                       mvp-coc-status-overrides, shared with main)
//   onPersona(req, key) called after the journey sets its persona
//   routeFilter(path)   register only the routes it returns true for
// Oldest (or newest) first on a sort key, then organisation name A–Z either
// way, as the live service breaks ties. The keys hold no name, so on a click
// the table's own A–Z tiebreak decides between equal values too.
function byKeyThenName (key, newest) {
  return function (a, b) {
    var c = String(a[key] || '').localeCompare(String(b[key] || ''))
    return (newest ? -c : c) || String(a.orgName).localeCompare(String(b.orgName))
  }
}

function createCsocAllocation (opts) {
opts = opts || {}
var ROUTE_ROOT = opts.routeRoot || '/certificates-of-compliance/allocation'
var KEY_PREFIX = opts.keyPrefix || 'm3-'
var STATUS_OVERRIDES_KEY = opts.statusOverridesKey || 'mvp-coc-status-overrides'
// The admin journey's folder: all-users for first release, admin-user in the
// exploration (briefs/2026-12-09-v4-csoc-all-users.md).
var ADMIN = opts.admin || 'admin-user'
// Where the shared details, accept and cancel templates sit: first release's
// folder, which the exploration renders too. The admin list is all-users'.
var VIEW = version + (opts.viewRoot || ROUTE_ROOT)
// A stable iteration (briefs/2026-12-14-stable-iterations.md): the all users
// journey under its own folder, with its own list and details templates, no
// assign to others, no Previous years, and no home page feature flags.
var STABLE = !!opts.stable
var ADMIN_LIST = VIEW + (STABLE ? '/' + ADMIN : '/all-users') + '/certificates'
// Its words are the all users list's, so a wording change reaches both (Q1).
var ADMIN_LIST_WORDS = VIEW + '/all-users/certificates'
var DETAILS_VIEW = VIEW + (STABLE ? '/' + ADMIN : '') + '/certificate-details'
// The all users pages follow the case management model (brief
// 2026-11-26-case-management-model.md, Phase 1). They pick a case by its
// production case id, in addresses, forms and checkboxes (D5): inside,
// everything stays keyed by orgId and register() translates on the way in.
// Nothing decided sits in a work tab (R02). The explorations keep their rules.
var CASE_MODEL = ADMIN === 'all-users' || STABLE
// The id a link or form carries for this certificate.
function caseRef (orgId) {
  return CASE_MODEL ? { name: 'caseId', value: caseIds.caseIdFor(orgId) || '' } : { name: 'orgId', value: String(orgId) }
}
function caseQuery (orgId) {
  var ref = caseRef(orgId)
  return ref.name + '=' + encodeURIComponent(ref.value)
}
// A case that is not there, or is another nation's (enrichCertificates keeps
// only the regulator's own), gets the one not-found page (D3, S18, S20). The
// explorations keep sending it to the list.
function caseNotFound (res, listUrl) {
  if (!CASE_MODEL) return res.redirect(listUrl)
  res.status(404).render(version + '/not-found', { version: version })
}
// The admin list's workflow: its links and checkboxes carry the case id.
var LIST_WF = CASE_MODEL ? Object.create(WF, { idField: { value: 'caseId' }, idParam: { value: 'caseId' } }) : WF
// The case pages an old ?orgId= address is sent on from.
var CASE_PAGES = /^\/[^/]+\/(certificate-details|accept-certificate|cancel-certificate|cancel-certificate-check|cancel-certificate-email-preview|cancelled-submission|email-cancelled|assign-case-to-me|unassign-case)$/

var SESSION_KEYS = {
  ALLOCATIONS: KEY_PREFIX + 'allocations',
  DN_ALLOCATIONS: KEY_PREFIX + 'dn-allocations',
  PA_ALLOCATIONS: KEY_PREFIX + 'pa-allocations',
  PA_ASSIGN_TO: KEY_PREFIX + 'pa-assign-to',
  PA_ASSIGN_SELECTION: KEY_PREFIX + 'pa-assign-selection',
  PA_ASSIGN_CONFIRMATION: KEY_PREFIX + 'pa-assign-confirmation',
  PROPOSED: KEY_PREFIX + 'proposed-allocations',
  SUCCESS_BANNER: KEY_PREFIX + 'allocation-success',
  ASSIGN_ERROR: KEY_PREFIX + 'assign-error',
  COMMENT_ERROR: KEY_PREFIX + 'comment-error',
  // A note refused as too long, kept so the field shows it again (R14).
  COMMENT_TEXT: KEY_PREFIX + 'comment-text',
  STATUS_OVERRIDES: STATUS_OVERRIDES_KEY,
  COMMENTS: KEY_PREFIX + 'case-comments',
  UNASSIGN_EVENTS: KEY_PREFIX + 'unassign-events',
  ACCEPT_SUCCESS: KEY_PREFIX + 'accept-success',
  // Assign to me or Unassign from the details page: its banner, once.
  ASSIGN_SUCCESS: KEY_PREFIX + 'detail-assign-success',
  UNASSIGN_SUCCESS: KEY_PREFIX + 'detail-unassign-success',
  CANCEL_SUCCESS: KEY_PREFIX + 'cancel-success',
  // A decision that did not save (CS-07). Set by ?v4-save-fails=yes on any page.
  SAVE_FAILED: KEY_PREFIX + 'save-failed',
  CANCEL_REASON: KEY_PREFIX + 'cancel-reason',
  // The admin list's tab, so details' back link returns to it.
  TAB: KEY_PREFIX + 'tab'
}

// Cancelling a certificate in any journey that shares this decision store
// releases it from this journey's allocations too.
certificateState.registerAllocationBags(STATUS_OVERRIDES_KEY, [SESSION_KEYS.ALLOCATIONS, SESSION_KEYS.DN_ALLOCATIONS, SESSION_KEYS.PA_ALLOCATIONS])

// Allocation through the shared v4 layer, as registration, packaging data and
// approved people do: one implementation of who holds what, and of assign,
// unassign and bulk assign. What is particular to certificates is passed in:
// a team per producer type, the journey's own seed, the persona, and the
// activity timeline entry each assign records. Its session keys are this
// journey's own, so the detail pages and the cancel flow read the same bag.
var alloc = allocationLayer.createAllocation({
  key: 'csoc',
  keyPrefix: KEY_PREFIX,
  urlBase: '/' + version + ROUTE_ROOT + '/' + ADMIN,
  distributeUrlBase: '/' + version + ROUTE_ROOT,
  listPage: 'certificates',
  idField: 'orgId',
  rowLabelField: 'orgName',
  // Read on each use, so an edit to the words shows on the next page load.
  get headlineHeading () {
    var panelWords = pageContent.pageContent('v4/includes/allocation/panel')
    return panelWords.certificates.headlineHeading
  },
  subNavParam: 'producer-type',
  normaliseSubNav: function (value) { return value === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer' },
  activeStatuses: [],
  // Submitted and waiting for review: the work the admin user allocates.
  isActive: function (cert) {
    return cert.submissionStatus !== 'Not submitted' && cert.submissionStatus !== 'Late' && cert.reviewStatus === 'Pending'
  },
  allRows: function (req) { return enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}) },
  rowsFor: function (req, lane) {
    return enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}).filter(function (c) { return c.type === lane })
  },
  // Only certificates of the lane posted: a stale form cannot reach the other.
  knownRows: function (req, lane) {
    return enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}).filter(function (c) {
      return c.type === lane && (SHOW_NOT_SUBMITTED || isSubmitted(c)) &&
        // A cancelled case is final (R02, S7). An Accepted one can still be
        // taken to cancel it: the reopen design keeps this (user, 14 Dec 2026,
        // briefs/2026-12-09-reopen-closed-case.md).
        (!CASE_MODEL || c.reviewStatus !== 'Cancelled')
    })
  },
  teamFor: function (req, lane) { return getTeamMembers(lane) },
  oldestFirst: byKeyThenName('submittedAt'),
  nameFor: function (id) {
    var hit = getAllTeamMembers().filter(function (m) { return m.id === id })[0]
    return hit ? hit.name : null
  },
  workloadFor: function (req, lane, rows, members) {
    return getWorkloadBreakdown(rows, req.session.data[SESSION_KEYS.ALLOCATIONS] || {}, members)
  },
  seed: function (req) { seedAllocationsIfEmpty(req) },
  enter: function (req) { applyPersonaForJourney(req, 'team-lead') },
  // Assign takes the free cases and reports the rest (R06)
  partialAssign: CASE_MODEL,
  onAllocate: function (req, orgId, byName, toName) { recordAllocationEvent(req, orgId, byName, toName) }
})

// A deduped list of searchable producers (by orgId) drawn from the raw
// submissions data — enough to resolve a search to the single producer view.
// Mirrors the basic-user homepage producer search.
function loadSearchableOrgs () {
  var byId = {}
  allSubmissions.forEach(function (s) {
    if (!s.orgId || byId[s.orgId]) return
    byId[s.orgId] = { orgName: s.orgName, orgId: String(s.orgId), refNumber: s.refNumber || '' }
  })
  return Object.keys(byId).map(function (id) { return byId[id] })
}

// Read ?org-search= and return the term plus matching orgs (name / ID /
// reference substring), rendered inline beneath the search box.
function buildProducerSearch (req) {
  var searchTerm = String(req.query['org-search'] || '').trim()
  var searchResults = []
  if (searchTerm) {
    var q = searchTerm.toLowerCase()
    searchResults = loadSearchableOrgs().filter(function (o) {
      return String(o.orgName || '').toLowerCase().indexOf(q) !== -1 ||
             String(o.orgId || '').toLowerCase().indexOf(q) !== -1 ||
             String(o.refNumber || '').toLowerCase().indexOf(q) !== -1
    }).sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })
  }
  return { searchTerm: searchTerm, searchResults: searchResults }
}

// ============================================
// Cancel reason templates
// ============================================
//
// The cancel reasons v4 offers. Their words are in v4's words files (see
// cancelTemplateFor); main keeps its own in lib/data/certificates.js.
var CANCEL_REASON_TEMPLATES = require('../../lib/data/certificates').CANCEL_REASON_TEMPLATES

// ============================================
// HELPERS: Accept / Cancel guards (ported from v3 main-coc.js)
// ============================================
//
// The decisions details offers, so a page reached by URL, or a form posted a
// second time with the browser's Back button, cannot act on a record that has
// moved on. Accept needs a submitted Pending record; cancel a submitted one
// still Pending or already Accepted (cancelling after the deadline is allowed).
// v4 case management has no "Not submitted": a case exists only once something
// is submitted (user, 20 Nov 2026, briefs/2026-11-20-v4-no-not-submitted.md).
// The code stays so it can come back on client feedback: true shows it again.
var SHOW_NOT_SUBMITTED = false

function isSubmitted (cert) {
  return cert.submissionStatus !== 'Not submitted' && cert.submissionStatus !== 'Late'
}
function canAccept (cert) {
  return isSubmitted(cert) && cert.reviewStatus === 'Pending'
}
function canCancel (cert) {
  return isSubmitted(cert) && (cert.reviewStatus === 'Pending' || cert.reviewStatus === 'Accepted')
}

// The reason's words: its label as on the cancel page's radios (a scheme's
// read 'Compliance scheme …'), so the label recorded and emailed says the
// same, and the email's two paragraphs. Keyed by the reason, which
// CANCEL_REASON_TEMPLATES still lists; v3 keeps its own words there.
function cancelTemplateFor (reasonKey, cert) {
  if (!CANCEL_REASON_TEMPLATES[reasonKey]) return undefined
  var cancelWords = pageContent.load('v4/certificates-of-compliance/cancel-certificate')
  var emailWords = pageContent.load('v4/certificates-of-compliance/cancel-certificate-email-preview')
  var commonWords = pageContent.load('v4/certificates-of-compliance/includes/common')
  var who = cert.type === 'compliance-scheme' ? commonWords.complianceScheme : commonWords.producer
  return { label: pageContent.fill(cancelWords.options[reasonKey].label, who), note: emailWords.reasons[reasonKey].note, note2: emailWords.reasons[reasonKey].note2 }
}

// The reason chosen on the cancel page, held for that producer only, so one
// left from another producer's abandoned cancel cannot carry over.
function heldCancelReason (req, cert) {
  var held = req.session.data[SESSION_KEYS.CANCEL_REASON]
  return held && held.orgId === cert.orgId && CANCEL_REASON_TEMPLATES[held.reason] ? held.reason : null
}

// The list's tabs, so ?tab= can only name one that exists. Cancelled only
// while its feature flag is on.
var LIST_TAB_IDS = WF.tabs.map(function (t) { return t.id })
// The search, for a list's sort and page links, so it stays on screen.
function searchQuery (req) {
  var term = req.query['mvp-coc-search']
  return term ? '&mvp-coc-search=' + encodeURIComponent(String(term)) : ''
}

function validTab (tab, cancelledTabOn) {
  if (!cancelledTabOn) return LIST_TAB_IDS.indexOf(tab) !== -1 ? tab : null
  // Assigned to me is merged into the team tab, so its links open that, as
  // do its two tables' own ids.
  if (tab === 'mine' || tab === 'team-mine' || tab === 'team-others') return 'team'
  return LIST_TAB_IDS.indexOf(tab) !== -1 || tab === 'cancelled' ? tab : null
}

// Feature flag (?a21-cancelled-tab=on, or the home page's feature flags):
// Completed becomes Accepted, and cancellations get their own tab with main's
// columns. So five tabs fit at 960, Assigned to me and Assigned to others merge
// into one Assigned tab of two tables, Assigned to me then Assigned to others,
// each sorted as the team tab always was (brief
// 2026-11-12-v4-certificates-tabs-wrap). Tabs keep the ids 'team' and
// 'completed' so their columns and buttons are unchanged.
// A function, not a constant, so the words are read when the page is built.
function cancelledTabSpecs (words) {
  var statusWords = pageContent.load('v4/certificates-of-compliance/includes/status-tags')
  var panelWords = pageContent.load('v4/includes/allocation/panel')
  return WF.tabs.filter(function (t) { return t.id !== 'mine' }).map(function (t) {
    if (t.id === 'team') {
      return Object.assign({}, t, { label: panelWords.assigned, summaryText: words.assignedTab.summaryText })
    }
    return t.id !== 'completed' ? t : Object.assign({}, t, {
      label: statusWords.submissionStatus.Accepted,
      summaryText: words.acceptedTab.summaryText,
      captionText: words.acceptedTab.caption,
      emptyText: words.acceptedTab.empty
    })
  })
}

// ============================================
// ACCEPT / CANCEL JOURNEY — one set of routes per persona
// ============================================
//
// The same flow and templates for every persona, routed through the persona's
// base so back and forward stay in its journey. Decisions go into the shared
// STATUS_OVERRIDES store, so a case reads the same on every page.
//   persona        URL segment (admin-user, basic-user, self-organising, preassigned)
//   personaKey     what applyPersonaForJourney takes
//   allocationKey  the allocation bag a cancelled case leaves
function registerDecisionRoutes (router, persona, personaKey, allocationKey) {
  var base = '/' + version + ROUTE_ROOT + '/' + persona
  var path = ROUTE_ROOT + '/' + persona
  // The two v4 personas share the layer's allocations; the unmounted ones
  // keep their own rules.
  var holderOnly = persona === ADMIN || persona === 'basic-user'
  var view = VIEW

  function detailsUrl (orgId) {
    return base + '/certificate-details?' + caseQuery(orgId)
  }

  // The record with this session's decisions applied, or null once it has
  // redirected: to the list when unknown, to details when `allowed` says no.
  function certFor (req, res, orgId, allowed) {
    var cert = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
      .find(function (c) { return c.orgId === orgId })
    if (!cert) { caseNotFound(res, base + '/certificates'); return null }
    if (allowed && !allowed(cert)) { res.redirect(detailsUrl(orgId)); return null }
    // Only the person a certificate is assigned to can accept or cancel it,
    // at every step (user, 2 Dec 2026). The details page says why.
    if (allowed && holderOnly && !alloc.holds(req, orgId)) {
      alloc.refuse(req, orgId)
      res.redirect(detailsUrl(orgId))
      return null
    }
    return cert
  }

  function locals (cert, extra) {
    return Object.assign({ cert: cert, orgId: cert.orgId, caseRef: caseRef(cert.orgId), journeyBase: base, version: version }, extra || {})
  }

  function reasonLocals (cert, reasonKey) {
    var template = cancelTemplateFor(reasonKey, cert)
    return locals(cert, {
      reasonKey: reasonKey,
      reasonLabel: template.label,
      reasonNote: template.note,
      reasonNote2: pageContent.fill(template.note2, { signerName: (cert.signer && cert.signer.name) || '' })
    })
  }

  // The error a form shows when posted with nothing chosen. A screen wall
  // card shows it by GET (wallError), on its throwaway session only.
  function acceptErrors () {
    var acceptWords = pageContent.load('v4/certificates-of-compliance/accept-certificate')
    var errText = acceptWords.errors.required
    return {
      errors: {
        summary: [{ text: errText, href: '#confirm-accept' }],
        confirmAccept: { text: errText }
      }
    }
  }

  // Names the document as the page's legend does: a compliance scheme files a statement.
  function cancelErrors (cert) {
    var cancelWords = pageContent.load('v4/certificates-of-compliance/cancel-certificate')
    var commonWords = pageContent.load('v4/certificates-of-compliance/includes/common')
    var cancelError = pageContent.fill(cancelWords.errors.required, cert.type === 'compliance-scheme' ? commonWords.complianceScheme : commonWords.producer)
    return {
      errors: {
        summary: [{ text: cancelError, href: '#cancel-reason' }],
        cancelReason: { text: cancelError }
      }
    }
  }

  router.get(path + '/accept-certificate', function (req, res) {
    applyPersonaForJourney(req, personaKey)
    var cert = certFor(req, res, req.query.orgId, canAccept)
    if (!cert) return
    res.render(view + '/accept-certificate', locals(cert, wallError(req) ? acceptErrors() : null))
  })

  router.post(path + '/accept-certificate', function (req, res) {
    var orgId = req.body.orgId
    var cert = certFor(req, res, orgId, canAccept)
    if (!cert) return
    var choice = req.body['confirm-accept']
    if (choice !== 'yes' && choice !== 'no') {
      return res.render(view + '/accept-certificate', locals(cert, acceptErrors()))
    }
    if (choice !== 'yes') return res.redirect(detailsUrl(orgId))
    if (saveFails(req, orgId)) return res.redirect(detailsUrl(orgId))
    certificateState.accept(req, SESSION_KEYS.STATUS_OVERRIDES, orgId, _nextEventMs(req, orgId))
    // A final decision: the certificate is held by no one from now on.
    if (holderOnly) alloc.release(req, orgId)
    req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] = orgId
    res.redirect(detailsUrl(orgId))
  })

  router.get(path + '/cancel-certificate', function (req, res) {
    applyPersonaForJourney(req, personaKey)
    var cert = certFor(req, res, req.query.orgId, canCancel)
    if (!cert) return
    res.render(view + '/cancel-certificate', locals(cert, wallError(req) ? cancelErrors(cert) : null))
  })

  router.post(path + '/cancel-certificate', function (req, res) {
    var orgId = req.body.orgId
    var cert = certFor(req, res, orgId, canCancel)
    if (!cert) return
    var reason = req.body['cancel-reason']
    if (!CANCEL_REASON_TEMPLATES[reason]) {
      return res.render(view + '/cancel-certificate', locals(cert, cancelErrors(cert)))
    }
    req.session.data[SESSION_KEYS.CANCEL_REASON] = { orgId: orgId, reason: reason }
    res.redirect(base + '/cancel-certificate-check?' + caseQuery(orgId))
  })

  router.get(path + '/cancel-certificate-check', function (req, res) {
    applyPersonaForJourney(req, personaKey)
    var cert = certFor(req, res, req.query.orgId, canCancel)
    if (!cert) return
    // No reason chosen for this producer yet, so ask for one.
    var reasonKey = heldCancelReason(req, cert)
    if (!reasonKey) return res.redirect(base + '/cancel-certificate?' + caseQuery(cert.orgId))
    res.render(view + '/cancel-certificate-check', reasonLocals(cert, reasonKey))
  })

  // Read-only preview of the cancellation email, from the check page. ?reason=
  // lets the index deep-link to one template.
  router.get(path + '/cancel-certificate-email-preview', function (req, res) {
    applyPersonaForJourney(req, personaKey)
    var cert = certFor(req, res, req.query.orgId)
    if (!cert) return
    var reasonKey = CANCEL_REASON_TEMPLATES[req.query.reason] ? req.query.reason : (heldCancelReason(req, cert) || 'incorrect-signer')
    res.render(view + '/cancel-certificate-email-preview', reasonLocals(cert, reasonKey))
  })

  router.post(path + '/cancel-certificate-confirm', function (req, res) {
    var orgId = req.body.orgId
    // Already cancelled — a second Confirm and send, from the Back button.
    var cert = certFor(req, res, orgId, canCancel)
    if (!cert) return
    var reasonKey = req.body['cancel-reason']
    if (!CANCEL_REASON_TEMPLATES[reasonKey]) {
      return res.redirect(base + '/cancel-certificate?' + caseQuery(orgId))
    }
    if (saveFails(req, orgId)) return res.redirect(detailsUrl(orgId))
    certificateState.cancel(req, SESSION_KEYS.STATUS_OVERRIDES, orgId, cancelTemplateFor(reasonKey, cert), _nextEventMs(req, orgId))
    // The re-submission the producer now owes is fresh, unassigned work, so it
    // returns to the pot rather than staying with whoever cancelled it. The
    // cancelled submission stays on their own table.
    returnCancelledCaseToPot(req, allocationKey, orgId)
    delete req.session.data[SESSION_KEYS.CANCEL_REASON]
    req.session.data[SESSION_KEYS.CANCEL_SUCCESS] = orgId
    res.redirect(detailsUrl(orgId))
  })

  // A Previous years link: the certificate or statement as the producer saw
  // it. v4's own copy of main's page (CSOC-02). A bad address (unknown
  // organisation, a year with no certificate) returns to this journey.
  if (!STABLE) router.get(path + '/producer-certificate', function (req, res) {
    var orgId = req.query.orgId
    var year = parseInt(req.query.year, 10)
    var cert = certFor(req, res, orgId)
    if (!cert) return
    var entry = buildPreviousCertificates(cert).find(function (e) { return e.year === year })
    if (!entry || entry.submissionStatus !== 'Submitted') return res.redirect(detailsUrl(orgId))
    res.render(view + '/producer-certificate', locals(cert, producerCertificateLocals(cert, entry, year)))
  })

  // A cancelled submission, as it was when it was cancelled (CSOC-02): the
  // details page in its cancelled state. ?cancellation=<n> picks which, oldest
  // first; without it, the most recent. Nothing cancelled: back to details.
  router.get(path + '/cancelled-submission', function (req, res) {
    applyPersonaForJourney(req, personaKey)
    var cert = certFor(req, res, req.query.orgId)
    if (!cert) return
    var data = cancelledSubmissionLocals(alloc.stamp(req, [cert])[0], req.query.cancellation, submissionUrlsFor(cert, base))
    if (!data) return res.redirect(detailsUrl(cert.orgId))
    res.render(persona === ADMIN ? DETAILS_VIEW : view + '/certificate-details', locals(data.cert, Object.assign(data, { cancelledSnapshot: true })))
  })

  // The cancellation email sent to the producer. v4's own copy of main's page
  // (CSOC-02).
  router.get(path + '/email-cancelled', function (req, res) {
    applyPersonaForJourney(req, personaKey)
    var cert = certFor(req, res, req.query.orgId)
    if (!cert) return
    // A cancellation made in this session holds its reason and note in the
    // overrides; one in the data has them on the certificate.
    var override = (req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})[cert.orgId] || {}
    res.render(view + '/email-cancelled', locals(cert, {
      cancelReason: override.cancelReason || cert.cancelReason || null,
      cancelNote: override.cancelNote || cert.cancelNote || null
    }))
  })
}

// The prototype has no back end to fail, so ?v4-save-fails=yes stands in for a
// decision that does not save: nothing changes and details shows an error.
function saveFails (req, orgId) {
  if (req.session.data['v4-save-fails'] !== 'yes') return false
  req.session.data[SESSION_KEYS.SAVE_FAILED] = orgId
  return true
}

// ============================================
// v4's copies of main's cancelled submission and producer certificate pages
// (CSOC-02, decided 18 Nov 2026). Copied from app/routes/v3/main-coc.js
// (getCancelledSubmissionData, the producer-certificate route and the two
// historical helpers) so v4 can change them without touching main.
// ============================================

// The cancelled submission's snapshot: the cert overlaid with that
// cancellation's own details. Null when nothing was cancelled.
function cancelledSubmissionLocals (cert, at, urls) {
  var cancellations = (cert.submissionHistory || []).filter(function (entry) {
    return entry.action === 'Cancelled'
  })
  if (!cancellations.length) return null

  at = parseInt(at, 10)
  var entry = (at >= 0 && cancellations[at]) ? cancellations[at] : cancellations[cancellations.length - 1]
  // Only the submission the producer is on now owns the cert's submission date.
  var isCurrent = cert.reviewStatus === 'Cancelled' &&
    entry === cancellations[cancellations.length - 1]

  // When this submission arrived — the date the history table and the report
  // give it. Its time is known only when the date is the cert's own.
  var cancelledEvents = cocUtils.buildEventLog(cert, urls).filter(function (event) {
    return event.action === 'Cancelled'
  })
  var submittedOn = (cancelledEvents[cancellations.indexOf(entry)] || {}).submittedDateIso || null
  var ownParsed = cert.submissionDate ? new Date(cert.submissionDate) : null
  var ownDate = ownParsed && !isNaN(ownParsed.getTime()) ? ownParsed.toISOString().split('T')[0] : null
  var keepsTime = isCurrent && submittedOn && submittedOn === ownDate

  var snapshot = Object.assign({}, cert, {
    reviewStatus: 'Cancelled',
    reviewedBy: entry.by || null,
    reviewDate: entry.date || null,
    actionTime: entry.time || null,
    cancelReason: entry.reason || cert.cancelReason || null,
    submissionDate: submittedOn,
    submissionTime: keepsTime ? cert.submissionTime : null,
    // Whoever holds the case holds its current submission, not an earlier one.
    allocatedToName: isCurrent ? cert.allocatedToName : null,
    // The current year up to and including this cancellation; its own is unlinked.
    submissionHistory: buildCurrentYearHistory(cert, cancellations.indexOf(entry), urls)
  })

  return {
    cert: snapshot,
    obligationStatus: snapshot.obligationStatus,
    breakdown: snapshot.breakdown,
    isMonitoring: false
  }
}

function historicalHash (seed) {
  var h = 0
  for (var i = 0; i < seed.length; i++) {
    h = ((h << 5) - h) + seed.charCodeAt(i)
    h = h & h
  }
  return Math.abs(h)
}

// A material breakdown consistent with the year's overall status: Met means
// every material met; Not met means at least one material not met.
function buildHistoricalBreakdown (cert, year, isMet) {
  if (!cert.breakdown || cert.breakdown.length === 0) return []

  if (isMet) {
    return cert.breakdown.map(function (m) {
      var acquired = Math.max(m.acquiredTonnes || 0, m.obligationTonnes || 0)
      return Object.assign({}, m, {
        acquiredTonnes: acquired,
        awaitingTonnes: 0,
        shortfall: 0,
        status: 'met'
      })
    })
  }

  var alreadyHasShortfall = cert.breakdown.some(function (m) { return m.status === 'not-met' })
  if (alreadyHasShortfall) return cert.breakdown

  // Only a material with an obligation can fall short of it.
  var candidates = []
  cert.breakdown.forEach(function (m, idx) { if ((m.obligationTonnes || 0) > 0) candidates.push(idx) })
  if (candidates.length === 0) return cert.breakdown
  var pickIdx = candidates[historicalHash(cert.orgId + '-shortfall-' + year) % candidates.length]
  return cert.breakdown.map(function (m, idx) {
    if (idx === pickIdx) {
      var shortfall = Math.max(1, Math.round((m.obligationTonnes || 0) * 0.15))
      var obligation = m.obligationTonnes || 0
      return Object.assign({}, m, {
        acquiredTonnes: Math.max(0, obligation - shortfall),
        awaitingTonnes: 0,
        shortfall: shortfall,
        status: 'not-met'
      })
    }
    return m
  })
}

// Everything comes off the Previous years row for that year, so the page
// cannot disagree with the row that linked to it.
function producerCertificateLocals (cert, entry, year) {
  var isMet = entry.obligationStatus === 'Met'
  var breakdown = buildHistoricalBreakdown(cert, year, isMet)

  var certWords = pageContent.load('v4/certificates-of-compliance/producer-certificate')
  var materialWords = pageContent.load('v4/certificates-of-compliance/includes/materials')

  function row (label, obligation, awaiting, accepted) {
    var outstanding = Math.max(0, obligation - accepted)
    return { label: label, obligation: obligation, awaiting: awaiting, accepted: accepted, outstanding: outstanding, met: outstanding === 0 }
  }
  function totals (rows) {
    return rows.reduce(function (t, r) {
      t.obligation += r.obligation
      t.awaiting += r.awaiting
      t.accepted += r.accepted
      t.outstanding += r.outstanding
      return t
    }, { label: certWords.table.totals, obligation: 0, awaiting: 0, accepted: 0, outstanding: 0 })
  }

  var materialRows = breakdown.map(function (m) {
    return row(materialWords.materials[m.materialKey], m.obligationTonnes || 0, m.awaitingTonnes || 0, m.acquiredTonnes || 0)
  })
  var materialTotals = totals(materialRows)
  materialTotals.met = materialTotals.outstanding === 0

  // Glass splits into remelt (75%) and remaining glass, as on details.
  var glass = breakdown.find(function (m) { return m.materialKey === 'glass' }) || {}
  var glassObligation = glass.obligationTonnes || 0
  var glassAwaiting = glass.awaitingTonnes || 0
  var glassAccepted = glass.acquiredTonnes || 0
  var remelt = row(certWords.glass.remelt, Math.round(glassObligation * 0.75), Math.round(glassAwaiting * 0.75), Math.round(glassAccepted * 0.75))
  var remaining = row(certWords.glass.remaining, glassObligation - remelt.obligation, glassAwaiting - remelt.awaiting, glassAccepted - remelt.accepted)
  var glassRows = [remelt, remaining]
  var glassTotals = totals(glassRows)
  glassTotals.met = glassTotals.outstanding === 0

  return {
    cert: cert,
    year: year,
    isStatement: cert.type === 'compliance-scheme',
    isMet: isMet,
    reg43Met: entry.reg43Status === 'Compliant',
    submissionDate: entry.submissionDate,
    nameOnAccount: (cert.contact && cert.contact.name) || '',
    signatoryName: (cert.signer && cert.signer.name) || '',
    materialRows: materialRows,
    materialTotals: materialTotals,
    glassRows: glassRows,
    glassTotals: glassTotals
  }
}

// A cancellation ends the current submission; the producer must make a
// re-submission. That re-submission is fresh, unassigned work, so it returns to
// the allocation pot for the team lead to re-allocate rather than staying with
// the person who cancelled it. Allocation is per-producer (orgId), so clearing
// the producer's entry releases the re-submission. The cancelled submission
// itself still persists with the caseworker who cancelled it — that is derived
// from its own record (reviewedBy), not the live allocation, so releasing the
// allocation does not lose it. Each journey passes its own allocation bag.
// ============================================
// HELPER: Screen wall card state (app/lib/screen-wall.js)
// ============================================
//
// A screen wall card sets up its record with this journey's own helpers, on
// its throwaway session. req.wallCard is set only by the wall's sandbox, so
// these query flags do nothing to a real session.
//   _wallHold=1                 the persona holds the record
//   _wallDecision=accept|cancel the decision is made, with its banner
//   _wallError=1                the accept or cancel form shows its error
function wallError (req) {
  return Boolean(req.wallCard && req.query._wallError)
}

function wallState (req) {
  var orgId = req.wallCard && req.query.orgId ? String(req.query.orgId) : null
  if (!orgId) return
  if (req.query._wallHold) {
    seedAllocationsIfEmpty(req)
    if (!alloc.holds(req, orgId)) {
      alloc.unassignOne(req, orgId)
      alloc.assignOne(req, orgId, (req.session.data.currentUser || {}).id)
    }
  }
  var decision = req.query._wallDecision
  if (decision === 'accept') {
    certificateState.accept(req, SESSION_KEYS.STATUS_OVERRIDES, orgId, _nextEventMs(req, orgId))
    alloc.release(req, orgId)
    req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] = orgId
  } else if (decision === 'cancel') {
    var cert = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}).find(function (c) { return c.orgId === orgId })
    if (!cert) return
    certificateState.cancel(req, SESSION_KEYS.STATUS_OVERRIDES, orgId, cancelTemplateFor(Object.keys(CANCEL_REASON_TEMPLATES)[0], cert), _nextEventMs(req, orgId))
    returnCancelledCaseToPot(req, SESSION_KEYS.ALLOCATIONS, orgId)
    req.session.data[SESSION_KEYS.CANCEL_SUCCESS] = orgId
  }
}

function returnCancelledCaseToPot (req, allocationKey, orgId) {
  if (!orgId) return
  var allocations = req.session.data[allocationKey] || {}
  if (allocations[orgId]) {
    delete allocations[orgId]
    req.session.data[allocationKey] = allocations
  }
}

// ============================================
// HELPER: Case comments (shared across all 3 personas)
// ============================================
//
// Append-only log of case notes per orgId. Visible to all personas.
// Each entry: { id, author, roleLabel, teamLabel, region, timestamp, text }

function getCommentsFor (req, orgId) {
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  var list = bag[orgId] || []
  // Newest first for display.
  return list.slice().sort(function (a, b) {
    return new Date(b.timestamp) - new Date(a.timestamp)
  })
}

function addCommentForUser (req, orgId, text, currentUser) {
  var trimmed = (text || '').trim()
  if (!trimmed || !orgId) return false
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  if (!bag[orgId]) bag[orgId] = []
  // Stamped as the next moment on the case, so it sorts to the top of the
  // newest-first timeline and the dates stay in order.
  var stampMs = _nextEventMs(req, orgId)
  // Kept in the session, so read raw (load).
  var activityWords = pageContent.load('v4/includes/allocation/activity')
  bag[orgId].push({
    id: 'c-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    author: currentUser.name || activityWords.unknownUser,
    roleLabel: currentUser.roleLabel || '',
    teamLabel: currentUser.teamLabel || '',
    region: currentUser.region || '',
    timestamp: new Date(stampMs).toISOString(),
    text: trimmed
  })
  req.session.data[SESSION_KEYS.COMMENTS] = bag
  return true
}

// Read-and-clear the one-time "empty note" error flag, set when a case note
// is submitted blank. Returns true once after a failed submit, then resets.
// true for a blank note, 'tooLong' for one over the limit (R14).
function takeCommentError (req) {
  var flag = req.session.data[SESSION_KEYS.COMMENT_ERROR]
  delete req.session.data[SESSION_KEYS.COMMENT_ERROR]
  return flag || false
}

function takeCommentText (req) {
  var text = req.session.data[SESSION_KEYS.COMMENT_TEXT]
  delete req.session.data[SESSION_KEYS.COMMENT_TEXT]
  return text || ''
}

// The backend's case note limit (R14). Counted as the save stores it:
// trimmed, and a line break the browser sends as two characters counts once,
// as the character count does. How the backend counts is open (Q11).
var NOTE_MAX_LENGTH = 4000
function noteLength (text) {
  return (text || '').trim().replace(/\r\n/g, '\n').length
}

// ============================================
// HELPER: Build the activity timeline for a cert
// ============================================
//
// Builds one chronological list (newest first) from two system-event sources
// plus live notes:
//   - cert.activityLog        — a curated, full timeline seeded on the cert
//     (submitted, assigned, unassigned, cancelled, accepted, and pre-baked
//     notes). When present it is the AUTHORITATIVE source and submissionHistory
//     is ignored here, so the timeline reads exactly as authored.
//   - cert.submissionHistory  — Accepted / Cancelled events, used only as a
//     fallback for certs without an activityLog. Also drives the main detail
//     page's "Current year" table, which is left untouched either way.
//   - The session comments log — live case notes added via the form.
// Every item carries a `kind` ('system' | 'note'). System items also carry a
// normalised `event` ('submitted' | 'assigned' | 'unassigned' | 'accepted' |
// 'cancelled') so the template can build the right bold lead. Display dates
// are strings ("2 November 2026"); session note timestamps are ISO. Both are
// parsed to a sort key so the merged list orders correctly.

function _activitySortTime (dateText, timeText) {
  return new Date((dateText || '') + ' ' + (timeText || '')).getTime() || 0
}

// The sort key (ms) of the most recent activity item for a cert — across its
// seeded activityLog (or submissionHistory fallback) and any live session
// notes. Used to place a newly added note at the top of the timeline.
function _latestActivityMs (req, orgId) {
  var max = 0
  function bump (t) { if (t > max) max = t }
  var cert = certificatesData.certificates[orgId]
  if (cert) {
    var log = cert.activityLog || []
    if (log.length > 0) {
      log.forEach(function (e) { bump(_activitySortTime(e.date, e.time)) })
    } else {
      (cert.submissionHistory || []).forEach(function (e) { bump(_activitySortTime(e.date, e.time)) })
    }
  }
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  ;(bag[orgId] || []).forEach(function (c) { bump(new Date(c.timestamp).getTime() || 0) })
  var ub = req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] || {}
  ;(ub[orgId] || []).forEach(function (e) { bump(_activitySortTime(e.date, e.time)) })
  // Decisions taken in this session.
  var held = (req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})[orgId] || {}
  ;(held.historyEntries || []).forEach(function (e) { bump(_activitySortTime(e.date, e.time)) })
  return max
}

// The next moment on a case's timeline. The data sits later in the cycle than
// the real clock, so "now" would come before the submission: take the moment
// a decision would be dated (the day after the latest date on the record), and
// after everything already on the timeline. Assignments, notes and decisions
// all use it, so they read in the order they were done.
function _nextEventMs (req, orgId) {
  return Math.max(certificateState.clock(req, SESSION_KEYS.STATUS_OVERRIDES, orgId).getTime(), _latestActivityMs(req, orgId) + 60000)
}

// A moment as UK date and 24-hour time ("3 November 2026", "10:15"), whatever
// the server's own time zone, so live events and notes read in UK time.
function _ukDateTime (d) {
  var opts = { timeZone: 'Europe/London' }
  return {
    date: d.toLocaleDateString('en-GB', Object.assign({ day: 'numeric', month: 'long', year: 'numeric' }, opts)),
    time: d.toLocaleTimeString('en-GB', Object.assign({ hour: '2-digit', minute: '2-digit', hour12: false }, opts))
  }
}

// Record an assign (toName given) or unassign event on the case timeline.
// Stamped as the next moment on the case (so it lands at the top of the
// newest-first timeline, the same way notes are) and stored per orgId in the
// session.
function recordAllocationEvent (req, orgId, byName, toName) {
  if (!orgId) return
  var at = _ukDateTime(new Date(_nextEventMs(req, orgId)))
  var bag = req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] || {}
  if (!bag[orgId]) bag[orgId] = []
  // Kept in the session, so read raw (load).
  var activityWords = pageContent.load('v4/includes/allocation/activity')
  bag[orgId].push({ type: toName ? 'assigned' : 'unassigned', to: toName || '', by: byName || activityWords.unknownUser, date: at.date, time: at.time })
  req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] = bag
}

// Format a 24-hour "HH:MM" string into GOV.UK style: 12-hour clock, lowercase
// am/pm, no leading zero, on-the-hour times drop the minutes (11am), and
// 12pm / 12am for noon / midnight. Returns '' for empty input.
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

// Which submission does each event belong to?
//
// Same rule as coc-utils' buildCurrentYearSubmissions — a cancellation closes a
// submission, so every event up to and including the LAST cancellation belongs
// to a closed one, and anything after it belongs to the live submission. The
// rule is applied here rather than reusing that function because the timeline
// reads the curated activityLog where one exists, and the two sources can
// disagree: orgId 100105's activityLog records one cancellation and an
// acceptance, its submissionHistory two cancellations. The timeline has to link
// to the submissions it is actually showing.
//
// Only the submission's own lifecycle events are linked. A note or an
// assignment is commentary about the work, not the submission record.
var LINKED_ACTIVITY_EVENTS = ['submitted', 'accepted', 'cancelled']

function addSubmissionLinks (items, events, cert, urls) {
  if (!urls) return
  var lastCancel = -1
  events.forEach(function (e, i) {
    if (e === 'cancelled') lastCancel = i
  })
  // A cancelled cert's live submission is the one the producer now owes.
  var liveUrl = SHOW_NOT_SUBMITTED && cert && cert.reviewStatus === 'Cancelled'
    ? urls.detailsUrl + '&resubmissionView=not-submitted'
    : urls.detailsUrl
  items.forEach(function (item, i) {
    if (item.kind !== 'system') return
    if (LINKED_ACTIVITY_EVENTS.indexOf(item.event) === -1) return
    item.viewUrl = i <= lastCancel ? urls.snapshotUrl : liveUrl
  })
}

// The bold lead for each system event on the Activity timeline. The shared
// component (v3/includes/allocation/activity.njk) takes these from the route
// so the wording can follow the document type: a scheme's statement, a
// producer's certificate. "Assigned to <name>" is composed by the component.
function activityLabelsFor (cert) {
  // The details page's words (one page for both personas).
  var detailWords = pageContent.load('v4/certificates-of-compliance/certificate-details')
  var commonWords = pageContent.load('v4/certificates-of-compliance/includes/common')
  var who = cert && cert.type === 'compliance-scheme' ? commonWords.complianceScheme : commonWords.producer
  return {
    submitted: pageContent.fill(detailWords.activity.submitted, who),
    unassigned: detailWords.activity.unassigned,
    accepted: pageContent.fill(detailWords.activity.accepted, who),
    cancelled: pageContent.fill(detailWords.activity.cancelled, who)
  }
}

function buildActivityFor (req, orgId, cert, urls) {
  var items = []
  // Shown on the page straight away.
  var activityWords = pageContent.pageContent('v4/includes/allocation/activity')

  // System events. A curated activityLog takes precedence and is the full,
  // authoritative timeline for that cert; otherwise fall back to the
  // accept/cancel submissionHistory that the main page also uses.
  var log = (cert && cert.activityLog) || []
  if (log.length > 0) {
    log.forEach(function (e) {
      if (e.type === 'note') {
        items.push({
          kind: 'note',
          author: e.author || activityWords.unknownUser,
          roleLabel: e.roleLabel || '',
          teamLabel: e.teamLabel || '',
          region: e.region || '',
          text: e.text || '',
          dateText: e.date || '',
          timeText: _displayTime(e.time),
          sortTime: _activitySortTime(e.date, e.time)
        })
      } else {
        items.push(_systemActivityItem(e.type, e))
      }
    })
    addSubmissionLinks(items, log.map(function (e) { return e.type }), cert, urls)
  } else {
    var history = (cert && cert.submissionHistory) || []
    history.forEach(function (e) {
      items.push(_systemActivityItem((e.action || '').toLowerCase(), e))
    })
    addSubmissionLinks(items, history.map(function (e) {
      return (e.action || '').toLowerCase()
    }), cert, urls)
  }

  // Live assign and unassign events (session) — recorded by the allocation
  // actions. Older entries carry no type and are unassigns.
  var unassignBag = req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] || {}
  ;(unassignBag[orgId] || []).forEach(function (e) {
    items.push(_systemActivityItem(e.type || 'unassigned', e))
  })

  // Live case notes (session).
  getCommentsFor(req, orgId).forEach(function (c) {
    var at = _ukDateTime(new Date(c.timestamp))
    items.push({
      kind: 'note',
      author: c.author || activityWords.unknownUser,
      roleLabel: c.roleLabel || '',
      teamLabel: c.teamLabel || '',
      region: c.region || '',
      text: c.text || '',
      timestamp: c.timestamp,
      dateText: at.date,
      timeText: _displayTime(at.time),
      sortTime: new Date(c.timestamp).getTime() || 0
    })
  })

  // Newest first.
  items.sort(function (a, b) { return b.sortTime - a.sortTime })
  return items
}

// ============================================
// HELPER: Build previous-3-years history for a cert
// ============================================
//
// main's own builder, not a copy, so the allocation pages and CDP migration
// 2.1 show the same Previous years as main and option 2. The copy this
// replaced had drifted: a scheme's Not submitted year read differently.
var buildPreviousCertificates = require('../../lib/data/certificates').buildPreviousCertificates
var buildCurrentYearHistory = require('../../lib/data/certificates').buildCurrentYearHistory

function _orgHash (str) {
  var h = 0
  for (var i = 0; i < str.length; i++) {
    h = ((h << 5) - h) + str.charCodeAt(i)
    h = h & h
  }
  return h
}

// ============================================
// HELPER: Enrich certificates with obligation data
// ============================================
//
// main's own, not a copy. Every CSoC journey — main, allocation, and CDP
// migration options 2 and 2.1 — reads certificates.json through this one
// function, so the same producer cannot show a different status, history or
// obligation in one journey from another. The copy this replaced had already
// drifted: it never added the Accepted history entry main does.
// Each regulator's pool holds only the producers in its own nation, so every
// list, count and assignment here reads the filtered set.
var inRegulatorPool = require('../../lib/v4/regulator-nation').inRegulatorPool
var enrichAllCertificates = require('../../lib/data/certificates').enrichCertificates
var buildCurrentYearSubmissions = require('../../lib/data/certificates').buildCurrentYearSubmissions
var buildEventLog = require('../../lib/data/certificates').buildEventLog
var reportWorkbook = require('../../lib/report-workbook')
function enrichCertificates (overrides) {
  return enrichAllCertificates(overrides).filter(function (c) { return inRegulatorPool(c.orgId) })
    .map(function (c) { return Object.assign({}, c, { caseId: caseIds.caseIdFor(c.orgId) }) })
}

// ============================================
// HELPER: Add allocation data to certificates
// ============================================

function addAllocationData (certs, allocations, teamMembers) {
  var memberLookup = {}
  // Resolve names for everyone who could hold a case — caseworkers AND team
  // leads. Most callers pass getTeamMembers() (caseworkers only), so a case a
  // team lead assigned to themselves would show no name; merge in the full
  // roster so it resolves (e.g. "Rachel Adams").
  getAllTeamMembers().concat(teamMembers || []).forEach(function (m) {
    memberLookup[m.id] = m.name
  })

  return certs.map(function (cert) {
    var memberId = allocations[cert.orgId] || null
    return Object.assign({}, cert, {
      allocatedTo: memberId,
      allocatedToName: memberId ? (memberLookup[memberId] || null) : null
    })
  })
}

// ============================================
// HELPER: Get caseworkers for a producer type
// ============================================
//
// Both producer types are worked by v4's one roster of basic users (brief
// 2026-11-17-v4-people-picker, which retired the schemes' own team of four).
function getTeamMembers () {
  return allocationLayer.basicUsers()
}

// The roster plus the team lead(s), for resolving an "Assigned to" name (a
// team lead can hold cases too).
function getAllTeamMembers () {
  return allocationLayer.basicUsers()
    .concat(teamConfig.teams['compliance-schemes'].members['team-lead'] || [])
}

// ============================================
// HELPER: Seed prototype allocations on first visit
// ============================================
//
// Gives the EA caseworker (cs-cw-01) a realistic starting state:
// 10 cases assigned to them, 50 distributed across the other 9
// compliance-schemes caseworkers. Runs once per session — won't
// overwrite once the user has clicked Distribute or Assign.
function seedAllocationsIfEmpty (req) {
  if (req.session.data[SESSION_KEYS.ALLOCATIONS]) return
  var dpTeam = getTeamMembers('direct-producer')
  var csTeam = getTeamMembers('compliance-scheme')
  if ((!dpTeam || dpTeam.length === 0) && (!csTeam || csTeam.length === 0)) return

  // Use only certs that are still in flight (Pending review, submitted) —
  // seeding allocations onto Accepted/Cancelled cases is meaningless.
  var byName = function (a, b) { return a.orgName.localeCompare(b.orgName) }
  var inFlight = enrichCertificates({}).filter(function (c) {
    return c.reviewStatus === 'Pending' &&
      c.submissionStatus !== 'Not submitted' &&
      c.submissionStatus !== 'Late'
  }).sort(byName)

  var allocations = {}

  // Direct producers — worked by the established roster. Give the basic-user
  // persona (cs-cw-01) a realistic starting caseload of 10, then round-robin
  // the next 50 across the rest of the team.
  var dpCerts = inFlight.filter(function (c) { return c.type === 'direct-producer' })
  var di = 0
  for (; di < 10 && di < dpCerts.length; di++) {
    allocations[dpCerts[di].orgId] = dpTeam[0].id
  }
  var dpOthers = dpTeam.slice(1)
  for (var dj = 0; dj < 50 && di < dpCerts.length && dpOthers.length > 0; dj++, di++) {
    allocations[dpCerts[di].orgId] = dpOthers[dj % dpOthers.length].id
  }

  // The admin user works cases alongside the team they run, so seed them a
  // small pending caseload of their own — without it the "[My workload]" row
  // on the team-workload table reads 0 across the board.
  var teamLead = (teamConfig.teams['compliance-schemes'].members['team-lead'] || [])[0]
  if (teamLead) {
    for (var dl = 0; dl < 5 && di < dpCerts.length; dl++, di++) {
      allocations[dpCerts[di].orgId] = teamLead.id
    }
  }

  // A few not-submitted cases are also assigned (the edge case — a caseworker
  // chasing/monitoring before submission), so the team lead's per-caseworker
  // distribution table shows every kind of case, not just pending.
  var dpNotSubmitted = enrichCertificates({}).filter(function (c) {
    return c.type === 'direct-producer' &&
      (c.submissionStatus === 'Not submitted' || c.submissionStatus === 'Late')
  }).sort(byName)
  for (var dn = 0; SHOW_NOT_SUBMITTED && dn < 4 && dn < dpNotSubmitted.length && dpOthers.length > 0; dn++) {
    allocations[dpNotSubmitted[dn].orgId] = dpOthers[dn % dpOthers.length].id
  }

  // Compliance schemes — the basic-user persona (cs-cw-01) carries a
  // compliance-scheme caseload so their "Your tasks" compliance-scheme view is
  // populated. Give cs-cw-01 a starting pile of 5 pending schemes, round-robin
  // a further 4 across the rest of the roster, and leave the rest unallocated
  // to bulk-assign.
  var basicUserId = dpTeam[0].id
  var csCerts = inFlight.filter(function (c) { return c.type === 'compliance-scheme' })
  var ci = 0
  for (; ci < 5 && ci < csCerts.length; ci++) {
    allocations[csCerts[ci].orgId] = basicUserId
  }
  var csOthers = csTeam.slice(1)
  for (var cc = 0; cc < 4 && ci < csCerts.length && csOthers.length > 0; cc++, ci++) {
    allocations[csCerts[ci].orgId] = csOthers[cc % csOthers.length].id
  }

  // A not-submitted compliance scheme also sits with the basic user (chasing
  // before submission), mirroring the direct-producer edge case above.
  var csNotSubmitted = enrichCertificates({}).filter(function (c) {
    return c.type === 'compliance-scheme' &&
      (c.submissionStatus === 'Not submitted' || c.submissionStatus === 'Late')
  }).sort(byName)
  for (var cn = 0; SHOW_NOT_SUBMITTED && cn < 1 && cn < csNotSubmitted.length; cn++) {
    allocations[csNotSubmitted[cn].orgId] = basicUserId
  }

  // Once actioned, a certificate is held by no one (user, 2 Dec 2026), so
  // accepted and cancelled certificates are not seeded to anyone. Who
  // decided each is kept on its own record (reviewedBy), which Completed reads.

  req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations
}

// ============================================
// HELPER: Workload breakdown per caseworker
// ============================================

// One row per member, counted against the workflow's declared workload
// columns. The count itself is the shared one; what makes a certificate's
// figures particular — that they are read from the submission and the review
// together — is declared as a predicate per column in the workflow config.
function getWorkloadBreakdown (certs, allocations, teamMembers) {
  // A cancelled certificate sits in the pot for re-allocation, but it is
  // completed work for whoever cancelled it, as the Completed tab shows it,
  // so it counts against them here too.
  var idByName = {}
  ;(teamMembers || []).forEach(function (m) { idByName[m.name] = m.id })
  var counted = Object.assign({}, allocations)
  ;(certs || []).forEach(function (c) {
    if (c.reviewStatus === 'Cancelled' && idByName[c.reviewedBy]) counted[c.orgId] = idByName[c.reviewedBy]
  })
  return workloadLib.workloadFor(certs, counted, teamMembers, {
    idField: 'orgId',
    columns: WF.workloadColumns,
    activePredicate: WF.workloadActivePredicate
  })
}

// ============================================
// HELPER: Build per-tab data + stat panels for an allocation list page
// ============================================
//
// Takes the full enriched+allocation-stamped cert list and returns
// everything needed to render submissions-tabs--allocation +
// allocation-stats + compliance-progress-stats.
//
// Tab definitions:
//   Pending       reviewStatus Pending, submission status not "Not submitted"
//   Accepted      reviewStatus Accepted
//   Not submitted submission status "Not submitted" or "Late"

function buildListPageData (allCerts, currentUserId, journeyBase) {
  // Each tab has its own default sort.
  //   Pending       → unallocated first, then oldest submission date first
  //   Accepted      → oldest submission date first
  //   Not submitted → percentage met low → high
  // Sort keys are computed per-row and exposed as cert.<tab>SortKey so the
  // moj-sortable-table data-sort-value can mirror the server-side order.

  var pending = allCerts.filter(function (c) {
    return c.submissionStatus !== 'Not submitted' &&
           c.submissionStatus !== 'Late' &&
           c.reviewStatus === 'Pending'
  }).map(function (cert) {
    // Day and time, as the live service sorts on its created timestamp.
    var at = cert.submittedAt || 'zzzz'
    // Compound key on the "Assigned to" column: unallocated rows (rank 0)
    // surface first sorted by oldest submission; allocated rows (rank 1)
    // sort by assignee name then submission.
    var key = cert.allocatedTo
      ? '1-' + String(cert.allocatedToName || '').toLowerCase() + '-' + at
      : '0-' + at
    return Object.assign({}, cert, deriveDisplayStatus(cert), {
      pendingSortKey: key,
      dateSortKey: at
    })
  }).sort(byKeyThenName('pendingSortKey'))

  // The list tabs: pending work split by who holds it, then what is done.
  // A decided certificate someone has been assigned sits in the work tabs like
  // any held case, so it can be unassigned (user, 3 Dec 2026), and not in
  // Completed: a submission is in one tab at a time (user, 11 Dec 2026).
  // The case management model has nothing decided in a work tab: a held
  // decided certificate stays in Completed (R02, S6).
  var decidedInWorkTabs = !CASE_MODEL
  var heldAccepted = allCerts.filter(function (c) {
    return decidedInWorkTabs && c.reviewStatus === 'Accepted' && !!c.allocatedTo
  }).map(function (cert) {
    return Object.assign({}, cert, deriveDisplayStatus(cert), { dateSortKey: cert.submittedAt || 'zzzz' })
  })
  // One row per cancelled submission, with whoever cancelled it.
  var cancellations = cocUtils.buildCancellationRows(allCerts, function (cert) {
    return submissionUrlsFor(cert, journeyBase)
  }).data
  // An earlier cancellation is another submission, so the holder does not move it.
  var heldCancelled = {}
  allCerts.forEach(function (c) {
    if (c.reviewStatus === 'Cancelled' && c.allocatedTo) heldCancelled[c.orgId] = c
  })
  var isHeldCancellation = function (row) { return decidedInWorkTabs && row.isLatestCancellation && !!heldCancelled[row.orgId] }
  var cancelledRow = function (row) {
    return Object.assign({}, row, {
      submissionDate: row.submittedDateIso,
      displayStatus: 'Cancelled',
      displayStatusClass: 'govuk-tag--yellow',
      allocatedToName: row.by,
      // A cancelled submission's date carries no time.
      dateSortKey: row.submittedDateIso || '',
      // Final: no checkbox, so no Assign (R02, S8).
      noSelect: CASE_MODEL
    }, cancellationFields(row))
  }
  var heldCancellations = cancellations.filter(isHeldCancellation).map(function (row) {
    var cert = heldCancelled[row.orgId]
    return Object.assign(cancelledRow(row), { allocatedTo: cert.allocatedTo, allocatedToName: cert.allocatedToName })
  })
  var unheldCancellations = cancellations.filter(function (row) { return !isHeldCancellation(row) })
  var held = alloc.byHolder(pending.concat(heldAccepted, heldCancellations), currentUserId)
  var unassigned = held.unassigned
  // Every work tab oldest first (team decision 3 Nov 2026).
  var byDate = byKeyThenName('dateSortKey')
  var team = held.team.sort(byDate)
  var mine = held.mine.sort(byDate)

  var accepted = allCerts.filter(function (c) {
    return c.reviewStatus === 'Accepted'
  }).map(function (cert) {
    // An accepted certificate stays with whoever accepted it, whatever the
    // live allocation says.
    return Object.assign({}, cert, {
      acceptedSortKey: cert.submittedAt || 'zzzz',
      allocatedToName: cert.reviewedBy || cert.allocatedToName
    })
  }).sort(byKeyThenName('acceptedSortKey'))

  // Completed: every accepted certificate nobody holds, with whoever accepted
  // it, and every cancelled submission nobody holds, with whoever cancelled it.
  // One row per submission, newest first, tagged Accepted or Cancelled.
  var completed = accepted.filter(function (cert) { return !decidedInWorkTabs || !cert.allocatedTo }).map(function (cert) {
    return Object.assign({}, cert, deriveDisplayStatus(cert), {
      dateSortKey: cert.submittedAt || ''
    })
  }).concat(unheldCancellations.map(cancelledRow)).map(function (row) {
    return Object.assign(row, { displayStatusSortKey: row.displayStatus + '-' + row.dateSortKey })
  }).sort(byKeyThenName('dateSortKey', true))

  // Cancelled certs belong here because a cancellation leaves the producer
  // owing a new submission. The row represents that new submission, not the
  // cancelled one, so it links to the new submission's view rather than the
  // cancelled record.
  var notSubmitted = allCerts.filter(function (c) {
    return c.submissionStatus === 'Not submitted' ||
           c.submissionStatus === 'Late' ||
           c.reviewStatus === 'Cancelled'
  }).map(function (cert) {
    var submissions = cocUtils.buildCurrentYearSubmissions(cert, submissionUrlsFor(cert, journeyBase))
    return Object.assign({}, cert, {
      viewUrl: submissions[submissions.length - 1].viewUrl,
      // Regulation 43 is declared in the submission, and this one has not
      // arrived. A cancelled scheme's old declaration belongs to the
      // cancelled submission, not to the one this row is waiting for.
      reg43Status: null
    })
  }).sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

  // Allocation stats — three status buckets plus a live "total allocated".
  //   Not submitted   submissionStatus 'Not submitted' or 'Late', plus the
  //                   submission a cancellation leaves the producer owing
  //   Pending         submitted + reviewStatus Pending (allocated or not)
  //   Accepted        reviewStatus Accepted
  // A cancelled cert is a historical record, but the new submission it leaves
  // the producer owing is live work — that is what the Not submitted bucket
  // counts, not the cancelled record itself.
  var notSubmittedStatCount = notSubmitted.length
  var pendingStatCount = pending.length
  var acceptedStatCount = accepted.length
  // Total allocated — every cert of this producer type that currently has a
  // caseworker, taken straight from the live allocation state. Recomputed each
  // request, so it tracks assigns, unassigns and session resets (and counts
  // allocated cases at any status, cancelled included).
  var allocatedCount = allCerts.filter(function (c) { return !!c.allocatedTo }).length
  // Total submissions not yet accepted.
  var toActionCount = notSubmittedStatCount + pendingStatCount

  // Allocation split for Pending — the happy path. Pending (submitted,
  // awaiting review) is the work the bulk Distribute flow acts on day to day.
  // These two always sum to pendingStatCount and can never go negative.
  var pendingAssignedCount = pending.filter(function (c) { return !!c.allocatedTo }).length
  var pendingUnassignedCount = pendingStatCount - pendingAssignedCount

  // Per-status allocation splits for the by-status breakdown panel.
  // A caseworker can be assigned a Not-submitted or Accepted cert via the
  // per-row "Assign to caseworker" action (the edge case — bulk Distribute
  // never touches these). Each pair sums to its status bucket total.
  var notSubmittedAssignedCount = notSubmitted.filter(function (c) { return !!c.allocatedTo }).length
  var notSubmittedUnassignedCount = notSubmittedStatCount - notSubmittedAssignedCount
  var acceptedAssignedCount = accepted.filter(function (c) { return !!c.allocatedTo }).length
  var acceptedUnassignedCount = acceptedStatCount - acceptedAssignedCount

  // Compliance progress stats — across all certs.
  var metSubmitted = accepted.filter(function (c) { return c.obligationStatus === 'met' }).length
  var notMetSubmitted = accepted.filter(function (c) { return c.obligationStatus !== 'met' }).length

  // Mine vs all count (used by view toggle).
  var mineCount = currentUserId
    ? allCerts.filter(function (c) { return c.allocatedTo === currentUserId }).length
    : 0

  return {
    pendingTab: { data: pending, count: pending.length },
    acceptedTab: { data: accepted, count: accepted.length },
    notSubmittedTab: { data: notSubmitted, count: notSubmitted.length },
    unassignedTab: { data: unassigned, count: unassigned.length },
    teamTab: { data: team, count: team.length },
    mineTab: { data: mine, count: mine.length },
    completedTab: { data: completed, count: completed.length },
    unheldCancellations: unheldCancellations,
    pendingCount: pending.length,
    acceptedCount: accepted.length,
    notSubmittedCount: notSubmitted.length,
    allocationStats: {
      notSubmitted: notSubmittedStatCount,
      pending: pendingStatCount,
      accepted: acceptedStatCount,
      allocated: allocatedCount,
      toAction: toActionCount,
      // Allocation-first overview (team-lead) — the two headline figures, both
      // scoped to pending submissions so they line up with the pending total and
      // the "Bulk assign pending submissions" action. Not submitted is a
      // secondary case, assigned individually from the Not submitted tab.
      //   toAllocate  pending submissions not yet assigned to a caseworker
      //   inProgress  pending submissions already assigned (awaiting review)
      toAllocate: pendingUnassignedCount,
      inProgress: pendingAssignedCount,
      pendingAssigned: pendingAssignedCount,
      pendingUnassigned: pendingUnassignedCount,
      notSubmittedAssigned: notSubmittedAssignedCount,
      notSubmittedUnassigned: notSubmittedUnassignedCount,
      acceptedAssigned: acceptedAssignedCount,
      acceptedUnassigned: acceptedUnassignedCount
    },
    complianceStats: {
      metSubmitted: metSubmitted,
      notMetSubmitted: notMetSubmitted,
      notSubmitted: notSubmitted.length,
      pending: pending.length
    },
    mineCount: mineCount,
    allCount: allCerts.length
  }
}

// Filter cert list to only those assigned to a specific caseworker.
function filterToMine (allCerts, currentUserId) {
  return allCerts.filter(function (c) { return c.allocatedTo === currentUserId })
}

// Build the "Assigned to me" tab: the user's full pile across all statuses,
// sorted Pending → Not submitted → Accepted → Cancelled (oldest pending
// first). Mirrors the inline caseworker logic so the self-organising list
// renders the same tab. Each row carries displayStatus + displayStatusSortKey
// so the status-column tag and client-side re-sort line up with the server.
// A submission the member cancelled stays on their list as a record even after
// cancelling returns its re-submission to the shared pool (so the cert is no
// longer allocated to them). That persistence is keyed on reviewedBy, not the
// live allocation, so pass currentUserName to keep those records surfacing.
function buildMineTab (allCerts, currentUserId, currentUserName) {
  var STATUS_SORT_ORDER = { 'Pending': 1, 'Not submitted': 2, 'Accepted': 3, 'Cancelled': 4 }
  var mine = filterToMine(allCerts, currentUserId)
  if (currentUserName) {
    allCerts.forEach(function (c) {
      if (c.reviewStatus === 'Cancelled' && c.reviewedBy === currentUserName && mine.indexOf(c) === -1) {
        mine = mine.concat([c])
      }
    })
  }
  return mine.map(function (cert) {
    var d = deriveDisplayStatus(cert)
    var rank = STATUS_SORT_ORDER[d.displayStatus] || 9
    var secondary = d.displayStatus === 'Pending' ? (cert.submittedAt || 'zzzz') : 'zzzz'
    return Object.assign({}, cert, d, { displayStatusSortKey: rank + '-' + secondary })
  }).sort(byKeyThenName('displayStatusSortKey'))
}

// ============================================
// HELPERS: Devolved-nations self-organising journey
// ============================================
//
// A small devolved-regulator team that self-organises against a scoped
// caseload, using its OWN allocation bag (DN_ALLOCATIONS) so devolved self-
// assignment stays independent of the EA caseworker/team-lead state (they
// share the cert pool but not the allocation map).

// Devolved-nations team members — caseworkers only (no team lead).
function getDevolvedMembers () {
  return teamConfig.teams['devolved-nations'].members.caseworker
}

// The devolved caseload — a stable subset of the cert pool scoped to the small
// team. Single combined list (no producer-type sub-nav), so it is scoped to
// one producer type to keep the table columns uniform. Deterministic by
// orgName so the list is identical every session.
function getDevolvedScopedCerts (overrides) {
  return enrichCertificates(overrides || {})
    .filter(function (c) { return c.type === 'direct-producer' })
    .sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })
    .slice(0, 40)
}

// Seed a realistic starting state: a handful of cases already picked up by each
// teammate (the signed-in user included), the rest left unassigned for the user
// to self-assign. Runs once per session into the devolved bag only.
function seedDevolvedAllocationsIfEmpty (req) {
  if (req.session.data[SESSION_KEYS.DN_ALLOCATIONS]) return
  var members = getDevolvedMembers()
  if (!members || members.length === 0) return
  // Only seed onto in-flight (pending, submitted) cases.
  var certs = getDevolvedScopedCerts({}).filter(function (c) {
    return c.reviewStatus === 'Pending' &&
      c.submissionStatus !== 'Not submitted' && c.submissionStatus !== 'Late'
  })
  var allocations = {}
  var idx = 0
  members.forEach(function (m) {
    for (var k = 0; k < 4 && idx < certs.length; k++, idx++) {
      allocations[certs[idx].orgId] = m.id
    }
  })
  req.session.data[SESSION_KEYS.DN_ALLOCATIONS] = allocations
}

// ============================================
// HELPERS: Allocate-by-preassigned-list journey
// ============================================
//
// Same small devolved team and cert pool as the self-organising journey, but a
// self-service allocation model. Each member goes in and claims their own
// producers from a shared pool at the start of the year — there is no central
// allocator. A claimed producer leaves the pool for everyone else; unassigning
// one returns it to the pool. Each member then works their own queue, where
// completed work stays put (only its status changes). Uses its OWN allocation
// bag (PA_ALLOCATIONS) so it stays independent of the self-organising state.

// The caseload the team shares. A stable, deterministic subset of the
// direct-producer pool, kept small (~60) so the claim list is realistic to work
// through in one sitting.
function getPreassignedScopedCerts (overrides) {
  return enrichCertificates(overrides || {})
    .filter(function (c) { return c.type === 'direct-producer' })
    .sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })
    .slice(0, 60)
}

// The Wales regulator's caseworkers — the only people a Welsh producer can be
// assigned to. Regulators allocate within their own nation only, so this list is
// Wales-only (NOT getDevolvedMembers(), which spans all three nations and is
// still correct for the self-organising journey). dn-cw-01 (Bethan) is the
// signed-in caseworker whose work queue the demo shows.
function getPreassignedCaseworkers () {
  return [
    { name: 'Bethan Williams', id: 'dn-cw-01', region: 'Wales' },
    { name: 'James Bennett', id: 'wa-cw-02', region: 'Wales' },
    { name: 'Priya Shah', id: 'wa-cw-03', region: 'Wales' },
    { name: 'Daniel Okafor', id: 'wa-cw-04', region: 'Wales' }
  ]
}

function getPreassignedCaseworkerById (id) {
  return getPreassignedCaseworkers().find(function (m) { return m.id === id }) || null
}

// Build the producer's outstanding submissions — the work a caseworker must
// action across every process. The certificate-of-compliance item is REAL (a
// submitted certificate awaiting review, so it stays consistent with the detail
// page). The other three processes have no data for these CoC producers (the
// datasets are disjoint), so they are pre-seeded DETERMINISTICALLY per orgId —
// same approach as buildPreviousCertificates / buildActivityFor — giving the
// caseload a realistic cross-process spread without any shared data file. A
// producer can carry 0..2 outstanding submissions; producers with none fall
// into the "no action needed" list.
function buildOutstandingSubmissionsForOrg (cert) {
  var out = []
  // Certificate of compliance — real: submitted and awaiting the regulator.
  if (cert.displayStatus === 'Pending') {
    out.push({ type: 'Certificate of compliance', period: String(cert.complianceYear || '2026') })
  }
  // One pre-seeded cross-process submission for roughly half the producers.
  var pick = Math.abs(_orgHash(cert.orgId + '-xproc')) % 6
  if (pick === 0) out.push({ type: 'Registration', period: '2026' })
  else if (pick === 1) out.push({ type: 'Packaging data', period: 'H2 2025' })
  else if (pick === 2) out.push({ type: 'Approved person', period: '2026' })
  return out
}

// Seed a realistic starting state for the year-wide model. The coordinator has
// already placed most of the caseload, so the signed-in caseworker (dn-cw-01,
// Bethan) opens their queue to a mixed pile — some certificates awaiting review
// (needs action now) and some accepted / not yet submitted (nothing due) — while
// a chunk of producers stay unassigned for the coordinator to place on the
// assign page. Grouped by status so both queue sections are populated. Runs once
// per session into the PA bag only.
function seedPreassignedAllocationsIfEmpty (req) {
  if (req.session.data[SESSION_KEYS.PA_ALLOCATIONS]) return
  var certs = getPreassignedScopedCerts({})
  var pending = []
  var accepted = []
  var notSubmitted = []
  certs.forEach(function (c) {
    var status = deriveDisplayStatus(c).displayStatus
    if (status === 'Accepted') accepted.push(c)
    else if (status === 'Not submitted') notSubmitted.push(c)
    else if (status === 'Pending') pending.push(c)
    // Cancelled producers are left unassigned.
  })
  var allocations = {}
  function take (list, n, memberId) {
    for (var i = 0; i < n && list.length > 0; i++) {
      allocations[list.shift().orgId] = memberId
    }
  }
  // Bethan — a worked, mixed caseload so both the needs-attention and
  // no-action lists are populated (and the cross-process synth adds variety).
  take(pending, 5, 'dn-cw-01')
  take(accepted, 4, 'dn-cw-01')
  take(notSubmitted, 3, 'dn-cw-01')
  // Two Wales colleagues — some pending work each.
  take(pending, 10, 'wa-cw-02')
  take(pending, 10, 'wa-cw-03')
  // Everything still in the lists stays unassigned for the coordinator.
  req.session.data[SESSION_KEYS.PA_ALLOCATIONS] = allocations
}

// Build the fresh "Not submitted" obligation that a cancellation creates. Clones
// the cancelled cert (so it keeps the producer's identity and obligation data)
// but presents as an outstanding, not-yet-submitted certificate. Shares the
// producer's orgId, so it sorts and links alongside the original; the
// isNewObligation flag lets the queue label it as a resubmission.
function spawnNotSubmittedFor (cert) {
  return Object.assign({}, cert, {
    submissionStatus: 'Not submitted',
    submissionDate: null,
    reviewStatus: 'Pending',
    reviewedBy: null,
    reviewDate: null,
    displayStatus: 'Not submitted',
    displayStatusClass: 'govuk-tag--grey',
    displayStatusSortKey: '2-zzzz-' + cert.orgName,
    isNewObligation: true
  })
}

// ============================================
// HELPER: Derive submission display status (used by search-results table)
// ============================================

// The cancellation columns on Completed, from one buildCancellationRows row.
// Only the latest cancellation carries the re-submission's status; an earlier
// one was replaced by a submission that was itself cancelled, as the Cancelled
// panel shows.
function cancellationFields (row) {
  return {
    cancelledDate: row.date,
    cancelledDateIso: row.dateIso,
    cancelReason: row.reason,
    resubmissionStatus: row.isLatestCancellation ? row.replacedByStatus : 'Cancelled',
    resubmissionStatusClass: row.isLatestCancellation ? row.replacedByClass : 'govuk-tag--yellow',
    // Not submitted first, then Pending, Accepted, then the superseded rows.
    resubmissionSortKey: !row.isLatestCancellation ? '4' : row.replacedByStatus === 'Not submitted' ? '1' : row.replacedByStatus === 'Pending' ? '2' : '3'
  }
}

function deriveDisplayStatus (cert) {
  if (cert.reviewStatus === 'Cancelled') {
    return { displayStatus: 'Cancelled', displayStatusClass: 'govuk-tag--yellow' }
  }
  if (cert.reviewStatus === 'Accepted') {
    return { displayStatus: 'Accepted', displayStatusClass: 'govuk-tag--green' }
  }
  if (cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late') {
    return { displayStatus: 'Not submitted', displayStatusClass: 'govuk-tag--grey' }
  }
  // Pending uses the same blue tag as the v1 manage-registration list so the
  // "awaiting action" signal is consistent across versions.
  return { displayStatus: 'Pending', displayStatusClass: '' }
}

// ============================================
// HELPER: URLs for a cert's submissions within a journey
// ============================================
//
// A closed submission opens main's frozen snapshot — allocation has no
// cancelled-submission page of its own, and the two folders are due to be
// merged, so pointing at main's beats a fourth copy of it.

// Each persona works the same submissions under its own journey, so a row's
// link depends on who is looking. The route knows which persona it is serving;
// the templates take the URL as data.
// Journey root — the shared action pages (bulk assign, accept, cancel) that
// sit outside any one persona's folder.
var BASE = '/' + version + ROUTE_ROOT + ''

function journeyBaseFor (persona) {
  return BASE + '/' + persona
}

function submissionUrlsFor (cert, journeyBase) {
  return {
    detailsUrl: journeyBase + '/certificate-details?' + caseQuery(cert.orgId),
    // v4's own copy of main's page (CSOC-02), under the persona's journey.
    snapshotUrl: journeyBase + '/cancelled-submission?' + caseQuery(cert.orgId)
  }
}

// ============================================
// HELPER: Build search variables for list pages
// ============================================
//
// Reads ?mvp-coc-search=, runs a substring filter against the scoped
// cert list (already filtered to producer-type / region as relevant),
// and returns the term + enriched server-side results + the trimmed
// JSON dataset the client-side v3-search module uses for live results.
//
// Results are one row per SUBMISSION, not per producer: a producer that was
// cancelled and resubmitted made two, and the cancellation is the reason the
// resubmission exists. Newest first, so the current submission leads and
// closed ones fall below it.

function buildSearchVars (req, scopedCerts, journeyBase, hideUnassigned) {
  // The form is submitted via GET, so the param is present (but empty) when
  // the user clicks Search without typing anything — that's the error case.
  var rawSearch = req.query['mvp-coc-search']
  var searchTerm = String(rawSearch || '').trim()
  // Empty uses the list's own wording (wf.searchErrorText); too short, the production service's.
  var searchError = typeof rawSearch !== 'undefined' && !searchTerm
  var searchErrorText = searchTermRules.tooShort(searchTerm) ? searchTermRules.minLengthText : null
  if (searchErrorText) searchError = true
  var searchResults = []
  if (searchTerm && !searchErrorText) {
    searchResults = filterBySearch(scopedCerts, searchTerm).reduce(function (rows, cert) {
      var submissions = cocUtils.buildCurrentYearSubmissions(cert, submissionUrlsFor(cert, journeyBase))
      // A cancelled submission keeps the name of whoever cancelled it — a
      // record of who worked it, not a live allocation. The re-submission it
      // leaves shows the caseworker the case is assigned to; a cancellation
      // returns that re-submission to the pot, so it reads as unassigned until
      // the team lead re-allocates it.
      var assignedNames = submissions.map(function (submission) {
        // An accepted submission sits with whoever accepted it.
        if (submission.status === 'Accepted') return cert.reviewedBy || cert.allocatedToName
        if (submission.status !== 'Cancelled') return cert.allocatedToName
        var cancelEntry = null
        ;(submission.events || []).forEach(function (entry) {
          if (entry.action === 'Cancelled') cancelEntry = entry
        })
        return (cancelEntry && cancelEntry.by) || cert.reviewedBy || null
      })
      // Newest first, so the live submission leads and closed ones sit below.
      // Only the live one carries the allocation actions: a caseworker is
      // assigned a producer's current case, not a submission that closed
      // months ago.
      var submittedDates = cocUtils.submittedDatesFor(cert, submissionUrlsFor(cert, journeyBase))
      submissions.slice().reverse().forEach(function (submission, i) {
        var assignedToName = assignedNames[submissions.length - 1 - i]
        // A basic user only searches their own work. When a cancellation
        // returns the re-submission to the pot it is unassigned, so it must
        // not surface in their results — only the cancelled record it came
        // from, which stays theirs, should.
        if (hideUnassigned && !assignedToName) return
        // Case management only holds what was submitted: there is no case
        // until the producer submits, so "Not submitted" never shows in search.
        if (!SHOW_NOT_SUBMITTED && submission.status === 'Not submitted') return
        rows.push(Object.assign({}, cert, {
          displayStatus: submission.status,
          displayStatusClass: submission.statusClass,
          viewUrl: submission.viewUrl,
          assignedToName: assignedToName,
          // Who holds the producer's current submission now, decided or not. A
          // Cancelled certificate's is its latest cancellation, listed under the
          // new one the producer has yet to submit.
          holderName: i === (cert.reviewStatus === 'Cancelled' ? 1 : 0) ? cert.allocatedToName : null,
          // Accepted and cancelled submissions show their name under Actioned by.
          isActioned: submission.status === 'Accepted' || submission.status === 'Cancelled',
          displaySubmittedDate: submittedDates[submissions.length - 1 - i],
          isLiveSubmission: i === 0
        }))
      })
      return rows
    }, [])
  }
  return { searchTerm: searchTerm, searchError: searchError, searchErrorText: searchErrorText, searchResults: searchResults }
}

// ============================================
// PERSONAS — three regulator personas the iter2 journeys auto-apply on entry
// ============================================

// Each persona's role and team words are in v4/includes/personas.content.md,
// under `words`, added when the persona is applied (personaUser).
var PERSONAS = {
  'team-lead': {
    words: 'admin-user',
    currentUser: {
      id: 'cs-tl-01',
      name: 'Rachel Adams',
      role: 'team-lead',
      team: 'compliance-schemes'
    }
  },
  'caseworker': {
    words: 'basic-user',
    currentUser: {
      id: 'cs-cw-01',
      name: 'Sarah Sheridan',
      role: 'caseworker',
      team: 'compliance-schemes'
    }
  },
  // Devolved-nations regulator caseworker. Small team (no team lead) that
  // self-organises — see the self-organising journey below.
  'self-organising': {
    words: 'devolved-caseworker',
    currentUser: {
      id: 'dn-cw-01',
      name: 'Bethan Williams',
      role: 'self-organising',
      team: 'devolved-nations',
      region: 'Wales'
    }
  },
  // Same small devolved team, but a different operating model: the team
  // pre-allocates every producer across its three caseworkers at the start of
  // the year, then each member works their own fixed queue — see the
  // allocate-by-preassigned-list journey below. Shares the devolved cert pool
  // but uses its own allocation bag (PA_ALLOCATIONS).
  'allocate-by-preassigned-list': {
    words: 'devolved-caseworker',
    currentUser: {
      id: 'dn-cw-01',
      name: 'Bethan Williams',
      role: 'allocate-by-preassigned-list',
      team: 'devolved-nations',
      region: 'Wales'
    }
  },
  // The same small devolved team, viewed from the coordinator who allocates the
  // year's work. The coordinator assigns each producer to a caseworker once, for
  // the whole scheme year and across every process (registration, approved
  // persons, packaging data, certificates of compliance) — the producer then
  // stays with that caseworker until reassigned. Drives the central-assignment
  // page; the caseworkers themselves use the allocate-by-preassigned-list view.
  'preassigned-coordinator': {
    words: 'devolved-coordinator',
    currentUser: {
      id: 'dn-co-01',
      name: 'Mark Reynolds',
      role: 'preassigned-coordinator',
      team: 'devolved-nations',
      region: 'Wales'
    }
  }
}

// The persona's user, with its role and team words. Kept in the session, so
// read raw (load), and a new object each time, so PERSONAS never changes.
function personaUser (persona) {
  var words = pageContent.lookup('v4/includes/personas', 'personas', persona.words, pageContent.load)
  return Object.assign({}, persona.currentUser, { teamLabel: words.teamLabel, roleLabel: words.roleLabel })
}

// Set currentUser to a journey's persona if it isn't already set to that persona.
// Called at the start of each journey GET so any direct link (from the master
// index, a bookmark, or a snapshot) lands the user in the right persona context.
function applyPersonaForJourney (req, key) {
  var persona = PERSONAS[key]
  if (!persona) return
  var current = req.session.data['currentUser']
  // Compare role as well as id: two personas can share the same person id
  // (e.g. the devolved self-organising and allocate-by-preassigned-list
  // journeys are both Bethan Williams) but differ in operating model, so a
  // stale role must be refreshed when switching journeys.
  if (!current || current.id !== persona.currentUser.id || current.role !== persona.currentUser.role) {
    req.session.data['currentUser'] = personaUser(persona)
  }
  if (opts.onPersona) opts.onPersona(req, key)
}

// ============================================
// ROUTE REGISTRATION
// ============================================

function registerM3AllocationRoutes (router) {

  // ============================================
  // EA TEAM LEAD JOURNEY
  // ============================================

  // ------------------------------------------
  // GET /allocation/admin-user/certificates
  // ------------------------------------------
  // Renders the team-lead list; `viewName` is the page template.
  function renderTeamLeadCerts (req, res, viewName) {
    applyPersonaForJourney(req, 'team-lead')
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    // Producer-type sub-navigation (mirrors the EA caseworker pattern).
    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var directProducerCount = allCerts.filter(function (c) { return c.type === 'direct-producer' }).length
    var complianceSchemeCount = allCerts.filter(function (c) { return c.type === 'compliance-scheme' }).length
    var typeFilteredCerts = allCerts.filter(function (c) { return c.type === producerType })

    var data = buildListPageData(typeFilteredCerts, currentUser.id, journeyBaseFor(ADMIN))

    // Caseworker allocation breakdown for the team-lead allocation overview.
    // Scoped to the current producer-type view so the figures line up with the
    // headline figures above. "Active caseload" is pending submissions assigned
    // (awaiting review) — the same scope as the In progress figure. Sorted
    // heaviest first, so anyone carrying the most active work surfaces at the
    // top — the team lead studies this before bulk-assigning or reassigning.
    // Capacity is not shown: what a caseworker can take on is a judgement call,
    // not a system figure.
    // A case can be held by someone outside this producer type's roster — the
    // compliance-scheme team is a separate four, but a direct-producer
    // caseworker carries schemes too. They still have to appear here, or the
    // table under-reports the work the team is carrying and stops reconciling
    // with the Assigned figure above it. The assign picker stays scoped to the
    // roster; this is about counting what is already held.
    var rosterIds = {}
    getTeamMembers(producerType).forEach(function (m) { rosterIds[m.id] = true })
    var otherHolders = []
    var seenHolder = {}
    typeFilteredCerts.forEach(function (cert) {
      var holderId = cert.allocatedTo
      // The admin's own cases have their own row at the foot of the table.
      if (!holderId || rosterIds[holderId] || holderId === currentUser.id || seenHolder[holderId]) return
      seenHolder[holderId] = true
      otherHolders.push({ id: holderId, name: cert.allocatedToName || holderId })
    })

    data.caseworkerAllocations = getWorkloadBreakdown(typeFilteredCerts, allocations, getTeamMembers(producerType).concat(otherHolders))
      // Holders outside the roster can't be assigned more from this view.
      .map(function (cw) { return seenHolder[cw.id] ? Object.assign({}, cw, { outsideRoster: true }) : cw })
      .sort(function (a, b) { return b.pending - a.pending })

    // The admin user holds cases themselves, so their own caseload sits at the
    // foot of the table, below the sorted caseworker rows and inside the Total
    // — without it the table under-reports the work the team is carrying.
    data.myAllocation = getWorkloadBreakdown(typeFilteredCerts, allocations, [
      { id: currentUser.id, name: currentUser.name }
    ])[0]

    var workloadRows = data.caseworkerAllocations.concat([data.myAllocation])
    data.caseworkerAllocatedTotal = workloadRows.reduce(function (sum, cw) {
      return sum + cw.totalAllocated
    }, 0)
    data.caseworkerActiveTotal = workloadRows.reduce(function (sum, cw) {
      return sum + cw.awaitingReview
    }, 0)
    // Column totals for the per-caseworker distribution table (a per-loop
    // {% set %} total does not survive a Nunjucks for-loop).
    data.caseworkerPendingTotal = workloadRows.reduce(function (sum, cw) {
      return sum + cw.pending
    }, 0)
    data.caseworkerAcceptedTotal = workloadRows.reduce(function (sum, cw) {
      return sum + cw.accepted
    }, 0)

    var search = buildSearchVars(req, typeFilteredCerts, journeyBaseFor(ADMIN))

    // Back on the list, no assign is in flight: an abandoned selection or its
    // counts must not carry into the next bulk assign.
    alloc.clearBulk(req)

    var successBanner = req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    delete req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    var assignError = req.session.data[SESSION_KEYS.ASSIGN_ERROR]
    delete req.session.data[SESSION_KEYS.ASSIGN_ERROR]

    var adminWords = pageContent.load(ADMIN_LIST_WORDS)
    var cancelledTabOn = !STABLE && req.session.data['a21-cancelled-tab'] === 'on'
    if (cancelledTabOn) {
      var mineTabWords = WF.tabs.find(function (t) { return t.id === 'mine' })
      var teamTabWords = WF.tabs.find(function (t) { return t.id === 'team' })
      var accepted = data.completedTab.data.filter(function (r) { return r.displayStatus === 'Accepted' })
      data.completedTab = { data: accepted, count: accepted.length }
      // The Assigned tab's two tables, each with its own rows, buttons and sort.
      data.teamTab = {
        data: [],
        count: data.mineTab.count + data.teamTab.count,
        sections: [
          // The normal design's Assigned to me and Assigned to others tab words (tabs-list.content.md)
          { id: 'team-mine', heading: mineTabWords.label, columnsFrom: 'mine', emptyText: mineTabWords.emptyText, data: data.mineTab.data },
          { id: 'team-others', heading: teamTabWords.label, buttonObject: teamTabWords.buttonObject, emptyText: teamTabWords.emptyText, data: data.teamTab.data }
        ]
      }
      // Same columns as main's Cancelled tab: one row per cancellation nobody holds.
      data.cancellationsTab = { data: data.unheldCancellations, count: data.unheldCancellations.length }
    }

    var listLocals = listView.buildListLocals(LIST_WF, data, {
      tabSpecs: cancelledTabOn ? cancelledTabSpecs(adminWords.cancelledTabFlag) : null,
      columns: WF.columnsFor(producerType),
      searchColumns: WF.searchColumnsFor(producerType),
      subNavValue: producerType,
      base: BASE,
      admin: ADMIN
    })

    // Only a tab the list has; remembered so details' back link returns to it.
    var activeTab = validTab(req.query.tab, cancelledTabOn) || 'unassigned'
    req.session.data[SESSION_KEYS.TAB] = activeTab
    // Each tab is its own page, sorted and paged here.
    var pagination = listView.sortAndPageTab(listLocals.listTabs, activeTab, req.query,
      '?producer-type=' + encodeURIComponent(producerType) + searchQuery(req) + '&tab=' + encodeURIComponent(activeTab), WF.rowLabelField)

    // First release has no allocation panel. ?view=future shows it, as the
    // future option, until ?view=first-release: the one view every v4
    // section's admin list shares.
    var futureView = !STABLE && allocationLayer.futureView(req)

    res.render(viewName, Object.assign(data, search, listLocals, {
      activeTab: activeTab,
      pagination: pagination,
      tabSearchQuery: searchQuery(req),
      // Assigned tab: an error links to the select-all of the table it came from.
      assignErrorAnchor: /^team-(mine|others)$/.test(req.query.tab || '') ? req.query.tab : null,
      futureView: futureView,
      currentUserId: currentUser.id,
      producerType: producerType,
      directProducerCount: directProducerCount,
      complianceSchemeCount: complianceSchemeCount,
      successBanner: successBanner,
      assignError: assignError,
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      journeyBase: journeyBaseFor(ADMIN),
      version: version
    }))
  }

  // Scenario interstitial — "About this scenario" entry from the index card.
  router.get(ROUTE_ROOT + '/' + ADMIN + '/scenario', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    res.render(version + ROUTE_ROOT + '/' + ADMIN + '/scenario', { version: version })
  })

  // ------------------------------------------
  // GET /allocation/admin-user/regulator-index — the journey's entry point
  // ------------------------------------------
  //
  // The service index a regulator signs in to, with certificates and the
  // period report pointing at this journey rather than main's. Routed rather
  // than left to auto-serve so the persona is set before anything downstream
  // reads it.
  router.get(ROUTE_ROOT + '/' + ADMIN + '/regulator-index', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    res.render(version + ROUTE_ROOT + '/' + ADMIN + '/regulator-index', { version: version })
  })

  // ------------------------------------------
  // The period report's view model, direct producers only.
  // ------------------------------------------
  //
  // The report page itself is main's (main/dp-report); it was removed from
  // this journey on 13 October 2026 as an archived design exploration that
  // had no place beside the allocation work. This builder stays for the
  // examples/donut-chart component preview the docs implementation library
  // embeds, which renders the live ring against the live figures.
  //
  // The period is resolved to its year-end shape before it is counted: nothing
  // pending, every submission either accepted, cancelled or still owed.
  function buildAdminReport (req) {
    var certs = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    // Direct producers only. A scheme operator submits one certificate for
    // every member, so its row is not the same unit as a producer's and cannot
    // share a total, a percentage or a ring with them.
    var directProducers = certs.filter(function (cert) { return cert.type === 'direct-producer' })

    // Spun to the shape the design is being reviewed at — 390 producers, 20%
    // of them short. Nothing is written to certificates.json and no other page
    // sees it; see DEMO SPIN in app/lib/coc-report.js. Delete these two calls
    // to get the real population back, here and in main-coc.js together.
    var population = cocReport.spinReportPopulation(directProducers, cocReport.SPIN)
    var closed = cocReport.spinObligationRatio(cocReport.closeSubmissionWindow(population), cocReport.SPIN)

    var mainBase = '/v3/certificates-of-compliance/main'
    return cocReport.buildReportViewModel(closed, {
      complianceYear: COMPLIANCE_YEAR,
      urlsFor: function (cert) { return submissionUrlsFor(cert, journeyBaseFor(ADMIN)) },
      tabUrlFor: function (tab) { return mainBase + '/dp-report?tab=' + tab + '#' + tab }
    })
  }

  router.get(ROUTE_ROOT + '/' + ADMIN + '/certificates', function (req, res) {
    renderTeamLeadCerts(req, res, ADMIN_LIST)
  })

  // ------------------------------------------
  // GET /allocation/admin-user/certificate-details
  // ------------------------------------------
  router.get(ROUTE_ROOT + '/' + ADMIN + '/certificate-details', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    // Opened straight from a link, details still shows who holds it (CS-10).
    seedAllocationsIfEmpty(req)
    var orgId = req.query.orgId
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return caseNotFound(res, '/' + version + ROUTE_ROOT + '/' + ADMIN + '/certificates')
    }
    // Nothing submitted means no case to open.
    if (!SHOW_NOT_SUBMITTED && !isSubmitted(cert)) {
      return caseNotFound(res, '/' + version + ROUTE_ROOT + '/' + ADMIN + '/certificates')
    }

    // The submission a cancellation leaves owing has no record of its own, so
    // overlay it — otherwise the row that linked here says Not submitted and
    // the page it opens says Cancelled. Same view main/ shows.
    if (SHOW_NOT_SUBMITTED && req.query.resubmissionView === 'not-submitted') {
      cert = cocUtils.applyOwedSubmissionView(cert)
    }

    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'

    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] === orgId
    var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS] === orgId
    if (acceptSuccess) delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    if (cancelSuccess) delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]
    var saveFailed = req.session.data[SESSION_KEYS.SAVE_FAILED] === orgId
    if (saveFailed) delete req.session.data[SESSION_KEYS.SAVE_FAILED]
    var assignSuccess = req.session.data[SESSION_KEYS.ASSIGN_SUCCESS] === orgId
    if (assignSuccess) delete req.session.data[SESSION_KEYS.ASSIGN_SUCCESS]
    var unassignSuccess = req.session.data[SESSION_KEYS.UNASSIGN_SUCCESS] === orgId
    if (unassignSuccess) delete req.session.data[SESSION_KEYS.UNASSIGN_SUCCESS]

    res.render(DETAILS_VIEW, {
      // Current year's rows, as main builds them; the activity below reads
      // the raw history.
      cert: Object.assign({}, cert, { submissionHistory: buildCurrentYearHistory(cert, null, submissionUrlsFor(cert, journeyBaseFor(ADMIN))) }),
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      isMonitoring: isMonitoring,
      acceptSuccess: acceptSuccess,
      cancelSuccess: cancelSuccess,
      saveFailed: saveFailed,
      assignSuccess: assignSuccess,
      unassignSuccess: unassignSuccess,
      // The Assign to me and Unassign links in the Assigned to row.
      assignToMeUrl: '/' + version + ROUTE_ROOT + '/' + ADMIN + '/assign-case-to-me?' + caseQuery(orgId),
      unassignUrl: '/' + version + ROUTE_ROOT + '/' + ADMIN + '/unassign-case?' + caseQuery(orgId),
      caseRef: caseRef(orgId),
      // Only the person it is assigned to can action it (user, 2 Dec 2026).
      holder: alloc.detailLocals(req, orgId),
      previousCertificates: buildPreviousCertificates(cert),
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      comments: getCommentsFor(req, orgId),
      activity: buildActivityFor(req, orgId, cert, submissionUrlsFor(cert, journeyBaseFor(ADMIN))),
      activityLabels: activityLabelsFor(cert),
      commentError: takeCommentError(req),
      commentText: takeCommentText(req),
      // The character count and the limit show on all users only (R14).
      noteMaxLength: CASE_MODEL ? NOTE_MAX_LENGTH : null,
      isTeamLead: true,
      addCommentUrl: '/' + version + ROUTE_ROOT + '/' + ADMIN + '/add-comment',
      journeyBase: '/' + version + ROUTE_ROOT + '/' + ADMIN,
      // The back link returns to the tab the list was last on.
      activeTab: validTab(req.query.tab) || (STABLE ? validTab(req.session.data[SESSION_KEYS.TAB]) : req.session.data[SESSION_KEYS.TAB]) || 'unassigned',
      version: version
    })
  })

  // ------------------------------------------
  // POST /allocation/admin-user/add-comment
  // ------------------------------------------
  router.post(ROUTE_ROOT + '/' + ADMIN + '/add-comment', function (req, res) {
    var orgId = req.body.orgId
    var text = req.body['comment-text']
    var currentUser = req.session.data['currentUser'] || {}
    var detailsUrl = '/' + version + ROUTE_ROOT + '/' + ADMIN + '/certificate-details?' + caseQuery(orgId)
    // A note on a case that is not there, or is another nation's, saves nothing (S17).
    if (CASE_MODEL && !enrichCertificates({}).some(function (c) { return c.orgId === orgId && isSubmitted(c) })) {
      return caseNotFound(res)
    }
    if (!text || !text.trim()) {
      req.session.data[SESSION_KEYS.COMMENT_ERROR] = true
      // To the top, where the error summary takes focus and links to the note.
      return res.redirect(detailsUrl)
    }
    if (CASE_MODEL && noteLength(text) > NOTE_MAX_LENGTH) {
      req.session.data[SESSION_KEYS.COMMENT_ERROR] = 'tooLong'
      req.session.data[SESSION_KEYS.COMMENT_TEXT] = text
      return res.redirect(detailsUrl)
    }
    addCommentForUser(req, orgId, text, currentUser)
    res.redirect(detailsUrl + '#case-notes')
  })

  // ------------------------------------------
  // GET /admin-user/assign-case-to-me and /admin-user/unassign-case
  // ------------------------------------------
  // The links in the details page's Assigned to row. Links, so a GET: fine
  // in a prototype. Open and Accepted cases, so an Accepted one can be taken
  // to cancel (user, 14 Dec 2026); a stale link changes nothing.
  function detailAllocationRoute (path, change) {
    router.get(ROUTE_ROOT + '/' + ADMIN + '/' + path, function (req, res) {
      applyPersonaForJourney(req, 'team-lead')
      seedAllocationsIfEmpty(req)
      var orgId = String(req.query.orgId || '')
      var cert = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}).find(function (c) { return c.orgId === orgId })
      if (!cert) return caseNotFound(res, '/' + version + ROUTE_ROOT + '/' + ADMIN + '/certificates')
      if (alloc.isActive(cert) || cert.reviewStatus === 'Accepted') change(req, orgId)
      res.redirect('/' + version + ROUTE_ROOT + '/' + ADMIN + '/certificate-details?' + caseQuery(orgId))
    })
  }
  detailAllocationRoute('assign-case-to-me', function (req, orgId) {
    if (alloc.assignOne(req, orgId, (req.session.data.currentUser || {}).id)) req.session.data[SESSION_KEYS.ASSIGN_SUCCESS] = orgId
  })
  detailAllocationRoute('unassign-case', function (req, orgId) {
    if (alloc.unassignOne(req, orgId)) req.session.data[SESSION_KEYS.UNASSIGN_SUCCESS] = orgId
  })

  registerDecisionRoutes(router, ADMIN, 'team-lead', SESSION_KEYS.ALLOCATIONS)

  // Assign, Assign to me, Unassign, assign by count and bulk assign are the
  // shared v4 allocation routes (app/lib/v4/allocation-layer.js), registered
  // in register() below with this journey's team, seed and activity hooks.

  // ============================================
  // EA CASEWORKER JOURNEY
  // ============================================

  // ------------------------------------------
  // GET /allocation/basic-user/certificates
  // ------------------------------------------
  // Scenario interstitial — "About this scenario" entry from the index card.
  router.get(ROUTE_ROOT + '/basic-user/scenario', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    res.render(version + ROUTE_ROOT + '/basic-user/scenario', { version: version })
  })

  router.get(ROUTE_ROOT + '/basic-user/certificates', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var directProducerCount = allCerts.filter(function (c) { return c.type === 'direct-producer' }).length
    var complianceSchemeCount = allCerts.filter(function (c) { return c.type === 'compliance-scheme' }).length

    var typeFilteredCerts = allCerts.filter(function (c) { return c.type === producerType })

    var data = buildListPageData(typeFilteredCerts, currentUser.id, journeyBaseFor('basic-user'))

    // Caseworker's own pile, split across two tabs. Each row is enriched with
    // displayStatus so the panel can render a status tag column.
    // - dateSortKey drives the "Date submitted" column data-sort-value, so the
    //   client-side re-sort matches the server order. No submission date (Not
    //   submitted) → '9999-99-99' so it sorts last when oldest-first.
    // - displayStatusSortKey still drives the Status column data-sort-value
    //   (so clicking Status re-sorts by status).
    var STATUS_SORT_ORDER = { 'Pending': 1, 'Not submitted': 2, 'Accepted': 3, 'Cancelled': 4 }
    var mineCerts = filterToMine(typeFilteredCerts, currentUser.id)
      .map(function (cert) {
        var d = deriveDisplayStatus(cert)
        var at = cert.submittedAt
        return Object.assign({}, cert, d, {
          displayStatusSortKey: (STATUS_SORT_ORDER[d.displayStatus] || 9) + '-' + (at || 'zzzz'),
          dateSortKey: at || '9999-99-99'
        })
      })
    // Split the pile into active work and completed reviews.
    // - Active: oldest submission first (clear the most overdue work first).
    // - Completed: most recent first (a record of what's been done).
    //
    // Cancelling a submission returns the re-submission it leaves owing to the
    // pot for the team lead to re-allocate, so a freshly-cancelled cert is no
    // longer allocated to this caseworker — it drops out of their active list.
    // A cancelled cert only appears in this loop once the team lead has
    // re-allocated its re-submission back to this caseworker, in which case the
    // re-submission is their active work again. The cancelled record itself is
    // added to Completed below, keyed on who cancelled it, not the allocation.
    var mineActive = []
    var mineCompleted = []
    mineCerts.forEach(function (cert) {
      if (cert.displayStatus === 'Cancelled') {
        // Nothing is active until the producer re-submits; Completed has the record.
        if (!SHOW_NOT_SUBMITTED) return
        var submissions = cocUtils.buildCurrentYearSubmissions(cert, submissionUrlsFor(cert, journeyBaseFor('basic-user')))
        var resubmission = submissions[submissions.length - 1]
        // Overlay the re-submission so the row carries ITS state, not the
        // cancelled one's — otherwise it reads "Not submitted" against the
        // date the cancelled submission came in.
        mineActive.push(Object.assign({}, cocUtils.applyOwedSubmissionView(cert), {
          displayStatus: resubmission.status,
          displayStatusClass: resubmission.statusClass,
          viewUrl: resubmission.viewUrl,
          // The re-submission has no date yet, so it sorts last in the
          // oldest-first active list and under Not submitted by status.
          displayStatusSortKey: (STATUS_SORT_ORDER[resubmission.status] || 9) + '-zzzz',
          dateSortKey: '9999-99-99'
        }))
      } else if (cert.displayStatus === 'Accepted') {
        // Completed is what this person decided, added below from reviewedBy,
        // not whatever the allocation says.
      } else {
        mineActive.push(cert)
      }
    })
    // Cancelled submissions persist with the caseworker who cancelled them as an
    // audit trail, even though the re-submission they leave owing has returned
    // to the pot (so the cert is no longer allocated). Keyed on reviewedBy, not
    // the live allocation, so they still show here once cancelled. Accepted ones
    // they decided stay too, even once unassigned or passed to someone else.
    typeFilteredCerts.filter(function (c) {
      if (c.reviewedBy !== currentUser.name) return false
      return c.reviewStatus === 'Cancelled' || c.reviewStatus === 'Accepted'
    }).forEach(function (cert) {
      var d = deriveDisplayStatus(cert)
      var at = cert.submittedAt
      // A cancelled row is this person's latest cancellation of the cert.
      var latestCancellation = cert.reviewStatus === 'Cancelled' && cocUtils.buildCancellationRows([cert], function (c) {
        return submissionUrlsFor(c, journeyBaseFor('basic-user'))
      }).data.filter(function (row) { return row.isLatestCancellation })[0]
      mineCompleted.push(Object.assign({}, cert, d, {
        allocatedToName: cert.reviewedBy || cert.allocatedToName,
        displayStatusSortKey: (STATUS_SORT_ORDER[d.displayStatus] || 9) + '-' + (at || 'zzzz'),
        dateSortKey: at || '9999-99-99'
      }, latestCancellation ? cancellationFields(latestCancellation) : {}))
    })
    mineActive.sort(byKeyThenName('dateSortKey'))
    mineCompleted.sort(byKeyThenName('dateSortKey', true))
    data.mineTab = { data: mineActive, count: mineActive.length }
    data.mineCompletedTab = { data: mineCompleted, count: mineCompleted.length }
    data.mineCount = mineActive.length

    // Search is scoped to the caseworker's own pile — a basic user finds
    // work within what's assigned to them, not the whole pool. A submission
    // they cancelled stays part of that pile even though its re-submission has
    // returned to the pot: the cancelled record is still theirs (keyed on
    // reviewedBy), so it must keep surfacing in their search.
    // Like Completed, an accepted certificate is only theirs if they accepted it.
    var mineForSearch = filterToMine(typeFilteredCerts, currentUser.id).filter(function (c) {
      return c.reviewStatus !== 'Accepted' || c.reviewedBy === currentUser.name
    })
    typeFilteredCerts.forEach(function (c) {
      if ((c.reviewStatus === 'Cancelled' || c.reviewStatus === 'Accepted') && c.reviewedBy === currentUser.name &&
          mineForSearch.indexOf(c) === -1) {
        mineForSearch = mineForSearch.concat([c])
      }
    })
    var search = buildSearchVars(req, mineForSearch, journeyBaseFor('basic-user'), true)

    var listLocals = listView.buildListLocals(WF, data, {
      // Own work queue: every Completed row is theirs, so no Actioned by.
      columns: WF.columnsFor(producerType, { obligations: true }).filter(function (c) { return c.key !== 'actioned-by' }),
      searchColumns: WF.searchColumnsFor(producerType, { obligations: true }),
      tabSpecs: WF.ownWorkTabs,
      subNavValue: producerType,
      base: BASE,
      admin: ADMIN
    })

    // "To action" or "Completed", each its own page, sorted and paged here.
    var ownTab = req.query.tab === 'completed' ? 'completed' : 'to-action'
    var ownPagination = listView.sortAndPageTab(listLocals.listTabs, ownTab, req.query,
      '?producer-type=' + encodeURIComponent(producerType) + searchQuery(req) + '&tab=' + ownTab, WF.rowLabelField)

    var basicWords = pageContent.load(version + ROUTE_ROOT + '/basic-user/certificates')
    res.render(version + ROUTE_ROOT + '/basic-user/certificates', Object.assign(data, search, listLocals, {
      journeyBase: journeyBaseFor('basic-user'),
      // Caseworkers no longer allocate their own work — the team lead manages
      // allocation — so the page shows a single "Your tasks" list, not the
      // pending/accepted pool tabs.
      activeTab: 'mine',
      ownTab: ownTab,
      pagination: ownPagination,
      tabSearchQuery: searchQuery(req),
      currentUserId: currentUser.id,
      producerType: producerType,
      directProducerCount: directProducerCount,
      complianceSchemeCount: complianceSchemeCount,
      // The caseworker "your tasks" list is active-focused: completed reviews
      // drop into a separate audit table, so the copy emphasises work to do.
      mineTabLabel: basicWords.yourTasks.label,
      mineSummaryBase: basicWords.yourTasks.summaryText,
      mineCaptionText: basicWords.yourTasks.caption,
      mineEmptyText: basicWords.yourTasks.empty,
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      version: version
    }))
  })

  // ------------------------------------------
  // GET /allocation/basic-user/certificate-details
  // ------------------------------------------
  router.get(ROUTE_ROOT + '/basic-user/certificate-details', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    var orgId = req.query.orgId
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return res.redirect('/' + version + ROUTE_ROOT + '/basic-user/certificates')
    }
    // Nothing submitted means no case to open.
    if (!SHOW_NOT_SUBMITTED && !isSubmitted(cert)) {
      return res.redirect('/' + version + ROUTE_ROOT + '/basic-user/certificates')
    }

    // The submission a cancellation leaves owing has no record of its own, so
    // overlay it — otherwise the row that linked here says Not submitted and
    // the page it opens says Cancelled. Same view main/ shows.
    if (SHOW_NOT_SUBMITTED && req.query.resubmissionView === 'not-submitted') {
      cert = cocUtils.applyOwedSubmissionView(cert)
    }

    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
    var isMine = cert.allocatedTo === currentUser.id
    var isUnallocated = !cert.allocatedTo

    // One-time accept / cancel banners after the allocation accept/cancel flow.
    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] === orgId
    var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS] === orgId
    if (acceptSuccess) delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    if (cancelSuccess) delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]
    var saveFailed = req.session.data[SESSION_KEYS.SAVE_FAILED] === orgId
    if (saveFailed) delete req.session.data[SESSION_KEYS.SAVE_FAILED]

    res.render(VIEW + '/certificate-details', {
      // Current year's rows, as main builds them; the activity below reads
      // the raw history.
      cert: Object.assign({}, cert, { submissionHistory: buildCurrentYearHistory(cert, null, submissionUrlsFor(cert, journeyBaseFor('basic-user'))) }),
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      isMonitoring: isMonitoring,
      isMine: isMine,
      isUnallocated: isUnallocated,
      acceptSuccess: acceptSuccess,
      cancelSuccess: cancelSuccess,
      saveFailed: saveFailed,
      // Only the person it is assigned to can action it (user, 2 Dec 2026).
      holder: alloc.detailLocals(req, orgId),
      journeyBase: '/' + version + ROUTE_ROOT + '/basic-user',
      previousCertificates: buildPreviousCertificates(cert),
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      comments: getCommentsFor(req, orgId),
      activity: buildActivityFor(req, orgId, cert, submissionUrlsFor(cert, journeyBaseFor('basic-user'))),
      activityLabels: activityLabelsFor(cert),
      commentError: takeCommentError(req),
      isTeamLead: false,
      addCommentUrl: '/' + version + ROUTE_ROOT + '/basic-user/add-comment',
      version: version
    })
  })

  // ------------------------------------------
  // POST /allocation/basic-user/add-comment
  // ------------------------------------------
  router.post(ROUTE_ROOT + '/basic-user/add-comment', function (req, res) {
    var orgId = req.body.orgId
    var text = req.body['comment-text']
    var currentUser = req.session.data['currentUser'] || {}
    var detailsUrl = '/' + version + ROUTE_ROOT + '/basic-user/certificate-details?orgId=' + encodeURIComponent(orgId)
    if (!text || !text.trim()) {
      req.session.data[SESSION_KEYS.COMMENT_ERROR] = true
      // To the top, where the error summary takes focus and links to the note.
      return res.redirect(detailsUrl)
    }
    addCommentForUser(req, orgId, text, currentUser)
    res.redirect(detailsUrl + '#case-notes')
  })

  // ------------------------------------------
  // GET /allocation/examples/submission-history
  // Component preview — renders ONLY the submission history (activity)
  // component, with no page chrome. Embedded by the docs patterns library.
  // ------------------------------------------
  router.get(ROUTE_ROOT + '/examples/submission-history', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    var orgId = req.query.orgId || '100105'
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return res.status(404).send('Example certificate not found')
    }

    res.render(version + ROUTE_ROOT + '/examples/submission-history', {
      cert: cert,
      activity: buildActivityFor(req, orgId, cert, submissionUrlsFor(cert, journeyBaseFor(ADMIN))),
      activityLabels: activityLabelsFor(cert),
      isTeamLead: false,
      addCommentUrl: '/' + version + ROUTE_ROOT + '/examples/submission-history-add-comment',
      version: version
    })
  })

  // POST companion — adds a note then returns to the component preview.
  router.post(ROUTE_ROOT + '/examples/submission-history-add-comment', function (req, res) {
    var orgId = req.body.orgId
    var text = req.body['comment-text']
    var currentUser = req.session.data['currentUser'] || {}
    addCommentForUser(req, orgId, text, currentUser)
    res.redirect('/' + version + ROUTE_ROOT + '/examples/submission-history?orgId=' + encodeURIComponent(orgId) + '#case-notes')
  })

  // ------------------------------------------
  // GET /allocation/examples/donut-chart
  // Component preview — the report's ring and its figures table, with no page
  // chrome. Renders the live includes against the live report view model, so
  // the preview cannot drift from the real page. Embedded by the docs
  // implementation library.
  // ------------------------------------------
  router.get(ROUTE_ROOT + '/examples/donut-chart', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    res.render(version + ROUTE_ROOT + '/examples/donut-chart', {
      report: buildAdminReport(req),
      version: version
    })
  })

  // ------------------------------------------
  // GET /allocation/examples/team-lead-overview
  // Component preview — renders ONLY the team-lead workload overview panel
  // (the live allocation-panel-block--allocation-first), with no page chrome.
  // Embedded by the docs patterns library. Reuses the live team-lead data
  // renderer, so the preview cannot drift from the real page: myAllocation and
  // the per-column totals the panel needs are built there, not here.
  // ------------------------------------------
  router.get(ROUTE_ROOT + '/examples/team-lead-overview', function (req, res) {
    renderTeamLeadCerts(req, res, version + ROUTE_ROOT + '/examples/team-lead-overview')
  })

  // ------------------------------------------
  // GET /allocation/examples/team-lead-list
  // Component preview — renders ONLY the team-lead tabbed submissions panel
  // (submissions-tabs--allocation.njk) with the multi-select Assign / Unassign
  // actions, no page chrome. Reuses the live team-lead data renderer so every
  // tab carries real data. Embedded by the docs patterns library to show the
  // Unassign action.
  // ------------------------------------------
  router.get(ROUTE_ROOT + '/examples/team-lead-list', function (req, res) {
    renderTeamLeadCerts(req, res, version + ROUTE_ROOT + '/examples/team-lead-list')
  })

  // ------------------------------------------
  // GET /allocation/examples/assignment?part=bulk-assign|self-assign|unassign
  // Component preview — renders ONE focused allocation assignment panel
  // (the real multi-select table component) with no page chrome. Each
  // "part" is a granular allocation action. Embedded by the docs patterns
  // library.
  // ------------------------------------------
  router.get(ROUTE_ROOT + '/examples/assignment', function (req, res) {
    var part = req.query.part || 'bulk-assign'
    applyPersonaForJourney(req, part === 'self-assign' ? 'caseworker' : 'team-lead')
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    // Focused dataset: a handful of pending direct-producer submissions.
    var pending = allCerts.filter(function (c) {
      return c.type === 'direct-producer' &&
        c.submissionStatus !== 'Not submitted' && c.submissionStatus !== 'Late' &&
        c.reviewStatus === 'Pending'
    })

    var rows
    if (part === 'unassign') {
      // Assigned cases — so the "Assigned to" names show and rows can be unassigned.
      rows = pending.filter(function (c) { return c.allocatedTo }).slice(0, 6)
    } else {
      // Unassigned cases — for bulk assign and self assign.
      rows = pending.filter(function (c) { return !c.allocatedTo }).slice(0, 6)
    }

    // The preview renders the real table component, so it needs the same tab
    // shape the live lists build — one pending tab holding the focused rows.
    var previewTabs = listView.buildTabs(
      WF.tabs.filter(function (t) { return t.id === 'pending' }),
      WF.columnsFor('direct-producer'),
      { pendingTab: { data: rows, count: rows.length } }
    )

    res.render(version + ROUTE_ROOT + '/examples/assignment', {
      part: part,
      wf: WF,
      listTabs: previewTabs,
      currentUserId: currentUser.id,
      version: version
    })
  })

  // POST companion — the preview buttons are visual affordances; this just
  // returns to the same component preview (the full flow lives on the real
  // allocation pages, linked from the doc's "Open in new tab").
  router.post(ROUTE_ROOT + '/examples/assignment-action', function (req, res) {
    var part = req.query.part || 'bulk-assign'
    res.redirect('/' + version + ROUTE_ROOT + '/examples/assignment?part=' + encodeURIComponent(part))
  })

  // ------------------------------------------
  // Caseworker self-allocation removed — allocation is now managed by the team
  // lead. The former POST /caseworker/assign-to-me and GET /caseworker/assign-self
  // handlers (and the list's "Assign to me" controls) have been retired.
  // ------------------------------------------
  // ACCEPT / CANCEL JOURNEY (EA caseworker)
  // ------------------------------------------
  // Replicates the main accept/cancel flows under the allocation route prefix
  // so the back/forward navigation stays inside the allocation experience.
  // Underlying state writes (STATUS_OVERRIDES) match the main shape so the
  // case shows the same status on either page.

  registerDecisionRoutes(router, 'basic-user', 'caseworker', SESSION_KEYS.ALLOCATIONS)

  // ============================================
  // DEVOLVED NATIONS — SELF-ORGANISING JOURNEY
  // ============================================
  //
  // A small devolved-regulator team (no team lead, ~40 cases) that self-
  // organises: members go through one combined list and assign work to
  // themselves, and can unassign their own cases (an edge case). No bulk
  // distribute, no team-lead dashboard. Reuses every caseworker building block
  // (list data, detail page, accept/cancel templates, the multi-select tabs
  // include); the differences are an independent allocation bag, a scoped
  // caseload, and a self-unassign action on the "Assigned to me" tab.

  var SO_BASE = '/' + version + ROUTE_ROOT + '/self-organising'
  var SO_VIEW = version + ROUTE_ROOT + '/self-organising'

  // ------------------------------------------
  // GET /allocation/self-organising/certificates
  // ------------------------------------------
  router.get(ROUTE_ROOT + '/self-organising/certificates', function (req, res) {
    applyPersonaForJourney(req, 'self-organising')
    seedDevolvedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = getDevolvedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.DN_ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getDevolvedMembers())

    var data = buildListPageData(allCerts, currentUser.id, journeyBaseFor('self-organising'))
    var mineCerts = buildMineTab(allCerts, currentUser.id, currentUser.name)
    data.mineTab = { data: mineCerts, count: mineCerts.length }
    data.mineCount = mineCerts.length

    var search = buildSearchVars(req, allCerts, journeyBaseFor('self-organising'))

    var successBanner = req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    delete req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    var assignError = req.session.data[SESSION_KEYS.ASSIGN_ERROR]
    delete req.session.data[SESSION_KEYS.ASSIGN_ERROR]

    var listLocals = listView.buildListLocals(WF, data, {
      columns: WF.columnsFor('direct-producer'),
      searchColumns: WF.searchColumnsFor('direct-producer'),
      subNavValue: 'direct-producer',
      base: SO_BASE
    })

    res.render(SO_VIEW + '/certificates', Object.assign(data, search, listLocals, {
      activeTab: req.query.tab || 'mine',
      currentUserId: currentUser.id,
      // Single combined list — the caseload is scoped to one producer type so
      // the tabs include renders uniform columns.
      producerType: 'direct-producer',
      successBanner: successBanner,
      assignError: assignError,
      version: version
    }))
  })

  // ------------------------------------------
  // GET /allocation/self-organising/certificate-details
  // ------------------------------------------
  router.get(ROUTE_ROOT + '/self-organising/certificate-details', function (req, res) {
    applyPersonaForJourney(req, 'self-organising')
    var orgId = req.query.orgId
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = getDevolvedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.DN_ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getDevolvedMembers())

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return res.redirect(SO_BASE + '/certificates')
    }
    // Nothing submitted means no case to open.
    if (!SHOW_NOT_SUBMITTED && !isSubmitted(cert)) {
      return res.redirect(SO_BASE + '/certificates')
    }

    // The submission a cancellation leaves owing has no record of its own, so
    // overlay it — otherwise the row that linked here says Not submitted and
    // the page it opens says Cancelled. Same view main/ shows.
    if (SHOW_NOT_SUBMITTED && req.query.resubmissionView === 'not-submitted') {
      cert = cocUtils.applyOwedSubmissionView(cert)
    }

    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
    var isMine = cert.allocatedTo === currentUser.id
    var isUnallocated = !cert.allocatedTo

    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] === orgId
    var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS] === orgId
    if (acceptSuccess) delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    if (cancelSuccess) delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]
    var saveFailed = req.session.data[SESSION_KEYS.SAVE_FAILED] === orgId
    if (saveFailed) delete req.session.data[SESSION_KEYS.SAVE_FAILED]

    res.render(SO_VIEW + '/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      isMonitoring: isMonitoring,
      isMine: isMine,
      isUnallocated: isUnallocated,
      acceptSuccess: acceptSuccess,
      cancelSuccess: cancelSuccess,
      saveFailed: saveFailed,
      journeyBase: SO_BASE,
      previousCertificates: buildPreviousCertificates(cert),
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      comments: getCommentsFor(req, orgId),
      activity: buildActivityFor(req, orgId, cert, submissionUrlsFor(cert, journeyBaseFor('self-organising'))),
      activityLabels: activityLabelsFor(cert),
      isTeamLead: false,
      addCommentUrl: SO_BASE + '/add-comment',
      version: version
    })
  })

  // ------------------------------------------
  // POST /allocation/self-organising/add-comment
  // ------------------------------------------
  router.post(ROUTE_ROOT + '/self-organising/add-comment', function (req, res) {
    var orgId = req.body.orgId
    addCommentForUser(req, orgId, req.body['comment-text'], req.session.data['currentUser'] || {})
    res.redirect(SO_BASE + '/certificate-details?orgId=' + encodeURIComponent(orgId) + '#case-notes')
  })

  // ------------------------------------------
  // POST /allocation/self-organising/assign-to-me
  // Multi-select self-assign from the Pending tab. Mirrors the caseworker
  // action but writes the devolved bag.
  // ------------------------------------------
  router.post(ROUTE_ROOT + '/self-organising/assign-to-me', function (req, res) {
    var currentUser = req.session.data['currentUser'] || {}
    if (!currentUser.id) {
      return res.redirect('/')
    }
    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]
    selected = selected.filter(function (v) { return v && v !== '_unchecked' })
    var listUrl = SO_BASE + '/certificates?tab=pending'

    // Nothing selected.
    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign-me', problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Block if any selected case is already assigned. Distinguish cases already
    // assigned to the user themselves from cases a teammate holds (they must
    // unassign it first). Mirrors the team-lead assign-to-me validation.
    var allocations = req.session.data[SESSION_KEYS.DN_ALLOCATIONS] || {}
    var assignedToOther = selected.filter(function (orgId) { return allocations[orgId] && allocations[orgId] !== currentUser.id })
    var assignedToSelf = selected.filter(function (orgId) { return allocations[orgId] === currentUser.id })
    if (assignedToOther.length > 0 || assignedToSelf.length > 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = {
        action: 'assign-me',
        problem: 'already-assigned',
        count: assignedToOther.length + assignedToSelf.length,
        reason: assignedToOther.length > 0 ? 'other' : 'self'
      }
      return res.redirect(listUrl)
    }

    var assigned = 0
    selected.forEach(function (orgId) { allocations[orgId] = currentUser.id; assigned++ })
    req.session.data[SESSION_KEYS.DN_ALLOCATIONS] = allocations
    if (assigned > 0) {
      req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'self-assign', count: assigned }
    }
    res.redirect(listUrl)
  })

  // ------------------------------------------
  // POST /allocation/self-organising/unassign-self
  // Self-unassign from the "Assigned to me" tab (edge case). No reason — it's
  // the user's own work — so this skips the team-lead reason screen.
  // ------------------------------------------
  router.post(ROUTE_ROOT + '/self-organising/unassign-self', function (req, res) {
    var currentUser = req.session.data['currentUser'] || {}
    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]
    selected = selected.filter(function (v) { return v && v !== '_unchecked' })
    var listUrl = SO_BASE + '/certificates?tab=mine'

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Only the user's own assigned cases can be unassigned. If none of the
    // selection is theirs to unassign, surface the already-unassigned message
    // (mirrors the team-lead unassign validation).
    var allocations = req.session.data[SESSION_KEYS.DN_ALLOCATIONS] || {}
    var assignable = selected.filter(function (orgId) { return allocations[orgId] === currentUser.id })
    if (assignable.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'already-unassigned', count: selected.length }
      return res.redirect(listUrl)
    }

    var unassigned = 0
    assignable.forEach(function (orgId) {
      delete allocations[orgId]
      recordAllocationEvent(req, orgId, currentUser.name)
      unassigned++
    })
    req.session.data[SESSION_KEYS.DN_ALLOCATIONS] = allocations
    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'unassign', count: unassigned }
    res.redirect(listUrl)
  })

  registerDecisionRoutes(router, 'self-organising', 'self-organising', SESSION_KEYS.DN_ALLOCATIONS)


  // ============================================
  // DEVOLVED NATIONS — ALLOCATE-BY-PREASSIGNED-LIST JOURNEY
  // ============================================
  //
  // Same small devolved team as the self-organising journey, but a self-service
  // allocation model. Rather than a central person distributing the work, each
  // member opens the page and claims their own producers from a shared pool at
  // the start of the year. A claimed producer leaves the pool for everyone
  // else; unassigning one returns it to the pool. Each member then works their
  // own tab-less queue, where completed work stays put (only its status
  // changes). Reuses the caseworker/self-organising detail + accept/cancel
  // building blocks; the differences are the claim page, an independent
  // allocation bag (PA_ALLOCATIONS), and a single tab-less queue.

  var PA_BASE = '/' + version + ROUTE_ROOT + '/preassigned'
  var PA_VIEW = version + ROUTE_ROOT + '/preassigned'

  // ------------------------------------------
  // GET /allocation/preassigned/certificates
  // The signed-in member's queue — the producers they have claimed, sorted
  // Pending (oldest first) → Not submitted → Accepted → Cancelled. Always
  // offers an "Assign producers" button to claim more from the pool.
  // ------------------------------------------
  router.get(ROUTE_ROOT + '/preassigned/certificates', function (req, res) {
    applyPersonaForJourney(req, 'allocate-by-preassigned-list')
    seedPreassignedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = getPreassignedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.PA_ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getPreassignedCaseworkers())

    // The signed-in caseworker's own producers, across all statuses.
    var mine = buildMineTab(allCerts, currentUser.id, currentUser.name)

    // A cancelled certificate becomes history and the producer owes a fresh one —
    // swap it for a spawned "Not submitted" record so the producer still shows as
    // owing a certificate. The regulator waits on the producer, so it is no action.
    var spawned = []
    mine.forEach(function (row) {
      if (row.displayStatus === 'Cancelled') spawned.push(spawnNotSubmittedFor(row))
    })
    mine = mine.filter(function (row) { return row.displayStatus !== 'Cancelled' })
    if (spawned.length > 0) mine = mine.concat(spawned)

    // Split the caseload by whether the producer has a submission to action.
    // "Needs attention" is one row per outstanding submission, across all four
    // processes (so a producer with two outstanding submissions appears twice).
    // Producers with nothing outstanding fall into "No action needed".
    var needsAttention = []
    var noAction = []
    mine.forEach(function (cert) {
      var outstanding = buildOutstandingSubmissionsForOrg(cert)
      if (outstanding.length > 0) {
        outstanding.forEach(function (sub) {
          needsAttention.push({ orgId: cert.orgId, orgName: cert.orgName, type: sub.type, period: sub.period })
        })
      } else {
        noAction.push({
          orgId: cert.orgId,
          orgName: cert.orgName,
          displayStatus: cert.displayStatus,
          displayStatusClass: cert.displayStatusClass,
          isNewObligation: cert.isNewObligation
        })
      }
    })

    // Keep a producer's rows together (A→Z), then group by submission type.
    needsAttention.sort(function (a, b) {
      return a.orgName.localeCompare(b.orgName) || a.type.localeCompare(b.type)
    })
    noAction.sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

    var needsAttentionProducers = {}
    needsAttention.forEach(function (r) { needsAttentionProducers[r.orgId] = true })

    res.render(PA_VIEW + '/certificates', {
      needsAttention: needsAttention,
      needsAttentionProducerCount: Object.keys(needsAttentionProducers).length,
      noAction: noAction,
      producerCount: mine.length,
      currentUser: currentUser,
      version: version
    })
  })

  // ------------------------------------------
  // CENTRAL ASSIGNMENT — coordinator journey (Wales regulator)
  //   1. /allocate               choose a caseworker
  //   2. /allocate/producers     choose the producers to assign to them
  //   3. /allocate/check         check your answers
  //   4. /allocate/confirmation  confirmation + assign more to another person
  // Regulators allocate within their own nation, so the caseworker options are
  // Wales-only (getPreassignedCaseworkers). One sticky allocation per producer,
  // for the whole scheme year and across every process.
  // ------------------------------------------

  // STEP 1 — GET /allocate: choose the caseworker to assign producers to.
  // START — GET /allocation/preassigned: regulator index landing for this
  // journey. Re-uses the regulator index and links into the assign flow.
  router.get(ROUTE_ROOT + '/preassigned', function (req, res) {
    applyPersonaForJourney(req, 'preassigned-coordinator')
    res.render(PA_VIEW + '/index', Object.assign({
      currentUser: req.session.data['currentUser'] || {},
      version: version,
      pagePath: PA_BASE,
      showManageAccount: true
    }, buildProducerSearch(req)))
  })

  router.get(ROUTE_ROOT + '/preassigned/allocate', function (req, res) {
    applyPersonaForJourney(req, 'preassigned-coordinator')
    seedPreassignedAllocationsIfEmpty(req)
    var assignError = req.session.data[SESSION_KEYS.ASSIGN_ERROR]
    delete req.session.data[SESSION_KEYS.ASSIGN_ERROR]

    res.render(PA_VIEW + '/allocate', {
      caseworkers: getPreassignedCaseworkers(),
      assignTo: req.session.data[SESSION_KEYS.PA_ASSIGN_TO] || null,
      currentUser: req.session.data['currentUser'] || {},
      assignError: assignError,
      version: version
    })
  })

  // STEP 1 — POST /allocate: store the chosen caseworker, go to the producer list.
  router.post(ROUTE_ROOT + '/preassigned/allocate', function (req, res) {
    var caseworkerId = req.body['assign-to']
    if (caseworkerId === '_unchecked') caseworkerId = null
    var caseworker = getPreassignedCaseworkerById(caseworkerId)
    if (!caseworker) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign', problem: 'no-caseworker' }
      return res.redirect(PA_BASE + '/allocate')
    }
    req.session.data[SESSION_KEYS.PA_ASSIGN_TO] = caseworkerId
    // Fresh person → fresh producer selection.
    delete req.session.data[SESSION_KEYS.PA_ASSIGN_SELECTION]
    res.redirect(PA_BASE + '/allocate/producers')
  })

  // STEP 2 — GET /allocate/producers: choose the producers to assign to them.
  router.get(ROUTE_ROOT + '/preassigned/allocate/producers', function (req, res) {
    applyPersonaForJourney(req, 'preassigned-coordinator')
    seedPreassignedAllocationsIfEmpty(req)
    var caseworker = getPreassignedCaseworkerById(req.session.data[SESSION_KEYS.PA_ASSIGN_TO])
    if (!caseworker) return res.redirect(PA_BASE + '/allocate')

    var allCerts = getPreassignedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.PA_ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getPreassignedCaseworkers())

    // Every producer, sorted A→Z, with its current caseworker. Allocation spans
    // all processes, so submission status isn't shown — only who holds it.
    var producers = allCerts.slice().sort(function (a, b) {
      return a.orgName.localeCompare(b.orgName)
    })

    var assignError = req.session.data[SESSION_KEYS.ASSIGN_ERROR]
    delete req.session.data[SESSION_KEYS.ASSIGN_ERROR]

    res.render(PA_VIEW + '/allocate-producers', {
      producers: producers,
      caseworker: caseworker,
      selection: req.session.data[SESSION_KEYS.PA_ASSIGN_SELECTION] || [],
      unassignedCount: producers.filter(function (c) { return !c.allocatedTo }).length,
      currentUser: req.session.data['currentUser'] || {},
      assignError: assignError,
      version: version
    })
  })

  // STEP 2 — POST /allocate/producers: store the selection, go to check answers.
  router.post(ROUTE_ROOT + '/preassigned/allocate/producers', function (req, res) {
    if (!getPreassignedCaseworkerById(req.session.data[SESSION_KEYS.PA_ASSIGN_TO])) {
      return res.redirect(PA_BASE + '/allocate')
    }
    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]
    selected = selected.filter(function (v) { return v && v !== '_unchecked' })

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign', problem: 'empty' }
      return res.redirect(PA_BASE + '/allocate/producers')
    }
    req.session.data[SESSION_KEYS.PA_ASSIGN_SELECTION] = selected
    res.redirect(PA_BASE + '/allocate/check')
  })

  // STEP 3 — GET /allocate/check: check your answers before assigning.
  router.get(ROUTE_ROOT + '/preassigned/allocate/check', function (req, res) {
    applyPersonaForJourney(req, 'preassigned-coordinator')
    var caseworker = getPreassignedCaseworkerById(req.session.data[SESSION_KEYS.PA_ASSIGN_TO])
    var selection = req.session.data[SESSION_KEYS.PA_ASSIGN_SELECTION] || []
    if (!caseworker) return res.redirect(PA_BASE + '/allocate')
    if (selection.length === 0) return res.redirect(PA_BASE + '/allocate/producers')

    var certById = {}
    getPreassignedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
      .forEach(function (c) { certById[c.orgId] = c })
    var selectedProducers = selection.map(function (orgId) {
      return { orgId: orgId, orgName: certById[orgId] ? certById[orgId].orgName : orgId }
    }).sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

    res.render(PA_VIEW + '/allocate-check', {
      caseworker: caseworker,
      selectedProducers: selectedProducers,
      currentUser: req.session.data['currentUser'] || {},
      version: version
    })
  })

  // STEP 3 — POST /allocate/check: write the allocations, go to confirmation.
  router.post(ROUTE_ROOT + '/preassigned/allocate/check', function (req, res) {
    var caseworker = getPreassignedCaseworkerById(req.session.data[SESSION_KEYS.PA_ASSIGN_TO])
    var selection = req.session.data[SESSION_KEYS.PA_ASSIGN_SELECTION] || []
    if (!caseworker || selection.length === 0) return res.redirect(PA_BASE + '/allocate')

    var allocations = req.session.data[SESSION_KEYS.PA_ALLOCATIONS] || {}
    selection.forEach(function (orgId) { allocations[orgId] = caseworker.id })
    req.session.data[SESSION_KEYS.PA_ALLOCATIONS] = allocations

    req.session.data[SESSION_KEYS.PA_ASSIGN_CONFIRMATION] = { count: selection.length, memberName: caseworker.name }
    delete req.session.data[SESSION_KEYS.PA_ASSIGN_TO]
    delete req.session.data[SESSION_KEYS.PA_ASSIGN_SELECTION]
    res.redirect(PA_BASE + '/allocate/confirmation')
  })

  // STEP 4 — GET /allocate/confirmation: confirmation + assign more.
  router.get(ROUTE_ROOT + '/preassigned/allocate/confirmation', function (req, res) {
    applyPersonaForJourney(req, 'preassigned-coordinator')
    var confirmation = req.session.data[SESSION_KEYS.PA_ASSIGN_CONFIRMATION]
    delete req.session.data[SESSION_KEYS.PA_ASSIGN_CONFIRMATION]
    if (!confirmation) return res.redirect(PA_BASE + '/allocate')

    res.render(PA_VIEW + '/allocate-confirmation', {
      confirmation: confirmation,
      currentUser: req.session.data['currentUser'] || {},
      version: version
    })
  })

  // ------------------------------------------
  // POST /allocation/preassigned/unassign
  // Return selected producers to the shared pool. Every queue row is selectable,
  // but accepted work stays on the queue — trying to unassign it is blocked with
  // a validation message rather than hidden. (Cancelled submissions no longer
  // appear on the queue; the spawned not-submitted resubmission can be
  // unassigned like any other in-flight work.)
  // ------------------------------------------
  router.post(ROUTE_ROOT + '/preassigned/unassign', function (req, res) {
    var currentUser = req.session.data['currentUser'] || {}
    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]
    selected = selected.filter(function (v) { return v && v !== '_unchecked' })

    var listUrl = PA_BASE + '/certificates'
    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Block the action if any selection is an accepted submission — those stay
    // on the queue. A cancelled producer's only visible row is the spawned
    // not-submitted resubmission, which is in-flight work and can be unassigned.
    // Look the status up from the override-applied cert pool.
    var certs = getPreassignedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var certById = {}
    certs.forEach(function (c) { certById[c.orgId] = c })
    var blocked = selected.filter(function (orgId) {
      var c = certById[orgId]
      return c && c.reviewStatus === 'Accepted'
    })
    if (blocked.length > 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'completed', count: blocked.length }
      return res.redirect(listUrl)
    }

    var allocations = req.session.data[SESSION_KEYS.PA_ALLOCATIONS] || {}
    var removable = selected.filter(function (orgId) { return allocations[orgId] === currentUser.id })
    removable.forEach(function (orgId) { delete allocations[orgId] })
    req.session.data[SESSION_KEYS.PA_ALLOCATIONS] = allocations

    if (removable.length > 0) {
      req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'unassign', count: removable.length }
    }
    res.redirect(listUrl)
  })

  // ------------------------------------------
  // GET /allocation/preassigned/certificate-details
  // ------------------------------------------
  router.get(ROUTE_ROOT + '/preassigned/certificate-details', function (req, res) {
    applyPersonaForJourney(req, 'allocate-by-preassigned-list')
    var orgId = req.query.orgId
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = getPreassignedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.PA_ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getPreassignedCaseworkers())

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return res.redirect(PA_BASE + '/certificates')
    }
    // Nothing submitted means no case to open.
    if (!SHOW_NOT_SUBMITTED && !isSubmitted(cert)) {
      return res.redirect(PA_BASE + '/certificates')
    }

    // The submission a cancellation leaves owing has no record of its own, so
    // overlay it — otherwise the row that linked here says Not submitted and
    // the page it opens says Cancelled. Same view main/ shows.
    if (SHOW_NOT_SUBMITTED && req.query.resubmissionView === 'not-submitted') {
      cert = cocUtils.applyOwedSubmissionView(cert)
    }

    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
    var isMine = cert.allocatedTo === currentUser.id

    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] === orgId
    var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS] === orgId
    if (acceptSuccess) delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    if (cancelSuccess) delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]
    var saveFailed = req.session.data[SESSION_KEYS.SAVE_FAILED] === orgId
    if (saveFailed) delete req.session.data[SESSION_KEYS.SAVE_FAILED]

    res.render(PA_VIEW + '/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      isMonitoring: isMonitoring,
      isMine: isMine,
      acceptSuccess: acceptSuccess,
      cancelSuccess: cancelSuccess,
      saveFailed: saveFailed,
      journeyBase: PA_BASE,
      previousCertificates: buildPreviousCertificates(cert),
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      comments: getCommentsFor(req, orgId),
      activity: buildActivityFor(req, orgId, cert, submissionUrlsFor(cert, journeyBaseFor('preassigned'))),
      activityLabels: activityLabelsFor(cert),
      isTeamLead: false,
      addCommentUrl: PA_BASE + '/add-comment',
      version: version
    })
  })

  // ------------------------------------------
  // POST /allocation/preassigned/add-comment
  // ------------------------------------------
  router.post(ROUTE_ROOT + '/preassigned/add-comment', function (req, res) {
    var orgId = req.body.orgId
    addCommentForUser(req, orgId, req.body['comment-text'], req.session.data['currentUser'] || {})
    res.redirect(PA_BASE + '/certificate-details?orgId=' + encodeURIComponent(orgId) + '#case-notes')
  })

  // ------------------------------------------
  // ACCEPT / CANCEL JOURNEY (allocate-by-preassigned-list)
  // ------------------------------------------
  registerDecisionRoutes(router, 'preassigned', 'allocate-by-preassigned-list', SESSION_KEYS.PA_ALLOCATIONS)

}


// ============================================
// EXPORT: caseworker's outstanding items for the basic-user homepage
// ============================================
//
// Returns the current user's active (outstanding) certificates of compliance,
// normalised to the shared homepage-item shape. Uses the basic-user allocation
// bag (SESSION_KEYS.ALLOCATIONS) and seeds it on first call so counts match the
// basic-user certificates page. Active = anything not yet Accepted or Cancelled.
function getCaseworkerActiveItems (req, currentUserId, ver) {
  return getCaseworkerItems(req, currentUserId, ver).filter(function (c) { return c.active })
}

// Every certificate allocated to the user, outstanding or not, each flagged
// `active` (not yet Accepted or Cancelled). The regulator index's task
// dashboard shows the inactive ones as completed.
function getCaseworkerItems (req, currentUserId, ver) {
  if (!currentUserId) return []
  seedAllocationsIfEmpty(req)
  var toIso = function (value) {
    if (!value) return ''
    var d = new Date(value)
    if (isNaN(d.getTime())) return ''
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
  }
  var certs = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
  certs = addAllocationData(certs, req.session.data[SESSION_KEYS.ALLOCATIONS] || {}, getTeamMembers())
  // To do: every certificate the user holds, an accepted one taken to cancel
  // it included. Completed: what they accepted or cancelled, since a decision
  // leaves a certificate held by no one (user, 2 Dec 2026).
  var userName = (req.session.data.currentUser || {}).name
  var items = []
  certs.map(function (c) { return Object.assign({}, c, deriveDisplayStatus(c)) }).forEach(function (c) {
    var decided = c.displayStatus === 'Accepted' || c.displayStatus === 'Cancelled'
    if (c.allocatedTo === currentUserId) items.push(Object.assign({ active: true }, c))
    if (decided && c.reviewedBy === userName) items.push(Object.assign({ active: false }, c))
  })
  // The explorations dashboard's words for a CSoC item.
  var dashboardWords = pageContent.pageContent('v4/explorations/regulator-index/dashboard')
  return items
    .map(function (c) {
      return {
        active: c.active,
        type: c.type,
        submissionStatus: c.submissionStatus,
        processKey: 'coc',
        process: dashboardWords.certificateItem.process,
        orgName: c.orgName,
        orgId: c.orgId || '',
        reference: '',
        subType: '',
        // Obligation columns mirror the basic-user certificates listing so the
        // CoC tab shows the same data: Recycling obligations + Percentage met.
        obligationStatus: c.obligationStatus,
        obligationPercent: c.obligationPercent,
        status: c.displayStatus,
        statusClass: c.displayStatusClass || '',
        dateLabel: c.submissionDate || '',
        dateIso: toIso(c.submissionDate),
        dateHeader: dashboardWords.certificateItem.dateHeader,
        detailHref: '/' + ver + ROUTE_ROOT + '/basic-user/certificate-details?orgId=' + encodeURIComponent(c.orgId)
      }
    })
}

// Register this instance's routes, or only those routeFilter keeps.
// ------------------------------------------
// GET /export-all — the Download report (Excel), CDP re-platform's own copy
// ------------------------------------------
//
// A copy of v3 main's export-all (app/routes/v3/main-coc.js, buildAllExport),
// so this one can change without touching main (CSOC-01, decided 18 Nov 2026).
// Same rows and columns, every UK nation, as main's. No Assigned to column: it
// was not a stakeholder decision (user, 9 Dec 2026). Main's one-row-per-submission
// design variant and its ?period=closed read are not copied: nothing here links to them.
function buildCsocReport (req, res, next) {
  var producerType = req.query['producer-type']
  if (producerType !== 'direct-producer' && producerType !== 'compliance-scheme') {
    producerType = 'direct-producer'
  }
  var isCs = producerType === 'compliance-scheme'

  var certs = enrichAllCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    .filter(function (cert) { return cert.type === producerType })
    .sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

  // Each producer's period, resolved once: where it is now, how many times it
  // has been cancelled, and every decision in order.
  var rows = certs.map(function (cert) {
    var submissions = buildCurrentYearSubmissions(cert)
    var current = submissions[submissions.length - 1]
    var decisions = buildEventLog(cert)
    return {
      cert: cert,
      status: current.status,
      submissionDate: current.date,
      cancellationEvents: decisions.filter(function (d) { return d.action === 'Cancelled' }),
      statusesWhenCancelled: submissions
        .filter(function (s) { return s.status === 'Cancelled' })
        .map(function (s) { return s.statusWhenCancelled }),
      decisions: decisions
    }
  })

  // What was done to the submission the producer is on now. Empty, not
  // "No data": a spreadsheet reads an empty cell as nothing.
  var currentAction = function (r, field) {
    if (r.status !== 'Accepted') return ''
    var last = r.decisions[r.decisions.length - 1] || {}
    return last[field] || ''
  }

  var columns = [
    { label: 'Organisation name', value: function (r) { return r.cert.orgName } },
    { label: 'Organisation ID', value: function (r) { return r.cert.orgId } },
    { label: 'Status', value: function (r) { return r.status } }
  ]

  if (isCs) {
    columns.push({
      label: 'Regulation 43',
      value: function (r) {
        if (r.status === 'Not submitted') return ''
        return r.cert.reg43Status === 'compliant' ? 'Compliant' : 'Not compliant'
      }
    })
  }

  columns.push(
    { label: 'Recycling obligations', value: function (r) { return r.cert.obligationStatus === 'met' ? 'Met' : 'Not met' } },
    { label: 'Percentage met', value: function (r) { return r.cert.obligationPercent } },
    {
      label: 'Total obligation (tonnes)',
      value: function (r) {
        return (r.cert.breakdown || []).reduce(function (sum, m) {
          return sum + (m.obligationTonnes || 0)
        }, 0)
      }
    },
    {
      label: 'Date submitted',
      value: function (r) { return r.submissionDate ? formatDisplayDate(r.submissionDate) : '' }
    },
    { label: 'Date accepted', value: function (r) { return currentAction(r, 'date') } },
    { label: 'Accepted by', value: function (r) { return currentAction(r, 'by') } },
    { label: 'Cancellations', value: function (r) { return r.cancellationEvents.length } }
  )

  // One block per cancellation, oldest first, as far as the most cancelled
  // producer goes. Variable width, so it goes last.
  var longest = rows.reduce(function (most, row) {
    return Math.max(most, row.cancellationEvents.length)
  }, 0)
  for (var step = 0; step < longest; step++) {
    ;(function (at) {
      var label = 'Cancellation ' + (at + 1)
      var nth = function (list) { return list[at] }
      var cancellation = function (r) { return nth(r.cancellationEvents) || {} }
      columns.push(
        { label: 'Date submitted', group: label, value: function (r) { return cancellation(r).submittedDate || '' } },
        { label: 'Date cancelled', group: label, value: function (r) { return cancellation(r).date || '' } },
        { label: 'Cancelled by', group: label, value: function (r) { return cancellation(r).by || '' } },
        { label: 'Reason', group: label, value: function (r) { return cancellation(r).reason || '' } },
        { label: 'Status when cancelled', group: label, value: function (r) { return nth(r.statusesWhenCancelled) || '' } }
      )
    })(step)
  }

  var downloadedOn = new Date()
  var pad = function (n) { return String(n).padStart(2, '0') }
  var fileDate = pad(downloadedOn.getDate()) + '-' + pad(downloadedOn.getMonth() + 1) +
    '-' + downloadedOn.getFullYear()
  var filename = COMPLIANCE_YEAR + '-csoc-' +
    (isCs ? 'compliance-schemes' : 'direct-producers') + '-all-' + fileDate + '.xlsx'

  reportWorkbook.buildGroupedSheetWorkbook({
    columns: columns,
    rows: rows.map(function (row) {
      return columns.map(function (col) { return col.value(row) })
    })
  }).then(function (body) {
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"')
    res.send(body)
  }).catch(function (err) { next(err) })
}

function register (router) {
  // A stable iteration sits under the same root as all users, whose mount
  // already runs these for every address there; twice would loop (S19).
  if (STABLE) {
    // Its pages read none of the home page feature flags (S7).
    router.use(ROUTE_ROOT + '/' + ADMIN, function (req, res, next) { res.locals.ignoreFlags = true; next() })
  } else {
    if (CASE_MODEL) router.use(ROUTE_ROOT, noNation, translateCaseIds)
    router.use(ROUTE_ROOT, function (req, res, next) { wallState(req); next() })
    router.get(ROUTE_ROOT + '/export-all', buildCsocReport)
  }
  // The shared allocation routes: assign, unassign, assign to me and assign
  // by count under the admin user's path, bulk assign under the journey's.
  // Assigned tab (Cancelled tab flag on): each table's Unassign acts on that table's ticked
  // rows only, though both tables share the page's one form.
  router.post(ROUTE_ROOT + '/' + ADMIN + '/unassign', function (req, res, next) {
    var section = req.body.tab
    if (section !== 'team-mine' && section !== 'team-others') return next()
    var bag = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var me = (req.session.data.currentUser || {}).id
    req.body['selected-orgs'] = [].concat(req.body['selected-orgs'] || []).filter(function (id) {
      return id === '_unchecked' || (section === 'team-mine' ? bag[id] === me : bag[id] && bag[id] !== me)
    })
    next()
  })
  // A stable iteration assigns to self only: the routes that assign to
  // someone else are not registered, so their addresses are not found (S16).
  var ASSIGN_OTHERS = /\/(assign-to-basic-user|assign-count|distribute-settings|distribute-review)$/
  alloc.register(STABLE ? {
    use: router.use.bind(router),
    get: function (path) { if (!ASSIGN_OTHERS.test(path)) router.get.apply(router, arguments) },
    post: function (path) { if (!ASSIGN_OTHERS.test(path)) router.post.apply(router, arguments) }
  } : router, ROUTE_ROOT + '/' + ADMIN, ROUTE_ROOT)
  if (!opts.routeFilter) return registerM3AllocationRoutes(router)
  function keep (path) { return [].concat(path).some(opts.routeFilter) }
  registerM3AllocationRoutes({
    get: function (path) { if (keep(path)) router.get.apply(router, arguments) },
    post: function (path) { if (keep(path)) router.post.apply(router, arguments) }
  })
}

// A user with no nation opens nothing: no list, count, search, assignment or
// details (D4, S21). Checked before anything else.
function noNation (req, res, next) {
  if (!allocationLayer.hasNoNation(req)) return next()
  res.status(403).render(version + '/no-nation', { version: version })
}

// D5 on the way in: a case id in the address, a form or a checkbox becomes the
// orgId every route here reads. An unknown case id becomes an orgId nothing
// has, so the page treats it as not found. An old ?orgId= address of a case
// page is sent on to its case id address.
function translateCaseIds (req, res, next) {
  var url = new URL(req.url, 'http://localhost')
  var q = url.searchParams
  if ((req.method === 'GET' || req.method === 'HEAD') && q.has('orgId') && !q.has('caseId') && CASE_PAGES.test(url.pathname)) {
    var caseId = caseIds.caseIdFor(q.get('orgId'))
    // Another nation's case is not redirected, so the old address does not show it exists (S20).
    if (caseId && inRegulatorPool(q.get('orgId'))) {
      q.set('caseId', caseId)
      q.delete('orgId')
      return res.redirect(301, req.baseUrl + url.pathname + url.search)
    }
  }
  if (q.has('caseId')) {
    q.set('orgId', caseIds.orgIdFor(q.get('caseId')) || '')
    q.delete('caseId')
    // req.query is read from req.url on every use (Express 5), so rewrite it.
    req.url = url.pathname + url.search
  }
  var body = req.body
  if (body && body.caseId !== undefined) {
    body.orgId = caseIds.orgIdFor(body.caseId) || ''
    delete body.caseId
  }
  if (body && body['selected-orgs'] !== undefined) {
    body['selected-orgs'] = [].concat(body['selected-orgs']).map(function (id) { return caseIds.orgIdFor(id) || id })
  }
  next()
}

// The admin user's Unassigned and assigned (to me + to others) tab counts,
// both producer types together, from the same rows the list builds its tabs
// from. For the regulator index exploration's grouped cards.
function adminHolderCounts (req) {
  seedAllocationsIfEmpty(req)
  var certs = addAllocationData(enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}),
    req.session.data[SESSION_KEYS.ALLOCATIONS] || {}, getTeamMembers())
  var data = buildListPageData(certs, (req.session.data.currentUser || {}).id, journeyBaseFor(ADMIN))
  return { unassigned: data.unassignedTab.count, assigned: data.teamTab.count + data.mineTab.count }
}

return { register: register, getCaseworkerActiveItems: getCaseworkerActiveItems, getCaseworkerItems: getCaseworkerItems, alloc: alloc, adminHolderCounts: adminHolderCounts, buildSearchVars: buildSearchVars }
}

module.exports = { createCsocAllocation: createCsocAllocation, byKeyThenName: byKeyThenName }
