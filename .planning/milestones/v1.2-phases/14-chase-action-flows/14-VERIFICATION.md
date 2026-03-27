---
phase: 14-chase-action-flows
verified: 2026-03-16T17:45:00Z
status: human_needed
score: 11/11 must-haves verified
re_verification: false
human_verification:
  - test: "Single chase from dashboard — submit chase form and confirm redirect"
    expected: "After submitting, user lands on dashboard with purple Chased tag on the org and a success notification banner with an Undo link"
    why_human: "Session flow and banner display require live browser interaction to confirm one-time flag clearing and correct redirect"
  - test: "Undo after single chase"
    expected: "Clicking Undo removes the Chased tag from the org and the banner disappears"
    why_human: "Requires live session to confirm pop() removes record and template stops rendering the purple tag"
  - test: "Chase filter tabs on dashboard"
    expected: "Clicking 'Not chased' shows only un-chased orgs; 'Chased' shows only chased orgs; 'All' restores full list"
    why_human: "Requires browser interaction with PRN table data loaded to confirm query parameter filtering renders correctly"
  - test: "Single chase from org page — confirm redirect back to obligations section"
    expected: "After submitting, user lands on the obligations sub-nav of the org page with success banner and Undo link"
    why_human: "from=org redirect path uses &section=obligations; requires browser to confirm the tab is active"
  - test: "Bulk chase: select 2-3 orgs, complete flow"
    expected: "Review page lists selected orgs; bulk chase form sends to all; dashboard shows count banner e.g. '3 organisations chased' with Undo"
    why_human: "Multi-step session flow with PRN table checkbox interaction requires browser"
  - test: "Chase all red shortcut"
    expected: "Clicking Chase all red selects only un-chased red orgs; if none remain, no action is taken (stays on dashboard)"
    why_human: "Requires knowing which orgs are currently red and un-chased in session at time of testing"
  - test: "Undo bulk chase"
    expected: "Clicking Undo removes the last chase entry from all affected orgs at once; Chased tags disappear for those orgs"
    why_human: "orgIds array undo path requires session state to confirm all records are popped correctly"
  - test: "Caseworker role — bulk controls absent"
    expected: "In caseworker view, the PRN table has no checkboxes, no Chase selected button, and no Chase all red link"
    why_human: "Requires switching to caseworker role in session to confirm template branch renders correctly"
  - test: "Chase history page"
    expected: "MoJ timeline shows entries newest first with date, user, reason label (human-readable), and message"
    why_human: "Requires completing at least one chase to populate the timeline then navigating via View chase history link"
---

# Phase 14: Chase Action Flows Verification Report

