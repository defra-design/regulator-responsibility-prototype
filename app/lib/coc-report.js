// ============================================
// COC PERIOD REPORT
// ============================================
//
// Builds the view model behind the certificates and statements of compliance
// period report, and the CSV of either of its tables.
//
// The report counts review EVENTS, not certificates. A producer cancelled in
// November and accepted in January is two decisions the regulator made, and the
// requirement asks for both — so the row grain is the event and a single
// organisation can appear in both tables. Everything here reads the event log
// (app/lib/coc-utils.js) and never a certificate's terminal status, because
// accepting a certificate overwrites the fields the earlier cancellation wrote.
//
// Takes an already-enriched certificate array and returns plain data — no req,
// no res, no HTML, and no knowledge of which folder called it. main/ passes
// enrichCertificates(...); allocation/ can pass its own decorated array.
//
// Exports: buildReportViewModel, buildReportCsv
//
// ============================================

const cocUtils = require('./coc-utils')

// Three vocabularies describe the same handful of cancellation reasons: the
// CANCEL_REASON_TEMPLATES labels used by the live cancel flow, and two older
// phrasings still sitting in the authored history. A Reason column showing four
// wordings of the same reason is a credibility problem, so they are mapped onto
// the template labels here. The templates themselves are live email copy and
// are never reworded to make this fit.
const REASON_ALIASES = {
  'Obligations have changed': 'Recycling obligations changed',
  "Person signing the declaration doesn't match approved or delegated person": 'Not signed by correct person',
  'Submitted early with time to purchase PRNs': 'Producer can meet recycling obligations',
  'Incorrect signer': 'Not signed by correct person',
  'Data issue': 'Recycling obligations changed'
}

// A cancellation with no reason recorded still has to sit in the reason ring,
// or the groups stop adding up to the cancellations they are a breakdown of.
const NO_REASON_LABEL = 'No reason given'

function normaliseReason (reason) {
  if (!reason) return null
  return REASON_ALIASES[reason] || reason
}

// ============================================
// CLOSED SUBMISSION WINDOW
// ============================================

// The report shows what the period has come to so far. The working data is
// mid-year, with 271 certificates still pending, so a report built straight
// off it is almost entirely a picture of unfinished work.
//
// This resolves the period into the shape a regulator would read it in: most
// producers decided, a small number still with a caseworker. It is applied by
// the report routes only — the certificate list pages keep their pending
// worklist, which is what the rest of the prototype is for.
const CLOSED_WINDOW = {
  neverSubmitted: 12,
  cancelledTerminal: 2,
  // Nil for producers: HISTORY_PATTERNS below hands out cancel-then-accept as
  // one of its sequences, so a bucket doing the same thing on top of it put
  // more producers into the submission history list than the patterns being
  // designed for. Kept as a bucket because a population can still ask for it.
  cancelledThenAccepted: 0,
  // Submitted and not yet decided. The report is open all year rather than
  // only once the window has shut, so at any point before 31 January a share
  // of the population is sitting with a caseworker. Without this bucket the
  // page could only ever draw a period that was already over.
  pendingReview: 20,
  reviewers: ['Rachel Thompson', 'James Walker', 'Mark Anderson', 'Emily Chen', 'David Wilson', 'Ben Taylor'],
  reasons: [
    'Not signed by correct person',
    'Recycling obligations changed',
    'Producer can meet recycling obligations',
    'Producer requested to cancel'
  ]
}

// Producers with more than one decision in the period.
//
// The report says how many certificates were accepted and how many cancelled.
// It does not say what happened to a producer that was cancelled and then
// accepted, or accepted and then cancelled — and that sequence is what the
// regulator asked to see. A window built from single decisions has none to
// show, so a handful of producers are given one each.
//
// THE CANCELLATION BUDGET IS EIGHT. The period reports eight cancelled
// submissions, and every one of them is either a `Cancelled` action below or
// one of the `cancelledTerminal` producers above. So the two have to be read
// together: six cancellations across these five sequences, plus the two
// terminal ones, is the eight the reasons ring and its tabs are of. Change a
// count here and the figure on the page moves.
//
// Made up for this experiment. Each pattern is the order the decisions
// happened in, and the producer ends the period on the last of them. Between
// them they cover both orders, two and three decisions, and both terminal
// states, so every shape the section has to render is on the page. The
// four-decision sequence the old twenty-three-cancellation window carried does
// not fit in eight and is gone.
const HISTORY_PATTERNS = [
  { key: 'cancelled-accepted', actions: ['Cancelled', 'Accepted'], count: 2 },
  { key: 'accepted-cancelled', actions: ['Accepted', 'Cancelled'], count: 1 },
  { key: 'cancelled-twice-accepted', actions: ['Cancelled', 'Cancelled', 'Accepted'], count: 1 },
  { key: 'accepted-cancelled-accepted', actions: ['Accepted', 'Cancelled', 'Accepted'], count: 1 }
]

// The patterns as one per organisation, in the order they are handed out.
//
// Takes the list so a population can bring its own — the schemes window does,
// because fourteen schemes cannot carry the producers' sequences.
function expandHistoryPatterns (patterns) {
  const out = []
  ;(patterns || HISTORY_PATTERNS).forEach(function (pattern) {
    for (let i = 0; i < pattern.count; i++) out.push(pattern)
  })
  return out
}

// The same window, closed over the 14 compliance schemes. The bucket sizes are
// counts, not shares, so the producer config applied to 14 schemes would leave
// 12 of them never submitting. Scaled to the population instead.
//
// THE SCHEME CANCELLATION BUDGET IS TWO. Fourteen schemes is a list to read
// rather than a period to report on, and a third of it cancelling would say
// something about the population that is not true. Both cancellations are in
// the sequences below and none is terminal, so the two figures to keep in step
// are this comment and SCHEME_HISTORY_PATTERNS.
const CLOSED_WINDOW_SCHEMES = {
  neverSubmitted: 2,
  // Two of fourteen, which is the producers' one-in-twenty over a population
  // small enough that a single scheme is 7% of it. Set here rather than
  // inherited: the producers' twenty would be more schemes than there are.
  pendingReview: 2,
  // The producers' four reasons, worded for a scheme. Two of them name who
  // asked or who is now able to comply, and on this half of the report that is
  // the compliance scheme, not a producer.
  reasons: [
    'Not signed by correct person',
    'Recycling obligations changed',
    'Compliance scheme can meet recycling obligations',
    'Compliance scheme requested to cancel'
  ],
  // Nil, and the cancellations come from the sequences instead. With only two
  // to spend, a terminal cancellation would buy one row that says nothing more
  // than "still owes one" — which the sequence ending in Cancelled already
  // says, while also showing what came before it.
  cancelledTerminal: 0,
  cancelledThenAccepted: 0,
  historyPatterns: [
    { key: 'cancelled-accepted', actions: ['Cancelled', 'Accepted'], count: 1 },
    { key: 'accepted-cancelled', actions: ['Accepted', 'Cancelled'], count: 1 }
  ]
}

// Named for the schemes window above, so the two cancellations it spends can be
// found from either end.
const SCHEME_HISTORY_PATTERNS = CLOSED_WINDOW_SCHEMES.historyPatterns

function hashOf (seed) {
  let h = 0
  for (let i = 0; i < seed.length; i++) { h = ((h << 5) - h) + seed.charCodeAt(i); h = h & h }
  return Math.abs(h)
}

function displayDate (date) {
  return date.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })
}

function clockTime (n) {
  return String(8 + (n % 9)).padStart(2, '0') + ':' + String((n * 7) % 60).padStart(2, '0')
}

// Submissions ran to the 31 January deadline; reviews followed through February.
const WINDOW_OPENS = new Date(2026, 11, 1)
const WINDOW_CLOSES = new Date(2027, 0, 31)

function submissionDateFor (orgId) {
  const span = WINDOW_CLOSES.getTime() - WINDOW_OPENS.getTime()
  return new Date(WINDOW_OPENS.getTime() + (hashOf(orgId + '-sent') % span))
}

/**
 * Resolve every certificate into the state it is in at the point the report
 * is read. Most are terminal; a bucket is left pending, because the report is
 * open throughout the relevant year rather than only after the window shuts.
 *
 * Deterministic: the same organisation lands in the same bucket on every
 * request, so the figures on the page do not move between refreshes.
 *
 * @param {Array} certs - Enriched certificates
 * @param {Object} opts - optional overrides of the bucket sizes
 * @returns {Array} Certificates with terminal statuses and a full history
 */
function closeSubmissionWindow (certs, opts) {
  const config = Object.assign({}, CLOSED_WINDOW, opts || {})
  const ordered = certs.slice().sort(function (a, b) { return String(a.orgId).localeCompare(String(b.orgId)) })

  const neverEnd = config.neverSubmitted
  const terminalEnd = neverEnd + config.cancelledTerminal
  // The patterned producers sit between the single-cancellation ones and the
  // straightforward cancel-then-accept ones, so every bucket below keeps its
  // size and only the block boundaries move.
  const patterned = config.historyPatterns === false
    ? []
    : expandHistoryPatterns(Array.isArray(config.historyPatterns) ? config.historyPatterns : null)
  const historyEnd = terminalEnd + patterned.length
  const resubmittedEnd = historyEnd + config.cancelledThenAccepted
  const pendingEnd = resubmittedEnd + config.pendingReview

  return ordered.map(function (cert, index) {
    const h = hashOf(cert.orgId)
    const reviewer = config.reviewers[h % config.reviewers.length]
    const reason = config.reasons[hashOf(cert.orgId + '-why') % config.reasons.length]
    const sent = submissionDateFor(cert.orgId)
    const reviewed = new Date(sent.getTime() + (3 + h % 18) * 86400000)

    // Never submitted. No submission, so no decision to report — they appear
    // only in the outstanding list.
    if (index < neverEnd) {
      return Object.assign({}, cert, {
        submissionStatus: 'Not submitted',
        reviewStatus: 'Not submitted',
        submissionDate: null,
        reviewDate: null,
        reviewedBy: null,
        submissionHistory: []
      })
    }

    // Cancelled and never resubmitted. The cancellation closes the submission
    // and leaves the producer owing one, so these organisations show in both
    // the cancelled list and the outstanding list.
    if (index < terminalEnd) {
      return Object.assign({}, cert, {
        submissionStatus: 'Submitted',
        reviewStatus: 'Cancelled',
        submissionDate: displayDate(sent),
        reviewDate: displayDate(reviewed),
        reviewedBy: reviewer,
        cancelReason: reason,
        submissionHistory: [{
          action: 'Cancelled',
          date: displayDate(reviewed),
          time: clockTime(h),
          by: reviewer,
          reason: reason
        }]
      })
    }

    // A sequence of decisions rather than one. Everything the submission
    // history section reports comes from these.
    if (index < historyEnd) {
      const pattern = patterned[index - terminalEnd]
      let when = new Date(sent.getTime())
      const history = pattern.actions.map(function (action, step) {
        when = new Date(when.getTime() + (4 + (h + step * 5) % 14) * 86400000)
        const entry = {
          action: action,
          date: displayDate(when),
          time: clockTime(h + step),
          by: config.reviewers[(h + step) % config.reviewers.length]
        }
        if (action === 'Cancelled') {
          entry.reason = config.reasons[hashOf(cert.orgId + '-why-' + step) % config.reasons.length]
        }
        return entry
      })

      const last = history[history.length - 1]
      // The obligation outcome is fixed here rather than left to the ratio spin
      // below, so the submission history list shows a producer that re-submitted
      // and still missed its obligations. Without it every accepted sequence
      // happened to land on met, and the section showed two of its three end
      // states.
      const locked = last.action === 'Accepted'
        ? (hashOf(cert.orgId + '-history-obligation') % 3 === 0 ? 'not-met' : 'met')
        : null

      // INVENTED. Every acceptance carries an outcome, not just the last one,
      // because "Accepted" on its own does not say whether the producer met
      // its recycling obligations — which is the question the certificate
      // exists to answer.
      //
      // The data has no verdict for a SUPERSEDED acceptance and never did: a
      // certificate the regulator went on to cancel had its acceptance
      // revoked, so nothing was ever recorded against it. These outcomes are
      // made up, on the same one-in-three split and the same hash the line
      // above uses, so they are stable between requests.
      //
      // They move no figure on the report. The rings count producers by the
      // state they ENDED in, and this only names states a producer passed
      // through. The final acceptance keeps the seed above untouched, so the
      // spread the ratio spin is built around is unchanged.
      history.forEach(function (entry, step) {
        if (entry.action !== 'Accepted') return
        entry.obligationStatus = (locked && step === history.length - 1)
          ? locked
          : (hashOf(cert.orgId + '-superseded-obligation-' + step) % 3 === 0 ? 'not-met' : 'met')
      })
      // The submission the last decision was taken on. Dated just before it,
      // not at the top of the window — by then the producer has re-sent.
      const lastSent = new Date(when.getTime() - (2 + h % 6) * 86400000)
      return Object.assign({}, cert, {
        submissionStatus: 'Submitted',
        reviewStatus: last.action,
        submissionDate: displayDate(lastSent),
        reviewDate: last.date,
        reviewedBy: last.by,
        cancelReason: last.action === 'Cancelled' ? last.reason : undefined,
        obligationLocked: locked,
        obligationStatus: locked || cert.obligationStatus,
        submissionHistory: history
      })
    }

    // Cancelled, resubmitted, then accepted — the case the requirement calls
    // out. These organisations appear in both the accepted and cancelled lists.
    if (index < resubmittedEnd) {
      const cancelled = new Date(sent.getTime() + (4 + h % 10) * 86400000)
      const resent = new Date(cancelled.getTime() + (6 + h % 12) * 86400000)
      const accepted = new Date(resent.getTime() + (3 + h % 9) * 86400000)
      const secondReviewer = config.reviewers[(h + 3) % config.reviewers.length]
      return Object.assign({}, cert, {
        submissionStatus: 'Submitted',
        reviewStatus: 'Accepted',
        submissionDate: displayDate(resent),
        reviewDate: displayDate(accepted),
        reviewedBy: secondReviewer,
        submissionHistory: [
          { action: 'Cancelled', date: displayDate(cancelled), time: clockTime(h), by: reviewer, reason: reason },
          { action: 'Accepted', date: displayDate(accepted), time: clockTime(h + 5), by: secondReviewer }
        ]
      })
    }

    // Submitted, and still with the regulator. No decision has been taken, so
    // there is no review date and no reviewer — the certificate is in, and the
    // producer is waiting on an answer.
    if (index < pendingEnd) {
      return Object.assign({}, cert, {
        submissionStatus: 'Submitted',
        reviewStatus: 'Pending',
        submissionDate: displayDate(sent),
        reviewDate: null,
        reviewedBy: null,
        submissionHistory: []
      })
    }

    // Everyone else submitted once and was accepted.
    return Object.assign({}, cert, {
      submissionStatus: 'Submitted',
      reviewStatus: 'Accepted',
      submissionDate: displayDate(sent),
      reviewDate: displayDate(reviewed),
      reviewedBy: reviewer,
      submissionHistory: [{
        action: 'Accepted',
        date: displayDate(reviewed),
        time: clockTime(h),
        by: reviewer
      }]
    })
  })
}

