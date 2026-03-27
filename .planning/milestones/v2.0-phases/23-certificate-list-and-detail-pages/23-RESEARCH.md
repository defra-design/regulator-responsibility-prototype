# Phase 23: Certificate list and detail pages - Research

**Researched:** 2026-03-24
**Domain:** GOV.UK Prototype Kit - Nunjucks views, Express routes, MoJ sortable table, certificate data
**Confidence:** HIGH

## Summary

Phase 23 builds two pages within the MVP scaffold created by Phase 22: a certificate list page with three tabs (Awaiting review, Not yet submitted, Completed) and a certificate detail page showing declaration, contact, signer, and per-material obligation breakdown. The exploration prototype already has fully working versions of both pages, so this phase is primarily an adaptation exercise -- reusing proven patterns while stripping out exploration-only features (allocation, checkboxes, scenario mode, CH validation, sub-navigation, activity log).

The MVP route module (`app/routes/v3/mvp-coc.js`) and view folder (`app/views/v3/mvp/coc/`) already exist from Phase 22. The scaffold includes a basic list page placeholder and data loading with `getObligationStatus` enrichment. Phase 23 extends this with tab filtering, search, and the detail page route.

**Primary recommendation:** Copy the exploration's tab filtering logic and table markup directly into the MVP, removing the columns and features listed in CONTEXT.md decisions D-03/D-04. For the detail page, flatten the sub-navigation sections into a single scrollable page with summary list, declaration statement, and materials table.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Reuse the exploration's tab-based approach: 3 tabs (Awaiting review, Not yet submitted, Completed) with MoJ sortable table and search
- **D-02:** Keep notification badges on tabs showing item counts per tab
- **D-03:** Strip all other exploration extras: no assign bar, no checkboxes, no filter panels, no scenario mode, no contact action
- **D-04:** Simplify columns -- remove 'Assigned to' and 'Actioned by' since allocation is out of scope. Keep: Organisation, Type, Obligation status, Submission date (varying per tab as exploration does)
- **D-05:** Match exploration's per-tab column pattern: different columns shown per tab (review tab shows obligation + submission date, completed tab shows obligation + outcome, etc.)
- **D-06:** Single scrollable page -- no MoJ sub-navigation
- **D-07:** Header summary list includes approved person details (name, role, signed date) and contact details alongside certificate info (type, org ID, submitted date, obligation status, review status)
- **D-08:** Summary list uses visual section breaks -- certificate info rows first, then a heading before person/contact rows
- **D-09:** Below the summary list: declaration statement section (whether producer declared compliance or non-compliance, date signed), then materials obligation table
- **D-10:** No action buttons in Phase 23 -- accept/cancel come in Phase 24
- **D-11:** MoJ sortable table with clickable column headers (`data-module="moj-sortable-table"`, `aria-sort`) -- same as exploration
- **D-12:** All columns sortable via header click, meeting LIST-04 naturally since obligation column is sortable
- **D-13:** Two-status model displayed per tab matching exploration pattern: obligation tags (Met/Not met) and review status vary by tab context
- **D-14:** Reuse exploration's materials table exactly: Material, Recycling obligations to meet, Tonnage accepted, Tonnage outstanding, Status -- with totals row
- **D-15:** Approved person shown in header summary list (no separate signer section, no CH validation)
- **D-16:** No Companies House validation on signer -- MVP shows signer info only (per out-of-scope decision)

### Claude's Discretion
- Route file internal structure and helper organisation
- How to structure the declaration statement section (inset text, summary list, or panel)
- Exact column set per tab (should follow exploration pattern but adapt for no-allocation columns)
- Session key naming within the `mvp-coc-` namespace

