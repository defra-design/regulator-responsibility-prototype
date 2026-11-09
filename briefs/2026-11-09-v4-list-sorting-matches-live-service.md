---
title: Sort and page the v4 lists as the live service does, oldest first
status: done
started: 2026-11-09
area: v4 — certificates of compliance, registration, packaging data, approved persons (admin and basic user lists)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief that is not done. -->

# Sort and page the v4 lists as the live service does, oldest first

## 1. Context and goal

- **Problem:** v3 main's certificates list now sorts and pages as the live service does (commits 464c6ca3, 87a4bd4d, 56463f89). v4's lists still sort on the day only, reverse names on newest-first tabs, keep the previous on-screen order on a click tie, forget the sort on reload, and show 50 rows a page with every page number.
- **Who:** Regulator admin users and basic users working the v4 allocation lists.
- **User needs:** CWM-12 (to order work by different variables), CWM-13 (to see the oldest submissions first).
- **Evidence:**
  - Live service (waste-packaging-regulators-fe, 2 Nov 2026) covers certificates of compliance only. Its rules: sort on the created timestamp, ties A–Z by organisation name in both directions (`src/services/waste-obligations-api.service.js:22`, `src/mocks/waste-obligations/query.js:33-35`); sort remembered per tab (`list/controller.js:101`); 20 a page (`common/constants.js` `PAGE_SIZE`) with shortened page links (`common/components/pagination/template.njk`). Backend honouring the sort: **Assumption** (frontend request and mock only).
  - v4 work tabs open oldest first, Completed newest first: team decision, 3 Nov 2026 (memory `project-v4-oldest-first`). Kept.
  - v4 certificates columns (no obligation columns for the admin; schemes show Regulation 43 only): decision, 2 Nov 2026. Kept.
  - Registration, packaging data and approved persons have no live-service screens to compare with. Applying the same rules there is for consistency with certificates: **Assumption**.
  - Data: every registration and packaging submission has a time to the second (`time` in `submissions.json`, 538 rows; 31 share an exact date and time). Approved person applications have a day only (943 applications, up to 9 a day).
  - User chose this scope in chat, 9 Nov 2026, including adding times to approved person applications.
- **Done looks like:** On every v4 list reached from `/v4/regulator-index`, dates sort by day and time (oldest first on work tabs, newest first on Completed), every tie goes A–Z by name in both directions, on load and on click; the sort is remembered per list and tab; 20 rows a page with the live service's page links.

