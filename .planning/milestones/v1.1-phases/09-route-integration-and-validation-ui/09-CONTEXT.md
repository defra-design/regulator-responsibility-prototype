# Phase 9: Route Integration and Validation UI - Context

**Gathered:** 2026-03-01
**Status:** Ready for planning

<domain>
## Phase Boundary

Wire Companies House validation results into the existing approved person review workflow. Regulators see match/mismatch/unavailable states inline during review, with clear visual distinction. The approve/reject flow is unchanged — validation informs but never blocks. No new review workflows are created; this integrates into the existing `approved-person-details` page.

</domain>

<decisions>
## Implementation Decisions

### Match display
- Inline green `govukTag` ("Verified") next to the person's name in the summary card header
- Expandable `govukDetails` inside the card showing side-by-side comparison: submitted data on left, matched Companies House officer on right
- Both submitted and CH data shown even on full match — full transparency for the regulator

### Mismatch display
- Warning `govukNotificationBanner` at the top of the person card section
- Side-by-side comparison below the banner: submitted data vs Companies House data, using `govukSummaryList` in a two-column grid layout

### Partial match display
- Amber warning banner with softer language ("Partial match — role differs")
- Same side-by-side comparison structure as mismatch, but only highlights the differing fields
- Visually distinct from full mismatch — amber/yellow styling, lighter tone

### Validation placement
- Validation results sit inside the person summary card — tag in header, comparison details in card body
- Validation runs automatically server-side when the page loads (no manual trigger)
- Same page and flow for both applications and add-person requests (CHUI-05 and CHUI-06 satisfied by the same page)
- Company status warning (dissolved/inactive) appears at organisation level in the org summary list at the top of the page, separate from person-level validation

### Officer list presentation
- Always-visible `govukTable` shown on mismatch and partial match only — not shown on full match
- Table columns: Name, Role, Appointed date
- Officer names formatted from CH "SURNAME, Forename" format to readable form
- On partial match, the matched officer row is highlighted (bold or visual distinction) to link the comparison to the full list

### Unavailable/error states
- API unavailable: `govukInsetText` in the person card area — "Companies House check could not be completed." Subtle, non-alarming
- Dissolved/inactive company: `govukWarningText` with exclamation icon at organisation level — strong visual signal
- All warnings are informational only — accept/reject buttons remain active in all states
- No retry mechanism — regulator refreshes the page if they want to try again

### Claude's Discretion
- Exact wording of validation messages and banner text
- Spacing and layout details within the card
- How the side-by-side comparison columns are structured within the two-thirds width constraint
- Highlighting approach for the matched officer row (bold, background colour, etc.)
- Loading state during async validation (if needed)

</decisions>

<specifics>
## Specific Ideas

- Green tag next to person name feels like the GOV.UK verified pattern — consistent with how government services show checked information
- Warning banner for mismatches should feel serious but not alarming — the regulator needs to investigate, not panic
- Officer table always visible (not behind an expand) because on mismatch the regulator actively needs this information to cross-reference
- Company dissolved warning uses the standard GOV.UK warning text pattern with the exclamation triangle — this is a serious issue that needs attention

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `person-validator.js`: Pure function module that produces structured match/mismatch/partial-match results — ready to consume in route handler
- `companies-house.js`: API client with `getCompanyProfile` and `getCompanyOfficers` — returns `{ success, data, error, meta }` wrapper with mock fallback
- `approved-person-details.njk`: Current review page with org summary list, person summary card, accept/reject buttons — integration target
- `approved-person-applications.js`: Route handler that loads person data and manages accept/reject flow — needs validation logic added
- GOV.UK components available: `govukNotificationBanner`, `govukDetails`, `govukSummaryList`, `govukWarningText`, `govukInsetText`, `govukTag`, `govukTable`

### Established Patterns
- Session-based banner display with flag clearing after display (used for accept/reject notifications)
- Summary card pattern (`govuk-summary-card`) for person details
- Organisation summary list at top of page with company details
- Data loaded from JSON + session in route handlers, passed to templates as context

### Integration Points
- Route: `GET /approved-person-applications/approved-person-details` — add validation call before render
- Template: `approved-person-details.njk` — add validation UI inside person summary card
- Template: Organisation summary list section — add company status warning
- Data: `submission.companiesHouseNumber` already present — used to look up company and officers

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 09-route-integration-and-validation-ui*
*Context gathered: 2026-03-01*
