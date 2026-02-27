# Domain Pitfalls

**Domain:** Companies House API integration for GOV.UK regulator prototype (pEPR v1.1)
**Researched:** 2026-02-27
**Overall confidence:** MEDIUM (based on Companies House API documentation knowledge, GOV.UK service patterns, and codebase analysis; web search unavailable for real-time verification of current rate limits)

## Critical Pitfalls

Mistakes that cause rewrites, break user research sessions, or produce misleading validation results.

### Pitfall 1: Name Matching That Produces False Mismatches

**What goes wrong:** The prototype compares person names from submission data against Companies House officer records using simple string equality. This produces false mismatches constantly because:
- Companies House stores names in uppercase: "GRAHAM KING" vs submitted "Graham King"
- Middle names may or may not be included: "Graham A King" vs "Graham King"
- Name ordering varies: Companies House returns surname and forenames as separate fields, not a single full name
- Titles and suffixes differ: "Mr Graham King" vs "Graham King", "Graham King OBE" vs "Graham King"
- Maiden/former names appear in some records
- Companies House uses the name at time of appointment -- people change names

**Why it happens:** Developers default to exact string matching because it is simple. The Companies House officer search endpoint returns `name` as a formatted string (typically "SURNAME, Forename") and also provides `surname` and `forename` separately in some response contexts. The format difference is easy to miss in initial testing.

**Consequences:** Every single person validation shows a "mismatch" warning during user research, even when the person genuinely is a director. Regulators lose trust in the tool immediately. The user research session tests "how do users respond to constant false warnings" rather than "does automated validation help".

**Prevention:**
- Normalise before comparing: lowercase, trim whitespace, remove titles (Mr/Mrs/Ms/Dr/Prof), remove suffixes (OBE, CBE, MBE, Jr, Sr)
- Compare surname separately from forenames -- Companies House provides these as distinct fields in the officer detail response
- Use fuzzy/contains matching, not exact equality: check whether the submitted surname appears in the Companies House name field and vice versa
- Build a `normalisePersonName(name)` utility in `app/lib/companies-house.js` that strips titles, lowercases, and trims
- Display the raw Companies House name alongside the submitted name in the comparison UI so the regulator can see exactly what differs
- Accept partial matches as "likely match" (green with details) rather than binary match/mismatch

**Detection:** If your comparison logic is `submittedName === chName`, this pitfall is active. Test with at least 5 real company numbers on the live API before user research.

**Phase:** Must be addressed in the validation logic phase, before any UI work. Get the matching algorithm right first.

---

### Pitfall 2: Treating the Companies House API as Always Available

**What goes wrong:** The prototype makes synchronous API calls when loading the person detail page. When the Companies House API is slow (common -- response times of 2-5 seconds are normal) or down (happens during maintenance windows), the page either hangs, shows an Express error, or crashes the prototype entirely.

**Why it happens:** In development, the API responds quickly and reliably. No error handling is added because "it works on my machine." The Companies House API does not have a published SLA for the free public data API, and it has periodic maintenance windows that are not always announced far in advance.

**Consequences:** During a user research session, the API goes slow or unresponsive. The prototype breaks. The session is wasted. Or worse: the prototype silently fails and shows no validation data, confusing both the facilitator and participant.

**Prevention:**
- Set explicit HTTP timeouts on all API calls: 5 seconds maximum. Use `AbortController` with `setTimeout` if using `fetch`, or `timeout` option if using `node-fetch`/`axios`
- Build a graceful degradation path: if the API call fails or times out, render the page WITHOUT validation data and show a clear "Companies House check unavailable" message using `govukInsetText`
- Cache successful API responses in session (`req.session.data['v2-ch-cache-' + companyNumber]`) so repeat views of the same organisation do not re-call the API
- Consider pre-fetching: call the API when the task list loads (in the background) rather than when the user clicks into the detail page
- For user research resilience, prepare a fallback: pre-populate session cache with expected API responses for the test organisations, so if the API is down, the prototype still works

**Detection:** If there is no `try/catch` or `.catch()` around every API call, this pitfall is active. If there is no timeout set, this pitfall is active.