// ============================================
// DEMO SPIN
// ============================================
//
// The report is a design option under review, and the shape of the population
// it draws is part of what is being judged. These two functions set that shape
// without touching certificates.json: nothing is written, and no other page in
// the prototype sees any of it.
//
// Read every figure on the report as illustrative, not as the data. Two things
// follow that are worth knowing before demoing it:
//
//   - The padded producers exist only in the report. They have no certificate
//     behind them, so their rows link to a page that does not know them.
//   - Real producers have their obligation outcome reassigned to hit the ratio,
//     so a producer the report calls met may still read not met on its own
//     certificate, where the answer comes from the material tonnages.
//
// Both are the cost of spinning rather than changing the data, which is the
// trade that was asked for. Delete the two calls in the route to get back to
// the real population.

const SPIN = {
  // The population the report should show.
  totalProducers: 390,
  // The share of that population that submitted and missed its recycling
  // obligations, as drawn in the ring.
  notMetShare: 0.2
}

// Padding for the producers the real data does not have. Built from parts
// rather than written out, so the list stretches if the target moves.
const SPIN_NAME_STEMS = [
  'Ashfield', 'Brackley', 'Calderstone', 'Denholm', 'Eastgate', 'Farnworth',
  'Garnett', 'Hollingworth', 'Ingleby', 'Kelsall', 'Langdale', 'Marchwood',
  'Northcote', 'Oakhanger', 'Pendlebury', 'Quarrington', 'Rushmere', 'Selby',
  'Thornbury', 'Uppingham', 'Walgrave', 'Yarborough'
]
const SPIN_NAME_TRADES = [
  'Packaging', 'Plastics', 'Foods', 'Beverages', 'Chemicals', 'Coatings',
  'Textiles', 'Components', 'Distribution', 'Products'
]
const SPIN_NAME_SUFFIXES = ['Limited', 'Ltd', '(UK) Limited', 'Group Limited']

function spunOrgName (index) {
  const stem = SPIN_NAME_STEMS[index % SPIN_NAME_STEMS.length]
  const trade = SPIN_NAME_TRADES[Math.floor(index / SPIN_NAME_STEMS.length) % SPIN_NAME_TRADES.length]
  const suffix = SPIN_NAME_SUFFIXES[Math.floor(index / (SPIN_NAME_STEMS.length * SPIN_NAME_TRADES.length)) % SPIN_NAME_SUFFIXES.length]
  return stem + ' ' + trade + ' ' + suffix
}

// A padded producer needs its own contact. The report file carries contact name
// and email now, and the padding clones one real certificate — so without this
// the same person and address would stand against forty organisations, which
// reads as a data fault rather than as padding.
const SPIN_CONTACT_FIRST = ['Amara', 'Daniel', 'Priya', 'Callum', 'Nia', 'Tomasz', 'Rosa', 'Idris']
const SPIN_CONTACT_LAST = ['Okafor', 'Whitfield', 'Nair', 'Docherty', 'Ellis', 'Zielinski', 'Mendes', 'Rahman']

function spunContact (index, orgName) {
  const first = SPIN_CONTACT_FIRST[index % SPIN_CONTACT_FIRST.length]
  const last = SPIN_CONTACT_LAST[Math.floor(index / SPIN_CONTACT_FIRST.length) % SPIN_CONTACT_LAST.length]
  // The trading name without its company suffix, as a domain would be.
  const domain = String(orgName).toLowerCase()
    .replace(/\b(limited|ltd|uk|group)\b/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return {
    name: first + ' ' + last,
    role: 'Environmental Manager',
    email: first.charAt(0).toLowerCase() + '.' + last.toLowerCase() + '@' + domain + '.co.uk',
    phone: '01' + String(200 + (hashOf('spun-phone-' + index) % 800)) + ' ' + String(100000 + hashOf('spun-line-' + index) % 899999)
  }
}

/**
 * Pad the population out to the target size.
 *
 * The padded organisations take orgIds above every real one, so they sort last
 * — which matters, because closeSubmissionWindow hands out its cancelled and
 * not-submitted outcomes by position. Keeping the padding at the end leaves
 * every one of those outcomes on a real producer with a real certificate to
 * open.
 *
 * @param {Array} certs - enriched certificates
 * @param {Object} opts - { totalProducers }
 * @returns {Array} the same certificates, padded to totalProducers
 */
function spinReportPopulation (certs, opts) {
  const target = (opts || {}).totalProducers || SPIN.totalProducers
  const out = certs.slice()
  const template = out[0]
  if (!template || out.length >= target) return out

  for (let i = 0; out.length < target; i++) {
    const orgName = spunOrgName(i)
    out.push(Object.assign({}, template, {
      orgId: String(200000 + i),
      orgName: orgName,
      companyNumber: String(70000000 + hashOf('spun-' + i) % 9999999),
      contact: spunContact(i, orgName),
      assignedTo: null
    }))
  }
  return out
}

/**
 * Reassign obligation outcomes so the ring shows the ratio being designed for.
 *
 * A share of the WHOLE population, not of the accepted rows, because that is
 * what the legend states — 20% of 390 is the 20% a reader sees. Only accepted
 * certificates carry an outcome, so that is where the count lands.
 *
 * Which producers miss is chosen by a hash of their orgId, so they are spread
 * through the list rather than clustered at one end of it, and the same
 * producers miss on every request.
 *
 * @param {Array} certs - certificates with terminal states
 * @param {Object} opts - { notMetShare }
 * @returns {Array} the same certificates, with obligationStatus reassigned
 */
function spinObligationRatio (certs, opts) {
  const share = (opts || {}).notMetShare
  if (typeof share !== 'number') return certs

  const notMetTarget = Math.round(share * certs.length)
  const ranked = certs
    .filter(function (cert) { return cert.reviewStatus === 'Accepted' })
    .map(function (cert) { return { orgId: cert.orgId, rank: hashOf(cert.orgId + '-obligation') } })
    .sort(function (a, b) {
      if (a.rank !== b.rank) return a.rank - b.rank
      return String(a.orgId).localeCompare(String(b.orgId))
    })

  const missing = {}
  ranked.slice(0, notMetTarget).forEach(function (entry) { missing[entry.orgId] = true })

  return certs.map(function (cert) {
    if (cert.reviewStatus !== 'Accepted') return cert
    // A producer whose outcome was fixed with its history keeps it. The ratio
    // is drawn across a population of 390; these twelve are the ones the
    // submission history section has to show, and a reassignment here would
    // undo the spread that was set deliberately.
    if (cert.obligationLocked) return cert
    return Object.assign({}, cert, { obligationStatus: missing[cert.orgId] ? 'not-met' : 'met' })
  })
}

/**
 * What an organisation is obligated to recycle across every material.
 *
 * The figure the percentage beside it is a share of. Without it a percentage
 * cannot be weighted against anything — a 2% shortfall on 40 tonnes and on
 * 40,000 are not the same problem. Same calculation the certificates page's
 * download makes, so the two files cannot disagree.
 *
 * @param {Array} breakdown - from cocUtils.getMaterialBreakdown
 * @returns {number} tonnes
 */
function totalObligationOf (breakdown) {
  return (breakdown || []).reduce(function (sum, material) {
    return sum + (material.obligationTonnes || 0)
  }, 0)
}

/**
 * Turn one event-log entry into a report row.
 *
 * `count` is the event's place in that organisation's sequence for the period.
 * A producer cancelled once and then accepted reads "1 of 2" on the cancelled
 * row and "2 of 2" on the accepted row, so neither row can be mistaken for the
 * whole story. Where an organisation has a single event it reads "1 of 1".
 */
function toRow (event) {
  return {
    orgName: event.orgName,
    orgId: event.orgId,
    by: event.by || null,
    date: event.date || null,
    dateIso: event.dateIso || null,
    reason: normaliseReason(event.reason),
    count: event.occurrence,
    countTotal: event.occurrenceTotal,
    countLabel: event.occurrence + ' of ' + event.occurrenceTotal,
    typeLabel: event.typeLabel,
    obligationStatus: event.obligationStatus,
    contact: event.contact || null,
    viewUrl: event.viewUrl
  }
}

// ============================================
// SUBMISSION HISTORY
// ============================================

/**
 * The organisations that had a certificate cancelled, one row each.
 *
 * The report's lists are one row per decision, which is right for counting what
 * the regulator did and wrong for reading what happened to a producer: an
 * organisation cancelled in December and accepted in January sits on two
 * different lists with nothing tying the rows together. This puts its decisions
 * back in order under one row.
 *
 * The list is every organisation with a cancellation in its sequence, not only
 * the ones with more than one decision. Those two are nearly the same set and
 * not quite: a producer cancelled once and never seen again has a single
 * decision, and is exactly the producer the regulator most needs to see. Taking
 * the cancellation as the test also makes this list the one the Cancelled
 * figures count, so the page reconciles.
 *
 * @param {Object} eventsByOrgId - each organisation's events, oldest first
 * @returns {Array} rows in alphabetical order
 */
/**
 * Group cancellation events by the reason the regulator gave, largest first.
 *
 * The whole is the CANCELLATIONS, not the organisations: an organisation
 * cancelled twice for two different reasons is counted under both, and only
 * counting the events lets the groups add back up to the figure the tab beside
 * the ring is of.
 *
 * The key is the group's rank rather than the reason itself, so the colours are
 * a fixed set the stylesheet can hold and a reason worded differently tomorrow
 * does not need a new one. The reason is the label, and the figures table
 * beside the ring names every group, so nothing depends on the colour.
 *
 * Shared by both populations — the schemes ring is the same ring over a smaller
 * set of events, and two copies of this would be two ways to group one thing.
 *
 * @param {Array} cancellationEvents - one row per cancellation
 * @returns {Array} donut segments
 */
function buildReasonSegments (cancellationEvents) {
  const counts = {}
  ;(cancellationEvents || []).forEach(function (event) {
    const reason = event.reason || NO_REASON_LABEL
    counts[reason] = (counts[reason] || 0) + 1
  })
  return buildDonutSegments(
    Object.keys(counts)
      // Largest first, and alphabetically where two groups are the same size,
      // so the ring does not reorder itself between requests.
      .sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b) })
      .map(function (reason, index) {
        return { key: 'reason-' + (index + 1), label: reason, count: counts[reason] }
      })
  )
}

