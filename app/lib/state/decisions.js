// ============================================
// DECISIONS — one writer for registration, packaging data and
// approved/delegated person applications
// ============================================
//
// Every v3 journey that decides one of these records writes the decision
// here, into one shared store per record type, so a decision taken in
// caseworking allocation shows in CDP migration option 2 and the other way
// round. A journey kept apart on purpose (option 2.1, demoed side by side
// with option 2) passes its own store key.
//
// One record shape. It carries the field names each journey's pages read,
// so no page has to change how it reads a decision:
//   status, reason, resubmissionRequired      read by CDP migration
//   <statusField>, <reasonField>              read by caseworking allocation
//   actionedBy, actionDate (ISO), actionTime, stamp, historyEntries
//
// A decision merges into what is already held, as certificate decisions do.
// ============================================

var STORES = {
  registration: 'registration-status-overrides',
  packaging: 'packaging-status-overrides',
  application: 'application-status-overrides'
}

var FIELDS = {
  registration: { status: 'registrationStatus', reason: 'refuseReason' },
  packaging: { status: 'packagingStatus', reason: 'rejectReason' },
  application: { status: 'applicationStatus', reason: 'rejectReason' }
}

var DECISION_FIELDS = ['status', 'reason', 'resubmissionRequired', 'actionedBy', 'actionDate', 'actionTime', 'stamp']

function storeKey (entity, override) {
  return override || STORES[entity]
}

function read (req, entity, override) {
  return req.session.data[storeKey(entity, override)] || {}
}

// decision: { status, reason, resubmissionRequired }
function decide (req, entity, id, decision, override) {
  var key = storeKey(entity, override)
  var fields = FIELDS[entity]
  var store = req.session.data[key] = req.session.data[key] || {}
  var existing = store[id] || {}
  var user = req.session.data.currentUser || {}
  var now = new Date()
  var date = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  var time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  var by = user.name || user.roleLabel || 'Current user'
  var reason = decision.reason || null

  var entry = { action: decision.status, date: date, time: time, by: by }
  if (reason) entry.reason = reason

  var next = Object.assign({}, existing)
  DECISION_FIELDS.concat([fields.status, fields.reason]).forEach(function (f) { delete next[f] })
  Object.assign(next, {
    status: decision.status,
    reason: reason,
    resubmissionRequired: decision.resubmissionRequired || null,
    actionedBy: by,
    actionDate: now.toISOString(),
    actionTime: time,
    stamp: date + ' at ' + now.toTimeString().slice(0, 5),
    historyEntries: (existing.historyEntries || []).concat([entry])
  })
  next[fields.status] = decision.status
  next[fields.reason] = reason
  store[id] = next
  return next
}

module.exports = {
  STORES: STORES,
  read: read,
  decide: decide
}