**Phase:** Must be addressed in the API integration layer phase, before building any UI that depends on API data.

---

### Pitfall 3: Rate Limiting Causing Prototype Failures During Research

**What goes wrong:** The Companies House REST API enforces rate limits on the free API key. The documented limit is 600 requests per 5 minutes per API key. In a prototype with realistic data (60+ organisations, each needing at least 2 API calls -- company profile + officer list), loading the dashboard or multiple detail pages in quick succession exhausts the rate limit. The API returns HTTP 429 and the prototype breaks.

**Why it happens:** Developers test with one or two companies and never hit the limit. During user research, the facilitator clicks through multiple organisations rapidly, or reloads pages, or multiple sessions run simultaneously with the same API key.

**Consequences:** The prototype stops showing Companies House data mid-session. 429 errors appear. If not handled, Express crashes or shows raw error pages.

**Prevention:**
- Cache aggressively: store API responses in session or in-memory (a simple object in the route module). Company officer data does not change minute-to-minute -- cache for the entire session lifetime
- Never call the API on every page load. Check cache first: `if (req.session.data['v2-ch-' + companyNumber]) return cached`
- Do NOT call the API from the dashboard or list views. Only call when the user drills into a specific person's detail page
- If rate limited (429 response), show a clear "too many requests" message and use cached data if available, or show "unavailable" state
- Register a dedicated API key for the prototype at `https://developer.company-information.service.gov.uk/` -- do not share keys across projects
- For user research: pre-warm the cache by hitting the API for all test organisations before the session starts

**Detection:** If API calls happen on list/dashboard pages, this pitfall is active. If there is no caching layer, this pitfall is active. If the 429 status code is not explicitly handled, this pitfall is active.

**Phase:** API integration layer phase. Caching architecture must be designed before any API calls are made.

---

### Pitfall 4: Resigned Officers Showing as Mismatches

**What goes wrong:** The Companies House officer list for a company includes ALL officers -- current and resigned. The prototype checks whether the submitted person appears in the officer list and reports a match. But the person resigned 3 years ago and is no longer a legitimate officer. Or conversely: the prototype finds the person in the list but they have a `resigned_on` date, triggering a mismatch warning when the person was actually a current officer at the time of submission.

**Why it happens:** The Companies House `/company/{number}/officers` endpoint returns both active and resigned officers by default. The `resigned_on` field is present on resigned officers but absent on active ones. Developers who don't check for this field treat all returned officers as current.

**Consequences:** A resigned director shows as "matched" -- the validation gives false confidence. Or a person who resigned after submitting their application shows as "mismatched" -- creating unnecessary work for the regulator.

**Prevention:**
- Filter officers by status: only consider officers where `resigned_on` is absent or null as current officers
- The API supports a `register_view=true` parameter that can filter to current appointments -- use it if available, but verify it works as expected
- Display the officer's appointment date and resignation date (if any) in the comparison UI so the regulator can judge
- For the "person was officer at time of submission but has since resigned" case: compare the submission date against `resigned_on` and flag appropriately ("Was officer at time of submission, since resigned")
- Build officer filtering into the API utility layer, not in the template

**Detection:** If the code does not check `resigned_on` when processing officer results, this pitfall is active. Test with a company that has resigned directors.

**Phase:** Validation logic phase. Must be part of the officer matching algorithm.

---

### Pitfall 5: Company Number Format Mismatches Causing Silent Lookup Failures

**What goes wrong:** Companies House numbers have specific formats: 8 digits for England/Wales companies (e.g., "08519077"), prefixed with "SC" for Scotland, "NI" for Northern Ireland, "OC" for LLPs. The submission data may store these with or without leading zeros, with or without the prefix. The API requires the exact format. A lookup for "8519077" (missing leading zero) returns a 404, and the prototype reports "company not found" even though it exists.

**Why it happens:** The existing `submissions.json` already has company numbers in mixed formats (e.g., "64794792" as 8 digits, "SC527979" with prefix, "OC644806" with prefix). If a user submits a registration with a company number entered without a leading zero, or if data is imported from another system that strips leading zeros, the lookup silently fails.

