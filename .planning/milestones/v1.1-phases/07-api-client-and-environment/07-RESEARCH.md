# Phase 7: API Client and Environment - Research

**Researched:** 2026-02-27
**Domain:** Companies House REST API client, environment configuration, error handling
**Confidence:** HIGH

## Summary

Phase 7 requires building a Companies House API client module that fetches company profiles and officer lists by company registration number. The Companies House Public Data API is a straightforward REST API using HTTP Basic Authentication (API key as username, no password) at `https://api.company-information.service.gov.uk`. The project runs Node.js v20 which has native `fetch`, eliminating the need for `node-fetch` or `axios`.

The key architectural decisions are already locked: automatic mock mode when no API key is present (returning realistic data matching submissions.json), structured error objects with granular error types, in-memory caching with TTL, and basic rate-limit throttling. The client module lives in `app/lib/` following the existing pattern (see `case-management.js`, `rbac.js`, `allocation.js`).

**Primary recommendation:** Use native `fetch` with `dotenv` for env loading, build a single `companies-house.js` module in `app/lib/` that exports `getCompanyProfile(companyNumber)` and `getCompanyOfficers(companyNumber)`, each returning a consistent `{ success, data, error, meta }` wrapper.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- When no API key is configured, return realistic mock data that corresponds to companies already in submissions.json — so the full validation flow looks convincing end-to-end
- When API key IS configured but a live call fails (timeout, 500, etc.), return a structured error — do NOT fall back to mock data. The regulator should know the check didn't actually happen
- No force-mock toggle needed. Mock mode activates automatically when no API key is present, live mode when one is
- Prototype should start without errors when no API key is present
- In-memory cache for live API responses, keyed by company number; mock data bypasses cache
- Basic rate-limit throttle to stay within Companies House limits (600 requests per 5 minutes)
- Require exact 8-character format — no auto-padding of shorter numbers
- Basic sanitisation: strip whitespace and convert to uppercase before API call
- Current submissions.json data uses all-numeric company numbers (English/Welsh format)
- Granular error types: `not_found`, `timeout`, `rate_limited`, `auth_failure`, `server_error`
- `not_found` is a distinct result type, separate from errors
- Consistent wrapper object: `{ success: true/false, data: {...}, error: {...} }`
- Error objects include code and user-friendly message

### Claude's Discretion
- Cache TTL duration (something sensible for a review session)
- Whether to include response metadata (cached, responseTime, source) in the wrapper
- Rate-limit throttle implementation approach
- Mock data structure and specific officer names/roles

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| CHAPI-01 | System can look up a company profile from Companies House using the company registration number | Companies House API `GET /company/{companyNumber}` endpoint returns `company_name`, `company_status`, `registered_office_address`, `type`, `date_of_creation`. Native `fetch` with Basic Auth. |
| CHAPI-02 | System can fetch the list of current officers for a company from Companies House | Companies House API `GET /company/{companyNumber}/officers` endpoint returns paginated `items` array with `name`, `officer_role`, `appointed_on`, `resigned_on`. Filter to active officers (no `resigned_on`). |
| CHAPI-03 | API key is managed via environment variable and never committed to the repository | `.env` already in `.gitignore`. Use `dotenv` package to load `COMPANIES_HOUSE_API_KEY`. Provide `example.env` (also already exempted from gitignore). |
| CHAPI-04 | System handles API errors gracefully without breaking the workflow | Structured wrapper with granular error types (`not_found`, `timeout`, `rate_limited`, `auth_failure`, `server_error`). Mock fallback when no key configured. Try/catch around all fetch calls with `AbortController` timeout. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Native `fetch` | Built-in (Node 20) | HTTP requests to Companies House API | Zero dependencies; stable in Node 20 LTS; project already on Node v20.19.5 |
| `dotenv` | ^16.4.x | Load `.env` file into `process.env` | Industry standard for env management; zero dependencies; GOV.UK Prototype Kit cannot use `--env-file` flag since it has its own start command |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Jest | ^30.2.0 | Unit testing | Already installed as devDependency; test the client module |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Native `fetch` | `axios` | Axios has nicer error handling and interceptors, but adds a dependency for no real benefit in this simple use case |
| `dotenv` | Node 20 `--env-file` | The Prototype Kit runs via `govuk-prototype-kit dev` — can't inject Node flags without modifying the kit's start command |
| In-memory cache | `node-cache` | `node-cache` adds TTL management for free, but a simple Map + timestamp is sufficient for a prototype with 2 endpoints |

