// CSoC adapter for the model-data-states skill (.claude/skills/model-data-states/data-states.js).
//
// The model (app/docs/certificates-of-compliance/reference/csoc-states.model.json)
// says what the rules and cases ARE, with their sources. This file says how to
// test each one against a record. Every rule and case id in the model must have
// a function here, and every function here must have an id in the model — the
// runner fails if either side is missing.
//
// Each rule returns null when the record passes, or a short message saying what
// is wrong. Each case returns true when the record is an example of it.

const path = require('path')
const root = path.join(__dirname, '..', '..')
const fs = require('fs')
const mainCoc = require(path.join(root, 'app/routes/v3/main-coc.js'))
const cocUtils = require(path.join(root, 'app/lib/coc-utils.js'))
const raw = require(path.join(root, 'app/lib/data/current-shape.js')).certificates.certificates

const SUBMISSION = ['Submitted', 'Not submitted']
const REVIEW = ['Pending', 'Accepted', 'Cancelled', 'Not submitted']
const RESUBMISSION = ['Not submitted', 'Pending', 'Accepted', 'Cancelled']

function materials (c) { return Object.values(c.materials || {}) }
function shortMaterials (c) { return materials(c).filter(m => (m.acquiredTonnes || 0) < (m.obligationTonnes || 0)) }
function isMet (c) { return c.obligationStatus === 'met' }
function cancellations (c) { return (c.submissionHistory || []).filter(e => e.action === 'Cancelled') }
function isDP (c) { return c.type === 'direct-producer' }
function isCS (c) { return c.type === 'compliance-scheme' }
function lastYear (c) { return (c.history || [])[0] }

// Registers main's routes against a stub router, so a test can call the real
// handlers and page helpers. Registering also fills in mainCoc.helpers.
function routes () {
  const handlers = {}
  mainCoc.registerMainCocRoutes({ get () {}, use () {}, all () {}, post (p, fn) { handlers[p] = fn } })
  return handlers
}
const MAIN = '/certificates-of-compliance/main/'
const stubRes = () => ({ redirect () {}, render () {}, locals: {} })

// Runs a POST handler the way Express would, against a session, and returns
// the session it leaves behind. This is how a transition is checked: drive the
// real handler, then look at what the pages would show.
function post (handlers, session, routePath, body) {
  const req = { session: { data: session }, body: body || {}, query: {}, get: () => '' }
  handlers[routePath](req, stubRes())
  return req.session.data
}

function afterPost (routePath) {
  return post(routes(), {}, routePath)
}

// Loads the details page's data twice, the way a regulator would land on it and
// then refresh, and says whether each load showed the success banner.
function bannerLoads (session, orgId, key) {
  const load = () => mainCoc.helpers.getCertificateDetailsData({ session: { data: session }, query: { orgId }, body: {} }, stubRes())[key]
  return [load(), load()]
}

// The regulator's own actions, run one after another in one session through the
// real handlers: accept a pending certificate, cancel a pending one, and accept
// then cancel another. Nothing is written to certificates.json. Each record the
// session touched comes back as the pages show it, with what was done to it and
// whether its success banner showed on the first and second load.
function sessionActions (live) {
  const handlers = routes()
  const pending = live.filter(c => isDP(c) && c.reviewStatus === 'Pending' && !cancellations(c).length)
  const accepted = live.filter(c => isDP(c) && c.reviewStatus === 'Accepted' && !cancellations(c).length)
  const plan = [
    { orgId: pending[0].orgId, action: 'accepted', steps: [['accept-certificate', { 'confirm-accept': 'yes' }]], banner: 'acceptSuccess' },
    { orgId: pending[1].orgId, action: 'cancelled', steps: [['cancel-certificate', { 'cancel-reason': 'obligations-changed' }], ['cancel-certificate-confirm', {}]], banner: 'cancelSuccess' },
    { orgId: accepted[0].orgId, action: 'accepted-then-cancelled', steps: [['cancel-certificate', { 'cancel-reason': 'producer-request' }], ['cancel-certificate-confirm', {}]], banner: 'cancelSuccess' }
  ]
  const session = {}
  const done = plan.map(p => {
    p.steps.forEach(([route, body]) => post(handlers, session, MAIN + route, Object.assign({ orgId: p.orgId }, body)))
    return { orgId: p.orgId, action: p.action, banner: bannerLoads(session, p.orgId, p.banner) }
  })
  const shown = mainCoc.enrichCertificates(session['mvp-coc-status-overrides'])
  const records = done.map(d => Object.assign({}, shown.find(c => c.orgId === d.orgId), {
    sessionAction: d.action,
    bannerOnFirstLoad: d.banner[0],
    bannerOnSecondLoad: d.banner[1]
  }))
  return { records, shown }
}