function buildSubmissionHistoryRows (eventsByOrgId) {
  const rows = []

  Object.keys(eventsByOrgId).forEach(function (orgId) {
    const events = eventsByOrgId[orgId]
    const cancelled = events.some(function (event) { return event.action === 'Cancelled' })
    if (!cancelled) return

    const last = events[events.length - 1]
    // Where the organisation ended the period. An acceptance last means it has
    // its certificate; a cancellation last means it still owes one, whatever
    // came before.
    const putRight = last.action === 'Accepted'
    const met = putRight && last.obligationStatus === 'met'

    const cancellations = events.filter(function (event) { return event.action === 'Cancelled' })
    const lastCancellation = cancellations[cancellations.length - 1]

    rows.push({
      orgName: last.orgName,
      orgId: orgId,
      typeLabel: last.typeLabel || null,
      decisions: events.length,
      // How many times this producer was cancelled, which is not the same as
      // its number of decisions: one cancelled three times and then accepted
      // took four decisions and was cancelled three times. This column is what
      // adds up to the period's total cancellations.
      cancellations: cancellations.length,
      journey: events.map(function (event) {
        return {
          action: event.action,
          // What the tag says and what colour it takes. An acceptance carries
          // its obligation outcome — Met and Not met are the words the
          // submissions list and the certificate itself use — so the sequence
          // says what each decision came to rather than only that it happened.
          //
          // The colours are the outcome's, not the decision's: green met, red
          // not met, yellow cancelled. An earlier design gave acceptances a
          // teal "decision" colour, which put the same words in two colours on
          // one row once the closing state tag was added.
          label: event.action === 'Accepted'
            ? (event.obligationStatus === 'met' ? 'Accepted: met' : 'Accepted: not met')
            : event.action,
          tagClass: event.action === 'Accepted'
            ? (event.obligationStatus === 'met' ? 'govuk-tag--green' : 'govuk-tag--red')
            : 'govuk-tag--yellow',
          // When the submission this decision was taken on arrived. The page
          // does not draw it; the file has a column for it.
          submittedDate: event.submittedDate || null,
          date: event.date,
          by: event.by,
          reason: normaliseReason(event.reason),
          viewUrl: event.viewUrl
        }
      }),
      // Where the sequence left the producer, not what the last decision was. A
      // cancellation leaves them owing a submission that has not arrived, so the
      // period ends with them not submitted — "Cancelled" named the decision
      // rather than the state.
      endedOn: putRight
        ? (met ? 'Accepted: met' : 'Accepted: not met')
        : 'Not submitted',
      // The colour that state takes as a tag. endedOn above is the tag's whole
      // text — "Accepted:" is inside the tag rather than sitting in front of
      // it, so the state is one object on the page rather than a label and a
      // tag the reader has to put together. The pair follows the displayStatus
      // / displayStatusClass convention the certificate lists already use.
      endedOnTagClass: putRight
        ? (met ? 'govuk-tag--green' : 'govuk-tag--red')
        : 'govuk-tag--grey',
      endedOnKey: putRight ? (met ? 'met' : 'not-met') : 'cancelled',
      // The sequence and the state it ended in, as one string, so the merged
      // Journey column sorts on what it actually shows. The last decision is
      // dropped where the state elaborates it: a producer whose last decision
      // was Accepted ends "Accepted: Met", and printing both would say
      // Accepted twice.
      journeyEndedLabel: (putRight ? events.slice(0, -1) : events)
        .map(function (event) {
          return event.action === 'Accepted'
            ? (event.obligationStatus === 'met' ? 'Accepted: met' : 'Accepted: not met')
            : event.action
        })
        .concat(putRight ? (met ? 'Accepted: met' : 'Accepted: not met') : 'Not submitted')
        .join(' \u2192 '),
      contact: last.contact || null,
      viewUrl: last.viewUrl,
      // The cancellation that this producer's row is here for — its most recent
      // one. The Cancelled table and sheet show these columns, and a producer
      // cancelled three times is described by the last of them.
      by: lastCancellation.by || null,
      date: lastCancellation.date || null,
      dateIso: lastCancellation.dateIso || null,
      reason: normaliseReason(lastCancellation.reason)
    })
  })

  return rows.sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })
}

// ============================================
// SUMMARY CHART
// ============================================

/**
 * Round a set of parts to whole percentages that still sum to 100.
 *
 * Rounding each part on its own does not hold: accepted is 92.5% and cancelled
 * 2.78%, which round to 93 and 3 and imply 96% received — but received is
 * 95.28%, which rounds to 95. The chart then visibly failed to add up.
 *
 * Largest remainder: floor everything, then hand the leftover points to the
 * parts with the biggest fractions.
 *
 * @param {Array} counts - the parts, in display order
 * @param {number} total - the whole
 * @returns {Array} whole percentages, summing to exactly 100 (or all 0)
 */
function roundToHundred (counts, total) {
  if (!total) return counts.map(function () { return 0 })

  const exact = counts.map(function (count) { return (count / total) * 100 })
  const floors = exact.map(function (value) { return Math.floor(value) })
  let remaining = 100 - floors.reduce(function (sum, value) { return sum + value }, 0)

  exact
    .map(function (value, index) { return { index: index, fraction: value - Math.floor(value) } })
    .sort(function (a, b) { return b.fraction - a.fraction })
    .slice(0, Math.max(0, remaining))
    .forEach(function (entry) { floors[entry.index]++ })

  return floors
}

// Geometry for an SVG ring drawn as a single circle per segment, using
// stroke-dasharray to show only that segment's arc. Segments are laid end to
// end from the top, so they tile exactly with no seams.
const DONUT = {
  radius: 76,
  strokeWidth: 24,
  circumference: 2 * Math.PI * 76,
  // The ring's edges, so a boundary marker can be drawn across its width.
  innerRadius: 76 - 12,
  outerRadius: 76 + 12
}

/**
 * Build the segments of the summary ring.
 *
 * The whole is every producer obligated to send a certificate, and each one
 * ends the period in exactly one of these states. Accepted is drawn as two
 * segments in different shades of the same blue: both were accepted, so they
 * read as one block, while the split between producers who met their recycling
 * obligations and those who did not is visible in the ring rather than only in
 * the legend.
 *
 * Cancelled is deliberately NOT a segment. A cancellation is not an outcome —
 * it is something that happens on the way to one. A producer cancelled in
 * December either resubmitted and was accepted, or still owes a certificate,
 * so they are already counted in one of the segments below. Putting
 * cancellations in the ring would count those producers twice and make the
 * whole meaningless. They are reported separately as supplementary figures.
 *
 * The geometry is the same whatever the ring is of, so the parts are passed in
 * rather than named here — the period ring and the cancellations ring below it
 * are both built by this.
 *
 * @param {Array} parts - [{ key, label, count, tab }], in ring order
 * @param {Object} opts - { tabUrlFor(tab) }
 * @returns {Array} segments with geometry, percentage and a link to their list
 */
function buildDonutSegments (parts, opts) {
  const options = opts || {}
  const tabUrlFor = options.tabUrlFor || function () { return null }

  const total = parts.reduce(function (sum, part) { return sum + part.count }, 0)
  const percents = roundToHundred(parts.map(function (part) { return part.count }), total)

  // A floor for arcs so small they stop reading as a segment at all. Set below
  // where the data sits today: with square-ended arcs a 3% segment renders as a
  // short, distinct block, so it is drawn at its true length and the ring stays
  // honest. This only engages if the data drifts far smaller. Any floor breaks
  // the 1:1 map between arc and value, which is defensible only because the
  // legend and the data table always carry the exact figure.
  const MIN_FRACTION = 0.015
  const fractions = parts.map(function (part) { return total ? part.count / total : 0 })
  const lifted = fractions.map(function (fraction) {
    return fraction > 0 && fraction < MIN_FRACTION ? MIN_FRACTION : fraction
  })
  const overflow = lifted.reduce(function (sum, f) { return sum + f }, 0) - 1
  if (overflow > 0) {
    const biggest = lifted.indexOf(Math.max.apply(null, lifted))
    lifted[biggest] -= overflow
  }

  let travelled = 0
  return parts.map(function (part, index) {
    const length = lifted[index] * DONUT.circumference
    const segment = {
      key: part.key,
      label: part.label,
      count: part.count,
      percent: percents[index],
      url: tabUrlFor(part.tab),
      dashArray: length + ' ' + (DONUT.circumference - length),
      dashOffset: -travelled,
      // Where this arc begins, so a divider can be drawn on the seam. The chart
      // colours were chosen to contrast with white, not with each other — green
      // on dark grey is about 1.1:1 — so without a marker two adjacent segments
      // can meet with no visible edge.
      startAngle: (travelled / DONUT.circumference) * 360
    }
    travelled += length
    return segment
  })
}

// Newest decision first, and a stable tie-break so two events on the same day
// do not swap places between requests.
function byNewest (a, b) {
  if (a.dateIso && b.dateIso && a.dateIso !== b.dateIso) return a.dateIso < b.dateIso ? 1 : -1
  if (a.dateIso && !b.dateIso) return -1
  if (!a.dateIso && b.dateIso) return 1
  return a.orgId.localeCompare(b.orgId)
}

/**
 * Build the period report.
 *
 * @param {Array} certs - Enriched certificates, session overrides applied
 * @param {Object} opts - { complianceYear, urlsFor(cert) }
 * @returns {Object} { periodLabel, totals, acceptedRows, cancelledRows,
 *                     acceptedTotal, cancelledTotal, breakdownRows }
 */