**Installation:**
```bash
npm install dotenv
```

## Architecture Patterns

### Recommended Project Structure
```
app/
├── lib/
│   └── companies-house.js     # API client module (main deliverable)
├── data/
│   └── mock/
│       └── companies-house-mock.js  # Mock data for keyless mode
├── ...existing files...
.env                            # API key (gitignored)
example.env                     # Template showing required vars
```

### Pattern 1: Consistent Response Wrapper
**What:** Every function returns the same shape regardless of success/failure/mock.
**When to use:** Always — consumers (Phase 8, Phase 9) never need to handle different shapes.
**Example:**
```javascript
// Success response
{
  success: true,
  data: {
    companyName: 'ACME RECYCLING LTD',
    companyNumber: '12345678',
    companyStatus: 'active',
    registeredAddress: { ... }
  },
  error: null,
  meta: { source: 'live', cached: false, responseTime: 234 }
}

// Not-found response (distinct from error)
{
  success: false,
  data: null,
  error: { code: 'not_found', message: 'Company 99999999 not found on Companies House' },
  meta: { source: 'live', cached: false, responseTime: 156 }
}

// Error response
{
  success: false,
  data: null,
  error: { code: 'timeout', message: 'Companies House did not respond in time. Try again shortly.' },
  meta: { source: 'live', cached: false, responseTime: 5000 }
}

// Mock response
{
  success: true,
  data: { ... },
  error: null,
  meta: { source: 'mock', cached: false, responseTime: 0 }
}
```

### Pattern 2: Companies House Basic Auth
**What:** API key sent as HTTP Basic Auth username with empty password.
**When to use:** Every live API request.
**Example:**
```javascript
// Source: https://developer-specs.company-information.service.gov.uk/guides/authorisation
const apiKey = process.env.COMPANIES_HOUSE_API_KEY
const headers = {
  'Authorization': 'Basic ' + Buffer.from(apiKey + ':').toString('base64')
}

const response = await fetch(
  `https://api.company-information.service.gov.uk/company/${companyNumber}`,
  { headers }
)
```

### Pattern 3: AbortController for Timeouts
**What:** Native timeout mechanism for `fetch` using `AbortController`.
**When to use:** Every live API request to prevent hanging.
**Example:**
```javascript
const controller = new AbortController()
const timeoutId = setTimeout(() => controller.abort(), 5000) // 5s timeout

try {
  const response = await fetch(url, {
    headers,
    signal: controller.signal
  })
  clearTimeout(timeoutId)
  // ... handle response
} catch (err) {
  clearTimeout(timeoutId)
  if (err.name === 'AbortError') {
    return { success: false, data: null, error: { code: 'timeout', message: '...' } }
  }
  throw err
}
```

### Pattern 4: Simple In-Memory Cache with TTL
**What:** Map keyed by company number with timestamp-based expiry.
**When to use:** Live API responses only (mock bypasses cache).
**Recommendation:** 30-minute TTL — long enough for a review session, short enough to reflect real changes.
**Example:**
```javascript
const cache = new Map()
const CACHE_TTL = 30 * 60 * 1000 // 30 minutes

function getCached (key) {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() - entry.timestamp > CACHE_TTL) {
    cache.delete(key)
    return null
  }
  return entry.data
}

function setCache (key, data) {
  cache.set(key, { data, timestamp: Date.now() })
}
```

### Pattern 5: Simple Rate-Limit Throttle
**What:** Token bucket or sliding window counter to prevent exceeding 600 requests per 5 minutes.
**Recommendation:** Sliding window counter — simplest to implement, good enough for a prototype. Track request timestamps in an array, prune entries older than 5 minutes before each request, reject if count >= 600.
**Example:**
```javascript
const requestLog = []
const RATE_WINDOW = 5 * 60 * 1000 // 5 minutes
const RATE_LIMIT = 600

