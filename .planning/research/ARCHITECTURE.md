# Architecture Patterns

**Domain:** Companies House API integration into GOV.UK Case Management Prototype
**Researched:** 2026-02-27

## Recommended Architecture

Add a Companies House API client as a new shared library (`app/lib/companies-house.js`) that is called from the existing v2 route handlers. Validation results are computed in the route, stored in session for the page lifecycle, and passed as plain data objects to Nunjucks templates. No new route files needed -- the existing `dashboard.js` (organisation view) and `actions.js` detail page patterns are extended.

### High-Level Integration

```
User opens approved person detail (existing flow)
    |
v2 Route Handler (dashboard.js - organisation view, or actions.js detail redirect)
    |
Calls companies-house.js with companiesHouseNumber from submission
    |
companies-house.js calls Companies House REST API
    |
Returns { company, officers } or { error }
    |
Route calls validation logic: comparePersonToOfficers(person, officers)
    |
Returns { matched: true/false, matchedOfficer: {...}, differences: [...] }
    |
Route passes validationResult to template alongside existing task/person data
    |
Template renders match confirmation or mismatch warning
```

### Component Boundaries

| Component | Responsibility | Communicates With | New or Modified |
|-----------|---------------|-------------------|-----------------|
| `app/lib/companies-house.js` | API client: fetch company profile, fetch officers | Companies House REST API | **NEW** |
| `app/lib/companies-house-validation.js` | Compare submitted person data against CH officers | `companies-house.js` return values | **NEW** |
| `app/routes/v2/dashboard.js` | Organisation view: add CH validation to approved-person inline display | `companies-house.js`, `companies-house-validation.js` | **MODIFIED** |
| `app/views/v2/organisation.njk` | Render match/mismatch UI in approved-person task sections | Route context data | **MODIFIED** |
| `app/views/v2/includes/ch-match.njk` | Reusable match confirmation component | Included by organisation.njk | **NEW** |
| `app/views/v2/includes/ch-mismatch.njk` | Reusable mismatch warning with side-by-side comparison | Included by organisation.njk | **NEW** |
| `app/data/submissions.json` | Already has `companiesHouseNumber` on all submissions | Read by data-loader.js | **NO CHANGE** |
| `app/data/data-loader.js` | Already flattens and caches submissions | Read by route handlers | **NO CHANGE** |
| `app/lib/case-management.js` | Task extraction and priority -- no CH awareness needed | Called by routes | **NO CHANGE** |
| `app/routes/v2/actions.js` | Approve/reject/query flows -- no CH changes needed here | Session data, redirects | **NO CHANGE** |

## Companies House API Details

**Confidence: MEDIUM** -- Based on training data; official docs should be verified before implementation.

### Authentication

The Companies House API uses HTTP Basic Auth with an API key as the username and an empty password. Register for a free API key at `https://developer.company-information.service.gov.uk/`. The key is sent as a Base64-encoded `Authorization: Basic <key>:` header.

### Relevant Endpoints

| Endpoint | Purpose | Response |
|----------|---------|----------|
| `GET /company/{company_number}` | Company profile lookup | Company name, status, registered address, type |
| `GET /company/{company_number}/officers` | List company officers | Array of officers with name, role, appointment date, resigned date |

### Rate Limits

The API allows 600 requests per 5-minute window per API key. For a prototype with single-user testing, this is not a concern. No throttling logic needed.

### Key Response Fields

**Company profile** (`/company/{number}`):
- `company_name` -- official registered name
- `company_status` -- "active", "dissolved", etc.
- `registered_office_address` -- structured address object
- `type` -- "ltd", "plc", "llp", etc.

**Officers** (`/company/{number}/officers`):
- `items[]` -- array of officer objects
- Each officer: `name`, `officer_role` ("director", "secretary", etc.), `appointed_on`, `resigned_on`
- Officer names are in "SURNAME, Forename" format (all caps surname)

## Data Flow

### Validation Flow (Per Approved Person Task)

```
Organisation view loads (GET /v2/organisation?orgId=xxx)
    |
Route handler finds approved-person tasks for this org (existing logic)
    |
For each pending approved-person task:
    |
    1. Get companiesHouseNumber from submission (already in submissionsByRef)
    |
    2. Call getCompanyOfficers(companiesHouseNumber)
       - Returns { officers: [...], company: {...} } or { error: "..." }
    |
    3. Call validatePerson(person, officers)
       - Normalise names (strip titles, lowercase, handle SURNAME/Forename format)
       - Compare person.name against each officer name
       - Compare person.role against officer_role
       - Return { matched, matchedOfficer, confidence, differences }
    |
    4. Attach validationResult to the task object
       - task.chValidation = { matched, matchedOfficer, company, differences, error }
    |
Route passes enriched tasks to template (same render call, extra data)
    |
Template checks task.chValidation and renders appropriate include
```

