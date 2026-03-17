# Phase 16: Certificate List and Filtering - Research

**Researched:** 2026-03-17
**Domain:** GOV.UK Prototype Kit / Nunjucks / Express / MoJ Frontend sortable tables / CoC filtering
**Confidence:** HIGH

## Summary

Phase 16 builds a certificate of compliance list page within the existing v3 regulator tool. The implementation follows well-established patterns already in the codebase: the `registration-filtering.js` library pattern for filtering, the `regulator-filter` CSS panel for UI, the `registerXxxRoutes(router)` module pattern for routes, and the MoJ sortable table `data-module="moj-sortable-table"` for column sorting.

The key architectural decisions are locked: 3 true tabs ("Certificates to review" / "Obligation tracking" / "Completed reviews"), per-tab filter panels with distinct filter groups, and reuse of existing `coc-utils.js` and `prn-obligations.js` libraries. The data foundation is complete -- `certificates.json` has 25 organisations (5 auto-approve, 13 needs-review, 4 not-submitted, 3 completed) and `prn-obligations.json` has 20 organisations with RAG data.

**Primary recommendation:** Mirror the `manage-registration` feature structure exactly (route module + filter library + view folder + filter include), adding tab state management via a `tab` query parameter that drives which data subset and filter panel to render.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- 3 true tabs: "Certificates to review" / "Obligation tracking" / "Completed reviews"
- Default landing tab: "Certificates to review" with auto-approve candidates at the top
- Filters reset on tab switch -- each tab starts fresh
- "Certificates to review" = submitted certificates needing a decision (auto-approve + not-met/partial)
- "Obligation tracking" = during-year PRN obligation progress (all orgs), using prn-obligations.json and lib/prn-obligations.js RAG calculator
- "Completed reviews" = already-actioned certificates (approved, queried, cancelled)
- Certificates to review columns: Organisation name (linked), Obligation status tag, Materials summary, Submission date, Auto-approve indicator tag
- Completed reviews columns: Same as certificates to review PLUS review outcome tag
- Obligation tracking columns: Organisation name (linked), Overall RAG status tag, Aggregated progress
- Count summary line above obligation tracking table
- Auto-approve candidates shown in same list with visual indicator tag, NOT separated
- Per-tab filter panels following v3 regulator-filter pattern (AND between groups, OR within)
- Certificates to review filters: obligation status, submission status, org type, org name/ID search
- Obligation tracking filters: RAG status, org type, org name search
- Completed reviews filters: review outcome, org name search
- Feature folder: views/v3/certificates-of-compliance/
- Route module: routes/v3/certificates-of-compliance.js using registerCocRoutes(router) pattern
- Filtering library: lib/coc-filtering.js mirroring registration-filtering.js patterns
- Entry point: "Manage certificates of compliance" link on regulator-index.njk

### Claude's Discretion
- Exact tag colours for obligation status (met/partial/not met) and auto-approve indicator
- Filter panel layout (single column vs two column within the panel)
- How to handle obligation tracking to non-submitter transition after 31 Jan
- Pagination threshold and items per page
- Empty state messaging per tab

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| COC-LIST-01 | "Manage certificates of compliance" link on regulator-index.njk | Existing link pattern documented in regulator-index.njk; add `<li>` following identical structure |
| COC-LIST-02 | New feature folder and route module using registerCocRoutes(router) pattern | v3/index.js registration pattern documented; routes/v3/manage-registration.js provides exact template |
| COC-LIST-03 | Filter panel with obligation status, submission status, text search | registration-filtering.js + filter.njk provide exact reusable pattern; per-tab filter variants needed |
| COC-LIST-04 | MOJ sortable table with sortable columns | `data-module="moj-sortable-table"` already used in v2; add to govukTable attributes + data-type on headers |
| COC-LIST-05 | Tabs categorising organisations into review/tracking/completed | govukTabs with true data separation; tab state via query param; per-tab data loading in route |
| COC-LIST-06 | Shared filtering library lib/coc-filtering.js | Mirror registration-filtering.js function signatures; per-tab filter functions needed |
| COC-LIST-07 | During-year PRN obligation progress view as tab | Reuse prn-obligations.js getOrgObligations/getOrgObligationsList; show ALL orgs (modify to include green) |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Framework | Project standard |
| GOV.UK Frontend | v5.13.0 | Components (govukTable, govukTabs, govukCheckboxes, govukTag) | Project standard |
| MoJ Frontend | v8 | Sortable table enhancement | Already installed, used in v2 |
| Express.js | (bundled) | Route handling | Project standard |
| Nunjucks | (bundled) | Templating | Project standard |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| app/lib/coc-utils.js | existing | getObligationStatus, isAutoApproveCandidate, getMaterialBreakdown | Derive certificate display values |
| app/lib/prn-obligations.js | existing | calculateMaterialRAG, getOrgObligations, getOrgObligationsList | Obligation tracking tab data |
| app/lib/registration-filtering.js | existing | buildPagination (reuse directly) | Pagination on all tabs |