**Phase Goal:** Regulators can chase organisations about PRN obligation shortfalls — single and bulk flows with dashboard integration
**Verified:** 2026-03-16T17:45:00Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Regulator can click Chase on a PRN org from dashboard table or org page and see a form with reason dropdown, message textarea, and red/amber material breakdown | VERIFIED | `chase.njk` 98 lines: govukSelect with 5 reason options, govukCharacterCount 1000 chars, govukTable building material rows from filtered `materials` array, `<form method="post" action="/v2/chase">` with hidden org fields |
| 2 | After submitting chase form, regulator is redirected back to origin (dashboard or org page) with a success banner and undo link | VERIFIED | POST `/chase` handler at line 1047: reads `from` field, conditionally redirects to `/v2/organisation?orgId=X&section=obligations` or `/v2/dashboard#prn-obligations`; sets `v2-chase-banner` and `v2-chase-undo`; both dashboard.njk and organisation.njk render `govukNotificationBanner` with Undo link when `chaseBanner` is set |
| 3 | Clicking undo removes the chase record from session and the Chased tag disappears | VERIFIED | GET `/chase-undo` at line 1100: reads `v2-chase-undo.orgId`, pops last entry from `v2-chase-history[orgId]`, deletes empty arrays; dashboard and org page re-read from session on next load so `hasBeenChased` becomes false and Chased tag is not rendered |
| 4 | Chased orgs show a purple Chased tag alongside their RAG tag on both caseworker and team lead dashboard tables | VERIFIED | dashboard.njk line 544-546 (caseworker section) and line 930-932 (team lead section): `{% if org.hasBeenChased %} govukTag({ text: "Chased", classes: "govuk-tag--purple" })` in both table sections |
| 5 | Org page obligations section shows a notification banner with last chase details and a Chase again button after first chase | VERIFIED | organisation.njk line 388-395: `{% if lastChase %}` renders `govukNotificationBanner` with `titleText: "Chase sent"`, displaying `lastChase.date`, `lastChase.user`, `reasonLabels[lastChase.reason]` and a View chase history link; line 443: `"Chase again" if hasBeenChased else "Chase"` |
| 6 | Dashboard PRN table has filter tabs (All / Not chased / Chased) that filter the table via query parameter | VERIFIED | dashboard.njk lines 507-513 (caseworker) and 883-889 (team lead): `govuk-tabs__list` with links `?chase-filter=all`, `?chase-filter=not-chased`, `?chase-filter=chased`; dashboard.js lines 330-334 apply filter to `prnOrgs` array before render; `chaseFilter` passed to template for active tab highlight |
| 7 | Team lead can select multiple orgs via checkboxes and click Chase selected to start bulk chase flow | VERIFIED | dashboard.njk lines 894, 916-917: `<form method="post" action="/v2/chase-bulk-select">` wraps table; `<input type="checkbox" name="chase-select" value="{{ org.orgId }}">` per row; `govukButton({ text: "Chase selected" })` submits form; POST `/chase-bulk-select` at line 1156 normalises to array and stores in `v2-chase-pending` |
| 8 | Team lead can click Chase all red to auto-select all red un-chased orgs for bulk chase | VERIFIED | dashboard.njk has "Chase all red" link to `/v2/chase-all-red`; GET `/chase-all-red` at line 1169: filters `prnOrgs` to `worstStatus === 'red'`, filters out already-chased orgs from `v2-chase-history`, stores orgIds in `v2-chase-pending`, redirects to bulk-review; redirects to dashboard if none remain |
| 9 | Bulk chase review page shows list of selected orgs before proceeding to reason/message step | VERIFIED | `bulk-review.njk` 59 lines: `govukTable` building rows from `selectedOrgs` with org name, type, RAG tag, obligation percentage; Continue button href `/v2/chase/bulk-chase`; GET `/chase/bulk-review` at line 1196 loads full `prnOrgs` list and filters to pending orgIds for display |
| 10 | After bulk chase, team lead is redirected to dashboard with success banner showing count and undo link | VERIFIED | POST `/chase-bulk` at line 1221: sets `v2-chase-banner = { orgName: count + " organisations", count: count }`; dashboard.njk line 816-817: `{% if chaseBanner.count > 1 %} {{ chaseBanner.count }} organisations chased`; `chaseUndo` renders undo link; `v2-chase-undo = { orgIds: [...] }` stored for bulk undo |
| 11 | Caseworkers do NOT see checkboxes or bulk chase controls | VERIFIED | Checkboxes and bulk buttons are only in the team lead conditional section (wrapped in `{% if isTeamLead %}` or equivalent team lead section); caseworker PRN table section has no `chase-select` inputs (confirmed by dashboard.njk structure: caseworker section ends before team lead section begins with bulk form) |

