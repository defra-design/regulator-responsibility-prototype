# Architecture Patterns

**Domain:** Certificate of Compliance review workflow (GOV.UK Prototype Kit)
**Researched:** 2026-03-16
**Overall confidence:** HIGH -- architecture decisions are grounded in existing codebase conventions and comprehensive domain documentation

## Recommended Architecture

The CoC feature integrates into the existing versioned prototype as a new workflow within v3. v3 already exists as a copy of v1 (baseline RPD screens). The CoC work adds new route modules, data files, a shared lib utility, and view templates to v3 -- while reusing existing shared infrastructure (`prn-obligations.js`, `companies-house.js`, `case-management.js` date helpers, `rbac.js`, `allocation.js`).

The key architectural insight: CoC is **not a task type** like registration or packaging data. It is a **cohort review workflow** -- regulators process an entire compliance year's certificates as a batch after 31 January. The entry point is a portfolio dashboard (all orgs for a year), not the existing task-based dashboard. This means CoC gets its own route set and page hierarchy rather than being integrated into the v2 case management pipeline.

### High-level component map

```
NEW FILES                              MODIFIED FILES
-------------------------------        --------------------------------
app/data/certificates.json             app/routes/v3/index.js
app/data/compliance-history.json       app/assets/sass/_v3.scss
app/lib/coc-portfolio.js
app/routes/v3/coc-portfolio.js
app/routes/v3/coc-review.js
app/routes/v3/coc-actions.js
app/routes/v3/coc-non-submission.js
app/views/v3/coc/
  portfolio.njk
  review.njk
  accept.njk
  query.njk
  reject.njk
  non-submission.njk
  outreach.njk
app/views/v3/includes/
  coc-obligation-table.njk
  coc-prn-evidence.njk
  coc-compliance-history.njk
  coc-approved-person.njk
  coc-portfolio-filters.njk
  coc-stat-cards.njk
```

### Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `coc-portfolio.js` (route) | Load all orgs for a compliance year, calculate two-status model, apply filters, render portfolio | `certificates.json`, `prn-obligations.js`, `coc-portfolio.js` (lib), `rbac.js` |
| `coc-review.js` (route) | Load single org's full review context (obligation, PRN evidence, approved person, history, payments) | `certificates.json`, `prn-obligations.js`, `companies-house.js`, `compliance-history.json`, `notes.json` |
| `coc-actions.js` (route) | Handle accept/query/reject POST actions, set session flags, redirect | `certificates.json` (via session), `allocation.js` |
| `coc-non-submission.js` (route) | Identify non-submitters, record outreach | `certificates.json`, `prn-obligations.json` |
| `coc-portfolio.js` (lib) | Pure functions: build portfolio list, calculate stats, apply filters/sorts | `certificates.json`, `prn-obligations.js` |
| `certificates.json` (data) | Certificate submission status, dates, approved person, review status per org | Read by route handlers |
| `compliance-history.json` (data) | Previous year certificate outcomes | Read by review route |
| `prn-obligations.js` (lib) | REUSE: per-material obligation calculation, RAG status | `prn-obligations.json`, `sla-config.json` |
| `companies-house.js` (lib) | REUSE: approved person directorship validation | External API / mock |
| `rbac.js` (lib) | REUSE: team filtering, user context | `team-config.json` |

### Data Flow

**Portfolio dashboard flow:**

```
User enters /v3/coc/portfolio
  --> coc-portfolio.js route
    --> Load certificates.json (all orgs for compliance year)
    --> For each org: look up prn-obligations.json via getOrgObligations()
    --> Calculate two statuses:
        1. Procedural: certificate submitted? (from certificates.json)
        2. Substantive: obligations met? (from prn-obligations.js)
    --> Apply team filter (rbac.js)
    --> Apply user filters (status, type, search)
    --> Calculate summary stats
    --> Render portfolio.njk with filtered list
```

**Single org review flow:**

```
User clicks org from portfolio --> /v3/coc/review?orgId=XXXX
  --> coc-review.js route
    --> Load certificate record (certificates.json)
    --> Load obligation data (prn-obligations.js getOrgObligations)
    --> Load approved person + Companies House validation (companies-house.js)
    --> Load compliance history (compliance-history.json)
    --> Load notes (notes.json)
    --> Render review.njk with all context on single page
```