## Architecture Patterns

### Recommended Project Structure
```
app/
  routes/v3/
    certificates-of-compliance.js    # Route module with registerCocRoutes(router)
    index.js                          # Add import + registration call
  views/v3/
    certificates-of-compliance/
      certificates-of-compliance.njk  # Main list page with tabs
    includes/
      certificates-of-compliance/
        filter-review.njk             # Filter panel for "Certificates to review" tab
        filter-tracking.njk           # Filter panel for "Obligation tracking" tab
        filter-completed.njk          # Filter panel for "Completed reviews" tab
        review-table-rows.njk         # Table row builder for review tab
        tracking-table-rows.njk       # Table row builder for tracking tab
        completed-table-rows.njk      # Table row builder for completed tab
    regulator-index.njk               # Add entry point link
  lib/
    coc-filtering.js                  # Filtering library (per-tab filter/clear/hasActive)
```

### Pattern 1: Tab State Management via Query Parameter
**What:** Use `?tab=review|tracking|completed` query parameter to control which tab is active. Each tab loads a distinct data subset and renders a distinct filter panel.
**When to use:** When tabs represent fundamentally different data views, not just filtered variants of the same data.
**Example:**
```javascript
// In route handler
router.get('/certificates-of-compliance/certificates-of-compliance', (req, res) => {
  const version = getVersion(req)
  const activeTab = req.query.tab || 'review'  // Default to review tab

  let tabData, filterValues, hasFilters

  if (activeTab === 'review') {
    filterValues = getCocReviewFilterValues(req.session.data || {})
    const allReviewCerts = getReviewCertificates(certificates)  // Submitted + Pending
    tabData = filterCocReviewCertificates(allReviewCerts, filterValues)
    hasFilters = hasActiveCocReviewFilters(filterValues)
  } else if (activeTab === 'tracking') {
    filterValues = getCocTrackingFilterValues(req.session.data || {})
    tabData = getTrackingData(referenceDate)  // From prn-obligations.js
    tabData = filterCocTrackingOrgs(tabData, filterValues)
    hasFilters = hasActiveCocTrackingFilters(filterValues)
  } else if (activeTab === 'completed') {
    filterValues = getCocCompletedFilterValues(req.session.data || {})
    const allCompleted = getCompletedCertificates(certificates)
    tabData = filterCocCompletedCertificates(allCompleted, filterValues)
    hasFilters = hasActiveCocCompletedFilters(filterValues)
  }

  res.render(`${version}/certificates-of-compliance/certificates-of-compliance`, {
    version, activeTab, tabData, hasFilters, /* pagination etc */
  })
})
```

### Pattern 2: Per-Tab Filter Libraries
**What:** `coc-filtering.js` exports separate get/filter/hasActive/clear function sets per tab, prefixed by tab name.
**When to use:** When each tab has different filter groups that should not interfere with each other.
**Example:**
```javascript
// coc-filtering.js -- mirrors registration-filtering.js structure

// --- Review tab filters ---
function getCocReviewFilterValues(sessionData) {
  return {
    selectedObligationStatuses: sessionData['coc-obligation-status'] || [],
    selectedSubmissionStatuses: sessionData['coc-submission-status'] || [],
    selectedOrgTypes: sessionData['coc-org-type'] || [],
    searchName: sessionData['coc-organisation-name'] || ''
  }
}

function filterCocReviewCertificates(certificates, filterValues) { /* ... */ }
function hasActiveCocReviewFilters(filterValues) { /* ... */ }
function clearCocReviewFilters(sessionData) {
  delete sessionData['coc-obligation-status']
  delete sessionData['coc-submission-status']
  delete sessionData['coc-org-type']
  delete sessionData['coc-organisation-name']
}

// --- Tracking tab filters ---
function getCocTrackingFilterValues(sessionData) { /* ... */ }
// ... etc for each tab
```

