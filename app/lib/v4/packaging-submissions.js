// ============================================
// v4 PACKAGING DATA SUBMISSIONS — separate from registration
// ============================================
//
// Team decision, 3 November 2026: in v4, packaging data is its own process.
// A producer submits, a regulator can query, accept or reject, and once a
// submission has been actioned the producer can re-submit, as in every other
// version; the newest submission supersedes the older ones (the full flow is
// a requirement still to work out). A query is
// answered by re-submitting. Every submission, original or re-submission, is
// Pending, Queried, Accepted or Rejected.
//
// The rows start from the shared producer records (lib/data/packaging), which
// carry a registration status too. Here they lose it, and the cancelled
// registration copies (-C1 … -C6) are dropped: they were only ever in the
// packaging list because one record modelled both processes.
//
// A re-submission's reference is its original's plus -R1, -R2: a hidden key
// that ties it to the original, never shown to users.
//
// v4 only. v3's packaging pages keep reading lib/data/packaging unchanged.
// ============================================

var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December']

// Seeded cases, so every state has an example to open. Keyed by the
// original's reference. queryReason is sample data, not service copy.
var CASES = {
  // Queried, answered by a re-submission now waiting.
  R26EP7845704704: { status: 'Queried', queryReason: 'Plastic household packaging is 40% lower than last period with no change in sales. Check the plastic tonnage and re-submit.', resubmissions: [{ days: 12, status: 'Pending' }] },
  // Rejected, then re-submitted.
  R26EP5657585960: { resubmissions: [{ days: 15, status: 'Pending' }] },
  // Accepted, then an amended report.
  R25EP6263646566: { resubmissions: [{ days: 24, status: 'Pending' }] },
  // Queried, and the re-submission queried in turn.
  R25EP7071727374: { status: 'Queried', queryReason: 'Glass is reported under the wrong packaging type. Move it to primary packaging and re-submit.', resubmissions: [{ days: 15, status: 'Queried', queryReason: 'Glass is now in primary packaging but the total has doubled. Check for a duplicate row and re-submit.' }] },
  // Rejected, re-submitted and accepted.
  R26EP5556575859: { resubmissions: [{ days: 15, status: 'Accepted' }] },
  // Queried, waiting for the producer to re-submit.
  R25EP6061626364: { status: 'Queried', queryReason: 'The member list has 12 more members than the scheme registered. Confirm the members and re-submit.' },
  // A scheme's rejected submission, re-submitted.
  R26EP7576777879: { resubmissions: [{ days: 15, status: 'Pending' }] },
  // A chain of two before the one waiting: accepted, an amendment rejected,
  // then re-submitted (brief 2026-11-11-v4-resubmission-tree-rows).
  R26EP7778798081: { resubmissions: [{ days: 15, status: 'Rejected' }, { days: 30, status: 'Pending' }] },
  // A chain of three: rejected, rejected again, accepted, then an amendment.
  R25EP3210987654: { resubmissions: [{ days: 14, status: 'Rejected' }, { days: 28, status: 'Accepted' }, { days: 42, status: 'Pending' }] },
  // Re-submissions from producers nobody holds, so they arrive Unassigned
  // (seedUnassignedFamilies in the v4 routes; user, 12 Nov 2026).
  R26EP2728293031: { resubmissions: [{ days: 60, status: 'Pending' }] },
  R25EP6869707172: { resubmissions: [{ days: 62, status: 'Pending' }] }
}

function addDays (dateText, days) {
  var d = new Date(dateText)
  if (isNaN(d)) return dateText
  d.setDate(d.getDate() + days)
  return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear()
}

// rows: the producer records already in this regulator's pool.
function build (rows) {
  var out = []
  rows.forEach(function (source) {
    if (/-C\d+$/.test(String(source.refNumber))) return
    var row = Object.assign({}, source)
    // Registration's own markers: five records are registration
    // re-submissions, which says nothing about their packaging data.
    delete row.registrationStatus
    delete row.isResubmission
    delete row.originalRef
    var seed = CASES[row.refNumber]
    if (seed && seed.status) {
      row.packagingStatus = seed.status
      row.queryReason = seed.queryReason
    }
    out.push(row)
    if (!seed || !seed.resubmissions) return
    seed.resubmissions.forEach(function (r, i) {
      out.push(Object.assign({}, row, {
        refNumber: row.refNumber + '-R' + (i + 1),
        originalRef: row.refNumber,
        isResubmission: true,
        date: addDays(row.date, r.days),
        submittedStamp: null,
        packagingStatus: r.status,
        queryReason: r.queryReason,
        actionedBy: null
      }))
    })
  })
  return out
}

// The original and every re-submission for one submission, oldest first.
function family (rows, row) {
  var key = row.originalRef || row.refNumber
  return rows.filter(function (r) { return (r.originalRef || r.refNumber) === key })
    .sort(function (a, b) { return new Date(a.date) - new Date(b.date) })
}

module.exports = { build: build, family: family, CASES: CASES }