**Action flow (accept/query/reject):**

```
User clicks Accept/Query/Reject on review page
  --> Renders confirm page (accept.njk / query.njk / reject.njk)
  --> POST to coc-actions.js
    --> Update certificate status in session
    --> Set banner flag in session
    --> Remove from allocation (if allocated)
    --> Redirect to portfolio (or review page, depending on from param)
  --> Portfolio renders with success banner (cleared after display)
```

## New Data Files

### certificates.json

The central CoC data file. Contains a compliance year and a keyed collection of certificate records, one per organisation.

```json
{
  "complianceYear": "2025",
  "certificates": {
    "101112": {
      "orgId": "101112",
      "orgName": "Waste Management Facilities Limited",
      "orgType": "large-producer",
      "typeLabel": "Direct producer",
      "documentType": "certificate",
      "submissionStatus": "submitted",
      "submissionDate": "28 Jan 2026",
      "approvedPerson": {
        "name": "Sarah Mitchell",
        "role": "Approved person",
        "companyNumber": "12345678"
      },
      "selfDeclaredStatus": "met",
      "reviewStatus": "not-started",
      "reviewedBy": null,
      "reviewDate": null,
      "queryHistory": [],
      "rejectionReason": null,
      "isResubmission": false,
      "outreachHistory": []
    },
    "999999": {
      "orgId": "999999",
      "orgName": "Non-Submitter Ltd",
      "orgType": "large-producer",
      "typeLabel": "Direct producer",
      "documentType": "certificate",
      "submissionStatus": "not-submitted",
      "submissionDate": null,
      "approvedPerson": null,
      "selfDeclaredStatus": null,
      "reviewStatus": "not-started",
      "reviewedBy": null,
      "reviewDate": null,
      "queryHistory": [],
      "rejectionReason": null,
      "isResubmission": false,
      "outreachHistory": []
    }
  }
}
```

**Key design decisions:**

1. **Separate from submissions.json** -- CoC is a different data domain. `submissions.json` tracks registration and packaging data submissions (events). `certificates.json` tracks annual compliance certification (state). Merging them would conflate two distinct lifecycles and break the data-loader's flattening logic.

2. **Linked by orgId** -- The orgId is the join key to `prn-obligations.json` (for per-material obligation data), `submissions.json` (for org identity if needed), and `compliance-history.json` (for previous years).

3. **Two-status model baked in** -- `submissionStatus` (procedural: submitted/not-submitted/late) is stored directly. Substantive status (met/not-met/partial) is computed at runtime from `prn-obligations.js`, not stored. `selfDeclaredStatus` captures what the producer declared; the system independently calculates actual obligation status.

4. **reviewStatus tracks caseworker workflow** -- Values: `not-started`, `in-progress`, `accepted`, `queried`, `rejected`. Separate from both procedural and substantive compliance.

5. **queryHistory is an array** -- Supports multiple query rounds per certificate. Each entry: `{ date, materials, question, responseDate, responseStatus }`.

6. **outreachHistory for non-submitters** -- Records contact attempts: `{ date, method, notes, responseReceived }`.

7. **documentType distinguishes certificates from statements** -- `"certificate"` for direct producers (Regulation 41), `"statement"` for compliance schemes (Regulation 56).

**Mock data population:** Create entries for all orgs already in `prn-obligations.json` (18 orgs), plus 5-8 additional orgs that either have no obligation data (small producers incorrectly included, for edge case testing) or are non-submitters. Target distribution:
- 8-10 submitted + met (green path)
- 3-4 submitted + not-met (query/reject path)
- 2-3 submitted + partial (some materials met, some not)
- 3-4 not-submitted (non-submission path)
- 1-2 late submissions
- 1-2 resubmissions after query

### compliance-history.json

Previous year certificate outcomes for risk context on the review page. Keyed by orgId.

```json
{
  "101112": {
    "orgId": "101112",
    "orgName": "Waste Management Facilities Limited",
    "history": [
      {
        "complianceYear": "2024",
        "submissionStatus": "submitted",
        "submissionDate": "30 Jan 2025",
        "obligationStatus": "met",
        "reviewOutcome": "accepted",
        "notes": null
      }
    ]
  }
}
```

## Integration Points with Existing Code

### Reuse directly (no modification needed)