### Pattern 3: MOJ Sortable Table Integration
**What:** Add `data-module="moj-sortable-table"` attribute to `govukTable` and `data-type` attributes on header cells for sort type.
**When to use:** Any table where users benefit from column sorting.
**Example:**
```nunjucks
{{ govukTable({
  caption: "Certificates to review",
  captionClasses: "govuk-table__caption--m",
  head: [
    { text: "Organisation", attributes: { "aria-sort": "ascending" } },
    { text: "Obligation status", attributes: { "aria-sort": "none" } },
    { text: "Materials summary", attributes: { "aria-sort": "none" } },
    { text: "Submission date", attributes: { "aria-sort": "none", "data-type": "date" } },
    { text: "Auto-approve", attributes: { "aria-sort": "none" } }
  ],
  rows: tableRows,
  attributes: { "data-module": "moj-sortable-table" }
}) }}
```
**Key detail:** The MoJ sortable table uses `aria-sort` attributes on `<th>` elements to enable sorting. Set the default sort column to `"ascending"` and all others to `"none"`. The `data-type` attribute controls sort behaviour: `"date"` for date parsing, `"numeric"` for number sorting, default is alphabetical string sort.

### Pattern 4: Filter Panel with Tab-Specific Form Action
**What:** Each tab's filter form POSTs to a tab-specific action URL that preserves the tab context.
**Example:**
```nunjucks
{# filter-review.njk #}
<div class="govuk-!-padding-4 regulator-filter">
  <div class="govuk-grid-row">
    <div class="govuk-grid-column-full">
      <h2 class="govuk-heading-m">Filter options</h2>
      <form method="post" action="/{{ version }}/certificates-of-compliance/certificates-of-compliance?tab=review">
        {# Obligation status checkboxes #}
        {{ govukCheckboxes({ name: "coc-obligation-status", ... }) }}
        {# Submission status checkboxes #}
        {{ govukCheckboxes({ name: "coc-submission-status", ... }) }}
        {# Org type checkboxes #}
        {{ govukCheckboxes({ name: "coc-org-type", ... }) }}
        {# Org name search #}
        {{ govukInput({ name: "coc-organisation-name", ... }) }}
        <div class="govuk-button-group govuk-!-margin-bottom-0">
          {{ govukButton({ text: "Apply filters" }) }}
          {{ govukButton({
            text: "Clear filters",
            href: "/" ~ version ~ "/certificates-of-compliance/certificates-of-compliance-clear?tab=review",
            classes: "govuk-button--inverse",
            type: "button"
          }) }}
        </div>
      </form>
    </div>
  </div>
</div>
```

### Pattern 5: Data Derivation at Route Level
**What:** Derive obligation status, auto-approve candidacy, and material summary in the route handler using coc-utils.js, then pass enriched objects to templates. Never derive in templates.
**Example:**
```javascript
function getReviewCertificates(allCerts) {
  return Object.values(allCerts)
    .filter(c => c.submissionStatus !== 'Not submitted' && c.reviewStatus === 'Pending')
    .map(c => {
      const breakdown = getMaterialBreakdown(c.materials)
      const metCount = breakdown.filter(m => m.status === 'met').length
      return {
        ...c,
        obligationStatus: getObligationStatus(c.materials),
        isAutoApprove: isAutoApproveCandidate(c),
        materialsSummary: `${metCount} of ${breakdown.length} met`,
        materialBreakdown: breakdown
      }
    })
}
```

### Pattern 6: Obligation Tracking Tab Using PRN Data
**What:** The tracking tab uses `prn-obligations.json` (live during-year data) via the existing `prn-obligations.js` module, NOT certificates.json. This shows all organisations with their RAG progress.
**When to use:** The tracking tab.
**Key difference from existing getOrgObligationsList:** The existing function excludes green orgs. For this tab, show ALL orgs including green. Either add a parameter to the existing function or create a wrapper.
**Example:**
```javascript
function getAllOrgObligationsForTracking(referenceDate) {
  // Similar to getOrgObligationsList but includes green orgs
  const obligations = prnData.obligations || {}
  const result = []
  for (const orgId of Object.keys(obligations)) {
    const orgResult = getOrgObligations(orgId, referenceDate)
    if (!orgResult) continue
    // ... classify worst status, calculate aggregatedPercent
    // Do NOT skip green orgs
    result.push({ orgId, orgName, worstStatus, aggregatedPercent, ... })
  }
  return result
}
```

