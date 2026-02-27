# Technology Stack: Companies House API Integration

**Project:** pEPR Regulator Case Management Prototype (v1.1)
**Researched:** 2026-02-27
**Scope:** Stack additions for Companies House API integration only. Existing stack (GOV.UK Prototype Kit v13, Nunjucks, Express, GOV.UK Frontend v5, session data, versioned routes/views, priority/SLA engine, RBAC, allocation) is validated and unchanged.

## Recommended Stack Additions

### HTTP Client: Native `fetch` (Node.js built-in)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Native `fetch` | Built into Node.js 20 | HTTP requests to Companies House API | Zero dependencies. Node 20.19.5 (the project's runtime) ships with stable `fetch`. No npm install needed. Works with `async/await` natively. |

**Do NOT install `axios`, `node-fetch`, `got`, or `undici` directly.** Native `fetch` in Node 20 is built on `undici` internally and provides the same Fetch API available in browsers. For a prototype making simple GET requests with Basic Auth, it is more than sufficient.

**Confidence:** HIGH -- verified `fetch` is available in the project's Node 20.19.5 runtime.

### API Key Management: `.env` file (already supported)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `.env` file | N/A (dotenv loaded by Prototype Kit) | Store Companies House API key | The Prototype Kit's `server.js` already calls `dotenv.config()` on startup. Create a `.env` file in the project root and access keys via `process.env.COMPANIES_HOUSE_API_KEY`. No new packages needed. |

**Confidence:** HIGH -- verified by reading `node_modules/govuk-prototype-kit/server.js` line 16: `dotenv.config()`.

### Companies House API Client: Custom module in `app/lib/`

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `app/lib/companies-house.js` | N/A (custom) | Wrapper around Companies House REST API | A thin wrapper (50-80 lines) encapsulates auth, base URL, error handling, and the two endpoints needed. No npm package exists that is worth adding -- the API is simple REST with Basic Auth. |

**Confidence:** HIGH -- standard pattern for prototype-level API integration.

## Companies House API Details

### Base URL

```
https://api.company-information.service.gov.uk
```

**Confidence:** HIGH -- verified by making a request and receiving a `401` with `ch-authentication-error` header.

### Authentication

HTTP Basic Auth with the API key as the username and an empty password.

```javascript
const apiKey = process.env.COMPANIES_HOUSE_API_KEY
const headers = {
  'Authorization': 'Basic ' + Buffer.from(apiKey + ':').toString('base64')
}
```

**Confidence:** HIGH -- the `www-authenticate` response header and `ch-authentication-error: "Empty Authorization header"` confirm Basic Auth. The API key-as-username pattern is the documented Companies House approach (training data, verified consistent with observed auth error behaviour).

### API Key Registration

Register at https://developer.company-information.service.gov.uk/ to get a free REST API key. No approval process -- instant registration with a GOV.UK account.

**Confidence:** MEDIUM -- based on training data. The registration URL and process should be verified.

### Rate Limits

The Companies House API enforces rate limiting (600 requests per 5 minutes per API key, based on training data). For a prototype used in user research sessions, this is not a concern -- a session might make 5-10 requests total.

**Confidence:** LOW -- rate limit numbers from training data. Verify at registration time. Irrelevant for prototype usage volumes.

### Endpoints Needed

Only two endpoints are required for this milestone:

| Endpoint | Method | Purpose | Response |
|----------|--------|---------|----------|
| `/company/{company_number}` | GET | Look up company by registration number | Company profile: name, status, registered address, officers link |
| `/company/{company_number}/officers` | GET | List company officers (directors, secretaries) | Array of officers with name, role, appointed date, resignation date |

**Not needed:** Search endpoints (we have company numbers), filing history, charges, insolvency. The company number field is being added to submission data specifically to enable exact lookups rather than fuzzy name search.

**Confidence:** MEDIUM -- endpoint paths and response shapes based on training data. Verify against live API response once API key is obtained.

### Example API Response Shapes

