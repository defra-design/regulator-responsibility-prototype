---
title: Show previous submissions under each re-submission in the v4 lists
status: done
started: 2026-11-11
area: v4 registration and packaging data lists
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# Show previous submissions under each re-submission in the v4 lists

## 1. Context and goal

- **Problem and trigger:** The registration and packaging data lists have a Submission type column that repeats "First submission" or "Re-submission" on every row, so most of the column says the same thing. A re-submission row doesn't show what it replaced: to see the previous submission's status, when it was actioned and by whom, a caseworker opens the details page and reads its Previous submissions card. Trigger: user, 11 Nov 2026, looking at `/v4/registration/index`.
- **Who:** Regulator caseworkers in the signed-in regulator's nation. The admin user (Unassigned, Assigned to me, Assigned to team, Completed) and the basic user (To action, Completed), plus the search results on each list.
- **User needs:** INV-04 ("to see what data a producer has submitted for previous years"). Its pain point: "re-submissions over-writes the previous submission so the audit trail is lost". INV-06 (history of a producer's activity) is cited by the current approach in `resubmissions-display`.
- **Evidence:**
  - User needs log, INV-04 and its pain point (`/docs/caseworking/research/regulator-user-needs`).
  - The current approach, "How we display re-submissions", option 5 of five, agreed 22 Oct 2026 (`/docs/cdp-across-journeys/design-options/resubmissions-display`). Option 3 nested re-submissions with their original and is in that doc's git history.
  - Decision, 16 Oct 2026: every submission is its own row in the UI. A re-submission has its own status; the original keeps its own.
  - Decision, 3 Nov 2026: v4 packaging data is its own process. A query is answered by re-submitting, and the newest supersedes the older.
  - **Assumption:** no research yet on showing the previous submission in the list itself.
- **Outcomes:**
  - From the list alone, a caseworker can tell a row is a re-submission without reading a column on every row.
  - From the list alone, they can see each previous submission's status now, when it was submitted, when it was actioned and by whom, and open its details page.
- **Done looks like:** On every v4 registration and packaging data list (admin user tabs, basic user tabs, search), a re-submission row has its previous submissions shown beneath it, newest first, each with status, date submitted, date actioned, actioned by and a link to its details page, with a toggle to hide them. The Submission type column is gone. The mock data has re-submissions with 1, 2 and 3 previous submissions.
- **In scope:**
  - Registration and packaging data lists, admin user and basic user tabs, and their search results.
  - Removing the Submission type column from those lists, and registration Completed's Re-submission status column.
  - Packaging: a Queried original answered by a re-submission moves from active work to Completed.
  - Mock data: re-submissions with 1, 2 and 3 previous submissions, for registration and for packaging data.
  - A design options section in "How we display re-submissions" (`app/docs/cdp-across-journeys/design-options/resubmissions-display.html`) before any build (user, 11 Nov 2026).
- **Out of scope:**
  - Approved persons' Application type column: applications aren't a chain of re-submissions (user, 11 Nov 2026).
  - CSoC: it has no re-submissions (`resubmissions-display`).
  - Details pages and their Previous submissions card: the list is the problem raised.
  - Download reports (CSV): reporting keeps its own row shape (decision, 16 Oct 2026).
  - v3: v3 and v4 are independent.
  - Blocking cancel of an original while its re-submission is open: its own change (user, 11 Nov 2026, Q3).
  - Changing who a re-submission is allocated to: the outcome is the same today (user, 11 Nov 2026).
- **Constraints:**
  - v4 only. Never port to v3.
  - Built as a feature toggle (user, 11 Nov 2026): off by default, so the lists show today's Submission type column. `?resubmissions=tree` switches it on and `?resubmissions=column` off, kept for the session, as `?view=future` is (`allocation-layer.js:134`). No link anywhere. Only the display is toggled: the new data and the packaging Completed rule apply either way.
  - The previous submission stays a row of its own as well (user, 11 Nov 2026: "that stays there, this is for reference of the status of the previous file").
  - Registration data comes from the shared `app/lib/data/` and `submissions.json`, which v3 also reads. The extra re-submissions go into the shared data (user, 11 Nov 2026), so v3's lists gain those rows too; the snapshot compare must show it and nothing else in v3.
  - Tables stay in `moj-scrollable-pane` and sortable. Sorting must keep each previous submission under its re-submission.
- **Data:**
  - Registration: re-submissions nested on the original as `resubmissions: [{ refNumber: <original>-R1, … }]` (`app/lib/data/registrations.js`). Only one per original today. Registration has 2 re-submissions on Assigned to team and 3 on Completed.
  - Packaging data: v4's own seeded cases (`app/lib/v4/packaging-submissions.js`). It has 3 re-submissions on Assigned to team and none on Completed.
  - Date actioned and actioned by: seeded for decided rows (`app/routes/v4/cdp-migration.js:681`, `:814`).
  - Statuses: registration originals Pending, Queried, Granted, Refused, Cancelled; re-submissions Pending, Queried, Accepted, Rejected. Packaging Pending, Queried, Accepted, Rejected.
- **Decisions already made (user, 11 Nov 2026):**
  - Each previous submission shows its status now, date submitted and a "View submission" link to its details page. Date actioned and actioned by were dropped in round 2: the details page has them.
  - The whole chain shows, newest first; examples with 1, 2 and 3 previous submissions.
  - The previous submission keeps its own row as well.
  - The Submission type column goes.
  - Previous submissions are always shown, with no toggle (round 3: a toggle per list, then per row, then the details component were all tried and taken out).
  - "Re-submission" sits under the organisation name in grey text, not a tag (content designer check; user, 11 Nov 2026), with a "Previous submissions" label under it where the tree line starts.
  - "View submission" opens in the same tab, with no "(opens in new tab)".
  - The hidden row header reads "Previous submissions, [organisation name]:".
  - Admin user tabs, basic user tabs and search results all get it.
  - A design options doc comes before the build, as a new section of "How we display re-submissions".
  - The extra registration re-submissions go into the shared data, not a v4-only option.
  - Approved persons is out of scope.
  - A basic user's tree shows previous submissions other people decided, with their names.
  - Previous submissions show no reference: the re-submission row above shows it.
  - Registration Completed's Re-submission status column goes too.
  - Packaging: a Queried original answered by a re-submission leaves active work and shows in Completed, still Queried.
  - Each submission in a chain is actioned before the next arrives (registration as packaging).
  - The tree covers the re-submission's own relevant year or submission period, which may be an earlier year.
  - Date actioned shows the date only.
  - Blocking cancel of an original while its re-submission is open is out of scope: raise it as its own change.
- **Assumptions:**
  - Allocation doesn't change: whoever holds the producer also actions their cases, so a re-submission reaches the person who actioned the previous one (user, 11 Nov 2026).
  - No research yet on lists showing the previous submission.

**Clarity:**

```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.7 / 0.7  ✓ list-level need is an Assumption
Scope               0.8 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

From `business-analyst`, 11 Nov 2026. **Complexity:** two lists, two personas, five surfaces, chains of 1 to 3. The risk is not in the cells: parent and child rows break what the table assumes (one row is one submission for sort, pagination, select-all and counts), the previous submission is often not in the list the regulator is on, and statuses and deciders must come from this session's decisions, not the raw data.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | A packaging query is answered by re-submitting while the case is held (original Queried, re-submission Pending) | The re-submission shows the original beneath it as Queried, with when and who queried it. The original keeps its own row (see Q1). | 3 Nov 2026 decision; `packaging-submissions.js:5-11`; VAL-S-036 |
| S2 | The chain grows: a second re-submission arrives after the first was actioned | Newest first: R2 with R1 and the original beneath it. R1 and the original keep their own rows. | Brief decisions; 3 Nov 2026 "newest supersedes, re-submit only once actioned" |
| S3 | A previous submission is decided in this session (or in v3) and the regulator returns to the list | Its entry shows the new status, decider and date. | VERSION.md "Shared with v3"; `cdp-migration.js:676-695` |
| S4 | The re-submission itself is accepted or rejected | It moves to Completed with its previous submissions unchanged. A rejected re-submission leaves the granted original as the current record. | CLAUDE-REFERENCE "Domain rules" |
| S5 | An original is cancelled after a re-submission was raised against it | The entry shows Cancelled, with who and when. Blocking this is its own change (Q3). | CLAUDE-REFERENCE (Cancelled originals only); `cdp-migration.js:2077-2079` |
| S6 | Chains of 1, 2 and 3 previous submissions, mixed statuses | Each shows its own status in its own vocabulary (originals Granted, Refused, Cancelled; re-submissions Pending, Queried, Accepted, Rejected), newest first. | Brief decisions; CLAUDE-REFERENCE "Status vocabularies" |
| S7 | A previous submission sits in another tab, or in no list (older than 12 months, or not the basic user's) | It still shows beneath the re-submission, with a working link. | Brief constraint; `cdp-migration.js:198-204`; `allocation-layer.js:431` |
| S8 | A basic user's re-submission has previous submissions held or decided by other people | They show, with the deciders' names. **Assumption** (Q4). | VERSION.md "Who you are"; VAL-S-045 |
| S9 | Sort by any column, both ways, ties, remembered sort on reload | Previous submissions stay directly under their re-submission and never sort on their own. | Brief constraint; 9 Nov sorting brief; `application.js:286-318` |
| S10 | 20 rows a page | A chain never splits across pages. Pages, tab counts and the "n submissions" summary count submissions, not tree rows. **Assumption:** pages count parents. | `application.js:339-355`; `cdp-migration.js:178-180`; VAL-S-008 |
| S11 | Select all, Assign, Assign to me, Unassign | Previous-submission rows have no checkbox and are never selected, counted or assigned. | VAL-S-022, VAL-S-034 to 036; `allocation-cells.njk` |
| S12 | Search finds both the re-submission and its previous submission | Each result is its own row; the re-submission result carries its tree, so the original can appear twice. Not de-duplicated. | VAL-S-048; `cdp-migration.js:363-371` |
| S13 | A basic user's search finds their re-submission | Results stay their own cases only; the tree beneath still shows the whole chain. | VAL-S-049; `cdp-migration.js:1717` |
| S14 | A first submission, or a re-submission whose original can't be found | No toggle and no empty tree. A missing original shows nothing and doesn't error. **Assumption:** a data fault, not a state to design. | `cdp-migration.js:509` |
| S15 | A previous submission not yet actioned | Date actioned and actioned by read "No data" (a value will come). Queried counts as actioned. | Project rule "No data vs Not applicable"; `cdp-migration.js:648-649` |
| S16 | Dates along a chain | Each submission is actioned before the next is submitted. New chain data keeps that order. **Assumption.** | `cdp-migration.js:662`; `packaging-submissions.js:76` |
| S17 | Compliance scheme registration (registers twice, large and small) | One chain per size; a large chain never mixes with small. A cancelled scheme record has no chain. | CLAUDE-REFERENCE; `registrations.js:16-20,160-163` |
| S18 | Compliance scheme packaging data, H1 and H2 | A chain belongs to its period's original; an amended earlier period joins that period's chain. | `cdp-migration.js:315-319`; `packaging-submissions.js:88-92` |
| S19 | A packaging Queried original superseded by its re-submission | Its status stays Queried; there is no Superseded status. It leaves To action and Assigned to team for Completed (Q1). | 3 Nov 2026 decision; `cdp-migration.js:587` |
| S20 | Previous submissions always shown | No toggle; without JavaScript everything shows the same. | User, 11 Nov 2026 (round 3) |
| S21 | Screen reader and keyboard | The re-submission's row header reads the organisation then "Re-submission". The "Previous submissions" label and tree lines are hidden from screen readers. Each previous submission's row header says "Previous submissions, [organisation name]:" in hidden text; its link reads "View submission from [date]". No checkbox on previous submissions. | CLAUDE.md hard rules; WCAG 2.2 AA |
| S22 | The Submission type column goes, and registration Completed's Re-submission status | Gone from both lists and the registration search. Approved persons' Application type stays (shared cell macro). | Brief scope; `allocation-cells.njk:84-92` |
| S23 | Download report (CSV) | Unchanged: one row per submission, no tree. | Decision 16 Oct 2026; VAL-S-013 |
| S24 | The producer moves nation while the list is open | The whole chain leaves the pool together. | VERSION.md "Each regulator's own nation" |
| S25 | Reference shown for a previous registration submission | None: the re-submission row above shows the reference (Q7). | `submissions-tabs.njk:88`; `submission-history.js:68` |
| S26 | Re-submissions added to the shared data | v3 lists gain those rows; v4 seeded holders (by row index) may shift. Snapshot compare shows only these. | Brief constraint; `allocation-layer.js:272-276` |
| S27 | New chain entries in the data | Each has its own date, time and status, so it doesn't inherit the original's. | `registrations.js:67-75`; `cdp-migration.js:681` |

**Gotchas:**

- The tab status isn't the submission's own: an accepted re-submission's registration status is Granted. The tree reads the displayed status.
- The original's status stored on a re-submission ignores this session's decisions. The tree must read the rows with decisions applied.
- The sortable table, the 20-row pagination and the tiebreak treat every row as independent. Child rows need handling so they stay with their parent.
- Tab counts are the row count. Tree rows must not be added to it.
- Chains must be built before the tab, 12-month, basic user and search filters, or previous submissions vanish.
- Registration has no compliance scheme re-submissions, and the shared loader wouldn't show them: scheme examples need a shared loader change.
- The registration filter variants (`index--moj-filter`) filter on Submission type; flag in Plan.
- "How we display re-submissions" has a "For screen reader users" section that assumes the Submission type column.

**Questions for the team** (all answered by the user, 11 Nov 2026):

- Q1: Once a packaging Queried original is answered by a re-submission, is it still active work? **No: it moves to Completed, still Queried.**
- Q2: Can a registration re-submission follow one that is still Pending or Queried? **No: only once actioned.**
- Q3: Can an original be cancelled while its re-submission is open? **No, block it, but as its own change, out of scope here.** The tree shows whatever status the original has.
- Q4: May a basic user's tree show submissions other people decided, with names? **Yes.** Most often the same person gets the re-submission.
- Q5: One toggle per list or per row? **Neither: no toggle, always open** (round 3).
- Q6: Does registration Completed's Re-submission status column stay? **No, it goes.**
- Q7: Which reference does a previous registration submission show? **None**: the re-submission row shows it.
- Q8: Date actioned with or without time? **Date only.** For Queried, actioned by is who queried it (**Assumption**).
- Q9: How far back? **The re-submission's own relevant year or period**, which may be an earlier year.

## 3. Approach

Options with mock-ups: "How we display re-submissions", section "Previous submissions in the lists: options" (`/docs/cdp-across-journeys/design-options/resubmissions-display#lists-tree`).

- **Existing component or pattern to reuse:** the list tables' shared cells (`app/views/v4/includes/allocation-cells.njk`, `allocation/_table-cells.njk`); the details pages' Previous submissions wording (`submission-history/template.njk:50`, `detail-submission-history.njk:16,34`); the sort, tiebreak and pagination scripts (`application.js:263-450`), which need to keep tree rows with their parent.
- **Reuse across journeys or keep isolated:** each list keeps its own markup: registration and packaging data separately (user, 11 Nov 2026).

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Each previous submission is a row in the list's own columns, indented under the re-submission | | Not taken (round 1) |
| B | One row under each re-submission holds a small table of its previous submissions, with its own headers | | Not taken (round 1) |
| C | A blue bar and grey tint group the re-submission (tagged Re-submission) with its previous submissions; the first is labelled "Previous submissions"; status, Date actioned and Actioned by under Submission status on every tab | | Not taken (round 2) |
| D | A tree line from a "Previous submissions" label under the Re-submission tag; link, Date actioned and Actioned by under the organisation name | | Carried forward as E |
| E | Option D's tree line, compact and always open: "Re-submission" in grey text under the organisation name, a "Previous submissions" label (hidden from screen readers) where the tree line starts, each previous submission shows only "View submission" (hidden " from [date]") with its date submitted and status; its row header carries hidden "Previous submissions, [organisation name]:" | Yes | **Chosen** (user, 11 Nov 2026) |

**Round 3 feedback (user, 11 Nov 2026):** the details component was tried (14px, smaller triangle, tree line from its point), then taken out: keep them open by default with no toggle, keep the lines, put the Re-submission tag back under the name, and make sure it reads well with a screen reader.

**Round 2 feedback (user, 11 Nov 2026):** the blue band (C) is too much. The tree line (D) makes the link much clearer, but Date actioned and Actioned by make it too dense: the details page has them. The toggle should be on each row and compact. The Re-submission tag goes above the organisation name.

**Round 1 feedback (user, 11 Nov 2026):** neither is good enough. Iterate Option A, the closest. Make it clear the row is a re-submission (the main goal), make the previous submissions look connected and clearly previous, and use "Previous submissions" as the label rather than "View submission". Explored with a workflow of agents: four directions, each critiqued, then refined.

## 4. Content

Every piece of wording the change adds, changes or removes, on the v4 registration and packaging data lists (admin user tabs, basic user tabs, search results).

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Both lists, a re-submission row | Grey text under the organisation name (not a tag: only statuses are tags) | Re-submission | Existing: `app/views/v4/registration/includes/submissions-tabs.njk:99` (the Submission type value) |
| Both lists, a re-submission row | Label under the tag, hidden from screen readers | Previous submissions | Existing: `app/views/v4/macros/submission-history/template.njk:50` |
| Both lists, a previous submission row | Link | View submission | Existing: `app/views/v4/includes/detail-submission-history.njk:16` |
| Both lists, a previous submission row | Link, visually hidden suffix | from [date submitted] | Existing: `app/views/v4/includes/detail-submission-history.njk:16` (" from {{ dateText }}") |
| Both lists, a previous submission row | Row header, visually hidden | Previous submissions, [organisation name]: | User, 11 Nov 2026 ("Use the mock-up's wording"): "Previous submissions, " then the organisation name, then ":" |
| Both lists, a previous submission row | The row header and link together, as the template holds them (organisation name and date filled in when shown) | Previous submissions, : View submission from | The two rows above, joined |
| Both lists' search results, with the toggle on | Table caption, visually hidden | Search results | Existing: `app/views/v4/registration/index.njk` and `packaging-data/index.njk` (the govukTable caption), written out as a table so previous submission rows can be marked |

The details page's link also says "(opens in new tab)" and opens one; in the lists the link opens in the same tab, with no suffix (user, 11 Nov 2026).

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| Both lists, every tab | Submission type (column heading, `submissions-tabs.njk:78` registration, `:70` packaging data) |
| Both lists, every tab | First submission (`submissions-tabs.njk:99` registration, `:81` packaging data) |
| Registration search results | Submission type (`registration/index.njk:100`) and First submission / Re-submission (`:117`) |
| Registration, Completed tab | Re-submission status (column heading, `registration/includes/submissions-tabs.njk:76`) |

"Re-submission" stays, as a tag, so it is not removed.

**Content designer check** (11 Nov 2026), for the user to decide:

1. "View submission": both existing uses add "(opens in new tab)" and open a new tab (`detail-submission-history.njk:16`, `allocation/activity.njk:77`). The lists would open it in the same tab, without the suffix.
2. The grey "Re-submission" tag: no colour clash (grey isn't a list status), but it would be the only tag in these lists that isn't a status, beside status tags. Keep the tag, or plain text.
3. The hidden row header has no precedent; it must say which re-submission the row belongs to, before the link.
4. "Submission type" stays on the details pages, and v3 keeps both columns (intended). The docs that describe the column need updating: "How we display re-submissions", `v4/VERSION.md`, and the v4 previous submissions build guide.

## 5. Plan

- **Pages and files that change:** (each list change sits behind the toggle; with it off, the lists render as today)
  - `app/views/v4/registration/includes/submissions-tabs.njk` and `app/views/v4/packaging-data/includes/submissions-tabs.njk`: remove the Submission type column (and registration Completed's Re-submission status column); add the Re-submission tag, the label and the previous submission rows. Each list keeps its own markup (user, 11 Nov 2026).
  - `app/views/v4/registration/index.njk`: the search results lose Submission type and gain the tree. `app/views/v4/packaging-data/index.njk`: its search results have no Submission type column; they gain the tree.
  - `app/lib/v4/allocation-layer.js` or `app/routes/v4/cdp-migration.js`: read the toggle from `?resubmissions=` into the session.
  - `app/routes/v4/cdp-migration.js`: build each re-submission's previous submissions (same producer, same relevant year or submission period, newest first) from the full pooled rows with this session's decisions applied, before the tab, 12-month, basic user and search filters. Packaging: a Queried original answered by a re-submission moves from active work to Completed (Q1).
  - `app/data/submissions.json` (shared with v3): registration re-submissions so there are chains of 2 and 3. `app/lib/v4/packaging-submissions.js`: packaging chains of 1, 2 and 3.
  - `app/assets/javascripts/application.js`: sorting, the tiebreak and the 20-a-page pagination keep previous submission rows with their re-submission and count only re-submission and first submission rows.
  - `app/assets/sass/_v4.scss`: the tree line, the grey "Re-submission" text and smaller grey type, inside `.v4`.
  - Docs: "How we display re-submissions" (the approach and "Where it is built"), `app/views/v4/VERSION.md`, the v4 previous submissions build guide.
- **Must not change:** approved persons' Application type column; CSoC; the details pages and their Previous submissions card; the CSV download (one row per submission); allocation (who holds what); tab counts and summaries (they count submissions, not tree rows); v3, apart from the extra registration re-submission rows from the shared data.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare (toggle off): only rows added by the new data, and packaging rows moved by the Completed rule. With `?resubmissions=tree`: v4 registration and packaging data lists (every tab, both personas) and their search results; v3 registration lists only where the new shared re-submissions add rows
  - Pages to open: `/v4/registration/index?persona=admin-user` (each tab), `?persona=basic-user`, `/v4/packaging-data/index` (both personas), a search on each
  - Scenarios to walk: S1 to S27, in particular S3 (decide a previous submission, return to the list), S9 (sort each column), S10 (pagination with chains), S11 (select all), S12 (search), S19 (Queried packaging original to Completed), S21 (screen reader: check the accessibility tree)

## 6. Verification

11 Nov 2026.

- **`npm test`:** 193 passed, all journey checks pass.
- **`node scripts/check-copy.js`:** passes (every added wording is in section 4).
- **Snapshot compare** (`before-` / `after-v4-resubmission-tree-rows`, toggle off as the crawl has no session): 1,118 pages, 46 changed, 0 status changes. All 46 come from the new data:
  - v3 and v4 registration lists, counts and details/decision pages: the two new Pending and one Rejected registration re-submissions (Pending 80 → 82, Refused 11 → 12; dashboard and assign-count totals).
  - v4 packaging lists and decision pages: the new chains and the Queried rule (Completed 318 → 322).
  - **Knock-on (S26, as predicted):** seeded holders are by row position, so adding rows reassigns some existing cases. v4 registration: Unassigned 31 → 28, Assigned to team 32 → 37. v3 caseworking registration allocation: one case's holder changes (Fatima Khan → Ben Taylor).
  - 53 pages not reached and 52 new: sampled details pages, because the crawl takes a few rows from each list and the lists now hold different rows.
  - With the toggle off the Submission type column still renders; no list layout changed.
- **Scenarios walked** (Playwright, toggle on):
  - S6, S2: chains of 1, 2 and 3 render newest first on registration (A to Z, Waste Management & Consulting, Jason Plastics) and packaging (GAZEBO, Lattice Labels, Valpak Retail).
  - S9, S10: on registration and packaging, Assigned to team and Completed, every column sorted both ways: every previous submission stays under its re-submission, 20 main rows a page, previous submissions page with their re-submission. Also on first load (MoJ sorts then too).
  - S11: previous submission rows have no checkbox.
  - S12, S13: searches (`Jason`, `Valpak Retail`) show each submission's own row with its chain; the basic user's To action shows its chain.
  - S19, Q1: R26EP7845704704 and R25EP7071727374 (Queried, answered) are in Completed; R25EP7071727374-R1 and R25EP6061626364 (Queried, not answered) stay in Assigned to team.
  - S3: accepting R26EP7845704704 in the session changes its entry under Sun Europa's re-submission from Queried to Accepted.
  - S21: accessibility tree: previous submission rows read "Previous submissions, [organisation]: View submission from [date]", then date, period or year, and status; the label and lines are hidden.
  - S22: Submission type gone from tabs and registration search; registration Completed's Re-submission status gone; approved persons unchanged.
  - Not walked: S5 (cancel an original with an open re-submission, out of scope), S17 and S18 (no compliance scheme chains in the data), S24.
- **Gap:** registration search has no Date submitted column, so there a previous submission shows its link and status only (the date is in the link's hidden text).

**Follow-up, 12 Nov 2026 (user):**
- Previous submissions' status tags are grey (`govuk-tag--grey`), so they are less prominent than the re-submission's own status.
- Bowland Foods and Imperial Polythene each have a Pending re-submission in registration and packaging data, held by nobody, so Unassigned shows 2 re-submissions in each list. The seed leaves those two producers out (`seedUnassignedFamilies`), so no other case's seeded holder moves: registration Unassigned 28 → 30, Assigned to team 37 (4 re-submissions); packaging Unassigned 9 → 11, Assigned to team 5 re-submissions.
- Every tab has re-submissions: the admin user holds Amberdale and Jason Plastics (registration) and Sun Europa and Euro Packaging (packaging), so Assigned to me shows 2 each (`seedFamilyHolders`); the basic user is the seeded decider of Waste Management Assessment Services' and Valpak's decided re-submissions, so her Completed shows 1 and 2.

**Accessibility review, 12 Nov 2026** (accessibility-review skill; toggle on, admin and basic user, every tab and search, both lists):
- **axe-core:** 0 violations on 10 pages at 1280px and at 320px. Colour contrast came back "incomplete" (hidden tab panels), so it was measured: Re-submission marker and previous submission text 9.0:1, 14px link 6.1:1, grey tag text 12.5:1, tree lines 9.0:1 (1.4.3, 1.4.11 pass).
- **Screen reader semantics (accessibility tree):** the re-submission row reads "[organisation] Re-submission"; each previous submission is a row header, "Previous submissions, [organisation]: View submission from [date]", then date, year or period and status. Every row in every table spans the same number of columns as the head (1.3.1).
- **Keyboard:** order is checkbox, organisation link, then each View submission link, as on screen; the link takes the GOV.UK yellow focus style (2.4.3, 2.4.7). Sorting from the keyboard, every column both ways, keeps each previous submission under its re-submission.
- **Zoom and reflow:** at 320px (400%) and 640px (200%) the page has no sideways scroll; the table scrolls inside its focusable region (1.4.10, data table). Text-spacing overrides: nothing clipped, tree lines stay aligned (1.4.12).
- **Fixed:** the tree lines vanished in Windows High Contrast (forced colours), so they now use the system text colour there; the 14px sizes are now 0.875rem, so they grow with the browser's default font size (checked at 200%: 14px → 28px). Neither changes the default look.
- **Kept, user's decision:** previous submissions stay 14px (contrast passes; the user chose it to make them secondary).
- **Risk, not tested:** no run with a real screen reader. On tabs with an Assigned to column, a previous submission's status spans Submission status and Assigned to, and some screen readers may announce both headings; check with NVDA and VoiceOver.

**Screen reader simulation, 12 Nov 2026** (Guidepup Virtual Screen Reader in Chromium; registration Assigned to team, packaging basic user To action):
- **Fixed:** a blank cell was read under the checkbox column; the previous submission's row header now spans that column, and the tree moves over by its 44px, so nothing looks different.
- **Fixed:** in a links list the link read only "View submission from [date]"; the hidden "Previous submissions, [organisation name]: " is now inside the link, so it reads "Previous submissions, [organisation name]: View submission from [date]". Same wording, moved.
- **Kept (user):** the date is read in the link and again in the Date submitted cell, so two previous submissions from one producer still have different link names.
- **Not settled by the simulator:** it does not announce column headings, so the status-spanning-two-columns risk above still needs NVDA or VoiceOver.
