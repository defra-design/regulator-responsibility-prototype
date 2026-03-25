// ============================================
// ROUTE UTILITIES
// ============================================
// Common helper functions used across all route modules
// ============================================

/**
 * Helper function to extract version from request URL
 * Falls back to extracting from baseUrl or returns null if not found
 * @param {object} req - Express request object
 * @returns {string|null} Version string (e.g., "v1", "baseline") or null if not found
 */
function getVersion(req) {
  if (req.baseUrl) {
    const pathParts = req.baseUrl.split('/').filter(part => part);
    if (pathParts.length > 0) {
      return pathParts[0];
    }
  }
  // Fallback: try to extract from path if baseUrl not available
  if (req.path) {
    const pathParts = req.path.split('/').filter(part => part);
    if (pathParts.length > 0) {
      // List of valid version identifiers
      const validVersions = ['baseline', 'v1', 'v2', 'v3', 'v4', 'v5'];
      if (validVersions.includes(pathParts[0])) {
        return pathParts[0];
      }
    }
  }
  return null;
}

/**
 * Normalise a session data value to an array.
 * GOV.UK Prototype Kit stores single checkbox selections as a string
 * and multiple selections as an array. This ensures consistent array handling.
 *
 * @param {*} value - Session data value (string, array, or undefined)
 * @returns {Array} Normalised array
 */
function normaliseToArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

module.exports = {
  getVersion,
  normaliseToArray
};
