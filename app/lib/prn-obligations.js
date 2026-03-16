// ============================================
// PRN OBLIGATION RAG CALCULATOR
// ============================================
//
// Calculates Red/Amber/Green status for PRN (Packaging Recovery Note)
// obligations based on time-weighted gap between expected and actual
// evidence acquisition progress.
//
// Exports: calculateMaterialRAG, getOrgObligations, getObligationSummary,
//          getOrgObligationsList, filterPrnOrgsForTeam
//
// ============================================

const slaConfig = require('../data/sla-config.json')
const prnData = require('../data/prn-obligations.json')
const { daysBetween } = require('./case-management')

// ============================================
// HELPERS
// ============================================

/**
 * Format a number with locale-aware thousands separators (en-GB).
 *
 * @param {number} n - Number to format
 * @returns {string} Formatted string (e.g. "1,234")
 */
function formatNumber (n) {
  return n.toLocaleString('en-GB')
}

// ============================================
// CORE RAG CALCULATION
// ============================================

/**
 * Calculate RAG status for a single material obligation.
 *
 * Uses a time-weighted gap: compares the percentage of obligation met
 * against the percentage of the obligation year elapsed. The gap between
 * these two percentages determines the RAG status.
 *
 * @param {object} materialData - { totalTonnes, prnAcceptedTonnes }
 * @param {number} recyclingTarget - Decimal target (e.g. 0.55 for 55%)
 * @param {Date} referenceDate - Current/reference date for calculation
 * @param {object} [config] - Config with obligationYear, deadline, thresholds
 * @returns {object} { status, gap, obligationTonnes, acceptedTonnes, acquiredTonnes, percentageMet }
 */
function calculateMaterialRAG (materialData, recyclingTarget, referenceDate, config) {
  if (!config) config = slaConfig.prnBased

  const obligationTonnes = Math.round(materialData.totalTonnes * recyclingTarget)
  // Use acceptedTonnes with fallback to acquiredTonnes for backward compatibility
  const acceptedTonnes = materialData.prnAcceptedTonnes || materialData.prnAcquiredTonnes || 0

  // Zero obligation edge case
  if (obligationTonnes === 0) {
    return {
      status: 'green',
      gap: 0,
      obligationTonnes: 0,
      acceptedTonnes: acceptedTonnes,
      acquiredTonnes: acceptedTonnes,
      percentageMet: 100
    }
  }

  const percentageMet = Math.min((acceptedTonnes / obligationTonnes) * 100, 100)

  // Parse deadline from config
  const obligationYear = parseInt(config.obligationYear)
  const [deadlineMonth, deadlineDay] = config.deadline.split('-').map(Number)
  const deadlineDate = new Date(obligationYear + 1, deadlineMonth - 1, deadlineDay)

  // Post-deadline override
  if (referenceDate > deadlineDate) {
    if (percentageMet >= 100) {
      return {
        status: 'green',
        gap: 0,
        obligationTonnes: obligationTonnes,
        acceptedTonnes: acceptedTonnes,
        acquiredTonnes: acceptedTonnes,
        percentageMet: 100
      }
    }
    return {
      status: 'red',
      gap: 100 - percentageMet,
      obligationTonnes: obligationTonnes,
      acceptedTonnes: acceptedTonnes,
      acquiredTonnes: acceptedTonnes,
      percentageMet: Math.round(percentageMet * 100) / 100
    }
  }

  // Time-weighted gap calculation
  const yearStart = new Date(obligationYear, 0, 1)
  const totalDays = daysBetween(yearStart, deadlineDate)
  const elapsedDays = daysBetween(yearStart, referenceDate)
  const expectedPercent = Math.min((elapsedDays / totalDays) * 100, 100)

  const gap = Math.max(expectedPercent - percentageMet, 0)

  // Classify using thresholds
  const amberThreshold = config.amberGapThreshold * 100  // 10
  const redThreshold = config.redGapThreshold * 100       // 25

  let status
  if (gap > redThreshold) {
    status = 'red'
  } else if (gap > amberThreshold) {
    status = 'amber'
  } else {
    status = 'green'
  }

  return {
    status: status,
    gap: Math.round(gap * 100) / 100,
    obligationTonnes: obligationTonnes,
    acceptedTonnes: acceptedTonnes,
    acquiredTonnes: acceptedTonnes,
    percentageMet: Math.round(percentageMet * 100) / 100
  }
}

// ============================================
// PER-ORG OBLIGATIONS
// ============================================

/**
 * Get per-material RAG obligations for a specific organisation.
 *
 * Returns enriched material objects with awaiting/accepted/outstanding tonnages
 * and formatted string versions for template display. Materials are sorted
 * alphabetically by materialLabel.
 *
 * @param {string} orgId - Organisation ID to look up
 * @param {Date} referenceDate - Current/reference date for calculation
 * @returns {object|null} Org obligations with enriched materials, or null if not found
 */