function checkRateLimit () {
  const now = Date.now()
  // Prune old entries
  while (requestLog.length > 0 && requestLog[0] < now - RATE_WINDOW) {
    requestLog.shift()
  }
  if (requestLog.length >= RATE_LIMIT) {
    return false
  }
  requestLog.push(now)
  return true
}
```

### Pattern 6: Module Pattern Matching Existing Codebase
**What:** Follow the same structure as `app/lib/case-management.js` — CommonJS `require`/`module.exports`, JSDoc comments, clear section separators.
**When to use:** Always — consistency with existing codebase is essential.
**Example:**
```javascript
// ============================================
// COMPANIES HOUSE API CLIENT
// ============================================
//
// Fetches company profiles and officer lists from the
// Companies House Public Data API. Falls back to mock
// data when no API key is configured.
//
// Exports: getCompanyProfile(companyNumber), getCompanyOfficers(companyNumber)
//
// ============================================

require('dotenv').config()

// ... implementation ...

module.exports = {
  getCompanyProfile,
  getCompanyOfficers
}
```

### Anti-Patterns to Avoid
- **Async in CommonJS `module.exports` top level:** Don't make the module itself async. Keep exports synchronous — the individual functions are async.
- **Calling `dotenv.config()` in multiple places:** Call it once at the top of the client module. Or better: call it in the main routes file that imports the client.
- **Mixing mock and live logic inline:** Separate mock data into its own file. The main module checks once whether it's in mock mode and delegates.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| HTTP requests | Custom XMLHttpRequest wrapper | Native `fetch` | Built into Node 20, handles all needed features |
| Environment loading | Manual `.env` file parsing | `dotenv` package | Handles quoting, multiline, comments, edge cases |
| Base64 encoding | Custom encoding | `Buffer.from().toString('base64')` | Built into Node.js, correct handling of encoding |

**Key insight:** The Companies House API is simple REST — two GET endpoints, Basic Auth, JSON responses. No need for an SDK or complex HTTP abstraction.

## Common Pitfalls

### Pitfall 1: Companies House Name Format
**What goes wrong:** Officer names come back as "SURNAME, Forename Middlename" (all-caps surname, comma-separated). Company names come back in ALL CAPS.
**Why it happens:** Companies House stores names in a specific legal format that differs from how submissions store them.
**How to avoid:** Phase 7 should return the raw data as-is. Name normalisation is Phase 8's responsibility (CHVAL-01). But the mock data should use this same format for realism.
**Warning signs:** Mock data using "Forename Surname" format — this won't match real API behaviour.

### Pitfall 2: Empty Password in Basic Auth
**What goes wrong:** Forgetting the trailing colon when encoding the API key for Basic Auth.
**Why it happens:** Basic Auth expects `username:password`. Companies House uses API key as username with empty password, so it must be `apiKey:` (with the colon).
**How to avoid:** Always append `:` before base64-encoding: `Buffer.from(apiKey + ':').toString('base64')`.
**Warning signs:** Getting 401 responses from the API.

### Pitfall 3: Company Number Padding
**What goes wrong:** Current `orgId` values in submissions.json are 6-digit numbers like "123456". Real Companies House company numbers are exactly 8 characters (e.g., "12345678", "SC123456").
**Why it happens:** The existing prototype data wasn't designed for Companies House integration.
**How to avoid:** submissions.json needs a new `companyNumber` field with valid 8-character numbers. The existing `orgId` stays as-is (it's the internal reference). Mock data keys off `companyNumber`.
**Warning signs:** API returning 404 for all lookups because company numbers are wrong format.

### Pitfall 4: Calling dotenv.config() Too Late
**What goes wrong:** `process.env.COMPANIES_HOUSE_API_KEY` is `undefined` even when `.env` file exists.
**Why it happens:** `dotenv.config()` must be called before any code reads `process.env`.
**How to avoid:** Call `require('dotenv').config()` at the very top of the client module, or in the main entry point before requiring the client.
**Warning signs:** Module always entering mock mode even when `.env` file is present.

### Pitfall 5: Officers Endpoint Pagination
**What goes wrong:** Only getting the first page of officers (default 35 items per page).
**Why it happens:** Companies House paginates officer lists. Large companies may have many officers.
**How to avoid:** For a prototype, the first page is almost certainly sufficient — most companies have fewer than 35 current officers. But check `total_results` vs `items.length` and log a warning if there are more.
**Warning signs:** Missing officers for very large companies.

### Pitfall 6: Including Resigned Officers
**What goes wrong:** Matching against resigned officers who are no longer active.
**Why it happens:** The officers endpoint returns both current and resigned officers by default.
**How to avoid:** Filter the response to only include officers where `resigned_on` is absent/null. The API does not have a query parameter to filter by active status — filtering must happen client-side.
**Warning signs:** Phase 8 matching against people who left the company years ago.

## Code Examples

### Complete Company Profile Fetch
```javascript
// Source: https://developer-specs.company-information.service.gov.uk/companies-house-public-data-api/resources/companyprofile
async function fetchCompanyProfile (companyNumber) {
  const apiKey = process.env.COMPANIES_HOUSE_API_KEY
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 5000)
  const startTime = Date.now()

  try {
    const response = await fetch(
      `https://api.company-information.service.gov.uk/company/${companyNumber}`,
      {
        headers: {
          'Authorization': 'Basic ' + Buffer.from(apiKey + ':').toString('base64')
        },
        signal: controller.signal
      }
    )
    clearTimeout(timeoutId)
    const responseTime = Date.now() - startTime

    if (response.status === 404) {
      return {
        success: false,
        data: null,
        error: { code: 'not_found', message: 'Company ' + companyNumber + ' not found on Companies House' },
        meta: { source: 'live', cached: false, responseTime }
      }
    }

    if (response.status === 429) {
      return {
        success: false,
        data: null,
        error: { code: 'rate_limited', message: 'Companies House is temporarily busy. Try again shortly.' },
        meta: { source: 'live', cached: false, responseTime }
      }
    }

    if (response.status === 401) {
      return {
        success: false,
        data: null,
        error: { code: 'auth_failure', message: 'Companies House API key is invalid or expired.' },
        meta: { source: 'live', cached: false, responseTime }
      }
    }

    if (!response.ok) {
      return {
        success: false,
        data: null,
        error: { code: 'server_error', message: 'Companies House returned an error. Try again later.' },
        meta: { source: 'live', cached: false, responseTime }
      }
    }

    const body = await response.json()
    const data = {
      companyName: body.company_name,
      companyNumber: body.company_number,
      companyStatus: body.company_status,
      type: body.type,
      dateOfCreation: body.date_of_creation,
      registeredAddress: body.registered_office_address || null
    }

    return {
      success: true,
      data,
      error: null,
      meta: { source: 'live', cached: false, responseTime }
    }
  } catch (err) {
    clearTimeout(timeoutId)
    if (err.name === 'AbortError') {
      return {
        success: false,
        data: null,
        error: { code: 'timeout', message: 'Companies House did not respond in time. Try again shortly.' },
        meta: { source: 'live', cached: false, responseTime: Date.now() - startTime }
      }
    }
    return {
      success: false,
      data: null,
      error: { code: 'server_error', message: 'Could not connect to Companies House. Try again later.' },
      meta: { source: 'live', cached: false, responseTime: Date.now() - startTime }
    }
  }
}
```

### Officers Fetch with Active Filtering
```javascript
// Source: https://developer-specs.company-information.service.gov.uk/companies-house-public-data-api/resources/officerlist
async function fetchCompanyOfficers (companyNumber) {
  // ... same auth/timeout pattern as above ...
  const body = await response.json()

  // Filter to active officers only
  const activeOfficers = (body.items || [])
    .filter(officer => !officer.resigned_on)
    .map(officer => ({
      name: officer.name,              // Format: "SURNAME, Forename"
      role: officer.officer_role,       // e.g., "director", "secretary"
      appointedOn: officer.appointed_on,
      nationality: officer.nationality || null,
      occupation: officer.occupation || null
    }))

  return {
    success: true,
    data: {
      companyNumber,
      totalResults: body.total_results,
      activeCount: body.active_count,
      officers: activeOfficers
    },
    error: null,
    meta: { source: 'live', cached: false, responseTime }
  }
}
```

### Mock Data Structure
```javascript
// Mock data keyed by company number, matching submissions.json organisations
const mockCompanies = {
  '12345678': {
    profile: {
      companyName: 'ACME RECYCLING LTD',
      companyNumber: '12345678',
      companyStatus: 'active',
      type: 'ltd',
      dateOfCreation: '2015-03-12',
      registeredAddress: {
        address_line_1: '14 Greenfield Business Park',
        locality: 'Manchester',
        postal_code: 'M1 4BT',
        country: 'United Kingdom'
      }
    },
    officers: [
      {
        name: 'KING, Graham',           // Matches submissions.json person
        role: 'director',
        appointedOn: '2015-03-12',
        nationality: 'British',
        occupation: 'Company Director'
      },
      {
        name: 'EDWARDS, Rachel',        // Matches submissions.json person
        role: 'secretary',
        appointedOn: '2018-06-01',
        nationality: 'British',
        occupation: 'Company Secretary'
      }
    ]
  }
  // ... more companies matching other orgs in submissions.json
}
```

### dotenv Setup
```javascript
// At the top of companies-house.js (or main entry point)
require('dotenv').config()

