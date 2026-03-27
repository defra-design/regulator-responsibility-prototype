# Phase 7: API Client and Environment - Context

**Gathered:** 2026-02-27
**Status:** Ready for planning

<domain>
## Phase Boundary

Build a Companies House API client that fetches company profiles and officer lists, with environment-based authentication, caching, error handling, and company number sanitisation. The client provides a clean interface for Phase 8 (validation logic) and Phase 9 (UI integration) to consume. No validation logic or UI work happens in this phase.

</domain>

<decisions>
## Implementation Decisions

### Fallback behaviour
- When no API key is configured, return realistic mock data that corresponds to companies already in submissions.json — so the full validation flow looks convincing end-to-end
- When API key IS configured but a live call fails (timeout, 500, etc.), return a structured error — do NOT fall back to mock data. The regulator should know the check didn't actually happen
- No force-mock toggle needed. Mock mode activates automatically when no API key is present, live mode when one is
- Prototype should start without errors when no API key is present

### Caching strategy
- In-memory cache for live API responses, keyed by company number
- Mock data bypasses the cache layer entirely (instant and free, no need to cache)
- Basic rate-limit throttle to stay within Companies House limits (600 requests per 5 minutes)

### Company number handling
- Require exact 8-character format — no auto-padding of shorter numbers
- Basic sanitisation: strip whitespace and convert to uppercase before API call
- Current submissions.json data uses all-numeric company numbers (English/Welsh format)

### Error response shape
- Granular error types: `not_found`, `timeout`, `rate_limited`, `auth_failure`, `server_error`
- `not_found` is a distinct result type, separate from errors — allows the UI to show "Company not found on Companies House" vs "Service unavailable"
- Consistent wrapper object for all responses: `{ success: true/false, data: {...}, error: {...} }`
- Error objects include both a code and a user-friendly message that the UI can display directly (e.g., `{ code: 'rate_limited', message: 'Companies House is temporarily busy. Try again shortly.' }`)

### Claude's Discretion
- Cache TTL duration (something sensible for a review session)
- Whether to include response metadata (cached, responseTime, source) in the wrapper
- Rate-limit throttle implementation approach
- Mock data structure and specific officer names/roles

</decisions>

<specifics>
## Specific Ideas

- Mock data should map to real company numbers in submissions.json so that the end-to-end demo flow (review person → check Companies House → see match/mismatch) works without an API key
- The client should be a clean module that Phase 8 can import and call with just a company number

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 07-api-client-and-environment*
*Context gathered: 2026-02-27*
