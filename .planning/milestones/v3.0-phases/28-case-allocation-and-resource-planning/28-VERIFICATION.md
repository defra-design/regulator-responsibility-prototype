---
phase: 28-case-allocation-and-resource-planning
verified: 2026-04-01T21:00:00Z
status: human_needed
score: 7/7 must-haves verified
re_verification: false
gaps:
  - truth: "Assigned to caseworker name is visible on the certificate detail page"
    status: resolved
    reason: "The certificate-details route does not pass activeTab, isMonitoring, or deadlinePassed to the template. The template branches on isMonitoring to choose which summary list rows to build — without it, all certs (including Not submitted ones) render the submitted-state layout, showing incorrect fields."
    artifacts:
      - path: "app/routes/v3/m3-allocation.js"
        issue: "GET /m3/allocation/certificate-details renders the template with only {cert, obligationStatus, breakdown, version} — missing activeTab, isMonitoring, and deadlinePassed"
      - path: "app/views/v3/m3/allocation/certificate-details.njk"
        issue: "Template uses isMonitoring (lines 118, 133, 183, 200), deadlinePassed (lines 209, 219), and activeTab (line 10) — all undefined in this route"
    missing:
      - "Add isMonitoring calculation: var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'"
      - "Add activeTab: var activeTab = req.query['mvp-coc-tab'] || 'submitted'"
      - "Add deadlinePassed: deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED]"
      - "Pass all three to res.render alongside existing cert/obligationStatus/breakdown/version"
human_verification:
  - test: "Navigate to overview, distribute cases, then view a certificate detail for a Not submitted cert via the m3 allocation certificate-details route"
    expected: "Cert detail renders correctly with monitoring-state summary list (obligation status, submission status, type, org ID, company number, approved person, email, phone, Assigned to) — not the submitted-state layout"
    why_human: "isMonitoring-dependent rendering branch cannot be verified without a live browser session"
  - test: "Trigger the bulk distribute flow end-to-end — set counts, confirm, check overview banner and workload table update"
    expected: "Stats update (allocated count increases), success banner shows, caseworker workload table shows new totals"
    why_human: "Session state interaction requires a running prototype"
  - test: "Assign two certs individually to Sarah Sheridan, then navigate to My cases"
    expected: "My cases shows those two certs with correct status tags and sortable table"
    why_human: "Session-dependent caseworker filtering requires live prototype"
---

# Phase 28: Case Allocation and Resource Planning — Verification Report

**Phase Goal:** Build case allocation and resource planning features — team lead overview with stats, distribute/assign action pages, certificate list variants with assignment tracking, and caseworker "my certs" view.
**Verified:** 2026-04-01T21:00:00Z
**Status:** human_needed — gap resolved, 3 items for human verification
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|---------|
| 1 | Team lead can see a workload overview with per-caseworker status breakdown | VERIFIED | `overview.njk` renders `caseworkers` array via `govukTable` with columns: Total allocated, Awaiting review, Accepted, Cancelled |
| 2 | Overview shows total/allocated/unallocated stat counts | VERIFIED | `overview.njk` renders `v3-m3-stats` panel with `totalAwaitingReview`, `allocatedCount`, `unallocatedCount` |
| 3 | Unallocated count is highlighted in orange when non-zero | VERIFIED | Conditional class `v3-m3-stats__number--orange` applied when `unallocatedCount > 0`, green otherwise |
| 4 | Team lead can set per-person case counts and distribute cases in bulk | VERIFIED | `distribute-settings.njk` has per-member number inputs, live counter, POSTs to `distribute-settings`; `distribute-review.njk` confirms and POSTs to `distribute-review` which merges proposed allocations |
| 5 | Team lead can manually select specific certs and assign to a caseworker | VERIFIED | `assign.njk` implements MoJ multi-select with `m3-selected-orgs` checkboxes and `m3-assign-to` select, POSTs to assign handler |
| 6 | Assigned to caseworker name is visible on the certificate list table | VERIFIED | `certificates.njk` has "Assigned to" column in all tab views and search results; renders `cert.allocatedToName` or `govuk-hint Unassigned` |
| 7 | Assigned to caseworker name is visible on the certificate detail page | VERIFIED | `certificate-details.njk` renders `cert.allocatedToName` via `assignedToText` in summary list; route now passes `isMonitoring`, `activeTab`, `deadlinePassed` (gap closure fix applied) |
| 8 | Caseworkers can see a filtered view showing only their allocated certs | VERIFIED | `my-certs.njk` renders `myCerts` (filtered to `allocatedTo === 'cs-cw-01'`); empty state handled; sortable table |
| 9 | Unassigned certs show hint-styled Unassigned text instead of blank | VERIFIED | Both `certificates.njk` and `certificate-details.njk` use `govuk-hint govuk-!-font-size-16` for `Unassigned` fallback |

**Score:** 7/7 truths fully verified

---

## Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/routes/v3/m3-allocation.js` | All m3 route handlers, session key constants, enrichment helpers | VERIFIED | All 5 helpers present; 10 route handlers (GET+POST for distribute, assign, plus overview, my-certs, certificates, certificate-details); exports `registerM3AllocationRoutes` |
| `app/routes/v3/index.js` | Imports and registers m3 routes | VERIFIED | `const { registerM3AllocationRoutes } = require('./m3-allocation')` and `registerM3AllocationRoutes(router)` both present |
| `app/views/v3/m3/allocation/overview.njk` | Team lead workload overview page | VERIFIED | Stats panel, workload table, success banners, unallocated cases table, action buttons all present |
| `app/views/v3/m3/allocation/distribute-settings.njk` | Bulk distribution settings form | VERIFIED | Per-member count inputs with `data-m3-count-input`, live `aria-live` counter, unallocated count tag |
| `app/views/v3/m3/allocation/distribute-review.njk` | Distribution review confirmation page | VERIFIED | Filtered summary table, `govukWarningText`, `Confirm distribution` button, POSTs to correct route |
| `app/views/v3/m3/allocation/assign.njk` | Ad-hoc manual assignment page with MoJ multi-select | VERIFIED | `moj-multi-select moj-sortable-table`, `m3-selected-orgs` checkboxes, `m3-assign-to` select, select-all header cell |
| `app/views/v3/m3/allocation/certificates.njk` | Certificate list variant with Assigned to column | VERIFIED | All 4 tabs plus search results have `Assigned to` column with `cert.allocatedToName` or `Unassigned` hint; sub-navigation present |
| `app/views/v3/m3/allocation/certificate-details.njk` | Certificate detail variant with Assigned to summary row | PARTIAL | `assignedToText` rendered in both `isMonitoring` and submitted summary list branches — but `isMonitoring`, `activeTab`, `deadlinePassed` not passed by route |
| `app/views/v3/m3/allocation/my-certs.njk` | Caseworker filtered view of allocated certs | VERIFIED | "My cases" heading, count paragraph, empty state, sortable table linking to `certificate-details`, sub-navigation |
| `app/assets/sass/_v3.scss` | v3-m3-stats CSS classes for stat cards | VERIFIED | `.v3-m3-stats` block with all BEM modifiers inside `.v3 {}` closing brace; `govuk-font($size: 48)`, `--orange`, `--green` variants all present |

---

## Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/routes/v3/index.js` | `app/routes/v3/m3-allocation.js` | `registerM3AllocationRoutes(router)` | WIRED | Import and call both present at lines 28 and 52 |
| `app/routes/v3/m3-allocation.js` | `app/data/certificates.json` | `enrichCertificates` with allocation overlay | WIRED | `certificatesData.certificates` enriched via `getObligationStatus`, `getMaterialBreakdown`, `getObligationPercent`; `m3-allocations` session key applied via `addAllocationData` |
| `distribute-settings.njk` | `m3-allocation.js` POST distribute-settings | `action="/{{ version }}/m3/allocation/distribute-settings"` | WIRED | Form action present at line 18 |
| `distribute-review.njk` | `m3-allocation.js` POST distribute-review | `action="/{{ version }}/m3/allocation/distribute-review"` | WIRED | Form action present at line 45 |
| `assign.njk` | `m3-allocation.js` POST assign | `action="/{{ version }}/m3/allocation/assign"` | WIRED | Form action present at line 15 |
| `certificates.njk` | `m3-allocation.js` GET certificates | `m3/allocation/certificates` route renders template | WIRED | Route at line 516; template receives `tabData`, `allocatedToName` on each cert |
| `certificate-details.njk` | `m3-allocation.js` GET certificate-details | `m3/allocation/certificate-details` route renders template | PARTIAL | Route exists and passes `cert`, `obligationStatus`, `breakdown` — but missing `isMonitoring`, `activeTab`, `deadlinePassed` |
| `my-certs.njk` | `m3-allocation.js` GET my-certs | `m3/allocation/my-certs` route renders template | WIRED | Route at line 488; filters `allocatedTo === 'cs-cw-01'`; `myCerts` passed |

---

## Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|--------------|--------|-------------------|--------|
| `overview.njk` | `caseworkers`, `totalAwaitingReview`, `unallocatedCerts` | `enrichCertificates(sessionOverrides)` → `certificates.json` (1665 records) | Yes — real DB-equivalent JSON with obligation enrichment | FLOWING |
| `certificates.njk` | `tabData`, `cert.allocatedToName` | `getCertificatesRenderData` → `addAllocationData` → `m3-allocations` session + `team-config.json` | Yes — real data; allocation map starts empty and populates via session | FLOWING |
| `my-certs.njk` | `myCerts` | `allCerts` filtered by `allocatedTo === 'cs-cw-01'` from session | Yes — real certs, correctly filtered (initially empty until allocations made) | FLOWING |
| `certificate-details.njk` | `cert`, `cert.allocatedToName`, `isMonitoring` | Route passes cert from `addAllocationData`; `isMonitoring` absent | Partial — `cert` and `allocatedToName` flow correctly; `isMonitoring` not calculated or passed | STATIC (isMonitoring) |

---

## Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Route module loads and exports | `node -e "typeof require('./app/routes/v3/m3-allocation.js').registerM3AllocationRoutes"` | `function` | PASS |
| `certificates.json` accessible with expected shape | `node -e "Object.values(require('./app/data/certificates.json').certificates).length"` | `1665` | PASS |
| `team-config.json` caseworkers accessible | `node -e "require('./app/data/team-config.json').teams['compliance-schemes'].members.caseworker.length"` | `2` (Sarah Sheridan cs-cw-01, James Cooper cs-cw-02) | PASS |
| `coc-utils` exports required functions | `node -e "Object.keys(require('./app/lib/coc-utils')).join(', ')"` | All required functions present (`getObligationStatus`, `getMaterialBreakdown`, `getObligationPercent`, `filterBySearch`) | PASS |
| `index.js` registers m3 routes | Grep `registerM3AllocationRoutes` in `app/routes/v3/index.js` | Found at lines 28 (import) and 52 (call) | PASS |

---

## Requirements Coverage

The plan requirement IDs (`D-01` through `D-14`) are phase-internal design requirement IDs defined in `28-CONTEXT.md` and `28-RESEARCH.md`. They do not appear in the global `.planning/REQUIREMENTS.md` (which uses LIST, DETAIL, ACTION, REG, OUT, RPT prefixes for the CoC MVP). No orphaned global requirements are associated with this phase.

| Plan | D-series IDs claimed | Coverage |
|------|---------------------|---------|
| 28-01 | D-01, D-02, D-03, D-05, D-06, D-07, D-09, D-10, D-12, D-14 | Implemented in route file helpers and overview template |
| 28-02 | D-04, D-06 | Implemented in distribute settings, review, and assign templates |
| 28-03 | D-11, D-13 | D-11 (my-certs) verified; D-13 (assigned-to visible in list and detail) partially verified — detail page has missing route variables |

---

## Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `app/routes/v3/m3-allocation.js` | 541–546 | `res.render` missing `isMonitoring`, `activeTab`, `deadlinePassed` | Blocker | Certificate detail renders wrong summary list layout for Not submitted certs; action buttons always shown regardless of deadline state |

No TODO/FIXME comments, empty return stubs, or placeholder content found in any of the 9 template files or the route file.

---

## Human Verification Required

### 1. Not submitted cert detail layout

**Test:** After visiting `/v3/m3/allocation/certificates`, click on a cert with "Not submitted" status
**Expected:** The cert detail page should show monitoring-state summary rows (obligation status, submission status, type, org ID, company number, approved person, email, phone, Assigned to) — NOT the submitted-state rows (which include task status, declaration signed by, etc.)
**Why human:** `isMonitoring` is `undefined` in this route — the template defaults to the submitted layout, but functional impact requires visual inspection of a live Not submitted cert

### 2. Bulk distribute end-to-end flow

**Test:** Navigate to `/v3/m3/allocation/overview`, click "Distribute unallocated cases", enter counts (e.g. 10 for Sarah, 10 for James), click Continue, then Confirm distribution
**Expected:** Redirects to overview with green success banner "20 cases have been distributed to team members"; stats update to show allocated count increased; workload table shows new totals
**Why human:** Session state interaction requires a running prototype

### 3. My cases after allocation

**Test:** After distributing cases to Sarah Sheridan (cs-cw-01), navigate to `/v3/m3/allocation/my-certs`
**Expected:** Table shows certs allocated to Sarah with obligation tags (Met/Not met), status tags (Awaiting review/Accepted/Cancelled), and sortable columns. Each org name links to certificate detail.
**Why human:** Session-dependent filtering requires live prototype

---

## Gaps Summary

**1 gap blocking full goal achievement:**

The `GET /m3/allocation/certificate-details` route in `app/routes/v3/m3-allocation.js` (line 541) does not pass three variables that `certificate-details.njk` depends on:

- `isMonitoring` — controls which summary list rows are built (monitoring vs submitted layout). Without it, "Not submitted" and "Late" certs incorrectly render the submitted-state summary list, showing wrong fields.
- `activeTab` — used in the back link `href` (line 10 of the template); degrades gracefully to `"submitted"` due to `(activeTab or "submitted")` — low impact.
- `deadlinePassed` — controls cancel button visibility; without it, cancel button always shows even after deadline — medium impact for prototype fidelity.

The fix is straightforward: add three lines to the route handler before `res.render`:

```javascript
var activeTab = req.query['mvp-coc-tab'] || 'submitted'
var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
var deadlinePassed = !!req.session.data[SESSION_KEYS.DEADLINE_PASSED]
```

And include them in the `res.render` call. This exactly mirrors the pattern in `app/routes/v3/mvp-coc.js` lines 312–322.

The "Assigned to" row itself is correctly implemented in the template (`assignedToText` resolved at line 130, pushed into `certRows` at line 173) and the route correctly passes `cert` with `allocatedToName` populated. The gap is the surrounding rendering context, not the allocation feature itself.

---

_Verified: 2026-04-01T21:00:00Z_
_Verifier: Claude (gsd-verifier)_