// The Cancelled tab, grouped back into organisations so a rule can compare an
// organisation's rows with its cancellations. Built by the tab's own function
// (coc-utils buildCancellationRows) with no display cap: the cap takes whole
// organisations, so it cannot change how many rows one organisation has.
function cancelledTab (live, sessionAction) {
  const urls = () => ({ detailsUrl: 'details?', snapshotUrl: 'snapshot?' })
  const rows = cocUtils.buildCancellationRows(live, urls).data
  return live.filter(c => cancellations(c).length).map(c => ({
    orgId: c.orgId,
    orgName: c.orgName,
    sessionAction: sessionAction ? sessionAction(c) : undefined,
    cancellations: cancellations(c).length,
    rows: rows.filter(r => r.orgId === c.orgId)
  }))
}

// Previous years: one row per organisation per year, as the Previous years
// table and the producer's certificate show it (main-coc
// buildPreviousCertificates), with the record's own outcome for that year, if
// it has one, kept alongside so a rule can compare the two.
function previousYears (live) {
  return live.reduce((all, c) => all.concat(mainCoc.buildPreviousCertificates(c).map(e => Object.assign({}, e, {
    orgId: c.orgId,
    orgName: c.orgName + ', ' + e.year,
    type: c.type,
    recorded: (c.history || []).find(h => String(h.year) === String(e.year))
  }))), [])
}

// The two page templates the Current year component could appear on. Not data:
// the component's visibility is decided in the template, so this reads the
// templates the pages render.
function pageTemplates () {
  const read = f => fs.readFileSync(path.join(root, 'app/views/v3/includes', f), 'utf8')
  return [
    { template: 'detail-body.njk', page: 'current submission', text: read('detail-body.njk') },
    { template: 'cancelled-submission-body.njk', page: 'cancelled submission', text: read('cancelled-submission-body.njk') }
  ]
}
const CURRENT_YEAR = /<h2[^>]*>\s*Current year\s*<\/h2>/

function views () { // ctx.root is passed too; this adapter finds its files from __dirname
  const live = mainCoc.enrichCertificates({})
  const session = sessionActions(live)
  const deadline = afterPost('/certificates-of-compliance/main/advance-deadline')
  return {
    raw: Object.values(raw),
    live: live,
    closed: mainCoc.closeV2Period(live),
    deadline: mainCoc.enrichCertificates(deadline['mvp-coc-status-overrides']),
    owed: live.filter(c => c.reviewStatus === 'Cancelled').map(cocUtils.applyOwedSubmissionView),
    session: session.records,
    'cancelled-tab': cancelledTab(live),
    'session-cancelled-tab': cancelledTab(session.shown, c => (session.records.find(r => r.orgId === c.orgId) || {}).sessionAction),
    'previous-years': previousYears(live),
    templates: pageTemplates()
  }
}

