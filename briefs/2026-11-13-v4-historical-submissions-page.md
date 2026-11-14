---
title: v4 historical submissions page
status: done
started: 2026-11-13
area: v4 registration and packaging data details
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# v4 historical submissions page

## 1. Context and goal

- **Problem and trigger:** Previous submissions sit in a section of the details page (a closed details since 13 Nov 2026, commit 2b358351), which makes the page long. The user wants them on their own page, opened in a new tab, so a caseworker can compare them with the submission in front of them (user, 13 Nov 2026).
- **Who:** regulator caseworkers on v4 registration and packaging data details: the admin user (first release) and basic user, England pool.
- **User needs:** INV-04 (see what a producer submitted in previous years to compare over time), CWM-23 (return to completed submissions).
- **Evidence:** user request, 13 Nov 2026. Previous submissions design: `app/docs/cdp-across-journeys/requirements/v4-previous-submissions-build-guide.html`. Requirements log ALC-D01 design idea 3 ("Show the producer's previous submissions on the current submission").
- **Outcomes:** from any registration or packaging data submission, a caseworker opens every earlier submission for that organisation in a second tab and can switch between it and the case.
- **Done looks like:** both details pages show a "Submission history" row in Submission details; its link opens the new page in a new tab with the organisation summary and the full table; the Previous submissions section is gone from the details pages.
- **In scope:** the row on both details pages; one new page per section (registration, packaging data) built from one shared template; removing the details from the details pages.
- **Out of scope:** certificates (Previous years already on the details page; not asked); approved people (no submission history); comparing data side by side (the page lists submissions, it does not diff them); per-submission files (every row still downloads the one sample file, as today).
- **Constraints:** v4 only, never ported to v3. Reuse the existing macro and rows (`lib/v4/submission-history.js`). Link opening a new tab says so in its text (GOV.UK).
- **Data:** rows from `submissionHistory.registrationHistory` / `packagingHistory` as today, found by the current submission's `ref`. Registration: Relevant year, Producer registration number. Packaging data: Submission period. Both: Date submitted, Submission type, Submission status, Download.
- **Decisions already made:** row goes in the Submission details list; link text, caption, H1 and h2 wording given by the user (13 Nov 2026); summary data is the details page's organisation summary, without the Power BI row.
- **Assumptions:** see Scenarios.

**Clarity:** Goal and outcomes 0.8 / 0.8 ✓ · Users and evidence 0.8 / 0.7 ✓ · Scope 0.8 / 0.7 ✓ · Data and rules 0.7 / 0.7 ✓ · Done 0.8 / 0.7 ✓

## 2. Scenarios

