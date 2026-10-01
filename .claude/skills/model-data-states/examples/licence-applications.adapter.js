// Adapter for licence-applications.model.json: how to test each rule and
// scenario against a record. Every rule and scenario id in the model needs a
// function here, and every function here needs an id in the model.
//
// A rule returns null when the record passes, or a short message saying what
// is wrong. A scenario returns true when the record is an example of it.

const fs = require('fs')
const path = require('path')

const STATUSES = ['Submitted', 'Approved', 'Refused', 'Withdrawn']

// The views of the data. "shown" works out what the pages show. In a real
// prototype, call the route's own function here rather than copying it.
function views (ctx) {
  const file = path.join(ctx.root, 'app', 'data', 'licence-applications.json')
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')).applications
  return {
    raw: raw,
    shown: raw.map(a => Object.assign({}, a, {
      status: a.status === 'Submitted' && a.assignedTo ? 'In review' : a.status
    }))
  }
}

function returned (a) { return (a.history || []).some(e => e.action === 'Returned') }

const rules = {
  R1: a => STATUSES.includes(a.status) ? null : 'status "' + a.status + '"',
  R2: a => a.status === 'Approved' && !a.feePaid ? 'approved with the fee not paid' : null,
  R3: a => {
    if (a.status !== 'Approved' && a.status !== 'Refused') return null
    const missing = ['decidedBy', 'decidedDate'].filter(k => !a[k])
    return missing.length ? a.status + ' with no ' + missing.join(' or ') : null
  },
  R4: a => a.status === 'Refused' && !a.refusalReason ? 'refused with no reason' : null,
  R5: a => a.applicantType === 'business' && !a.companyNumber ? 'business with no company number' : null
}

const cases = {
  C1: a => a.status === 'Submitted',
  C2: a => a.status === 'In review',
  C3: a => a.status === 'In review' && !a.feePaid,
  C4: a => a.status === 'Approved' && a.applicantType === 'business',
  C5: a => a.status === 'Approved' && returned(a),
  C6: a => a.status === 'Refused',
  C7: a => a.status === 'Withdrawn',
  // Blocked by question Q1: no record can be an example until it is answered.
  C8: () => false
}

module.exports = { views, rules, cases, id: a => a.id, label: a => a.applicantName + ' (' + a.id + ')' }