### Session Caching Strategy

Cache Companies House API responses in `req.session.data` keyed by company number. This avoids repeated API calls when the user navigates between the organisation page and action pages during a single session.

```javascript
// In companies-house.js
async function getCompanyOfficers(companyNumber, sessionData) {
  var cacheKey = 'ch-cache-' + companyNumber
  if (sessionData[cacheKey] && !isStale(sessionData[cacheKey])) {
    return sessionData[cacheKey].data
  }

  var result = await fetchFromApi('/company/' + companyNumber + '/officers')

  sessionData[cacheKey] = {
    data: result,
    timestamp: Date.now()
  }

  return result
}
```

Cache TTL should be generous (30 minutes). Companies House data changes rarely and the prototype is for user research sessions, not continuous monitoring.

**Why session cache, not in-memory cache:** The existing `data-loader.js` uses in-memory caching for static JSON files. But CH API responses are per-organisation and should not persist across different user research sessions. Session-scoped caching means each tester starts fresh, and the cache clears when the session resets.

## Patterns to Follow

### Pattern 1: API Client as Shared Library

**What:** A single `app/lib/companies-house.js` module that wraps all Companies House API calls. Returns plain objects, never throws -- returns `{ error: "message" }` on failure.

**Why:** Keeps API concerns out of route handlers. Same client can be used from organisation view, detail pages, or any future route.

**Example:**
```javascript
// app/lib/companies-house.js
var https = require('https')

var API_BASE = 'https://api.company-information.service.gov.uk'

function getApiKey () {
  return process.env.COMPANIES_HOUSE_API_KEY || ''
}

function fetchFromApi (path) {
  return new Promise(function (resolve) {
    var apiKey = getApiKey()
    if (!apiKey) {
      return resolve({ error: 'No API key configured' })
    }

    var options = {
      hostname: 'api.company-information.service.gov.uk',
      path: path,
      headers: {
        'Authorization': 'Basic ' + Buffer.from(apiKey + ':').toString('base64')
      }
    }

    https.get(options, function (res) {
      var body = ''
      res.on('data', function (chunk) { body += chunk })
      res.on('end', function () {
        if (res.statusCode === 200) {
          try {
            resolve(JSON.parse(body))
          } catch (e) {
            resolve({ error: 'Invalid JSON response' })
          }
        } else if (res.statusCode === 404) {
          resolve({ error: 'Company not found' })
        } else {
          resolve({ error: 'API error: ' + res.statusCode })
        }
      })
    }).on('error', function (err) {
      resolve({ error: 'Network error: ' + err.message })
    })
  })
}

async function getCompanyProfile (companyNumber, sessionData) {
  var cacheKey = 'ch-company-' + companyNumber
  if (sessionData && sessionData[cacheKey]) {
    return sessionData[cacheKey]
  }

  var result = await fetchFromApi('/company/' + companyNumber)

  if (sessionData && !result.error) {
    sessionData[cacheKey] = result
  }

  return result
}

async function getCompanyOfficers (companyNumber, sessionData) {
  var cacheKey = 'ch-officers-' + companyNumber
  if (sessionData && sessionData[cacheKey]) {
    return sessionData[cacheKey]
  }

  var result = await fetchFromApi('/company/' + companyNumber + '/officers')

  if (sessionData && !result.error) {
    sessionData[cacheKey] = result
  }

  return result
}

module.exports = { getCompanyProfile, getCompanyOfficers }
```

### Pattern 2: Validation Logic Separated from API Client

**What:** A pure function module (`companies-house-validation.js`) that compares submitted person data against Companies House officer data. No API calls, no session access -- just data in, result out.

**Why:** Testable independently. Can write Jest tests with fixture data. Keeps name-matching logic (which is the tricky part) isolated and iterable.

