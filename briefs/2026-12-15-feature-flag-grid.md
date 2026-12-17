---
title: Feature flag grid, a flag per workflow
status: done
started: 2026-12-15
area: home page (Caseworking in CDP card) and v4 CSoC, registration, packaging data and approved people
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Feature flag grid, a flag per workflow

## 1. Context and goal

- **Problem and trigger:** The home page feature flags (`app/views/index.njk:467–527`) are each on or off for the whole of v4. You cannot show a feature on one workflow and not another. The team wants to show stakeholders how a feature is delivered bit by bit, then rolled out to other workflows over time, without building lots of variations. User, 15 Dec 2026: "For example i may want to see how submission history works but only show it for new approved people as thats the first place it gets delivered, then add it to csoc next month to show stakeholderts how we deliver incrementally." Also: "allocation starts with assign only, then assign to others, then filter by reigion".
- **Who:** The designer presenting the prototype, and the stakeholders they show it to, at demos or by a shared link (user, 15 Dec 2026). The regulator personas on the pages do not change.
- **User needs:** Not applicable. This changes how the prototype is shown, not a feature for regulators. Each flagged feature keeps its own user needs.
- **Evidence:**
  - User, 15 Dec 2026 (this conversation), quoted above, plus the answers in Decisions.
  - Today's flags, and the session keys they write: `POST /v4/feature-flags`, `app/routes/v4/cdp-migration.js:2207–2218`; `app/views/v4/VERSION.md:220–235`.
  - Stable iterations: `briefs/2026-12-14-stable-iterations.md` (done). CSoC Iteration 2 ignores every flag (`res.locals.ignoreFlags`, `app/routes/v4/certificates-of-compliance.js:3353`).
- **Outcomes:**
  - A presenter can turn a feature on for one workflow and leave it off for the others, from one place.
  - A presenter can show allocation building up: assign to me only, then assign to others, then filter by area.
  - A presenter can copy a link, and anyone who opens it sees the same set of features on each workflow.
- **Done looks like:** On the Caseworking in CDP card, a grid has a row for each feature and a column for each workflow, with a tick in each cell. A ticked cell turns the feature on for that workflow only. A fresh session has no assign to others anywhere. A copy link button gives a URL that sets the same ticks in another browser.
- **In scope:**
  - A grid on the Caseworking in CDP card. It replaces the feature flags checkbox list (user, 15 Dec 2026).
  - Columns: CSoC, Registration, Packaging data, Approved people. **Assumption.**
  - Rows: today's flags that apply per workflow, plus a new row for assign to others.
  - Page width stays as one setting for all of v4, as it is not about a workflow. **Assumption.**
  - Assign to others becomes a flag, off by default, so a fresh session has assign to me only (user, 15 Dec 2026). It is the Assign button and the page that searches and lists people to assign to (user, 15 Dec 2026).
  - The Team workload panel, today's future allocation view (`?view=future`), becomes its own row: "a future iteration of allocation so holds its own checkbox" (user, 15 Dec 2026). Off by default.
  - With assign to others off, Unassign and Assign to me still work on every case, including cases held by others. An assign to others address opened directly goes back to the list (user, 15 Dec 2026).
  - A copy link that carries every tick in the URL (user, 15 Dec 2026).
  - Every existing flag and every workflow (user, 15 Dec 2026: "all existing flags and workflows"). Cells with no built feature show as not available, for example filter by area on CSoC.
  - A fresh session ticks the features that are agreed and released, and leaves the rest off (user, 15 Dec 2026: "agreed features that are released are ticked by default"). Released today: allocation with assign to me only; assign to others is next (user, 15 Dec 2026). So a fresh session has assign to me on every workflow and every other cell off.
  - Assign to me is the baseline on every workflow, not a row in the grid. **Assumption.**
  - Approved people's Application history, which shows all the time today, is off in a fresh session, as it is not named as released. **Assumption**, see Questions.
  - Today's one flag `a21-previous-submissions` becomes two rows, as they are two components (user, 16 Dec 2026: "Hisotrical submissions is its own comppent - treat them separately"):
    - **Application or submission history:** the activity timeline, `v4/includes/allocation/activity.njk`, which holds system events and case notes. On CSoC, registration and packaging data details, and on the approved people organisation page as "Application history" (`organisation-details.njk:449`, example `/v4/manage-organisation/organisation-details?id=900185&view=new`).
    - **Historical submissions:** the Submission history row on registration and packaging data details, and the page it opens (`registration-details.njk:292`). Not available on CSoC and approved people.
  - The Team workload row and the Assign to others row are independent (user, 16 Dec 2026). Team workload without assign to others shows the table only, with no assign links. **Assumption** for what it shows.
