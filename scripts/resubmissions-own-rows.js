#!/usr/bin/env node

/**
 * One-off: registration re-submissions become their own submissions.
 *
 * The rule (decided 16 Oct 2026, CLAUDE-REFERENCE.md "Domain rules", "Status vocabularies"):
 *  - every submission is its own row in the UI, original and re-submission;
 *  - a re-submission follows a Granted or Refused original and is itself
 *    Pending, Queried, Accepted or Rejected;
 *  - Cancelled applies only to an original and removes the producer from
 *    the regime, so nothing follows a cancelled registration.
 *
 * What the data held before, and what this does with it:
 *  1. A direct producer record marked as a re-submission (isResubmission
 *     and/or originalStatus 'Granted') with its own status Pending, Queried
 *     or Granted. One record stood for both. It becomes the Granted original
 *     (same reference), with the re-submission nested under it in
 *     `resubmissions`, referenced <original>-R1 and dated as the record was.
 *     A re-submission recorded as Granted becomes Accepted.
 *  2. Such a record whose own status is 'Not submitted' had nothing
 *     re-submitted: it becomes the Granted original, no re-submission.
 *  3. The cancelled -C records drop their re-submission status.
 *  4. The 2025 registrations scripts/join-organisation-data.js added were
 *     cloned from a record carrying originalStatus 'Granted', which marked
 *     them all as re-submissions. That field is removed from them.
 *
 * Scheme records keep their top-level flags: a scheme's rows are its nested
 * large and small submissions, which the flags never reached, and v2 reads
 * the top-level flags.
 *
 * Usage: node scripts/resubmissions-own-rows.js [--dry-run]
 */

require('./production-shape/guard')('scripts/resubmissions-own-rows.js')

const fs = require('fs')
const path = require('path')

const FILE = path.join(__dirname, '..', 'app', 'data', 'submissions.json')
const dryRun = process.argv.includes('--dry-run')
const submissions = JSON.parse(fs.readFileSync(FILE, 'utf8'))

if (submissions.some(r => r.resubmissions)) {
  console.error('submissions.json already has nested re-submissions: this has already run.')
  process.exit(1)
}

const RESUBMISSION_STATUS = { Pending: 'Pending', Queried: 'Queried', Granted: 'Accepted', Refused: 'Rejected' }
const COLOUR = { Pending: 'blue', Queried: 'purple', Accepted: 'green', Rejected: 'red', Granted: 'green', Refused: 'red' }
const DIRECT = ['Large producer', 'Small producer']

// The three re-submissions the 5 Oct rule set up as accepted examples.
const ACCEPTED_EXAMPLES = ['R25EP1122334455', 'R26EP5354555657', 'R26EP7172737475']

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
function monthsAfter (text, n) {
  const m = String(text || '').match(/^(\d{1,2}) (\w+) (\d{4})$/)
  if (!m || MONTHS.indexOf(m[2]) === -1) return text
  const d = new Date(Number(m[3]), MONTHS.indexOf(m[2]) + n, Math.min(Number(m[1]), 28))
  return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear()
}

const stats = { split: 0, nothingResubmitted: 0, cancelledCleared: 0, joinFlagRemoved: 0 }

submissions.forEach(record => {
  const isDirect = DIRECT.indexOf(record.typeLabel) !== -1
  const isCancelledRecord = /-C\d+$/.test(record.refNumber || '')

  if (isCancelledRecord) {
    if (record.resubmissionStatus || record.isResubmission) stats.cancelledCleared++
    delete record.resubmissionStatus
    delete record.resubmissionStatusColour
    delete record.isResubmission
    return
  }

  if (!isDirect) return

  const marked = record.isResubmission || record.originalStatus
  if (!marked) return

  // 4. Cloned by the organisation join, not a re-submission at all.
  if (!record.isResubmission && ACCEPTED_EXAMPLES.indexOf(record.refNumber) === -1) {
    delete record.originalStatus
    stats.joinFlagRemoved++
    return
  }

  const original = record.originalStatus || 'Granted'
  const own = record.registrationStatus
  delete record.isResubmission
  delete record.originalStatus

  if (own === 'Not submitted') {
    // 2. Nothing re-submitted yet.
    record.registrationStatus = original
    record.registrationStatusColour = COLOUR[original]
    record.status = original
    record.statusColour = COLOUR[original]
    stats.nothingResubmitted++
    return
  }

  // 1. Split: the record is the original; the re-submission is nested.
  const resubStatus = RESUBMISSION_STATUS[own] || own
  record.resubmissions = [{
    refNumber: record.refNumber + '-R1',
    // A month after the original. The original keeps its own date: the same
    // record is also the organisation's packaging data submission.
    date: monthsAfter(record.date, 1),
    time: record.time,
    registrationStatus: resubStatus,
    registrationStatusColour: COLOUR[resubStatus] || 'blue',
    submittedBy: record.submittedBy,
    accountRole: record.accountRole
  }]
  record.registrationStatus = original
  record.registrationStatusColour = COLOUR[original]
  record.status = original
  record.statusColour = COLOUR[original]
  stats.split++
})

console.log(stats)
if (!dryRun) {
  fs.writeFileSync(FILE, JSON.stringify(submissions, null, 2) + '\n')
  console.log('Written.')
}
