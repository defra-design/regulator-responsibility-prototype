// ============================================
// ORGANISATION TYPE CLASSIFICATION
// ============================================
//
// Canonical org type classification used across the codebase.
// Replaces 5+ different inline patterns for checking org type.
//
// Data sources use different fields and formats:
// - submissions.json: type is an ARRAY (e.g., ["compliance-scheme"])
// - certificates.json: type is a STRING (e.g., "compliance-scheme")
// - prn-obligations.json: producerSize is a STRING (e.g., "compliance-scheme")
//
// This module normalises all three into a consistent { key, label } result.
//
// ============================================

/**
 * Org type constants.
 */
var ORG_TYPES = {
  COMPLIANCE_SCHEME: 'compliance-scheme',
  DIRECT_PRODUCER: 'direct-producer',
  LARGE_PRODUCER: 'large-producer',
  SMALL_PRODUCER: 'small-producer'
}

/**
 * Org type labels for display.
 */
var ORG_TYPE_LABELS = {
  'compliance-scheme': 'Compliance scheme',
  'direct-producer': 'Direct producer',
  'large-producer': 'Large producer',
  'small-producer': 'Small producer'
}

/**
 * Classify an organisation's type from any data source.
 *
 * Handles the three field patterns used across the codebase:
 * - submission.type (array): ["compliance-scheme"], ["large-producer", "producer"]
 * - cert.type (string): "compliance-scheme", "direct-producer"
 * - org.producerSize (string): "compliance-scheme", "large", "small"
 *
 * @param {object} record - Any record with type, producerSize, or typeLabel fields
 * @returns {{ key: string, label: string }} Canonical org type
 */
function classifyOrgType (record) {
  if (!record) return { key: 'direct-producer', label: 'Direct producer' }

  // Check array-based type field (submissions.json)
  if (Array.isArray(record.type)) {
    if (record.type.indexOf('compliance-scheme') !== -1) {
      return { key: 'compliance-scheme', label: 'Compliance scheme' }
    }
    return { key: 'direct-producer', label: 'Direct producer' }
  }

  // Check string-based type field (certificates.json)
  if (typeof record.type === 'string') {
    if (record.type === 'compliance-scheme') {
      return { key: 'compliance-scheme', label: 'Compliance scheme' }
    }
    return { key: 'direct-producer', label: 'Direct producer' }
  }

  // Check producerSize field (prn-obligations.json)
  if (record.producerSize) {
    if (record.producerSize === 'compliance-scheme') {
      return { key: 'compliance-scheme', label: 'Compliance scheme' }
    }
    return { key: 'direct-producer', label: 'Direct producer' }
  }

  // Fallback to typeLabel if present
  if (record.typeLabel) {
    if (record.typeLabel.indexOf('Compliance') === 0) {
      return { key: 'compliance-scheme', label: 'Compliance scheme' }
    }
    return { key: 'direct-producer', label: record.typeLabel }
  }

  return { key: 'direct-producer', label: 'Direct producer' }
}

/**
 * Check if a record is a compliance scheme.
 *
 * @param {object} record - Any record with type, producerSize, or typeLabel fields
 * @returns {boolean}
 */
function isComplianceScheme (record) {
  return classifyOrgType(record).key === 'compliance-scheme'
}

module.exports = {
  ORG_TYPES,
  ORG_TYPE_LABELS,
  classifyOrgType,
  isComplianceScheme
}