| Existing module | How CoC uses it | Confidence |
|----------------|-----------------|------------|
| `lib/prn-obligations.js` | `getOrgObligations(orgId, referenceDate)` returns per-material obligation breakdown with RAG status. This is the core data for the review page's obligation table | HIGH |
| `lib/companies-house.js` | Validate approved person's directorship status. Identical pattern to v2 approved person review | HIGH |
| `lib/person-validator.js` | Name matching between certificate signatory and Companies House records | HIGH |
| `lib/rbac.js` | `attachCurrentUser` and `requireRole` middleware for team/role filtering | HIGH |
| `lib/allocation.js` | Self-assign pattern reusable if allocation is added to CoC review tasks | HIGH |
| `lib/case-management.js` | `parseSubmissionDate()` and `daysBetween()` date helpers. NOT `buildTaskList()` -- CoC has its own portfolio model | HIGH |
| `data/prn-obligations.json` | Already contains per-material obligation data for 18 orgs across compliance schemes and direct producers | HIGH |
| `data/sla-config.json` | PRN deadline and threshold config used by `prn-obligations.js` | HIGH |
| `data/team-config.json` | Team definitions (compliance-schemes, direct-producers, enrolment) for filtering | HIGH |
| `data/notes.json` | Case notes reusable for CoC audit trail | HIGH |

### Modify (minimal changes)

| File | Change | Reason |
|------|--------|--------|
| `app/routes/v3/index.js` | Add `require()` and `register*Routes()` calls for 4 new CoC route modules | Wire up new routes alongside existing v3 routes |
| `app/assets/sass/_v3.scss` | Add CoC-specific styles within `.v3 { }` wrapper (stat cards, obligation table, two-status indicators) | v3 SCSS file already exists; extend it |

### New files (14 total)

| File | Type | Purpose |
|------|------|---------|
| `app/data/certificates.json` | Data | Certificate submission and review status per org |
| `app/data/compliance-history.json` | Data | Previous year certificate outcomes |
| `app/lib/coc-portfolio.js` | Library | Portfolio list building, stats calculation, filtering/sorting |
| `app/routes/v3/coc-portfolio.js` | Route | Portfolio dashboard GET + filter handling |
| `app/routes/v3/coc-review.js` | Route | Single org review GET with full data enrichment |
| `app/routes/v3/coc-actions.js` | Route | Accept/query/reject POST handlers |
| `app/routes/v3/coc-non-submission.js` | Route | Non-submission list + outreach recording |
| `app/views/v3/coc/portfolio.njk` | View | Portfolio dashboard page |
| `app/views/v3/coc/review.njk` | View | Single org review page (all data on one page) |
| `app/views/v3/coc/accept.njk` | View | Accept confirmation page |
| `app/views/v3/coc/query.njk` | View | Query form (material-specific) |
| `app/views/v3/coc/reject.njk` | View | Reject form (with reason) |
| `app/views/v3/coc/non-submission.njk` | View | Non-submission list page |
| `app/views/v3/coc/outreach.njk` | View | Outreach recording form |
| `app/views/v3/includes/coc-obligation-table.njk` | Include | Per-material obligation breakdown table |
| `app/views/v3/includes/coc-prn-evidence.njk` | Include | PRN/PERN evidence summary per material |
| `app/views/v3/includes/coc-compliance-history.njk` | Include | Previous year outcomes |
| `app/views/v3/includes/coc-approved-person.njk` | Include | Signatory verification with CH status |
| `app/views/v3/includes/coc-portfolio-filters.njk` | Include | Filter controls for portfolio view |
| `app/views/v3/includes/coc-stat-cards.njk` | Include | Summary stat cards (submitted/outstanding counts) |

## Patterns to Follow

### Pattern 1: Route module registration

Follow the existing v2/v3 pattern where each route module exports a `register*Routes(router)` function.

```javascript
// app/routes/v3/coc-portfolio.js
var { getOrgObligations } = require('../../lib/prn-obligations')
var certificates = require('../../data/certificates.json')

function registerCocPortfolioRoutes (router) {
  router.get('/coc/portfolio', function (req, res) {
    var referenceDate = new Date()
    var enriched = buildPortfolioList(certificates, referenceDate)
    // Apply filters, calculate stats...
    res.render('v3/coc/portfolio', { certificates: enriched, stats: stats })
  })
}

module.exports = { registerCocPortfolioRoutes }
```