**Example:**
```javascript
// app/lib/companies-house-validation.js

/**
 * Normalise a name for comparison.
 * CH returns "SURNAME, Forename Middlename"
 * Submissions store "Forename Surname"
 */
function normaliseName (name) {
  if (!name) return ''
  // Handle CH format: "SURNAME, Forename"
  if (name.indexOf(',') !== -1) {
    var parts = name.split(',').map(function (s) { return s.trim() })
    name = parts[1] + ' ' + parts[0]
  }
  return name.toLowerCase().replace(/\s+/g, ' ').trim()
}

/**
 * Compare a submitted person against a list of CH officers.
 * Returns { matched, matchedOfficer, differences }
 */
function validatePerson (person, officers) {
  if (!officers || !officers.items || officers.items.length === 0) {
    return { matched: false, error: 'No officers found', differences: [] }
  }

  var submittedName = normaliseName(person.name)
  var activeOfficers = officers.items.filter(function (o) {
    return !o.resigned_on
  })

  for (var i = 0; i < activeOfficers.length; i++) {
    var officer = activeOfficers[i]
    var officerName = normaliseName(officer.name)

    if (submittedName === officerName) {
      // Name matches -- check role
      var differences = []
      if (person.role && officer.officer_role) {
        var submittedRole = person.role.toLowerCase()
        var chRole = officer.officer_role.toLowerCase()
        if (submittedRole !== chRole) {
          differences.push({
            field: 'Role',
            submitted: person.role,
            companiesHouse: officer.officer_role
          })
        }
      }
      return {
        matched: true,
        matchedOfficer: officer,
        differences: differences
      }
    }
  }

  return {
    matched: false,
    matchedOfficer: null,
    differences: [{
      field: 'Name',
      submitted: person.name,
      companiesHouse: 'Not found in active officers'
    }]
  }
}

module.exports = { validatePerson, normaliseName }
```

### Pattern 3: Enriching Existing Route Data (Not New Routes)

**What:** The organisation view route in `dashboard.js` already builds `personsByTaskKey` and `submissionsByRef` lookups. Add CH validation results to the same data flow -- do not create separate routes.

**Why:** The organisation page already renders approved person tasks inline. Adding a new route or page would break the existing "everything on one page" pattern that was validated in v1.0.

**Where to modify in `dashboard.js`:**

```javascript
// In the organisation view route, after building personsByTaskKey:

// Fetch CH validation for approved-person tasks
var chValidations = {}
if (byType['approved-person'] && byType['approved-person'].length > 0) {
  var companyNumber = org.companiesHouseNumber
  if (companyNumber) {
    var officers = await getCompanyOfficers(companyNumber, req.session.data)
    if (!officers.error) {
      for (var v = 0; v < byType['approved-person'].length; v++) {
        var apTask = byType['approved-person'][v]
        var personKey = apTask.refNumber + '-' + apTask.personId
        var person = personsByTaskKey[personKey]
        if (person) {
          chValidations[personKey] = validatePerson(person, officers)
        }
      }
    }
  }
}

// Pass to template
res.render('v2/organisation', {
  // ...existing context...
  chValidations: chValidations,
  chCompany: companyProfile  // optional: for displaying registered company name
})
```

**Important:** This requires making the route handler `async`. The existing handlers use `function(req, res)` -- change to `async function(req, res)`. Express 4 (used by Prototype Kit) supports async handlers, but unhandled rejections crash the server. Wrap the body in try/catch or use a wrapper.

### Pattern 4: Nunjucks Includes for Match/Mismatch UI

**What:** Two reusable includes that render validation results using standard GOV.UK components.

**Match -- simple confirmation:**
```nunjucks
{# app/views/v2/includes/ch-match.njk #}
{# Expects: chResult (validation result object) #}

{{ govukDetails({
  summaryText: "Companies House check: confirmed",
  html: '<p class="govuk-body">This person was found as an active officer on the Companies House register.</p>
  <dl class="govuk-summary-list govuk-summary-list--no-border">
    <div class="govuk-summary-list__row">
      <dt class="govuk-summary-list__key">Officer name</dt>
      <dd class="govuk-summary-list__value">' + chResult.matchedOfficer.name + '</dd>
    </div>
    <div class="govuk-summary-list__row">
      <dt class="govuk-summary-list__key">Role</dt>
      <dd class="govuk-summary-list__value">' + chResult.matchedOfficer.officer_role + '</dd>
    </div>
  </dl>'
}) }}
```

