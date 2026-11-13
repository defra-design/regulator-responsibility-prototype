// ============================================
// Payments: what an organisation was charged, when, and whether it has paid
// ============================================
//
// No record in the data holds payments, so they are seeded from the
// submissions the organisation view already shows (lib/v4/submission-history.js),
// on orgId, so each organisation keeps a stable record.
//
// Charges, pEPR Regulations 2024 Schedule 1 (app/docs/shared/guidance/epr-regs.md):
//   registration  £2,620 large producer, £1,216 small producer (para 2(1)(a)(b));
//                 £8,174 a compliance scheme's application (para 3(1))
//   packaging     £714 for an amended report, a resubmission (Reg 39(3),
//                 para 2(3)); first submissions are not charged
// shortcut: a registration resubmission is not charged, though one following
// a refusal pays again (Sch 1 para 1(3)); charge it once rows carry the
// original's status.
//
// Assumption: a charge is due 28 days after the submission. Unpaid before
// then it is outstanding; after, overdue. Earlier years are all paid.

var hash = require('./certificates').previousYearsHash

var DUE_DAYS = 28
var DAY = 86400000

var REGISTRATION_FEES = {
  'Large producer': 2620,
  'Small producer': 1216,
  'Compliance scheme': 8174
}
var PACKAGING_RESUBMISSION_FEE = 714

// One charge per submission that carries one, newest first.
// registrationRows and packagingRows are submission-history rows (date,
// sortTime, resubmission, year or period). today is a Date.
function forOrganisation (orgId, typeLabel, registrationRows, packagingRows, today) {
  var charges = []
  var now = today.getTime()

  ;(registrationRows || []).forEach(function (row) {
    if (row.resubmission) return
    charges.push({ kind: 'registration', label: String(row.year), amount: REGISTRATION_FEES[typeLabel] || REGISTRATION_FEES['Large producer'], row: row })
  })
  // A scheme's packaging resubmission is charged per producer through it
  // (para 3(3)), which the data cannot count, so only direct producers here.
  if (typeLabel !== 'Compliance scheme') {
    ;(packagingRows || []).forEach(function (row) {
      if (!row.resubmission) return
      charges.push({ kind: 'packaging', label: row.period, amount: PACKAGING_RESUBMISSION_FEE, row: row })
    })
  }

  return charges.map(function (c) {
    var dueTime = c.row.sortTime + DUE_DAYS * DAY
    // Charges from the last year are sometimes still unpaid.
    var recent = now - c.row.sortTime < 365 * DAY
    var paid = !recent || hash(orgId + '-pay-' + c.kind + '-' + c.label + '-' + c.row.sortTime) % 3 !== 0
    var status = paid ? 'paid' : (now > dueTime ? 'overdue' : 'outstanding')
    return {
      kind: c.kind,
      label: c.label,
      amount: c.amount,
      amountText: '£' + c.amount.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      submittedText: c.row.date,
      sortTime: c.row.sortTime,
      dueText: displayDate(new Date(dueTime)),
      dueTime: dueTime,
      paidText: paid ? displayDate(new Date(c.row.sortTime + (hash(orgId + '-paid-' + c.label) % DUE_DAYS) * DAY)) : null,
      status: status
    }
  }).sort(function (a, b) { return b.sortTime - a.sortTime })
}

var MONTH_NAMES = require('./certificates').MONTH_NAMES

function displayDate (d) {
  return d.getDate() + ' ' + MONTH_NAMES[d.getMonth()] + ' ' + d.getFullYear()
}

module.exports = {
  forOrganisation: forOrganisation,
  REGISTRATION_FEES: REGISTRATION_FEES,
  PACKAGING_RESUBMISSION_FEE: PACKAGING_RESUBMISSION_FEE
}
