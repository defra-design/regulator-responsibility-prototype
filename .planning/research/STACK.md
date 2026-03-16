# Technology Stack: Certificate of Compliance (v2.0 Milestone)

**Project:** Regulator Responsibility Prototype - CoC Review Workflow
**Researched:** 2026-03-16
**Scope:** Additions and changes needed for CoC features ONLY. Base stack (Prototype Kit, Nunjucks, Express, GOV.UK Frontend, MoJ Frontend) is validated and unchanged.

## Executive Summary

The CoC milestone requires **no new npm dependencies**. The existing stack covers everything needed. The work is primarily:
1. New utility modules in `app/lib/` for CoC-specific obligation calculations and mock data generation
2. New JSON data files in `app/data/` for CoC mock data
3. New v3 routes and views using existing GOV.UK and MoJ Frontend components

The biggest stack-related decision is which MoJ components to use for the portfolio dashboard and review page, and how to structure the CoC data model to reuse the existing PRN obligations infrastructure.

---

## No New Dependencies Required

| Capability Needed | Covered By | Already Installed |
|---|---|---|
| Per-material obligation calculation | `app/lib/prn-obligations.js` (extend) | Yes |
| Date handling for 3-year compliance cycle | Native JavaScript `Date` + custom utils | Yes (no library needed) |
| Mock data generation | Custom Node.js script in `app/data/` or `scripts/` | Yes (no library needed) |
| Sortable portfolio table | `@ministryofjustice/frontend` v8 `mojSortableTable` | Yes |
| Filter panel for portfolio | `@ministryofjustice/frontend` v8 `mojFilter` | Yes |
| Timeline/audit trail | `@ministryofjustice/frontend` v8 `mojTimeline` | Yes |
| Search | `@ministryofjustice/frontend` v8 `mojSearch` | Yes |
| Status tags | `govukTag` from GOV.UK Frontend v5.13.0 | Yes |
| Summary lists for review data | `govukSummaryList` from GOV.UK Frontend v5.13.0 | Yes |
| Notification banners | `govukNotificationBanner` from GOV.UK Frontend v5.13.0 | Yes |
| Session management | Express session (built into Prototype Kit) | Yes |
| Companies House validation (approved person) | `app/lib/companies-house.js` + `app/lib/person-validator.js` | Yes |

**Rationale for zero new dependencies:** This is a GOV.UK Prototype Kit project for user research. The existing component libraries (GOV.UK Frontend + MoJ Frontend) provide every UI pattern needed. Date calculations are simple enough for native `Date` (no moment/luxon needed). Mock data is static JSON, not dynamic generation requiring faker or similar.

---

## New Utility Modules to Create

### 1. `app/lib/coc-obligations.js` -- CoC Obligation Calculator

**Purpose:** Calculate per-material obligation status for a compliance year, determine met/not-met/partial, and provide formatted data for templates.

**Why new module (not extend `prn-obligations.js`):** The existing PRN module calculates real-time RAG status for in-year obligation tracking (time-weighted gap). CoC review needs a different calculation: post-deadline binary met/not-met per material, based on final PRN evidence versus obligation. The inputs overlap but the logic and outputs differ enough to warrant separation.

**Reuse from existing:**
- `prn-obligations.js` recycling target lookup pattern
- `prn-obligations.js` formatNumber helper
- `case-management.js` daysBetween utility
- `sla-config.json` obligation year and deadline config

**Key functions needed:**

| Function | Purpose |
|---|---|
| `getOrgCocStatus(orgId, complianceYear)` | Returns per-material met/not-met with tonnage breakdown |
| `getPortfolioSummary(complianceYear)` | Returns counts: submitted/not-submitted, met/not-met/partial |
| `getCocOrgList(complianceYear, filters)` | Returns filtered/sorted list for portfolio dashboard |
| `getMaterialBreakdown(orgId, complianceYear)` | Returns detailed per-material data for review page |

**Confidence:** HIGH. Pattern is identical to existing `prn-obligations.js` -- same data shape, simpler calculation (no time-weighting needed post-deadline).

### 2. `app/lib/coc-actions.js` -- Certificate Action Handler

**Purpose:** Handle accept/query/reject actions by updating session data, recording audit trail entries, and managing status transitions.

