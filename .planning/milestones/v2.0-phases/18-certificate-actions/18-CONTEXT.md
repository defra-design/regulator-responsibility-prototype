# Phase 18: Certificate Actions - Context

**Gathered:** 2026-03-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Approve, query, and cancel actions for certificates of compliance. Each action has its own page/flow, uses the v3 session flag pattern for status updates and success banners, and stores action details (reasons, queried materials) in session. The detail page shows contextual actions based on current review status. List page reflects status changes via session overrides.

</domain>

<decisions>
## Implementation Decisions

### Action flow structure
- **Three action buttons below header summary list** on the detail page — green primary "Approve", grey secondary "Query", red warning "Cancel". All visible in a row. Follows Phase 4 three-button hierarchy pattern
- Buttons appear between the header summary list and the material obligations table — regulator sees status + actions before scrolling to evidence
- **Approve flow**: separate confirm page with heading "Are you sure you want to approve this certificate for [OrgName]?", single green "Approve certificate" button + Cancel link. No yes/no radio (Phase 4 confirm-button-only pattern)
- **Query and cancel flows**: each has its own separate page (see sections below)
- **Contextual actions by status**: already-actioned certificates show different actions based on current review status, not hidden buttons. E.g., approved certs could show "Revoke"; queried certs could show "Re-review". Claude has discretion on exactly which contextual actions appear per status — keep it simple for a prototype

### Query form design
- **Single page** with material checkboxes + required free-text reason + "Send query" button. No check-your-answers step
- **Material checkboxes always shown** regardless of obligation status (even met certificates can be queried for data quality concerns)
- **Not-met materials pre-selected** via `checked` attribute — regulator can deselect if they only want to query specific materials. Met materials unchecked by default
- Each checkbox label shows material name and shortfall amount (e.g., "Plastic — shortfall of 270 tonnes")
- **Required free-text reason** below checkboxes using `govukCharacterCount` — "Why are you querying this certificate?"
- Query data stored in session: queried material keys, reason text, date actioned

### Cancel and re-submission
- **Single page** with required free-text reason (`govukCharacterCount`) + yes/no radio "Do you want to request a re-submission?" + red "Cancel certificate" button. No check-your-answers step
- **Re-submission requested** is a visual indicator only — a tag on list and detail pages. No actual re-submission flow (QRT-01/QRT-02 are explicitly deferred future requirements)
- Review status stays "Cancelled" — no fourth "Awaiting re-submission" status. The re-submission requested flag is a boolean alongside the status
- Cancel data stored in session: reason text, re-submission requested (boolean), date actioned

### Post-action experience
- **Redirect to detail page** with success banner after any action (already pre-wired in Phase 17 with `coc-just-approved`, `coc-just-queried`, `coc-just-cancelled` session flags)
- **Banner text includes email note**: "Certificate approved for [OrgName]. The organisation has been notified by email." Consistent with Phase 4 pattern
- **Query/cancel details section** appears on the detail page between header summary and material table — only visible on queried/cancelled certificates. Shows: reason text, queried materials (for query), re-submission status (for cancel), date actioned
- **Session-only status override** for list page: session flag temporarily overrides the certificate's review status for display. Actioned cert appears in Completed tab for the current session. Tab counts update accordingly. JSON data unchanged (prototype pattern)

### Review tab sorting (COC-ACT-04)
- Certificates with all obligations met (auto-approve candidates) are already sorted first on the review tab (implemented in Phase 16's `getReviewCertificates` helper)
- No additional sorting changes needed for Phase 18

### Claude's Discretion
- Exact contextual actions shown per review status (e.g., what actions appear on approved/queried/cancelled certificates)
- Character count limit for reason textareas
- Page heading wording for query and cancel pages
- How the back link on action pages works (detail page URL with orgId)
- Whether the "date actioned" shown in the query/cancel details section uses a hardcoded "today" or derives from session

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Certificate of compliance domain
- `app/docs/COC_OVERVIEW.md` — Certificate statutory basis (Regs 41 and 56), regulator review process, enforcement consequences
- `app/docs/COC_PROCESS_MAP.md` — Regulator stages: review and verification, query handling, enforcement, non-submission response
- `app/docs/COC_REQUIREMENTS.md` — Functional requirements for the CoC feature including certificate actions
- `app/docs/COC_PROTOTYPING_BRIEF.md` — Design direction, pain points mapped to prototype responses

### Existing v3 action patterns
- `app/routes/v3/manage-registration.js` lines 420-505 — Grant and refuse flows with session flag pattern (`justGrantedRef`, `justRefusedRef`)
- `app/routes/v3/certificates-of-compliance.js` lines 310-437 — Certificate detail route with pre-wired banner flags (`coc-just-approved/queried/cancelled`)

### Existing templates
- `app/views/v3/certificates-of-compliance/certificate-details.njk` — Detail page with banner placeholders and header summary list
- `app/views/v3/certificates-of-compliance/certificates-of-compliance.njk` — List page with tabs, filter panels, and table rows

### Shared libraries
- `app/lib/coc-utils.js` — `getObligationStatus`, `isAutoApproveCandidate`, `getMaterialBreakdown`
- `app/lib/coc-filtering.js` — Filter functions for all three tabs

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `coc-just-approved/queried/cancelled` session flags: Already wired in the detail route handler (lines 409-416) with banner display and flag clearing in the template
- `getReviewCertificates()` helper: Already sorts auto-approve candidates first (Phase 16)
- `getMaterialBreakdown()`: Returns per-material data with `status`, `shortfall`, `materialLabel` — can drive the query form's checkbox labels
- v3 grant/refuse POST handlers: Pattern for extracting ref from query/body/referer, setting session flags, and redirecting

### Established Patterns
- Session flag pattern: POST sets flag → redirect to detail → GET reads flag → renders banner → deletes flag
- Action pages in v3: GET renders form page, POST processes form and sets flag then redirects
- `govukCharacterCount` for reason textareas in negative action flows (v2 Phase 4 pattern)
- Review status values: "Pending", "Approved", "Queried", "Cancelled" (Phase 15 data model)

### Integration Points
- Add POST routes for approve, query, cancel in `routes/v3/certificates-of-compliance.js`
- Add GET routes for query and cancel form pages
- Create templates: `approve-certificate.njk`, `query-certificate.njk`, `cancel-certificate.njk` in `views/v3/certificates-of-compliance/`
- Update `certificate-details.njk` to add action buttons and query/cancel details section
- Session override mechanism for list page status display (modify `getReviewCertificates` and `getCompletedCertificates` to check session)

</code_context>

<specifics>
## Specific Ideas

- Approve is deliberately lightweight (single confirm page, no form fields) because certificates with all obligations met should be fast to process — the regulator has already seen the evidence on the detail page
- Query form pre-selects not-met materials because the common case is querying all shortfalls — regulator just needs to add a reason and submit
- Cancel includes the re-submission option because some cancellations are terminal (fraud, ceased trading) while others expect corrective action
- Contextual actions on already-actioned certificates make the prototype feel more realistic — regulators reviewing completed work can see what next steps would be available

</specifics>

<deferred>
## Deferred Ideas

- **Query response tracking** (QRT-01, QRT-02) — tracking whether a producer responded to a query and routing re-review back to the caseworker. Explicitly future requirements
- **Re-submission flow** — actual re-submission process after a cancelled certificate. Out of scope; only the "Re-submission requested" indicator is in scope
- **Batch approve** — approving multiple auto-approve candidates at once from the list page. Would be a separate phase if needed

</deferred>

---

*Phase: 18-certificate-actions*
*Context gathered: 2026-03-17*