### Deferred Ideas (OUT OF SCOPE)
- "Add CSV export to CoC portfolio view" -- matched as todo, not in MVP scope
- "Add Certificate of Compliance review workflow" -- the todo covers the broader workflow; Phase 23 handles list/detail only, actions are Phase 24
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| LIST-01 | Regulator can view a list of all certificates/statements with their submission status | Tab-based list page with `submissionStatus` column/context per tab; exploration pattern verified |
| LIST-02 | Regulator can view whether each producer/CS has submitted their certificate/statement | "Not yet submitted" tab shows unsubmitted orgs; "Awaiting review" tab shows submitted ones |
| LIST-03 | Regulator can view each producer/CS's progress towards meeting recycling obligations | Obligation status tags (Met/Not met) displayed in table; `getObligationStatus` from `coc-utils.js` |
| LIST-04 | Regulator can sort the list by met/not met status | MoJ sortable table with `aria-sort` headers and `data-sort-value` on obligation cells |
| DETAIL-01 | Regulator can view a submitted declaration of compliance showing whether obligations have been met or not met | Detail page declaration section + obligation status in summary list |
| DETAIL-02 | Regulator can view the contact details of the producer/CS on the certificate/statement | `cert.contact` object (name, role, email, phone) rendered in summary list section |
| DETAIL-03 | Regulator can view the approved person who signed the certificate/statement | `cert.signer` object (name, role, signedDate) rendered in summary list section |
| DETAIL-04 | Regulator can view per-material obligation progress on the certificate | Materials table from `detail-materials.njk` pattern with `getMaterialBreakdown` |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Application framework | Project standard |
| GOV.UK Frontend | v5.13.0 | Design system components | Project standard |
| MoJ Frontend | v8 | Sortable table, notification badge | Already used in exploration |
| Nunjucks | (bundled) | Templating | Project standard |
| Express | (bundled) | Routing | Project standard |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `coc-utils.js` | project lib | `getObligationStatus`, `getMaterialBreakdown` | All certificate data enrichment |

### Alternatives Considered
None -- all technologies are locked by the existing project stack.

## Architecture Patterns

### Recommended Project Structure
```
app/
├── routes/v3/mvp-coc.js          # Extended with list + detail handlers
├── views/v3/mvp/coc/
│   ├── certificates.njk           # List page (replace placeholder)
│   ├── certificate-details.njk    # Detail page (new)
│   └── includes/
│       └── detail-materials.njk   # Materials table include (new, adapted from exploration)
├── lib/coc-utils.js               # Shared -- no changes needed
└── data/certificates.json         # Shared -- no changes needed
```

### Pattern 1: Tab-based server-side filtering
**What:** Read `?mvp-coc-tab=` query param, filter certificates by submission/review status, pass filtered array to template. Calculate per-tab counts from the full dataset for badge numbers.
**When to use:** The list page -- all three tabs.
**Example (from exploration, adapted for MVP):**
```javascript
// Read tab from query string directly (not session)
var url = require('url')
var parsedUrl = url.parse(req.url, true)
var activeTab = parsedUrl.query['mvp-coc-tab'] || 'review'
delete req.session.data['mvp-coc-tab']

// Tab filtering logic
var reviewData = allCerts.filter(function (c) {
  return c.submissionStatus !== 'Not submitted' && c.submissionStatus !== 'Late' && c.reviewStatus === 'Pending'
})
var inProgressData = allCerts.filter(function (c) {
  return c.submissionStatus === 'Not submitted' || c.submissionStatus === 'Late'
})
var completedData = allCerts.filter(function (c) {
  return c.reviewStatus === 'Accepted' || c.reviewStatus === 'Cancelled'
})
```

### Pattern 2: Query param search with tab preservation
**What:** Search via GET query `?mvp-coc-search=term&mvp-coc-tab=review`. Clear the search key from session after reading. Apply search before tab filtering so counts reflect narrowed results.
**When to use:** The list page search box.
**Example:**
```javascript
var searchTerm = (parsedUrl.query['mvp-coc-search'] || '').trim()
delete req.session.data['mvp-coc-search']

if (searchTerm) {
  var term = searchTerm.toLowerCase()
  allCerts = allCerts.filter(function (c) {
    return c.orgName.toLowerCase().includes(term) ||
      c.orgId.toLowerCase().includes(term)
  })
}
```

### Pattern 3: Certificate enrichment in route handler
**What:** Map raw certificate data to add computed fields (obligationStatus, obligationPercent, breakdown) before passing to template.
**When to use:** Both list and detail routes.
**Example:**
```javascript
var enriched = Object.values(certificatesData.certificates).map(function (cert) {
  var breakdown = getMaterialBreakdown(cert.materials)
  var totalObligation = 0, totalAcquired = 0
  breakdown.forEach(function (m) {
    totalObligation += m.obligationTonnes || 0
    totalAcquired += Math.min(m.acquiredTonnes || 0, m.obligationTonnes || 0)
  })
  var obligationPercent = totalObligation > 0 ? Math.round((totalAcquired / totalObligation) * 100) : 0
  return Object.assign({}, cert, {
    obligationStatus: getObligationStatus(cert.materials),
    obligationPercent: obligationPercent
  })
})
```

### Pattern 4: Single scrollable detail page with section headings
**What:** Instead of exploration's MoJ sub-navigation (which loads one section at a time via `?section=`), render all sections vertically on one page separated by heading elements.
**When to use:** The detail page (D-06).
**Structure:**
```
Caption: "Certificate of compliance 2026"
H1: Organisation name
Summary list: Certificate info rows
H2: "Approved person" / heading break
Summary list: Signer + contact rows
H2: "Declaration"
Inset text or content block: compliance/non-compliance statement
H2: "Material obligations"
Materials table (reused include)
```

### Pattern 5: Session status overrides for Phase 24 compatibility
**What:** The exploration uses `coc-status-overrides` session object to track accept/cancel actions within a session. The MVP should use `mvp-coc-status-overrides` to avoid collision. Phase 23 should read this key even though no actions exist yet, so Phase 24 can add action routes without modifying Phase 23 code.
**When to use:** Both list and detail handlers.

### Anti-Patterns to Avoid
- **Building HTML in route files:** CLAUDE.md hard rule. Pass data objects to templates, never concatenate HTML strings in JS.
- **Using `coc-` session prefix:** MVP must use `mvp-coc-` prefix (Phase 22 D-08). The exploration's `coc-` prefix would cause state leakage between exploration and MVP.
- **Using `res.render()` from POST handlers:** Always redirect after POST. Not applicable in Phase 23 (no POST handlers), but noted for Phase 24 prep.
- **Forgetting version prefix in redirects:** Always use `'/' + version + '/mvp/coc/...'` in `res.redirect()`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Obligation status calculation | Custom logic to check materials | `getObligationStatus(cert.materials)` from `coc-utils.js` | Handles edge cases (empty materials, partial) |
| Material breakdown with shortfall/surplus | Manual iteration over materials | `getMaterialBreakdown(cert.materials)` from `coc-utils.js` | Returns sorted array with computed fields |
| Sortable table | Custom JS sorting | MoJ `data-module="moj-sortable-table"` | Client-side sort with accessibility built in |
| Notification badges | Custom HTML badge | `mojNotificationBadge({ text: count })` macro | Consistent styling |
| Tag colours | Custom CSS classes | `govukTag({ text: "Met", classes: "govuk-tag--green" })` | Design system compliant |

**Key insight:** The exploration has battle-tested all these patterns. The MVP should copy patterns, not reinvent them.

## Common Pitfalls

### Pitfall 1: Session key pollution from query params
**What goes wrong:** Prototype Kit auto-stores query parameters into `req.session.data`. If tab or search params use simple names, they persist and cause stale state on next visit.
**Why it happens:** The Kit's middleware writes `req.query` into session automatically.
**How to avoid:** Delete query-sourced session keys immediately after reading: `delete req.session.data['mvp-coc-tab']`. Read from `url.parse(req.url, true).query` not from `req.session.data`.
**Warning signs:** Tab stays selected after navigating away and back.

### Pitfall 2: Sort value mismatch on tag columns
**What goes wrong:** MoJ sortable table sorts by text content unless `data-sort-value` is specified. Obligation tags ("Met"/"Not met") sort alphabetically instead of by status priority.
**Why it happens:** Missing `data-sort-value` attribute on `<td>`.
**How to avoid:** Always include `data-sort-value="{{ cert.obligationPercent }}"` on obligation cells so numeric sorting works correctly.
**Warning signs:** "Not met" items don't sort to top when column header is clicked.

### Pitfall 3: Nunjucks array building syntax
**What goes wrong:** Using `| merge()`, `| concat()`, or `| filter()` causes render errors.
**Why it happens:** Nunjucks lacks these filters -- they don't exist.
**How to avoid:** Use the `.push()` pattern: `{% set items = (items.push(newItem), items) %}`. This is established throughout the exploration codebase.
**Warning signs:** "Template render error: filter not found" in terminal.

### Pitfall 4: Compliance scheme vs direct producer terminology
**What goes wrong:** Using "Certificate" when the organisation is a compliance scheme (should be "Statement").
**Why it happens:** Two document types share the same data structure.
**How to avoid:** Set `docType` based on `cert.type`: `"Certificate" if cert.type != "compliance-scheme" else "Statement"`. The exploration detail page already has this pattern.
**Warning signs:** Compliance schemes labelled as "Certificate of compliance" instead of "Statement of compliance".

### Pitfall 5: Declaration statement data location
**What goes wrong:** Looking for a `declaration` field in certificates.json that doesn't exist.
**Why it happens:** The declaration is implicit -- the certificate submission IS the declaration, and obligation status indicates compliance vs non-compliance.
**How to avoid:** Derive declaration text from `obligationStatus` and `cert.signer.signedDate`. "Met" = declared compliance; "Not met" = declared non-compliance. The signed date from the signer object is when the declaration was made.
**Warning signs:** Blank declaration section because no explicit declaration field exists.

## Code Examples

### List page tab markup (adapted from exploration, removing allocation columns)
```nunjucks
{# Tab navigation with notification badges #}
<ul class="govuk-tabs__list">
  <li class="govuk-tabs__list-item {{ 'govuk-tabs__list-item--selected' if activeTab == 'review' }}">
    <a class="govuk-tabs__tab" href="?mvp-coc-tab=review">
      Awaiting review
      {{ mojNotificationBadge({ text: reviewCount }) }}
    </a>
  </li>
  {# ... other tabs #}
</ul>
```

### Review tab columns (no checkbox, no assigned-to)
```nunjucks
<thead class="govuk-table__head">
  <tr class="govuk-table__row">
    <th class="govuk-table__header" scope="col" aria-sort="none">Organisation</th>
    <th class="govuk-table__header" scope="col" aria-sort="none">Type</th>
    <th class="govuk-table__header" scope="col" aria-sort="none">Obligation</th>
    <th class="govuk-table__header" scope="col" aria-sort="none" data-type="date">Submission date</th>
  </tr>
</thead>
```

### Detail page summary list with section breaks (D-07, D-08)
```nunjucks
{# Certificate info section #}
{{ govukSummaryList({
  rows: [
    { key: { text: "Type" }, value: { text: cert.typeLabel } },
    { key: { text: "Organisation ID" }, value: { text: cert.orgId } },
    { key: { text: "Submitted" }, value: { text: cert.submissionDate or "Not submitted" } },
    { key: { text: "Obligation status" }, value: { html: obligationTagHtml } },
    { key: { text: "Review status" }, value: { html: reviewTagHtml } }
  ]
}) }}

<h2 class="govuk-heading-m">Approved person</h2>

{# Person and contact section #}
{{ govukSummaryList({
  rows: [
    { key: { text: "Name" }, value: { text: cert.signer.name } },
    { key: { text: "Role" }, value: { text: cert.signer.role } },
    { key: { text: "Signed" }, value: { text: cert.signer.signedDate } },
    { key: { text: "Contact email" }, value: { text: cert.contact.email } },
    { key: { text: "Contact phone" }, value: { text: cert.contact.phone } }
  ]
}) }}
```

### Declaration statement section (Claude's discretion -- recommended: inset text)
```nunjucks
<h2 class="govuk-heading-m">Declaration</h2>

{% if obligationStatus == 'met' %}
  {{ govukInsetText({
    text: cert.signer.name + " declared that " + cert.orgName + " has met its recycling obligations for the " + cert.complianceYear + " compliance year. Signed " + cert.signer.signedDate + "."
  }) }}
{% else %}
  {{ govukInsetText({
    text: cert.signer.name + " declared that " + cert.orgName + " has not met its recycling obligations for the " + cert.complianceYear + " compliance year. Signed " + cert.signer.signedDate + "."
  }) }}
{% endif %}
```