// Check mode
const API_KEY = process.env.COMPANIES_HOUSE_API_KEY
const IS_MOCK_MODE = !API_KEY

// example.env contents:
// COMPANIES_HOUSE_API_KEY=your_api_key_here
```

## Companies House API Reference

### Endpoints Used

| Endpoint | Method | URL | Auth | Response |
|----------|--------|-----|------|----------|
| Company Profile | GET | `/company/{companyNumber}` | Basic Auth | JSON with `company_name`, `company_status`, `registered_office_address`, etc. |
| Company Officers | GET | `/company/{companyNumber}/officers` | Basic Auth | JSON with paginated `items` array of officer objects |

**Base URL:** `https://api.company-information.service.gov.uk`

### Authentication
- HTTP Basic Auth: API key as username, empty password
- Header: `Authorization: Basic {base64(apiKey + ':')}`
- TLS required (HTTPS only)

### Rate Limits
- 600 requests per 5-minute rolling window
- Exceeding returns HTTP 429
- Limit resets at end of each 5-minute window
- Persistent abuse may result in ban without notice

### Key Response Fields — Company Profile
| Field | Type | Notes |
|-------|------|-------|
| `company_name` | string | ALL CAPS format |
| `company_number` | string | 8 characters |
| `company_status` | string | `active`, `dissolved`, `liquidation`, `receivership`, `administration`, etc. |
| `type` | string | `ltd`, `plc`, `llp`, etc. |
| `date_of_creation` | date | ISO format |
| `registered_office_address` | object | `address_line_1`, `address_line_2`, `locality`, `region`, `postal_code`, `country` |