## 2. Scenarios

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Certificates: Unassigned, Assigned to me, Assigned to team, To action open | Oldest day and time first; exact-time ties A–Z. Unassigned-first grouping on the admin's pending order unchanged | Team decision 3 Nov; live service tiebreak |
| S2 | Certificates: Completed opens | Newest day and time first; ties A–Z (today Z–A) | Live service: `OrganisationName[asc]` in both directions |
| S3 | Any list: click Date submitted | Toggles direction; ties A–Z both ways | Live service |
| S4 | Any list: sort another column, then click Date submitted | Oldest first (v4's default direction) | Team decision 3 Nov |
| S5 | Any list: click a column with many equal values (status, type, Regulation 43) | Equal rows A–Z by name, either direction | Live service |
| S6 | Any list: sort, leave the page, come back | Same sort on the same tab and lane | Live service `list/controller.js:101` |
| S7 | A tab with more than 20 rows | 20 a page; from 7 pages: first, last, current's neighbours, ellipses | Live service pagination template |
| S8 | Registration and packaging data | Sorted by date and time from the data; 31 exact-time ties A–Z | `submissions.json` `time` |
| S9 | Approved persons | Sorted by application date and its new time | User, 9 Nov 2026 |
| S10 | Certificates basic user: a percentage missing | No data, sorts lowest (none missing today) | As v3 main, 56463f89 |
| S11 | Empty tab | Empty message unchanged, no pagination | Existing |
| S12 | Display | Dates still show the day only; no wording changes beyond S10 | — |
| S13 | v3 | Unchanged | CLAUDE.md: v3 and v4 independent |

## 3. Approach

- **Existing component or pattern to reuse:** the page-script hooks built for v3 main (`data-sort-tiebreak`, `data-sort-remember`, `data-paginate-ellipsis` in the shared `application.js`), switched on in v4's own table templates. The `submittedAt` value the shared certificate loader already gives every certificate. v4's existing sort functions (`newestFirst` with its `oldest` flag, `buildListPageData`).
- **Reuse across journeys or keep isolated:** v4 only. No v3 template or route changes. The hooks are already shared and opt-in.

| Option | What it means | Chosen |
|---|---|---|
| A | Sort on a separate day-and-time value per row (certificates: `submittedAt`; registration and packaging: date + `time`; approved persons: application date + new `applicationTime`). Leave every displayed date and existing ISO field as it is. | ✅ User, 9 Nov 2026 |
| B | Turn the existing ISO date fields into timestamps. Fewer fields, but the admin Completed 12-month cut-off and other comparisons read them, so more to check. | |

## 4. Content

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| v4 certificates, basic user, Percentage met cell | Empty value | No data | Existing: `app/lib/v4/allocation-workflows.js:314` (`emptyText: 'No data'`); User, chat 9 Nov 2026 |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| — | — |

**Content designer check:** reuses existing wording; not needed.

## 5. Plan

- **Pages and files that change:**
  - `app/routes/v4/certificates-of-compliance.js`: date sort keys use `submittedAt`; name compared separately so ties stay A–Z on newest-first tabs.
  - `app/lib/v4/allocation-workflows.js`: certificates Date submitted sort value uses the same day-and-time value.
  - `app/views/v4/includes/allocation/_table-cells.njk`: hooks, 20 a page, No data for a missing percentage.
  - `app/routes/v4/cdp-migration.js`: registration, packaging data and approved persons rows carry a day-and-time sort value; their sorts use it.
  - `app/views/v4/registration/includes/submissions-tabs.njk`, `packaging-data/includes/submissions-tabs.njk`, `approved-persons/includes/applications-tabs.njk`: date sort value, hooks, 20 a page.
  - `app/data/submissions.json`: `applicationTime` on each approved and delegated person application (943), distinct within a day.
  - A test of the v4 sort rules and the new data.
- **Must not change:** any v3 page; any displayed date or wording (beyond S10); v4 tab order, columns, oldest-first defaults, Completed's 12-month cut-off; the Cancelled panel and the dashboard variant's tables.
- **Proof:**
  - `npm test` green.
  - Snapshot compare: expected changes only on v4 list pages (row order within ties, sort values, table attributes) and pages that fall back to them. No v3 page changes.
  - Playwright: S1–S7 on each of the four lists, admin and basic user, both lanes where they exist.
  - Pages to open: the four lists from `/v4/regulator-index`, admin and basic user.

## 6. Verification

- `npm test`: 183 tests pass (5 new in `tests/routes/v4-sort.test.js`), 15 of 15 data checks, all journey checks.
- Copy check: passes.
- Snapshot compare (`v4-before` → `v4-after`, 1,117 pages): 26 changed, all v4 list pages and pages that fall back to them; only row order within ties, date sort values and table attributes. No v3 page changed. 16 detail pages swapped between "not reached" and "new": the crawler samples a list's first links, and the order moved.
- Scenarios walked (Playwright, 440 checks, all pass): every list from `/v4/regulator-index` (certificates, registration, packaging data, approved persons), admin and basic user, every lane and tab. S1–S2 default order by day and time with exact ties A–Z, work tabs oldest first, Completed newest first; S3 Date submitted toggles; S4 another column then Date starts oldest first; S5 a low-variety column keeps ties A–Z both ways; S6 sort remembered after reload; S7 20 a page with the live service's page links; S8–S9 by the unit tests and data check; S11 empty lanes render no table; S12–S13 by the snapshot compare.
- Built as planned, with one extra: the sort-order helper sits outside the certificates route's factory so the test can load it. The "keep the newest open approved person requests" cut-off still compares by day, so the pending count does not move.
- Commit: see `Brief:` trailer.