```javascript
// app/routes/v3/index.js (add these lines)
var { registerCocPortfolioRoutes } = require('./coc-portfolio')
var { registerCocReviewRoutes } = require('./coc-review')
var { registerCocActionRoutes } = require('./coc-actions')
var { registerCocNonSubmissionRoutes } = require('./coc-non-submission')

registerCocPortfolioRoutes(router)
registerCocReviewRoutes(router)
registerCocActionRoutes(router)
registerCocNonSubmissionRoutes(router)
```

### Pattern 2: Enrichment at the route level

Combine data from multiple sources in the route handler, pass a single enriched object to the template. Templates never call lib functions directly.

```javascript
// In coc-review.js route
var cert = certificates.certificates[orgId]
var obligations = getOrgObligations(orgId, referenceDate)
var history = complianceHistory[orgId] || { history: [] }

// Compute substantive status from obligations
var allMet = obligations && obligations.materials.every(function (m) {
  return m.percentageMet >= 100
})

res.render('v3/coc/review', {
  certificate: cert,
  obligations: obligations,
  obligationStatus: allMet ? 'met' : (obligations ? 'not-met' : 'no-data'),
  complianceHistory: history.history,
  // ... other context
})
```

### Pattern 3: Session-based action flags (from v2 actions.js)

Store one-time banner flags in session, display once, then clear. Use `v3-coc-` prefix to avoid collision with v2 session data.

```javascript
// In coc-actions.js (POST handler)
req.session.data['v3-coc-action-type'] = 'accepted'
req.session.data['v3-coc-action-org'] = cert.orgName
res.redirect('/v3/coc/portfolio')

// In coc-portfolio.js (GET handler)
var actionType = req.session.data['v3-coc-action-type']
var actionOrg = req.session.data['v3-coc-action-org']
delete req.session.data['v3-coc-action-type']
delete req.session.data['v3-coc-action-org']
res.render('v3/coc/portfolio', { actionType: actionType, actionOrg: actionOrg })
```

### Pattern 4: Certificate status mutation via session

Since JSON files are read-only at runtime, certificate status changes are stored in session data, overlaid on the base JSON data.

```javascript
// In coc-actions.js POST handler
var updates = req.session.data['v3-coc-updates'] || {}
updates[orgId] = {
  reviewStatus: 'accepted',
  reviewedBy: req.session.data.currentUser.name,
  reviewDate: new Date().toISOString()
}
req.session.data['v3-coc-updates'] = updates

// In coc-portfolio.js GET handler (merge updates with base data)
var updates = req.session.data['v3-coc-updates'] || {}
var cert = Object.assign({}, certificates.certificates[orgId], updates[orgId] || {})
```

This follows the established prototype convention where session data overlays static JSON.

### Pattern 5: Nunjucks includes for review page sections

The review page is information-dense (design principle 7: single review page). Break it into focused includes, each receiving the same data context from the parent template.

```nunjucks
{# views/v3/coc/review.njk #}
{% extends "layouts/v3.njk" %}

{% block content %}
<div class="govuk-grid-row">
  <div class="govuk-grid-column-full">

    <h1 class="govuk-heading-l">{{ certificate.orgName }}</h1>

    {# Per-material obligation breakdown -- lead section (principle 1) #}
    {% include "v3/includes/coc-obligation-table.njk" %}

    {# PRN/PERN evidence per material #}
    {% include "v3/includes/coc-prn-evidence.njk" %}

    {# Approved person verification #}
    {% include "v3/includes/coc-approved-person.njk" %}

    {# Compliance history #}
    {% include "v3/includes/coc-compliance-history.njk" %}

    {# Decision actions: accept / query / reject #}

  </div>
</div>
{% endblock %}
```

### Pattern 6: Two-status model in portfolio view

Always show procedural and substantive status as separate columns. Never collapse into a single combined status.

```nunjucks
{# Two separate tag columns in the portfolio table #}
{% set submissionTagMap = {
  "submitted": { text: "Submitted", classes: "govuk-tag--green" },
  "late": { text: "Late", classes: "govuk-tag--orange" },
  "not-submitted": { text: "Not submitted", classes: "govuk-tag--red" }
} %}

{% set obligationTagMap = {
  "met": { text: "Met", classes: "govuk-tag--green" },
  "not-met": { text: "Not met", classes: "govuk-tag--red" },
  "partial": { text: "Partial", classes: "govuk-tag--yellow" },
  "no-data": { text: "No data", classes: "govuk-tag--grey" }
} %}
```