### Key Response Fields — Officer List
| Field | Type | Notes |
|-------|------|-------|
| `items` | array | Array of officer objects |
| `active_count` | integer | Number of active officers |
| `total_results` | integer | Total including resigned |
| `items[].name` | string | Format: "SURNAME, Forename Middlename" |
| `items[].officer_role` | string | 34 possible values: `director`, `secretary`, `corporate-director`, `corporate-secretary`, `nominee-director`, `nominee-secretary`, etc. |
| `items[].appointed_on` | date | ISO format |
| `items[].resigned_on` | date | Absent if still active |

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `node-fetch` for HTTP requests | Native `fetch` in Node.js | Node 18+ (stable in 21, unflagged in 18.13) | No dependency needed for HTTP requests |
| `request` library | Native `fetch` or `undici` | `request` deprecated 2020 | Don't use `request` — it's unmaintained |
| Manual `.env` parsing | `dotenv` package | Stable since 2013 | De facto standard, zero dependencies |

**Deprecated/outdated:**
- `request` / `request-promise`: Deprecated since 2020, do not use
- `node-fetch`: Still works but unnecessary on Node 20+

## Data Preparation Notes

**Critical:** Current `submissions.json` has no `companyNumber` field. The `orgId` values (e.g., "123456") are 6-digit internal IDs, not valid Companies House numbers. Phase 7 must:

