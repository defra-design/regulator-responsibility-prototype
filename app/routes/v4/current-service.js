// ============================================
// THE CURRENT SERVICE'S APPROVED PEOPLE PAGES (short-term)
// ============================================
//
// Pages 2 and 3 of briefs/2026-12-07-approved-people-three-pages.md: copies of
// the live service's "Manage applications for approved and delegated people"
// (A1-A4) and "Manage organisations and their approved person" (B1-B12), for
// the first CDP release, when only new approved person applications move to
// CDP. Behaviour from the live code (briefs/.../live-service-spec.md), without
// its bugs (question 10): one error message at a time, limits that match their
// messages, no crash and nothing sent by GET. Delete with the folder once the
// migration is done.
//
// The state is cdp-migration.js's, passed in (C8), so page 1, these pages and
// the explorations never disagree about who an organisation's approved person is.

var regulatorNation = require('../../lib/v4/regulator-nation')

// The live config's regulators, in its order (appsettings.json:230): `name` is
// the KeyValue the transfer banner uses, `label` the transfer radio.
var REGULATORS = [
  { value: 'ea', nation: 'England', name: 'Environment Agency', label: 'Environment Agency (EA)' },
  { value: 'niea', nation: 'Northern Ireland', name: 'Northern Ireland Environment Agency', label: 'Northern Ireland Environment (NIEA)' },
  { value: 'sepa', nation: 'Scotland', name: 'Scottish Environment Protection Agency', label: 'Scottish Environment Protection Agency (SEPA)' },
  { value: 'nrw', nation: 'Wales', name: 'Natural Resources Wales', label: 'Natural Resources Wales (NRW)' }
]
// shortcut: v4's personas are all Environment Agency (regulator-nation.js);
// read the signed-in user's nation here once a devolved persona joins v4.
var SIGNED_IN_NATION = 'England'
var PAGE_SIZE = 20

var S = {
  FILTER_NAME: 'lcs-filter-name',
  FILTER_TYPES: 'lcs-filter-types',
  PAGE: 'lcs-page',
  ORG_ID: 'lcs-org-id',
  REJECT: 'lcs-reject',
  BANNER: 'lcs-banner',
  SEARCH: 'lcs-search-term',
  RESULTS_PAGE: 'lcs-results-page',
  COMPANY: 'lcs-company',
  REMOVE: 'lcs-remove',
  NOMINATED: 'lcs-nominated',
  NOMINEE: 'lcs-nominee',
  FIRST_NAME: 'lcs-first-name',
  LAST_NAME: 'lcs-last-name',
  EMAIL: 'lcs-email',
  CONFIRMATION: 'lcs-confirmation'
}