### Anti-Patterns to Avoid
- **Shared filter session keys across tabs:** Use tab-prefixed session keys (e.g., `coc-obligation-status` vs `coc-tracking-rag-status`) to prevent filter state leaking between tabs
- **Deriving obligation status in templates:** Always compute in route handler using coc-utils.js
- **Building HTML in routes:** Pass data objects; let Nunjucks templates handle all markup
- **Single filter clear route for all tabs:** Need separate clear logic per tab (or a tab parameter on the clear route)

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Obligation status derivation | Custom status logic | `coc-utils.js` getObligationStatus | Already handles all edge cases (empty materials, partial, met, not-met) |
| Auto-approve detection | Custom eligibility check | `coc-utils.js` isAutoApproveCandidate | Encodes business rule: all-met + Pending + Submitted (not Late) |
| Material breakdown | Manual material iteration | `coc-utils.js` getMaterialBreakdown | Returns sorted, enriched objects with shortfall/surplus |
| RAG calculation | Custom RAG logic | `prn-obligations.js` calculateMaterialRAG | Time-weighted gap algorithm with threshold config |
| Pagination | Custom page calculation | `registration-filtering.js` buildPagination | GOV.UK Design System compatible, handles ellipsis |
| Column sorting | Custom JS sort | MoJ `data-module="moj-sortable-table"` | Client-side sorting with aria-sort, data-type support |

## Common Pitfalls

### Pitfall 1: Filter State Leaking Between Tabs
**What goes wrong:** Filters set on one tab affect results on another tab because they share session keys.
**Why it happens:** Using generic filter key names like `obligation-status` instead of tab-prefixed names.
**How to avoid:** Prefix ALL filter session keys with `coc-` and use distinct names per tab: `coc-obligation-status` (review), `coc-tracking-rag-status` (tracking), `coc-completed-outcome` (completed). On tab switch, do NOT clear other tabs' filters -- just render the active tab's data with its own filters.
**Warning signs:** Switching tabs shows unexpected filtered results.

### Pitfall 2: Sort Attribute on Wrong Element
**What goes wrong:** MoJ sortable table doesn't initialise or sort headers are not clickable.
**Why it happens:** `aria-sort` must be on `<th>` elements (header cells), and `data-module="moj-sortable-table"` must be on the `<table>` element. When using govukTable macro, `attributes` on head items go on `<th>`, `attributes` on the table config go on `<table>`.
**How to avoid:** Use `attributes: { "aria-sort": "none" }` on each head item, and `attributes: { "data-module": "moj-sortable-table" }` on the table config object.
**Warning signs:** Table renders but headers are not clickable.

### Pitfall 3: Obligation Tracking Tab Data Source Confusion
**What goes wrong:** Using certificates.json for the tracking tab instead of prn-obligations.json, showing stale point-in-time data.
**Why it happens:** Certificates contain a snapshot of obligation data at submission time. The tracking tab needs live progress data.
**How to avoid:** Always load tracking tab data from prn-obligations.js functions, never from certificates.json.
**Warning signs:** Tracking tab shows different numbers than the v2 PRN dashboard for the same org.

### Pitfall 4: Nunjucks govukTabs Label Limitation
**What goes wrong:** Trying to use HTML (like govukTag) inside govukTabs label property -- HTML gets escaped.
**Why it happens:** The govukTabs macro renders labels with `{{ item.label }}` not `{{ item.label | safe }}`.
**How to avoid:** Use plain text tab labels as specified in CONTEXT.md: "Certificates to review", "Obligation tracking", "Completed reviews". If count badges are wanted, build custom tab markup using `govuk-tabs` CSS classes.
**Warning signs:** HTML tags appearing as visible text in tab labels.

### Pitfall 5: Not-Submitted Orgs in Review Tab
**What goes wrong:** Not-submitted organisations appearing in the "Certificates to review" tab.
**Why it happens:** Forgetting to filter by submissionStatus when building the review data set.
**How to avoid:** Review tab only shows certificates where `submissionStatus !== 'Not submitted'` AND `reviewStatus === 'Pending'`. Not-submitted orgs surface in the obligation tracking tab naturally (they have PRN obligations but no certificate).
**Warning signs:** Orgs with no submission date showing in the review table.

### Pitfall 6: Pagination with Client-Side Sorting
**What goes wrong:** User sorts a column but sorting only applies to the current page, not the full dataset.
**Why it happens:** MoJ sortable table is client-side JS; pagination is server-side.
**How to avoid:** For 25 certificates (and ~20 tracking orgs), pagination is unlikely to be needed. Set a generous items-per-page (e.g., 50) or omit pagination entirely given the small dataset. If pagination is needed, accept that sorting is per-page only (common prototype trade-off).
**Warning signs:** User sorts and sees items re-ordered only within the visible page.