function getOrgObligations (orgId, referenceDate) {
  const org = prnData.obligations[orgId]
  if (!org) return null

  const obligationYear = org.obligationYear || slaConfig.prnBased.obligationYear
  const targets = prnData.recyclingTargets[obligationYear]
  if (!targets) return null

  const materials = []
  const packaging = org.packagingPlacedOnMarket || {}

  for (const materialKey of Object.keys(packaging)) {
    const materialInfo = packaging[materialKey]
    const recyclingTarget = targets[materialKey]
    if (recyclingTarget === undefined) continue

    const prnAcquired = (org.prnAcquired && org.prnAcquired[materialKey]) || {}
    // Read new split fields with backward-compatible fallback
    const acceptedTonnes = prnAcquired.acceptedTonnes || prnAcquired.acquiredTonnes || 0
    const awaitingTonnes = prnAcquired.awaitingTonnes || 0

    const rag = calculateMaterialRAG(
      { totalTonnes: materialInfo.totalTonnes, prnAcceptedTonnes: acceptedTonnes },
      recyclingTarget,
      referenceDate,
      slaConfig.prnBased
    )

    const outstandingTonnes = Math.max(rag.obligationTonnes - acceptedTonnes, 0)

    materials.push({
      materialKey: materialKey,
      materialLabel: materialInfo.material,
      status: rag.status,
      gap: rag.gap,
      obligationTonnes: rag.obligationTonnes,
      awaitingTonnes: awaitingTonnes,
      acceptedTonnes: acceptedTonnes,
      acquiredTonnes: acceptedTonnes,
      outstandingTonnes: outstandingTonnes,
      percentageMet: rag.percentageMet,
      obligationFormatted: formatNumber(rag.obligationTonnes),
      awaitingFormatted: formatNumber(awaitingTonnes),
      acceptedFormatted: formatNumber(acceptedTonnes),
      outstandingFormatted: formatNumber(outstandingTonnes)
    })
  }

  // Sort materials alphabetically by label
  materials.sort((a, b) => a.materialLabel.localeCompare(b.materialLabel))

  return {
    orgId: org.orgId,
    orgName: org.orgName,
    producerSize: org.producerSize,
    materials: materials
  }
}

// ============================================
// SUMMARY ACROSS ALL ORGS
// ============================================

/**
 * Get obligation summary counts across all organisations.
 * Each org is classified by its worst material status.
 *
 * @param {Date} referenceDate - Current/reference date for calculation
 * @returns {object} { red, amber, green, total }
 */
function getObligationSummary (referenceDate) {
  const counts = { red: 0, amber: 0, green: 0, total: 0 }
  const obligations = prnData.obligations || {}

  for (const orgId of Object.keys(obligations)) {
    const orgResult = getOrgObligations(orgId, referenceDate)
    if (!orgResult) continue

    counts.total++

    // Classify by worst material status
    const hasRed = orgResult.materials.some(m => m.status === 'red')
    const hasAmber = orgResult.materials.some(m => m.status === 'amber')

    if (hasRed) {
      counts.red++
    } else if (hasAmber) {
      counts.amber++
    } else {
      counts.green++
    }
  }

  return counts
}

// ============================================
// ORG LIST FOR DASHBOARD
// ============================================

/**
 * Get list of red/amber organisations with aggregated obligation data.
 * Green orgs are excluded — they don't need dashboard attention.
 *
 * @param {Date} referenceDate - Current/reference date for calculation
 * @returns {Array} Array of org objects with worstStatus, aggregatedPercent, etc.
 */
function getOrgObligationsList (referenceDate) {
  const obligations = prnData.obligations || {}
  const result = []

  for (const orgId of Object.keys(obligations)) {
    const orgResult = getOrgObligations(orgId, referenceDate)
    if (!orgResult) continue

    // Determine worst status across all materials
    const hasRed = orgResult.materials.some(m => m.status === 'red')
    const hasAmber = orgResult.materials.some(m => m.status === 'amber')

    let worstStatus
    if (hasRed) {
      worstStatus = 'red'
    } else if (hasAmber) {
      worstStatus = 'amber'
    } else {
      worstStatus = 'green'
    }

    // Skip green orgs — they don't appear in dashboard PRN section
    if (worstStatus === 'green') continue

    // Calculate aggregated percentage across all materials using acceptedTonnes
    const totalAccepted = orgResult.materials.reduce((sum, m) => sum + m.acceptedTonnes, 0)
    const totalObligation = orgResult.materials.reduce((sum, m) => sum + m.obligationTonnes, 0)
    const aggregatedPercent = totalObligation > 0
      ? Math.round((totalAccepted / totalObligation) * 100)
      : 100

    // Derive typeLabel from producerSize
    const typeLabel = orgResult.producerSize === 'compliance-scheme'
      ? 'Compliance scheme'
      : 'Direct producer'

    // Build synthetic refNumber for allocation compatibility
    const org = obligations[orgId]
    const obligationYear = org.obligationYear || slaConfig.prnBased.obligationYear || '2025'
    const refNumber = 'PRN-' + obligationYear + '-' + orgId

    result.push({
      orgId: orgId,
      orgName: orgResult.orgName,
      producerSize: orgResult.producerSize,
      typeLabel: typeLabel,
      worstStatus: worstStatus,
      aggregatedPercent: aggregatedPercent,
      materialCount: orgResult.materials.length,
      refNumber: refNumber
    })
  }

  return result
}

// ============================================
// TEAM FILTERING
// ============================================

/**
 * Filter PRN org list by team.
 *
 * @param {Array} prnOrgs - Array from getOrgObligationsList
 * @param {string|null} team - Team key or null for all
 * @returns {Array} Filtered array
 */
function filterPrnOrgsForTeam (prnOrgs, team) {
  if (!team) return prnOrgs
  if (team === 'enrolment') return []
  if (team === 'compliance-schemes') return prnOrgs.filter(o => o.producerSize === 'compliance-scheme')
  if (team === 'direct-producers') return prnOrgs.filter(o => o.producerSize !== 'compliance-scheme')
  return prnOrgs
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  calculateMaterialRAG,
  getOrgObligations,
  getObligationSummary,
  getOrgObligationsList,
  filterPrnOrgsForTeam
}
