---
title: Cancelled submissions on the v4 certificates list
status: done
started: 2026-11-09
area: v4 certificates-of-compliance (admin user)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# Cancelled submissions on the v4 certificates list

## 1. Context and goal

- **Problem:** Team leads (admin user) can't see cancelled submissions as their own list on the v4 certificates page. What they can see today:
  - **Completed tab:** 10 cancelled rows, tagged Cancelled, mixed in with 46 Accepted. Columns: Organisation name, Organisation ID, Date submitted, Submission status, Assigned to. No date cancelled, reason or re-submission status. (Checked in the running prototype, 9 Nov 2026.)
  - **Download report:** the Cancellations count and, for each cancellation, Date submitted, Date cancelled, Cancelled by, Reason, Status when cancelled (`app/routes/v3/main-coc.js`, export-all). The v4 link goes to the v3 main export.
  - v4 had a Cancelled tab until 23 Oct 2026. It was removed when the tabs changed to follow who holds the work (commit `e0a70bf1`, Change: certificates-list-work-items-only). The include `app/views/v4/certificates-of-compliance/includes/cancelled-tab-panel.njk` and the macro `app/views/v4/macros/coc-cancelled-panel/` are still there, unused.
- **What team leads need to see** (user, 10 Nov 2026):
  - **Who came back:** whether each cancelled producer has re-submitted, so they know who to chase.
  - **Why and when:** the reason and the date each one was cancelled, on screen rather than only in the download.
- **Who:** Admin user (team lead) only. The basic user's list does not change (user, 10 Nov 2026).
- **The need, in the user's words** (10 Nov 2026, from user research not in the repo): "The need is to understand when a cancelled submission occurs, what is the current status. Has the new one not been submitted, is it now pending? is it accepted? There is also a reporting need to understand how often they are being cancelled, what the reasons are ansd by who"
- **User needs:** [to confirm] Candidates from the user needs log:
  - INV-05 "to see how a producer is progressing with submissions within a relevant year" so "I can nudge them towards compliance if needed"
  - CWM-16 "to see which submissions are assigned or unassigned" so "that I can track ongoing work and allocate new work"
- **Evidence:**
  - User request, 9 Nov 2026: "We want to fold in the ability to see cancelled submissions for team leads." The user says it comes from user research that is not in the repo (10 Nov 2026). [Link or name of the research: to add]
  - Searched the research in the Notes and thinking library. None of it says team leads need to see cancelled certificates or who re-submitted:
    - `app/docs/certificates-of-compliance/research/atos_ur_doc.html` says "Cancel: no scenario identified" and "No known cases of cancellation after 31 January".
    - `app/docs/cdp-across-journeys/research/rpd-regulators-pain-points.html` covers cancelling registrations, not certificates. It also quotes Research Round 1 Nov 2025, slide 22: "anything that's actioned, granted or cancelled drops off the system after 6 months."
  - The need is the user's account of that research. Until it's linked, mark it **Assumption**.
- **Done looks like:** A team lead can see every cancelled submission with its reason, date cancelled and whether the producer has re-submitted, without downloading the report (user, 10 Nov 2026). They find them on the Completed tab by sorting on Submission status (user, 10 Nov 2026).
- **Also checked:** the v4 download link follows the sub-navigation (`producer-type=direct-producer` or `compliance-scheme`), so schemes get their own file.

## 2. Scenarios

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Admin user opens Completed (direct producers) and sorts on Submission status | Every cancelled submission is grouped together. Submission status is already sortable | User, 10 Nov 2026; checked in the running prototype |
| S2 | A cancelled row on Completed | Shows Date cancelled and Reason | User, 10 Nov 2026 |
| S3 | The producer has not re-submitted / has re-submitted and it is waiting / it was accepted | Re-submission status shows Not submitted, Pending or Accepted, in the same tags as everywhere else | User, 10 Nov 2026; `buildCancellationRows`, `app/lib/coc-utils.js` |
| S4 | A producer cancelled more than once | One row per cancelled submission (as Completed already is); only the latest shows the re-submission's status, earlier ones read Cancelled | `app/views/v4/macros/coc-cancelled-panel/template.njk` (the rule the panel uses) |
| S5 | An accepted row on Completed | Date cancelled, Reason and Re-submission status read "Not applicable" | User, 10 Nov 2026; project rule: a value that never applies is "Not applicable" |
| S6 | Compliance schemes sub-navigation | Same three columns, schemes' rows only | Code: the list splits by producer type |
| S7 | Sorting the new columns | Date cancelled sorts by date; Reason A to Z; Re-submission status Not submitted, then Pending, then Accepted, then Cancelled. "Not applicable" rows sort after the real values on the first click. Secondary sort A to Z by organisation name (Completed already has it) | v3 Cancelled panel order; Completed's `data-sort-tiebreak="0"` |
| S8 | Completed's default order | Unchanged: Date submitted, newest first | **Assumption**: "cancelled should sort by A-Z" (user, 10 Nov 2026) was said for the Cancelled tab in Option A; Completed keeps its own default |
| S9 | Admin user cancels a submission in v4 | It appears on Completed with re-submission status Not submitted | `app/lib/state/` shared decisions |
| S10 | Click a cancelled row's organisation name | Opens that cancelled submission (unchanged) | Completed rows' `viewUrl` |
| S11 | Basic user opens their Completed tab | Unchanged: no new columns | User, 10 Nov 2026 (admin user only) |
| S12 | Reporting: how often, which reasons, by whom | Still in the Download report, unchanged | User, 10 Nov 2026 |
| S13 | Other admin tabs (Unassigned, Assigned to me, Assigned to team) and search results | Unchanged | Plan |

## 3. Approach