**Score:** 11/11 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/views/v2/chase/chase.njk` | Single chase form page with material breakdown, reason select, message textarea | VERIFIED | 98 lines; substantive implementation with govukTable, govukSelect, govukCharacterCount, form POST to /v2/chase |
| `app/views/v2/chase/chase-history.njk` | Full chase history page with MoJ timeline | VERIFIED | 54 lines; uses `moj-timeline` CSS classes with per-entry items; `govukInsetText` empty state |
| `app/routes/v2/dashboard.js` | Chase GET/POST/undo/history handlers and bulk chase handlers | VERIFIED | Contains `chase` throughout (lines 320-1274); all 9 route handlers present and substantive |
| `app/views/v2/dashboard.njk` | Chased tag, chase link, filter tabs, bulk selection UI | VERIFIED | Contains `Chased` tag (both sections), filter tabs (both sections), checkbox form with `chase-bulk-select`, Chase all red link, select-all JS |
| `app/views/v2/organisation.njk` | Chase button, notification banner, chase history link | VERIFIED | Contains `chase` throughout obligations section; notification banner, Chase/Chase again button, View chase history link all present |
| `app/views/v2/chase/bulk-review.njk` | Review page listing selected orgs | VERIFIED | 59 lines; substantive table rendering selectedOrgs with govukTag status indicators |
| `app/views/v2/chase/bulk-chase.njk` | Bulk chase reason/message form | VERIFIED | 62 lines; govukSelect + govukCharacterCount, POST to /v2/chase-bulk, dynamic button text with count |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `dashboard.njk` | `/v2/chase?orgId=X&from=dashboard` | Chase link in PRN table action column | WIRED | Line 550: `href="/v2/chase?orgId={{ org.orgId }}&from=dashboard"` in caseworker section; line 953: same in team lead section |
| `chase.njk` | `POST /v2/chase` | Form submission | WIRED | Line 54: `<form method="post" action="/v2/chase">` with all required hidden fields |
| `dashboard.js` | `v2-chase-history` session key | Chase record storage and retrieval | WIRED | Line 1072-1078: initialises and appends to `v2-chase-history[orgId]`; line 321: reads for enrichment; line 1103: reads for undo |
| `dashboard.njk` | `POST /v2/chase-bulk-select` | Form wrapping checkboxes and Chase selected button | WIRED | Line 894: `<form method="post" action="/v2/chase-bulk-select">` present in team lead section |
| `bulk-review.njk` | `/v2/chase/bulk-chase` | Continue button linking to bulk reason/message page | WIRED | Line 52: `govukButton({ text: "Continue", href: "/v2/chase/bulk-chase" })` |
| `dashboard.js` | `v2-chase-pending` session key | Bulk chase appends to each org's history | WIRED | Line 1163: stored by `chase-bulk-select`; line 1192: stored by `chase-all-red`; line 1197, 1212, 1222: read by review/form/process handlers; line 1271: cleared after processing |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| PRN-TASK-01 | 14-01-PLAN.md | Chase action flow — POST endpoint marks an org as chased with session flag and undo banner pattern | SATISFIED | Full single chase flow implemented: GET chase form, POST /chase with session storage, GET /chase-undo with pop(), dashboard and org page integration, MoJ timeline chase history page |
| PRN-TASK-02 | 14-02-PLAN.md | Bulk chase action — multi-select amber/red orgs and trigger batch chase using existing multi-select pattern | SATISFIED | Full bulk chase flow implemented: checkbox column in team lead table, POST /chase-bulk-select, GET /chase-all-red, bulk-review page, bulk-chase form, POST /chase-bulk batch processor with undo support |

Both requirements marked complete in REQUIREMENTS.md at lines 308-309.

### Anti-Patterns Found

No anti-patterns detected in any of the six chase-related files. No TODO/FIXME/placeholder comments, no empty implementations, no stub return values.

### Human Verification Required

#### 1. Single chase end-to-end from dashboard

**Test:** Navigate to dashboard as a caseworker, find a red or amber org in the PRN obligations table, click "Chase", complete the reason and message fields, submit
**Expected:** Redirect to dashboard with a success notification banner saying "[orgName] has been chased" and an Undo link; the org now shows a purple "Chased" tag alongside its RAG tag
**Why human:** Session banner flags are cleared after first GET — requires browser to confirm one-time display works and does not persist on reload

#### 2. Undo after single chase

**Test:** After completing a single chase, click the Undo link in the banner
**Expected:** The Chased tag disappears from the org row; the banner is gone; the chase-undo session key is cleared
**Why human:** Requires live session state to confirm `pop()` removes the record and the template re-renders without the tag

#### 3. Filter tabs behaviour

**Test:** With at least one chased org present, click the "Chased" filter tab, then "Not chased", then "All"
**Expected:** Each tab filters the table correctly; the active tab is highlighted; when no orgs match the filter an appropriate inset text message is shown
**Why human:** Requires data and query parameter interaction in browser to confirm tab highlighting and empty state messages

#### 4. Single chase from org page with correct redirect

**Test:** Navigate to an org's obligations section, click "Chase", submit the form
**Expected:** Redirect lands back on the obligations section (`?section=obligations`) of the same org with success banner — not on the dashboard
**Why human:** The `from=org` redirect path requires browser to confirm the obligations tab is active after redirect

#### 5. Bulk chase: select then complete flow

**Test:** As team lead, select 2-3 orgs using checkboxes, click "Chase selected"; on review page verify the correct orgs are listed; click Continue; fill in reason and message; submit
**Expected:** Dashboard shows "[N] organisations chased" banner with Undo; all selected orgs show purple Chased tag
**Why human:** Multi-step session flow with checkbox interaction and PRN data loading requires browser

#### 6. Chase all red shortcut

**Test:** As team lead, click "Chase all red"; verify the review page lists only red, un-chased orgs; complete the bulk chase flow; click "Chase all red" again
**Expected:** Second click on Chase all red stays on dashboard (no-op because all red orgs are already chased)
**Why human:** Depends on which orgs are red in the current data snapshot and session state

#### 7. Undo bulk chase

**Test:** After completing a bulk chase, click Undo in the success banner
**Expected:** Chased tags disappear from all affected orgs simultaneously; the banner does not reappear
**Why human:** The `orgIds` array undo path iterates multiple session keys — requires browser to confirm all tags clear at once

#### 8. Caseworker role — bulk controls absent

**Test:** Switch to a caseworker user, navigate to dashboard
**Expected:** PRN table has no checkbox column, no "Chase selected" button, no "Chase all red" link; single "Chase" link per row remains
**Why human:** Requires switching user role in session via the user switcher to confirm the template branch renders the correct section

#### 9. Chase history page

**Test:** After chasing an org at least once, navigate to the org obligations section and click "View chase history"
**Expected:** MoJ timeline shows entries with date, user name, human-readable reason label (not raw value like "request-evidence"), and message text; newest entry appears first
**Why human:** Requires completed chase records in session and browser rendering to confirm MoJ timeline CSS renders correctly and `reasonLabels` lookup resolves to display text

### Gaps Summary

No gaps. All 11 observable truths are verified, all 7 artifacts exist with substantive content, all 6 key links are wired, and both requirements (PRN-TASK-01 and PRN-TASK-02) are satisfied in the codebase. Remaining items are human verification checks — visual rendering, session flow confirmation, and role-switching behaviour that cannot be verified by static code analysis.

---

_Verified: 2026-03-16T17:45:00Z_
_Verifier: Claude (gsd-verifier)_