**Mismatch -- warning with comparison:**
```nunjucks
{# app/views/v2/includes/ch-mismatch.njk #}
{# Expects: chResult, person #}

{{ govukWarningText({
  text: "This person could not be matched against the Companies House register",
  iconFallbackText: "Warning"
}) }}

{{ govukTable({
  caption: "Comparison of submitted data with Companies House",
  captionClasses: "govuk-table__caption--s",
  head: [
    { text: "Field" },
    { text: "Submitted" },
    { text: "Companies House" }
  ],
  rows: chDifferenceRows
}) }}
```

**Template logic belongs in the template (per CLAUDE.md rules).** The route passes raw `chValidations` data; the template decides what to render. Never build the warning HTML in the route handler.

## Anti-Patterns to Avoid

### Anti-Pattern 1: Calling the API from Templates

**What:** Using a Nunjucks async extension or custom filter to make API calls during template rendering.

**Why bad:** Prototype Kit Nunjucks is synchronous. Even if you could hack in async rendering, it makes templates unpredictable and impossible to debug.

**Instead:** All API calls happen in the route handler. Templates only receive resolved data objects.

### Anti-Pattern 2: Blocking the Page Load on API Failure

**What:** If the Companies House API is down or the API key is missing, showing an error page or preventing the task from rendering.

**Why bad:** The validation is supplementary. The regulator needs to see the task regardless. Manual verification is the fallback.

**Instead:** If the API call fails, pass `chValidation: { error: "Could not reach Companies House" }` to the template. The template shows a grey "Could not verify" message. The approve/reject/query buttons remain fully functional.

### Anti-Pattern 3: Storing Validation Results Permanently

**What:** Writing CH validation results back to `submissions.json` or a separate file.

**Why bad:** Prototype Kit data files are static assets. Writing to them causes cache invalidation issues and data corruption across sessions.

**Instead:** Validation results live only in the route response context (passed to template) and optionally in session cache (for navigation within a session). They are recomputed fresh on each page load if not cached.

### Anti-Pattern 4: Creating Separate Detail Pages for CH Validation

**What:** Building a `/v2/approved-person/ch-validation` page that shows CH results separately from the task detail.

**Why bad:** Adds clicks. The whole point of v2 was fewer clicks. The regulator should see the validation result on the same page as the task details and action buttons.

**Instead:** Embed the match/mismatch UI directly in the organisation view's approved-person task section, between the person summary list and the action buttons.

## New and Modified Files (Build Order)

Build order follows dependency chain. Each phase depends on the previous.

### Phase 1: API Client (No Dependencies on Existing Code)

| File | Type | Purpose |
|------|------|---------|
| `app/lib/companies-house.js` | **NEW** | API client: `getCompanyProfile()`, `getCompanyOfficers()`, session caching |

### Phase 2: Validation Logic (Depends on Phase 1 Design, Not Code)

| File | Type | Purpose |
|------|------|---------|
| `app/lib/companies-house-validation.js` | **NEW** | `validatePerson()`, `normaliseName()` -- pure functions, no API calls |

### Phase 3: Data Integration (Depends on Phase 1 + 2)

| File | Type | Purpose |
|------|------|---------|
| `app/data/submissions.json` | **NO CHANGE** | `companiesHouseNumber` already present on all submissions |
| `app/routes/v2/dashboard.js` | **MODIFIED** | Make organisation route async, add CH lookup + validation calls, pass results to template |

### Phase 4: UI Components (Depends on Phase 3)

| File | Type | Purpose |
|------|------|---------|
| `app/views/v2/includes/ch-match.njk` | **NEW** | Match confirmation (govukDetails with expandable officer info) |
| `app/views/v2/includes/ch-mismatch.njk` | **NEW** | Mismatch warning (govukWarningText + comparison govukTable) |
| `app/views/v2/organisation.njk` | **MODIFIED** | Include ch-match/ch-mismatch in approved-person task sections |

### Phase 5: Environment and Error Handling

| File | Type | Purpose |
|------|------|---------|
| `.env` (or server environment) | **NEW** | `COMPANIES_HOUSE_API_KEY` environment variable |
| `app/views/v2/includes/ch-unavailable.njk` | **NEW** | Graceful fallback when API is unreachable or key missing |

## Integration Points with Existing Architecture

### 1. Organisation View Route (dashboard.js lines 371-552)

This is the primary integration point. The route already:
- Loads submissions and builds task lists
- Groups tasks by type (`byType`)
- Builds `submissionsByRef` and `personsByTaskKey` lookups
- Passes `org.companiesHouseNumber` to the template