**Consequences:** Valid companies appear as "not found." Regulators see a warning for a perfectly legitimate company. The validation feature actively hinders rather than helps.

**Prevention:**
- Normalise company numbers before API calls: pad numeric-only numbers to 8 digits with leading zeros (`"8519077"` becomes `"08519077"`)
- Preserve prefixes (SC, NI, OC, etc.) -- these are part of the company number, not decorative
- Validate the format before calling the API: if the number does not match expected patterns, show "invalid company number format" rather than calling the API and getting a 404
- Build a `normaliseCompanyNumber(number)` utility in the API layer
- Store the normalised version back into session data so it is consistent across views

**Detection:** If there is no company number normalisation before the API call, this pitfall is active. Check the existing data: some entries have 8-digit numbers that may be missing leading zeros.

**Phase:** API integration layer phase. Must be the first thing the API utility does before making any call.

---

### Pitfall 6: Exposing API Keys in Client-Side Code or Git

**What goes wrong:** The Companies House API key is hardcoded in a route file or, worse, in a client-side JavaScript file. It gets committed to the Git repository. Since this is a GOV.UK Prototype Kit project that may be shared or deployed, the key is now public.

**Why it happens:** The Prototype Kit is a rapid prototyping tool. Developers move fast. Environment variable configuration feels like overkill for a prototype. The key gets put directly in the code "just for now" and committed.

**Consequences:** The API key is exposed. Companies House may revoke it. If the repo is public or shared broadly, anyone can use the key and exhaust the rate limit.

**Prevention:**
- Store the API key in a `.env` file at the project root (which is already in `.gitignore` for Prototype Kit projects)
- Use `dotenv` package to load it: `require('dotenv').config()` and then `process.env.COMPANIES_HOUSE_API_KEY`
- Add `.env` to `.gitignore` if not already present
- Document the setup: developers need to create their own `.env` file with their own API key
- Never pass the API key to the frontend -- all Companies House calls must happen in Express route handlers (server-side)
- Add a check at startup: if the key is missing, log a clear warning but don't crash -- allow the prototype to run without Companies House features

**Detection:** If `grep -r "COMPANIES_HOUSE" app/` returns results in `.js` files that contain an actual key value (not `process.env`), this pitfall is active.

**Phase:** First thing to set up before writing any API integration code.

## Moderate Pitfalls

### Pitfall 7: Trading Names vs Registered Names Causing Confusion

**What goes wrong:** The submission data contains `orgName` which is the trading name the organisation uses. Companies House returns the registered company name, which is often different. "Acme Recycling Ltd" might be registered as "ACME RECYCLING SERVICES LIMITED." The prototype shows these side by side and the regulator cannot tell if they are the same company or not.

**Prevention:**
- Do NOT match on company name. Use the company number for lookup -- this is the whole point of having `companiesHouseNumber` in the data. The company number is the reliable identifier
- When displaying Companies House data, show both the registered name from Companies House AND the submitted trading name, clearly labelled ("Registered name" vs "Trading name / submitted name")
- Do not flag a name difference as a mismatch -- it is expected and normal. Only flag person-level mismatches (officer not found, name differences on officers)
- Consider showing the Companies House registered name as additional context rather than as a comparison point

**Detection:** If the UI shows company name comparison with match/mismatch indicators, this pitfall is active. Company name differences are normal, not warnings.

**Phase:** UI design phase. The comparison layout must be designed to avoid this confusion.

---

### Pitfall 8: Multiple Appointments Causing Duplicate Matches

**What goes wrong:** A person may hold multiple roles at the same company (e.g., both Director and Secretary) or be an officer at multiple companies. The Companies House officer list returns one entry per appointment, not per person. Searching for "Graham King" may return 3 results for the same person with different roles. The prototype either shows 3 separate "match" results (confusing) or picks the first one arbitrarily.

**Prevention:**
- When matching an officer, collect ALL appointments for that person at the company and display the most relevant one (active director appointment takes priority)
- De-duplicate by person: if the same person name appears multiple times, group them and show the primary appointment with a note like "Also appointed as: Secretary"
- Use the officer `links.self` field to identify unique officers (same link = same person, different appointment)
- For the prototype, keep it simple: show the first active appointment that matches the person name, with a note showing how many total appointments they have