From the `business-analyst` run, 13 Nov 2026. Complexity: small; read-only page, two personas, no allocation change. The risk is scope (what "historical" covers), which top list each page reuses, and a second tab going stale.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Case decided in tab 1 while the page is open in tab 2 | Tab 2 shows the old status until reloaded; after a reload, the new one (session shared) | **Assumption**, from `withStatusOverrides` (`cdp-migration.js:2008, 2707`) |
| S2 | A re-submission arrives or is decided while open | On reload it appears as its own row, or its status changes | CLAUDE-REFERENCE Domain rules; `submission-history.js:63-72, 114-122` |
| S3 | Current submission is an original with re-submissions | Re-submissions listed (newer than it), newest first, with earlier years | `submission-history.js:5-7, 58-72` |
| S4 | Current submission is a re-submission | Its original is listed; registration number without `-R1` | `submission-history.js:53-57, 68` |
| S5 | The current submission on the new page | Left out, as today | User, 13 Nov 2026 (Q2) |
| S6 | No previous submissions | "No data" (macro's empty state); not reachable today, as both histories seed 5 years | `template.njk:60-62`; `submission-history.js:74, 142` |
| S8 | Packaging data top list | Its own rows: Organisation type, Organisation ID; no Power BI row (2 rows) | User, 13 Nov 2026; `submission-details.njk:131-158` |
| S9 | Missing values in the reused list | "Not provided" / "Not listed"; Companies House link only when a number exists | `registration-details.njk:148-181` |
| S10 | Bad or missing `ref` | Redirect to the list, as the details routes do | `cdp-migration.js:1986-1987, 2690-2691` |
| S11 | Registration `ref` repeats across sizes | The link carries `size`, as the details page does | `cdp-migration.js:1986`; memory application-reference-unique |
| S12 | What "historical" covers | Same rows as today: this submission's original and re-submissions plus earlier years | User, 13 Nov 2026 (Q1); INV-04 |
| S13 | Producer has large and small registrations | History per size, as the lib does; Registration type on the page says which | `submission-history.js:92-95` |
| S14 | Flag `a21-previous-submissions` off or on | Row shows only with the flag on; flag off, no row and no section | User, 13 Nov 2026 (Q4); `cdp-migration.js:1724` |
| S15 | Basic user opens it for a case they don't hold | Opens; read-only | VERSION.md (decided 21 Oct 2026) |
| S17 | New-tab link and back link | Link text says it opens in a new tab; `target="_blank" rel="noreferrer noopener"`; back link "Back" to the submission's details page (with `size` for registration) | GOV.UK; `coc-previous-years/template.njk:72` |
| S18 | Status vocabularies | Registration and packaging each keep their own tags; no Cancelled on packaging | CLAUDE-REFERENCE Domain rules |
| S19 | Download on each row | Still the one sample file (known shortcut) | `template.njk:3-5` |
| S20 | Elsewhere | Details pages lose the Previous submissions section; list tree toggle, export, counts, search unchanged | VERSION.md |

**Gotchas:**
- The key says "Compare", but the page lists rows; it does not compare data.
- On an original, "historical" rows include re-submissions newer than it.
- Registration's family lookup is inline in the details route (`cdp-migration.js:2003-2019`): extract it for the new route rather than copy it.
- The organisation summary is then rendered on two pages, so it becomes an include (CLAUDE.md rule), wording carried over exactly.
- The row goes in `summaryRows` on registration and `baseRows` on packaging data.

**Questions for the team:**
- Q1: same rows as today (user, 13 Nov 2026).
- Q2: current submission left out (user, 13 Nov 2026).
- Q3: packaging data reuses its own top list, no Power BI row (user, 13 Nov 2026).
- Q4: row only with the flag on (user, 13 Nov 2026).
- Q5: back link to the details page (user, 13 Nov 2026).
- Q6: comparison is a separate brief (user, 14 Nov 2026). Deferred.

## 3. Approach

- **Existing component or pattern to reuse:** `v4/macros/submission-history` (table and empty state); the details pages' organisation summary rows.
- **Reuse across journeys or keep isolated:** one new template shared by registration and packaging data, as the macro already is.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | One template `v4/includes/historical-submissions.njk` (or a page per section that includes it); two GET routes in `cdp-migration.js` passing `history`, `orgName`, the summary rows and the section's columns. The macro gains `params.variant` to render the table without its own hr and heading | Yes | User chose the page and its parts, 13 Nov 2026 |
| B | Two separate page templates, one per section | No: duplicates the page | |

## 4. Content

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Registration and packaging data details | Summary list key | Submission history | User, 14 Nov 2026 |
| Registration and packaging data details | Summary list value, link | View submission history (opens in new tab) | User, 14 Nov 2026 |
| Historical submissions page | Caption | `{{ orgName }}` | User, 13 Nov 2026 ("Org name caption") |
| Historical submissions page | H1 | Submission history | User, 14 Nov 2026 |
| Historical submissions page | Page title | Submission history | User, 14 Nov 2026 |
| Historical submissions page (registration) | Summary list | Registration type, Organisation ID, Application reference, Registered address, Companies House number, Not provided, Not listed, View on Companies House register | Existing: `app/views/v4/registration/registration-details.njk:142-177` |
| Historical submissions page (packaging data) | Summary list | Organisation type, Organisation ID, Not provided | Existing: `app/views/v4/packaging-data/submission-details.njk:135-146` |
| Historical submissions page | Back link | Back | Existing: `app/views/v4/registration/registration-details.njk:34` |
| Historical submissions page | h2 | Historical data submissions | User, 13 Nov 2026 |
| Historical submissions page | Table caption (visually hidden) | Historical data submissions | User, 13 Nov 2026 (the h2) |
| Historical submissions page (registration) | Table column | Reference number | User, 14 Nov 2026 (replaces "Producer registration number") |
| Historical submissions page | Table headers, Download, empty state | Relevant year, Submission period, Date submitted, Submission type, Submission status, Download, No data | Existing: `app/views/v4/macros/submission-history/template.njk` |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| Registration and packaging data details | Previous submissions (details summary and table caption) |
| Registration (table column) | Producer registration number |

**Content designer check** (13 Nov 2026). User decisions, 14 Nov 2026: 1 use "Submission history" for the new row and page; the existing "previous submissions" / "historical submissions" lines stay as they are. 2 one verb, View; "Compare" belongs to a separate file-comparison journey. 3 Compare is another brief. 4 page title "Submission history". 5 table column "Reference number" for now. 6 fine: the table is a summary, full detail is on the details page. 7 left as is (caption matches the h2). Findings as raised:
1. "Previous" and "historical" both stay in use: the Power BI rows on both details pages say "any previous submissions" (`registration-details.njk:188`, `submission-details.njk:154`); the list pages say "Find historical submissions on the organisation details page" (`registration/includes/submissions-tabs.njk:46`, `packaging-data/includes/submissions-tabs.njk:50`).
2. Three verbs for one action: Compare (key), Open (link), View (H1). Two nouns: "historical submissions" (link, H1) and "Historical data submissions" (h2).
3. "Compare" promises a comparison the page does not do (see Q6).
4. New tab: the link text says so, as GOV.UK asks; GOV.UK otherwise advises against new tabs unless essential.
5. Caption and H1 swap the details pages' pattern (section caption, organisation H1). A page title of only "View historical submissions" makes two open tabs hard to tell apart; existing titles are "{{ orgName }} - Registration submission details - GOV.UK".
6. Registration's identifier is "Application reference" in the summary and "Producer registration number" in the table.
7. Packaging data: "Time and date of submission" on details, "Date submitted" in the table.
8. The table caption and the h2 read the same.

## 5. Plan

- **Pages and files that change:** `registration-details.njk`, `packaging-data/submission-details.njk` (row added when the flag is on, macro call removed, top list moved into an include); new includes for each section's organisation summary, rendered on the details page and the new page; `v4/macros/submission-history/template.njk` (`params.variant` so the new page renders the table without the details wrapper); one new page template, `app/views/v4/historical-submissions.njk`, shared by both sections; two GET routes in `app/routes/v4/cdp-migration.js` (`/registration/historical-submissions`, `/packaging-data/historical-submissions`), with registration's family lookup pulled out of the details route into a function both use; `VERSION.md` note.
- **Must not change:** Submission history timeline and its flag; certificates; approved people; v3.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: v4 registration details and packaging data details only (plus the new pages)
  - Pages to open: one registration details, one packaging data details, both new pages, an empty-history case
  - Scenarios to walk: every row in section 2

## 6. Verification

- `npm test`: passes ("All journey checks pass").
- Copy check: `node scripts/check-copy.js` exit 0.
- Snapshot compare (before-historical-submissions → after-historical-submissions): 22 pages changed, 11 registration details and 11 packaging data details, as planned. With the flag off (as in the snapshot), each diff is whitespace only; nothing else changed. The new pages are not in the snapshot list.
- Scenarios walked (curl against the running prototype, 14 Nov 2026):
  - S14 flag off: no row, no old section on either details page; flag on: one "Submission history" row, link `target="_blank" rel="noreferrer noopener"`.
  - New pages: title "Submission history - GOV.UK", caption organisation name, H1, organisation summary without Power BI (registration 5 rows, packaging data 2), h2 and table; registration column "Reference number".
  - S5 current submission left out of the table; S10 unknown or missing `ref` redirects to the list; S11 `size=large` carried to the new page and back.
  - S17 Back link returns to the submission's details page.
  - Details pages keep their organisation summary, with Power BI.
  - Not walked: S1/S2 (second tab going stale), S6 empty state (not reachable, as the data seeds 5 years), S15 basic user.
