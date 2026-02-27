# Project Research Summary

**Project:** pEPR Regulator Prototype — v1.1 Companies House Validation
**Domain:** External API integration for government regulator case management
**Researched:** 2026-02-27
**Confidence:** MEDIUM-HIGH

## Executive Summary

This milestone adds Companies House API validation to the existing pEPR regulator prototype (v2). The core task is: when a regulator reviews an approved or delegated person application, the prototype automatically fetches Companies House data for the submitting organisation and checks whether the submitted person appears as a current officer on the register. This supports — but does not replace — human decision-making. The recommended approach uses native `fetch` (built into Node.js 20, the project's current runtime), a thin `app/lib/companies-house.js` API client, a separate `app/lib/companies-house-validation.js` pure-function module for name matching logic, and session-based caching to avoid repeat API calls. No new npm packages are needed.

The most important technical risk is name matching producing false mismatches. Companies House stores officer names in "SURNAME, Forename" format (uppercase) while submission data uses "Forename Surname" format. Naive string comparison will flag every valid officer as "not found," making the feature actively misleading in user research. The name normalisation utility must be built and tested against real API responses before any UI work begins. A secondary risk is API availability: the Companies House public API has no published SLA and has periodic maintenance windows. Every API call must have a timeout and graceful degradation path so the prototype remains functional if the API is slow or unavailable during a research session.

The integration is additive — no existing routes, data models, or templates change structurally. The organisation view route (`dashboard.js`) is made async and enriched with validation results; two new Nunjucks includes render match/mismatch UI; validation results are passed as plain data objects to templates. Approved and delegated persons are validated; admin users and basic users are explicitly excluded (they would never appear on the Companies House register). The existing `companiesHouseNumber` field is already present on all 125 submissions, so no data model changes are needed.

## Key Findings

### Recommended Stack

The existing GOV.UK Prototype Kit v13 / Express / Nunjucks / Node.js 20 stack requires no new dependencies. Native `fetch` (stable in Node 20.19.5, verified) handles HTTP requests. The Prototype Kit's `server.js` already calls `dotenv.config()`, so a `.env` file is sufficient for API key storage with no additional packages.

**Core technologies:**
- Native `fetch` (Node.js built-in): HTTP client for Companies House API — zero dependencies, confirmed available in project's Node 20.19.5 runtime
- `.env` file + `process.env`: API key storage — already loaded by Prototype Kit on startup, no dotenv install needed
- `app/lib/companies-house.js` (custom, ~80 lines): API client wrapper — encapsulates auth, base URL, session caching, and error handling
- `app/lib/companies-house-validation.js` (custom, ~60 lines): Pure validation logic — name normalisation and officer matching, isolated for easy iteration
- `app/utils/person-matching.js` (custom): Name parsing utilities — handles the "SURNAME, Forename" to "Forename Surname" conversion and fuzzy matching

### Expected Features

**Must have (table stakes):**
- Company profile lookup by `companiesHouseNumber` — exact lookup using field already present on all 125 submissions
- Officer list fetch with resigned-officer filtering — active officers only (`resigned_on` absent or null)
- Name matching with normalisation — lowercase, reverse surname/forename order, strip titles and suffixes
- Role matching via lookup table — map submitted roles ("Director") to CH officer roles ("director")
- Match result display — success banner using `govukNotificationBanner` (success type)
- Mismatch result display with side-by-side comparison — `govukWarningText` plus `govukTable` comparing submitted vs CH data
- Company status check — warn if company is dissolved or in liquidation using `govukWarningText`
- Graceful degradation — show "Companies House check unavailable" using `govukInsetText` and keep approve/reject buttons fully functional when API fails

**Should have (differentiators, for user research value):**
- Expandable match details — `govukDetails` showing full CH officer data (appointment date, nationality, date of birth month/year)
- Partial match handling — amber/informational state when name matches but role differs
- Officer list display on mismatch — show all current CH officers so the regulator can manually identify the person
- Validation timestamp — "Checked: 27 Feb 2026 at 14:32" establishing that validation is point-in-time
- Link to Companies House register — consistent link to `find-and-update.company-information.service.gov.uk`, opens in new tab

**Defer (v2+):**
- Bulk validation status on dashboard task cards — needs session persistence across multiple page loads
- Real API integration (start stubbed, add real API as a config toggle if time allows)
- Date of birth matching — CH provides month/year only; submission data does not collect DOB
- Historical officer search — checking whether a person was an officer at time of submission

**Explicitly out of scope:**
- Auto-reject on mismatch — regulator retains final decision authority in all cases
- Validation for admin users and basic users — these roles never appear on the CH register; validating them produces 100% false mismatches
- Validation on removal requests — reducing access does not need external verification
- Fuzzy company name matching — company number provides exact lookup; name search introduces ambiguity

### Architecture Approach

The integration enriches the existing organisation view route without creating new routes or pages. The `dashboard.js` organisation view already builds all the data structures needed (task lists, `submissionsByRef`, `personsByTaskKey`). Making the handler `async` and adding CH lookups after building those structures — before `res.render()` — keeps the change minimal and follows the existing "one page, all data" pattern. Three new Nunjucks includes (`ch-match.njk`, `ch-mismatch.njk`, `ch-unavailable.njk`) handle the three UI states. Template logic stays in templates; routes handle data only, consistent with the hard rule in CLAUDE.md.

**Major components:**
1. `app/lib/companies-house.js` (new) — API client: `getCompanyProfile()`, `getCompanyOfficers()`, session caching keyed by company number (`ch-company-{n}`, `ch-officers-{n}`), graceful error returns
2. `app/lib/companies-house-validation.js` (new) — Pure functions: `validatePerson()`, `normaliseName()` — no API calls, no session access; data in, result out
3. `app/routes/v2/dashboard.js` (modified) — Made `async`, adds CH lookup after building task data, passes `chValidations` object to template alongside existing context
4. `app/views/v2/includes/ch-match.njk` (new) — Match confirmation using `govukDetails` with expandable officer info
5. `app/views/v2/includes/ch-mismatch.njk` (new) — Mismatch warning using `govukWarningText` and comparison `govukTable`
6. `app/views/v2/includes/ch-unavailable.njk` (new) — Graceful fallback using `govukInsetText`
7. `app/views/v2/organisation.njk` (modified) — Includes CH validation result between person summary list and action buttons

### Critical Pitfalls

1. **Name matching false mismatches** — Build `normaliseName()` first and test against real API responses with at least 5 companies before writing any UI. Normalise: lowercase, reverse "SURNAME, Forename" to "Forename Surname", strip titles (Mr/Mrs/Dr/Prof) and suffixes (OBE, CBE, MBE, Jr, Sr). A false mismatch rate above 10% makes the feature worse than useless in user research.

2. **API unavailability crashing the prototype** — Every API call must be wrapped in try/catch with a 5-second `AbortController` timeout. If the API fails, pass `{ error: "..." }` to the template and show `ch-unavailable.njk`. Approve/reject/query buttons must remain functional regardless of CH validation status. Pre-warm the session cache for test organisations before user research sessions.

3. **Company number format mismatches causing silent 404s** — Normalise company numbers before every API call: pad numeric-only numbers to 8 digits with leading zeros ("8519077" becomes "08519077"), preserve SC/NI/OC prefixes. The existing `submissions.json` contains mixed formats — check these before assuming lookups work.

4. **Resigned officers included in matching** — Filter officer list to active-only (`resigned_on` absent or null) before name matching. Matching against a resigned officer gives false confidence; failing to match because a now-resigned officer is no longer listed creates unnecessary regulator work.

5. **Rate limiting exhausting the API key mid-session** — Cache responses in session (`ch-company-{n}`, `ch-officers-{n}`) for the session lifetime. Never call the API from list or dashboard views — only from the organisation detail view when reviewing a specific person. Handle HTTP 429 explicitly: show cached data if available, otherwise show unavailable state.

6. **API key committed to git** — Store in `.env` only (gitignored). Prototype Kit already loads it. Never hardcode in route files. Add a startup warning if the key is missing but do not crash — the prototype should run without CH features present.

## Implications for Roadmap

Research reveals a strict dependency chain. The matching algorithm is the highest-risk piece and must be independently verified before UI work begins. API client infrastructure is a prerequisite for everything else. UI work is the lowest risk and should come last. The total scope is modest: approximately 5 new files plus modifications to 2 existing files.

### Phase 1: API client and environment setup

**Rationale:** Everything else depends on a working API client. Getting auth, company number normalisation, error handling, and session caching right here prevents the most critical pitfalls. This is pure Node.js with no template work and the fastest phase to complete.

**Delivers:** `app/lib/companies-house.js` with `getCompanyProfile()` and `getCompanyOfficers()`, session caching, graceful error returns (`{ error: "..." }` never throws), `.env` setup, `.env.example` committed, company number normalisation utility.

**Addresses:** Table stakes features 1 (company profile lookup) and 2 (officer list fetch)

**Avoids:** Pitfall 6 (API key in git), Pitfall 10 (wrong auth method — HTTP Basic with key as username, empty password), Pitfall 5 (company number format), Pitfall 2 (API unavailability), Pitfall 3 (rate limiting)

### Phase 2: Validation logic and name matching

**Rationale:** Pure function module with no UI dependencies. Name matching is the highest-complexity piece; getting it right before building any UI prevents false mismatches from dominating user research. This phase produces independently testable outputs. Must include testing against real API responses for at least 5 companies from the existing submissions data.

**Delivers:** `app/lib/companies-house-validation.js` with `validatePerson()`, `normaliseName()`, role mapping lookup table (submitted roles to CH officer roles), resigned-officer filtering, and company status check logic.

**Addresses:** Table stakes features 3 (name matching), 4 (role matching), 7 (company status check)

**Avoids:** Pitfall 1 (false mismatches — normalise before comparing), Pitfall 4 (resigned officers — filter by `resigned_on`), Pitfall 11 (dissolved companies — check `company_status`), Pitfall 8 (duplicate appointments — de-duplicate by person)

### Phase 3: Route integration

**Rationale:** Make the organisation view route `async` and wire up the API client and validation logic. This is a focused change to one route file. Doing it before UI work means the data flow can be verified in the template context object before any Nunjucks is written. Verify the `chValidations` object is correctly structured by logging it before adding any templates.

**Delivers:** Modified `app/routes/v2/dashboard.js` — async handler, CH lookups using `Promise.all()` for company profile and officer list, `validatePerson()` called per pending approved-person task, `chValidations` object passed to template with `{ matched, matchedOfficer, differences, error }` per person key.

**Addresses:** Table stakes features 9 (validation on approved person detail page) and 10 (validation on add-person requests)

**Avoids:** Pitfall 9 (blocking the event loop — use `Promise.all()` not sequential `await`), Pitfall 14 (session bloat — cache minimal extracted data, not raw responses)

### Phase 4: UI components and template integration

**Rationale:** With data flowing correctly, add the three Nunjucks includes and update `organisation.njk`. This phase is the lowest risk — GOV.UK Design System components handle the complex parts. The three states (match, mismatch, unavailable) map directly to established GOV.UK patterns.

**Delivers:** `ch-match.njk` (govukDetails with expandable officer info), `ch-mismatch.njk` (govukWarningText + comparison govukTable), `ch-unavailable.njk` (govukInsetText), updated `organisation.njk` with CH validation slot between person summary list and action buttons.

**Addresses:** Table stakes features 5 (match result display), 6 (mismatch with side-by-side comparison), 8 (graceful degradation); differentiators: expandable match details, officer list display on mismatch

**Avoids:** Pitfall 7 (trading name vs registered name — show both as context, not as a comparison with pass/fail indicator)

### Phase 5: Polish and user research preparation

**Rationale:** Differentiator features plus hardening for research sessions. Pre-warming the session cache with API responses for the specific test organisations used in research ensures the prototype is robust if the API is slow.

**Delivers:** Partial match handling (amber informational state for name-match/role-mismatch), validation timestamp, consistent CH register link, pre-populated session cache for research test organisations.

**Addresses:** Differentiators: partial match handling, validation timestamp, link to register

**Avoids:** Pitfall 2 in research conditions — API unavailability does not break the session if cache is pre-warmed

### Phase Ordering Rationale

- The dependency chain is strict: API client → validation logic → route integration → UI. Each phase produces something the next phase consumes directly.
- Validation logic is isolated as its own phase because it is the highest-complexity piece. Verifying it independently (before adding UI) means a broken algorithm is easy to diagnose without template noise.
- No new routes are created at any phase — the integration enriches one existing route. This keeps the diff small and reduces the risk of breaking adjacent flows (approve/reject/query still work from `actions.js` unchanged).
- Action routes (`actions.js`) are confirmed as requiring zero changes — the regulator sees CH validation on the organisation page, decides, then clicks an action button. The action POST flow is unaffected.

### Research Flags

Phases needing attention during planning:
- **Phase 1 (API client):** Verify current Companies House API endpoint paths and response field names against the live API once an API key is obtained. Training data confidence on response shapes is MEDIUM — the auth method is confirmed via direct HTTP request but field names need live verification.
- **Phase 2 (name matching):** Test with real company numbers from `submissions.json` immediately after obtaining an API key. Verify the company numbers in the existing 125 submissions correspond to real, active companies — some may have been dissolved or may be fictitious numbers used in earlier prototype data rounds.

Phases with standard patterns (no additional research needed):
- **Phase 4 (UI components):** govukDetails, govukWarningText, govukTable, govukInsetText, govukNotificationBanner are all established patterns already used in v2. No research needed.
- **Phase 5 (polish):** Additive to established patterns. No new technical territory.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Native fetch in Node 20.19.5 verified; dotenv loading in Prototype Kit confirmed by reading server.js line 16; no new packages needed |
| Features | HIGH | Table stakes derived directly from PROJECT.md requirements and codebase analysis; CH API data structure MEDIUM (field names need live verification) |
| Architecture | HIGH | Based on direct codebase analysis of dashboard.js, actions.js, case-management.js, organisation.njk, details.njk; integration points are confirmed |
| Pitfalls | MEDIUM | CH API behaviour (rate limits, response formats, edge cases) based on training data; auth method confirmed via direct HTTP request; key pitfalls (name format, error handling, company number normalisation) are well-established |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

- **API key registration:** Confirm the registration URL (`https://developer.company-information.service.gov.uk/`) is current and that free REST API keys are still available without an approval process. Required before Phase 1 can be completed.
- **Live API response verification:** Endpoint paths, response field names, and officer name format should be verified against a live API response once a key is obtained. Do this at the start of Phase 2 before writing any validation logic.
- **Submissions company number validity:** The 125 existing submissions contain company numbers in 8-digit, SC-prefix, and OC-prefix formats. Verify that at least 5-10 correspond to real, active companies with officers so user research produces realistic results rather than 404s.
- **Rate limit confirmation:** The 600 requests/5 minutes figure is from training data (LOW confidence). Verify against current documentation. For prototype usage volumes this is unlikely to matter, but it informs the caching strategy.

## Sources

### Primary (HIGH confidence)
- Direct codebase analysis: `app/routes/v2/dashboard.js`, `app/routes/v2/actions.js`, `app/lib/case-management.js`, `app/views/v2/organisation.njk`, `app/views/v2/approved-person/details.njk`, `app/data/submissions.json` — architecture integration points, existing data fields, person types
- `node_modules/govuk-prototype-kit/server.js` line 16 — confirms `dotenv.config()` is called on startup
- Direct HTTP request to Companies House API base URL — confirms Basic Auth method via `www-authenticate` and `ch-authentication-error` response headers
- Node.js 20.19.5 runtime check — confirms native `fetch` is available

### Secondary (MEDIUM confidence)
- Companies House REST API documentation (`developer-specs.company-information.service.gov.uk`) — endpoint paths, response shapes, officer name format (training data)
- PROJECT.md milestone requirements and out-of-scope list — feature scope boundaries

### Tertiary (LOW confidence)
- Rate limit figures (600 requests/5 minutes) — training data only; verify against current API documentation before relying on this number

---
*Research completed: 2026-02-27*
*Ready for roadmap: yes*