- **Existing component or pattern to reuse:** the v4 list's column config (`app/lib/v4/allocation-workflows.js`, `columnsFor`) and its cell macro (`app/views/v4/includes/allocation/_table-cells.njk`). Completed rows already carry each cancellation's date, reason and re-submission status from `buildCancellationRows`.
- **Reuse across journeys or keep isolated:** v4 only (v3 and v4 are independent), admin user only.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | A Cancelled tab after Completed, using v4's unused Cancelled panel. | Yes, at first | No: repeats data already in Completed (user, 10 Nov 2026) |
| B | Date cancelled, Reason and Re-submission status added to Completed, after Submission status; "Not applicable" on accepted rows. Sort on Submission status to find cancelled submissions. | | Yes (user, 10 Nov 2026) |
| C | A filter on Completed to show accepted or cancelled; new wording. | | No |

- **Options doc:** `app/docs/certificates-of-compliance/design-options/cancelled-submissions-design-options.html` (/docs/certificates-of-compliance/design-options/cancelled-submissions-design-options).
- **Completed tab:** keeps its cancelled rows; the new columns go between Submission status and Assigned to (user, 10 Nov 2026).
- **Reporting need:** stays in the Download report (user, 10 Nov 2026).

## 4. Content

Every piece of wording is reused. Nothing new is written.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| v4 admin Completed tab | Column header | Date cancelled | Existing: `app/views/v4/macros/coc-cancelled-panel/template.njk:85` |
| v4 admin Completed tab | Column header | Reason | Existing: same file, line 87 |
| v4 admin Completed tab | Column header | Re-submission status | Existing: same file, line 88 |
| v4 admin Completed tab | Empty cell on accepted rows | Not applicable | Existing: `app/views/v4/includes/allocation/search-panel.njk:114` |
| v4 admin Completed tab | Tags in Re-submission status | Not submitted, Pending, Accepted, Cancelled | Existing: `buildCancellationRows`, `app/lib/coc-utils.js`; Cancelled from `app/views/v4/macros/coc-cancelled-panel/template.njk:143` |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | |

**Content designer check:** Not needed: no wording is added, changed or removed; every line is already in v4.

## 5. Plan

- **Pages and files that change:**
  - `app/routes/v4/certificates-of-compliance.js`:
    - In `buildListPageData`, give each cancelled Completed row its date cancelled, reason and re-submission status, with sort keys. The Cancelled tag goes on rows whose re-submission was itself cancelled.
    - In `renderTeamLeadCerts`, ask for the cancellation columns.
  - `app/lib/v4/allocation-workflows.js`: `columnsFor` gains an option for the three columns, shown on Completed only, after Submission status.
  - `app/views/v4/includes/allocation/_table-cells.njk`: the text and tag cells show a `noDataText` hint ("Not applicable") when the row has no value, as date cells already do. This only applies where a column sets `noDataText`.
- **Must not change:**
  - v3, all folders
  - the v4 basic user list
  - the other admin tabs and the search results
  - the Download report
  - every other v4 workflow's tables, because no other column sets `noDataText` on a text or tag cell
- **Also changes:** the two v4 example pages that share `renderTeamLeadCerts` (`/examples/team-lead-overview`, `/examples/team-lead-list`) get the same Completed columns.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: the v4 admin certificates list, for both producer types, plus pages that render or redirect to it and the two example pages. No v3 page and no basic user page.
  - Pages to open: `/v4/certificates-of-compliance/admin-user/certificates?tab=completed`, for direct producers and compliance schemes, plus the basic user's list
  - Scenarios to walk: S1–S13

## 6. Verification

- `npm test`: passes (Jest, data checks, journey checks).
- Copy check: `node scripts/check-copy.js` passes.
- Snapshot compare (`before-` / `after-v4-csoc-cancelled-submissions`): 1,118 pages, 4 changed, all as expected. They are the v4 admin certificates list (`/admin-user/certificates`, `?tab=pending`, `?producer-type=direct-producer&tab=unassigned`) and `/admin-user/certificate-details` with no orgId, which renders the list. No v3 page and no basic user page changed.
- Scenarios walked in a browser (Playwright, 10 Nov 2026):
  - S1: sorting on Submission status puts Accepted first on the first click and Cancelled first on the second, all grouped together.
  - S2, S3, S6: direct producers have 46 accepted rows and 10 cancelled; schemes have 4 accepted and 3 cancelled. Every cancelled row has its date, reason and re-submission status. Direct producers: 2 Not submitted, 4 Pending, 1 Accepted, 3 Cancelled. Schemes: 1 Not submitted, 1 Pending, 1 Accepted.
  - S4: Aston & Fincher Limited is cancelled twice. The latest cancellation shows Pending; the earlier one shows Cancelled.
  - S5: every accepted row reads "Not applicable" in all three new columns.
  - S7: Date cancelled sorts by date, Reason A to Z, Re-submission status Not submitted, then Pending, then Accepted. On the first click, "Not applicable" rows sort after the real values.
  - S8: Completed still opens on Date submitted, newest first.
  - S9: after cancelling FOUR CROSSES NURSERY LTD (a fresh browser session), its Completed row shows Cancelled, 6 January 2027, "Not signed by correct person", Not submitted.
  - S10: organisation links are unchanged.
  - S11: the basic user's Completed tab has none of the new columns.
  - S12: the Download report is unchanged.
  - S13: Unassigned, Assigned to me and Assigned to team have none of the new columns.
- Commit: this one.
- Follow-up, 10 Nov 2026: at the user's request, the basic user's Completed tab gets the same three columns. That supersedes S11. Their rows show their own latest cancellation of each certificate. Snapshot compare: only 3 basic user pages changed. `npm test` and the copy check pass.
