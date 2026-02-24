---
phase: 04-task-actions
verified: 2026-02-24T11:13:25Z
status: gaps_found
score: 6/8 success criteria verified
re_verification: false
gaps:
  - truth: "User can complete an action starting from org view — org view -> detail page -> approve/reject/query -> return to org view"
    status: failed
    reason: "Organisation view has no clickable links from task rows to detail pages. Task reference numbers are rendered as plain text. The infrastructure (from/orgId param passing in detail routes, redirectUrl logic in actions.js) is in place but unreachable from org view."
    artifacts:
      - path: "app/views/v2/organisation.njk"
        issue: "Task rows render refNumber as plain text (line 135, 143), not as links to /v2/{taskType}/details. No detail page navigation exists from org view tabs."
    missing:
      - "Add clickable links from task rows in org view to /v2/{taskType}/details?ref={refNumber}&from=org&orgId={orgId} — carrying the from=org and orgId context params so the back link and post-action redirect work correctly"
  - truth: "After completing an action from org view, user returns to org view with success banner"
    status: failed
    reason: "Because org view has no task links, the from=org context is never set, so post-action redirects always go to dashboard regardless of user's navigation origin. The redirect logic in actions.js is correct but the entry point is missing."
    artifacts:
      - path: "app/views/v2/organisation.njk"
        issue: "No task links means from=org context can never be passed, breaking the origin-aware redirect flow for org view users."
    missing:
      - "Same fix as above: add task links with from=org and orgId params in org view task tables"
human_verification:
  - test: "Visually verify action buttons above the fold on detail pages"
    expected: "On a typical laptop viewport, the Approve/Query/Reject buttons are visible without scrolling on all four detail page types"
    why_human: "Cannot determine viewport scroll position programmatically — requires browser render"
  - test: "Verify banner does not reappear on page refresh"
    expected: "After completing an action and seeing the success banner, refreshing the page shows no banner"
    why_human: "Session flag clearing is implemented in code but requires live HTTP request cycle to confirm"
---

# Phase 4: Task Actions — Verification Report

