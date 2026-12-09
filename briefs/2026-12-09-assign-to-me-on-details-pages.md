---
title: Assign to me on every v4 details page
status: done
started: 2026-12-09
area: v4 allocation on the details pages: CSoC certificate details, approved people (organisation page, ?view=new), registration details, packaging data submission details
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Assign to me on every v4 details page

## 1. Context and goal

- **Problem and trigger:** Only CSoC certificate details has an Assigned to row with Assign to me and Unassign links. Approved people got its own inline copy today (commit 46e43adf, user, 9 Dec 2026). Registration and packaging data details have no Assigned to row, so an admin user who opens an unassigned case must go back to the list to take it. The user asked: "the assign to me pattern for details pages, can that be a re-usbale macro?" and "lets also put it on registration and packagaing" (user, 9 Dec 2026).
- **Who:** In the first release, every regulator in their own nation (the all-users persona): the row and links show for them. In the explorations' future iteration, the admin user only; the basic user never assigns (CLAUDE.md), so they see no row and no link. This is the rule `a21.isAdmin` gives today (`allocation-layer.js:151-154`).
- **User needs:** None found for assigning from a details page. **Assumption**
- **Evidence:** User, 9 Dec 2026 (chat). CSoC's pattern: `app/views/v4/certificates-of-compliance/macros/details-status-and-organisation/template.njk:119-145` and its routes `app/routes/v4/certificates-of-compliance.js:2084-2104`. Allocation is the gate: only the holder can decide (`briefs/2026-12-02-action-only-assigned-cases.md`).
- **Outcomes:** An admin user can take an unassigned case, or release one they hold, from any v4 details page, and then see the decision buttons without going back to the list.
- **Done looks like:** On all four details pages, as a first-release user (or the explorations' admin user), an open case shows an Assigned to row. When nobody holds the case, the row has an Assign to me link. When someone holds it, the row has an Unassign link. After either link, the page shows CSoC's one-time banner. All four pages draw the row from one macro.
- **In scope:**
  - One shared macro for the Assigned to row, in `app/views/v4/includes/allocation/`.
  - CSoC certificate details and approved people (`?view=new`) move onto it.
  - Registration details and packaging data submission details gain the row.
  - Assign to me and Unassign routes for registration, packaging data and approved people, and the one-time banner on those three pages.
- **Out of scope:**
  - v3, because v3 and v4 are independent.
  - The full organisation page (without `?view=new`), because it shows many people, not one application.
  - Explorations and current-service, which are old and redundant.
  - Assign to a named person from the details page, because only Assign to me was asked for.
  - The basic user, who never assigns.
  - Completed (decided) cases: no row. Opening a closed case to action needs its own brief (user, 9 Dec 2026): `briefs/2026-12-09-reopen-closed-case.md`.
  - Moving registration and packaging data's admin user and basic user views to explorations: it goes in `briefs/2026-12-09-v4-csoc-all-users.md` (user, 9 Dec 2026).
- **Constraints:** v4 only. Allocation stays within the regulator's own nation. Producer-level allocation stays as built: registration and H1 packaging data follow one holder (`project-v4-producer-level-allocation`). A decided case is held by no one, so the row shows only while the case is open (`briefs/2026-12-02-action-only-assigned-cases.md`). Every word lives in a words file (`tests/lib/v4-words-only.test.js`).
- **Data:** Allocation state per case from the allocation layer (`app/lib/v4/allocation-layer.js`: `detailLocals`, `assignOne`, `unassignOne`). Open means what each list's own `isActive` says, passed into the macro as one flag. For packaging data, a Queried case answered by a re-submission counts as decided (`cdp-migration.js:771`), so plain "Pending or Queried" is wrong (S9). No data records change.
- **Decisions already made:**
  - Unassign on all four pages (user, 9 Dec 2026).
  - The same one-time banner as CSoC on all four pages, its words reused verbatim (user, 9 Dec 2026).
  - Short brief first (user, 9 Dec 2026).
  - H1 packaging data assigned from its details page moves alone, as on the list. Assigning a registration still pulls its H1 packaging data (user, 9 Dec 2026, question 1).
  - Open cases only, on all four pages, CSoC included. Completed cases are left off (user, 9 Dec 2026, question 2).
  - The holder message inset stays as CSoC has it, on all four pages, with no wording change (user, 9 Dec 2026, question 3).
  - Approved people's banners say "Application" (user, 9 Dec 2026, question 4, the content designer's suggestion).
  - First release is all users for registration and packaging data too. The admin user and basic user split moves to explorations, in the all-users brief (user, 9 Dec 2026).
  - **Changed 9 Dec 2026 (user):** the 2 Dec brief put "An Assign to me button on the detail page" out of scope as "not wanted". The user now wants it on every details page.