## Code Examples

### Entry Point Link on regulator-index.njk
```nunjucks
{# Add to the <ul> list on regulator-index.njk #}
<li>
  <a class="govuk-link govuk-body-l govuk-!-font-weight-bold govuk-link--no-visited-state" href="certificates-of-compliance/certificates-of-compliance">Manage certificates of compliance</a>
  <p class="govuk-body govuk-!-margin-top-2">Review and approve annual certificates of compliance for packaging obligations</p>
</li>
```

### Route Module Registration in index.js
```javascript
// Add to routes/v3/index.js
const { registerCocRoutes } = require('./certificates-of-compliance');
registerCocRoutes(router);
```

### Tag Colour Recommendations (Claude's Discretion)
```nunjucks
{# Obligation status tags #}
{% if cert.obligationStatus == 'met' %}
  {{ govukTag({ text: "Met", classes: "govuk-tag--green" }) }}
{% elif cert.obligationStatus == 'partial' %}
  {{ govukTag({ text: "Partial", classes: "govuk-tag--yellow" }) }}
{% elif cert.obligationStatus == 'not-met' %}
  {{ govukTag({ text: "Not met", classes: "govuk-tag--red" }) }}
{% endif %}

{# Auto-approve indicator #}
{% if cert.isAutoApprove %}
  {{ govukTag({ text: "Auto-approve", classes: "govuk-tag--turquoise" }) }}
{% endif %}

{# Review outcome tags (completed tab) #}
{% if cert.reviewStatus == 'Approved' %}
  {{ govukTag({ text: "Approved", classes: "govuk-tag--green" }) }}
{% elif cert.reviewStatus == 'Queried' %}
  {{ govukTag({ text: "Queried", classes: "govuk-tag--purple" }) }}
{% elif cert.reviewStatus == 'Cancelled' %}
  {{ govukTag({ text: "Cancelled", classes: "govuk-tag--red" }) }}
{% endif %}

{# RAG status tags (tracking tab) #}
{% if org.worstStatus == 'red' %}
  {{ govukTag({ text: "Behind", classes: "govuk-tag--red" }) }}
{% elif org.worstStatus == 'amber' %}
  {{ govukTag({ text: "At risk", classes: "govuk-tag--yellow" }) }}
{% elif org.worstStatus == 'green' %}
  {{ govukTag({ text: "On track", classes: "govuk-tag--green" }) }}
{% endif %}
```

### Obligation Status Sort Order for MOJ Sortable Table
The sortable table sorts alphabetically by default. To get severity-based sorting (not met > partial > met), use a `data-sort-value` attribute:
```nunjucks
{% set obligationHtml %}
  {% if cert.obligationStatus == 'not-met' %}
    <span data-sort-value="1">{{ govukTag({ text: "Not met", classes: "govuk-tag--red" }) }}</span>
  {% elif cert.obligationStatus == 'partial' %}
    <span data-sort-value="2">{{ govukTag({ text: "Partial", classes: "govuk-tag--yellow" }) }}</span>
  {% elif cert.obligationStatus == 'met' %}
    <span data-sort-value="3">{{ govukTag({ text: "Met", classes: "govuk-tag--green" }) }}</span>
  {% endif %}
{% endset %}

{# Use html property in table row cell #}
{ html: obligationHtml }
```

### Empty State Messaging (Claude's Discretion)
```nunjucks
{# Review tab empty state #}
{% if activeTab == 'review' %}
  <p class="govuk-body">No certificates match your filters.</p>
  {% if hasFilters %}
    <p class="govuk-body">
      <a href="/{{ version }}/certificates-of-compliance/certificates-of-compliance-clear?tab=review" class="govuk-link">Clear filters</a> to see all certificates.
    </p>
  {% else %}
    <p class="govuk-body">There are no certificates awaiting review.</p>
  {% endif %}
{% endif %}

{# Tracking tab empty state #}
{% if activeTab == 'tracking' %}
  <p class="govuk-body">No organisations match your filters.</p>
{% endif %}

{# Completed tab empty state #}
{% if activeTab == 'completed' %}
  <p class="govuk-body">No completed reviews found.</p>
{% endif %}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Custom sort JS | MoJ sortable table `data-module` | MoJ Frontend v8 | Drop-in enhancement on govukTable |
| Monolithic filter function | Per-tab filter functions | This phase | Each tab has independent filter state |
| Single status field | Two-status model (submission + obligation) | Phase 15 decision | Must always show both separately |

## Open Questions

1. **Obligation tracking tab -- showing all orgs including green**
   - What we know: Existing `getOrgObligationsList()` excludes green orgs by design (dashboard only shows red/amber)
   - What's unclear: Whether to modify the existing function or create a new one
   - Recommendation: Create a new function `getAllOrgObligationsForTracking()` in the route handler that includes green orgs, rather than modifying the shared library function that v2 depends on

2. **PRN data overlap with certificate data**
   - What we know: Only 3 of 25 certificate orgs have PRN data (orgIds 123456, 131415, 424344)
   - What's unclear: Whether tracking tab should show all 20 PRN orgs or only those with certificates
   - Recommendation: Show all 20 PRN orgs in tracking tab (it represents ALL orgs with obligations, regardless of certificate submission). The tracking tab is about obligation progress, not certificate status.

3. **Post-31-Jan non-submitter transition**
   - What we know: After the deadline, non-submitters should surface prominently
   - What's unclear: Whether to auto-detect based on date or show a static note
   - Recommendation: Add a conditional info banner at the top of the tracking tab: "The 31 January deadline has passed. Organisations without a submitted certificate may be subject to enforcement action." Show this when current date > 31 Jan of certification year. This is a simple date check, not a mode switch.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual testing (prototype) |
| Config file | none |
| Quick run command | `npm run dev` then manual browser testing |
| Full suite command | N/A -- prototype uses manual testing |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| COC-LIST-01 | Link appears on regulator-index.njk | manual | Navigate to /v3/regulator-index | N/A |
| COC-LIST-02 | Feature folder and route module exist | manual | Navigate to /v3/certificates-of-compliance/certificates-of-compliance | N/A |
| COC-LIST-03 | Filter panel with correct checkboxes | manual | Apply filters on review tab, verify results narrow | N/A |
| COC-LIST-04 | MOJ sortable table columns clickable | manual | Click column headers, verify sort order changes | N/A |
| COC-LIST-05 | Three tabs with correct data subsets | manual | Click each tab, verify data matches expected subset | N/A |
| COC-LIST-06 | coc-filtering.js handles AND/OR logic | manual | Apply multi-group filters, verify AND between groups | N/A |
| COC-LIST-07 | Obligation tracking tab shows PRN data | manual | Click tracking tab, verify RAG tags and progress | N/A |

### Sampling Rate
- **Per task commit:** `npm run dev` + manual verify in browser
- **Per wave merge:** Full manual walkthrough of all 3 tabs with filter application
- **Phase gate:** All 7 requirements manually verified

### Wave 0 Gaps
None -- no automated test infrastructure for this prototype project.

## Sources

### Primary (HIGH confidence)
- Codebase: `app/lib/registration-filtering.js` -- full filtering pattern with 9 exported functions
- Codebase: `app/lib/coc-utils.js` -- obligation status derivation (3 functions)
- Codebase: `app/lib/prn-obligations.js` -- RAG calculator (5 functions)
- Codebase: `app/routes/v3/manage-registration.js` -- route module pattern with registerXxxRoutes
- Codebase: `app/routes/v3/index.js` -- route registration pattern
- Codebase: `app/views/v3/includes/manage-registration/filter.njk` -- filter panel template pattern
- Codebase: `app/views/v3/manage-registration/manage-registration.njk` -- list page pattern
- Codebase: `app/views/v3/regulator-index.njk` -- entry point link pattern
- Codebase: `app/views/v2/includes/org-tasks-table.njk` -- MoJ sortable table usage pattern
- Codebase: `app/data/certificates.json` -- 25 orgs, status distribution verified
- Codebase: `app/data/prn-obligations.json` -- 20 orgs with material obligations

### Secondary (MEDIUM confidence)
- `app/docs/MOJ_FRONTEND.md` -- MoJ component reference and setup requirements
- `.planning/phases/16-certificate-list-and-filtering/16-CONTEXT.md` -- locked decisions

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - all libraries already in use in the project
- Architecture: HIGH - directly mirrors existing v3 patterns (manage-registration)
- Pitfalls: HIGH - identified from direct codebase analysis and known Nunjucks/MoJ limitations

**Research date:** 2026-03-17
**Valid until:** 2026-04-17 (stable -- no external dependency changes expected)
