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
const mainCoc = require(path.join(root, 'app/routes/v3/main-coc.js'))
const raw = require(path.join(root, 'app/data/certificates.json')).certificates

const SUBMISSION = ['Submitted', 'Not submitted']
const REVIEW = ['Pending', 'Accepted', 'Cancelled', 'Not submitted']

function materials (c) { return Object.values(c.materials || {}) }
function shortMaterials (c) { return materials(c).filter(m => (m.acquiredTonnes || 0) < (m.obligationTonnes || 0)) }
function isMet (c) { return c.obligationStatus === 'met' }
function cancellations (c) { return (c.submissionHistory || []).filter(e => e.action === 'Cancelled') }
function isDP (c) { return c.type === 'direct-producer' }
function isCS (c) { return c.type === 'compliance-scheme' }
function lastYear (c) { return (c.history || [])[0] }

// Runs a POST handler the way Express would, against a fresh session, and
// returns the session it leaves behind. This is how a transition is checked:
// drive the real handler, then look at what the pages would show.
function afterPost (routePath) {
  const handlers = {}
  mainCoc.registerMainCocRoutes({ get () {}, use () {}, all () {}, post (p, fn) { handlers[p] = fn } })
  const req = { session: { data: {} }, body: {}, query: {}, get: () => '' }
  handlers[routePath](req, { redirect () {}, locals: {} })
  return req.session.data
}

function views () { // ctx.root is passed too; this adapter finds its files from __dirname
  const live = mainCoc.enrichCertificates({})
  const deadline = afterPost('/certificates-of-compliance/main/advance-deadline')
  return {
    raw: Object.values(raw),
    live: live,
    closed: mainCoc.closeV2Period(live),
    deadline: mainCoc.enrichCertificates(deadline['mvp-coc-status-overrides'])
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
    : null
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
  C20: c => c.reviewStatus === 'Cancelled'
}

module.exports = { views, rules, cases, id: c => c.orgId, label: c => c.orgName + ' (' + c.orgId + ')' }