- **Out of scope:**
  - Releases, presets or dates in the grid: on or off ticks only (user, 15 Dec 2026).
  - Replacing stable iteration folders: the grid sits beside them, and they stay fixed versions for build (user, 15 Dec 2026).
  - Building a feature on a workflow that does not have it yet. It needs its own brief (user, 15 Dec 2026: "do 1 to start with and we can scale").
  - v3: v3 and v4 are independent (CLAUDE.md).
- **Constraints:**
  - CSoC Iteration 2 ignores the grid, as it ignores the flags today (`ignoreFlags`; `tests/routes/v4-csoc-iteration-2.test.js`).
  - v4 only. The explorations under `v4/explorations/` and `current-service/` are out of v4-wide work (memory `project-v4-explorations-current-service-redundant`).
  - The URL toggles that audits, scenario JSON and change records name keep working (user, 15 Dec 2026): `?a21-previous-submissions=on`, `?resubmissions=tree`, `?a21-transfer=on`. An old toggle turns the feature on for every workflow it reached before.
  - Assign to others off by default changes every all users list in a fresh session. This affects `npm test`, the snapshot compare and the six assessments marked "changed since" on `/assessments`. Its effect on the admin user, the basic user and `?view=future` (the allocation panel) is in Scenarios.
- **Data:** No mock data changes. New session keys, one per workflow and feature, in place of today's single keys: `a21-previous-submissions`, `a21-resubmission-view`, `a21-cancelled-tab`, `a21-area-filter` (`AREA_FLAG_KEY`), `a21-transfer`, plus a new assign to others key. The prototype kit stores query strings in the session, so the copy link is a query string of those keys. **Assumption**, to check in Approach.
- **Decisions already made:** User, 15 Dec 2026, in this conversation: on or off ticks only, no releases; the grid sits beside stable iteration folders; a copy link carries the grid in the URL; assign to others is off when nothing is ticked; the grid replaces today's checkbox list; approved people's Application history counts as its submission history; the grid holds every existing flag and workflow; released features are ticked in a fresh session, and only assign to me is released; the old URL toggles keep working. User, 16 Dec 2026: option A, and "you do the wording as it isnt user facing", so Claude writes the grid's new wording (section 4); agreeing the brief agrees it.
- **Assumptions:**
  - The four workflow columns, and their order.
  - Page width stays one setting for all of v4.

**Today, which flag reaches which workflow:**

