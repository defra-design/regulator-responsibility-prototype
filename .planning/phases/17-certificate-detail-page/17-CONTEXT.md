# Phase 17: Certificate Detail Page - Context

**Gathered:** 2026-03-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Single page showing everything a regulator needs to make a certificate decision — organisation identity, certificate signer with Companies House validation, per-material obligation evidence, and compliance history. This page is read-only; actions (approve, query, cancel) are Phase 18.

</domain>

<decisions>
## Implementation Decisions

### Page layout and sections
- Full-width page layout (`govuk-grid-column-full`) — gives material table breathing room
- Header uses **govukSummaryList** pattern: h1 org name, then key-value pairs for Type, Org ID, Submission date, Obligation status tag, Review status tag, Auto-approve tag (when applicable)
- Auto-approve indicator is a **tag in the header summary list** only (no notification banner) — subtle, one piece of metadata among others
- Section order below header: **Material obligations table** → **Certificate signer + CH validation** → **Compliance history**
- Obligations first because that's the core decision data (are obligations met?)

### Material obligation table
- Columns: **Material** | **Obligation (tonnes)** | **Acquired (tonnes)** | **Shortfall** | **Status tag**
- Shortfall column uses **signed numbers** format: `-270` for shortfall, `0` or small positive for met materials
- **No totals row** — overall obligation status is already in the header summary list
- **No special near-miss treatment** — all not-met materials get the same red "Not met" tag; the shortfall column shows the gap size which conveys severity (e.g., `-12` vs `-270`)
- Status tags: green "Met" / red "Not met" (same as list page)
- **Data adjustment needed**: certificates.json should NOT show any significant surplus — producers would rarely over-acquire PRNs. Met materials should have acquiredTonnes equal to or marginally above obligationTonnes

### Certificate signer and CH validation
- **Summary list** showing signer name, role, and signed date
- Below the summary list, **reuse the existing v2 person-validation.njk include** directly — it already handles all 5 states (verified, partial, no-match, not-checked, unavailable) with expandable details
- Route runs the same validation logic as v2 (person-validator.js + companies-house.js) and passes personResult/formattedOfficers to the template
- **Flag if signer differs from registration approved person**: show an inset text note "This signer differs from the approved person on the registration" — requires looking up the org in submissions.json to compare
- **CH unavailable fallback**: govukInsetText saying "Companies House check could not be completed. You can still review this certificate." — matches v2 pattern, non-blocking

### Compliance history
- **Simple govukTable** with columns: Year, Outcome (tag), Date reviewed, Reviewer
- History rows are **not clickable** — summary only, no drill-down (history records are lightweight)
- When an org has **no previous certificates**: show the heading and a message "No previous certificates. 2024 is the first compliance year under EPR." — don't hide the section

### Claude's Discretion
- Exact tag colours for review status in header (Pending, Approved, Queried, Cancelled)
- Section heading sizes and spacing between sections
- How the back link works (back to list page with tab/filter state preserved)
- Responsive behaviour on narrow viewports
- Whether the signer summary list uses action links or plain values

</decisions>

<specifics>
## Specific Ideas

- Producers would rarely have a surplus of PRNs — adjust certificates.json so acquiredTonnes is equal to or marginally above obligationTonnes for met materials, never showing large surpluses
- The shortfall column is the key decision aid — regulators need to see the gap without doing mental arithmetic
- History section always renders (even if empty) so regulators know the section exists and why it's empty for first-year orgs

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/lib/coc-utils.js`: getObligationStatus, isAutoApproveCandidate, getMaterialBreakdown — already computes per-material status, shortfall, and surplus
- `app/lib/person-validator.js`: validatePerson — name matching, role mapping, company status checking
- `app/lib/companies-house.js`: getCompanyProfile, getOfficers — API client with mock fallback
- `app/views/v2/includes/person-validation.njk`: Full CH validation UI include (5 states) — reuse directly from v2
- `app/data/certificates.json`: Certificate records with embedded signer, per-material data, and history array
- `app/data/submissions.json`: Registration records with persons array — needed for signer-vs-approved-person comparison

### Established Patterns
- v3 route modules use `registerXxxRoutes(router)` pattern, registered in `routes/v3/index.js`
- Session caching for CH validation results: `v2-validation-results` stores per-orgId results (reuse this pattern)
- Certificate data enrichment happens in route handler (getObligationStatus, getMaterialBreakdown), not in template
- List page already links to `certificate-details?orgId=` — route path is pre-wired

### Integration Points
- Add GET route for `/certificates-of-compliance/certificate-details` in `routes/v3/certificates-of-compliance.js`
- Create template at `views/v3/certificates-of-compliance/certificate-details.njk`
- Import person-validation.njk from v2 includes (cross-version include)
- Look up org in submissions.json by orgId to compare signer vs registration approved person

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 17-certificate-detail-page*
*Context gathered: 2026-03-17*
