# Phase 19: Non-submission, Outreach, and In-year Tracking - Context

**Gathered:** 2026-03-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Extend the existing certificate list tracking tab to surface non-submitters, provide a "Contact producer" action on the detail page for outreach, unify all action notes into a single activity log on the detail page, add "Late" indicators to the review tab, create a toggleable late-submissions scenario, and flag orgs needing attention based on obligation progress thresholds.

</domain>

<decisions>
## Implementation Decisions

### Non-submitter surface area (tracking tab)
- Non-submitters appear as **rows in the existing tracking tab** — no new 4th tab
- After the 31 Jan deadline, the **RAG tag is replaced by a submission status tag** ("Not submitted" / "Late" / "Submitted") for each org
- **Add a "Submission status" filter group** to tracking tab filters — checkboxes for Submitted, Not submitted, Late. Sits alongside existing RAG status, Org type, and Org name search filters
- **Post-deadline count summary** replaces the obligation count — shows non-submission count (e.g., "4 organisations have not submitted") instead of "X organisations behind on obligations"

### Contact producer flow
- **"Contact producer" action button** on the certificate detail page alongside approve/query/cancel buttons
- Single-page form with: **contact method radio** (email / phone), **email template/prompt text** above the text area (e.g., "Reminder: your certificate of compliance for 2024 was due 31 January"), **free-text area** for context on what outreach took place
- **Auto-captures date and current user** from session/RBAC — no date input or name field needed
- Supports two workflows: phone (regulator records what was said) and email (template provided, regulator can customise before sending)
- Contact also available as **direct "Contact" action link from tracking tab rows** — goes straight to the contact form for quick outreach

### Activity log (replaces Phase 18 separate sections)
- **Single "Activity log" section** on the detail page — chronological list showing all interactions
- Each entry shows: date, user, type tag (Contact / Query / Cancel / Approve), and note text
- **Replaces Phase 18's separate "Query details" and "Cancellation details" summary list sections** — all action types in one unified log
- Activity data stored in session keyed by orgId, accumulates across actions within the session

### Late submission indicators
- Review tab submission date column shows **date + "Late" tag** together for late submissions
- Detail page header summary list shows **"Late" tag next to the submission date** row
- **No prototype transition** from "Not submitted" to "Late" — both states exist in the data. Some orgs are "Not submitted", some are "Late". Regulators understand from seeing both
- **Late submissions sorted last** on the review tab (after auto-approve candidates, after standard reviews)

### Late submissions scenario mode
- **NEW REQUIREMENT:** A toggleable prototype scenario that switches the view into "late submissions" mode
- Activated via session (e.g., a scenario switcher or URL parameter)
- Clearable by clearing session data
- Shows additional late submissions appearing in the review flow after the deadline has passed

### Obligation progress flagging (COC-TRACK-02)
- **"Needs attention" tag** on tracking tab rows for orgs crossing a hardcoded threshold: <50% acquired with <3 months to deadline
- Tag appears alongside the RAG/submission status tag in the table row
- **Filterable** via tracking tab filters — add "Needs attention" as a filter option
- Org name links to detail page as normal; **separate "Contact" action link** in the row for quick outreach

### Claude's Discretion
- Exact "Needs attention" threshold implementation (the <50% / <3 months rule is the intent, but the specific calculation logic is flexible)
- Email template wording for the contact producer flow
- Activity log visual design (timeline style vs simple list)
- How the scenario mode switcher is presented to users (URL param, button, settings page)
- Tag colours for "Late", "Not submitted", "Needs attention"
- Whether the tracking tab filter panel needs restructuring to accommodate the new filters

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Certificate of compliance domain
- `app/docs/COC_OVERVIEW.md` — Certificate statutory basis, regulator review process, enforcement consequences
- `app/docs/COC_PROCESS_MAP.md` — Regulator stages including non-submission response and query handling
- `app/docs/COC_REQUIREMENTS.md` — Functional requirements including non-submission and tracking features
- `app/docs/COC_PROTOTYPING_BRIEF.md` — Theme 4: Non-submission management (lines 153-167) — filtered view, outreach recording, late submission acceptance, escalation
- `app/docs/COC_RESEARCH_FINDINGS.md` — DAERA quote on chasing producers for PRNs, enforcement context, annual cycle stages
- `app/docs/COC_MINIMUM_REGULATORY_REQUIREMENTS.md` — Section 6: Enforce non-submission, civil sanctions model