function buildReportViewModel (certs, opts) {
  const options = opts || {}
  const complianceYear = options.complianceYear
  const urlsFor = options.urlsFor || function () { return {} }

  const inPeriod = complianceYear
    // Scope on the compliance year, never on submissionDate — a certificate for
    // 2026 is legitimately submitted in December 2026 or January 2027 under
    // reg 41(2), so a date range would drop half the period.
    ? certs.filter(function (cert) { return String(cert.complianceYear) === String(complianceYear) })
    : certs

  // ONE ROW PER ORGANISATION.
  //
  // These four lists are what the ring is drawn from, so between them they hold
  // every obligated producer exactly once. That is not a tidiness point: a ring
  // whose segments do not add up to the number in its centre is telling the
  // reader something false.
  //
  // It was drawn from the event log before, which counted the decisions the
  // regulator took rather than the producers they were taken on — so a producer
  // accepted, cancelled and accepted again added two to the accepted segment,
  // and a producer accepted in December and cancelled in January added one to
  // accepted while also owing a certificate. The segments came to 394 against a
  // whole of 390.
  //
  // The decisions themselves are not lost. Every cancellation is in
  // cancellationEvents below, and any producer with more than one decision has
  // its whole sequence in the submission history list.
  const acceptedRows = []
  const endedCancelledRows = []
  const pendingRows = []
  const notSubmittedRows = []
  const cancellationEvents = []
  const eventsByOrgId = {}
  let received = 0
  let pending = 0
  let outstanding = 0

  inPeriod.forEach(function (cert) {
    const urls = urlsFor(cert)

    // How much of the recycling obligation the organisation actually met — the
    // same figure, off the same function, the certificates list shows in its
    // Percentage met column, so a row in the file and the same row on screen
    // cannot disagree. Capped at 99 for a not-met status, which is where
    // rounding would otherwise read as met.
    const breakdown = cocUtils.getMaterialBreakdown(cert.materials)
    const obligationPercent = cocUtils.getObligationPercent(breakdown, cert.obligationStatus)
    // Carried onto every row below, whatever state the producer ended in: the
    // obligation exists from the start of the period, so a producer that never
    // submitted still has one and the file can still weight it.
    const fileFields = {
      // The obligation position, on every row whatever state the producer
      // ended in. An obligation is set from the packaging data of the year
      // before and the producer acquires against it through the year, so it is
      // known before a certificate arrives and known when one never does — the
      // certificate declares the position, it does not create it.
      obligationStatus: cert.obligationStatus || null,
      obligationPercent: obligationPercent,
      totalObligation: totalObligationOf(breakdown),
      // The submission the producer is on now. A producer that never sent one,
      // and one whose certificate was cancelled and not replaced, have none.
      submittedDate: cert.submissionDate || null
    }

    // A submission is "received" once the producer has actually sent it. The
    // submission a cancellation leaves owing has not been received, so it is
    // counted as outstanding instead. This is why received is not simply the
    // number of producers: a producer who was cancelled and resubmitted has
    // sent the regulator two.
    cocUtils.buildCurrentYearSubmissions(cert, urls).forEach(function (submission) {
      if (submission.status === 'Not submitted') { outstanding++; return }
      received++
      if (submission.status === 'Pending') pending++
    })

    // Oldest first, so the last entry is where the organisation ended the
    // period.
    const events = cocUtils.buildEventLog(cert, urls)
    if (events.length) eventsByOrgId[cert.orgId] = events

    events.forEach(function (event) {
      if (event.action === 'Cancelled') cancellationEvents.push(toRow(event))
    })

    const last = events[events.length - 1]

    // Submitted and not yet decided. There is no event to build a row from —
    // an event is a decision — but this is not the not-submitted state either:
    // the certificate is in, and the regulator has it.
    if (cert.reviewStatus === 'Pending') {
      pendingRows.push(Object.assign({}, fileFields, {
        orgName: cert.orgName,
        orgId: cert.orgId,
        typeLabel: cert.typeLabel,
        contact: cert.contact || null,
        cancelled: false,
        date: cert.submissionDate || null,
        viewUrl: urls.detailsUrl
      }))
      return
    }

    // Never submitted. No decision was ever taken, so there is no event to
    // build a row from.
    if (!last) {
      notSubmittedRows.push(Object.assign({}, fileFields, {
        orgName: cert.orgName,
        orgId: cert.orgId,
        typeLabel: cert.typeLabel,
        contact: cert.contact || null,
        cancelled: false,
        // Nothing arrived, so nothing was submitted on any date either. The
        // obligation and what was acquired against it are unaffected by that —
        // they come from fileFields above.
        submittedDate: null,
        viewUrl: urls.detailsUrl
      }))
      return
    }

    if (last.action === 'Accepted') {
      acceptedRows.push(Object.assign(toRow(last), fileFields))
      return
    }

    // Ended cancelled, which is not a state of its own: the cancellation closed
    // the producer's submission and the replacement never arrived, so at the
    // close of the period they have not submitted. They go in that list, marked
    // as having been cancelled on the way there.
    //
    // endedCancelledRows keeps them as a group as well, because "how many
    // cancellations were never put right" is a question the regulator asks —
    // but it is a breakdown of the three states, never a fourth one beside
    // them.
    const cancelled = toRow(last)
    cancelled.resubmitted = false
    endedCancelledRows.push(cancelled)
    notSubmittedRows.push(Object.assign({}, fileFields, {
      orgName: cert.orgName,
      orgId: cert.orgId,
      typeLabel: cert.typeLabel,
      contact: cert.contact || null,
      cancelled: true,
      // The cancellation closed the submission and the replacement never
      // arrived, so there is nothing on a date to state.
      submittedDate: null,
      viewUrl: last.viewUrl
    }))
  })

  acceptedRows.sort(byNewest)
  endedCancelledRows.sort(byNewest)
  // Organisation first, and newest first within a producer. The table this
  // renders opens sorted on Organisation, as the producers tab beside it does,
  // so the rows have to ARRIVE in that order for the header's aria-sort to be
  // telling the truth rather than claiming a sort the rows do not have. Same
  // comparator as the producers list, so the two tabs order the same names the
  // same way. A producer's own cancellations still read newest first inside
  // its block.
  cancellationEvents.sort(function (a, b) {
    if (a.orgName !== b.orgName) return a.orgName.localeCompare(b.orgName)
    return byNewest(a, b)
  })

  notSubmittedRows.sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

  const notSubmitted = notSubmittedRows.length
  // Every submission the period expected: the ones sent, plus the ones still
  // owed. Owed covers both a producer that never sent anything and one whose
  // certificate was cancelled, so it is larger than the not-submitted segment.
  const totalSubmissions = received + outstanding

  const acceptedMet = acceptedRows.filter(function (row) { return row.obligationStatus === 'met' }).length
  const acceptedNotMet = acceptedRows.length - acceptedMet

  // Four states, and every obligated producer is in exactly one of them, so
  // the segments add up to the figure in the centre of the ring.
  //
  // Cancelled is not among them. A cancellation is something that happens on
  // the way to a state, not a state: a producer cancelled in December either
  // came back and was accepted, or still owes a certificate and has therefore
  // not submitted. Either way they are already counted in one of these three,
  // and a fourth segment would count them twice. Where the cancellations fall
  // across the three is reported underneath.
  //
  // Each state is named the way the rest of the journey names it. Met and Not
  // met are the words on the certificate itself and on the submissions list,
  // so a state is the same word wherever the regulator meets it. The prefix
  // says which of the two things a row is stating: Met and Not met are
  // obligation outcomes, and only an accepted certificate has one. Not
  // submitted takes no prefix — there is no certificate to have accepted.
  //
  // Pending sits between the decided states and the missing ones, which is
  // where it belongs in a producer's own sequence: the certificate is in and
  // the answer is not. It carries no tab because there is no list of pending
  // producers on the page to open — the figure is the whole of what the report
  // says about them.
  //
  // One word, as the certificates list and every download call the same state.
  // It read "Submitted (pending)" to say the certificate had arrived, which is
  // what Pending means to a regulator reading a submissions chart anyway.
  const segments = buildDonutSegments([
    { key: 'accepted-met', label: 'Accepted: met', count: acceptedMet, tab: 'obligations-met' },
    { key: 'accepted-not-met', label: 'Accepted: not met', count: acceptedNotMet, tab: 'obligations-not-met' },
    { key: 'pending', label: 'Pending', count: pendingRows.length },
    { key: 'not-submitted', label: 'Not submitted', count: notSubmitted, tab: 'not-submitted' }
  ], { tabUrlFor: options.tabUrlFor })

  // Derived from the segments rather than rounded again, so the headline
  // figures cannot disagree with the chart they sit beside.
  const percentFor = function (key) {
    const match = segments.filter(function (segment) { return segment.key === key })[0]
    return match ? match.percent : 0
  }
  const acceptedPercent = percentFor('accepted-met') + percentFor('accepted-not-met')

  // What the period expected, split into what arrived and what did not. These
  // two are the whole, so they are rounded together and total 100.
  const expectedSplit = roundToHundred([received, outstanding], totalSubmissions)

  // Cancellations are events, not outcomes, so they are counted on their own
  // rather than against the ring. A producer cancelled and then accepted is
  // already inside the accepted segment; the interest here is how many
  // cancellations happened and how many of them the producer put right.
  const cancelledOrgIds = {}
  cancellationEvents.forEach(function (row) { cancelledOrgIds[row.orgId] = true })

  // Did the organisation end the period on an accepted certificate? Its LAST
  // decision, not whether an acceptance appears anywhere in the sequence — a
  // producer accepted in December and cancelled in January has an acceptance
  // behind it and still owes a certificate, so counting the acceptance would
  // report it as put right when it is the case the regulator is chasing.
  const putRightByOrgId = {}
  Object.keys(eventsByOrgId).forEach(function (orgId) {
    const events = eventsByOrgId[orgId]
    const last = events[events.length - 1]
    if (last.action === 'Accepted') putRightByOrgId[orgId] = last
  })

  // Where each cancelled organisation ended the period. One entry per
  // organisation, not per cancellation: a producer that cancelled twice and
  // then resubmitted put it right once, and would otherwise be counted twice
  // in a ring whose whole has to be the organisations.
  const cancelledOutcomes = Object.keys(cancelledOrgIds).map(function (orgId) {
    return putRightByOrgId[orgId] || null
  })
  const cancelledResubmitted = cancelledOutcomes.filter(Boolean).length
  const cancelledResubmittedMet = cancelledOutcomes.filter(function (row) {
    return row && row.obligationStatus === 'met'
  }).length

  const cancellations = {
    total: cancellationEvents.length,
    organisations: Object.keys(cancelledOrgIds).length,
    resubmitted: cancelledResubmitted,
    outstanding: Object.keys(cancelledOrgIds).length - cancelledResubmitted,
    url: options.tabUrlFor ? options.tabUrlFor('cancelled') : null
  }

  // A second ring, of the cancelled organisations only. It asks what happened
  // next: did the producer put it right, and if they did, did the certificate
  // they sent instead meet their obligations. The whole is the organisations
  // that cancelled, and each one is in exactly one of the three states, so the
  // percentages total 100 and are read against that whole — NOT against the
  // 350 the ring above is read against.
  const cancellationSegments = buildDonutSegments([
    { key: 'accepted-met', label: 'Re-submitted: Met', count: cancelledResubmittedMet, tab: 'cancelled' },
    { key: 'accepted-not-met', label: 'Re-submitted: Not met', count: cancelledResubmitted - cancelledResubmittedMet, tab: 'cancelled' },
    { key: 'not-submitted', label: 'Not re-submitted', count: cancellations.outstanding, tab: 'cancelled' }
  ], { tabUrlFor: options.tabUrlFor })

  // Every cancellation grouped by the reason the regulator gave, largest group
  // first. The whole is the CANCELLATIONS, not the organisations: a producer
  // cancelled twice for two different reasons is counted under both, and only
  // counting the events lets the groups add back up to the 23 the tab beside
  // the ring is of.
  //
  // The key is the group's rank rather than the reason itself, so the colours
  // are a fixed set the stylesheet can hold and a reason worded differently
  // tomorrow does not need a new one. The reason is the label, and the figures
  // table beside the ring names every group, so nothing depends on the colour.
  const cancellationReasonSegments = buildReasonSegments(cancellationEvents)

  // Each cancelled row says whether that organisation went on to submit again.
  // Per organisation, not per cancellation: a producer that cancelled twice and
  // then resubmitted put both of them right with the one certificate.
  cancellationEvents.forEach(function (row) {
    row.resubmitted = Boolean(putRightByOrgId[row.orgId])
  })

  // The accepted list, split the way the summary above it splits: a tab per
  // outcome rather than one Accepted tab the reader has to filter by eye.
  const obligationsMetRows = acceptedRows.filter(function (row) { return row.obligationStatus === 'met' })
  const obligationsNotMetRows = acceptedRows.filter(function (row) { return row.obligationStatus !== 'met' })

  // Groups the two accepted segments in the legend. Not a segment itself — the
  // ring already draws its two parts.
  const acceptedGroup = {
    label: 'Accepted',
    count: acceptedRows.length,
    percent: acceptedPercent,
    // The segments this figure is the sum of, named here because this is where
    // those keys are set. A design that draws the group rather than leaving the
    // reader to spot it needs to know which rows it covers, and working that
    // out in the template would mean the two lists could drift apart.
    keys: ['accepted-met', 'accepted-not-met'],
    url: options.tabUrlFor ? options.tabUrlFor('accepted') : null
  }

  // Where the cancellations landed. Every organisation that had a certificate
  // cancelled ends the period in one of the three states above, so this is a
  // breakdown of the ring rather than a figure beside it — the three counts add
  // up to the number of organisations that were cancelled at all.
  acceptedRows.forEach(function (row) {
    row.cancelled = Boolean(cancelledOrgIds[row.orgId])
    // How many times this organisation was accepted in the period. Nearly
    // always one; a producer accepted, cancelled and accepted again was
    // accepted twice.
    const events = eventsByOrgId[row.orgId] || []
    row.acceptances = events.filter(function (event) { return event.action === 'Accepted' }).length
  })

  const cancelledBreakdown = {
    organisations: Object.keys(cancelledOrgIds).length,
    // Every cancellation the regulator made, which is larger than the number of
    // organisations — five producers were cancelled more than once.
    cancellations: cancellationEvents.length,
    acceptedMet: acceptedRows.filter(function (row) {
      return row.cancelled && row.obligationStatus === 'met'
    }).length,
    acceptedNotMet: acceptedRows.filter(function (row) {
      return row.cancelled && row.obligationStatus !== 'met'
    }).length,
    notSubmitted: endedCancelledRows.length
  }

  // The organisations behind the Cancelled figures, one row each. The same list
  // the page shows and the same list the Cancelled sheet holds — there is one
  // of it, so the figures and the names cannot come apart.
  const submissionHistoryRows = buildSubmissionHistoryRows(eventsByOrgId)

  // The subset of each state that was cancelled on the way there, hung off the
  // segment it is a subset of. Not a segment: these producers are already
  // counted in the one they sit under.
  const subCountFor = {
    'accepted-met': cancelledBreakdown.acceptedMet,
    'accepted-not-met': cancelledBreakdown.acceptedNotMet,
    'not-submitted': cancelledBreakdown.notSubmitted
  }
  segments.forEach(function (segment) { segment.subCount = subCountFor[segment.key] || 0 })

  return {
    periodLabel: complianceYear ? String(complianceYear) : null,
    segments: segments,
    acceptedGroup: acceptedGroup,
    cancellations: cancellations,
    cancellationSegments: cancellationSegments,
    cancellationReasonSegments: cancellationReasonSegments,
    donut: DONUT,
    totals: {
      received: received,
      accepted: acceptedRows.length,
      acceptedMet: acceptedMet,
      acceptedNotMet: acceptedNotMet,
      cancelled: endedCancelledRows.length,
      pending: pending,
      notSubmitted: notSubmitted,
      totalSubmissions: totalSubmissions,
      // Two denominators, because two different questions are being asked.
      // Accepted and cancelled are shares of what was RECEIVED — together they
      // are all of it. Received and not submitted are shares of what the period
      // EXPECTED. Each figure is shown with the denominator it belongs to, so a
      // reader is never left guessing which whole a percentage refers to.
      receivedPercent: expectedSplit[0],
      receivedOf: totalSubmissions,
      outstanding: outstanding,
      notSubmittedPercent: expectedSplit[1],
      notSubmittedOf: totalSubmissions,
      totalProducers: inPeriod.length,
      acceptedPercent: acceptedPercent,
      acceptedOf: inPeriod.length,
      acceptedMetPercent: percentFor('accepted-met'),
      acceptedNotMetPercent: percentFor('accepted-not-met')
    },
    acceptedRows: acceptedRows,
    obligationsMetRows: obligationsMetRows,
    obligationsNotMetRows: obligationsNotMetRows,
    // One list, two names: the Cancelled tab and the submission history section
    // are the same organisations, and keeping two would let them drift.
    cancelledRows: submissionHistoryRows,
    cancelledBreakdown: cancelledBreakdown,
    cancellationEvents: cancellationEvents,
    notSubmittedRows: notSubmittedRows,
    pendingRows: pendingRows,
    pendingTotal: pendingRows.length,
    acceptedTotal: acceptedRows.length,
    obligationsMetTotal: obligationsMetRows.length,
    obligationsNotMetTotal: obligationsNotMetRows.length,
    cancelledTotal: submissionHistoryRows.length,
    notSubmittedTotal: notSubmitted,
    submissionHistoryRows: submissionHistoryRows,
    submissionHistoryTotal: submissionHistoryRows.length
  }
}

