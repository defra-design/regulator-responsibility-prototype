// ============================================
// Historical submissions on the registration and packaging data details pages
// ============================================
//
// One list per page, most recent submission first: every other submission in
// the current cycle, re-submissions included, then earlier years. The
// submission on the page is left out, as its details are already above.
//
// The data holds only the current year, so earlier years are seeded on
// orgId, as buildPreviousCertificates does for CSoC: each organisation keeps a stable history.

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

// family: the original and its re-submissions, decisions applied.
// currentRef: the submission on the page, left out of the list.
// One list, newest first. Every previous year ends granted; now and then
// a year also has an accepted re-submission. A re-submission shows the
// original's producer registration number: the data's -R1 suffix is only a key.
function registrationHistory (family, currentRef, tagClasses) {
  var record = family[0]
  var orgId = String(record.orgId)
  var year = parseInt(record.year, 10)

  var rows = family.filter(function (row) {
    return row.refNumber !== currentRef
  }).map(function (row) {
    return entry({
      year: year,
      ref: String(row.refNumber).replace(/-R\d+$/, ''),
      resubmission: !!row.originalRef || /-R\d+$/.test(row.refNumber),
      status: row.displayStatus || row.registrationStatus
    }, new Date(row.date), tagClasses)
  })

  for (var y = year - 1; y >= year - PREVIOUS_YEARS; y--) {
    var ref = registrationRef(orgId, y)
    var granted = seededDate(orgId + '-reg-date-' + y, new Date(y, 0, 1), new Date(y, 5, 30))
    rows.push(entry({ year: y, ref: ref, status: 'Granted' }, granted, tagClasses))
    if (hash(orgId + '-reg-resub-' + y) % 2 === 0) {
      rows.push(entry({ year: y, ref: ref, resubmission: true, status: 'Accepted' },
        seededDate(orgId + '-reg-resub-date-' + y, new Date(granted.getTime() + 86400000), new Date(y, 11, 31)), tagClasses))
    }
  }

  return newestFirst(rows)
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

// family: v4's original and re-submissions for this submission, decisions
// applied; the others show here as real rows, not seeded ones.
function packagingHistory (submission, tagClasses, family) {
  var orgId = String(submission.orgId)
  var period = String(submission.SubmissionPeriod || '')
  var year = parseInt((period.match(/(20\d\d)/) || [])[1], 10) || (parseInt(submission.year, 10) - 1)
  var current = new Date(submission.date)

  // The submission on the page is left out: its details are already above.
  var currentYear = (family || []).filter(function (row) {
    return row.refNumber !== submission.refNumber
  }).map(function (row) {
    return entry({
      period: row.SubmissionPeriod,
      resubmission: !!row.isResubmission,
      status: row.displayStatus || row.packagingStatus
    }, new Date(row.date), tagClasses)
  })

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
      resubmission: true,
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

  return newestFirst(currentYear.concat(previousYears))
}

module.exports = {
  registrationHistory: registrationHistory,
  packagingHistory: packagingHistory
}
