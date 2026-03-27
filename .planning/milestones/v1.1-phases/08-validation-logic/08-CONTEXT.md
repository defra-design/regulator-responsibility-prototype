# Phase 8: Validation Logic - Context

**Gathered:** 2026-02-27
**Status:** Ready for planning

<domain>
## Phase Boundary

Submitted person data can be automatically compared against Companies House officer records, producing match/mismatch/partial-match results despite format differences between the two data sources. This phase builds the comparison logic and result structures — the UI for displaying results is Phase 9.

</domain>

<decisions>
## Implementation Decisions

### Name matching tolerance
- Exact match only after normalisation and lowercasing — no fuzzy matching
- Normalise CH format ("SURNAME, Forename") to "Forename Surname" before comparing
- Strip common titles (Mr, Mrs, Dr, etc.) and suffixes (OBE, MBE, etc.) before comparing
- Ignore middle names — "Graham King" matches "KING, Graham James"
- Treat hyphens as part of the name — "Lloyd-Jones" only matches "Lloyd-Jones", not "Jones" or "Lloyd"

### Match result states
- Four states: green (full match), amber (partial match), red (no match), not-checked (grey)
- Green: name AND role both match
- Amber: name matches but role differs
- Red: no matching name found among CH officers
- Not-checked: person skipped (Admin/Basic type) or API unavailable
- Each result includes reason text explaining WHY — e.g. "Name matched, role differs: submitted 'Director' vs CH 'secretary'"
- Each result stores the matched Companies House officer data (name, role) alongside, enabling side-by-side comparison in Phase 9 UI

### Company status rules
- Only 'active' status is OK — all other statuses (dissolved, liquidation, administration, dormant, etc.) produce a company-level warning
- Person-level validation still runs even when company status warning is raised — caseworker gets full picture
- Company status warning is a top-level flag on the overall validation result, separate from person-level results
- Include company name comparison: submitted orgName vs CH company_name (ALL CAPS), flag mismatch as warning

### Role mapping
- Submitted roles (e.g. "Director", "Company Secretary") mapped to CH equivalents via a lookup table
- CH roles are lowercase (e.g. "director", "secretary") — lookup handles case normalisation

### Validation trigger and storage
- On demand via route — caseworker triggers validation for a specific submission
- Results stored in session data (req.session.data) keyed by submission ID
- Re-running validation overwrites previous results (no history)
- Validation only runs for persons with type "Approved person" or "Delegated person" — Admin and Basic users are skipped (marked as not-checked)

### Architecture
- Standalone validation module in lib/ (e.g. lib/person-validator.js)
- Module takes submission data + CH API response and returns structured results
- Clean separation from route handlers — testable and reusable

### Claude's Discretion
- Exact list of titles/suffixes to strip
- Role mapping lookup table entries
- Session data key naming convention
- Internal data structure shapes for results

</decisions>

<specifics>
## Specific Ideas

- Submission persons use "Forename Surname" format with roles like "Director", "Company Secretary"
- Companies House officers use "SURNAME, Forename" format with roles like "director", "secretary"
- The existing API client (lib/companies-house.js) returns `{ success, data, error, meta }` — validation module should consume this interface
- Mock data already has matching officer/person pairs (e.g. "Graham King" / "KING, Graham") for testing

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 08-validation-logic*
*Context gathered: 2026-02-27*