function registerCurrentServiceRoutes (router, d) {
  var version = d.version
  var VIEW = version + '/current-service'
  var PAGES = '/current-service'
  var BASE = '/' + version + PAGES
  var HOME = '/' + version + '/regulator-index'

  function render (res, page, locals) {
    res.render(VIEW + '/' + page, Object.assign({ csBase: BASE, homeUrl: HOME, version: version }, locals))
  }
  function data (req) { return req.session.data }
  // This regulator's: its own nation, and not transferred away (S17, S18).
  function inPool (req, orgId) {
    return d.inRegulatorPool(orgId) && !(data(req)[d.AP_SESSION.TRANSFERS] || {})[orgId]
  }
  function oneTime (req, key) {
    var value = data(req)[key] || null
    delete data(req)[key]
    return value
  }
  function longDate (iso) {
    if (!iso) return ''
    return new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  }
  function errorFor (field, text) {
    return { errors: { [field]: { text: text } }, errorList: [{ text: text, href: '#' + field }] }
  }

  // Live's numbered pagination (Partials/_PaginationNavigation.cshtml): first,
  // an ellipsis past page 3, the pages either side, an ellipsis, the last.
  function pagination (page, pages, href) {
    if (pages < 2) return null
    var items = []
    if (page > 1) items.push({ number: 1, href: href(1) })
    if (page > 3) items.push({ ellipsis: true })
    if (page - 1 > 1) items.push({ number: page - 1, href: href(page - 1) })
    items.push({ number: page, href: '#', current: true })
    if (page + 1 < pages) items.push({ number: page + 1, href: href(page + 1) })
    if (page < pages - 2) items.push({ ellipsis: true })
    if (page < pages) items.push({ number: pages, href: href(pages) })
    return {
      previous: page > 1 ? { href: href(page - 1) } : null,
      next: page < pages ? { href: href(page + 1) } : null,
      items: items
    }
  }
  function pageOf (items, requested) {
    var pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
    var page = Math.min(Math.max(parseInt(requested, 10) || 1, 1), pages)
    return { page: page, pages: pages, rows: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) }
  }

  // ------------------------------------------
  // Page 2: applications for approved and delegated people
  // ------------------------------------------

  // Changes of approved person and delegated people, with this session's
  // decisions. Every row, never capped (S19).
  function changeRows (req) { return d.loadRequests(req, true, 'change') }
  function orgRows (req, orgId) {
    return d.loadRequests(req, true).filter(function (r) { return r.submissionId === orgId })
  }

  // One row per organisation with a pending approved or delegated person, as
  // live (one row per organisation, Type stacked). Application date is the
  // newest pending application's (live: the organisation's LastUpdate).
  function organisationApplications (req) {
    var byOrg = {}
    changeRows(req).forEach(function (r) {
      if (r.person.status !== 'Pending') return
      var org = byOrg[r.submissionId] = byOrg[r.submissionId] || { orgId: r.submissionId, orgName: r.organisation, lastUpdate: '' }
      if (r.person.type === 'Approved person') org.hasApprovedPending = true
      else org.hasDelegatePending = true
      if (r.applicationDateIso > org.lastUpdate) org.lastUpdate = r.applicationDateIso
    })
    // Oldest first, ties A to Z, as the live capture shows (spec A3).
    return Object.keys(byOrg).map(function (k) { return byOrg[k] }).sort(function (a, b) {
      return a.lastUpdate === b.lastUpdate ? a.orgName.localeCompare(b.orgName) : (a.lastUpdate < b.lastUpdate ? -1 : 1)
    })
  }

  router.get(PAGES + '/applications', function (req, res) {
    var name = String(data(req)[S.FILTER_NAME] || '').toLowerCase()
    var types = data(req)[S.FILTER_TYPES] || []
    var approved = types.indexOf('approved') !== -1
    var delegated = types.indexOf('delegated') !== -1
    var rows = organisationApplications(req).filter(function (o) {
      if (name && o.orgName.toLowerCase().indexOf(name) === -1) return false
      if (approved && !delegated) return !!o.hasApprovedPending
      if (delegated && !approved) return !!o.hasDelegatePending
      return true
    })
    // The page is held in session; no pageNumber returns to the last one viewed.
    if (req.query.pageNumber) data(req)[S.PAGE] = req.query.pageNumber
    var paged = pageOf(rows, data(req)[S.PAGE])
    // Viewing the list forgets the organisation, as live (ApplicationsController.cs:52-54).
    delete data(req)[S.ORG_ID]
    render(res, 'applications', {
      regulatorName: REGULATORS.filter(function (r) { return r.nation === SIGNED_IN_NATION })[0].name,
      banner: oneTime(req, S.BANNER),
      filterName: data(req)[S.FILTER_NAME] || '',
      approvedChecked: approved,
      delegatedChecked: delegated,
      rows: paged.rows.map(function (o) { return Object.assign({ dateText: longDate(o.lastUpdate) }, o) }),
      pagination: pagination(paged.page, paged.pages, function (n) { return BASE + '/applications?pageNumber=' + n })
    })
  })

  // Apply filters, Clear filters, or a row's View: all one POST form, as live.
  router.post(PAGES + '/applications', function (req, res) {
    var orgId = req.body['lcs-view-org']
    if (orgId) {
      data(req)[S.ORG_ID] = orgId
      return res.redirect(BASE + '/enrolment-requests')
    }
    if (req.body['lcs-filter-action'] === 'clear') {
      delete data(req)[S.FILTER_NAME]
      data(req)[S.FILTER_TYPES] = []
    } else {
      data(req)[S.FILTER_TYPES] = [].concat(req.body[S.FILTER_TYPES] || []).filter(function (v) { return v !== '_unchecked' })
    }
    data(req)[S.PAGE] = 1
    res.redirect(BASE + '/applications')
  })

  // The organisation's people with an application on this page: its approved
  // person (pending first, otherwise the accepted one) and its delegated
  // people still pending or accepted.
  function enrolmentState (req) {
    var org = d.findOrganisation(data(req)[S.ORG_ID])
    if (!org || !inPool(req, org.orgId)) return null
    var rows = orgRows(req, org.orgId)
    var aps = rows.filter(function (r) { return r.person.type === 'Approved person' })
    var approved = aps.filter(function (r) { return r.person.status === 'Pending' })[0] ||
      aps.filter(function (r) { return r.person.status === 'Accepted' && r.displayStatus !== 'Removed' })[0] || null
    var delegated = rows.filter(function (r) {
      return r.person.type === 'Delegated person' && ['Pending', 'Accepted'].indexOf(r.person.status) !== -1
    })
    var record = d.recordForOrganisation(org.orgId)
    return {
      org: org,
      record: record,
      approved: approved,
      delegated: delegated,
      approvedAccepted: !!approved && approved.person.status === 'Accepted',
      rows: rows
    }
  }

  router.get(PAGES + '/enrolment-requests', function (req, res) {
    var st = enrolmentState(req)
    if (!st) return res.redirect(BASE + '/applications')
    render(res, 'enrolment-requests', {
      banner: oneTime(req, S.BANNER),
      organisation: st.org,
      organisationType: (st.record && st.record.organisationType) || '',
      addressLines: d.addressLinesFor(st.org.registeredAddress),
      isComplianceScheme: st.org.typeLabel === 'Compliance scheme',
      registeredNation: (st.record && st.record.registeredNation) || regulatorNation.nationOf(st.org.orgId),
      approved: st.approved,
      delegated: st.delegated,
      approvedAccepted: st.approvedAccepted
    })
  })

  // Accept now, or Reject on to the reason page. Refused, back to the page,
  // when the person is not this organisation's, is already decided (S20), or
  // is a delegated person waiting for the approved person.
  router.post(PAGES + '/enrolment-requests', function (req, res) {
    var st = enrolmentState(req)
    if (!st) return res.redirect(BASE + '/applications')
    var row = st.rows.filter(function (r) { return r.id === req.body['lcs-person-id'] })[0]
    var back = BASE + '/enrolment-requests'
    if (!row || row.person.status !== 'Pending' || d.apHeldBack(row, st.rows)) return res.redirect(back)
    if (row.person.type === 'Delegated person' && !st.approvedAccepted) return res.redirect(back)
    if (req.body['lcs-journey'] === 'reject') {
      data(req)[S.REJECT] = row.id
      return res.redirect(BASE + '/enrolment-decision')
    }
    d.decide(req, row.id, 'Accepted')
    d.recordApEvent(req, st.org.orgId, { event: 'notified', detail: row.person.name })
    data(req)[S.BANNER] = { kind: 'accepted', name: row.person.name, role: row.person.type }
    res.redirect(back)
  })

  function rejectState (req) {
    var st = enrolmentState(req)
    if (!st) return null
    var row = st.rows.filter(function (r) { return r.id === data(req)[S.REJECT] })[0]
    if (!row || row.person.status !== 'Pending') return null
    // The hint names the approved person: the person rejected, when that is
    // the approved person (spec A3, Q7; not a defect, brief section 4).
    st.rejected = row
    st.emailName = row.person.type === 'Approved person' ? row.person.name : (st.approved ? st.approved.person.name : '')
    return st
  }

  router.get(PAGES + '/enrolment-decision', function (req, res) {
    var st = rejectState(req)
    if (!st) return res.redirect(BASE + '/enrolment-requests')
    render(res, 'enrolment-decision', { rejectedName: st.rejected.person.name, emailName: st.emailName, comments: '' })
  })

  router.post(PAGES + '/enrolment-decision', function (req, res) {
    var st = rejectState(req)
    if (!st) return res.redirect(BASE + '/enrolment-requests')
    var comments = String(req.body['lcs-comments'] || '')
    var name = st.rejected.person.name
    var err = !comments.trim() ? 'Enter your reason for rejecting ' + name
      : (comments.length > 200 ? 'Your summary must be 200 characters or less' : null)
    if (err) {
      return render(res, 'enrolment-decision', Object.assign({ rejectedName: name, emailName: st.emailName, comments: comments }, errorFor('lcs-comments', err)))
    }
    var orgId = st.org.orgId
    d.decide(req, st.rejected.id, 'Rejected', comments)
    d.recordApEvent(req, orgId, { event: 'notified', detail: name })
    delete data(req)[S.REJECT]
    if (st.rejected.person.type === 'Approved person') {
      // No approved person is left unless one stays accepted: delegated people
      // become basic users (question 4, the 3 Dec rule).
      if (!d.hasAcceptedApprovedPerson(req, orgId)) d.demoteDelegates(req, orgId)
      data(req)[S.BANNER] = { kind: 'rejected-approved', name: name }
      return res.redirect(BASE + '/applications')
    }
    data(req)[S.BANNER] = { kind: 'rejected-delegated', name: name }
    res.redirect(BASE + '/enrolment-requests')
  })

  // Every regulator but the organisation's own (spec A1, Q8).
  function transferChoices (st) {
    var own = (st.record && st.record.registeredNation) || regulatorNation.nationOf(st.org.orgId)
    return REGULATORS.filter(function (r) { return r.nation !== own })
  }

  router.get(PAGES + '/transfer-application', function (req, res) {
    var st = enrolmentState(req)
    if (!st || st.org.typeLabel === 'Compliance scheme') return res.redirect(BASE + '/applications')
    render(res, 'transfer-application', { organisation: st.org, regulators: transferChoices(st), notes: {} })
  })

  router.post(PAGES + '/transfer-application', function (req, res) {
    var st = enrolmentState(req)
    if (!st || st.org.typeLabel === 'Compliance scheme') return res.redirect(BASE + '/applications')
    var regulators = transferChoices(st)
    var chosen = regulators.filter(function (r) { return r.value === req.body['lcs-agency'] })[0]
    var notes = {}
    regulators.forEach(function (r) { notes[r.value] = String(req.body['lcs-transfer-notes-' + r.value] || '') })
    var note = chosen ? notes[chosen.value] : ''
    var err = !chosen ? errorFor('lcs-agency', 'Select which agency you want to transfer this application to')
      : (!note.trim() ? errorFor('lcs-transfer-notes-' + chosen.value, 'Enter why you’re transferring this application')
        : (note.length > 200 ? errorFor('lcs-transfer-notes-' + chosen.value, 'Your summary must be 200 characters or less') : null))
    if (err) {
      return render(res, 'transfer-application', Object.assign({ organisation: st.org, regulators: regulators, chosen: chosen ? chosen.value : null, notes: notes }, err))
    }
    var transfers = data(req)[d.AP_SESSION.TRANSFERS] || {}
    transfers[st.org.orgId] = { regulator: chosen.value, reason: note }
    data(req)[d.AP_SESSION.TRANSFERS] = transfers
    data(req)[S.BANNER] = { kind: 'transferred', organisation: st.org.orgName, regulator: chosen.name }
    res.redirect(BASE + '/applications')
  })

  // ------------------------------------------
  // Page 3: organisations and their approved person
  // ------------------------------------------

  function searchError (term) {
    var digits = /^[0-9 ]+$/.test(term)
    if (!term) return 'Enter the name or ID of the organisation'
    if (term.length < 3) return digits ? 'Organisation ID must be 3 digits or more' : 'Organisation name must be 3 characters or more'
    if (digits && term.replace(/ /g, '').length > 6) return 'Organisation ID must be 6 digits'
    if (term.length > 254) return 'Organisation name must be 254 characters or less'
    return null
  }

  router.get(PAGES + '/search', function (req, res) {
    render(res, 'search', { searchTerm: '' })
  })

  router.post(PAGES + '/search', function (req, res) {
    var term = String(req.body[S.SEARCH] || '')
    var err = searchError(term)
    if (err) return render(res, 'search', Object.assign({ searchTerm: term }, errorFor('lcs-search-term', err)))
    data(req)[S.RESULTS_PAGE] = 1
    res.redirect(BASE + '/search-results')
  })

  router.get(PAGES + '/search-results', function (req, res) {
    var term = String(data(req)[S.SEARCH] || '')
    if (searchError(term)) return res.redirect(BASE + '/search')
    // "123 456" finds 123456 (the hint's example).
    var results = d.searchOrganisations(/^[0-9 ]+$/.test(term) ? term.replace(/ /g, '') : term).filter(function (o) { return inPool(req, o.orgId) }).map(d.withLiveType)
    if (req.query.pageNumber) data(req)[S.RESULTS_PAGE] = req.query.pageNumber
    var paged = pageOf(results, data(req)[S.RESULTS_PAGE])
    render(res, 'search-results', {
      results: paged.rows,
      pagination: pagination(paged.page, paged.pages, function (n) { return BASE + '/search-results?pageNumber=' + n })
    })
  })

  // The organisation's people in live's four tabs. An approved person who is
  // still applying counts, with its pending tag, and a nomination made here
  // shows as the nominee with APPLICATION PENDING (spec B3, Q23; S9).
  function companyState (req, orgId) {
    var org = d.findOrganisation(orgId)
    if (!org || !inPool(req, org.orgId)) return null
    var rows = d.loadRequests(req, true).filter(function (r) { return r.submissionId === org.orgId })
    function statusOf (person) {
      var row = rows.filter(function (r) { return r.id === person.id })[0]
      return row ? row.person.status : null
    }
    var people = d.peopleFor(org.orgId, req)
    function withTag (person) {
      return Object.assign({ pending: statusOf(person) === 'Pending' }, person)
    }
    var approved = people.approved.filter(function (p) { return statusOf(p) !== 'Rejected' }).map(withTag)
    var nomination = (data(req)[d.ORG_SESSION.NOMINATIONS] || {})[org.orgId] || null
    if (nomination) approved.push({ id: 'nominee', name: nomination.name, email: nomination.email, nominated: true })
    return {
      org: d.withLiveType(org),
      addressLines: d.addressLinesFor(org.registeredAddress),
      approved: approved,
      delegated: people.delegated.filter(function (p) { return statusOf(p) !== 'Rejected' }).map(withTag),
      admin: people.admin,
      basic: people.basic,
      members: people
    }
  }

  router.get(PAGES + '/organisation', function (req, res) {
    var orgId = req.query.organisationId || data(req)[S.COMPANY]
    var st = companyState(req, orgId)
    if (!st) return res.redirect(BASE + '/search')
    data(req)[S.COMPANY] = st.org.orgId
    render(res, 'organisation', st)
  })

  // The remove journey's answers, kept until a confirmation page is shown.
  function clearJourney (req) {
    [S.REMOVE, S.NOMINATED, S.NOMINEE, S.FIRST_NAME, S.LAST_NAME, S.EMAIL].forEach(function (k) { delete data(req)[k] })
  }
  function journey (req) {
    var st = companyState(req, data(req)[S.COMPANY])
    if (!st) return null
    st.remove = data(req)[S.REMOVE] || null
    st.nominated = data(req)[S.NOMINATED] || null
    return st
  }

  router.get(PAGES + '/confirm-remove', function (req, res) {
    var st = journey(req)
    var person = st && st.approved.filter(function (p) { return p.id === req.query.personId })[0]
    if (!person) return res.redirect(BASE + '/organisation')
    clearJourney(req)
    data(req)[S.REMOVE] = { id: person.id, name: person.name, email: person.email || '' }
    render(res, 'confirm-remove', { organisation: st.org, name: person.name })
  })

  function nominationPage (req, res, extra) {
    var st = journey(req)
    if (!st || !st.remove) return res.redirect(BASE + '/organisation')
    render(res, 'nomination-decision', Object.assign({ nominated: st.nominated, removeId: st.remove.id }, extra))
  }
  router.get(PAGES + '/nomination-decision', function (req, res) { nominationPage(req, res) })
  router.post(PAGES + '/nomination-decision', function (req, res) {
    var answer = req.body[S.NOMINATED]
    if (answer !== 'yes' && answer !== 'no') {
      delete data(req)[S.NOMINATED]
      return nominationPage(req, res, errorFor('lcs-nominated', 'Select whether a new approved person has been nominated or not'))
    }
    // No clears an earlier pick, so nobody is promoted behind a "No" (spec Q28).
    if (answer === 'no') delete data(req)[S.NOMINEE]
    res.redirect(BASE + (answer === 'yes' ? '/approved-person-list' : '/nominate-confirmation'))
  })

  // Everyone on the account but the approved person being removed, by email,
  // then Someone new (spec B6). The same list on an error (spec Q19).
  function memberChoices (st) {
    var removing = st.remove ? st.remove.email : null
    var seen = {}
    var out = []
    ;['approved', 'delegated', 'admin', 'basic'].forEach(function (k) {
      st.members[k].forEach(function (p) {
        if ((removing && p.email === removing) || seen[p.email]) return
        seen[p.email] = true
        out.push(p)
      })
    })
    return out
  }
  function listPage (req, res, extra) {
    var st = journey(req)
    if (!st) return res.redirect(BASE + '/search')
    // Straight from the organisation page's Nominate button only when there is no approved person.
    if (!st.remove && st.approved.length) return res.redirect(BASE + '/organisation')
    render(res, 'approved-person-list', Object.assign({
      members: memberChoices(st),
      chosen: data(req)[S.NOMINEE],
      backHref: BASE + (st.remove ? '/nomination-decision' : '/organisation')
    }, extra))
  }
  router.get(PAGES + '/approved-person-list', function (req, res) {
    // The Nominate button starts a journey with nobody removed.
    if (req.query.start === 'nominate') clearJourney(req)
    listPage(req, res)
  })
  router.post(PAGES + '/approved-person-list', function (req, res) {
    var st = journey(req)
    if (!st) return res.redirect(BASE + '/search')
    var choice = req.body[S.NOMINEE]
    var valid = choice === 'someone-new' || memberChoices(st).some(function (p) { return p.id === choice })
    if (!valid) {
      delete data(req)[S.NOMINEE]
      return listPage(req, res, errorFor('lcs-nominee', 'Select who has been nominated to be an approved person'))
    }
    res.redirect(BASE + (choice === 'someone-new' ? '/enter-person-name' : '/nominate-confirmation'))
  })

  function nomineeOf (st, req) {
    var id = data(req)[S.NOMINEE]
    return memberChoices(st).filter(function (p) { return p.id === id })[0] || null
  }
  router.get(PAGES + '/nominate-confirmation', function (req, res) {
    var st = journey(req)
    if (!st) return res.redirect(BASE + '/search')
    var nominee = st.nominated === 'no' ? null : nomineeOf(st, req)
    if (!nominee && st.nominated !== 'no') return res.redirect(BASE + '/organisation')
    render(res, 'nominate-confirmation', { nominated: st.remove ? st.nominated : null, nominee: nominee })
  })
  router.post(PAGES + '/nominate-confirmation', function (req, res) {
    var st = journey(req)
    if (!st) return res.redirect(BASE + '/search')
    var nominee = st.nominated === 'no' ? null : nomineeOf(st, req)
    if (!nominee && st.nominated !== 'no') return res.redirect(BASE + '/organisation')
    finish(req, st, nominee ? { name: nominee.name, email: nominee.email } : null, false)
    res.redirect(BASE + '/confirmation-page')
  })

  // The nominee's name and email, for "Someone new".
  function namePage (req, res, extra) {
    if (!journey(req)) return res.redirect(BASE + '/search')
    render(res, 'enter-person-name', Object.assign({ firstName: data(req)[S.FIRST_NAME] || '', lastName: data(req)[S.LAST_NAME] || '' }, extra))
  }
  router.get(PAGES + '/enter-person-name', function (req, res) { namePage(req, res) })
  router.post(PAGES + '/enter-person-name', function (req, res) {
    var errors = {}
    var errorList = []
    ;[['lcs-first-name', 'first', 'First'], ['lcs-last-name', 'last', 'Last']].forEach(function (f) {
      var value = String(req.body[f[0]] || '')
      var text = !value.trim() ? 'Enter their ' + f[1] + ' name'
        : (/[0-9]/.test(value) ? f[2] + ' name must not include numbers'
          : (value.length > 35 ? f[2] + ' name must be 35 characters or less' : null))
      if (text) { errors[f[0]] = { text: text }; errorList.push({ text: text, href: '#' + f[0] }) }
    })
    if (errorList.length) return namePage(req, res, { errors: errors, errorList: errorList })
    res.redirect(BASE + '/enter-person-email')
  })

  function emailPage (req, res, extra) {
    if (!journey(req)) return res.redirect(BASE + '/search')
    render(res, 'enter-person-email', Object.assign({ email: data(req)[S.EMAIL] || '' }, extra))
  }
  function emailError (value) {
    if (!value) return 'Enter their email address'
    if (value.length > 254) return 'Email address must be 254 characters or less'
    if (value !== value.trim() || value.indexOf('@') === -1 || value.indexOf('.') === -1) return 'Enter an email in the correct format, like name@example.com'
    return null
  }
  router.get(PAGES + '/enter-person-email', function (req, res) { emailPage(req, res) })
  router.post(PAGES + '/enter-person-email', function (req, res) {
    var err = emailError(String(req.body[S.EMAIL] || ''))
    if (err) return emailPage(req, res, errorFor('lcs-email', err))
    res.redirect(BASE + '/confirmation')
  })

  function newPerson (req) {
    return {
      name: [data(req)[S.FIRST_NAME], data(req)[S.LAST_NAME]].join(' '),
      email: data(req)[S.EMAIL]
    }
  }
  router.get(PAGES + '/confirmation', function (req, res) {
    var st = journey(req)
    if (!st || !data(req)[S.EMAIL]) return res.redirect(BASE + '/search')
    render(res, 'confirmation', { nominated: st.remove ? st.nominated : null, person: newPerson(req) })
  })
  // Sent by POST, not GET, so a refresh cannot invite twice (question 10, spec Q16).
  router.post(PAGES + '/confirmation', function (req, res) {
    var st = journey(req)
    if (!st || !data(req)[S.EMAIL]) return res.redirect(BASE + '/search')
    var person = newPerson(req)
    // Someone already on the account (live: a 409 from the backend).
    var clash = memberChoices(st).concat(st.remove ? [st.remove] : []).some(function (p) {
      return String(p.email || '').toLowerCase() === person.email.trim().toLowerCase()
    })
    if (clash) return emailPage(req, res, errorFor('lcs-email', 'Email address already exists'))
    finish(req, st, { name: person.name, email: person.email.trim() }, true)
    res.redirect(BASE + '/confirmation-page')
  })

  // Remove, nominate, or both, then pick live's confirmation page.
  function finish (req, st, nominee, someoneNew) {
    var orgId = st.org.orgId
    if (st.remove) d.removeApprovedPerson(req, orgId, st.remove)
    if (nominee) {
      var nominations = data(req)[d.ORG_SESSION.NOMINATIONS] || {}
      nominations[orgId] = nominee
      data(req)[d.ORG_SESSION.NOMINATIONS] = nominations
    }
    var variant = !nominee ? 'removed'
      : (someoneNew ? (st.remove ? 'removed-someone-new' : 'someone-new') : (st.remove ? 'removed-member' : 'member'))
    data(req)[S.CONFIRMATION] = {
      variant: variant,
      name: st.remove ? st.remove.name : null,
      organisation: st.org.orgName,
      nominee: nominee ? nominee.name : null
    }
    clearJourney(req)
  }

  router.get(PAGES + '/confirmation-page', function (req, res) {
    var c = data(req)[S.CONFIRMATION]
    if (!c) return res.redirect(HOME)
    render(res, 'confirmation-page', c)
  })
}

module.exports = { registerCurrentServiceRoutes: registerCurrentServiceRoutes, REGULATORS: REGULATORS }