| Feature (today's label, `index.njk`) | CSoC | Registration | Packaging data | Approved people |
|---|---|---|---|---|
| Use tree view to display re-submissions and previous submissions | — | ✓ | ✓ | — |
| Re-introduce the cancelled tab for CSoC | ✓ | — | — | — |
| Showing previous submissions on the current submission | ✓ | ✓ | ✓ | Application history, always on, no flag |
| Filtering submissions by area | — | ✓ | ✓ | — |
| Transfer to a regulator | — | — | — | ✓ |
| Assign to others | built in, no flag | built in, no flag | built in, no flag | built in, no flag |
| Increase max width to 1280x | all of v4 | | | |

**Clarity:** (16 Dec 2026, round 4)

```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.7 / 0.7  ✓  only assign to me released
Done                0.7 / 0.7  ✓
```

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

From the `business-analyst` agent, 15 Dec 2026: a pass over the code and the brief only. It did not read the scenario catalogues, user needs or PEPR docs. **Complexity: High.** One allocation layer serves all four workflows, and shared includes serve several. Assign to others off by default changes every list in a fresh session, and some tests rely on it being on.

**Where each flag is read today**

| Key | Read at | Reaches |
|---|---|---|
| `a21-resubmission-view` | `cdp-migration.js:270–275`, used at 2422 and 3439 | Registration and packaging data lists. One shared key. |
| `a21-area-filter` | `cdp-migration.js:283–302`; 2457, 3477; export 2507; details 2661 | Registration and packaging data, admin user only. Chosen area `a21-area` is one shared key. |
| `a21-previous-submissions` | Templates only: `registration-details.njk:292,345`; `packaging-data/submission-details.njk:277`; `packaging-data/includes/organisation-summary.njk:29`; `certificate-details.njk:203` | Registration, packaging data and CSoC details. The history page routes (`cdp-migration.js:2668,3679`) do not read it. |
| `a21-cancelled-tab` | `certificates-of-compliance.js:1937`, with `!STABLE` | CSoC admin list. |
| `a21-transfer` | `cdp-migration.js:3058` | Approved people. |
| `a21-page-width` | `layouts/v4.njk:8`, with `not ignoreFlags` | All of v4. Stays global. |

**How assign to others is offered today:** the list form's default action is `assign-to-basic-user` on registration, packaging data and approved people (`registration/index.njk:207`, `packaging-data/index.njk:194`, `approved-persons/index.njk:138`). CSoC Iteration 2 already has `selfAssignOnly` (`iteration-2/certificates.njk:30`, `list-content.njk:81–88`). `?view=future` adds the panel with Team workload, per-person links to `assign-count` and bulk Assign (`panel.njk:52,92`; `allocation-layer.js:699–701`). Routes: `assign-to-basic-user`, `assign-count`, `distribute-settings`, `distribute-review` (`allocation-layer.js:849, 963, 971, 1024, 1107`). The basic user guard checks persona only (`allocation-layer.js:788–797`). The details pages' Assigned to row offers only Assign to me and Unassign (`assigned-to.njk:34–36`). About half of each lane's pending cases are seeded as assigned to team members (`allocation-layer.js:348–382`).

| # | Scenario | Expected | Source |
|---|---|---|---|
| **In flight** | | | |
| S1 | Admin user has an assign to others page open. The flag goes off in another tab, then they post. | No assignment is made. They end on their list. | **Assumption**, from `allocation-layer.js:788–797` |
| S2 | A bulk assign is half done, then the flag goes off. | The selection is dropped on the next list visit. A later post to `distribute-review` is refused. | `allocation-layer.js:705–707`; **Assumption** for the refusal |
| S3 | Cases already assigned to others (seeded, or assigned while on), then the flag goes off. | The allocations stay, with the Assigned to column and holder names. Only new assignments to others stop. Unassign: Q1. | **Assumption**, from user, 15 Dec 2026 |
| S4 | A case held by someone else, flag off, the admin user opens it. | Nothing changes. No assign to others path is offered. | CLAUDE.md, `assigned-to.njk:34–36` |
| S5 | Flag on, off, then on again for one workflow. | No allocations lost, no seed runs again. | **Assumption**, from `allocation-layer.js:348` |
| S6 | Cancelled tab turned on or off with an unheld cancelled CSoC row. | It moves between the Cancelled tab and where the normal design puts it. Tab counts match. | `certificates-of-compliance.js:1937–1954`; `allocation-layer.js:657–660` |
| S7 | Cancelled tab on, rows ticked in the Assigned tab's two tables, then the flag goes off. | The next unassign works on the single table. | `certificates-of-compliance.js:3362–3371` (filter reads no flag today) |
| S8 | Submission history off on a workflow while its details page is open, then a case note is posted. | Timeline and note form not shown. A late post does not crash. Recorded notes are kept. | `registration-details.njk:345`, `certificate-details.njk:203` |
| S9 | Transfer turned off while a transfer page is open, then posted. | Redirect to the organisation page. | `cdp-migration.js:3058, 3300–3312` |
| S10 | Area filter off for registration, on for packaging data. | Registration has no Area filter, column or export column. Packaging data is unchanged. | `cdp-migration.js:285–301, 2507` |
| **Assign to others by workflow, persona and view** | | | |
| S11 | Fresh session, admin user, first release list, each of the four workflows. | Assign to me and Unassign only. No Assign button. Enter in the list form does assign to me. | User, 15 Dec 2026; `list-content.njk:81` |
| S12 | Team workload cell off, on any workflow. | No Team workload panel. The panel is its own grid row (Q2). | User, 15 Dec 2026 |
| S13 | Assign to others on for approved people, off for CSoC. | Buttons, panel links and routes follow each workflow's own cell. | User, 15 Dec 2026 |
| S14 | Direct URL to an assign to others route, flag off, admin user. | Redirect to that workflow's list, as the basic user guard does (Q4). | `allocation-layer.js:788–797`; `certificates-of-compliance.js:3372` |
| S15 | Basic user, flag on or off. | Same as today: no allocation controls, redirected from assign routes. | `allocation-layer.js:788–797`; CLAUDE.md |
| S16 | Flag on, admin user uses the people picker. | Works as today on that workflow. | `allocation-layer.js:849–880` |
| S17 | Partial assign, assign to others off. | Assign to me still reports held, yours, decided and not found. No "assign others" error text. | `allocation-layer.js:909–913`; `assign-error-text.njk` |
| S18 | Flag off, admin user unassigns a case held by someone else. | Unassign works as today (Q1). | User, 15 Dec 2026 |
| **Stable iteration** | | | |
| S19 | CSoC Iteration 2 with any cell on or off. | Unchanged: assign to me only, no Cancelled tab, no history. | Brief section 1; `certificates-of-compliance.js:1937, 3353`; `tests/routes/v4-csoc-iteration-2.test.js` |
| S20 | Assigned in all users CSoC (flag on), then Iteration 2 opened. | Iteration 2 shows the allocation (shared store). | `briefs/2026-12-14-stable-iterations.md` |
| **Old links and the copy link** | | | |
| S21 | `?a21-previous-submissions=on` or `=off`. | Both history rows on or off for every workflow they reach, approved people included (Q8). | User, 15 Dec 2026; `changes/v4-submission-history-page.json:12–16` |
| S22 | `?resubmissions=tree` or `=column`. | Tree view on or off for registration and packaging data. Read by a route, not the kit. | `cdp-migration.js:271–275` |
| S23 | `?a21-cancelled-tab=on` or `=off`. | CSoC only, as today. | `changes/v4-cancelled-tab-design-option.json:10–12` |
| S24 | `?a21-transfer=on` or `=off`. | Approved people only. | `cdp-migration.js:3058` |
| S25 | `?a21-area-filter=on`, with or without `a21-area`. | Area filter on for registration and packaging data, area chosen if given. | `changes/filter-by-area-v4.json:12–14` |
| S26 | An old key and new grid keys in the same URL, or an old key left in session. | One rule decides which wins. | **Assumption** |
| S27 | The copy link opened in a fresh browser. | The same cells on as when copied, without visiting the home page. | User, 15 Dec 2026 |
| S28 | A link with an unknown key or value. | Unknown keys ignored, unknown values treated as off, no error. | **Assumption** |
| S29 | An old link saved in an audit, scenario JSON or change record. | Still works, as S21–S25. | Brief constraints; `app/data/changes/*.json`, `app/docs/**/_v4-csoc-*-scenarios.json` |
| S30 | An unticked cell in the copy link. | Carries an explicit off, so the link still shows it off if a default changes later. | **Assumption** |
| S31 | Copy link with page width wide. | The link carries page width (Q5). | User, 16 Dec 2026 |
| S31a | `?view=future`, or the card's Future iteration links. | Team workload and assign to others on for every workflow. | User, 16 Dec 2026 |
| **Grid and lifecycle** | | | |
| S32 | A cell for a feature not built on that workflow. | Not available: no input, no key sent, a URL that sets it is ignored. | Brief, in scope |
| S33 | Area filter off for one workflow with an area chosen. | The other workflow keeps the area. It is forgotten only when both are off (Q6). | `cdp-migration.js:283–291, 2216` |
| S34 | Area filter on, basic user. | No effect, as today. | `cdp-migration.js:285–287` |
| S35 | Approved people Application history: fresh session, cell on, for a new, a decided and a transferred application. | Off hides the activity component (history and case notes), on shows it as today. | `organisation-details.njk:449–455` |
| S36 | Tree view on for registration, off for packaging data. | Each list follows its own cell. | `cdp-migration.js:2422, 3439` |
| S37 | Submission history page opened by URL with its Historical submissions cell off. | Still opens, as today (Q7). | User, 16 Dec 2026; `cdp-migration.js:2668, 3679` |
| S37a | Application history on, Historical submissions off, on registration (and the other way round). | Each component follows its own cell. On CSoC, the current year table shows when the history component is off, as today. | User, 16 Dec 2026; `certificate-details.njk:203–209` |
| S38 | Ticks saved, then a page opened with no query string. | Ticks last for the session. Pages with `ignoreFlags` still ignore them. | `index.njk:526` |
| S39 | No JavaScript. | The form posts and returns to the card. | `index.njk:523–526`; `cdp-migration.js:2217` |
| S40 | Excel export and search with any cell on or off. | Follow the same workflow's cells as its list. | `cdp-migration.js:2507`, 259 |

**Tests that will change:** `tests/routes/v4-csoc-iteration-2.test.js:81–82` (expects all users `assign-count` not 404); `tests/lib/v4-bulk-confirm-and-activity-dates.test.js:43–69` (posts assign to others routes with no flag); `tests/lib/v4-persona.test.js:31` (basic user redirect; a gate placed before the persona guard changes it); `tests/routes/v4-csoc-case-model.test.js:37`.

**Gotchas:**

- The list form's default action is hard-coded `assign-to-basic-user` on three workflows. With assign to others off, Enter posts to a route meant to be unavailable. CSoC's `selfAssignOnly` already solves this.
- One allocation layer serves four workflows. A per-workflow gate in `guard` (`allocation-layer.js:788`), keyed on `config.key`, also catches direct URLs. A template-only gate does not.
- The kit stores every query string in the session, so an old `?a21-previous-submissions=on` lands as the old key. It needs mapping to the new keys, and must not fight the grid (S26). `?resubmissions=tree` is read by a route function, not the kit.
- `a21-area` is one key shared by registration and packaging data (S33).
- `futureView` is not a flag. It is set by the card's Future iteration buttons or `?view=future`, and kept in the session (Q2).
- Seeded allocations exist from the first visit, so a fresh assign to me only session still shows cases held by others.
- Approved people's history block also holds case notes (`organisation-details.njk:449–455`).
- The stable iteration's routes are not registered, so the new gate must keep the `STABLE` check ahead of the flag check.
- The cancelled tab's two-table unassign filter reads no flag (S7).
- The six assessments marked "changed since" on `/assessments` go stale with this change.

**Questions for the team:** [each answered, or marked deferred by the user, before the brief is agreed]

- Q1. Assign to others off, cases already held by others: can the admin user still Unassign them? **Answered (user, 15 Dec 2026): yes, Unassign stays.** Only assigning to someone else goes.
- Q2. Assign to others off and `?view=future`: what happens to the Team workload panel and its per-person links? **Answered (user, 15 Dec 2026): "team workload panel is a future iteration of allocation so holds its own checkbox".** It becomes its own row, see Q9.
- Q3. Approved people history cell: the whole "Application history and case notes" block, or only the history? **Answered (user, 16 Dec 2026):** application or submission history and historical submissions are separate components, treated separately. The history component is `activity.njk`, so case notes go with it.
- Q4. Direct URL to an assign to others route with the flag off: page not found, or redirect to the list? **Answered (user, 15 Dec 2026): back to the list.**
- Q5. Does the copy link carry page width? **Answered (user, 16 Dec 2026): yes.**
- Q6. Area filter off for one workflow: is the chosen area cleared? **Answered (user, 16 Dec 2026): keep it for the other.** The saved area is only forgotten when the filter is off on both registration and packaging data.
- Q7. Submission history page with its cell off: blocked, or still reachable by URL? **Answered (user, 16 Dec 2026): still opens.** Only the link to it is hidden.
- Q8. Does the old `?a21-previous-submissions=on` also turn on approved people's history? **Answered (user, 16 Dec 2026): yes.** It turns on both history rows wherever they reach.
- Q9. Is assign to others one row, or two? **Answered (user, 15 Dec 2026): "two. assign to others with the page that searches and gives a list of users to distribute is one. Team workload panel is another".**

## 3. Approach

- **Existing component or pattern to reuse:**
  - The card's save form, which posts in the background and shows a toast (`index.njk:471–526`), and `POST /v4/feature-flags` (`cdp-migration.js:2207`).
  - CSoC Iteration 2's `selfAssignOnly`, for lists with assign to others off (`list-content.njk:81`, `iteration-2/certificates.njk:30`).
  - The allocation layer's guard, for sending an assign to others address back to the list, keyed on the workflow's `config.key` (`allocation-layer.js:788`).
  - The kit's query-string-to-session saving, for the copy link.
- **Under every option:** one data file lists each row, the workflows it reaches, its default and the old URL switch it maps from. The grid, the save, the copy link and the old link mapping all read it, so a new row is one entry.
- **Reuse across journeys or keep isolated:** one helper used by all four v4 workflows. v4 only.
- **Wireframes:** all three, `/docs/cdp-across-journeys/design-options/feature-flag-grid-design-options` (user, 16 Dec 2026: "perhaps wireframe all 3 to visually see them").

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Table of ticks: a row per feature, a column per workflow, a small checkbox in each cell with a hidden label. Not available cells hold a placeholder. Page width is one checkbox below. | Yes: it shows where each feature is at a glance | Yes (user, 16 Dec 2026: "Option A is preferred") |
| B | A `govukCheckboxes` group per workflow, side by side. | | |
| C | A `govukCheckboxes` group per feature, ticking workflows. | | |

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. The grid is for presenters, not regulators, so the user handed its wording to Claude (16 Dec 2026: "you do the wording as it isnt user facing"). Rows marked **Claude** are Claude's wording under that permission; agreeing the brief agrees them. Wording on the workflow pages does not change.

All rows are on the home page, Caseworking in CDP card (`app/views/index.njk`).

| Slot | Wording (exact) | Source |
|---|---|---|
| Table caption | Feature flags | Existing: `index.njk:477` (today's legend) |
| Hint above the grid | Prototype only. Select all that apply. | Existing: `index.njk:482` |
| Column 1 header | Feature | **Claude** |
| Column 2 header | CSoC | Existing: `index.njk:346` |
| Column 3 header | Registration | Existing: `index.njk:349` |
| Column 4 header | Packaging data | Existing: `workflow-settings.content.md:72` ("Packaging data workflow") |
| Column 5 header | Approved people | Existing: `workflow-settings.content.md:128` |
| Row | Assign to others | User, 15 Dec 2026 |
| Row | Team workload | Existing: `panel.content.md:14` |
| Row | Filtering submissions by area | Existing: `index.njk:510` |
| Row | Application or submission history | User, 16 Dec 2026 ("application/submission history") |
| Row | Historical submissions | User, 16 Dec 2026 |
| Row | Use tree view to display re-submissions and previous submissions | Existing: `index.njk:493` |
| Row | Re-introduce the cancelled tab for CSoC | Existing: `index.njk:499` |
| Row | Transfer to a regulator | Existing: `index.njk:516` |
| Row hint, cancelled tab and area filter rows | Admin user only. | **Claude**, cut from today's two hints |
| Hidden label on each tick | {Row} for {Column}, for example "Assign to others for Registration". The fixed word is "for". | **Claude** |
| Cell where the feature is not built | Not applicable | Existing convention: `.app-empty-state` (`details-previous-years/template.njk:26`) |
| Page width checkbox, below the grid | Increase max width to 1280x | Existing: `index.njk:487` |
| Page width hint | When off, every page is 960 pixels wide. | Existing: `index.njk:488` |
| Save button | Save feature flags | Existing: `index.njk:521` |
| Save toast | Feature flags updated | Existing: `index.njk:1077` |
| Copy link button | Copy link | **Claude** |
| Copy toast | Link copied | **Claude** |
| Copy toast when the clipboard is blocked | Copy this link: | **Claude**, followed by the link itself |

Without JavaScript the copy link button is not shown; saving still works (S39).

**Wording to remove**

| Wording (exact) | Why |
|---|---|
| Showing previous submissions on the current submission | Split into the two history rows |
| Registration and packaging data lists. Replaces the Submission type column. | The columns now say which workflows |
| Admin user only. Completed becomes Accepted. | Becomes "Admin user only." |
| Admin user only. Adds an Area filter and column to registration and packaging data lists. | Becomes "Admin user only." |

**Content designer check** (16 Dec 2026). These are the content designer's findings. None is applied; the user decides each one.

1. "Historical submissions": the prototype calls this row and its page "Submission history" (`registration-details.content.md:121`, `historical-submissions.content.md:25`). Suggests "Submission history".
2. "Application or submission history": approved people calls it "Application history" (`organisation-details.content.md:38`), but the component's own heading is "Submission history" (`activity.content.md:12`). Suggests "Application history" for this row. The heading clash is a separate item.
3. Rows are not parallel: some are short nouns, some long sentences. With the CSoC column, the hidden label reads "Re-introduce the cancelled tab for CSoC for CSoC". Suggests short names, such as "Area filter", "Tree view for re-submissions and previous submissions", "Cancelled tab". These change existing wording.
4. "Increase max width to 1280x" has no unit; its hint says "960 pixels wide". Suggests "1280 pixels". Existing wording.
5. The brief says "not available" in scope and S32, and "Not applicable" in the cell. Suggests "Not applicable" throughout.
6. "Feature" as the first column header is fine beside the "Feature flags" caption.

## 5. Plan

- **Pages and files that change:**
  - New `app/data/v4-feature-flags.json`: one entry per row, with its key, label, the workflows it reaches, its default and the old URL switch it maps from.
  - New `app/lib/v4/feature-flags.js`: reads a cell (`isOn(data, row, workflow)`), saves the form, maps old switches (S21–S26), and builds the copy link query string. One small test, `tests/lib/v4-feature-flags.test.js`.
  - `app/views/index.njk`: the checkbox list becomes the table of ticks, page width below it, the copy link button and its script.
  - `app/routes/v4/cdp-migration.js`: `POST /v4/feature-flags` saves the grid; tree view, area filter (with the shared area, S33), transfer and export read their own workflow's cell; a middleware maps old switches and `?view=future` (S31a).
  - `app/routes/v4/certificates-of-compliance.js`: cancelled tab reads the CSoC cell, still behind `!STABLE`.
  - `app/lib/v4/allocation-layer.js`: the guard sends assign to others routes back to the list when that workflow's cell is off (S14), after the `STABLE` check; Team workload follows its own cell; lists get `selfAssignOnly` from the assign to others cell.
  - List templates: `registration/index.njk:207`, `packaging-data/index.njk:194`, `approved-persons/index.njk:138`, CSoC `list-content.njk:81`, and the allocation includes that read `futureView` (`panel-above-tabs.njk`, `table-cells.njk`, `list-messages.njk`, `assign-error-text.njk`).
  - History templates: `registration-details.njk:292,345`, `packaging-data/submission-details.njk:277`, `packaging-data/includes/organisation-summary.njk:29`, `certificate-details.njk:203`, `manage-organisation/organisation-details.njk:449`.
  - `app/views/v4/VERSION.md`: the flags section.
  - Tests: `tests/routes/v4-csoc-iteration-2.test.js:81–82`, `tests/lib/v4-bulk-confirm-and-activity-dates.test.js:43–69`, `tests/lib/v4-persona.test.js:31`, `tests/routes/v4-csoc-case-model.test.js:37` turn assign to others on where they test it. Agreed here as tests whose setup changes, not their expectations.
- **Must not change:**
  - CSoC Iteration 2 (S19, S20), v3, `v4/explorations/`, `v4/current-service/`.
  - Mock data, the seeded allocations, and any wording on the workflow pages.
  - Page width behaviour, and Assign to me and Unassign on every workflow.
- **How we check it:**
  - `npm test` passes
  - `node scripts/check-copy.js` passes against section 4.
  - Pages expected to change in the snapshot compare: the v4 admin user lists for all four workflows (no Assign button in a fresh session), and the approved people organisation pages (Application history off in a fresh session). Nothing else.
  - Pages to open: the home page card; each workflow's list with assign to others off and on; a registration details page with each history row on and off; `/v4/manage-organisation/organisation-details?id=900185&view=new`; CSoC Iteration 2; a copy link in a private window.
  - Scenarios to walk: S1–S40 in a subagent (stage 7), with a pass or fail for each.
  - After the build, the six assessments marked "changed since" on `/assessments` stay stale; this brief does not re-assess them.

## 6. Verification

Filled in during the Verify step.

- `npm test`: 39 suites, 833 tests pass (16 Dec 2026). New `tests/lib/v4-feature-flags.test.js`. The four tests listed in the plan needed no change. `tests/lib/v4-words-only.test.js` now treats `ffOn(...)` arguments as ids, like `pageContent(...)`.
- Copy check: run by the commit hook.
- Snapshot compare (pages changed vs expected): only the planned pages changed: the home page; the admin lists of all four workflows, and the addresses that redirect to them (assign to me only); approved people organisation pages and the actions that render them (Application history off). The first build also changed `/v4/explorations/registration|packaging-data/*`, so those addresses now keep assign to others and `?view=future` as before.
- Scenarios walked: in a subagent, S1–S40 with S31a and S37a: 34 pass, 8 partly code-only (S34 has no first-release basic user; S35's transferred case; S39 without a browser; the clipboard). No failures.
- Behaviour to note: `?view=first-release` (the card's Open prototype link) does not turn the grid off, so ticks survive it. Only `?view=future` sets cells.
- Commit:
