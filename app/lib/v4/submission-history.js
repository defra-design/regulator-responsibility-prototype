// ============================================
// Historical submissions on the registration and packaging data details pages
// ============================================
//
// Split the way CSoC's details page is: "Current year" lists every submission
// in the current cycle, re-submissions included, plus any re-submission made
// now for an older year; "Previous years" gives one final outcome per year
// (per submission period for packaging data, which has two a year). Each list
// is most recent submission first.
//
// The data holds only the current year, so previous years and older-year
// re-submissions are seeded on orgId, as buildPreviousCertificates does for
// CSoC: each organisation keeps a stable history.

var certificates = require('../data/certificates')

var hash = certificates.previousYearsHash
var MONTH_NAMES = certificates.MONTH_NAMES
var PREVIOUS_YEARS = 3

function displayDate (d) {
  return d.getDate() + ' ' + MONTH_NAMES[d.getMonth()] + ' ' + d.getFullYear()
}

// A seeded day between two dates, inclusive.
function seededDate (seed, from, to) {
  var days = Math.max(0, Math.round((to - from) / 86400000))
  return new Date(from.getFullYear(), from.getMonth(), from.getDate() + hash(seed) % (days + 1))
}

function entry (fields, date, tagClasses) {
  return Object.assign(fields, {
    date: displayDate(date),
    sortTime: date.getTime(),
    statusClass: tagClasses[fields.status] || ''
  })
}

function newestFirst (rows) {
  return rows.sort(function (a, b) { return b.sortTime - a.sortTime })
}

// Roughly one organisation in three is re-submitting for the year before.
function hasOlderYearResubmission (orgId, process) {
  return hash(orgId + '-' + process + '-older-year') % 3 === 0
}

// ------------------------------------------
// Registration
// ------------------------------------------

function registrationRef (orgId, year) {
  return 'R' + ((year - 1) % 100) + 'EP' + (hash(orgId + '-reg-ref-' + year) % 9000000000 + 1000000000)
}

// A previous year's final outcome. Mostly granted; now and then refused, or
// granted then cancelled.
function registrationOutcome (orgId, year) {
  var n = hash(orgId + '-reg-outcome-' + year) % 10
  return n === 0 ? 'Refused' : (n === 1 ? 'Cancelled' : 'Granted')
}

// family: the record on the page and its re-submissions, decisions applied.
function registrationHistory (family, tagClasses) {
  var record = family[0]
  var orgId = String(record.orgId)
  var year = parseInt(record.year, 10)
  var current = new Date(record.date)

  var currentYear = family.map(function (row) {
    return entry({
      year: year,
      ref: row.refNumber,
      status: row.displayStatus || row.registrationStatus
    }, new Date(row.date), tagClasses)
  })

  // A re-submission only follows a granted or refused original.
  var lastYearOutcome = registrationOutcome(orgId, year - 1)
  if (hasOlderYearResubmission(orgId, 'reg') && lastYearOutcome !== 'Cancelled') {
    currentYear.push(entry({
      year: year - 1,
      ref: registrationRef(orgId, year - 1) + '-R1',
      status: 'Pending'
    }, seededDate(orgId + '-reg-older', new Date(year, 0, 1), new Date(current - 86400000)), tagClasses))
  }

  var previousYears = []
  for (var y = year - 1; y >= year - PREVIOUS_YEARS; y--) {
    previousYears.push(entry({
      year: y,
      ref: registrationRef(orgId, y),
      status: registrationOutcome(orgId, y)
    }, seededDate(orgId + '-reg-date-' + y, new Date(y, 0, 1), new Date(y, 5, 30)), tagClasses))
  }

  return { currentYear: newestFirst(currentYear), previousYears: newestFirst(previousYears) }
}

// ------------------------------------------
// Packaging data
// ------------------------------------------

// Small producers report the full year once; everyone else in two halves.
function periodsFor (typeLabel, year) {
  if (typeLabel === 'Small producer') return ['January to December ' + year]
  return ['January to June ' + year, 'July to December ' + year]
}

// H1 is due 1 October in the data year; H2 and full-year reports by 1 April
// the year after.
function periodWindow (period, year) {
  return period.indexOf('January to June') === 0
    ? [new Date(year, 6, 1), new Date(year, 8, 30)]
    : [new Date(year + 1, 0, 1), new Date(year + 1, 2, 31)]
}

function packagingHistory (submission, tagClasses) {
  var orgId = String(submission.orgId)
  var period = String(submission.SubmissionPeriod || '')
  var year = parseInt((period.match(/(20\d\d)/) || [])[1], 10) || (parseInt(submission.year, 10) - 1)
  var current = new Date(submission.date)

  var currentYear = [entry({
    period: period,
    status: submission.displayStatus || submission.packagingStatus
  }, current, tagClasses)]

  // Reporting the second half means the first half of the year is in.
  if (period.indexOf('July to December') === 0 && submission.typeLabel !== 'Small producer') {
    var h1 = 'January to June ' + year
    var w = periodWindow(h1, year)
    currentYear.push(entry({ period: h1, status: 'Accepted' }, seededDate(orgId + '-pd-' + h1, w[0], w[1]), tagClasses))
  }

  // An amended report for last year's data (Reg 39(3)).
  if (hasOlderYearResubmission(orgId, 'pd')) {
    var lastPeriods = periodsFor(submission.typeLabel, year - 1)
    currentYear.push(entry({
      period: lastPeriods[lastPeriods.length - 1],
      status: 'Pending'
    }, seededDate(orgId + '-pd-older', new Date(current.getFullYear(), 0, 1), new Date(current - 86400000)), tagClasses))
  }

  var previousYears = []
  for (var y = year - 1; y >= year - PREVIOUS_YEARS; y--) {
    periodsFor(submission.typeLabel, y).forEach(function (p) {
      var win = periodWindow(p, y)
      previousYears.push(entry({
        period: p,
        status: hash(orgId + '-pd-outcome-' + p) % 12 === 0 ? 'Rejected' : 'Accepted'
      }, seededDate(orgId + '-pd-' + p, win[0], win[1]), tagClasses))
    })
  }

  return { currentYear: newestFirst(currentYear), previousYears: newestFirst(previousYears) }
}

module.exports = {
  registrationHistory: registrationHistory,
  packagingHistory: packagingHistory
}