**Key functions needed:**

| Function | Purpose |
|---|---|
| `acceptCertificate(orgId, complianceYear, userId, sessionData)` | Set status to accepted, record in audit trail |
| `queryCertificate(orgId, complianceYear, queryData, userId, sessionData)` | Set status to queried, record materials and reason |
| `rejectCertificate(orgId, complianceYear, reason, userId, sessionData)` | Set status to rejected, record reason |
| `recordOutreach(orgId, complianceYear, outreachData, userId, sessionData)` | Record non-submission contact attempt |

**Pattern:** Follow existing session-based action patterns from v2 routes (set session flags, redirect, display banner, clear flags).

**Confidence:** HIGH. Identical pattern to existing registration accept/reject in v2 routes.

### 3. `app/utils/compliance-dates.js` -- 3-Year Cycle Date Utilities

**Purpose:** Handle the data-year / compliance-year / certification-year mapping and deadline calculations.

**Why separate from `date-utils.js`:** The existing `date-utils.js` handles file modification times for version display -- unrelated domain. CoC date logic is domain-specific and complex enough to justify its own module.

**Key functions needed:**

| Function | Purpose |
|---|---|
| `getDataYear(complianceYear)` | Returns Y-1 (the year packaging data was collected) |
| `getCertificationYear(complianceYear)` | Returns Y+1 (the year CoC must be submitted) |
| `getCocDeadline(complianceYear)` | Returns 31 January of Y+1 |
| `isPostDeadline(complianceYear, referenceDate)` | Boolean: has the 31 Jan deadline passed? |
| `getH1Deadline(dataYear)` | Returns 1 October of the data year |
| `getH2Deadline(dataYear)` | Returns 1 April of the compliance year |
| `formatCycleLabel(complianceYear)` | Returns display string like "2025 compliance year (based on 2024 data)" |

**Confidence:** HIGH. Pure date arithmetic, no external dependencies. The 3-year cycle is well-documented in CLAUDE.md and guidance docs.

---

## New Data Files to Create

### 1. `app/data/coc-data.json` -- Certificate of Compliance Mock Dataset

**Structure recommendation:**

```json
{
  "complianceYears": {
    "2025": {
      "cocDeadline": "31 January 2026",
      "dataYear": "2024",
      "organisations": {
        "123456": {
          "orgId": "123456",
          "orgName": "Aluminium Packaging Recycling Organisation",
          "orgType": "compliance-scheme",
          "submissionStatus": "submitted",
          "submissionDate": "28 January 2026",
          "submittedBy": "Peter Charles",
          "declaredCompliant": true,
          "reviewStatus": "not-started",
          "obligations": {
            "paper": {
              "materialLabel": "Paper / Card",
              "obligationTonnes": 323,
              "prnAcceptedTonnes": 340,
              "status": "met"
            }
          },
          "complianceHistory": {
            "2024": { "status": "met", "certificateDate": "15 January 2025" },
            "2023": { "status": "met", "certificateDate": "22 January 2024" }
          },
          "paymentStatus": "paid",
          "outstandingFees": 0
        }
      }
    }
  }
}
```

**Key design decisions:**
- **Separate from `prn-obligations.json`:** CoC data represents a point-in-time snapshot for a completed compliance year. PRN data represents live in-year tracking. They serve different views and should not be merged.
- **Nest under compliance year:** Supports year rollover (requirement from system constraints). Each year is self-contained.
- **Two-status model baked into data:** `submissionStatus` (procedural) and per-material `status` (substantive) are separate fields, matching the design principle of never collapsing them.
- **6 material types per organisation:** Paper/Card, Glass, Aluminium, Steel, Plastic, Wood -- matching the recycling targets already defined in `prn-obligations.json`.
- **20-30 organisations per compliance year:** Enough for realistic portfolio dashboard without overwhelming the prototype.

**Data generation approach:** Hand-craft 5-8 representative organisations covering key scenarios (all met, partial shortfall, not met, not submitted, queried, late submission). Then duplicate with variation for the remaining 15-20 using a simple Node.js script in `scripts/generate-coc-data.js`. No faker or external library needed -- just randomised tonnage values and status distributions.

**Confidence:** HIGH. Follows identical patterns to existing `prn-obligations.json` and `submissions.json`.