**Change required:** Add async CH lookup after building `personsByTaskKey`, before `res.render()`. Pass `chValidations` object to template.

### 2. Approved Person Detail Page (views/v2/approved-person/details.njk)

This page already displays `companiesHouseNumber` with a link to the CH register (lines 26-33). It currently serves as a standalone detail page accessed from the old task-based flow.

**Change required:** Add ch-match/ch-mismatch include between the summary list and the action buttons. The route handler for this page needs the same CH lookup logic. However -- note that `dashboard.js` lines 588-602 show that detail page routes currently redirect to the organisation view. If this redirect pattern remains, the CH integration only needs to happen in the organisation route.

### 3. Session Data (Namespaced with `ch-` prefix)

New session keys:
- `ch-company-{number}` -- cached company profile
- `ch-officers-{number}` -- cached officers list

These follow the existing `v2-` prefix convention. They are separate from `v2-` action flags because CH data is keyed by company number, not by task.

### 4. Action Routes (actions.js) -- No Changes

The approve/reject/query flow does not need CH data. The regulator sees the CH validation on the organisation page, makes their decision, and clicks the action button. The action POST handlers work exactly as they do now.

### 5. Task Model (case-management.js) -- No Changes

The task model is about priority and SLA. Companies House validation is a presentation concern that sits between the task model and the template. It should not be baked into `buildTaskList()`.

### 6. Data Loader (data-loader.js) -- No Changes

The loader already passes `companiesHouseNumber` through as part of the flattened submission object. No enrichment at the data layer.

## Template Integration Detail

### Where CH Results Appear in Organisation View

The organisation page groups tasks by type. For `approved-person` tasks, each task currently renders a summary list row with person details and action links. The CH validation UI slots in after the person details, before the action buttons:

```
Approved and delegated person applications
|
+-- Person: Rachel Edwards
|   Summary list: name, type, role, telephone, email, status, days waiting
|   [CH VALIDATION RESULT HERE]  <-- NEW
|   Buttons: Approve | Query | Reject
|
+-- Person: Harry Lewis
    Summary list: ...
    [CH VALIDATION RESULT HERE]  <-- NEW
    Buttons: Approve | Query | Reject
```

### Template Conditional Logic

```nunjucks
{# Inside the approved-person task loop in organisation.njk #}
{% set personKey = task.refNumber + '-' + task.personId %}
{% set chResult = chValidations[personKey] if chValidations else null %}

{% if chResult %}
  {% if chResult.error %}
    {% include version ~ "/includes/ch-unavailable.njk" %}
  {% elif chResult.matched and chResult.differences | length == 0 %}
    {% include version ~ "/includes/ch-match.njk" %}
  {% elif chResult.matched and chResult.differences | length > 0 %}
    {# Partial match: name found but role differs #}
    {% include version ~ "/includes/ch-mismatch.njk" %}
  {% else %}
    {% include version ~ "/includes/ch-mismatch.njk" %}
  {% endif %}
{% endif %}
```

## Scalability Considerations

| Concern | Current (prototype) | At 10 orgs per session | At 50 orgs per session |
|---------|--------------------|-----------------------|----------------------|
| API calls per page load | 1 call (officers for 1 company) | 1 call (cached after first) | Session cache handles it |
| Session size | ~2KB per cached response | ~20KB total | ~100KB -- still fine for prototype |
| API rate limit | 600/5min -- not a concern | Not a concern | Not a concern |
| Name matching accuracy | Exact match after normalisation | Good enough for prototype | Would need fuzzy matching for production |

## Sources

- Existing codebase analysis (HIGH confidence): `app/routes/v2/dashboard.js`, `app/routes/v2/actions.js`, `app/lib/case-management.js`, `app/views/v2/approved-person/details.njk`, `app/views/v2/organisation.njk`, `app/data/submissions.json`
- Companies House API structure (MEDIUM confidence): Based on training data. Key details (auth method, endpoint paths, response format, officer name format) should be verified against official documentation at `https://developer-specs.company-information.service.gov.uk/` before implementation
- GOV.UK Prototype Kit async route handling (HIGH confidence): Express 4 supports async handlers; Prototype Kit v13 uses Express 4
- GOV.UK Design System components (HIGH confidence): govukDetails, govukWarningText, govukTable, govukSummaryList patterns per CLAUDE.md

---

*Architecture research: 2026-02-27 -- v1.1 Companies House Validation milestone*
