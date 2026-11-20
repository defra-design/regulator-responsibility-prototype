// ============================================
// Organisation view (v4): everything about one producer on one page
// ============================================
//
// Brief: briefs/2026-11-12-organisation-view.md.
//
// Search for an organisation in the regulator's own nation, then one page
// with a compact summary, open submissions with who holds each, and every
// current and previous submission by data type. Two layouts of the same page
// (?layout=sub, MoJ sub-navigation; ?layout=side, MoJ side navigation;
// ?layout=cards, a card per area opening its section) share one set of
// section includes. No decisions are taken here: each open
// submission links to its own details page.
//
// The rows, allocations and people are cdp-migration.js's, passed in as deps,
// so this page and the lists cannot disagree.

var submissionHistory = require('../../../lib/v4/submission-history')
var generatedSubmissions = require('../../../lib/generated-submissions')
var searchTermRules = require('../../../lib/v4/search-term')
var payments = require('../../../lib/data/payments')
var buildPreviousCertificates = require('../../../lib/data/certificates').buildPreviousCertificates
var engine = require('../../../lib/data-comparison-engine')

// v4 has no "Not submitted" case (user, 20 Nov 2026). Kept so it can come back:
// true shows it again. See briefs/2026-11-20-v4-no-not-submitted.md.
var SHOW_NOT_SUBMITTED = false

var SESSION = {
  SEARCH: 'a21ov-search',
  // The case the assign picker is for: { orgId, section, caseId, layout }.
  ASSIGN: 'a21ov-assign',
  ASSIGN_ERROR: 'a21ov-assign-error',
  // Notes about an organisation, by orgId, newest first. Append-only.
  NOTES: 'a21ov-notes',
  NOTE_ERROR: 'a21ov-note-error'
}

var SECTIONS = ['open', 'users', 'registration', 'packaging', 'certificates', 'payments', 'notes']
var LAYOUTS = ['sub', 'side', 'cards']

function layoutOf (value) { return LAYOUTS.indexOf(value) !== -1 ? value : 'sub' }
// The cards layout opens on its overview of cards; the others on open submissions.
function sectionOf (value, layout) { return SECTIONS.indexOf(value) !== -1 ? value : (layout === 'cards' ? 'overview' : 'open') }