**Phase Goal:** Regulators can complete grant/refuse/accept/reject actions from simplified detail pages and see feedback confirming their action
**Verified:** 2026-02-24T11:13:25Z
**Status:** gaps_found
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths (mapped to success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|---------|
| SC1a | User can approve/reject/query a registration from detail page | VERIFIED | `/v2/registration/details` has Approve/Query/Reject buttons. `/v2/registration/approve`, `reject`, `query` templates and POST handlers exist in `actions.js`. |
| SC1b | User can approve/reject/query packaging data from detail page | VERIFIED | `/v2/packaging-data/details` has action buttons. All three action templates and POST handlers exist. |
| SC1c | User can approve/reject/query approved person from detail page | VERIFIED | `/v2/approved-person/details` has action buttons including personId in hrefs. Action templates carry personId through hidden inputs. |
| SC1d | User can approve/reject/query org details from detail page | VERIFIED | `/v2/org-details/details` has action buttons. All three action templates and POST handlers exist. |
| SC2 | After completing an action, user sees a success notification banner | VERIFIED | `dashboard.njk` and `organisation.njk` render `govukNotificationBanner` when `actionBanner` session data present. Three banner types: green success (approve/query), blue important (reject). |
| SC3 | Detail pages are shorter/cleaner than v1 with fewer fields and action buttons above the fold | VERIFIED (automated) / HUMAN NEEDED (above fold) | All four detail pages use `govuk-grid-column-two-thirds`, `govukSummaryList` with 9-10 rows, no inline styles, no empty action columns. Action buttons placed after summary list and comments include — human verification needed to confirm above-fold visibility. |
| SC4a | After action from dashboard, user returns to dashboard | VERIFIED | `actions.js` `redirectUrl()` returns `/v2/dashboard` when `from` is not 'org'. Dashboard task links do not pass `from=` param, so detail pages default to dashboard context. Full loop: dashboard link → detail → action → dashboard redirect works. |
| SC4b | After action from org view, user returns to org view | FAILED | Org view task rows display `refNumber` as plain text with no links to detail pages. The `from=org` and `orgId` context params are never set from org view, so post-action redirect always targets dashboard instead. Infrastructure in `actions.js` and route handlers supports this flow but the entry point (task links in org view) is absent. |

**Score: 6/8 success criteria verified**

---

### Required Artifacts (Plan 01)

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/views/v2/registration/details.njk` | Full detail page with summary lists and action buttons | VERIFIED | 107 lines. Full govukSummaryList with 10 fields including registeredAddress, Companies House link, Power BI, submittedBy. Three-button action group (Approve/Query/Reject). Comments include present. |
| `app/views/v2/packaging-data/details.njk` | Full packaging data detail page | VERIFIED | 94 lines. govukSummaryList with 9 fields including SubmissionPeriod. Three-button action group. Comments include present. |
| `app/views/v2/approved-person/details.njk` | Full approved person detail page | VERIFIED | 103 lines. govukSummaryList with 9 fields including person.name, person.type, person.role, telephone, email. PersonId included in action button hrefs. |
| `app/views/v2/org-details/details.njk` | Full org details detail page | VERIFIED | 107 lines. govukSummaryList with 10 fields including registeredAddress, Companies House link. Three-button action group. |
| `app/views/v2/includes/comments.njk` | Reusable read-only comments section | VERIFIED | 30 lines. Two govukSummaryList cards (Producer comments, Regulator comments) with representative hardcoded text. Used via `{% include version ~ "/includes/comments.njk" %}` in all four detail pages. |
| `app/routes/v2/dashboard.js` | Enriched detail GET routes passing raw submission alongside task | VERIFIED | All four detail routes call `loadSubmissions('v2')`, find matching submission by refNumber, pass both `task` and `submission` to templates. Approved-person route also finds `person` from `submission.persons` using `p.id`. |

### Required Artifacts (Plan 02)

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/routes/v2/actions.js` | POST handlers for approve/reject/query, exports registerActionRoutes | VERIFIED | 221 lines. Exports `registerActionRoutes`. forEach loop registers 24 handlers (GET+POST for approve/reject/query across 4 task types). `setActionFlags` sets v2-action-* session keys and pushes to v2-actioned-refs array. |
| `app/views/v2/registration/approve.njk` | Confirm-button-only approval page | VERIFIED | 35 lines. govukButton "Approve registration", form POSTs to `/v2/registration/approve`, hidden inputs for ref/from/orgId, cancel link. |
| `app/views/v2/registration/reject.njk` | Rejection reason page with character count | VERIFIED | 46 lines. govukCharacterCount maxlength:500, label as page heading, hint text, warning button "Reject registration". |
| `app/views/v2/dashboard.njk` | Dashboard with action banner rendering | VERIFIED | Lines 16-53 render govukNotificationBanner for approved (green success), rejected (blue important), queried (green success) based on actionBanner.type. |
| `app/views/v2/organisation.njk` | Org view with action banner rendering | VERIFIED | Lines 39-80 render identical banner logic. Banner renders in govuk-grid-column-two-thirds before main heading. |
| 12 action templates total (approve/reject/query x 4 task types) | All exist | VERIFIED | Files confirmed: registration/{approve,reject,query}.njk, packaging-data/{approve,reject,query}.njk, approved-person/{approve,reject,query}.njk, org-details/{approve,reject,query}.njk. |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `actions.js` | `routes/v2/index.js` | `registerActionRoutes(router)` called at line 7 | WIRED | `index.js` imports `{ registerActionRoutes }` from `./actions` and calls it alongside `registerDashboardRoutes(router)`. |
| `actions.js` POST handlers | `dashboard.js` GET handler | `v2-action-ref` session flag read by dashboard GET | WIRED | POST handlers call `setActionFlags()` which sets `req.session.data['v2-action-ref']` and related keys. Dashboard GET reads these at lines 123-136 and clears them. Org view GET does the same at lines 194-207. |
| `dashboard.njk` | route handler | `actionBanner` object rendered in template | WIRED | Route passes `actionBanner` at line 166. Template uses `{% if actionBanner %}` at line 16. |
| `registration/details.njk` | `actions.js` | Approve/Query/Reject button hrefs include ref param | WIRED | Button hrefs: `/v2/registration/approve?ref={{ task.refNumber }}&from={{ from }}&orgId={{ fromOrgId }}`. Actions.js GET handlers read `req.query.ref`. |
| `approved-person/details.njk` | `actions.js` | personId carried through action chain | WIRED | Button hrefs include `&personId={{ task.personId }}`. Action GET handlers read `req.query.personId`. Approve template has hidden `<input type="hidden" name="personId" value="{{ personId }}">`. |
| `organisation.njk` task rows | `dashboard.js` detail routes | Links to detail pages with from=org context | NOT WIRED | Org view task rows (lines 134-147) render refNumber as plain text — no anchor tags, no navigation to detail pages. The `from` and `orgId` context that enables origin-aware redirects is never set from org view. |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|---------|
| TASK-02 | 04-02-PLAN.md | User sees success notification banner after completing an action | VERIFIED | govukNotificationBanner rendered in dashboard.njk and organisation.njk based on v2-action-* session flags. Three banner variants implemented (approved/rejected/queried). |
| TASK-03 | 04-01-PLAN.md, 04-02-PLAN.md | Detail pages simplified vs v1, fewer fields, action buttons above fold | PARTIALLY VERIFIED | Detail pages verified to have fewer fields than v1 equivalents and no inline styles. Above-fold position of buttons cannot be confirmed programmatically (human verification flagged). |

---

### Anti-Patterns Found

| File | Pattern | Severity | Impact |
|------|---------|----------|--------|
| `app/routes/v2/dashboard.js` line 120 | `// TODO: Phase 5 will make userName dynamic` | Info | Non-blocking — expected placeholder for future phase |

No stub implementations, empty handlers, or placeholder inset text found in any v2 detail or action templates.

---

### Human Verification Required

#### 1. Action buttons above the fold

**Test:** Open `/v2/dashboard`, click any task link to reach a detail page. Without scrolling, verify you can see all three action buttons (Approve, Query, Reject).
**Expected:** All three buttons are visible on the screen without scrolling on a standard laptop viewport (1280x720 or similar).
**Why human:** Cannot determine scroll position or viewport rendering programmatically.

#### 2. Banner does not persist on refresh

**Test:** Complete an action (e.g., approve a registration). On the dashboard, observe the green success banner. Press Cmd+R/F5 to refresh the page.
**Expected:** The banner does NOT reappear after refresh.
**Why human:** Requires live HTTP request cycle with actual session state — cannot simulate session flag clearing in static analysis.

#### 3. Actioned task removed from dashboard after navigation

**Test:** Approve a task. Note the org name. Navigate to `/v2/organisation?orgId={orgId}` for that org. Return to `/v2/dashboard`. Verify the approved task is not in any task list.
**Expected:** Task is absent from all dashboard tabs.
**Why human:** Requires live session persistence across navigation — v2-actioned-refs array used for filtering.

---

### Gaps Summary

Two success criteria fail from the same root cause: the organisation view (`app/views/v2/organisation.njk`) has no links from task rows to detail pages. The infrastructure for the org-view-originated action flow is complete — the route handlers, action routes, and redirect logic all support it — but the entry point (clickable task links with `from=org&orgId={orgId}` context params) was not implemented in either Plan 01 or Plan 02.

This means:
- **Success criterion 4 (partial):** Users CAN return to the dashboard after actioning a task from dashboard. They CANNOT trigger the org-view return path because org view has no navigable task links.
- **Success criterion 1 (partial):** Actions are reachable from dashboard. Actions are technically not reachable from org view (no task links), even though the task type tabs exist.

Phase 3 verification noted this as deferred to Phase 4 (truth 8 marked "N/A — DESIGN CHANGED"). Phase 4 did not implement it. The gap is small — adding `<a>` tags to task rows in org view with correct params — but it is needed for the phase goal to be fully achieved.

---

_Verified: 2026-02-24T11:13:25Z_
_Verifier: Claude (gsd-verifier)_