// ============================================
// COMPLIANCE SCHEMES
// ============================================

/**
 * Build the compliance-scheme half of the period report.
 *
 * A separate view model from the producers one, because a scheme is judged on a
 * different thing. A producer either met its recycling obligations or did not;
 * a scheme declares under Regulation 43 whether it did what the regulation
 * requires of it. The two cannot share a total, a percentage or a table, so the
 * report states each against its own population and never adds them together.
 *
 * The three states cover every scheme exactly once. Regulation 43 is declared
 * on the certificate, so the outcome only exists where one was accepted; a
 * scheme that cancelled and never sent another still owes a certificate, so it
 * sits with the ones that never sent one at all.
 *
 * @param {Array} certs - scheme certificates with terminal states
 * @param {Object} opts - { complianceYear }
 * @returns {Object} { segments, cancellationSegments, cancellations, totals }
 */
function buildSchemeReportViewModel (certs, opts) {
  const options = opts || {}
  const complianceYear = options.complianceYear
  const urlsFor = options.urlsFor || function () { return {} }

  const inPeriod = complianceYear
    ? certs.filter(function (cert) { return String(cert.complianceYear) === String(complianceYear) })
    : certs

  const isCompliant = function (cert) { return cert.reg43Status === 'compliant' }
  const accepted = inPeriod.filter(function (cert) { return cert.reviewStatus === 'Accepted' })
  // Submitted and not yet decided, on the same terms as the producers' half:
  // the statement is in and the regulator has not answered it. Counted out of
  // the not-submitted figure, which is what it used to fall into — a scheme
  // waiting on a decision has plainly submitted.
  const pending = inPeriod.filter(function (cert) { return cert.reviewStatus === 'Pending' })
  const compliant = accepted.filter(isCompliant).length
  const notCompliant = accepted.length - compliant
  const notSubmitted = inPeriod.length - accepted.length - pending.length

  // The same four states, and the same words, the producers' ring uses. The
  // split is the Regulation 43 outcome either way — that is what a scheme is
  // judged on — but the page names it Met and Not met, as the certificate
  // itself does and as the journey tags further down the page already did.
  //
  // The old labels read "compliant and met" and "compliant and not met", which
  // said compliant on both sides of a split that IS compliance. Regulation 43
  // is named in the spreadsheets, where it has a column and a sheet of its own.
  const segments = buildDonutSegments([
    { key: 'accepted-met', label: 'Accepted: met', count: compliant },
    { key: 'accepted-not-met', label: 'Accepted: not met', count: notCompliant },
    { key: 'pending', label: 'Pending', count: pending.length },
    { key: 'not-submitted', label: 'Not submitted', count: notSubmitted }
  ], {})

  // Groups the two accepted segments, as the producers' ring does. Not a
  // segment itself — the ring already draws its two parts — so it is the
  // table's caption and nothing else.
  const schemeAcceptedPercent = segments
    .filter(function (segment) { return segment.key.indexOf('accepted-') === 0 })
    .reduce(function (sum, segment) { return sum + segment.percent }, 0)
  const schemeAcceptedGroup = {
    label: 'Accepted',
    count: accepted.length,
    percent: schemeAcceptedPercent,
    keys: ['accepted-met', 'accepted-not-met']
  }

  // Cancellations, on the same terms as the producers section: one entry per
  // organisation, and the question is what the scheme did next rather than how
  // many times it cancelled.
  const cancelledOrgs = inPeriod.filter(function (cert) {
    return (cert.submissionHistory || []).some(function (entry) { return entry.action === 'Cancelled' })
  })
  const resubmitted = cancelledOrgs.filter(function (cert) { return cert.reviewStatus === 'Accepted' })
  const resubmittedCompliant = resubmitted.filter(isCompliant).length

  const cancellationSegments = buildDonutSegments([
    { key: 'accepted-met', label: 'Re-submitted, Regulation 43 compliant', count: resubmittedCompliant },
    { key: 'accepted-not-met', label: 'Re-submitted, Regulation 43 not compliant', count: resubmitted.length - resubmittedCompliant },
    { key: 'not-submitted', label: 'Not re-submitted', count: cancelledOrgs.length - resubmitted.length }
  ], {})

  // The organisations behind each figure, for the spreadsheet. The page states
  // the schemes as counts only, so these lists exist for the download alone.
  //
  // One row per scheme in the three outcome lists rather than one per event, so
  // a sheet's length is the figure the page shows. Cancellations are the
  // exception and carry one row per cancellation, as the producers file does: a
  // scheme that cancelled twice is two decisions the regulator has to see.
  const reg43CompliantRows = []
  const reg43NotCompliantRows = []
  const schemePendingRows = []
  const schemeNotSubmittedRows = []
  const schemeCancelledRows = []
  // Keyed the same way the producer half keys it, because the submission
  // history list is built by the same function off the same shape.
  const eventsByOrgId = {}

  inPeriod.forEach(function (cert) {
    const urls = urlsFor(cert)
    const events = cocUtils.buildEventLog(cert, urls)
    if (events.length) eventsByOrgId[cert.orgId] = events

    // A scheme is judged under Regulation 43, but it still holds the recycling
    // obligations of every member it represents, and the regulator asked for
    // them in the file. Same figures, same calculation, as the producers' half.
    const breakdown = cocUtils.getMaterialBreakdown(cert.materials)
    const fileFields = {
      obligationStatus: cert.obligationStatus || null,
      obligationPercent: cocUtils.getObligationPercent(breakdown, cert.obligationStatus),
      totalObligation: totalObligationOf(breakdown),
      submittedDate: cert.submissionDate || null
    }

    events.forEach(function (event) {
      if (event.action !== 'Cancelled') return
      const row = toRow(event)
      // What the scheme did next, per organisation: one that cancelled twice
      // and then sent an accepted certificate put both right with the one.
      row.resubmitted = cert.reviewStatus === 'Accepted'
      schemeCancelledRows.push(row)
    })

    // Waiting on a decision. No Regulation 43 outcome yet — that is declared on
    // the certificate and only exists once one has been accepted.
    if (cert.reviewStatus === 'Pending') {
      schemePendingRows.push(Object.assign({}, fileFields, {
        orgName: cert.orgName,
        orgId: cert.orgId,
        typeLabel: cert.typeLabel,
        contact: cert.contact || null,
        date: cert.submissionDate || null,
        viewUrl: urls.detailsUrl
      }))
      return
    }

    if (cert.reviewStatus !== 'Accepted') {
      schemeNotSubmittedRows.push(Object.assign({}, fileFields, {
        orgName: cert.orgName,
        orgId: cert.orgId,
        typeLabel: cert.typeLabel,
        contact: cert.contact || null,
        submittedDate: null,
        viewUrl: urls.detailsUrl
      }))
      return
    }

    // The certificate that stands at the end of the period is the one the
    // Regulation 43 outcome belongs to, so an earlier acceptance that was later
    // cancelled and replaced does not put the scheme in the list twice.
    const acceptedEvents = events.filter(function (event) { return event.action === 'Accepted' })
    const latest = acceptedEvents[acceptedEvents.length - 1]
    const row = Object.assign(latest
      ? toRow(latest)
      : {
          orgName: cert.orgName,
          orgId: cert.orgId,
          by: null,
          date: null,
          dateIso: null,
          contact: cert.contact || null,
          viewUrl: urls.detailsUrl
        }, fileFields)
    if (isCompliant(cert)) reg43CompliantRows.push(row)
    else reg43NotCompliantRows.push(row)
  })

  reg43CompliantRows.sort(byNewest)
  reg43NotCompliantRows.sort(byNewest)
  schemeCancelledRows.sort(byNewest)
  schemePendingRows.sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })
  schemeNotSubmittedRows.sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

  // The same three parts the producers' half carries, over the schemes.
  //
  // The report page renders one body for both populations, so the scheme view
  // model has to answer the same questions the producer one does: why the
  // regulator cancelled, and what happened to the schemes it cancelled. Built
  // from the shared helpers rather than copies of them — a second way to group
  // a reason is a second answer to the same question.
  const schemeHistoryRows = buildSubmissionHistoryRows(eventsByOrgId)

  return {
    segments: segments,
    acceptedGroup: schemeAcceptedGroup,
    cancellationSegments: cancellationSegments,
    cancellationReasonSegments: buildReasonSegments(schemeCancelledRows),
    reg43CompliantRows: reg43CompliantRows,
    reg43NotCompliantRows: reg43NotCompliantRows,
    pendingRows: schemePendingRows,
    pendingTotal: schemePendingRows.length,
    notSubmittedRows: schemeNotSubmittedRows,
    // One row per SCHEME, matching the producers' `cancelledRows`, so the
    // workbook and the page read the two populations the same way.
    cancelledRows: schemeHistoryRows,
    // One row per CANCELLATION, which is what the reasons ring is a picture of.
    cancellationEvents: schemeCancelledRows,
    submissionHistoryRows: schemeHistoryRows,
    submissionHistoryTotal: schemeHistoryRows.length,
    cancelledBreakdown: {
      organisations: cancelledOrgs.length,
      cancellations: schemeCancelledRows.length,
      acceptedMet: resubmittedCompliant,
      acceptedNotMet: resubmitted.length - resubmittedCompliant,
      notSubmitted: cancelledOrgs.length - resubmitted.length
    },
    cancellations: {
      organisations: cancelledOrgs.length,
      resubmitted: resubmitted.length,
      outstanding: cancelledOrgs.length - resubmitted.length
    },
    totals: {
      totalSchemes: inPeriod.length,
      compliant: compliant,
      notCompliant: notCompliant,
      notSubmitted: notSubmitted
    }
  }
}