### 2. `app/data/coc-audit-trail.json` -- Audit Trail Seed Data

**Purpose:** Pre-populated audit trail entries showing accept/query/reject history for demonstration.

**Structure:**
```json
{
  "123456": {
    "2025": [
      {
        "action": "submitted",
        "date": "28 January 2026",
        "time": "14:32",
        "user": "Peter Charles (Approved person)",
        "detail": "Certificate of compliance submitted"
      },
      {
        "action": "queried",
        "date": "5 February 2026",
        "time": "09:15",
        "user": "Jane Smith (Caseworker)",
        "detail": "Query raised on plastic obligation -- shortfall of 12 tonnes",
        "materials": ["plastic"]
      }
    ]
  }
}
```

**Confidence:** HIGH. Standard JSON pattern matching existing `notes.json`.

---

## GOV.UK Frontend Components for CoC

Components from GOV.UK Frontend v5.13.0 mapped to CoC features.

### Portfolio Dashboard

| Component | Use | Notes |
|---|---|---|
| `govukTable` | Organisation list with status columns | Use with `govuk-!-width-*` classes on headers |
| `govukTag` | Submission status + obligation status tags | Two tags per row (procedural + substantive) |
| `govukInput` | Search box input | Pair with search button for GOV.UK search pattern |
| `govukSelect` | Compliance year selector | Acceptable here -- only 2-3 year options |
| `govukCheckboxes` | Filter by status, type | Inside MoJ filter panel |
| `govukNotificationBanner` | Deadline countdown or post-deadline warning | "success" type for confirmation after actions |
| `govukInsetText` | Summary stats context | Cohort summary at top of dashboard |

### Single Organisation Review Page

| Component | Use | Notes |
|---|---|---|
| `govukSummaryList` | Organisation identity, approved person, contact details | Without "Change" actions (read-only review) |
| `govukTable` | Per-material obligation breakdown | 6-row table: material, obligation, acquired, met/not-met |
| `govukTag` | Per-material met/not-met status | Green "Met" / Red "Not met" / Grey "Partial" |
| `govukWarningText` | Shortfall alerts | "This organisation has a shortfall in plastic" |
| `govukDetails` | Compliance history, packaging data resubmissions | Progressive disclosure for secondary context |
| `govukButton` | Accept / Query / Reject actions | Primary (accept), secondary (query), warning (reject) |
| `govukTextarea` | Query/reject reason input | On action confirmation pages |
| `govukRadios` | Query material selection, reject reason category | On action pages |

### Action Confirmation Pages

| Component | Use | Notes |
|---|---|---|
| `govukPanel` | Post-action confirmation | "Certificate accepted" confirmation |
| `govukCheckboxes` | Material selection for query | "Select the materials you are querying" |
| `govukCharacterCount` | Reason text with length limit | For reject/query reason fields |

**Confidence:** HIGH. All components already used in v2. No new component patterns needed.

---

## MoJ Frontend Components for CoC

Components from `@ministryofjustice/frontend` v8. These are the critical additions for the CoC interface -- they provide the internal caseworking patterns that GOV.UK Frontend alone cannot.

### Portfolio Dashboard

| Component | Use | Why MoJ Over GDS |
|---|---|---|
| `mojSortableTable` | Portfolio organisation list | Regulators need to sort by status, date, name during the review spike. GDS table has no sort. Critical for triage. |
| `mojFilter` | Filter panel (status, type, team) | Proper filter sidebar with checkboxes and apply/clear. No GDS equivalent. |
| `mojSearch` | Organisation name search | Cleaner markup than custom GOV.UK search pattern. Already used in v2. |
| `mojPagination` | Page through 20+ organisations | Shows result count ("Showing 1-15 of 47"). MoJ pagination is more informative than GDS. |
| `mojBadge` | Count badges on filter categories | Show counts per status category. No GDS equivalent. |

### Single Organisation Review Page