### Materials table include (copy from exploration)
```nunjucks
{# Reuse detail-materials.njk pattern exactly -- see app/views/v3/includes/certificates-of-compliance/detail-materials.njk #}
{% include version + "/mvp/coc/includes/detail-materials.njk" %}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| MoJ sub-navigation (exploration) | Single scrollable page (MVP D-06) | Phase 23 decision | Simpler detail page, fewer routes |
| CH validation on signer (exploration) | Signer info only, no validation (MVP D-16) | Phase 23 decision | No async calls, simpler route handler |
| Allocation + checkboxes (exploration) | No allocation (MVP D-03) | Phase 23 decision | Fewer columns, no form wrapping table |

## Open Questions

1. **Completed tab columns without "Actioned by"**
   - What we know: Exploration shows Obligation, Outcome, Submission date, Actioned by. D-04 removes "Actioned by".
   - What's unclear: Whether to keep the Outcome column (review status tag) since it adds value for completed items.
   - Recommendation: Keep Outcome column (Accepted/Cancelled tag) -- it's the most meaningful info on the completed tab. Only drop "Actioned by".

2. **"Not yet submitted" tab columns without "Assigned to" and "Action"**
   - What we know: Exploration shows Status, Obligations met %, Assigned to, Action (Contact link). D-03/D-04 remove assign and contact.
   - What's unclear: Whether the "Obligations met" percentage column is still useful without outreach actions.
   - Recommendation: Keep Status and Obligations met % -- they satisfy LIST-03 (viewing obligation progress). Drop Assigned to and Action.

3. **Back link destination from detail page**
   - What we know: Detail page needs back navigation (success criterion 5).
   - What's unclear: Whether to use `javascript:window.history.back()` or explicit link.
   - Recommendation: Use explicit back link to `'/' + version + '/mvp/coc/certificates'` matching exploration pattern. History.back() could go to wrong page if user arrived via bookmark.

## Project Constraints (from CLAUDE.md)

- Never build HTML strings in route files -- pass data objects to templates
- Use GOV.UK Nunjucks macros globally (no `{% from %}` imports needed)
- Use `lowercase-with-hyphens` for input `name` attributes
- Always include version prefix in `res.redirect()` URLs
- Use `{{ value | numComma }}` for thousands separators in materials table
- Sentence case for all headings
- No `| merge()`, `| concat()`, `| filter()` -- use `.push()` pattern
- Clear session data flags after one-time display
- Each SCSS version is scoped (`.v3 { }`) -- no new SCSS expected for Phase 23

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual browser testing (prototype project -- no automated test suite) |
| Config file | None |
| Quick run command | `npm run dev` then check pages manually |
| Full suite command | N/A |

### Phase Requirements to Test Map
| Req ID | Behaviour | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| LIST-01 | List page shows all certificates with submission status | manual | Browse `/v3/mvp/coc/certificates` | N/A |
| LIST-02 | Each row shows submission status per tab context | manual | Check all 3 tabs | N/A |
| LIST-03 | Obligation progress visible (Met/Not met tags, % on in-progress) | manual | Check obligation column per tab | N/A |
| LIST-04 | Sort by met/not met via column header click | manual | Click Obligation column header | N/A |
| DETAIL-01 | Declaration section shows compliance/non-compliance | manual | Click into a certificate detail page | N/A |
| DETAIL-02 | Contact details visible on detail page | manual | Check summary list for email/phone | N/A |
| DETAIL-03 | Approved person/signer visible on detail page | manual | Check summary list for signer name/role/date | N/A |
| DETAIL-04 | Per-material obligation table with breakdown | manual | Check materials table on detail page | N/A |

### Sampling Rate
- **Per task commit:** Run dev server, manually verify affected pages
- **Per wave merge:** Check all tabs on list page + 2-3 detail pages (mix of met/not-met, submitted/not-submitted)
- **Phase gate:** All 8 requirements manually verified before `/gsd:verify-work`

### Wave 0 Gaps
None -- prototype project uses manual testing only. No test infrastructure to set up.

## Sources

### Primary (HIGH confidence)
- Exploration list page: `app/views/v3/certificates-of-compliance/certificates-of-compliance.njk` -- tab markup, table structure, badge pattern
- Exploration detail page: `app/views/v3/certificates-of-compliance/certificate-details.njk` -- summary list, status tags, section structure
- Exploration route: `app/routes/v3/certificates-of-compliance.js` -- tab filtering logic, search, enrichment, detail handler
- `app/lib/coc-utils.js` -- `getObligationStatus`, `getMaterialBreakdown` function signatures and behaviour
- `app/lib/coc-filtering.js` -- session key patterns, search logic
- `app/data/certificates.json` -- data shape including `signer`, `contact`, `materials` objects
- Phase 22 scaffold: `app/routes/v3/mvp-coc.js` and `app/views/v3/mvp/coc/certificates.njk`

### Secondary (MEDIUM confidence)
- None needed -- all patterns come from the existing codebase

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all technologies already in use in the project
- Architecture: HIGH -- patterns directly copied from working exploration prototype
- Pitfalls: HIGH -- discovered through reading actual codebase and CLAUDE.md rules

**Research date:** 2026-03-24
**Valid until:** 2026-04-24 (stable -- prototype project with locked dependencies)