// ============================================
// CSV EXPORT
// ============================================

// Carried from the list export in main-coc.js: always quote, escape internal
// quotes, and defuse a leading character a spreadsheet would read as a formula.
function csvEscape (val) {
  let str = (val === undefined || val === null) ? '' : String(val)
  if (/^[=+\-@\t\r]/.test(str)) str = "'" + str
  return '"' + str.replace(/"/g, '""') + '"'
}

// A NUMBER IS WRITTEN AS A NUMBER, unquoted.
//
// Everything else is quoted, as every export on these pages quotes. But a
// quoted field is a spreadsheet's cue to treat the value as text, and an
// organisation ID arriving as text has to be converted before a formula will
// touch it — a step that was being done by hand on every download.
//
// Digits only, and never a leading zero: a value like 007 is an identifier
// whose zeros are part of it, and unquoting that would silently lose them. So
// Organisation ID, Percentage met, Total obligation and Cancellations go bare,
// and nothing else can.
//
// Used by the single-file download only. The per-list sheets keep quoting
// everything — they are read rather than filtered, and this is not a change
// anyone asked for there. Same rule, and the same reason, as the certificates
// page's own download in app/routes/v3/main-coc.js.
function flatCsvCell (value) {
  const str = (value === undefined || value === null) ? '' : String(value)
  if (/^(0|[1-9][0-9]*)$/.test(str)) return str
  return csvEscape(str)
}

// One set per tab, matching that tab's on-screen columns. Cancelled carries the
// reason; accepted has none to carry; an outstanding submission has no decision
// behind it at all, so it carries only the organisation.
//
// A list the regulator has to act on ends with the producer's contact, so the
// row carries a way to reach the organisation rather than a name to go and look
// up one at a time. Accepted does not: the same rule the list download applies,
// that an accepted case needs no chasing. Which leaves the two lists that do —
// the submission that never arrived, and the one that was cancelled.
const CONTACT_COLUMNS = [
  { label: 'Contact name', value: function (r) { return (r.contact || {}).name || 'No data' } },
  { label: 'Contact email', value: function (r) { return (r.contact || {}).email || 'No data' } }
]

// The requirement's field list for the accepted lists, in its order. Count is
// how many times the organisation was accepted in the period — nearly always
// one, and two for a producer accepted, cancelled and accepted again.
//
// NO USER TYPE COLUMN, here or on the two lists below. The producers and the
// schemes are separate downloads of separate populations, so it said the same
// thing on every row of each file. It tells the two apart, and there is
// nothing to tell apart inside a file holding one of them.
const ACCEPTED_COLUMNS = [
  { label: 'Organisation name', value: function (r) { return r.orgName } },
  { label: 'Organisation ID', value: function (r) { return r.orgId } },
  { label: 'Accepted by', value: function (r) { return r.by || 'No data' } },
  { label: 'Accepted date', value: function (r) { return r.date || 'No data' } },
  { label: 'Count', value: function (r) { return r.acceptances || 1 } }
]

// One row per CANCELLATION rather than per organisation. The sheet beside it
// is one row per producer and answers who was cancelled; this one answers what
// was cancelled and why, which is a different question with a different number
// of answers — 23 against 17, because five producers were cancelled more than
// once.
//
// Every column here describes the single cancellation the row IS, so there is
// nothing to summarise: Cancelled by and Cancelled reason mean exactly one
// thing each. That is precisely why the per-producer sheet cannot carry them,
// and why this sheet exists.
const CANCELLATION_COLUMNS = [
  { label: 'Organisation name', value: function (r) { return r.orgName } },
  { label: 'Organisation ID', value: function (r) { return r.orgId } },
  { label: 'Cancelled date', value: function (r) { return r.date || 'No data' } },
  { label: 'Cancelled by', value: function (r) { return r.by || 'No data' } },
  { label: 'Cancelled reason', value: function (r) { return r.reason || 'No data' } }
]

const REPORT_COLUMNS = {
  // The two accepted lists carry no Recycling obligations column. Which tab you
  // are in IS the obligation outcome now, so a column repeating it would say
  // the same thing on every row of the file.
  //
  // Only one of them carries a contact. An accepted certificate that met its
  // obligations is finished business and there is nobody to ring about it; one
  // that missed them is a producer the regulator has to take up, so the row
  // ends with a way to reach them — the same rule the Not submitted and
  // Cancelled sheets follow.
  'obligations-met': ACCEPTED_COLUMNS,
  'obligations-not-met': ACCEPTED_COLUMNS.concat(CONTACT_COLUMNS),
  cancelled: [
    { label: 'Organisation name', value: function (r) { return r.orgName } },
    { label: 'Organisation ID', value: function (r) { return r.orgId } },
    { label: 'Cancelled by', value: function (r) { return r.by || 'No data' } },
    { label: 'Cancelled date', value: function (r) { return r.date || 'No data' } },
    { label: 'Cancelled reason', value: function (r) { return r.reason || 'No data' } }
    // No Re-submitted column. The list is the producers that did not come back,
    // so it could only ever say No on every row.
  ].concat(CONTACT_COLUMNS),
  'not-submitted': [
    { label: 'Organisation name', value: function (r) { return r.orgName } },
    { label: 'Organisation ID', value: function (r) { return r.orgId } }
  ].concat(CONTACT_COLUMNS),
  // The same list as Not submitted, plus the date the certificate arrived —
  // which is the only thing that has happened to these producers, and what
  // says how long the regulator has been sitting on it. No decision columns:
  // there is no decision.
  pending: [
    { label: 'Organisation name', value: function (r) { return r.orgName } },
    { label: 'Organisation ID', value: function (r) { return r.orgId } },
    { label: 'Submitted date', value: function (r) { return r.date || 'No data' } }
  ].concat(CONTACT_COLUMNS)
}

// The submission history sheet. One row per organisation, then its decisions
// in order — the sequence is the point of the list, so it is spelled out a
// column set at a time rather than summarised into one cell.
//
// How many decision columns there are depends on the longest journey in the
// list, so the columns are built from the rows rather than declared once. A
// producer cancelled three times before it got its certificate right needs four
// sets; most need two, and their later columns are blank.
// The cancelled sheet. One row per organisation, then its decisions in order.
//
// It carries no Cancelled by and no Cancelled reason. Those described the
// producer's LAST cancellation only, and a producer cancelled three times has
// three of each — every one of them is in the decision columns further along,
// so a single summarising column could only ever be the last of three answers
// to a question with three answers.
//
// No Journey either: the decision columns spell the sequence out a decision at
// a time, which is the same thing said longer.
//
// No User type: the producers file and the schemes file are separate downloads,
// so the column said the same thing on every row of each.
const SUBMISSION_HISTORY_COLUMNS = [
  { label: 'Organisation name', value: function (r) { return r.orgName } },
  { label: 'Organisation ID', value: function (r) { return r.orgId } },
  // Kept so the sheet can be sorted by how recently a producer was cancelled
  // without reading across the decisions. Named for WHICH cancellation it is:
  // five of these producers have more than one, and "Cancelled date" did not
  // say which of them the column held.
  { label: 'Most recent cancellation', value: function (r) { return r.date || 'No data' } },
  { label: 'Count', value: function (r) { return r.cancellations } },
  { label: 'Ended on', value: function (r) { return r.endedOn } }
]

function submissionHistoryColumns (rows) {
  const longest = (rows || []).reduce(function (most, row) {
    return Math.max(most, row.journey.length)
  }, 0)

  const columns = SUBMISSION_HISTORY_COLUMNS.slice()
  for (let step = 0; step < longest; step++) {
    const at = step
    const label = 'Decision ' + (step + 1)
    const decision = function (row) { return row.journey[at] || {} }
    // The decision as the page names it — "Accepted: Met", not "Accepted" —
    // so the sheet and the journey column on the page say the same words.
    columns.push({ label: label, value: function (r) { return decision(r).label || decision(r).action || '' } })
    columns.push({ label: label + ' date', value: function (r) { return decision(r).date || '' } })
    columns.push({ label: label + ' by', value: function (r) { return decision(r).by || '' } })
    // Only a cancellation has a reason, so the cell is blank on an acceptance
    // rather than "No data" — the same rule the other sheets follow.
    columns.push({ label: label + ' reason', value: function (r) { return decision(r).reason || '' } })
  }
  // The contact goes at the very end, after the decision columns.
  return columns.concat(CONTACT_COLUMNS)
}

// What each list is CALLED, for the sheet tab and for the title row above the
// header. Both name the list rather than the state in it, and both read as
// prose — "Obligations met certificates and statements of compliance 2026".
const SECTION_LABELS = {
  'obligations-met': 'Obligations met',
  'obligations-not-met': 'Obligations not met',
  // Two cancelled lists now, over the same cancellations counted two ways, so
  // each says which of the two it is. Neither can take the page's colon:
  // exceljs throws on a colon in a sheet name and the download 500s.
  cancelled: 'Cancelled (by producer)',
  cancellations: 'Cancelled (by submission)',
  'not-submitted': 'Not submitted',
  // "Pending", as the chart, the certificates list and every download now call
  // this state. It read "Submitted (pending)" to say the certificate had
  // arrived, which is what Pending means to anyone reading a list of
  // submissions anyway.
  pending: 'Pending',
  'submission-history': 'Producers with multiple changes in state'
}

// What the STATE is called, for the Status column beside each organisation.
// The page's words, so a row in the file says what the same row says on
// screen. Separate from the names above because a sheet tab cannot carry them:
// Excel rejects a colon in a sheet name outright and will not open the file.
const STATUS_LABELS = Object.assign({}, SECTION_LABELS, {
  'obligations-met': 'Accepted: Met',
  'obligations-not-met': 'Accepted: Not met'
})

// The whole report as one file. Every list has a different shape, so the
// columns are the union of all four and a Status column says which list each
// row came from — without it the file would be four tables stacked with no way
// to tell them apart, and sorting it would destroy even that.
//
// A cell is blank where the column does not apply to that row's list: an
// outstanding submission has no decision behind it, so it has no Accepted by to
// be missing. "No data" is kept for the other case, where the column does apply
// and the value is absent.
const COMBINED_COLUMNS = [
  { label: 'Status', value: function (r) { return r.statusLabel } },
  { label: 'Organisation name', value: function (r) { return r.orgName } },
  { label: 'Organisation ID', value: function (r) { return r.orgId } },
  { label: 'Accepted by', value: function (r) { return r.statusKey.indexOf('obligations-') === 0 ? (r.by || 'No data') : '' } },
  { label: 'Accepted date', value: function (r) { return r.statusKey.indexOf('obligations-') === 0 ? (r.date || 'No data') : '' } },
  { label: 'Cancelled by', value: function (r) { return r.statusKey === 'cancelled' ? (r.by || 'No data') : '' } },
  { label: 'Cancelled date', value: function (r) { return r.statusKey === 'cancelled' ? (r.date || 'No data') : '' } },
  { label: 'Cancelled reason', value: function (r) { return r.statusKey === 'cancelled' ? (r.reason || 'No data') : '' } },
  // Blank on a row that met its obligations, on the same rule the sheets follow
  // — the contact is not missing there, it is not a column that list carries.
  { label: 'Contact name', value: function (r) { return needsChasing(r) ? ((r.contact || {}).name || 'No data') : '' } },
  { label: 'Contact email', value: function (r) { return needsChasing(r) ? ((r.contact || {}).email || 'No data') : '' } }
]

// The lists whose rows carry contacts: everything but the one list with nothing
// left to do about it.
function needsChasing (row) {
  return row.statusKey !== 'obligations-met'
}

REPORT_COLUMNS.cancellations = CANCELLATION_COLUMNS
REPORT_COLUMNS.all = COMBINED_COLUMNS
SECTION_LABELS.all = 'All'
STATUS_LABELS.all = 'All'

/**
 * Every list in the report as one array, tagged with which list each row came
 * from. In the tabs' order, so the file reads down the page.
 *
 * One row per organisation and every obligated producer exactly once, so the
 * file is as long as the population the report is of.
 *
 * @param {Object} report - the view model
 * @returns {Array} rows, each carrying statusKey and statusLabel
 */
function buildCombinedReportRows (report) {
  const out = []
  const add = function (rows, key) {
    ;(rows || []).forEach(function (row) {
      out.push(Object.assign({}, row, { statusKey: key, statusLabel: STATUS_LABELS[key] }))
    })
  }

  add(report.obligationsMetRows, 'obligations-met')
  add(report.obligationsNotMetRows, 'obligations-not-met')
  add(report.pendingRows, 'pending')
  add(report.notSubmittedRows, 'not-submitted')
  // The cancelled list is deliberately not here. It is a subset of the three
  // above rather than a fourth population, so adding it would put the cancelled
  // organisations in the file twice and stop the row count being the number of
  // obligated producers. It has a sheet and a file of its own.
  return out
}

/**
 * The same three lists for the compliance schemes.
 *
 * A scheme is judged under Regulation 43 rather than against a recycling
 * obligation, so the two outcome lists are different lists with different
 * labels — but they partition the population the same way the producers' do,
 * which is what the single-sheet file needs.
 *
 * @param {Object} schemeReport - the view model
 * @returns {Array} rows, each carrying statusKey and statusLabel
 */
function buildCombinedSchemeRows (schemeReport) {
  const out = []
  const add = function (rows, key, label) {
    ;(rows || []).forEach(function (row) {
      out.push(Object.assign({}, row, { statusKey: key, statusLabel: label }))
    })
  }

  add(schemeReport.reg43CompliantRows, 'obligations-met', 'Regulation 43 compliant')
  add(schemeReport.reg43NotCompliantRows, 'obligations-not-met', 'Regulation 43 not compliant')
  add(schemeReport.pendingRows, 'pending', 'Pending')
  add(schemeReport.notSubmittedRows, 'not-submitted', 'Not submitted')
  return out
}

/**
 * Build one of the report's two tables as a CSV.
 *
 * @param {Array} rows - acceptedRows or cancelledRows from the view model
 * @param {string} section - 'accepted' or 'cancelled'
 * @param {Object} opts - { complianceYear, downloadedOn }
 * @returns {Object} { filename, body }
 */
/**
 * Which columns a section's list is written out under.
 *
 * One resolver, because the file and the page that previews it have to agree:
 * a preview built from its own column list is a picture of something the
 * regulator never downloads.
 *
 * @param {Array} rows - the list itself, for the sections whose columns depend on it
 * @param {string} section - a REPORT_COLUMNS key, or 'submission-history'
 * @returns {Object} { key, columns }
 */
function reportColumnsFor (rows, section) {
  const known = REPORT_COLUMNS[section] || section === 'submission-history'
  const key = known ? section : 'obligations-met'
  // The cancelled list is the one whose columns depend on its rows — how many
  // decision columns it needs is however many the longest journey has. Its two
  // section names are the same list under the two places it is reached from.
  const columns = (key === 'cancelled' || key === 'submission-history')
    ? submissionHistoryColumns(rows)
    : REPORT_COLUMNS[key]
  return { key: key, columns: columns }
}

/**
 * One of the report's lists as a table of plain cells — the CSV without the
 * commas, for showing the file in the browser.
 *
 * @param {Array} rows - a list from the view model
 * @param {string} section - a REPORT_COLUMNS key, or 'submission-history'
 * @returns {Object} { section, label, headers, rows } — rows are arrays of cells
 */
function buildReportTable (rows, section) {
  const resolved = reportColumnsFor(rows, section)
  return {
    section: resolved.key,
    label: SECTION_LABELS[resolved.key],
    headers: resolved.columns.map(function (col) { return col.label }),
    rows: (rows || []).map(function (row) {
      return resolved.columns.map(function (col) { return col.value(row) })
    })
  }
}

function buildReportCsv (rows, section, opts) {
  const options = opts || {}
  const resolved = reportColumnsFor(rows, section)
  const key = resolved.key
  const columns = resolved.columns
  const complianceYear = options.complianceYear || ''
  const downloadedOn = options.downloadedOn || new Date()

  const titleDate = downloadedOn.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long'
  })
  const sectionLabel = SECTION_LABELS[key]

  // A title row above the header, so a file opened away from the service still
  // says which list it is, which period it covers and when it was taken.
  const lines = [csvEscape(sectionLabel + ' certificates and statements of compliance ' +
    complianceYear + ', ' + titleDate)]
  lines.push(columns.map(function (col) { return csvEscape(col.label) }).join(','))
  ;(rows || []).forEach(function (row) {
    lines.push(columns.map(function (col) { return csvEscape(col.value(row)) }).join(','))
  })

  const pad = function (n) { return String(n).padStart(2, '0') }
  const fileDate = pad(downloadedOn.getDate()) + '-' + pad(downloadedOn.getMonth() + 1) +
    '-' + downloadedOn.getFullYear()

  return {
    filename: complianceYear + '-csoc-report-' + key + '-' + fileDate + '.csv',
    body: lines.join('\n')
  }
}

