// ============================================
// COC OBLIGATION STATUS UTILITIES
// ============================================
//
// Derives obligation status and auto-approve candidacy from
// per-material certificate data. All functions are pure — they
// take data as parameters and return computed results without
// requiring internal data file imports.
//
// Consumed by: CoC portfolio dashboard, review page, action routes
// Data source: app/data/certificates.json (materials object shape)
//
// Exports: getObligationStatus, isAutoApproveCandidate,
//          getMaterialBreakdown
//
// ============================================

// ============================================
// OBLIGATION STATUS
// ============================================

/**
 * Derive overall obligation status from a certificate's materials object.
 *
 * Iterates all material keys and checks whether acquiredTonnes >= obligationTonnes
 * for each. Returns 'met' if all pass, 'not-met' if all fail, 'partial' if mixed.
 * Empty or undefined materials returns 'not-met'.
 *
 * @param {object} materials - Certificate materials object keyed by material type
 * @returns {string} 'met' | 'not-met' | 'partial'
 */
function getObligationStatus (materials) {
  if (!materials) return 'not-met'

  const keys = Object.keys(materials)
  if (keys.length === 0) return 'not-met'

  let metCount = 0
  let totalCount = keys.length

  for (const key of keys) {
    const m = materials[key]
    if (m.acquiredTonnes >= m.obligationTonnes) {
      metCount++
    }
  }

  if (metCount === totalCount) return 'met'
  if (metCount === 0) return 'not-met'
  return 'partial'
}

// ============================================
// AUTO-APPROVE CANDIDACY
// ============================================

/**
 * Determine whether a certificate record is an auto-approve candidate.
 *
 * Returns true only when ALL three conditions are met:
 * 1. All material obligations are met (getObligationStatus === 'met')
 * 2. Review status is 'Pending' (not already reviewed)
 * 3. Submission status is 'Submitted' (late submissions require manual review)
 *
 * @param {object} cert - Full certificate record from certificates.json
 * @returns {boolean} True if certificate qualifies for auto-approval
 */
function isAutoApproveCandidate (cert) {
  if (!cert) return false

  return (
    getObligationStatus(cert.materials) === 'met' &&
    cert.reviewStatus === 'Pending' &&
    cert.submissionStatus === 'Submitted'
  )
}

// ============================================
// MATERIAL BREAKDOWN
// ============================================

/**
 * Generate per-material breakdown with status, shortfall, and surplus.
 *
 * Returns an array sorted alphabetically by materialLabel. Each entry
 * includes the material key, label, obligation/acquired tonnes, met/not-met
 * status, and calculated shortfall (if not met) or surplus (if met).
 *
 * @param {object} materials - Certificate materials object keyed by material type
 * @returns {Array<object>} Sorted array of material breakdown objects
 */
function getMaterialBreakdown (materials) {
  if (!materials) return []

  const keys = Object.keys(materials)
  if (keys.length === 0) return []

  const breakdown = keys.map(key => {
    const m = materials[key]
    const isMet = m.acquiredTonnes >= m.obligationTonnes

    return {
      materialKey: key,
      materialLabel: m.material,
      obligationTonnes: m.obligationTonnes,
      acquiredTonnes: m.acquiredTonnes,
      status: isMet ? 'met' : 'not-met',
      shortfall: isMet ? 0 : m.obligationTonnes - m.acquiredTonnes,
      surplus: isMet ? m.acquiredTonnes - m.obligationTonnes : 0
    }
  })

  // Sort alphabetically by material label
  breakdown.sort((a, b) => a.materialLabel.localeCompare(b.materialLabel))

  return breakdown
}

// ============================================
// NEEDS ATTENTION FLAG
// ============================================

/**
 * Determine whether an organisation needs attention for outreach.
 *
 * Returns true when BOTH conditions are met:
 * 1. Aggregated PRN acquisition is below 50%
 * 2. Less than 3 months remain until the CoC deadline (31 January 2026)
 *
 * @param {number} aggregatedPercent - Overall PRN acquisition percentage (0-100)
 * @param {Date} referenceDate - Current/reference date
 * @returns {boolean} True if organisation needs attention
 */
function needsAttention (aggregatedPercent, referenceDate) {
  var deadline = new Date('2026-01-31')
  var diffMs = deadline - referenceDate
  var monthsToDeadline = diffMs / (1000 * 60 * 60 * 24 * 30)
  return aggregatedPercent < 50 && monthsToDeadline < 3
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  getObligationStatus,
  isAutoApproveCandidate,
  getMaterialBreakdown,
  needsAttention
}