**Detection:** If officer results are displayed as a flat list without de-duplication, this pitfall is active. Test with a company where someone holds multiple roles.

**Phase:** Validation logic phase. Part of the officer matching algorithm.

---

### Pitfall 9: Blocking the Express Event Loop with Synchronous API Calls

**What goes wrong:** The developer uses a synchronous HTTP library or `await` in a way that blocks the Express server while waiting for the Companies House API response. With a 2-5 second API response time, the entire prototype becomes unresponsive for all users during each API call.

**Prevention:**
- Use `async/await` with `node-fetch` or the built-in `fetch` (available in Node 18+, which Prototype Kit v13 uses)
- Make route handlers `async function` and `await` the API call -- this is non-blocking in Express
- Never use synchronous HTTP libraries (like `sync-request`)
- If multiple API calls are needed (company profile + officer list), use `Promise.all()` to run them in parallel rather than sequentially
- Pattern:
```javascript
router.get('/person-details', async function (req, res) {
  try {
    const [company, officers] = await Promise.all([
      fetchCompanyProfile(companyNumber),
      fetchOfficerList(companyNumber)
    ])
    res.render('v2/approved-person/details', { company, officers })
  } catch (err) {
    res.render('v2/approved-person/details', { chUnavailable: true })
  }
})
```

**Detection:** If route handlers are not `async` or if HTTP calls are made without `await`/`.then()`, this pitfall is active.

**Phase:** API integration layer phase.

---

### Pitfall 10: Not Handling API Authentication Correctly

**What goes wrong:** The Companies House API uses HTTP Basic Authentication where the API key is the username and the password is empty. Developers unfamiliar with this pattern try to pass the key as a query parameter, a Bearer token, or a custom header. The API returns 401 and the developer thinks their key is invalid.

**Prevention:**
- Companies House API authentication: set the `Authorization` header to `Basic ` + base64 encode of `API_KEY:` (note the colon after the key, with empty password)
- In Node.js: `headers: { 'Authorization': 'Basic ' + Buffer.from(apiKey + ':').toString('base64') }`
- Or use the `fetch` API with a URL like `https://API_KEY:@api.company-information.service.gov.uk/...` -- but the header approach is cleaner
- Test authentication independently before building any integration: a simple `curl` with `-u API_KEY:` should return company data
- The API key is obtained from `https://developer.company-information.service.gov.uk/` -- you need to register an application and create a REST API key (not a streaming key)

**Detection:** If the code uses Bearer auth, query parameters, or any auth method other than HTTP Basic, this pitfall is active.

**Phase:** API integration layer phase. First thing to verify when setting up the API client.

---

### Pitfall 11: Not Handling Dissolved or Inactive Companies

**What goes wrong:** The Companies House company profile includes a `company_status` field that can be "active", "dissolved", "liquidation", "receivership", "converted-closed", etc. The prototype looks up the company, finds it, and proceeds to validate officers -- but the company was dissolved 2 years ago. Showing officer data for a dissolved company is misleading.

**Prevention:**
- Check `company_status` in the company profile response before proceeding to officer validation
- If the company is dissolved or in liquidation, show a prominent warning: "This company is [status] as of [date]" using `govukWarningText`
- Still show the officer data (regulators need to see it) but contextualise it: "Officers listed below were appointed when the company was active"
- Consider making company status a top-level validation check that appears before person-level checks

**Detection:** If the code does not check `company_status` from the company profile response, this pitfall is active.

**Phase:** Validation logic phase. Should be the first check after retrieving company data.

## Minor Pitfalls

### Pitfall 12: API Response Structure Changes Between Endpoints

**What goes wrong:** The Companies House API returns slightly different data structures for different endpoints. The company search endpoint returns results in a different format than the company profile endpoint. Officer search returns data structured differently from the officer list for a specific company. The developer builds parsing logic for one endpoint format and it breaks when used with another.

**Prevention:**
- Use the company number lookup endpoint (`/company/{number}`) not the search endpoint (`/search/companies`) -- the lookup returns a single, well-structured response
- Use the company officer list endpoint (`/company/{number}/officers`) not the officer search endpoint (`/search/officers`) -- searching by name is unreliable and returns global results
- Build dedicated parsing functions for each endpoint response, not a generic parser
- Document the expected response structure in code comments