const rules = {
  R1: c => {
    if (!isMet(c)) return null
    const short = shortMaterials(c)
    return short.length ? 'met overall but short on ' + short.map(m => m.material).join(', ') : null
  },
  R2: c => {
    if (!SUBMISSION.includes(c.submissionStatus)) return 'submissionStatus "' + c.submissionStatus + '"'
    if (!REVIEW.includes(c.reviewStatus)) return 'reviewStatus "' + c.reviewStatus + '"'
    return null
  },
  R3: c => (c.submissionStatus === 'Not submitted') !== (c.reviewStatus === 'Not submitted')
    ? c.submissionStatus + ' / ' + c.reviewStatus
    : null,
  R4: c => {
    if (c.reviewStatus !== 'Accepted' && c.reviewStatus !== 'Cancelled') return null
    const missing = ['reviewedBy', 'reviewDate'].filter(k => !c[k])
    return missing.length ? c.reviewStatus + ' with no ' + missing.join(' or ') : null
  },
  R5: c => c.reviewStatus === 'Cancelled' && !c.cancelReason && !cancellations(c).some(e => e.reason)
    ? 'cancelled with no reason'
    : null,
  R6: c => c.submissionStatus === 'Submitted' && !(c.signer && c.signer.name) ? 'no signer' : null,
  R7: c => c.submissionStatus === 'Submitted' && c.signer && !['Approved person', 'Delegated person'].includes(c.signer.personType)
    ? 'signed by ' + (c.signer.personType || 'unknown').toLowerCase()
    : null,
  R8: c => {
    if (c.submissionStatus !== 'Submitted' || !c.submissionDate) return null
    const deadline = new Date(Number(c.complianceYear) + 1, 0, 31, 23, 59)
    const sent = new Date(c.submissionDate)
    if (isNaN(sent.getTime())) return 'unreadable date "' + c.submissionDate + '"'
    return sent > deadline ? 'submitted ' + c.submissionDate + ', after 31 January ' + (Number(c.complianceYear) + 1) : null
  },
  R9: c => c.resubmission && cancellations(c).length === 0 ? 'resubmission with no cancelled submission in its history' : null,
  R10: c => isCS(c) && c.reg43Status && !isMet(c) && c.reg43Status !== 'not-compliant'
    ? 'recycling not met but Reg 43 "' + c.reg43Status + '"'
    : null,
  R11: c => isDP(c) && c.reg43Status ? 'direct producer with Reg 43 "' + c.reg43Status + '"' : null,
  R12: c => isCS(c) && c.submissionStatus === 'Not submitted' && c.reg43Status
    ? 'not submitted but Reg 43 "' + c.reg43Status + '"'
    : null,
  R13: t => {
    const at = t.text.search(CURRENT_YEAR)
    if (t.page === 'cancelled submission') return at === -1 ? null : 'the cancelled submission page has a Current year heading'
    if (at === -1) return 'the current submission page has no Current year heading'
    const guard = t.text.lastIndexOf("{% if cert.reviewStatus != 'Cancelled' %}", at)
    const close = t.text.lastIndexOf('{% endif %}', at)
    return guard === -1 || close > guard ? 'Current year is not hidden when the submission shown is cancelled' : null
  },
  R14: o => {
    const bad = o.rows.filter(r => !RESUBMISSION.includes(r.replacedByStatus))
    return bad.length ? 're-submission status "' + bad.map(r => r.replacedByStatus).join('", "') + '"' : null
  },
  R15: o => o.rows.length !== o.cancellations
    ? o.rows.length + ' row(s) for ' + o.cancellations + ' cancellation(s)'
    : null,
  R16: y => {
    if (y.submissionStatus !== 'Not submitted') return null
    if (y.obligationStatus !== 'Not met') return 'not submitted but "' + y.obligationStatus + '"'
    return y.type === 'compliance-scheme' && y.reg43Status !== 'Not compliant' ? 'not submitted but Reg 43 "' + y.reg43Status + '"' : null
  },
  R17: y => {
    if (y.type !== 'compliance-scheme') return y.reg43Status ? 'direct producer with Reg 43 "' + y.reg43Status + '"' : null
    const compliant = y.submissionStatus === 'Submitted' && y.obligationStatus === 'Met'
    return (y.reg43Status === 'Compliant') !== compliant ? y.submissionStatus + ', ' + y.obligationStatus + ', Reg 43 "' + y.reg43Status + '"' : null
  },
  R18: y => y.recorded && y.recorded.outcome !== y.obligationStatus
    ? 'record says ' + y.recorded.outcome + ', table shows ' + y.obligationStatus
    : null,
  R19: y => {
    if (y.submissionStatus !== 'Submitted') return null
    const sent = new Date(y.submissionDate)
    if (isNaN(sent.getTime())) return 'unreadable date "' + y.submissionDate + '"'
    return sent > new Date(y.year + 1, 0, 31, 23, 59) ? 'submitted ' + y.submissionDate + ', after 31 January ' + (y.year + 1) : null
  }
}

