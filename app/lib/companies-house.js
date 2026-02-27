// ============================================
// COMPANIES HOUSE API CLIENT
// ============================================
//
// Provides a clean interface for looking up company profiles and
// officers from the Companies House API. Falls back to mock data
// when no API key is configured.
//
// Features:
//   - Automatic mock mode when COMPANIES_HOUSE_API_KEY is absent
//   - In-memory caching with configurable TTL
//   - Sliding-window rate limiting (600 requests per 5 minutes)
//   - Consistent response wrapper: { success, data, error, meta }
//   - Granular error codes for all failure modes
//
// Exports: getCompanyProfile, getCompanyOfficers
//
// ============================================

require('dotenv').config()

const { getMockCompanyProfile, getMockCompanyOfficers } = require('../data/mock/companies-house-mock')

// ============================================
// CONFIGURATION
// ============================================

const API_KEY = process.env.COMPANIES_HOUSE_API_KEY || ''
const IS_MOCK_MODE = !API_KEY || API_KEY === 'your_api_key_here'
const BASE_URL = 'https://api.company-information.service.gov.uk'
const TIMEOUT_MS = 5000
const CACHE_TTL = 30 * 60 * 1000 // 30 minutes in milliseconds
const RATE_WINDOW = 5 * 60 * 1000 // 5 minutes in milliseconds
const RATE_LIMIT = 600

// ============================================
// CACHE
// ============================================

const cache = new Map()

/**
 * Retrieve a cached value if it exists and has not expired.
 *
 * @param {string} key - Cache key
 * @returns {object|null} Cached data or null
 */
function getCached (key) {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() - entry.timestamp > CACHE_TTL) {
    cache.delete(key)
    return null
  }
  return entry.data
}

/**
 * Store a value in the cache with a timestamp.
 *
 * @param {string} key - Cache key
 * @param {object} data - Data to cache
 */
function setCache (key, data) {
  cache.set(key, { data, timestamp: Date.now() })
}

// ============================================
// RATE LIMITER
// ============================================

const requestLog = []

/**
 * Check whether the rate limit has been exceeded.
 * Uses a sliding window of RATE_WINDOW milliseconds.
 *
 * @returns {boolean} True if the request is allowed, false if rate limited
 */
function checkRateLimit () {
  const now = Date.now()
  // Remove entries outside the sliding window
  while (requestLog.length > 0 && requestLog[0] <= now - RATE_WINDOW) {
    requestLog.shift()
  }
  if (requestLog.length >= RATE_LIMIT) {
    return false
  }
  requestLog.push(now)
  return true
}

// ============================================
// HELPERS
// ============================================

/**
 * Sanitise and validate a company number.
 * Trims whitespace, converts to uppercase, and checks for 8-character length.
 *
 * @param {string} input - Raw company number
 * @returns {string|null} Sanitised company number or null if invalid
 */
function sanitiseCompanyNumber (input) {
  if (!input || typeof input !== 'string') return null
  const sanitised = input.trim().toUpperCase()
  if (sanitised.length !== 8) return null
  return sanitised
}

/**
 * Build authorisation headers for the Companies House API.
 * Uses HTTP Basic Auth with the API key as username and empty password.
 *
 * @returns {object} Headers object
 */
function buildHeaders () {
  const encoded = Buffer.from(API_KEY + ':').toString('base64')
  return {
    Authorization: 'Basic ' + encoded
  }
}

/**
 * Build a consistent response wrapper.
 *
 * @param {boolean} success - Whether the request was successful
 * @param {object|null} data - Response data (null on error)
 * @param {object|null} error - Error object with code and message (null on success)
 * @param {object} meta - Metadata about the request
 * @returns {object} Wrapper object
 */
function buildWrapper (success, data, error, meta) {
  return { success, data, error, meta }
}

// ============================================
// API FETCH
// ============================================

/**
 * Make a request to the Companies House API with timeout handling.
 *
 * @param {string} endpoint - API endpoint path (e.g. /company/12345678)
 * @returns {Promise<object>} Raw JSON body or error wrapper
 */
async function fetchFromApi (endpoint) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const response = await fetch(BASE_URL + endpoint, {
      headers: buildHeaders(),
      signal: controller.signal
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      const statusCode = response.status
      if (statusCode === 404) {
        return { error: { code: 'not_found', message: 'Company not found on Companies House' } }
      }
      if (statusCode === 429) {
        return { error: { code: 'rate_limited', message: 'Companies House API rate limit exceeded — try again later' } }
      }
      if (statusCode === 401) {
        return { error: { code: 'auth_failure', message: 'Companies House API key is invalid or expired' } }
      }
      // 5xx and any other error status
      return { error: { code: 'server_error', message: 'Companies House API returned status ' + statusCode } }
    }

    const body = await response.json()
    return { data: body }
  } catch (err) {
    clearTimeout(timeoutId)

    if (err.name === 'AbortError') {
      return { error: { code: 'timeout', message: 'Companies House API request timed out after ' + TIMEOUT_MS + 'ms' } }
    }

    return { error: { code: 'server_error', message: 'Network error contacting Companies House API: ' + err.message } }
  }
}

// ============================================
// MAP RESPONSE FIELDS
// ============================================

/**
 * Map a raw Companies House profile response to a camelCase object.
 *
 * @param {object} raw - Raw API response body
 * @returns {object} Mapped profile data
 */