**Phase:** API integration layer phase.

---

### Pitfall 13: Not Handling Pagination in Officer Results

**What goes wrong:** The Companies House officer list endpoint paginates results. By default it returns up to 35 officers per page. For large companies with many current and former officers, the target person may be on page 2 or beyond. The prototype only checks the first page and reports "officer not found."

**Prevention:**
- Check the `total_results` and `items_per_page` fields in the response to determine if pagination is needed
- For the prototype, 35 results per page is likely sufficient -- most pEPR organisations will not have 35+ officers. But handle the edge case: if `total_results > items_per_page`, fetch additional pages using the `start_index` parameter
- Alternatively, accept the limitation and document it: "Validation checks the first 35 officers listed at Companies House. Large companies with many historical officers may require manual verification."

**Phase:** API integration layer phase. Low priority but should be documented as a known limitation.

---

### Pitfall 14: Prototype Session Size Growing from Cached API Data

**What goes wrong:** Each Companies House API response is cached in `req.session.data` to avoid repeat calls. With 60+ organisations in the prototype, each with a company profile (1-2KB) and officer list (5-20KB), the session grows to several megabytes. The Prototype Kit's default session store (in-memory) can handle this, but session serialisation slows down, and if using cookie-based sessions, it will exceed cookie size limits.

**Prevention:**
- Cache selectively: only store the extracted/parsed data you need (company name, status, list of officer names with appointment dates), not the raw API response
- Build a `extractRelevantData(apiResponse)` function that returns a minimal object
- Consider using module-level caching (a simple `Map` object in the route module) instead of session storage for API data -- this survives across requests without bloating the session
- Clear cache on session reset (when the prototype is restarted)

**Phase:** API integration layer phase. Design the caching strategy before storing any data.

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| API setup (Phase 1) | API key exposure in code (Pitfall 6) | Use `.env` file + `dotenv` from the start |
| API setup (Phase 1) | Wrong auth method (Pitfall 10) | HTTP Basic auth with API key as username, empty password |
| API integration (Phase 1) | Company number format mismatches (Pitfall 5) | Normalise company numbers (pad zeros, preserve prefixes) before any call |
| API integration (Phase 1) | No error handling for API downtime (Pitfall 2) | Timeout, try/catch, graceful degradation on every call |
| API integration (Phase 1) | Rate limiting not handled (Pitfall 3) | Cache responses in session/memory, never call from list views |
| Validation logic (Phase 2) | Name matching false mismatches (Pitfall 1) | Normalise names, compare surname/forename separately, fuzzy matching |
| Validation logic (Phase 2) | Resigned officers included (Pitfall 4) | Filter by `resigned_on` field, show appointment context |
| Validation logic (Phase 2) | Dissolved companies not flagged (Pitfall 11) | Check `company_status` before officer validation |
| Validation logic (Phase 2) | Duplicate appointments confusing results (Pitfall 8) | De-duplicate officers, show primary appointment |
| UI design (Phase 3) | Trading name vs registered name confusion (Pitfall 7) | Use company number for lookup, don't flag name differences |
| UI design (Phase 3) | Session bloat from cached API data (Pitfall 14) | Cache minimal extracted data, not raw responses |

## Sources

- Companies House REST API documentation at `https://developer-specs.company-information.service.gov.uk/` (MEDIUM confidence -- based on training data knowledge of the API; current rate limits and response formats should be verified against live documentation)
- Companies House developer hub at `https://developer.company-information.service.gov.uk/` (MEDIUM confidence -- registration and key creation process based on training data)
- Direct analysis of existing codebase: `app/data/submissions.json` company number formats, `app/routes/v2/actions.js` person matching patterns (HIGH confidence)
- GOV.UK service patterns for external API integration (MEDIUM confidence -- based on training data knowledge of government service patterns)
- Companies House API rate limit of 600 requests per 5 minutes (LOW confidence -- this was the documented limit as of training data; verify against current documentation before relying on this number)