const cases = {
  C1: c => isDP(c) && c.reviewStatus === 'Pending' && isMet(c),
  C2: c => isDP(c) && c.reviewStatus === 'Pending' && !isMet(c),
  C3: c => c.submissionStatus === 'Submitted' && shortMaterials(c).length === 1 && materials(c).length > 1,
  C4: c => c.submissionStatus === 'Submitted' && materials(c).length > 0 && shortMaterials(c).length === materials(c).length,
  C5: c => isDP(c) && c.reviewStatus === 'Accepted' && isMet(c),
  C6: c => isDP(c) && c.reviewStatus === 'Accepted' && !isMet(c),
  C7: c => c.reviewStatus === 'Cancelled',
  C8: c => c.reviewStatus === 'Pending' && c.resubmission && cancellations(c).length === 1,
  C9: c => cancellations(c).length >= 2,
  C10: c => c.reviewStatus === 'Accepted' && cancellations(c).length >= 1,
  C11: c => {
    const h = c.submissionHistory || []
    const accepted = h.findIndex(e => e.action === 'Accepted')
    return accepted !== -1 && h.slice(accepted + 1).some(e => e.action === 'Cancelled')
  },
  C12: c => c.submissionStatus === 'Not submitted',
  C13: c => c.submissionStatus === 'Submitted' && c.signer && c.signer.personType === 'Delegated person',
  C14: c => isCS(c) && c.reviewStatus === 'Pending' && c.reg43Status === 'compliant',
  C15: c => isCS(c) && c.submissionStatus === 'Submitted' && !isMet(c) && c.reg43Status === 'not-compliant',
  C16: c => isCS(c) && c.submissionStatus === 'Not submitted',
  C17: c => isCS(c) && c.reviewStatus === 'Accepted',
  C18: c => !!lastYear(c) && lastYear(c).outcome === 'Met',
  C19: c => !!lastYear(c) && lastYear(c).outcome === 'Not met',
  // Run on the deadline-passed view: a cancellation still standing there has no
  // accepted submission behind it, which makes the organisation not compliant.
  C20: c => c.reviewStatus === 'Cancelled',
  C21: c => isCS(c) && c.reviewStatus === 'Accepted' && !isMet(c),
  C22: c => isCS(c) && cancellations(c).length >= 1 && c.reviewStatus === 'Pending',
  C23: c => c.submissionStatus === 'Not submitted' && !!lastYear(c),
  // Run on the owed view: the cancelled certificate as the not submitted
  // re-submission it leaves the organisation owing.
  C24: c => c.submissionStatus === 'Not submitted' && cancellations(c).length >= 1,
  C25: c => isCS(c) && c.submissionStatus === 'Submitted' && c.signer && c.signer.personType === 'Delegated person',
  C26: c => c.sessionAction === 'accepted' && c.reviewStatus === 'Accepted',
  C27: c => c.sessionAction === 'cancelled' && c.reviewStatus === 'Cancelled' && !!c.cancelReason,
  C28: c => c.sessionAction === 'accepted-then-cancelled' && c.reviewStatus === 'Cancelled',
  C29: c => !!c.sessionAction && c.bannerOnFirstLoad === true && c.bannerOnSecondLoad === false,
  // Run on the deadline-passed view: the organisations the time machine leaves
  // without a submission.
  C30: c => c.submissionStatus === 'Not submitted',
  C31: y => y.type === 'direct-producer' && y.submissionStatus === 'Not submitted',
  C32: y => y.type === 'compliance-scheme' && y.submissionStatus === 'Not submitted' && y.reg43Status === 'Not compliant',
  C33: y => y.type === 'compliance-scheme' && y.obligationStatus === 'Met' && y.reg43Status === 'Compliant',
  C34: o => o.sessionAction && o.sessionAction !== 'accepted' && o.rows.some(r => r.replacedByStatus === 'Not submitted')
}

module.exports = {
  views,
  rules,
  cases,
  id: c => c.orgId || c.template,
  label: c => c.orgName ? c.orgName + ' (' + c.orgId + ')' : c.template
}