function mapProfileResponse (raw) {
  const addr = raw.registered_office_address || {}
  return {
    companyName: raw.company_name || '',
    companyNumber: raw.company_number || '',
    companyStatus: raw.company_status || '',
    type: raw.type || '',
    dateOfCreation: raw.date_of_creation || '',
    registeredAddress: {
      addressLine1: addr.address_line_1 || '',
      addressLine2: addr.address_line_2 || '',
      locality: addr.locality || '',
      postalCode: addr.postal_code || '',
      country: addr.country || ''
    }
  }
}

/**
 * Map a raw Companies House officers response to a camelCase object.
 * Filters out resigned officers (those with a resigned_on date).
 *
 * @param {object} raw - Raw API response body
 * @returns {object} Mapped officers data with active officers only
 */
function mapOfficersResponse (raw) {
  const allItems = raw.items || []
  const activeOfficers = allItems.filter(o => !o.resigned_on)

  return {
    officers: activeOfficers.map(o => ({
      name: o.name || '',
      role: o.officer_role || '',
      appointedOn: o.appointed_on || '',
      nationality: o.nationality || '',
      occupation: o.occupation || ''
    })),
    totalResults: raw.total_results || allItems.length,
    activeCount: activeOfficers.length
  }
}

// ============================================
// PUBLIC API
// ============================================

/**
 * Retrieve a company profile by company number.
 *
 * @param {string} companyNumber - 8-character company number
 * @returns {Promise<object>} Response wrapper { success, data, error, meta }
 */
async function getCompanyProfile (companyNumber) {
  const startTime = Date.now()
  const sanitised = sanitiseCompanyNumber(companyNumber)

  if (!sanitised) {
    return buildWrapper(false, null, {
      code: 'invalid_number',
      message: 'Company number must be 8 characters'
    }, { source: IS_MOCK_MODE ? 'mock' : 'live', cached: false, responseTime: Date.now() - startTime })
  }

  // Mock mode
  if (IS_MOCK_MODE) {
    const mockProfile = getMockCompanyProfile(sanitised)
    if (!mockProfile) {
      return buildWrapper(false, null, {
        code: 'not_found',
        message: 'Company not found'
      }, { source: 'mock', cached: false, responseTime: Date.now() - startTime })
    }
    return buildWrapper(true, mapProfileResponse(mockProfile), null, {
      source: 'mock',
      cached: false,
      responseTime: Date.now() - startTime
    })
  }

  // Live mode — check cache
  const cacheKey = 'profile:' + sanitised
  const cached = getCached(cacheKey)
  if (cached) {
    return buildWrapper(true, cached, null, {
      source: 'live',
      cached: true,
      responseTime: Date.now() - startTime
    })
  }

  // Rate limit check
  if (!checkRateLimit()) {
    return buildWrapper(false, null, {
      code: 'rate_limited',
      message: 'Internal rate limit exceeded — try again later'
    }, { source: 'live', cached: false, responseTime: Date.now() - startTime })
  }

  // Fetch from API
  const result = await fetchFromApi('/company/' + sanitised)

  if (result.error) {
    return buildWrapper(false, null, result.error, {
      source: 'live',
      cached: false,
      responseTime: Date.now() - startTime
    })
  }

  const mapped = mapProfileResponse(result.data)
  setCache(cacheKey, mapped)

  return buildWrapper(true, mapped, null, {
    source: 'live',
    cached: false,
    responseTime: Date.now() - startTime
  })
}

/**
 * Retrieve company officers by company number.
 *
 * @param {string} companyNumber - 8-character company number
 * @returns {Promise<object>} Response wrapper { success, data, error, meta }
 */
async function getCompanyOfficers (companyNumber) {
  const startTime = Date.now()
  const sanitised = sanitiseCompanyNumber(companyNumber)

  if (!sanitised) {
    return buildWrapper(false, null, {
      code: 'invalid_number',
      message: 'Company number must be 8 characters'
    }, { source: IS_MOCK_MODE ? 'mock' : 'live', cached: false, responseTime: Date.now() - startTime })
  }

  // Mock mode
  if (IS_MOCK_MODE) {
    const mockOfficers = getMockCompanyOfficers(sanitised)
    if (!mockOfficers) {
      return buildWrapper(false, null, {
        code: 'not_found',
        message: 'Company not found'
      }, { source: 'mock', cached: false, responseTime: Date.now() - startTime })
    }
    return buildWrapper(true, mapOfficersResponse(mockOfficers), null, {
      source: 'mock',
      cached: false,
      responseTime: Date.now() - startTime
    })
  }

  // Live mode — check cache
  const cacheKey = 'officers:' + sanitised
  const cached = getCached(cacheKey)
  if (cached) {
    return buildWrapper(true, cached, null, {
      source: 'live',
      cached: true,
      responseTime: Date.now() - startTime
    })
  }

  // Rate limit check
  if (!checkRateLimit()) {
    return buildWrapper(false, null, {
      code: 'rate_limited',
      message: 'Internal rate limit exceeded — try again later'
    }, { source: 'live', cached: false, responseTime: Date.now() - startTime })
  }

  // Fetch from API
  const result = await fetchFromApi('/company/' + sanitised + '/officers')

  if (result.error) {
    return buildWrapper(false, null, result.error, {
      source: 'live',
      cached: false,
      responseTime: Date.now() - startTime
    })
  }

  const mapped = mapOfficersResponse(result.data)
  setCache(cacheKey, mapped)

  return buildWrapper(true, mapped, null, {
    source: 'live',
    cached: false,
    responseTime: Date.now() - startTime
  })
}

module.exports = {
  getCompanyProfile,
  getCompanyOfficers
}