## Anti-Patterns to Avoid

### Anti-Pattern 1: Merging CoC data into submissions.json

**What:** Adding certificate fields to the existing submissions.json records.
**Why bad:** `submissions.json` tracks registration and packaging data submissions -- per-event data with a different lifecycle. Certificates are annual per-org-per-year records. Merging conflates two data models. The data-loader.js flattening logic (which expands compliance scheme nested submissions) would need modification and would complicate the certificate data model.
**Instead:** Use a separate `certificates.json` linked by orgId. This follows the `prn-obligations.json` precedent (separate file, orgId key, different concern).

### Anti-Pattern 2: Building HTML in route files

**What:** Constructing tag HTML, status badges, or table rows in JavaScript route handlers.
**Why bad:** Violates the project's strict separation of concerns rule (CLAUDE.md). Makes markup hard to find and update for non-developers on the team.
**Instead:** Pass raw data objects (status strings, boolean flags, arrays) to templates. Let Nunjucks handle all presentation with `{% if %}`, `{% set %}`, macros, and includes.

### Anti-Pattern 3: Single monolithic route file

**What:** Putting all CoC routes (portfolio GET, review GET, accept POST, query POST, reject POST, non-submission GET, outreach POST) in one file.
**Why bad:** v2 demonstrated the value of splitting routes by concern (`dashboard.js`, `actions.js`, `management.js`, `notes.js`). A single file for CoC would grow to 400+ lines and mix read and write concerns.
**Instead:** Split into 4 focused route modules: portfolio, review, actions, non-submission.

### Anti-Pattern 4: Duplicating obligation calculation logic

**What:** Writing new obligation calculation code for the CoC review page instead of using `prn-obligations.js`.
**Why bad:** `prn-obligations.js` already correctly calculates per-material obligations with `getOrgObligations(orgId, referenceDate)`. It returns exactly what the review page needs: material label, obligation tonnes, accepted tonnes, outstanding tonnes, percentage met, and formatted strings. Duplicating creates drift risk.
**Instead:** Call the existing function directly. If CoC needs a post-deadline variant (final pass/fail rather than time-weighted RAG), add a utility function to `prn-obligations.js` rather than reimplementing.

### Anti-Pattern 5: Integrating CoC into the v2 task pipeline

**What:** Making certificates appear as a task type in the v2 `buildTaskList()` case management dashboard.
**Why bad:** CoC is a cohort review workflow, not a queue of individual tasks. Regulators process all certificates for a compliance year as a batch. The portfolio view (all orgs at a glance) is the primary entry point, not a priority-sorted task list. Forcing CoC into the task model would lose the portfolio-level triage that regulators need during the review spike.
**Instead:** CoC gets its own portfolio dashboard within v3. The review page links back to the portfolio, not to the v2 dashboard.

## Suggested Build Order

Dependencies flow downward -- each phase requires the preceding one.

### Phase 1: Data foundation and portfolio dashboard

**Build:**
- `certificates.json` (mock data for ~25 orgs with varied statuses)
- `compliance-history.json` (mock previous year data for subset of orgs)
- `lib/coc-portfolio.js` (portfolio building, filtering, stats functions)
- `routes/v3/coc-portfolio.js` (portfolio GET route)
- `views/v3/coc/portfolio.njk` (portfolio page)
- `views/v3/includes/coc-stat-cards.njk` (summary counts)
- `views/v3/includes/coc-portfolio-filters.njk` (filter controls)
- Modify `routes/v3/index.js` to register CoC portfolio routes

**Why first:** The portfolio is the entry point (design principle 2). It validates the two-status model and data structure before deeper work. All subsequent features navigate from here. Testable immediately: can regulators triage the cohort?

**Depends on:** Existing `prn-obligations.js` (already working).

### Phase 2: Single organisation review page

**Build:**
- `routes/v3/coc-review.js` (review GET route with full data enrichment)
- `views/v3/coc/review.njk` (review page shell)
- `views/v3/includes/coc-obligation-table.njk` (per-material breakdown)
- `views/v3/includes/coc-prn-evidence.njk` (PRN/PERN evidence)
- `views/v3/includes/coc-approved-person.njk` (signatory verification with CH)
- `views/v3/includes/coc-compliance-history.njk` (previous years)