function registerOrganisationViewRoutes (router, d) {
  var PATH = '/explorations/organisation-view'
  var BASE = '/' + d.version + PATH
  var VIEW = d.version + PATH

  function pageUrl (orgId, layout, section) {
    return BASE + '/organisation?id=' + encodeURIComponent(orgId) + '&layout=' + layout + (section ? '&section=' + section : '')
  }

  // Another nation's organisation, or none, goes back to search (S13, S14).
  function organisationFor (req, id) {
    var org = d.findOrganisation(id)
    return org && d.inRegulatorPool(org.orgId) ? org : null
  }

  // ------------------------------------------
  // The four kinds of case, with who holds each
  // ------------------------------------------

  // Every allocation the page reads, by section. lane is what a section's team
  // depends on (certificates have a team per producer type).
  function caseSources (req, orgId) {
    var mine = function (r) { return String(r.orgId) === String(orgId) }
    return {
      registration: {
        alloc: d.regAllocation,
        rows: d.regAllocation.stamp(req, d.registrationRows(req).filter(mine)),
        idOf: function (r) { return r.refNumber },
        href: function (r) { return '/' + d.version + '/registration/registration-details?ref=' + encodeURIComponent(r.refNumber) + (r.size ? '&size=' + r.size : '') }
      },
      packaging: {
        alloc: d.pdAllocation,
        rows: d.pdAllocation.stamp(req, d.packagingRows(req).filter(mine)),
        idOf: function (r) { return r.refNumber },
        href: function (r) { return '/' + d.version + '/packaging-data/submission-details?ref=' + encodeURIComponent(r.refNumber) }
      },
      applications: {
        alloc: d.apAllocation,
        rows: d.apAllocation.stamp(req, d.applicationRows(req).filter(function (r) { return String(r.submissionId) === String(orgId) })),
        idOf: function (r) { return r.id },
        href: function () { return '/' + d.version + '/manage-organisation/organisation-details?id=' + encodeURIComponent(orgId) }
      },
      certificates: {
        alloc: d.csocAlloc,
        rows: d.csocAlloc.stamp(req, d.certificateRows(req).filter(mine)),
        idOf: function (r) { return r.orgId },
        lane: function (r) { return r.type },
        href: function (r) { return '/' + d.version + '/certificates-of-compliance/admin-user/certificate-details?orgId=' + encodeURIComponent(r.orgId) }
      }
    }
  }

  // What each open case shows: its section, its name (data), status, holder.
  function openCases (req, orgId, layout, paymentRows) {
    var sources = caseSources(req, orgId)
    var cases = []
    Object.keys(sources).forEach(function (section) {
      var src = sources[section]
      src.rows.filter(function (r) { return src.alloc.isActive(r) }).forEach(function (r) {
        var id = src.idOf(r)
        cases.push({
          section: section,
          id: id,
          name: caseName(section, r),
          // A certificate's open status is its review status (CSoC vocabulary).
          status: section === 'certificates' ? r.reviewStatus : (r.displayStatus || r.applicationStatus || r.registrationStatus),
          statusClass: section === 'certificates' ? '' : (r.displayStatusClass || r.statusClass || ''),
          date: r.date || r.submissionDate || r.applicationDate || '',
          sortTime: new Date(r.date || r.submissionDate || r.applicationDate || 0).getTime() || 0,
          resubmission: section === 'packaging' ? !!r.isResubmission : (section === 'registration' && /-R\d+$/.test(r.refNumber || '')),
          allocatedToName: r.allocatedToName,
          href: src.href(r),
          assignHref: r.allocatedTo ? null : BASE + '/assign?id=' + encodeURIComponent(orgId) + '&section=' + section + '&case=' + encodeURIComponent(id) + '&layout=' + layout
        })
      })
    })
    // A certificate not submitted needs attention too, though no one holds it:
    // dated by its deadline, 31 January after the compliance year (Domain rules).
    var cert = d.certificateRows(req).filter(function (r) { return String(r.orgId) === String(orgId) })[0]
    if (SHOW_NOT_SUBMITTED && cert && cert.submissionStatus === 'Not submitted') {
      var due = new Date(Date.UTC((parseInt(cert.complianceYear, 10) || 0) + 1, 0, 31))
      cases.push({ section: 'certificates', id: cert.orgId, name: caseName('certificates', cert), status: 'Not submitted', statusClass: 'govuk-tag--grey', sortTime: due.getTime(), notSubmitted: true, href: sources.certificates.href(cert) })
    }
    // An overdue payment needs attention too, dated by when it was due.
    ;(paymentRows || []).filter(function (p) { return p.status === 'overdue' }).forEach(function (p) {
      cases.push({ section: 'payments', name: { section: 'payments', kind: p.kind, detail: p.label }, overdue: true, amountText: p.amountText, sortTime: p.dueTime, href: pageUrl(orgId, layout, 'payments') })
    })
    cases.forEach(function (c) { c.timestamp = new Date(c.sortTime).toISOString() })
    // Oldest first, as every v4 list opens (3 Nov 2026).
    return cases.sort(function (a, b) { return a.sortTime - b.sortTime })
  }

  // The data each case is named by: the year, the period or the people.
  function caseName (section, r) {
    if (section === 'registration') return { section: 'registration', detail: String(r.year || '') + (r.refNumber ? ' · ' + String(r.refNumber).replace(/-R\d+$/, '') : '') }
    if (section === 'packaging') return { section: 'packaging', detail: r.SubmissionPeriod || '' }
    if (section === 'applications') return { section: 'applications', detail: (r.people || []).map(function (p) { return p.name }).join(', ') }
    return { section: 'certificates', detail: String(r.complianceYear || '') }
  }

  // ------------------------------------------
  // History by data type
  // ------------------------------------------

  function registrationHistory (req, orgId) {
    var rows = d.registrationRows(req).filter(function (r) { return String(r.orgId) === String(orgId) })
      .map(function (r) { return Object.assign({}, r, { displayStatus: r.displayStatus || r.registrationStatus }) })
    if (!rows.length) return []
    // A scheme registers twice, a large and a small submission. Earlier years
    // are seeded once, from the first; the other adds only its own rows.
    var bySize = {}
    rows.forEach(function (r) { var k = r.size || 'all'; (bySize[k] = bySize[k] || []).push(r) })
    var keys = Object.keys(bySize)
    var history = submissionHistory.registrationHistory(bySize[keys[0]], null, d.regTagClasses)
    keys.slice(1).forEach(function (k) {
      var year = parseInt(bySize[k][0].year, 10)
      history = history.concat(submissionHistory.registrationHistory(bySize[k], null, d.regTagClasses).filter(function (e) { return e.year === year }))
    })
    return history.sort(function (a, b) { return b.sortTime - a.sortTime })
  }

  function packagingHistory (req, orgId, org) {
    var family = d.packagingRows(req).filter(function (r) { return String(r.orgId) === String(orgId) })
    if (!family.length) return []
    var latest = family.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date) })[0]
    // packagingHistory leaves out the submission it is given, so it goes back in.
    var current = {
      period: latest.SubmissionPeriod,
      resubmission: !!latest.isResubmission,
      status: latest.displayStatus || latest.packagingStatus,
      statusClass: d.pdTagClasses[latest.displayStatus || latest.packagingStatus] || '',
      date: latest.date,
      sortTime: new Date(latest.date).getTime(),
      ref: latest.refNumber,
      downloadHref: generatedSubmissions.fileUrl('packaging', orgId,
        ((String(latest.SubmissionPeriod).match(/(20\d\d)/) || [])[1] || (parseInt(latest.year, 10) - 1)) + '-' + generatedSubmissions.halfOf(latest.SubmissionPeriod))
    }
    return [current].concat(submissionHistory.packagingHistory(latest, d.pdTagClasses, family))
      .sort(function (a, b) { return b.sortTime - a.sortTime })
  }

  // Assumption: a registration for year Y is connected to the January to
  // June packaging data of Y−1, the half reported before it.
  function withConnectedH1 (regHistory, pdHistory) {
    return regHistory.map(function (e) {
      var period = 'January to June ' + (e.year - 1)
      var h1 = pdHistory.filter(function (p) { return p.period === period && !p.resubmission })[0] || null
      return Object.assign({}, e, { connectedH1: h1 ? { period: period, status: h1.status, statusClass: h1.statusClass } : null })
    })
  }

  // The current certificate first, then earlier years, as the previous years
  // table shows them (lib/data/certificates.js).
  function certificateHistory (req, orgId) {
    var cert = d.certificateRows(req).filter(function (c) { return String(c.orgId) === String(orgId) })[0]
    if (!cert) return { cert: null, rows: [] }
    var current = {
      year: parseInt(cert.complianceYear, 10) || '',
      submissionDate: cert.submissionDate || null,
      submissionStatus: cert.submissionStatus,
      submissionStatusClass: cert.submissionStatus === 'Not submitted' ? 'govuk-tag--grey' : '',
      // As buildPreviousCertificates words and colours them.
      obligationStatus: cert.obligationStatus === 'met' ? 'Met' : 'Not met',
      obligationStatusClass: cert.obligationStatus === 'met' ? 'govuk-tag--green' : 'govuk-tag--red'
    }
    // No current-year row until something is submitted; past years stay.
    var currentRows = SHOW_NOT_SUBMITTED || cert.submissionStatus !== 'Not submitted' ? [current] : []
    return { cert: cert, rows: currentRows.concat(buildPreviousCertificates(cert)) }
  }

  // High level: one line per submission, with its status, newest first,
  // and this page's notes among them.
  function timeline (req, orgId, regHistory, pdHistory, certRows) {
    var items = []
    regHistory.forEach(function (e) {
      items.push({ kind: 'system', event: 'registration', detail: String(e.year), dateText: e.date, sortTime: e.sortTime, status: e.status, statusClass: e.statusClass })
    })
    pdHistory.forEach(function (e) {
      items.push({ kind: 'system', event: 'packaging', detail: e.period, dateText: e.date, sortTime: e.sortTime, status: e.status, statusClass: e.statusClass })
    })
    certRows.forEach(function (e) {
      if (!e.submissionDate) return
      items.push({ kind: 'system', event: 'certificates', detail: String(e.year), dateText: e.submissionDate, sortTime: new Date(e.submissionDate).getTime() || 0, status: e.submissionStatus, statusClass: e.submissionStatusClass })
    })
    ;((req.session.data[SESSION.NOTES] || {})[orgId] || []).forEach(function (n) {
      items.push(Object.assign({ kind: 'note' }, n))
    })
    return items.sort(function (a, b) { return b.sortTime - a.sortTime })
  }

  // ------------------------------------------
  // People: as the organisation details page groups them, with applications
  // ------------------------------------------
  function peopleWithApplications (req, orgId) {
    var applicationsById = {}
    d.applicationRows(req).filter(function (r) { return String(r.submissionId) === String(orgId) }).forEach(function (request) {
      request.people.forEach(function (p) { applicationsById[p.id] = p })
    })
    var people = d.peopleFor(orgId, req)
    Object.keys(people).forEach(function (key) {
      people[key] = people[key].map(function (person) {
        return Object.assign({}, person, { application: applicationsById[person.id] || null })
      })
    })
    return people
  }

  // ------------------------------------------
  // Routes
  // ------------------------------------------

  router.get([PATH, PATH + '/index'], function (req, res) {
    res.render(VIEW + '/index', { layout: layoutOf(req.query.layout) })
  })

  router.post(PATH + '/index', function (req, res) {
    var layout = layoutOf(req.body.layout)
    var searchTerm = String(req.session.data[SESSION.SEARCH] || '').trim()
    if (!searchTerm || searchTermRules.tooShort(searchTerm)) {
      // Error wording as /manage-organisation's search (cdp-migration.js).
      var errText = searchTerm ? searchTermRules.minLengthText : 'Enter an organisation name or ID'
      return res.render(VIEW + '/index', {
        layout: layout,
        errors: { search: { text: errText } },
        errorSummary: [{ text: errText, href: '#' + SESSION.SEARCH }]
      })
    }
    res.redirect(BASE + '/search-results?layout=' + layout)
  })

  router.get(PATH + '/search-results', function (req, res) {
    var layout = layoutOf(req.query.layout)
    res.render(VIEW + '/search-results', {
      layout: layout,
      results: d.searchOrganisations(String(req.session.data[SESSION.SEARCH] || '').trim()).map(d.withLiveType),
      backHref: BASE + '?layout=' + layout
    })
  })

  router.get(PATH + '/organisation', function (req, res) {
    var org = organisationFor(req, req.query.id)
    var layout = layoutOf(req.query.layout)
    if (!org) return res.redirect(BASE + '?layout=' + layout)
    var orgId = org.orgId
    var section = sectionOf(req.query.section, layout)

    var regHistory = registrationHistory(req, orgId)
    var pdHistory = packagingHistory(req, orgId, org)
    var certs = certificateHistory(req, orgId)
    var people = peopleWithApplications(req, orgId)
    var current = d.currentRecordFor(orgId)
    // A direct producer's size is held on the organisation (organisations.json
    // producerSize); a compliance scheme has none: it registers once for each.
    var isScheme = d.withLiveType(org).displayType === 'Compliance scheme'
    var typeLabel = isScheme ? 'Compliance scheme' : (org.producerSize || null)

    var paymentRows = payments.forOrganisation(orgId, typeLabel, regHistory, pdHistory, new Date())

    var assignError = req.session.data[SESSION.ASSIGN_ERROR] || null
    var noteError = req.session.data[SESSION.NOTE_ERROR] || null
    delete req.session.data[SESSION.ASSIGN_ERROR]
    delete req.session.data[SESSION.NOTE_ERROR]

    res.render(VIEW + '/organisation', {
      layout: layout,
      section: section,
      pageBase: BASE + '/organisation?id=' + encodeURIComponent(orgId) + '&layout=' + layout,
      // In the cards layout a section goes back to the cards.
      backHref: layout === 'cards' && section !== 'overview' ? pageUrl(orgId, layout) : BASE + '/search-results?layout=' + layout,
      organisation: d.withLiveType(org),
      addressLines: d.addressLinesFor(org.registeredAddress),
      registeredNation: (current && current.registeredNation) || null,
      typeLabel: typeLabel,
      isScheme: isScheme,
      approvedPerson: people.approved[0] || null,
      openCases: openCases(req, orgId, layout, paymentRows),
      people: people,
      registrationHistory: withConnectedH1(regHistory, pdHistory),
      packagingHistory: pdHistory,
      registrationDownloadHref: d.registrationFileFor(typeLabel),
      packagingDownloadHref: d.packagingFileFor(typeLabel),
      certificate: certs.cert,
      certificateRows: certs.rows,
      payments: paymentRows,
      activity: timeline(req, orgId, regHistory, pdHistory, certs.rows),
      addCommentUrl: BASE + '/add-note?layout=' + layout,
      recordId: orgId,
      commentError: !!noteError,
      assignError: assignError,
      compareHref: engine.hasComparison(orgId) ? BASE + '/compare?id=' + encodeURIComponent(orgId) + '&layout=' + layout : null,
      manageOrganisationHref: '/' + d.version + '/manage-organisation/organisation-details?id=' + encodeURIComponent(orgId)
    })
  })

  // A note about the organisation: append-only, with who and when (S26).
  router.post(PATH + '/add-note', function (req, res) {
    var org = organisationFor(req, req.body.orgId)
    var layout = layoutOf(req.query.layout)
    if (!org) return res.redirect(BASE + '?layout=' + layout)
    var text = String(req.body['comment-text'] || '').trim()
    if (!text) {
      req.session.data[SESSION.NOTE_ERROR] = true
    } else {
      var now = new Date()
      var notes = req.session.data[SESSION.NOTES] || {}
      notes[org.orgId] = [{
        author: (req.session.data.currentUser || {}).name || 'Unknown user',
        text: text,
        timestamp: now.toISOString(),
        sortTime: now.getTime(),
        timeText: now.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(' ', '')
      }].concat(notes[org.orgId] || [])
      req.session.data[SESSION.NOTES] = notes
    }
    delete req.session.data['comment-text']
    res.redirect(pageUrl(org.orgId, layout, 'notes') + '#case-notes')
  })

  // ------------------------------------------
  // Assign one open case: the lists' own picker (S2, S3, S5)
  // ------------------------------------------

  function pendingAssign (req) {
    var p = req.session.data[SESSION.ASSIGN]
    if (!p) return null
    var org = organisationFor(req, p.orgId)
    if (!org) return null
    var src = caseSources(req, org.orgId)[p.section]
    if (!src) return null
    var row = src.rows.filter(function (r) { return String(src.idOf(r)) === String(p.caseId) })[0]
    return row ? { p: p, src: src, row: row } : null
  }

  function pickerLocals (req, found, errors) {
    var p = found.p
    return {
      wf: found.src.alloc.wf,
      selectedRecords: [found.row],
      selectedCount: 1,
      members: found.src.alloc.assignees(req, found.src.lane ? found.src.lane(found.row) : null),
      cancelHref: pageUrl(p.orgId, p.layout, 'open'),
      confirmUrl: BASE + '/assign',
      errors: errors || null
    }
  }

  router.get(PATH + '/assign', function (req, res) {
    req.session.data[SESSION.ASSIGN] = {
      orgId: req.query.id,
      section: req.query.section,
      caseId: req.query.case,
      layout: layoutOf(req.query.layout)
    }
    var found = pendingAssign(req)
    if (!found) return res.redirect(BASE)
    res.render(d.version + '/includes/allocation/assign-to-basic-user.njk', pickerLocals(req, found))
  })

  router.post(PATH + '/assign', function (req, res) {
    var found = pendingAssign(req)
    if (!found) return res.redirect(BASE)
    var p = found.p
    var locals = pickerLocals(req, found)
    var to = req.body['assign-to']
    var known = locals.members.some(function (m) { return m.id === to })
    if (!known) {
      // Error wording as the lists' assign screen (v3 allocation routes).
      var errText = 'Select a basic user'
      return res.render(d.version + '/includes/allocation/assign-to-basic-user.njk', pickerLocals(req, found, {
        summary: [{ text: errText, href: '#assign-to' }],
        assignTo: { text: errText }
      }))
    }
    // Someone may have assigned it since the page loaded: the true holder shows.
    if (!found.src.alloc.assignOne(req, found.src.idOf(found.row), to)) {
      req.session.data[SESSION.ASSIGN_ERROR] = true
    }
    delete req.session.data[SESSION.ASSIGN]
    delete req.session.data['assign-to']
    res.redirect(pageUrl(p.orgId, p.layout, 'open'))
  })

  // Comparison: proof of concept on the shared engine.
  registerCompareRoutes(router, d, BASE, VIEW, organisationFor)
}