- **Assumptions:**
  - Another nation's case opened by address shows no row, and the routes refuse it (S13). **Assumption**
  - No message after a refused or stale click: the page shows the true holder, as CSoC does today (S1). **Assumption**

**Clarity (9 Dec 2026):**

```
Goal and outcomes   0.85 / 0.8  ✓
Users and evidence  0.7  / 0.7  ✓  no user need found
Scope               0.8  / 0.7  ✓
Data and rules      0.75 / 0.7  ✓
Done                0.8  / 0.7  ✓
```

## 2. Scenarios

From `business-analyst`, 9 Dec 2026. It read the code, but did not run the prototype. It read this brief, the 2 Dec brief, `allocation-layer.js`, `holder-message.njk`, the four details routes and templates, and `VERSION.md`. It did not read the scenario catalogues `_v4-allocation-lists-scenarios.json` and `_v4-csoc-allocation-scenarios.json`.

**Complexity:** 4 pages × 3 holder states (me, someone else, nobody) × 2 personas × open or decided. That is about 12 checks that matter. The main risk is the producer family: assigning one registration or H1 packaging case moves the producer's other cases too.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | The admin user opens an unassigned case. Someone assigns it before they click Assign to me | Nothing changes. The page reloads and shows the real holder, with no success banner. `assignOne` refuses a held case | `allocation-layer.js:1006-1009`; 2 Dec brief S19. Showing no message is an **Assumption** (CSoC does the same today) |
| S2 | The case is unassigned or decided by someone else while the admin user has the page open. They click Unassign | A decided case is not touched. An already unassigned case changes nothing. The page shows the true state | CSoC `if (alloc.isActive(cert))`; 2 Dec brief S19 |
| S3 | The admin user unassigns a case a basic user is part way through deciding | The basic user's next decision is refused and shows the refused error | `holder-message.njk:7-9`, `refusedError` (user, 9 Dec 2026) |
| S4 | The admin user assigns a registration to themselves | Every open case of that producer moves with it: the original, Queried cases and re-submissions, and its H1 packaging data. H2 does not move | Producer-level allocation: `allocation-layer.js:428-455`, `cdp-migration.js:724` |
| S5 | The admin user assigns or unassigns an H1 packaging case from its details page | Registration does not follow, as on the list today. The producer's cases can split between holders | `cdp-migration.js:768`. See question 1 |
| S6 | Unassign on a registration or H1 packaging case | The whole open family goes to nobody. The last holder is remembered, so a later re-submission returns to them | `allocation-layer.js:444-447`; 2 Dec brief S31 |
| S7 | A re-submission arrives for a producer someone holds | The decided original shows no row. The re-submission's page shows the producer's holder, or Unassigned with Assign to me | 2 Dec brief S9 |
| S8 | A Queried registration or packaging case | The row shows. Unassign releases it to nobody, and it stays Queried | 2 Dec brief S32 |
| S9 | A Queried packaging case already answered by a re-submission | No row: the packaging list treats it as decided | `cdp-migration.js:771`; `submission-details.njk:271` |
| S10 | A decided case (Granted, Accepted, Rejected) | No row, as on CSoC: a decided case is held by no one | 2 Dec brief, decided cases. See question 2 |
| S11 | The basic user opens a case, or types the assign or unassign address | No row. The routes change nothing and return them to the case | CLAUDE.md: only the admin user allocates |
| S12 | The persona is switched, then an old admin user link is clicked as the basic user | Nothing changes | 2 Dec brief S22 |
| S13 | Another nation's case, opened by address | No row, and the routes refuse it. `assignOne` has no nation check of its own | `VERSION.md`, "Each regulator's own nation". **Assumption** |
| S14 | An unknown id, or a case with no allocation entry | Unknown: back to the list, as today. No entry: Unassigned | `cdp-migration.js:2446, 2885`; 2 Dec brief S26 |
| S15 | A registration case that needs `?size=` | The redirect after the link keeps the same `ref` and `size` | `cdp-migration.js:2440-2442` (`regCaseQuery`) |
| S16 | Approved people `?view=new` | Back to the same application's `?view=new` page after either link | `cdp-migration.js:2889` (`apDetailsUrlFor`) |
| S17 | The holder message under the row (admin user, unassigned) | Today it tells the admin user to assign the case "from the Unassigned tab". Beside an Assign to me link, this points the wrong way and says the same thing twice | `holder-message.njk:40-42`. See question 3 |
| S18 | The success banner | Shown once after a click that changed something, then cleared. Never after a refused click | User, 9 Dec 2026; CSoC `certificates-of-compliance.js:2029-2032` |
| S19 | Lists and counts after a details-page assign | The case moves between the Unassigned, Assigned to me and Assigned to others tabs, with its family. The back link returns to the right tab | `allocation-layer.js:1039-1045` (`tabFor`) |
| S20 | Activity | CSoC records the assign in its activity. Registration, packaging data and approved people record nothing, as on their lists today | 2 Dec brief S28 |