| Component | Use | Why MoJ Over GDS |
|---|---|---|
| `mojIdentityBar` | Organisation name + type + status bar at top | Persistent context showing which org is being reviewed. Used in v2 org pages. |
| `mojPageHeaderActions` | Page heading with Accept/Query/Reject buttons | Groups action buttons alongside the heading. Cleaner than loose buttons. |
| `mojTimeline` | Audit trail of actions taken | Chronological list: submitted, queried, response received, accepted. Critical for design principle 8 (audit trail by default). |
| `mojSubNavigation` | Only if review page needs sections | Prefer single page per design principle 7. Use only as fallback if the page becomes too long for usability. |

### Non-Submission Management

| Component | Use | Why MoJ Over GDS |
|---|---|---|
| `mojSortableTable` | Non-submitters list | Sort by last contact date, days overdue |
| `mojTimeline` | Outreach history per organisation | Record of contact attempts and responses |
| `mojActionBar` | Grouped actions: record contact, escalate | Toolbar pattern for non-submission actions |

**Confidence:** HIGH. All components verified as available in MoJ Frontend v8 (checked against `app/docs/MOJ_FRONTEND.md` which documents all available components).

---

## Component Setup Notes

### MoJ Sortable Table -- JavaScript Required

`mojSortableTable` requires JavaScript to be loaded. The project already imports MoJ JS (verified by existing v2 usage). No additional setup needed for v3, provided the v3 layout extends the same base layout or includes the MoJ JS bundle.

### MoJ Timeline -- Nunjucks Filters Required

`mojTimeline` needs MoJ Nunjucks filters registered. These should already be configured from v2. Verify the Nunjucks environment registration in the main `app/` setup before using in v3.

### MoJ Filter -- JavaScript Required

`mojFilter` and `mojFilterToggleButton` need JS for the show/hide toggle on mobile. Same JS bundle as sortable table -- no additional setup if the layout includes MoJ JS.

---

## What NOT to Add

| Temptation | Why Not |
|---|---|
| `moment.js` or `luxon` for date handling | The 3-year cycle involves simple date arithmetic (add/subtract years, compare to fixed deadlines). Native `Date` is sufficient. Adding a date library for `new Date(year + 1, 0, 31)` is over-engineering. |
| `faker` or `chance` for mock data generation | Only need 20-30 mock organisations. Hand-craft representative scenarios, script the rest with basic `Math.random()`. Faker adds 5MB for a one-time generation task. |
| `chart.js` or any charting library | The design brief calls for obligation tables and status tags, not charts. Per-material breakdowns are clearer as tables than charts. If stats visualisation is ever needed, plain HTML/CSS progress bars with GOV.UK utility classes suffice. |
| `lodash` for data manipulation | The filtering, sorting, and grouping needed is well within native Array methods (`.filter()`, `.sort()`, `.reduce()`, `.find()`). Already proven by existing v2 code. |
| Additional GDS packages (e.g., `govuk-prototype-components`) | GOV.UK Frontend v5.13.0 + MoJ Frontend v8 cover every pattern needed. No gaps. |
| Database (SQLite, etc.) | Prototype Kit uses JSON + session. The CoC data model fits this pattern. Adding a database for prototype user research is over-engineering. |
| New CSS framework or utility library | GOV.UK utility classes + existing SCSS approach covers all layout needs. |

---

## Reuse Existing Infrastructure

### From `app/lib/`

| Module | What to Reuse for CoC |
|---|---|
| `prn-obligations.js` | Recycling target lookup by year, `formatNumber` helper. Import these rather than duplicating. |
| `case-management.js` | `daysBetween` utility for deadline calculations. |
| `companies-house.js` | Approved person validation on the review page (directorship still active?). |
| `person-validator.js` | Name matching and role mapping for approved person verification. |
| `rbac.js` | Team-based access control for CoC portfolio (compliance-schemes vs direct-producers teams). |
| `allocation.js` | If CoC review tasks need allocation to caseworkers (likely -- follows v2 pattern). |

### From `app/data/`

| File | What to Reuse |
|---|---|
| `prn-obligations.json` | `recyclingTargets` object (2025-2027 targets by material). Reference from CoC calculations rather than duplicating. |
| `submissions.json` | Organisation identity data (`orgName`, `orgId`, `type`, `persons`). CoC data should reference the same orgIds for cross-linking. |
| `team-config.json` | Team assignments for filtering the portfolio by regulator team. |
| `sla-config.json` | `prnBased.obligationYear` and `prnBased.deadline` config values. |