// ============================================
// THE PERIOD AS ONE SHEET
// ============================================
//
// The workbook is the report as the PAGE has it: a sheet per list, each with
// only the columns its list needs. That is the right shape to read and the
// wrong shape to filter — the four lists are four tables, so "show me every
// organisation that was cancelled and still owes a certificate" means opening
// two sheets and matching them up by hand.
//
// This is the same period as ONE table, for filtering rather than reading.
//
// ONE ROW PER ORGANISATION, and every obligated organisation exactly once. That
// is the whole design. The row count is the figure in the middle of the ring,
// so a filter on Final state reproduces the ring's segments exactly and a
// filter on Cancelled in period reproduces the cancellations tab. A file that
// mixed grains — a row per organisation here, a row per cancellation there —
// would double-count the moment anyone filtered it, which is what the existing
// `all` CSV does by stacking the lists.
//
// The cancellations therefore become a COUNT, never extra rows. One column
// saying how many times the organisation was cancelled, which is the only
// question about them that a filter can answer without repeating what is
// further along the row.
//
// Then the cancellations themselves, four columns each, as far as the most
// cancelled organisation in the population goes. What happened after a
// cancellation, when the last one was and why are all read there, a
// cancellation at a time. They had six summarising columns of their own until
// August 2026; each was one answer to a question the block answers in full, and
// they made the row wide enough that the columns anyone filters on scrolled off.
//
// Column order is filter-first: who they are, where they ended, the submission
// they are on now, the cancellation count, and the variable-width cancellation
// block last so it never sits between two columns anyone filters on.

// ONE BLOCK PER CANCELLATION.
//
// The fixed columns are the period as it stands NOW: the outcome column says
// where the organisation ended up, and Date submitted, Date actioned and
// Actioned by belong to the submission it is on. Everything after them is what
// came
// BEFORE — and the only part of that anyone opens this file for is the
// cancellations.
//
// Blocks named for the submission repeated the lot. The last block WAS the
// current submission — the same date as Date submitted, and a decision the
// outcome column had already given — on every organisation whose latest
// submission had been decided, and there was no block at all where it had not.
// So whether the file's last block held the current submission or the one
// before it depended on a value in a different column.
//
// Four columns each, oldest cancellation first: when the cancelled submission
// arrived, when it was cancelled, who by, and why. None of that is in the fixed
// columns, and a blank block means the organisation was never cancelled — which
// is what the Cancellations count beside it says. Variable width, so the block
// goes last and never sits between two columns anyone filters on.
function flatCancellationColumns (rows) {
  const longest = (rows || []).reduce(function (most, row) {
    return Math.max(most, (row.cancellationEvents || []).length)
  }, 0)

  const columns = []
  for (let step = 0; step < longest; step++) {
    const at = step
    const label = 'Cancellation ' + (step + 1)
    const cancellation = function (row) { return (row.cancellationEvents || [])[at] || {} }
    // When the cancelled submission arrived. Read with the date beside it, this
    // is how long the submission sat before the regulator closed it.
    columns.push({ label: label + ' submitted', value: function (r) { return cancellation(r).submittedDate || '' } })
    columns.push({ label: label + ' cancelled', value: function (r) { return cancellation(r).date || '' } })
    columns.push({ label: label + ' by', value: function (r) { return cancellation(r).by || '' } })
    columns.push({ label: label + ' reason', value: function (r) { return cancellation(r).reason || '' } })
  }
  return columns
}

function isSchemesFile (opts) {
  return (opts || {}).filePrefix === 'compliance-schemes'
}

// Where the organisation stands in the period. The same column, and the same
// heading, the certificates page's own Download all carries — so a reader who
// filters one file filters the other the same way.
//
// It used to be the outcome column doing two jobs: the producers file headed
// this Recycling obligations and wrote Met, Not met, Submitted (pending) or
// Not submitted into it — the middle two being states rather than outcomes. Two of those four are not obligation positions, so
// the column could not be filtered for either question.
const FLAT_STATUS_VALUES = {
  'obligations-met': 'Accepted',
  'obligations-not-met': 'Accepted',
  pending: 'Pending',
  'not-submitted': 'Not submitted'
}