### Existing v3 certificate infrastructure
- `app/routes/v3/certificates-of-compliance.js` — Route handlers, session override mechanism, tracking tab helpers (`getAllOrgObligationsForTracking`), action POST handlers
- `app/views/v3/certificates-of-compliance/certificates-of-compliance.njk` — List page with 3 tabs, tracking tab panel with table rows
- `app/views/v3/certificates-of-compliance/certificate-details.njk` — Detail page with action buttons, banner flags, query/cancel detail sections (to be replaced by activity log)
- `app/views/v3/includes/certificates-of-compliance/filter-tracking.njk` — Tracking tab filter panel

### Shared libraries
- `app/lib/coc-utils.js` — `getObligationStatus`, `isAutoApproveCandidate`, `getMaterialBreakdown`
- `app/lib/coc-filtering.js` — Filter functions for all three tabs (review, tracking, completed)
- `app/lib/prn-obligations.js` — `calculateMaterialRAG`, `getOrgObligations`, `getOrgObligationsList` — RAG calculation and obligation data
- `app/lib/case-management.js` — `daysBetween`, `parseSubmissionDate` — date utilities

### Data files
- `app/data/certificates.json` — Certificate records including 4 "Not submitted" and 3 "Late" orgs
- `app/data/prn-obligations.json` — PRN obligation progress data per org per material
- `app/data/sla-config.json` — RAG thresholds and deadline configuration

### Prior phase patterns
- `app/routes/v2/notes.js` — Notes feature pattern (single-page form, session storage, org-keyed)
- `app/data/notes.json` — Notes data structure (keyed by orgId, array of entries)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `getAllOrgObligationsForTracking(referenceDate)` in routes file: Returns all orgs with PRN progress for tracking tab — extend to include submission status and "Needs attention" flag
- `filterCocTrackingOrgs()` in `coc-filtering.js`: Tracking tab filter function — extend with submission status and needs-attention filters
- `coc-status-overrides` session key: Phase 18's override mechanism — extend to store activity log entries alongside status changes
- `getMaterialBreakdown()`: Returns per-material data — reuse for obligation progress context in contact flow
- `calculateMaterialRAG()`: RAG calculation — use to derive "Needs attention" flag based on threshold
- v2 notes pattern: Single-page form, session storage — adapt for contact producer flow

### Established Patterns
- Session flag pattern: POST sets flag → redirect → GET reads and clears flag (all v3 actions)
- Filter state in session with tab-specific prefixes (`coc-tracking-*`)
- Table rows built with `.push()` in Nunjucks templates
- `govukCharacterCount` for free-text areas in action flows
- `govukRadios` with inline option for binary choices (email/phone)
- Auto-capture of `currentUser` from session for recording who performed an action

### Integration Points
- Extend tracking tab in `certificates-of-compliance.njk` to show submission status tags and "Needs attention" tags
- Extend `coc-filtering.js` with new filter functions for submission status and needs-attention
- Add "Contact producer" GET/POST routes in `certificates-of-compliance.js`
- Create `contact-producer.njk` template in `views/v3/certificates-of-compliance/`
- Replace query/cancel detail sections in `certificate-details.njk` with unified activity log section
- Extend tracking tab filter include with new filter groups
- Add "Contact" action link column to tracking tab table
- Add late submission sorting logic to `getReviewCertificates` helper
- Add "Late" tag rendering to review tab row template

</code_context>

<specifics>
## Specific Ideas

- The tracking tab serves a dual purpose across the annual cycle: during the year it's about PRN progress monitoring, after 31 Jan it transitions to non-submission chasing. The tag replacement (RAG → submission status) reflects this natural transition
- The contact producer flow with email template mirrors real regulator behaviour — DAERA research showed regulators "email and email and email and phone until they bought their PRNs"
- The unified activity log creates a defensible audit trail linking all regulator actions and outreach to the organisation record — important for enforcement (COC_PROTOTYPING_BRIEF line 38: "Every decision, query, and status change must be recorded")
- Late submissions sorted last because regulators should prioritise on-time submissions that have been waiting longer

</specifics>

<deferred>
## Deferred Ideas

- **Query response tracking** (QRT-01, QRT-02) — tracking whether a producer responded to a query and routing re-review back to the caseworker
- **Enforcement case management** — escalation from non-submission to formal enforcement action, sanctions tracking
- **Batch contact** — contacting multiple non-submitters at once from the tracking tab
- **Automated reminders** — system-generated contact based on thresholds without regulator intervention

</deferred>

---

*Phase: 19-non-submission-outreach-and-in-year-tracking*
*Context gathered: 2026-03-17*