**Company profile** (`/company/{number}`):
```json
{
  "company_name": "ACME RECYCLING LTD",
  "company_number": "12345678",
  "company_status": "active",
  "type": "ltd",
  "registered_office_address": {
    "address_line_1": "123 High Street",
    "locality": "London",
    "postal_code": "EC1A 1BB"
  }
}
```

**Officers** (`/company/{number}/officers`):
```json
{
  "items": [
    {
      "name": "KING, Graham",
      "officer_role": "director",
      "appointed_on": "2020-01-15",
      "resigned_on": null,
      "date_of_birth": { "month": 3, "year": 1975 }
    }
  ],
  "total_results": 2,
  "active_count": 1
}
```

**Key detail:** Officer names from Companies House are in `SURNAME, Forename` format (uppercase surname). The comparison logic must normalise names before matching against the `persons[].name` field in submissions data (which uses `Forename Surname` format).

**Confidence:** MEDIUM -- response shape based on training data. The `SURNAME, Forename` format is a well-known Companies House convention.

## Integration Architecture

### New Files

```
app/
  lib/
    companies-house.js       # API client wrapper (fetch + auth + error handling)
  utils/
    person-matching.js        # Name normalisation and comparison logic
.env                          # API key (gitignored)
.env.example                  # Template showing required env vars (committed)
```

### `companies-house.js` -- Recommended Structure

```javascript
// app/lib/companies-house.js
const API_BASE = 'https://api.company-information.service.gov.uk'

function getAuthHeader() {
  const apiKey = process.env.COMPANIES_HOUSE_API_KEY
  if (!apiKey) {
    throw new Error('COMPANIES_HOUSE_API_KEY not set in .env')
  }
  return 'Basic ' + Buffer.from(apiKey + ':').toString('base64')
}

async function getCompany(companyNumber) {
  const response = await fetch(`${API_BASE}/company/${companyNumber}`, {
    headers: { 'Authorization': getAuthHeader() }
  })
  if (!response.ok) {
    if (response.status === 404) return null
    throw new Error(`Companies House API error: ${response.status}`)
  }
  return response.json()
}

async function getOfficers(companyNumber) {
  const response = await fetch(`${API_BASE}/company/${companyNumber}/officers`, {
    headers: { 'Authorization': getAuthHeader() }
  })
  if (!response.ok) {
    if (response.status === 404) return null
    throw new Error(`Companies House API error: ${response.status}`)
  }
  return response.json()
}

module.exports = { getCompany, getOfficers }
```

### `person-matching.js` -- Recommended Structure

```javascript
// app/utils/person-matching.js

// Companies House returns "SURNAME, Forename" -- normalise to "Forename Surname"
function normaliseChName(chName) {
  if (!chName) return ''
  const parts = chName.split(',').map(p => p.trim())
  if (parts.length === 2) {
    // "KING, Graham" -> "Graham King"
    return `${parts[1]} ${parts[0]}`.replace(/\s+/g, ' ').trim()
  }
  return chName.trim()
}

function namesMatch(submittedName, chName) {
  const normSubmitted = submittedName.toLowerCase().trim()
  const normCh = normaliseChName(chName).toLowerCase()
  return normSubmitted === normCh
}

function findMatchingOfficer(personName, officers) {
  if (!officers || !officers.items) return null
  return officers.items.find(officer =>
    namesMatch(personName, officer.name) && !officer.resigned_on
  )
}

module.exports = { normaliseChName, namesMatch, findMatchingOfficer }
```

### Route Integration Pattern

The API calls should happen in Express route handlers (not in templates). Use `async` route handlers:

```javascript
// In app/routes/v2/approved-persons.js
const { getCompany, getOfficers } = require('../../lib/companies-house')
const { findMatchingOfficer, normaliseChName } = require('../../utils/person-matching')

router.get('/person-detail', async function (req, res) {
  const person = /* ... get person from session data ... */
  const companyNumber = /* ... get from submission data ... */

  let chValidation = null

  if (companyNumber) {
    try {
      const [company, officers] = await Promise.all([
        getCompany(companyNumber),
        getOfficers(companyNumber)
      ])

      const matchingOfficer = findMatchingOfficer(person.name, officers)

      chValidation = {
        company: company,
        officers: officers,
        matchingOfficer: matchingOfficer,
        isMatch: !!matchingOfficer,
        checkedAt: new Date().toISOString()
      }
    } catch (error) {
      chValidation = { error: error.message }
    }
  }

  res.render('v2/person-detail', {
    person: person,
    chValidation: chValidation
  })
})
```