### From `app/views/v2/includes/`

| Include | What to Reuse |
|---|---|
| `person-validation.njk` | Companies House validation display for approved person on the review page. Copy and adapt for v3 context. |

---

## Version Structure

All new work goes in v3, following the established versioning pattern:

```
app/
├── routes/v3/
│   ├── coc-portfolio.js      # Portfolio dashboard routes
│   ├── coc-review.js         # Single org review routes
│   ├── coc-actions.js        # Accept/query/reject POST handlers
│   └── coc-non-submission.js # Non-submission management routes
├── views/v3/
│   ├── coc-portfolio.njk     # Portfolio dashboard template
│   ├── coc-review.njk        # Single org review template
│   ├── coc-accept.njk        # Accept confirmation
│   ├── coc-query.njk         # Query form
│   ├── coc-reject.njk        # Reject form
│   ├── coc-non-submission.njk # Non-submitters list
│   └── includes/
│       ├── coc-obligation-table.njk    # Per-material breakdown table
│       ├── coc-status-tags.njk         # Two-status tag pattern
│       ├── coc-audit-trail.njk         # Timeline include
│       └── coc-portfolio-filters.njk   # MoJ filter panel
├── lib/
│   ├── coc-obligations.js    # NEW: CoC obligation calculator
│   └── coc-actions.js        # NEW: Certificate action handler
├── utils/
│   └── compliance-dates.js   # NEW: 3-year cycle date utilities
├── data/
│   ├── coc-data.json         # NEW: Mock CoC dataset
│   └── coc-audit-trail.json  # NEW: Audit trail seed data
└── assets/sass/
    └── _v3.scss              # NEW: v3-specific styles (scoped under .v3)
```

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|---|---|---|---|
| Date handling | Native `Date` | luxon / date-fns | Simple year arithmetic only. No timezone complexity, no parsing of user input dates. Adding a library is unnecessary weight. |
| Mock data | Hand-crafted JSON + simple script | faker.js | Need ~25 organisations with specific scenario coverage (all-met, partial, not-met, etc.). Faker generates random data that would not cover the required test scenarios. |
| Table sorting | MoJ `mojSortableTable` | Custom JS sort | MoJ is already installed and provides accessible, tested sorting. No reason to write custom code. |
| Filter panel | MoJ `mojFilter` | Custom filter HTML | MoJ filter is production-tested for caseworking tools. Already has show/hide, clear all, and mobile toggle. |
| Audit trail display | MoJ `mojTimeline` | Custom HTML list | Timeline component provides the exact pattern needed: chronological events with date, user, and description. |
| Obligation calculation | New `coc-obligations.js` | Extend `prn-obligations.js` | Different calculation model (post-deadline binary vs in-year time-weighted). Extending would add conditional complexity to a clean module. |
| CoC data storage | Separate `coc-data.json` | Extend `prn-obligations.json` | Different lifecycle (point-in-time snapshot vs live tracking), different consumers (portfolio dashboard vs PRN monitoring). Separation keeps both files clean. |

---

## Installation

No installation needed. Zero new dependencies.

```bash
# Nothing to install. Existing dependencies cover everything:
# - govuk-frontend@5.13.0
# - @ministryofjustice/frontend@^8.0.1
# - govuk-prototype-kit@13.18.1
# - All other existing packages unchanged
```

---

## Sources

- `app/docs/MOJ_FRONTEND.md` -- MoJ component inventory and usage guidance (project documentation, HIGH confidence)
- `app/docs/COC_REQUIREMENTS.md` -- Functional requirements including data needs and business rules (project documentation, HIGH confidence)
- `app/docs/COC_PROTOTYPING_BRIEF.md` -- Design principles and scope decisions (project documentation, HIGH confidence)
- `app/lib/prn-obligations.js` -- Existing obligation calculation patterns (codebase, HIGH confidence)
- `app/data/prn-obligations.json` -- Existing data structure for per-material obligations (codebase, HIGH confidence)
- `package.json` -- Current dependency versions (codebase, HIGH confidence)
- CLAUDE.md -- Architecture principles, coding conventions, component reference (project documentation, HIGH confidence)

---

*Stack research for v2.0 CoC milestone: 2026-03-16*
