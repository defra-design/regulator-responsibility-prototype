// ============================================
// COMPANIES HOUSE API CLIENT - UNIT TESTS
// ============================================
//
// Covers all four CHAPI requirements:
//   CHAPI-01: getCompanyProfile returns structured company data
//   CHAPI-02: getCompanyOfficers returns active officers only
//   CHAPI-03: Mock mode works without API key
//   CHAPI-04: Error handling for all failure modes
//
// ============================================

// ============================================
// MOCK MODE TESTS (no API key)
// ============================================

describe('Mock mode (no API key)', () => {
  let getCompanyProfile, getCompanyOfficers

  beforeAll(() => {
    // Ensure no API key is set for mock mode tests
    process.env.COMPANIES_HOUSE_API_KEY = ''
    jest.resetModules()
    const ch = require('../../app/lib/companies-house')
    getCompanyProfile = ch.getCompanyProfile
    getCompanyOfficers = ch.getCompanyOfficers
  })

  test('getCompanyProfile returns profile data for a known company number (CHAPI-01)', async () => {
    const result = await getCompanyProfile('02837918')
    expect(result.success).toBe(true)
    expect(result.data).toBeDefined()
    expect(result.data.companyName).toBe('ALUMINIUM PACKAGING RECYCLING ORGANISATION')
    expect(result.data.companyNumber).toBe('02837918')
    expect(result.data.companyStatus).toBe('active')
    expect(result.data.registeredAddress).toBeDefined()
    expect(result.data.registeredAddress.postalCode).toBe('B61 7AZ')
  })

  test('getCompanyProfile returns not_found for unknown company number (CHAPI-04)', async () => {
    const result = await getCompanyProfile('00000000')
    expect(result.success).toBe(false)
    expect(result.error).toBeDefined()
    expect(result.error.code).toBe('not_found')
    expect(result.data).toBeNull()
  })

  test('getCompanyOfficers returns active officers for a known company (CHAPI-02)', async () => {
    const result = await getCompanyOfficers('02837918')
    expect(result.success).toBe(true)
    expect(result.data.officers).toBeDefined()
    expect(Array.isArray(result.data.officers)).toBe(true)
    // Aluminium Packaging has 10 current officers in app/data/companies-house.json (fetched 16 Dec 2026)
    expect(result.data.officers.length).toBe(10)
    expect(result.data.activeCount).toBe(10)
  })

  test('getCompanyOfficers returns not_found for unknown company (CHAPI-04)', async () => {
    const result = await getCompanyOfficers('00000000')
    expect(result.success).toBe(false)
    expect(result.error.code).toBe('not_found')
  })

  test('response meta.source is "mock" (CHAPI-03)', async () => {
    const profileResult = await getCompanyProfile('02837918')
    expect(profileResult.meta.source).toBe('mock')

    const officersResult = await getCompanyOfficers('02837918')
    expect(officersResult.meta.source).toBe('mock')
  })

  test('response wrapper has consistent shape (success, data, error, meta)', async () => {
    const successResult = await getCompanyProfile('02837918')
    expect(successResult).toHaveProperty('success')
    expect(successResult).toHaveProperty('data')
    expect(successResult).toHaveProperty('error')
    expect(successResult).toHaveProperty('meta')
    expect(successResult.error).toBeNull()

    const failResult = await getCompanyProfile('00000000')
    expect(failResult).toHaveProperty('success')
    expect(failResult).toHaveProperty('data')
    expect(failResult).toHaveProperty('error')
    expect(failResult).toHaveProperty('meta')
    expect(failResult.data).toBeNull()
  })

  test('officer names are in "SURNAME, Forename" format', async () => {
    const result = await getCompanyOfficers('02837918')
    // Officers that are companies (corporate-*) have no forename.
    for (const officer of result.data.officers.filter(o => !o.role.startsWith('corporate'))) {
      expect(officer.name).toMatch(/^[A-Z][A-Z' -]*, [A-Z]/)
    }
  })

  test('company names are in ALL CAPS format', async () => {
    const result = await getCompanyProfile('02837918')
    expect(result.data.companyName).toBe(result.data.companyName.toUpperCase())
  })

  test('dissolved company returns correct status', async () => {
    const result = await getCompanyProfile('SC589172')
    expect(result.success).toBe(true)
    expect(result.data.companyStatus).toBe('dissolved')
  })
})

// ============================================
// COMPANY NUMBER SANITISATION TESTS
// ============================================

describe('Company number sanitisation', () => {
  let getCompanyProfile

  beforeAll(() => {
    process.env.COMPANIES_HOUSE_API_KEY = ''
    jest.resetModules()
    const ch = require('../../app/lib/companies-house')
    getCompanyProfile = ch.getCompanyProfile
  })

  test('trims whitespace from company number', async () => {
    const result = await getCompanyProfile('  02837918  ')
    expect(result.success).toBe(true)
    expect(result.data.companyName).toBe('ALUMINIUM PACKAGING RECYCLING ORGANISATION')
  })

  test('converts lowercase to uppercase', async () => {
    // Scottish company number with lowercase prefix
    const result = await getCompanyProfile('sc228941')
    expect(result.success).toBe(true)
    expect(result.data.companyName).toBe('FORTH VALLEY RECYCLING & PACKAGING LTD.')
  })

  test('rejects numbers that are not 8 characters after sanitisation', async () => {
    const tooShort = await getCompanyProfile('12345')
    expect(tooShort.success).toBe(false)
    expect(tooShort.error.code).toBe('invalid_number')

    const tooLong = await getCompanyProfile('123456789')
    expect(tooLong.success).toBe(false)
    expect(tooLong.error.code).toBe('invalid_number')
  })

  test('rejects null and empty inputs', async () => {
    const nullResult = await getCompanyProfile(null)
    expect(nullResult.success).toBe(false)
    expect(nullResult.error.code).toBe('invalid_number')

    const emptyResult = await getCompanyProfile('')
    expect(emptyResult.success).toBe(false)
    expect(emptyResult.error.code).toBe('invalid_number')
  })
})

// ============================================
// LIVE MODE TESTS (with mocked fetch)
// ============================================

describe('Live mode (with API key)', () => {
  let getCompanyProfile, getCompanyOfficers
  const originalFetch = global.fetch

  beforeEach(() => {
    jest.resetModules()
    process.env.COMPANIES_HOUSE_API_KEY = 'test-api-key-12345'
    global.fetch = jest.fn()
    const ch = require('../../app/lib/companies-house')
    getCompanyProfile = ch.getCompanyProfile
    getCompanyOfficers = ch.getCompanyOfficers
  })

  afterEach(() => {
    process.env.COMPANIES_HOUSE_API_KEY = ''
    global.fetch = originalFetch
  })

  function mockFetchResponse (status, body) {
    return Promise.resolve({
      ok: status >= 200 && status < 300,
      status: status,
      json: () => Promise.resolve(body)
    })
  }

  test('successful company profile fetch parses response correctly (CHAPI-01)', async () => {
    global.fetch.mockReturnValue(mockFetchResponse(200, {
      company_name: 'TEST COMPANY LTD',
      company_number: '12345678',
      company_status: 'active',
      type: 'ltd',
      date_of_creation: '2020-01-01',
      registered_office_address: {
        address_line_1: '1 Test Street',
        locality: 'London',
        postal_code: 'EC1A 1BB',
        country: 'England'
      }
    }))

    const result = await getCompanyProfile('12345678')
    expect(result.success).toBe(true)
    expect(result.data.companyName).toBe('TEST COMPANY LTD')
    expect(result.data.companyNumber).toBe('12345678')
    expect(result.data.companyStatus).toBe('active')
    expect(result.data.registeredAddress.postalCode).toBe('EC1A 1BB')
    expect(result.meta.source).toBe('live')
    expect(result.meta.cached).toBe(false)
  })

  test('successful officers fetch filters resigned officers (CHAPI-02)', async () => {
    global.fetch.mockReturnValue(mockFetchResponse(200, {
      items: [
        { name: 'SMITH, John', officer_role: 'director', appointed_on: '2020-01-01' },
        { name: 'JONES, Mary', officer_role: 'secretary', appointed_on: '2020-01-01', resigned_on: '2023-06-15' },
        { name: 'BROWN, David', officer_role: 'director', appointed_on: '2021-03-10' }
      ],
      total_results: 3
    }))

    const result = await getCompanyOfficers('12345678')
    expect(result.success).toBe(true)
    expect(result.data.officers.length).toBe(2)
    expect(result.data.activeCount).toBe(2)
    expect(result.data.officers.map(o => o.name)).toEqual(['SMITH, John', 'BROWN, David'])
  })

  test('404 response returns not_found error (CHAPI-04)', async () => {
    global.fetch.mockReturnValue(mockFetchResponse(404, {}))

    const result = await getCompanyProfile('00000001')
    expect(result.success).toBe(false)
    expect(result.error.code).toBe('not_found')
    expect(result.meta.source).toBe('live')
  })

  test('429 response returns rate_limited error (CHAPI-04)', async () => {
    global.fetch.mockReturnValue(mockFetchResponse(429, {}))

    const result = await getCompanyProfile('12345678')
    expect(result.success).toBe(false)
    expect(result.error.code).toBe('rate_limited')
  })

  test('401 response returns auth_failure error (CHAPI-04)', async () => {
    global.fetch.mockReturnValue(mockFetchResponse(401, {}))

    const result = await getCompanyProfile('12345678')
    expect(result.success).toBe(false)
    expect(result.error.code).toBe('auth_failure')
  })

  test('500 response returns server_error error (CHAPI-04)', async () => {
    global.fetch.mockReturnValue(mockFetchResponse(500, {}))

    const result = await getCompanyProfile('12345678')
    expect(result.success).toBe(false)
    expect(result.error.code).toBe('server_error')
  })

  test('fetch timeout (AbortError) returns timeout error (CHAPI-04)', async () => {
    const abortError = new Error('The operation was aborted')
    abortError.name = 'AbortError'
    global.fetch.mockReturnValue(Promise.reject(abortError))

    const result = await getCompanyProfile('12345678')
    expect(result.success).toBe(false)
    expect(result.error.code).toBe('timeout')
  })

  test('network error returns server_error error (CHAPI-04)', async () => {
    global.fetch.mockReturnValue(Promise.reject(new Error('fetch failed')))

    const result = await getCompanyProfile('12345678')
    expect(result.success).toBe(false)
    expect(result.error.code).toBe('server_error')
  })
})

// ============================================
// CACHING TESTS
// ============================================

describe('Caching', () => {
  const originalFetch = global.fetch

  afterEach(() => {
    process.env.COMPANIES_HOUSE_API_KEY = ''
    global.fetch = originalFetch
  })

  test('second call for same company number returns cached result with meta.cached = true', async () => {
    jest.resetModules()
    process.env.COMPANIES_HOUSE_API_KEY = 'test-api-key-cache'
    global.fetch = jest.fn().mockReturnValue(Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve({
        company_name: 'CACHED CO LTD',
        company_number: '11111111',
        company_status: 'active',
        type: 'ltd',
        date_of_creation: '2020-01-01',
        registered_office_address: {}
      })
    }))

    const ch = require('../../app/lib/companies-house')

    const firstResult = await ch.getCompanyProfile('11111111')
    expect(firstResult.success).toBe(true)
    expect(firstResult.meta.cached).toBe(false)
    expect(global.fetch).toHaveBeenCalledTimes(1)

    const secondResult = await ch.getCompanyProfile('11111111')
    expect(secondResult.success).toBe(true)
    expect(secondResult.meta.cached).toBe(true)
    // fetch should NOT be called again
    expect(global.fetch).toHaveBeenCalledTimes(1)
  })

  test('mock mode does not use cache', async () => {
    jest.resetModules()
    process.env.COMPANIES_HOUSE_API_KEY = ''
    const ch = require('../../app/lib/companies-house')

    const firstResult = await ch.getCompanyProfile('02837918')
    expect(firstResult.meta.cached).toBe(false)

    const secondResult = await ch.getCompanyProfile('02837918')
    expect(secondResult.meta.cached).toBe(false)
  })
})