**Gotchas:**

- "Open" differs per page, so each page passes one flag into the macro (S9).
- Only `assignOne` and `unassignOne` call `save()`, which moves the family. Never write an allocation directly.
- The links are GET requests, as on CSoC. A double click repeats the request. That is harmless for Assign to me, but Unassign releases someone else's work in one click, with no confirmation.
- Registration families are keyed by `orgId`, so a producer's large and small registrations share one holder.
- New routes need their own admin user check. The allocation layer's guard covers only its own paths.

**Questions for the team:**

1. Should assigning H1 packaging data from its details page also move the registration (S5)? Today the list does not. **Answered (user, 9 Dec 2026):** no, the same as the list.
2. Should a decided case show the row (S10)? "Open cases only" says no. **Answered (user, 9 Dec 2026):** no, completed cases are left off, CSoC included. Opening a closed case to action gets its own brief.
3. Should the admin user's holder message, which says "from the Unassigned tab", stay under the new row (S17)? **Answered (user, 9 Dec 2026):** yes, keep it as CSoC has it.
4. Should the banner on approved people say "Submission", or use a noun per page (content designer finding 1)? **Answered (user, 9 Dec 2026):** "Application" on approved people.
5. The business analyst had no summary of the EA allocations tracker. Noted, not blocking: the tracker allocates from a spreadsheet, so it has no details page to compare.

## 3. Approach

- **Existing component or pattern to reuse:**
  - CSoC's Assigned to row and its banner (`details-status-and-organisation/template.njk:119-145`, `certificate-details.njk:89-100`).
  - The allocation layer's `assignOne` and `unassignOne` (`app/lib/v4/allocation-layer.js:1006-1024`).
  - The holder message macro file (`v4/includes/allocation/holder-message.njk`), as the model for a shared allocation macro on details pages.
- **Reuse across journeys or keep isolated:** Reused across all four v4 details pages (user, 9 Dec 2026).

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | A new `v4/includes/allocation/assigned-to.njk` with two macros. `row(rows, params)` pushes the Assigned to row into the page's own summary list rows. `banner(params)` shows the one-time banner. Its words live in `assigned-to.content.md`, beside it: one home, moved from CSoC and approved people. CSoC's link words are copied in. Registration, packaging data and approved people get Assign to me and Unassign routes from one new allocation layer function, `registerDetailRoutes`. CSoC keeps its own two routes, which already work | ✓ Smallest change. The row stays part of each page's existing list | |
| B | As A, but CSoC moves onto the shared routes too | One route implementation, but CSoC's links and session keys change for no visible gain | |
| C | The macro renders a one-row summary list of its own | No row pushing, but the row sits apart from each page's list, unlike CSoC today | |

