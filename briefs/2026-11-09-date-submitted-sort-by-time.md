---
title: Sort Date submitted by time, as the live service does
status: done
started: 2026-11-09
area: v3 certificates of compliance, main (Option 2 follows)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief that is not done. -->

# Sort Date submitted by time, as the live service does

## 1. Context and goal

- **Problem:** The live service sorts Date submitted on the full time a submission was created, so organisation name A–Z only breaks an exact-time tie. The prototype sorts on the day only, so every same-day submission ties and goes A–Z. Most days have more than one submission (up to 77 on one day), so the order differs from the live service within almost every day.
- **Who:** Regulator caseworkers working the certificates of compliance list (Pending and Accepted tabs).
- **User needs:** CWM-12 (to order work by different variables).
- **Evidence:**
  - Live service sorts Date submitted on the declaration's `created` timestamp, e.g. `2026-02-13T09:42:00Z`: `waste-packaging-regulators-fe/src/mocks/waste-obligations/query.js:33-35` ("which is what the real backend orders by").
  - It asks the backend for `DateSubmitted[dir],OrganisationName[asc]`: `src/services/waste-obligations-api.service.js:22`.
  - It shows only the day: `src/server/routes/certificatesOfCompliance/list/controller.js:139` (`do MMMM yyyy`).
  - The real backend code was not available. That it honours this sort is taken from the frontend request and the mock: **Assumption**.
  - Prototype: `submissionDate` is day-only on all 426 dated certificates. Each also has a time to the minute (`submissionTime` in the data, or one generated from the organisation ID when the data has none, `app/lib/data/certificates.js:280-291`). 203 rows share their day and minute with another submission of the same type.
  - User asked in chat, 9 Nov 2026: "provide a proper timestamp in the prototype then ensure we are sorted based on time, then A-Z on exact time. ensure this accurately reflects what prod does".
- **Done looks like:** On Pending and Accepted, the default order and a click on Date submitted sort by date and time, with organisation name A–Z only where date and time are identical. The Date submitted column still shows the day only.

## 2. Scenarios

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Pending opens | Newest date and time first; exact-time ties A–Z | Live service, query.js:33-35, api.service.js:22 |
| S2 | Accepted opens | Same as S1 | As S1 |
| S3 | Sort another column, then click Date submitted | Newest date and time first; ties A–Z | tab-panel.njk:30 (`defaultDirection: 'desc'`) |
| S4 | Click Date submitted again | Oldest date and time first; ties still A–Z | sorting-column-header/template.njk:4; api.service.js:22 (`OrganisationName[asc]` in both directions) |
| S5 | Two submissions on the same day, minutes apart | The later one first (newest first), whatever their names | As S1 |
| S6 | Download list from Pending or Accepted | Unchanged: organisation name A–Z, whatever the list's order. Corrected during build: the live service's download is A–Z by name, and main's download already is. | `download-model.js:50` ("Downloads are ordered by organisation name (A-Z)") |
| S7 | A session decision or the time-machine demo changes a submission's day | Sorted by the new day and the record's time | `app/lib/data/certificates.js:222`, main-coc.js time machine |
| S8 | Not submitted tab | Unchanged: no date column, sorted as agreed in 464c6ca3 | 464c6ca3 |
| S9 | Date submitted column, detail pages, emails | Display unchanged: day only, same wording | controller.js:139 |
| S10 | v3 Option 2 certificates list | Follows main | User, 9 Nov 2026 ("lets not worry about frozen") |

No empty, error or permission states change: this is ordering only.

## 3. Approach

- **Existing component or pattern to reuse:** the list's shared sort rule (`byNewestThenName`) and the table's `data-sort-value` on Date submitted. Each certificate already has a time (`submissionTime`).
- **Reuse across journeys or keep isolated:** one shared sort rule, used by main, the export and Option 2. v4 shares the data but has its own lists; it ignores this.

| Option | What it means | Chosen |
|---|---|---|
| A | Sort on the existing day + `submissionTime` (to the minute). No data change. 203 rows still share a minute and go A–Z, where the live service would usually order them by seconds. | |
| B (chosen) | A, plus give the duplicated times new minutes in `certificates.json`, so no two submissions share a day and minute. Same field, same HH:MM format. Order then matches the live service, where an exact-time tie is near impossible. The time is shown on certificate detail pages ("… at HH:MM", `v3/includes/detail-status-block.njk:96` and the **v4** copy, plus two v3 exploration pages), and the data is shared, so the times shown on 140 certificates change **in v3 and v4**. No wording changes. | ✅ User, 9 Nov 2026 |
| C | A new full timestamp field with seconds. Holds the time twice, and the two could disagree. Not recommended. | |

## 4. Content

No wording is added, changed or removed.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| — | — | — | — |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| — | — |

**Content designer check:** not needed, no wording changes.

## 5. Plan

- **Pages and files that change:**
  - `app/routes/v3/main-coc.js`: the shared Pending/Accepted sort (list and export) compares day + time, then name.
  - `app/lib/data/certificates.js`: each certificate gets one sortable day + time value, worked out where its time already is, so a session change of day is picked up. Added during build; the plan had the sort work it out itself.
  - `app/views/v3/macros/coc-submissions-tabs/template.njk`: Date submitted `data-sort-value` carries day + time, so a click sorts by time.
  - Option B only: `app/data/certificates.json`, `submissionTime` on the duplicated rows.
  - A small test of the sort rule (later time first, exact tie A–Z, missing time).
- **Must not change:** any wording; the Date submitted display (day only); Not submitted and Cancelled tabs; `submissionDate` values; v4 pages (option A). Option B changes only the times shown on v4 detail pages.
- **Proof:**
  - `npm test` green.
  - Snapshot compare from 464c6ca3. Expected changes: main certificates list pages (row order, `data-sort-value`), Option 2 certificates list, the list fallbacks already seen in 464c6ca3. Option B also: v3 and v4 certificate detail pages that show the time, and the auto-accept and notifications pages that show "Signed … at".
  - Browser check (Playwright) of S1–S5 on both producer types; export order (S6).
  - Pages to open: main list (direct producers, schemes), Option 2 list.

## 6. Verification

- `npm test`: 178 tests pass (4 new in `tests/routes/coc-sort.test.js`), 15 of 15 data checks, all journey checks.
- Copy check: passes.
- Snapshot compare (`time-before` → `time-after`, 1,117 pages): 55 changed. 21 list pages (main, its variants and fallbacks, Option 2): row order and Date submitted sort value only. 29 certificate detail pages (v3 main, allocation, notifications; 6 in v4): the time shown only. 5 compliance-checking pages: the live Companies House API returned a different server error on each capture (502 or 503), not this change.
- Scenarios walked: S1–S5 in Playwright, both producer types, Pending and Accepted. Default and clicks sort by day + time, no ties left. Exact-tie A–Z and undated rows proved by the unit tests. S6: the download stays A–Z, as in the live service. S7: a session change of day keeps the record's time on the new day. S8, S10: Not submitted unchanged, Option 2 follows. S9: no wording or day display changed.
- Commit: see `Brief:` trailer.
