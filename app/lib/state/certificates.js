// ============================================
// CERTIFICATE DECISIONS — one writer for every v3 journey
// ============================================
//
// Accepting or cancelling a certificate writes the decision into a session
// store of decisions, keyed by orgId. Main, allocation and notifications
// share 'mvp-coc-status-overrides'; Option 2.1 and the auto-accept
// exploration pass their own store on purpose.
//
// Two rules every journey gets from here:
//  - A decision merges into what is already held for the producer, so it
//    never wipes fields another action set (the advance-deadline control's
//    submission and obligation fields, notifications' contact record).
//  - Cancelling ends the submission everywhere the store is shared, so it
//    releases the case from every allocation that reads that store. A
//    cancel in main no longer leaves the case assigned in allocation.
// ============================================

var CANCEL_REASON_TEMPLATES = require('../data/certificates').CANCEL_REASON_TEMPLATES
var certificatesData = require('../data/current-shape').certificates

// The decision itself. Everything else held for a producer is left alone.
var DECISION_FIELDS = ['reviewStatus', 'reviewedBy', 'actionDate', 'actionTime', 'resubmission', 'cancelReason', 'cancelNote', 'historyEntries']

// Store key -> the allocation bags (session keys) that read it. Each
// allocation journey registers its own bags when it is created.
var allocationBags = {}

function registerAllocationBags (storeKey, bagKeys) {
  var list = allocationBags[storeKey] = allocationBags[storeKey] || []
  bagKeys.forEach(function (k) { if (list.indexOf(k) === -1) list.push(k) })
}

// The data is set later in the cycle than the real clock, so a decision taken
// today would be dated before the submission it decides on. Date it the day
// after the latest date already on the producer's record instead.
function latestDateFor (orgId, held) {
  var cert = (certificatesData.certificates || {})[orgId] || {}
  var dates = [cert.submissionDate, cert.reviewDate, (held || {}).submissionDate]
  ;(cert.submissionHistory || []).concat((held || {}).historyEntries || []).forEach(function (h) { dates.push(h.date) })
  return dates.reduce(function (latest, d) {
    var parsed = d ? new Date(d) : null
    return parsed && !isNaN(parsed.getTime()) && (!latest || parsed > latest) ? parsed : latest
  }, null)
}

// The moment a decision on this producer is dated by.
function clock (req, storeKey, orgId) {
  var now = new Date()
  var latest = latestDateFor(orgId, (req.session.data[storeKey] || {})[orgId])
  if (latest && latest >= now) {
    latest.setDate(latest.getDate() + 1)
    latest.setHours(now.getHours(), now.getMinutes(), now.getSeconds())
    now = latest
  }
  return now
}

// notBefore (ms), optional: a journey whose timeline holds events this store
// does not (v4's assignments) passes its latest, so the decision sorts after them.
function stamp (req, storeKey, orgId, notBefore) {
  var currentUser = req.session.data['currentUser'] || {}
  var now = clock(req, storeKey, orgId)
  if (notBefore && notBefore > now.getTime()) now = new Date(notBefore)
  return {
    iso: now.toISOString(),
    date: now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    time: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    by: currentUser.name || 'Current user'
  }
}

function write (req, storeKey, orgId, decision, historyEntry) {
  var store = req.session.data[storeKey] = req.session.data[storeKey] || {}
  var existing = store[orgId] || {}
  var next = Object.assign({}, existing)
  DECISION_FIELDS.forEach(function (f) { delete next[f] })
  next.historyEntries = (existing.historyEntries || []).concat([historyEntry])
  store[orgId] = Object.assign(next, decision)
  return store[orgId]
}

function accept (req, storeKey, orgId, notBefore) {
  var s = stamp(req, storeKey, orgId, notBefore)
  var existing = (req.session.data[storeKey] || {})[orgId] || {}
  return write(req, storeKey, orgId, {
    reviewStatus: 'Accepted',
    reviewedBy: s.by,
    actionDate: s.iso,
    actionTime: s.time,
    resubmission: existing.resubmission || false
  }, { action: 'Accepted', date: s.date, time: s.time, by: s.by })
}

// template is { label, note }; pass one in, or a reasonKey to look one up.
function cancel (req, storeKey, orgId, reasonKeyOrTemplate, notBefore) {
  var template = typeof reasonKeyOrTemplate === 'object' && reasonKeyOrTemplate
    ? reasonKeyOrTemplate
    : (CANCEL_REASON_TEMPLATES[reasonKeyOrTemplate] || { label: 'Other', note: '' })
  var s = stamp(req, storeKey, orgId, notBefore)
  var held = write(req, storeKey, orgId, {
    reviewStatus: 'Cancelled',
    reviewedBy: s.by,
    actionDate: s.iso,
    actionTime: s.time,
    cancelReason: template.label,
    cancelNote: template.note
  }, { action: 'Cancelled', date: s.date, time: s.time, by: s.by, reason: template.label })
  releaseAllocations(req, storeKey, orgId)
  return held
}

// A cancellation ends the current submission; the re-submission is fresh,
// unassigned work, so the producer leaves every allocation that reads this
// store. The cancelled submission keeps who cancelled it in its own record.
function releaseAllocations (req, storeKey, orgId) {
  ;(allocationBags[storeKey] || []).forEach(function (bag) {
    var allocations = req.session.data[bag]
    if (allocations && allocations[orgId]) {
      delete allocations[orgId]
      req.session.data[bag] = allocations
    }
  })
}

module.exports = {
  registerAllocationBags: registerAllocationBags,
  accept: accept,
  cancel: cancel,
  clock: clock,
  releaseAllocations: releaseAllocations
}