## 4. Content

Two new lines, from the user (approved people's banners). Every other line is reused verbatim: the CSoC details page's own words. They move to one home for the details-page row and banner, `v4/includes/allocation/assigned-to.content.md`. The same words on lists, tabs and activity are different elements and keep their own copies (`briefs/2026-12-08-one-home-per-word.md`, line 45).

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| All four details pages | Row key | Assigned to | Existing: `app/views/v4/certificates-of-compliance/certificate-details.content.md:69` |
| All four details pages | Row value when nobody holds it | Unassigned | Existing: `app/views/v4/certificates-of-compliance/certificate-details.content.md:84` |
| All four details pages | Row action, link | Assign to me{hidden} | Existing: `app/views/v4/certificates-of-compliance/includes/list-tabs.content.md:15`, as `details-status-and-organisation/template.njk:133-134` uses it |
| All four details pages | Row action, link | Unassign | Existing: `app/views/v4/certificates-of-compliance/includes/list-content.content.md:15`, as `details-status-and-organisation/template.njk:131` uses it |
| CSoC, registration, packaging data | Banner after Assign to me | Submission assigned to you | Existing: `app/views/v4/certificates-of-compliance/certificate-details.content.md:39` |
| CSoC, registration, packaging data | Banner after Unassign | Submission unassigned | Existing: `app/views/v4/certificates-of-compliance/certificate-details.content.md:40` |
| Approved people | Banner after Assign to me | Application assigned to you | User, 9 Dec 2026 (question 4, the content designer's suggestion) |
| Approved people | Banner after Unassign | Application unassigned | User, 9 Dec 2026 (question 4, the content designer's suggestion) |

Hidden text, read out by screen readers only, follows CSoC (`template.njk:131-133`): the organisation's name, then on CSoC "certificate" or "statement". On the other three pages it is the organisation's name only. CSoC's links keep their reading order.

The link words are copied into `assigned-to.content.md`, not moved: the CSoC list still uses `list-tabs.content.md:15` and `list-content.content.md:15`, and a list button and a details row are different elements.

**Wording to remove** (moved to `assigned-to.content.md`, not removed from any page)

| Page | Wording (exact) |
|---|---|
| `certificate-details.content.md` (keys `statusRows.assignedTo`, `statusAndOrganisation.unassigned`, `banners.assignBanner`, `banners.unassignBanner`) | Assigned to · Unassigned · Submission assigned to you · Submission unassigned |
| `organisation-details.content.md` (keys `summary.rows.assignedTo`, `summary.unassigned`) | Assigned to · Unassigned |

**Content designer check** (`content-designer`, 9 Dec 2026). These are the content designer's findings for the user to decide:

1. **Decided (user, 9 Dec 2026): "Application" on approved people.** "Submission assigned to you" and "Submission unassigned" on approved people, which calls its case an "application" (`organisation-details.content.md`, `holderNoun`). The content designer suggests a noun per page, "Application assigned to you" / "Application unassigned", as `table-cells.content.md:9-10` does for `{nouns}`. The user chose CSoC's words verbatim on 9 Dec 2026; a noun gap would be new wording.
2. Fixed in this table: the link source and the hidden text now follow CSoC, so CSoC's reading order does not change.
3. "Unassigned" and "Assigned to" also appear on lists, tabs, activity and workflow settings. Those are different elements and keep their own copies; "one home" here means the details-page row and banner only.
4. The holder inset ("This {noun} is unassigned.") is consistent once the noun is filled in.
5. Outside this brief: `registration-details.content.md:40` reads "registrationsubmission has been refused". Not changed here.

## 5. Plan

- **Pages and files that change:**
  - New: `app/views/v4/includes/allocation/assigned-to.njk` and `assigned-to.content.md`. The banner macro takes a `noun` param: `submission` (CSoC, registration, packaging data) or `application` (approved people), each with its own two banner lines in the words file.
  - `app/lib/v4/allocation-layer.js`: `registerDetailRoutes` (Assign to me and Unassign as GET links, open cases only, `isAdmin` only, in the regulator's own nation, one-time banner flag, set only when something changed; registration redirects keep `ref` and `size`). `detailLocals` also returns the banner flags and the two link URLs.
  - `app/routes/v4/cdp-migration.js`: registration, packaging data and approved people register the routes. The approved people route added in 46e43adf is replaced.
  - Templates: `certificate-details.njk`, `details-status-and-organisation/template.njk`, `organisation-details.njk`, `registration-details.njk`, `packaging-data/submission-details.njk`.
  - Words files: `certificate-details.content.md` and `organisation-details.content.md` lose the moved keys.
  - Comments: the "no Assigned-to row" lines in the registration and packaging data headers.
- **Must not change:**
  - CSoC certificate details renders the same HTML, apart from whitespace.
  - Basic user pages. Decided cases, CSoC included. The holder message inset. v3. The lists. H1 packaging assigned alone does not move the registration.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: registration details and packaging data submission details, for open cases. The crawl runs as the default admin user. Approved people `?view=new` is not reached by the crawl, so it is checked directly
  - Pages to open: one of each details page, as all users (first release), unassigned and assigned, and as the basic user; one decided case of each
  - Scenarios to walk: every row in section 2

## 6. Verification

Run on 9 Dec 2026.

- `npm test`: passes, 28 suites, 725 tests. A new test covers the route gate: basic user, decided case, held case, unknown id, and the banner shown once (`tests/lib/v4-action-only-assigned.test.js`). The words-only test first flagged the banner macro's `noun` parameter, so it became `variant`, the house name for a macro variant.
- Copy check: passes.
- Snapshot compare (`before-assign-to-me-details` against `after-assign-to-me-details`): 1066 pages, 34 changed.
  - 11 registration details and 11 packaging data details pages changed. The only change on each is the added Assigned to row; decided cases did not change.
  - 12 CSoC `assign-case-to-me` pages changed in whitespace only. CSoC certificate details did not change.
  - 112 new pages. 44 are the new assign and unassign links. The other 68 are decision pages and list tabs, which the crawl now reaches because a page opened through an assign link shows the decision buttons. Each crawl request has a fresh session, so no page changed another.
  - The crawl does not reach approved people `?view=new`, so it was checked directly.
- Scenarios walked with a cookie session in the running prototype:
  - S1, S2 and S18: a held or already unassigned case does not change, and no banner shows. The banner shows once, then clears.
  - S3 and S17: the refused error and the inset were not touched.
  - S4: the H1 packaging case follows the registration.
  - S5: an H1 packaging case moves alone.
  - S6: unassigning a registration also releases its packaging case.
  - S7: the re-submission shows the producer's holder, and its decided original has no row.
  - S8: a Queried case shows the row.
  - S9: a query answered by a re-submission has no row, and the typed link changes nothing.
  - S10: no row on a Granted, Accepted or Rejected case, or on a decided application.
  - S11 and S12: the basic user sees no row. A link they type changes nothing, checked in the same session after switching back.
  - S13: a Scottish case has no row, and its link returns to the list.
  - S14: an unknown id returns to the list.
  - S15: `ref` and `size` stay in the address.
  - S16: approved people returns to `?view=new`.
  - S19: after Assign to me on a packaging case, it is on the Assigned to me tab and no longer on Unassigned, and the back link goes to `tab=mine`.
  - S20: no activity is recorded, as on the lists.
- Row position: straight after Submission status on registration and packaging data. The plan did not name one.
- Approved people's Assign to me now uses CSoC's words, "Assign to me{hidden}". Screen readers hear the organisation's name after the link; before, they heard it in the middle.
- Commit: this one.