1. Add a `companyNumber` field to each organisation in `submissions.json` with valid 8-character format
2. Use these same company numbers as keys in the mock data
3. Keep `orgId` as-is — it's the internal reference used throughout the existing codebase

The mock data should use realistic but fictional 8-character company numbers (e.g., "12345678") and officer names that deliberately match the person names in submissions.json (using the "SURNAME, Forename" format that Companies House returns).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest 30.2.0 |
| Config file | `jest.config.js` (exists) |
| Quick run command | `npx jest tests/lib/companies-house.test.js` |
| Full suite command | `npx jest` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CHAPI-01 | Fetch company profile by number (mock mode) | unit | `npx jest tests/lib/companies-house.test.js -t "profile" -x` | No — Wave 0 |
| CHAPI-02 | Fetch officer list by number (mock mode) | unit | `npx jest tests/lib/companies-house.test.js -t "officers" -x` | No — Wave 0 |
| CHAPI-03 | API key from env, no key = mock mode | unit | `npx jest tests/lib/companies-house.test.js -t "environment" -x` | No — Wave 0 |
| CHAPI-04 | Error handling (timeout, 404, 429, 401, 500) | unit | `npx jest tests/lib/companies-house.test.js -t "error" -x` | No — Wave 0 |

### Sampling Rate
- **Per task commit:** `npx jest tests/lib/companies-house.test.js -x`
- **Per wave merge:** `npx jest`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/lib/companies-house.test.js` — covers CHAPI-01 through CHAPI-04
- [ ] Mock `fetch` for testing live API code paths without real API calls

## Open Questions

1. **Real company numbers for submissions.json**
   - What we know: Current orgIds are 6-digit fictional numbers; real Companies House numbers are 8 characters
   - What's unclear: Whether user wants to use real company numbers (that exist on Companies House) or fictional ones
   - Recommendation: Use fictional 8-character numbers for mock data. If user has a real API key, they can update company numbers to real ones later. The `companyNumber` field being separate from `orgId` makes this easy.

2. **dotenv loading location**
   - What we know: `dotenv.config()` needs to be called before the client reads `process.env`
   - What's unclear: Whether the GOV.UK Prototype Kit has its own env loading that might conflict
   - Recommendation: Call `require('dotenv').config()` at the top of the `companies-house.js` module. This is self-contained and won't affect other parts of the app. Test early to confirm it works with `govuk-prototype-kit dev`.

## Sources

### Primary (HIGH confidence)
- [Companies House API Company Profile spec](https://developer-specs.company-information.service.gov.uk/companies-house-public-data-api/resources/companyprofile?v=latest) — response fields, endpoint structure
- [Companies House API Officer List spec](https://developer-specs.company-information.service.gov.uk/companies-house-public-data-api/resources/officerlist?v=latest) — officer fields, pagination
- [Companies House API Authentication](https://developer-specs.company-information.service.gov.uk/guides/authorisation) — Basic Auth method, API key as username
- [Companies House Rate Limiting](https://developer-specs.company-information.service.gov.uk/guides/rateLimiting) — 600 per 5 minutes, 429 response
- [Companies House Developer Guidelines](https://developer.company-information.service.gov.uk/developer-guidelines/) — TLS requirement, key security, JSON responses

### Secondary (MEDIUM confidence)
- [dotenv npm package](https://www.npmjs.com/package/dotenv) — env file loading, standard usage
- Node.js v20 documentation — native `fetch`, `AbortController`, `Buffer.from()`

### Tertiary (LOW confidence)
- None — all findings verified with official sources

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — native `fetch` verified working on project's Node 20, dotenv is de facto standard
- Architecture: HIGH — follows existing `app/lib/` module pattern, response wrapper shape locked by user decisions
- Pitfalls: HIGH — Companies House API is well-documented, name format and auth gotchas verified from official docs

**Research date:** 2026-02-27
**Valid until:** 2026-03-27 (stable API, unlikely to change)