// ------------------------------------------
// Compare (proof of concept): the shared engine compares; v4's own pages
// show what it found. Red and amber only: what is within a threshold shows
// as it is (user, 12 Nov 2026). Thresholds are provisional.
// ------------------------------------------
function registerCompareRoutes (router, d, BASE, VIEW, organisationFor) {
  var PATH = BASE.slice(('/' + d.version).length)
  function typeOf (value) { return value === 'registration' ? 'registration' : 'packaging' }

  router.get(PATH + '/compare', function (req, res) {
    var org = organisationFor(req, req.query.id)
    var layout = layoutOf(req.query.layout)
    if (!org || !engine.hasComparison(org.orgId)) return res.redirect(BASE + '?layout=' + layout)
    var type = typeOf(req.query.type)
    var found = engine.resolve(org.orgId, type)
    res.render(VIEW + '/compare', {
      organisation: org,
      type: type,
      layout: layout,
      submission: found ? found.submission : null,
      options: engine.getCompareOptions(org.orgId, type),
      backHref: BASE + '/organisation?id=' + encodeURIComponent(org.orgId) + '&layout=' + layout + '&section=' + type
    })
  })

  router.get(PATH + '/results', function (req, res) {
    var org = organisationFor(req, req.query.id)
    var layout = layoutOf(req.query.layout)
    if (!org || !engine.hasComparison(org.orgId)) return res.redirect(BASE + '?layout=' + layout)
    var type = typeOf(req.query.type)
    var options = engine.getCompareOptions(org.orgId, type).map(function (o) { return o.value })
    var mode = options.indexOf(req.query.mode) !== -1 ? req.query.mode : options[0]
    var backHref = BASE + '/organisation?id=' + encodeURIComponent(org.orgId) + '&layout=' + layout + '&section=' + type
    var c = mode ? engine.buildComparison({ orgId: org.orgId, type: type, mode: mode, yearsBack: 1 }) : null
    if (!c) return res.redirect(backHref)
    res.render(VIEW + '/results', {
      c: c,
      thresholds: engine.thresholds(),
      backHref: backHref,
      compareAgainHref: BASE + '/compare?id=' + encodeURIComponent(org.orgId) + '&layout=' + layout + '&type=' + type
    })
  })
}

module.exports = { registerOrganisationViewRoutes: registerOrganisationViewRoutes, SESSION: SESSION }