### Data Addition to `submissions.json`

Add `companyNumber` to each organisation in the submissions data:

```json
{
  "orgName": "Acme Recycling Ltd",
  "companyNumber": "12345678",
  "orgId": "123456",
  ...
}
```

Use realistic 8-digit company numbers. These will be used for live API lookups during user research, so they should correspond to real (active) companies, or the prototype should handle 404s gracefully.

## What NOT to Add

| Package | Why Not |
|---------|---------|
| `axios` | Native `fetch` does everything needed. Adding axios for 2 GET requests is unnecessary. |
| `node-fetch` | Only needed for Node < 18. This project runs Node 20. |
| `got` | Overkill for simple GET requests with Basic Auth. |
| `dotenv` | Already loaded by Prototype Kit. Do not add it to `package.json`. |
| `companies-house-api` (npm) | No well-maintained official npm package. The REST API is simple enough to call directly. |
| `express-async-errors` | Not needed -- wrap route handlers in try/catch or use a simple async wrapper. The prototype does not need production-grade error handling middleware. |
| Any caching library | Prototype scale. If the same company is looked up twice in a session, the second request takes <200ms. Not worth caching complexity. |

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| HTTP client | Native `fetch` | `axios` | Zero-dependency wins for a prototype. `fetch` is standard, stable in Node 20, and the team does not need axios's interceptors/transforms for 2 simple GET calls. |
| API key storage | `.env` file | Hardcoded in config | Security practice even in prototypes. `.env` is gitignored. Prototype Kit already loads it. |
| API wrapper | Custom `app/lib/companies-house.js` | Inline fetch calls in routes | Encapsulation. One place to update auth, base URL, error handling. Two routes will call the same API. |
| Name matching | Custom `person-matching.js` | Inline string comparison | Name normalisation (`SURNAME, Forename` to `Forename Surname`) is non-trivial and reused across person types. |
| Error handling | Try/catch in route with fallback UI | Middleware-level error handling | Prototype simplicity. Show "Could not check Companies House" in the UI rather than crashing. |

## Environment Setup

### .env file (gitignored, not committed)

```bash
COMPANIES_HOUSE_API_KEY=your_api_key_here
```

### .env.example (committed, shows required vars)

```bash
# Companies House REST API key
# Register at https://developer.company-information.service.gov.uk/
COMPANIES_HOUSE_API_KEY=
```

### .gitignore addition

```
.env
```

Verify `.env` is already in `.gitignore` (Prototype Kit typically includes this). If not, add it.

## Installation

```bash
# No new npm packages needed.
# The only setup is:

# 1. Create .env file with API key
echo "COMPANIES_HOUSE_API_KEY=your_key_here" > .env

# 2. Create .env.example for the team
echo "COMPANIES_HOUSE_API_KEY=" > .env.example

# 3. New files to create (no packages):
# app/lib/companies-house.js     -- API client
# app/utils/person-matching.js   -- Name matching logic
```

## Sources

- Companies House API base URL: verified by direct HTTP request returning `401` with `ch-authentication-error` header (HIGH confidence)
- Authentication method (HTTP Basic Auth, API key as username): verified by `www-authenticate` response header behaviour (HIGH confidence)
- `.env` / `dotenv` support: verified by reading `node_modules/govuk-prototype-kit/server.js` line 16 (HIGH confidence)
- Native `fetch` availability: verified by runtime check in Node.js 20.19.5 (HIGH confidence)
- API endpoint paths (`/company/{number}`, `/company/{number}/officers`): training data (MEDIUM confidence -- verify against live API)
- Response shapes and name format convention: training data (MEDIUM confidence -- verify against live API)
- Rate limits (600/5min): training data (LOW confidence -- verify at registration)
- API key registration process: training data (MEDIUM confidence -- URL likely correct)

---

*Stack research for v1.1 milestone: 2026-02-27*