function flatStatusValue (row) {
  return FLAT_STATUS_VALUES[row.statusKey] || row.statusLabel
}

// A scheme's Regulation 43 declaration, without the words the column heading
// has already said. The long forms stay everywhere else — they are what the
// report page and the combined file call these states, where there is no
// column heading carrying half of it.
//
// No declaration where nothing has been decided: Regulation 43 is declared on
// the statement and answered by the review, so a scheme still waiting on one
// has no outcome to state and the status column beside this says why.
const FLAT_REG43_VALUES = {
  'Regulation 43 compliant': 'Compliant',
  'Regulation 43 not compliant': 'Not compliant'
}

function flatReg43Value (row) {
  return FLAT_REG43_VALUES[row.statusLabel] || ''
}

// The percentage has to agree with the outcome in the column beside it, or the
// file says a producer met its obligation on 49% of its tonnage.
//
// It can disagree because the report's population is spun for the demo — see
// DEMO SPIN — and the spin moves a producer's outcome without touching its
// materials, which is what the percentage is calculated from. So a met outcome
// states 100%, and only a not-met one states the calculated figure, which
// getObligationPercent has already capped at 99 for exactly this reason.
//
// Stated on every row, whatever state the organisation is in. An organisation
// that never submitted has acquired what it has acquired against an obligation
// it has held all year, and that figure is the whole point of the file — it is
// how far off the ones that have to be chased actually are.
//
// Written as a bare number rather than "97%". The column heading already says
// percentage, and a value with a sign in it is text to a spreadsheet — which is
// the whole point of this file's numbers being numbers.
function flatPercentValue (row) {
  if (row.obligationPercent === null || row.obligationPercent === undefined) return ''
  return row.obligationStatus === 'met' ? 100 : row.obligationPercent
}

// The recycling-obligation position, on every row. Met or Not met and never
// anything else: the obligation is set from the year before and the
// organisation acquires against it through the year, so where it stands is
// known whether or not a certificate has arrived or been decided. What the
// certificate does is declare it.
function flatObligationValue (row) {
  return row.obligationStatus === 'met' ? 'Met' : 'Not met'
}

// The date the submission the organisation is on now arrived. "Not applicable"
// where there is nothing to carry a date — nothing was sent, or a cancellation
// closed what was and the replacement never came.
//
// EMPTY, NOT "No data", where a value could exist and does not yet. This is a
// spreadsheet: a reader filters, sorts and counts these columns, and every one
// of those treats "No data" as a value of its own. An empty cell is the one
// thing every spreadsheet already reads as nothing.
function flatSubmittedValue (row) {
  if (row.submittedDate) return row.submittedDate
  return row.statusKey === 'not-submitted' ? 'Not applicable' : ''
}

// When the submission the organisation is on now was actioned, and by whom.
//
// Both were readable off the last decision block until the block became
// cancellations only, and both belong beside Date submitted: the three of them
// are the current submission, which is what the outcome column is about.
//
// "Not applicable" where nothing was sent and so nothing can be actioned, and
// empty where a submission is sitting waiting on one — the same distinction
// Date submitted above draws.
function flatActionedValue (row, field) {
  if (row.statusKey === 'not-submitted') return 'Not applicable'
  if (row.statusKey === 'pending') return ''
  return row[field] || ''
}

// The fixed columns, in filter order.
//
// The same set for both populations, apart from the test each is judged on:
// the state column names it, and the schemes file carries the recycling
// obligations beside it as well. Identical otherwise, so a reader who knows one
// file knows the other.
//
// NO CONTACT COLUMNS. This file is for analysing a period, and the two contact
// columns it carried were a way to chase an organisation — a different job, and
// one the certificates page's own download already does.
function flatColumns (opts) {
  // NO USER TYPE COLUMN. Direct producers and compliance schemes are separate
  // downloads of separate populations, so the column said "Direct producer" on
  // all 390 rows of one file and "Compliance scheme" on all 14 of the other.
  // It exists to tell the two apart, and there is nothing to tell apart inside
  // a file that holds one of them. Same reason it left the report's per-list
  // tables and their downloads.
  const columns = [
    { label: 'Organisation name', value: function (r) { return r.orgName } },
    { label: 'Organisation ID', value: function (r) { return r.orgId } },
    // Where the organisation stands in the period, which is what the ring
    // counts. One value per row and every row has one, so filtering this column
    // splits the population into the ring's segments and nothing else.
    //
    // What the last decision WAS is not a column beside it. It was three — the
    // decision, its date and who made it — and every one of them is the last of
    // the decision columns at the end of the row, repeated.
    { label: 'Status', value: function (r) { return flatStatusValue(r) } }
  ]

  // A scheme is judged under Regulation 43 as well, so the declaration gets a
  // column of its own. The producers file has no counterpart — recycling
  // obligations are the whole of what a producer is judged on.
  if (isSchemesFile(opts)) {
    columns.push({ label: 'Regulation 43', value: function (r) { return flatReg43Value(r) } })
  }

  return columns.concat([
    // Where the organisation stands against its recycling obligations, and how
    // much of them it has met. Both are stated on every row, whatever the
    // status column says: the obligation runs from the start of the period, so
    // a certificate is what declares the position rather than what creates it.
    //
    // Same two columns, same words, as the certificates list and its own
    // download — and carried on the schemes file, because a scheme holds the
    // obligations of every member it represents.
    { label: 'Recycling obligations', value: function (r) { return flatObligationValue(r) } },
    { label: 'Percentage met', value: function (r) { return flatPercentValue(r) } },
    // What the organisation is obligated to recycle across every material — the
    // figure the percentage beside it is a share of. A 2% shortfall on 40 tonnes
    // and on 40,000 are not the same problem, and without this the file cannot
    // tell them apart.
    { label: 'Total obligation (tonnes)', value: function (r) { return r.totalObligation } },
    // Named as the certificates page's own download names it, so the two files
    // head the same column the same way.
    { label: 'Date submitted', value: function (r) { return flatSubmittedValue(r) } },
    { label: 'Date actioned', value: function (r) { return flatActionedValue(r, 'date') } },
    { label: 'Actioned by', value: function (r) { return flatActionedValue(r, 'by') } },
    // How many times the organisation was cancelled, and nothing else about it.
    // Whether it happened at all is this column being above zero; what happened
    // next, when the last one was and why are all in the decision columns at the
    // end of the row, a decision at a time.
    { label: 'Cancellations', value: function (r) { return r.cancellationCount } }
  ])
}

/**
 * Join the report's outcome lists and its cancellation histories into one row
 * per organisation.
 *
 * @param {Object} report - a producer or scheme view model
 * @param {Array} outcomeRows - the lists, already tagged with statusLabel
 * @returns {Array} one row per organisation
 */
function buildFlatReportRows (report, outcomeRows) {
  // The histories, reachable by organisation. Only the organisations that were
  // cancelled have one; everyone else takes the defaults below.
  const historyByOrgId = {}
  ;(report.submissionHistoryRows || []).forEach(function (row) {
    historyByOrgId[row.orgId] = row
  })

  return outcomeRows.map(function (row) {
    const history = historyByOrgId[row.orgId]
    const journey = history ? history.journey : null
    const last = journey ? journey[journey.length - 1] : null

    // An organisation with no cancellation has at most one decision, and the
    // outcome row it came from already carries it.
    const single = (row.statusKey === 'not-submitted' || row.statusKey === 'pending')
      ? null
      : {
          label: row.statusLabel,
          date: row.date || null,
          by: row.by || null,
          action: 'Accepted',
          submittedDate: row.submittedDate || null
        }

    return Object.assign({}, row, {
      wasCancelled: Boolean(history),
      cancellationCount: history ? history.cancellations : 0,
      decisionCount: history ? history.decisions : (single ? 1 : 0),
      finalDecision: last ? (last.action || null) : (single ? 'Accepted' : null),
      finalDecisionDate: last ? last.date : (single ? single.date : null),
      finalDecisionBy: last ? last.by : (single ? single.by : null),
      // Where the cancellation left them. The page draws this as the closing
      // tag on the journey; here it is a value anyone can filter on.
      afterCancellation: history
        ? (history.endedOn === 'Not submitted'
            ? 'Still owes a submission'
            : 'Re-submitted and accepted')
        : null,
      latestCancellationDate: history ? history.date : null,
      latestCancellationReason: history ? history.reason : null,
      journeyLabel: history ? history.journeyEndedLabel : null,
      journey: journey || (single ? [single] : []),
      // The cancellations on their own, oldest first — the decision blocks at
      // the end of the row. Everything else in the journey is either the
      // current submission, which the fixed columns state, or an acceptance
      // that was superseded by one.
      cancellationEvents: (journey || []).filter(function (event) {
        return event.action === 'Cancelled'
      }),
      contact: row.contact || (history ? history.contact : null)
    })
  })
}

/**
 * The whole period as one table of plain cells — the single sheet as the
 * browser shows it, and the same table the CSV below writes out.
 *
 * @param {Object} report - a producer or scheme view model
 * @param {Array} outcomeRows - the outcome lists, tagged with statusLabel
 * @param {Object} opts - { filePrefix }, which names the outcome column
 * @returns {Object} { headers, rows } — rows are arrays of cells
 */
function buildFlatReportTable (report, outcomeRows, opts) {
  const rows = buildFlatReportRows(report, outcomeRows)
  const columns = flatColumns(opts).concat(flatCancellationColumns(rows))
  return {
    headers: columns.map(function (col) { return col.label }),
    rows: rows.map(function (row) {
      return columns.map(function (col) { return col.value(row) })
    })
  }
}

/**
 * What the single-sheet download is called, so the page previewing it can name
 * the file the reader is about to get.
 *
 * @param {Object} opts - { complianceYear, downloadedOn, filePrefix }
 * @returns {string}
 */
function flatReportFilename (opts) {
  const options = opts || {}
  const downloadedOn = options.downloadedOn || new Date()
  const pad = function (n) { return String(n).padStart(2, '0') }
  const fileDate = pad(downloadedOn.getDate()) + '-' + pad(downloadedOn.getMonth() + 1) +
    '-' + downloadedOn.getFullYear()
  return (options.complianceYear || '') + '-csoc-report-' +
    (options.filePrefix || 'all') + '-single-sheet-' + fileDate + '.csv'
}

/**
 * The whole period as a single CSV, one row per organisation.
 *
 * @param {Object} report - a producer or scheme view model
 * @param {Array} outcomeRows - the outcome lists, tagged with statusLabel
 * @param {Object} opts - { complianceYear, downloadedOn, population, filePrefix }
 * @returns {Object} { filename, body }
 */
function buildFlatReportCsv (report, outcomeRows, opts) {
  const options = opts || {}
  const table = buildFlatReportTable(report, outcomeRows, options)

  // NO TITLE ROW. The per-list files name the list they hold; this one holds
  // all of them, and a stray row above the header is the one thing that stops
  // a spreadsheet reading the header as a header. Filtering is what this file
  // is for. Same rule the certificates page's own download follows.
  const lines = [table.headers.map(csvEscape).join(',')]
  table.rows.forEach(function (row) {
    lines.push(row.map(flatCsvCell).join(','))
  })

  return {
    filename: flatReportFilename(options),
    body: lines.join('\n')
  }
}

module.exports = {
  buildReportViewModel,
  buildSchemeReportViewModel,
  buildReportCsv,
  buildCombinedReportRows,
  buildCombinedSchemeRows,
  buildFlatReportCsv,
  buildFlatReportRows,
  buildFlatReportTable,
  flatReportFilename,
  buildReportTable,
  closeSubmissionWindow,
  spinReportPopulation,
  spinObligationRatio,
  REPORT_COLUMNS,
  submissionHistoryColumns,
  CLOSED_WINDOW_SCHEMES,
  SPIN
}