**Why second:** This is the core caseworker task (design principle 7: single review page). It must work before actions can be built, because actions are initiated from the review page. Testable: is the information hierarchy correct? What do regulators look at first?

**Depends on:** Phase 1 (navigation from portfolio), existing `companies-house.js`, `prn-obligations.js`.

### Phase 3: Certificate actions (accept/query/reject)

**Build:**
- `routes/v3/coc-actions.js` (POST handlers for all 3 actions)
- `views/v3/coc/accept.njk` (confirmation page)
- `views/v3/coc/query.njk` (material-specific query form)
- `views/v3/coc/reject.njk` (rejection with reason form)
- Session flag pattern for success banners on portfolio
- Session-based certificate status mutation

**Why third:** Actions complete the core review workflow. Portfolio + review + actions = minimum testable prototype for user research. Testable: full review flow from triage to decision.

**Depends on:** Phase 2 (actions initiated from review page).

### Phase 4: Non-submission management

**Build:**
- `routes/v3/coc-non-submission.js` (filtered list + outreach recording)
- `views/v3/coc/non-submission.njk` (non-submission list)
- `views/v3/coc/outreach.njk` (outreach recording form)

**Why last:** Non-submission management is post-deadline functionality. Important but secondary to the core review flow. Can be tested independently once the portfolio exists.

**Depends on:** Phase 1 (non-submitters are a filtered view of the portfolio data).

### Phase ordering rationale

1. **Data first** -- Mock data files must exist before any UI renders. `certificates.json` is the foundation everything else reads. Getting the data model right early prevents rework.
2. **Outside-in** -- Portfolio (list) before review (detail) before actions (mutations). This matches the user journey and lets each layer be tested independently.
3. **Core before edge cases** -- Submitted certificates (phases 1-3) before non-submission (phase 4). The review spike (all certificates arriving at once after 31 January) is the primary use case.
4. **Reuse before build** -- `prn-obligations.js` already calculates per-material obligations. `companies-house.js` already validates approved persons. The architecture leverages these rather than rebuilding.

## Scalability Considerations

| Concern | Prototype (25 orgs) | Future production |
|---------|---------------------|-------------------|
| Data loading | JSON files loaded once, cached by `require()` | API calls to RPD backend |
| Status computation | Calculated per request from JSON + `prn-obligations.js` | Pre-calculated, cached server-side |
| Session mutations | Express session stores status updates | Persistent database writes |
| Filtering | In-memory array operations | Database queries with indexes |
| Compliance year | Single year hardcoded in JSON | Year selector with archived data |
| Audit trail | Session-only (lost on restart) | Persistent event log |

These are prototype-appropriate trade-offs. The architecture is designed to support user research with EA and SEPA regulators, not production scale.

## Sources

- Existing codebase analysis -- HIGH confidence: `app/routes/v2/` (route module pattern, session flags), `app/lib/prn-obligations.js` (obligation calculation reuse), `app/data/prn-obligations.json` (data structure with 18 orgs), `app/lib/companies-house.js` (approved person validation), `app/routes/v3/index.js` (v3 route registration pattern), `app/data/data-loader.js` (data loading conventions)
- `app/docs/COC_REQUIREMENTS.md` -- data requirements for review and portfolio views, business rules, certificate actions -- HIGH confidence
- `app/docs/COC_PROCESS_MAP.md` -- user journey stages 1-6 informing route structure and data flow -- HIGH confidence
- `app/docs/COC_PROTOTYPING_BRIEF.md` -- 8 design principles (obligation first, portfolio entry point, two-status model, single review page, audit trail by default) -- HIGH confidence
- `app/docs/COC_RESEARCH_FINDINGS.md` -- regulator mental models, cross-regulator differences, scheme specifics informing data model -- HIGH confidence
- `app/docs/COC_OVERVIEW.md` -- regulatory reference (Regulations 41, 56), recycling targets per material (Schedule 5), timeline -- HIGH confidence
- GOV.UK Prototype Kit v13 conventions (CLAUDE.md) -- versioned architecture, session management, separation of concerns -- HIGH confidence

---

*Architecture research: 2026-03-16 -- v2.0 Certificate of Compliance milestone*