// ============================================
// RATE LIMITING TESTS
// ============================================

describe('Rate limiting', () => {
  const originalFetch = global.fetch

  afterEach(() => {
    process.env.COMPANIES_HOUSE_API_KEY = ''
    global.fetch = originalFetch
  })

  test('returns rate_limited error when internal limit is exceeded', async () => {
    jest.resetModules()
    process.env.COMPANIES_HOUSE_API_KEY = 'test-api-key-rate'

    // Mock fetch to always succeed — we just need to fill the rate limit log
    global.fetch = jest.fn().mockReturnValue(Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve({
        company_name: 'RATE TEST LTD',
        company_number: '22222222',
        company_status: 'active',
        type: 'ltd',
        date_of_creation: '2020-01-01',
        registered_office_address: {}
      })
    }))

    const ch = require('../../app/lib/companies-house')

    // Make 600 requests (each with unique company number to avoid cache)
    // The rate limiter adds to the log on each check that passes
    const results = []
    for (let i = 0; i < 601; i++) {
      const num = String(30000000 + i).padStart(8, '0')
      results.push(ch.getCompanyProfile(num))
    }

    const all = await Promise.all(results)
    const rateLimited = all.filter(r => r.error && r.error.code === 'rate_limited')
    expect(rateLimited.length).toBeGreaterThan(0)
  })
})
