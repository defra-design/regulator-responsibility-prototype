---
title: Organisation view
status: done
started: 2026-11-12
area: v4 organisation view
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# Organisation view

## 1. Context and goal

- **Problem and trigger:** Regulators doing compliance work look back at a producer's old submissions and compare them, but the data sits in different places. Today the v4 organisation page (`/v4/manage-organisation/organisation-details?id=000114`) shows only the organisation's details and its people (approved, delegated, admin and basic users). (User, 12 Nov 2026.) Producer data for compliance checks is spread across the RPD service, Power BI reports and the submitted files; RPD shows only the last 6 months, and a re-submission overwrites the previous one (INV-02, INV-03).
- **Who:** Regulator doing compliance work, in their own nation. First milestone: everyone has the same role and can allocate (admin user). Splitting the roles is a future milestone (User, 12 Nov 2026; matches the first-release decision of 3 Nov 2026).
- **User needs:** INV-02 (all information on a producer in one place), INV-03 (data submitted for previous years, to compare over time), INV-01 (select and compare data sets, including previous years), INV-05 (history of a producer's system activity and notes), FEE-03 (details of a producer's payment). Possibly INV-04 (progress with submissions within a year) and INV-06 (current contact details) — to confirm.
- **Evidence:** User needs log, `app/docs/caseworking/research/_user-needs.json` (INV-01, INV-02, INV-03). Earlier work: v3 producer view POC (`/v3/caseworking/producer-view/version-2`, Jun 2026) and its archived docs `app/docs/caseworking/archive/org-single-view-design-options.html`, `org-single-view-redesign-requirements.md`, `problem-statement-single-view-of-a-producer.html`.
- **Outcomes:** (User, 12 Nov 2026)
  - A regulator can find a producer and see all its current and historical data in one place, going back 5 years.
  - They can move between data types to look back at previous submissions.
  - They can see the producer's open submissions, who each is assigned to, and assign an unassigned one so it can be worked on.
  - The system compares the data and shows the differences simply and visually, with thresholds giving a RAG rating. This includes H1 against H2 for large producers. Files can still be downloaded.
  - They can see what the producer has paid and when.
  - They can add a note about a producer, and see a high-level timeline of what was submitted and its status.
- **Done looks like:** A regulator can search for producer 000114 in their own nation and see its summary, then 5 years of users and applications, registration, packaging data, certificates and payments; see its open submissions and who holds each, and assign an unassigned one; compare two periods (including H1 against H2) and see RAG findings with their reasons; and add a note that shows on the timeline.
- **In scope:** (User, 12 Nov 2026)
  - Search for a producer by name or organisation ID, then a page for that producer
  - Page header: compact summary of the producer's overview data
  - Data section with navigation between data types, to find and look back at previous submissions
  - A way to see current open submissions
  - Data types: users on the account, with any applications for approved or delegated people; registration, including the H1 packaging data connected to it; packaging data H1 and H2 (to compare periods and last year); certificates of compliance
  - Up to 5 years of history per data type
  - Open submissions: view each with who it is assigned to; assign it if unassigned. No unassign. H1 packaging follows the registration (User, 12 Nov 2026)
  - Proof of concept of comparison: the system shows the variances, with thresholds and a rating. Year on year, H1 against H2 for large producers, and what changed on re-submission. Only what is outside a threshold is flagged (red or amber); within threshold shows as it is (User, 12 Nov 2026)
  - Downloading submitted files
  - Payments: a historical record of what was paid and when, and what is outstanding or overdue (User, 12 Nov 2026)
  - Notes about the producer, and a high-level timeline of what was submitted and its status (User, 12 Nov 2026)
  - Organisation types: direct producers and compliance schemes (User, 12 Nov 2026)
- **Out of scope:**
  - Scheme members: they don't use RPD (User, 12 Nov 2026)
  - Making decisions (accept, reject, grant, refuse) on this page: the existing v4 detail pages do that (User, 12 Nov 2026)
  - Contacting the producer: the page shows contact information, which is enough for now. Emailing from the system is future scope (User, 12 Nov 2026)
  - Splitting admin and basic user roles: a future milestone (User, 12 Nov 2026)
  - Changing the current organisation details page (User, 12 Nov 2026)
- **Constraints:** A RAG rating is automated output: it shows as a finding to check, with its reason, and any decision stays with a person (`app/docs/shared/guidance/ai-playbook.md`). v4 and v3 are independent; never port between them. v4 data comes from `app/lib/data/` and decisions from `app/lib/state/`. The current organisation details page stays as it is (User, 12 Nov 2026), including its remove-and-replace and accept/reject (design option B, 19 Oct 2026).
- **Data:** `app/data/organisations.json` (orgId, never renumbered), registrations (`app/lib/data/registrations.js`), packaging (`app/lib/data/packaging.js`), certificates (`app/lib/data/certificates.js`), applications (`app/lib/data/applications.js`). Org 000114 has records in organisations.json, submissions.json and previous-submissions.json. Payments: no payment data in the shared data; only the isolated v3 `org-single-view-poc.json` has any. Needs new mock data, and fee amounts need a source or an **Assumption** mark. Notes and timeline: v4 already has `app/views/v4/includes/allocation/activity.njk` (system events plus notes, append-only). The shared mock data holds only 2023 and 2024 (`previous-submissions.json`, 10 orgs; `submissions.json`). 5 years needs more mock data. v3's comparison POC has its own generated data for 2022–2025 × H1/H2 (`app/data/data-comparison-poc.json`, from `scripts/generate-data-comparison-poc.js`).
- **Decisions already made:**
  - Continue as planned (user selected, 26 Nov 2026). The case management overview has no view of one organisation across cases and years, so where this view sits in the architecture is an open question for the architect. Open questions for the architect: `app/docs/cdp-across-journeys/requirements/case-management-alignment.md` (Q4).
  - First milestone: everyone can allocate; role split later (User, 12 Nov 2026).
  - Direct producers and compliance schemes; search limited to the regulator's nation (User, 12 Nov 2026).
  - RAG thresholds reuse the v3 comparison POC's for now: ±20% amber, ±50% red, 10 tonne floor. Provisional until regulators confirm (User, 12 Nov 2026).
  - A new page; the current organisation details page stays as it is (User, 12 Nov 2026).
  - Open submissions are shown with who they are assigned to; an unassigned one can be assigned (User, 12 Nov 2026).
  - The comparison is a proof of concept (User, 12 Nov 2026).
- **Prior art:** v3's "Compare data across reporting periods" POC (Jun 2026): `app/lib/data-comparison-engine.js`, with 4 modes (year on year, H1 against H2, what changed on re-submission, reconcile registration against packaging data), ±20% / ±50% thresholds with a 10 tonne floor, and a side-by-side diff. v4 can't use v3 routes or templates, but `app/lib/` is shared.
- **Assumptions:** Built in v4, as a new page next to the manage organisation page. 

**Clarity:** (12 Nov 2026, round 3)

```
Goal and outcomes   0.9 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.7 / 0.7  ✓ payments and 5-year data are new mock data
Done                0.7 / 0.7  ✓
```

## 2. Scenarios

From the `business-analyst` agent, 12 Nov 2026. **Complexity: High**: 4 data types × 2 organisation types × 4 status vocabularies × 3 change triggers, plus new comparison and payments layers. The hard parts: assigning from a page that crosses sections (each has its own allocation keys and family rule), the comparison fixture (no data for 000114, uneven handling of missing periods and the 10 t floor), and 5 years of history (3 are seeded, and the mock data has vocabulary and date defects).

"Today" notes what the prototype does now. Cross-reference: list allocation scenarios VAL-S-001 to 062 (`app/docs/cdp-across-journeys/audits/_v4-allocation-lists-scenarios.json`) and the refinement doc `app/docs/cdp-across-journeys/requirements/v4-allocation-refinement.md` (S5 R1–R7, Q1, Q5, Q8, Q10, Q11) are not relisted.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | A re-submission arrives (registration or packaging) while the page is open or a case is held | On reload it is its own row. Packaging: newest supersedes. Registration: current = latest decided in the producer's favour. It takes the producer's holder (registration) or arrives Unassigned. Open submissions lists it; the comparison base moves. Assign re-checks server-side. | CLAUDE-REFERENCE Domain rules; VERSION.md; memory v4-packaging-separate-process (3 Nov 2026); refinement S5 R2, Q1. Today: lists handle it (`allocation-layer.js:321-333`) |
| S2 | Someone assigns or unassigns a case between page load and pressing Assign | Assign refused as already assigned; page shows the true holder. | refinement S3, S4 unhappy paths; `allocation-layer.js:580-626` assigns anyway today |
| S3 | Assigning a registration moves other things on the page | The producer's other registration submissions and its H1 packaging move too; H2, people and certificates don't. Every affected row shows the new holder. | memory v4-producer-level-allocation; refinement S5 R1, R3, R4, Q8; `allocation-layer.js:335-346` |
| S4 | H1 packaging assigned directly while the registration is held by someone else | Rule needed: block, or follow the registration. | refinement S5 unhappy path 3. See question 4 |
| S5 | Each open submission uses its own section's team and action | Registration, packaging, people: their section's team; certificates: the scheme's four. Only Unassigned rows offer Assign. Queried registration stays with whoever queried it. | VERSION.md "One allocation for every list"; refinement S2 R4; `teamFor` `allocation-layer.js:185`; four `a21-<key>-allocations` session keys |
| S6 | A certificate is cancelled and a new one arrives | Cancelled one is history only; new one Pending and Unassigned in open submissions. Snapshot link to main (v3) is allowed. | CLAUDE-REFERENCE CSoC rules; refinement S5 R7; VERSION.md "Links that still open v3 pages" |
| S7 | An approved person is removed, or an application decided, elsewhere | Same removed-person state as the existing page (`peopleFor`). Removed person leaves current users; accepted application stays in history. Delegated application behind a pending approved person shows as held back. Nominate and remove link to the existing page. | `cdp-migration.js:1400-1417, 2837-2841`; VERSION.md "Approved and delegated people" |
| S8 | Producer's registered address moves to another nation | Next load: out of the pool, redirect as the existing page does. Held cases stay held until the team decides. Two address sources: `organisations.json` (`nationOf`) and the submission record. | refinement Q11 (open); `regulator-nation.js:27-39`; `cdp-migration.js:2813` |
| S9 | Producer changes size, or joins or leaves a scheme | History keeps what was true at the time (small: one full-year report; large: H1 and H2). Comparison won't compare a full year against H1/H2, and says why. | `submission-history.js:92-95`; `data-comparison-engine.js:307-341` |
| S10 | Time passes: 1 Oct / 1 Apr deadline, year rollover, 31 Jan certification | "Current year" from today's date. Y obligations use Y−1 data, "No data" until H1 and H2 accepted. Missing H2 or certificate before its deadline is "No data", never zero or "Not compliant". | CLAUDE-REFERENCE key timing; memory no-data-vs-not-applicable-rule; Reg 41(2). Use `app/utils/date-utils.js` |
| S11 | Data changes after obligations are worked out | Overall Met ⇒ every material Met; Not met ⇒ at least one Not met. | CLAUDE-REFERENCE obligation rules |
| S12 | One orgId has several submissions (cancelled original + new registration, re-submissions, scheme's two registrations) | Each its own row. Header uses the current record, not the first found. A scheme shows two registration statuses. | CLAUDE-REFERENCE; `recordForOrganisation` (`cdp-migration.js:1388-1398`) returns the first non-cancelled record today |
| S13 | Out-of-nation producer by URL, search or file download | Not found in search; URL doesn't show it; every route on the new page checks the pool. | memory allocation-within-nation; `cdp-migration.js:1363-1371, 2813`. `/public/...` file links aren't nation-scoped |
| S14 | Bad, missing or unknown ID | Redirect to search, no error. An org missing from `organisations.json` is not treated as England. | `cdp-migration.js:1352-1356`; `regulator-nation.js:29` |
| S15 | Basic user opens the page | Sees open submissions and holders, no Assign. First milestone: everyone is admin. | CLAUDE.md allocation rule; brief decision 12 Nov 2026. **Assumption** for the future milestone |
| S16 | New producer or no history | Each data type shows an empty state with the reason; comparison offers nothing and says why. "No data" when it will come, "Not applicable" when it never will (no H2 for a small producer). | memory no-data-vs-not-applicable-rule; `data-comparison-engine.js:318, 325`; `activity.njk:112` |
| S17 | Compliance scheme against direct producer | Scheme: two registration submissions, one packaging submission (no H1 vs H2), operator as user, Reg 43 certificate data, no members. Direct: size drives H1/H2 or full year. Header and data types adapt. | memory compliance-scheme-model; VERSION.md; CLAUDE-REFERENCE |
| S18 | Payments missing or not applicable | No record: "No data" (will come) or "Not applicable" (Cancelled registration). Every submission needing a fee has a record; a re-submission pays again. | FEE-03; Sch 1 para 1(3), Reg 39(3) via CLAUDE-REFERENCE. Only 000114's 2024 registration has `registrationFees` (`previous-submissions.json:6533-6555`) |
| S19 | Comparison with a missing period (H2 not due, gap year, first year) | Says the period is missing; never treats it as zero (the engine flags that red "removed"). | `data-comparison-engine.js:363-378`; a direct `mode=h1-h2` URL with no H2 crashes (`:657-680`) |
| S20 | Material added, removed, or moved between household and non-household | A move reads as one removed and one added: the page says so, not two findings. | `data-comparison-engine.js:359, 372-373` |
| S21 | 10 t floor and thresholds | Per-material findings need ≥20% and ≥10 t; ≥50% red. Total tonnage and registration £ fields have no floor today (3 t → 6 t shows red). Thresholds are provisional, so the page shows them. | brief decision 12 Nov 2026; `data-comparison-engine.js:689-691, 498-500` |
| S22 | Comparison base is Rejected, Queried, Pending or superseded | Only each period's current record compared by default; anything else labelled as not accepted. | CLAUDE-REFERENCE re-submission rule; memory v4-packaging-separate-process; INV-03. Fixture uses its own `resubmission.originalRows`, not v4 `-R1` rows |
| S23 | RAG is automated output | Each finding shown as the system's finding to check, with reason and data used, never a decision. Engine has red and amber only ("Investigate", "Check"); green needs a representation. | ai-playbook.md lines 70-72; `data-comparison-engine.js:38-41` |
| S24 | Org 000114 has no comparison data | Done example needs new mock data. Fixture's `homeNation` is a second nation source beside `nationOf`. | `data-comparison-poc.json` (no 000114); `submissions.json:17347-17394` (one Pending row, 2026) |
| S25 | 5-year history: seeded and real rows agree | Real rows win. Today history seeds 3 previous years, always Granted. 000114 has a registration "Rejected" (not an original status), a packaging "Cancelled" (not a packaging status), and `dateActioned` before `dateSubmitted`: fix or hide. | `submission-history.js:16, 74-82`; `previous-submissions.json:6518-6571`; CLAUDE-REFERENCE vocabularies |
| S26 | Timeline and notes | Timeline built from submissions and statuses. Note append-only, author and time recorded, empty note errors, shows on the timeline. Assign events exist only on certificates today. | VERSION.md "Not carried across"; `activity.njk:5-7, 30-49`; refinement Q10 |
| S27 | Downloading a submitted file | One file per submission, superseded ones included. Engine points both sides at the same sample file today. | `data-comparison-engine.js:739-742`; INV-03 |

**Gotchas:**
- `data-comparison-poc.json` has no 000114 and covers 2022–2025; 5 years means new mock data.
- Total tonnage ignores the 10 t floor. The floor also hides 4 t → 0 t, and a new 9 t material isn't flagged.
- Lists are session-keyed per section (`a21-*`); this page reads all four, and unassigned seeding differs per section.
- `previous-submissions.json` has invalid statuses and a date defect for 000114.
- Payment blocks hold `amount: 1216` with `formattedAmount "12.16"`: pence or pounds unclear.
- Allocation is per browser session, so "someone else assigns" can't be shown for real.
- `recordForOrganisation` returns the first non-cancelled record, not the latest.
- The engine has no green, so "RAG" is really red and amber today.

**Questions for the team:** all answered by the user, 12 Nov 2026.
1. History depth: yes, show 5 years in the mock data.
2. Payments: both what was paid and what is outstanding or overdue. Fee amounts: **Assumption** until a source is named.
3. "What changed on re-submission" is in the comparison proof of concept, beside year on year and H1 against H2.
4. H1 packaging follows the registration's holder; it is not assigned on its own here (S4).
5. Packaging: a Rejected newest re-submission does not leave the previous one current. Newest supersedes.
6. No Unassign on this page; only Assign on Unassigned rows.
7. Within threshold shows as it is, with no green tag: the goal is to show what's wrong, not what's right. So the rating is red and amber only (S23). Dismissing a finding: not raised by the user, so out of scope. **Assumption**
8. Search matches name and organisation ID only.
9. A removed approved person does not stay in the users history.

## 3. Approach

- **Existing component or pattern to reuse:**
  - Header: the summary rows of `app/views/v4/manage-organisation/organisation-details.njk`, made compact.
  - Navigation: MoJ side navigation and MoJ sub-navigation (both in MoJ Frontend v11); `app/views/v4/includes/allocation/sub-nav.njk` for the sub-navigation markup.
  - People: `peopleFor` and the removed-person state in `app/routes/v4/cdp-migration.js` (1400–1417).
  - History: `app/lib/v4/submission-history.js`, `app/views/v4/macros/submission-history/`, `app/views/v4/includes/detail-submission-history.njk`.
  - Allocation: `app/lib/v4/allocation-layer.js` (assign, producer-level family rule), `app/views/v4/includes/allocation-cells.njk`.
  - Notes and timeline: `app/views/v4/includes/allocation/activity.njk`.
  - Comparison: `app/lib/data-comparison-engine.js` (shared `app/lib/`), rendered in v4's own templates.
  - Search: `searchOrganisations` and the nation pool, as `/v4/manage-organisation` uses.
- **Reuse across journeys or keep isolated:** A new v4 folder, `app/views/v4/organisation-view/`, on v4's shared data, state and allocation. Two layouts of the same page, picked by a parameter, sharing one set of section includes (no copied files).

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Navigation: MoJ sub-navigation under the header; each data type its own URL; Open submissions the default section | Yes | Yes, as layout 1 |
| B | Navigation: MoJ side navigation in a left column, content on the right | | Yes, as layout 2 |
| C | Navigation: hand-built tabs, every panel on one page | | |
| D | Navigation: a card per area under the summary, each with a little of its data, opening the area's section on its own page (`?layout=cards`). Easier to organise more information, one more click | | Yes, as layout 3 (user, 13 Nov 2026) |
| — | Engine bugs (total tonnage floor, missing H2 read as zero, H1-against-H2 crash): fix once in the shared engine, so v3's comparison POC gets the fixes too | Yes | Yes |
| — | Engine bugs: v4-only options, v3 untouched | | |
| — | 5 years of history: extend v4's shared seeding, so every v4 page agrees | Yes | Yes |
| — | 5 years of history: organisation view only | | |

**Chosen (User, 12 Nov 2026):** build both A and B, so the team can try them: "we have lots of things to show so finding an existing pattern that shows them is hard". Fix the engine in place. Extend history to 5 years for every v4 page.

## 4. Content

Every piece of user-facing wording. Existing wording is quoted character for character with its file. Everything else is a placeholder until the user gives it. Paths are under `app/views/` unless shown. "OV" = the organisation view page (both layouts).

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Search | Page label (H1) | What is the name or ID of the organisation you want to manage? | Existing: `v4/manage-organisation/index.njk:46` |
| Search | Hint | For example, Acme Org Ltd or 123 456 | Existing: `v4/manage-organisation/index.njk:51` |
| Search | Button | Continue | Existing: `v4/manage-organisation/index.njk:61` |
| Search results | H1 | Results | Existing: `v4/manage-organisation/search-results.njk:33` |
| Search results | Table caption | [Table caption] | Placeholder (existing page also has a placeholder, `search-results.njk:54`) |
| Search results | Column headers | Organisation · Organisation ID · Companies House number | Existing: `search-results.njk:57-59` |
| OV header | H1 | the organisation's name (data) | Data: `organisation.orgName` |
| OV header | Summary keys | Organisation ID · Organisation type · Registered address · Companies House number · Registered nation | Existing: `v4/manage-organisation/organisation-details.njk:176-192` |
| OV header | Other summary keys (size, scheme or direct, approved person, contact) | [Summary key] | Placeholder |
| OV header, search results | Empty value | No data | User, 13 Nov 2026 ("missing values should be No data") |
| OV navigation | Section: open submissions | [Navigation item] | Placeholder |
| OV navigation | Section: users | [Navigation item] | Placeholder. "Approved and delegated people" (`v4/includes/service-links.njk:36`) doesn't cover admin and basic users |
| OV navigation | Section: registration | Registration | Existing: `v4/includes/service-links.njk:37` (title); chosen by user, 13 Nov 2026 |
| OV navigation | Section: packaging | Packaging | Existing: `v4/includes/service-links.njk:38` (title); chosen by user, 13 Nov 2026 |
| OV navigation | Section: certificates | Certificates and statements of compliance | Existing: `v4/includes/service-links.njk:40` (title) |
| OV navigation | Section: payments | [Navigation item] | Placeholder |
| OV navigation | Section: notes and timeline | [Navigation item] | Placeholder |
| OV each section | H2 | same as its navigation item | As above |
| OV summary timeline | Holder line | Assigned to [name] | Existing: `v4/includes/allocation/activity.njk` ("Assigned to {{ item.to }}"). Replaces the open submissions table and its [Table caption], [Column 1], Submission status, Assigned to, [Column 4] (user, 13 Nov 2026: a timeline) |
| OV summary timeline | Resubmission marker | Resubmission | As the registration and packaging sections (user, 13 Nov 2026) |
| OV summary timeline | A certificate not submitted | Not submitted | Existing CSoC status (CLAUDE.md Domain rules) |
| OV summary timeline | Hint on a not-submitted certificate: its date is the deadline | [Hint] | Placeholder |
| OV open submissions | Unassigned holder | Unassigned | Existing: `allocation-cells.njk:132` |
| OV open submissions | Button | Assign | Existing: `allocation-cells.njk:39` |
| OV open submissions | Empty state | [Body] | Placeholder |
| OV open submissions | Already assigned error (S2) | [Error message] | Placeholder |
| OV users | Group labels | Approved person · Delegated persons · Admin users · Basic users | Existing: `v4/manage-organisation/organisation-details.njk:205-208` |
| OV users | Empty states | No approved person found. · No delegated persons. · No admin users. · No basic users. | Existing: `v4/manage-organisation/organisation-details.njk:205-208` |
| OV users | Person rows | Status · Company role · Telephone · Email · [status] by · [status] date · Reason for rejection | Existing: `v4/manage-organisation/organisation-details.njk:248-271` |
| OV registration | History columns | Relevant year · Producer registration number · Date submitted · Submission type · Submission status | Existing: `v4/macros/submission-history/template.njk:22-26` (hidden today by `showPreviousSubmissions = false`, line 19) |
| OV packaging | History columns | Submission period · Date submitted · Submission type · Submission status | Existing: `v4/macros/submission-history/template.njk:22-26` (hidden today, as above) |
| OV registration, packaging | Submission type values | First submission · Resubmission | "First submission": existing `submission-history/template.njk:42`. "Resubmission": user, 13 Nov 2026 ("resubmission"), on the organisation view only |
| OV registration, packaging | Download link | Download | Existing: `submission-history/template.njk:38` |
| OV registration, packaging | Empty state | No data | Existing: `submission-history/template.njk:58` |
| OV registration | Connected H1 label | [Label] | Placeholder |
| OV certificates | Columns and values | [Column 1] … | Placeholder. Certificate wording to come from `v4/includes/detail-*.njk` once the section is designed |
| OV payments | Table caption, columns, paid / outstanding / overdue labels | [Table caption] · [Column 1] … · [Status] | Placeholder |
| OV payments | Empty states | No data · Not applicable | Existing: `submission-history/template.njk:58`; "Not applicable" per the No data / Not applicable rule (memory, `detail-submission-history.njk:26`) |
| OV notes and timeline | Heading | [Heading] | Placeholder ("Submission history" is the default in `activity.njk:30`; not about the producer as a whole) |
| OV notes and timeline | Note label, button | Add note | User, 13 Nov 2026 ("Add note"), on the organisation view only |
| OV notes and timeline | Error | Enter a note | Existing: `v4/includes/allocation/activity.njk:43` |
| OV notes and timeline | Table caption, columns | Activity · Date · Description | Existing: `activity.njk:105, 96-97` |
| OV notes and timeline | Note lead | Note added | User, 13 Nov 2026 ("note added", sentence case at the start of the line), on the organisation view only |
| OV notes and timeline | Empty state | No data | Existing: `activity.njk:112` |
| Compare (choose) | H1 | Select what to compare | Existing: `v3/caseworking/data-comparison/compare.njk:12` |
| Compare (choose) | Mode labels and hints | Year on year / Compare against the same period in previous years · H1 against H2 / Compare the two reporting windows of [year] · What changed on resubmission / Compare this version against the one it replaced | Existing: `app/lib/data-comparison-engine.js:319, 326, 332` |
| Index | Links in "Design exploration" (Caseworking in CDP card) | [Link text] · [Hint], one per layout | Placeholder |
| Compare (choose) | Legend | How many years to compare | Existing: `v3/caseworking/data-comparison/compare.njk:32` |
| Compare (choose) | Button | Compare data | Existing: `v3/caseworking/data-comparison/compare.njk:57` |
| Compare results | H1 | Comparison results | Existing: `v3/caseworking/data-comparison/results.njk:12` |
| Compare results | No findings | No issues found | Existing: `v3/caseworking/data-comparison/results.njk:30` |
| Compare results | Findings: tags | Check (amber) · [Tag] (red) | "Check": existing `data-comparison-engine.js:40`, user 13 Nov 2026 ("Check works"). Red: Placeholder, polish later (User, 13 Nov 2026) |
| Compare results | Findings: titles and details | built by the engine (e.g. "Total tonnage up 25%") | Existing: `data-comparison-engine.js:529-712` |
| Compare results | Diff heading, columns, key | Side-by-side comparison · Change · Changed · Unchanged | Existing: `v3/caseworking/data-comparison/results.njk:93`; `includes/diff-table.njk:23, 55, 56` |
| Compare results | Thresholds shown on page (S21) | [Body] | Placeholder |
| Compare results | Missing period message (S19) | [Body] | Placeholder |
| Compare results | Button back | Back to the organisation | Existing: `v3/caseworking/data-comparison/results.njk:102` |
| OV history | Start comparison | [Button label] | Placeholder |


**Added during the build** (13 Nov 2026): reused wording the first table missed, the numbered placeholders, and defaults kept on other pages. Nothing here is new wording.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Search, results, OV, compare, results | Page titles | What is the name or ID of the organisation you want to manage? – pEPR: Regulators' Service – GOV.UK · Results – pEPR: Regulators' Service – GOV.UK · [section] – [organisation] – pEPR: Regulators' Service – GOV.UK · Select what to compare – – pEPR: Regulators' Service – GOV.UK · Comparison results – – pEPR: Regulators' Service – GOV.UK · – – pEPR: Regulators' Service – GOV.UK | Existing pattern: `v4/manage-organisation/index.njk`, `search-results.njk` |
| Search, assign, OV | Error summary title | There is a problem | Existing: `v4/manage-organisation/index.njk` |
| Search | Error | Enter an organisation name or ID | Existing: `app/routes/v4/cdp-migration.js` (manage organisation search) |
| Search results | Empty | No results found. | Existing: `v4/manage-organisation/search-results.njk` |
| Assign (lists' picker page, reused as is) | Error | Select a basic user | Existing: `app/routes/v3/manage-registration-allocation.js:1102` |
| OV header | Link (opens in a new tab) | View on Companies House (opens in new tab) | User, 13 Nov 2026 |
| OV header | Summary key (size; direct producers only) | Producer size | User, 13 Nov 2026 |
| OV header | Producer size for a compliance scheme | Not applicable | Existing rule: never applies → "Not applicable" (`detail-submission-history.njk:26`) |
| OV header | Summary key: the approved person's name, email and telephone, merged (was [Summary key 2] and [Summary key 3]) | Contact | User, 13 Nov 2026 ("merged and called Contact") |
| OV navigation, section heading | Section 1: what needs attention (was open submissions, [Navigation item 1]) | Summary | User, 13 Nov 2026 ("Navigation item 1 Summary") |
| OV navigation, section heading | Payments section | Payments | User, 13 Nov 2026 |
| OV navigation, section heading | Notes and timeline section | Case notes | User, 13 Nov 2026 |
| OV navigation, section heading | Users section | People on account | User, 13 Nov 2026 |
| OV people on account | Tabs, one per person type | Approved person · Delegated persons · Admin users · Basic users | Existing: `v4/manage-organisation/organisation-details.njk:205-208`; tabs asked for by user, 13 Nov 2026 |
| OV summary timeline | An overdue payment: area, kind and tag | Payments · Registration · Packaging · [Status 3] | As the Payments section on this page; on the Summary asked for by user, 13 Nov 2026 |
| OV case notes | The include's own heading, hidden (was [Heading]) | none | User, 13 Nov 2026 (yes to hiding it) |
| OV summary timeline | Case names | Registration · Packaging · Approved and delegated people · Certificates and statements of compliance | Existing: `v4/includes/service-links.njk:36-40` |
| OV registration, packaging | Download hidden text | Download for | Existing: `v4/macros/submission-history/template.njk:38` |
| OV registration | Connected H1 column | [Label] | Placeholder |
| OV certificates | Table caption | [Table caption] | Placeholder, through a new `caption` param on `coc-previous-years`; other pages keep "Last 3 compliance years" |
| OV payments | Columns, statuses | [Column 1] … [Column 6] · [Status 1] (paid) · [Status 2] (outstanding) · [Status 3] (overdue) | Placeholder |
| OV notes and timeline | Defaults kept on other pages | Add a note · Case note added · Case note added by | Existing: `activity.njk:39, 65`, now the defaults of `wf.noteLabel` and `wf.noteLead` |
| OV certificates | Default kept on other pages | Last 3 compliance years | Existing: `v4/macros/coc-previous-years/template.njk:90`, now the default of `params.caption` |
| Compare (choose) | Legend | What do you want to compare this submission against? | Existing: `v3/caseworking/data-comparison/compare.njk:50` |
| Compare results | Sentences | Comparing against . · Download the full data: · (CSV) | Existing: `v3/caseworking/data-comparison/results.njk:13-20` |
| Compare results | Thresholds | [Body] % · % · t | Placeholder, with the threshold numbers |
| Compare results | Missing period | [Body] | Placeholder, with the missing period's name |
| Compare results | Table headers | Material · Flag | Existing: `v3/caseworking/data-comparison/includes/diff-table.njk:20-24` |
| Compare results | Red tag | [Tag] | Placeholder (polish later, user 13 Nov 2026) |
| Compare results | Button | Compare something else | Existing: `v3/caseworking/data-comparison/results.njk:104` |
| Index | Link 1 (sub-navigation layout) text | Organisation view: navigation across the top | Content designer option 1B, chosen by user, 13 Nov 2026 |
| Index | Link 1 hint | A search for a producer, then one page with the data types in a row under the summary | Content designer option 1B, chosen by user, 13 Nov 2026 |
| Index | Link 2 (side navigation layout) text | Organisation view: side navigation | Content designer option 2A, chosen by user, 13 Nov 2026 |
| Index | Link 2 hint | The same page and data, with the data types in a column on the left | Content designer option 2A, chosen by user, 13 Nov 2026 |
| Index | Link 3 (cards layout) text and hint | [Link text] · [Hint] | Placeholder |
| OV cards overview | Card description | [Description] | Placeholder; card titles are the section names above |
| Index | Details summary, own details in the "Caseworking in CDP" card | Organisation view | User, 13 Nov 2026 ("Organisation view") |
| Generated comparison data | Period and type labels (data, not copy) | January to June 2021 · July to December 2021 · January to June 2022 · July to December 2022 · January to June 2023 · July to December 2023 · January to June 2024 · July to December 2024 · January to June 2025 · July to December 2025 · Companies House Company | Data: `scripts/generate-data-comparison-poc.js` output in `app/data/data-comparison-poc.json` |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | Nothing is removed. The existing organisation details page stays as it is |

**Content designer check** (12 Nov 2026). Source references corrected above. Decisions (User, 13 Nov 2026):
1. Missing values: "No data".
2. Navigation: "Packaging" and "Registration" for now.
3. Spelling: "resubmission".
4. Notes: "Add note" and "Note added".
5. Tags: "Check" works. Red tag text: placeholder, polish later (User, 13 Nov 2026). It must not be "Check" too, or red and amber differ by colour only.
6–9. "Status" vs "Submission status", the timeline's "View submission" link, "manage" in the search label, and v3-sourced comparison wording: deferred, refine later.

## 5. Plan

- **Pages and files that change:**
  - **New pages** in `app/views/v4/organisation-view/`: search, search results, the organisation page (two layouts, `?layout=sub` sub-navigation and `?layout=side` side navigation, sharing one set of section includes in `organisation-view/includes/`), compare (choose) and compare results. URL: `/v4/organisation-view`.
  - **New route file** `app/routes/v4/organisation-view.js`, registered in `app/routes/v4/index.js`. Search and every page check the nation pool (S13, S14). Assign goes through `app/lib/v4/allocation-layer.js` and re-checks the holder server-side (S2); H1 packaging follows the registration (S3, S4). Notes kept in the session, append-only (S26).
  - **Header record:** pick the producer's current record, not the first non-cancelled one (S12). A new helper beside `recordForOrganisation`; the existing page's helper is not changed.
  - **History:** `app/lib/v4/submission-history.js` `PREVIOUS_YEARS` 3 → 5, so every v4 page shows 5 previous years (User, 12 and 13 Nov 2026).
  - **Payments data:** new `app/data/payments.json` and loader `app/lib/data/payments.js` (one source). Paid, outstanding and overdue; amounts in pounds. Fee amounts **Assumption**.
  - **Comparison engine** `app/lib/data-comparison-engine.js`, fixed in place: 10 t floor on total tonnage; a missing period is reported as missing, not zero (S19); H1-against-H2 with no H2 no longer crashes. A small test in `test/` for each fix.
  - **Comparison data:** add 000114 and 2021 to `scripts/generate-data-comparison-poc.js` and regenerate `app/data/data-comparison-poc.json` (S24). The comparison reads v4 statuses: current record per period, superseded labelled (S22).
  - **Mock data defects for 000114** in `app/data/previous-submissions.json` (S25), agreed (User, 13 Nov 2026). Each type keeps its own status vocabulary: registration originals Pending, Queried, Granted, Refused, Cancelled (re-submissions Accepted, Rejected); packaging Pending, Queried, Accepted, Rejected (`app/lib/v4/packaging-submissions.js`); approved and delegated people per `app/lib/data/applications.js`; CSoC Pending, Accepted, Cancelled, Not submitted. Fixes: registration R24EP0001140001 "Rejected" → "Refused" and `dateActioned` "1 Mar 2024" → after 1 May 2024; packaging P24EP0001140002 "Cancelled" → "Accepted", superseded by the newer submission (its note). New seeded and generated rows follow the same vocabularies. Shared with v3.
  - **Styles:** the header band and its facts grid, in `app/assets/sass/_v4.scss` inside `.v4 { }` (`.v4-org-header`, `.v4-org-header__facts`).
  - **Producer size data** (user, 13 Nov 2026): `producerSize` on every direct producer in `app/data/organisations.json`, from its typeLabel, seeded on orgId for the 49 enrolment-only organisations; two data checks in `scripts/check-v3-data.js`.
  - **Header redesign** (user, 13 Nov 2026): the visual and layout of the Regulator Figma file, node 1:4148 (a light green band edge to edge, back link, name, facts four to a row with the label over the value), with this page's own fields and wording, no colons or breadcrumb from the design. 16px text to keep the band short. The back link moves into the band.
  - **Summary section** (user, 13 Nov 2026): navigation item 1 is "Summary", a timeline (MoJ `mojTimeline`) of what needs attention, oldest first: every open case (pending, queried, a resubmission) with who holds it and Assign when unassigned, and a certificate whose status is Not submitted, dated by its deadline, 31 January after the compliance year. Registration and packaging have no Not submitted status in the data, so a missing one is not shown (**Assumption** until the team says how a missing submission is known). Replaces the open submissions table. An overdue payment is on it too, dated by its due date, with its amount (user, 13 Nov 2026).
  - **Case notes heading:** `v4/includes/allocation/activity.njk` takes `wf.hideActivityHeading`, so the section's own H2 is the only heading (user, 13 Nov 2026). Other pages keep theirs.
  - **Entry point:** two links, one per layout, in their own details component, "Organisation view", in the "Caseworking in CDP" card on the prototype index, `app/views/index.njk` (~line 390) (User, 13 Nov 2026).
- **Must not change:**
  - The shared includes and macros whose wording this page varies (`activity.njk`, `submission-history` macro, comparison engine tags): the organisation view passes its own wording, so other pages keep theirs.
  - `/v4/manage-organisation/*`, including remove-and-replace, nominate, accept and reject.
  - v4 list pages and allocation behaviour on them.
  - Anything in v3 except the comparison POC's results (engine fixes and regenerated data) and pages showing 000114's previous submissions, if the data fix is agreed.
  - Existing wording anywhere.
- **How we check it:**
  - `npm test` passes, including the new engine tests.
  - `node scripts/check-copy.js` passes.
  - Pages expected to change in the snapshot compare: `/` (two links); new `/v4/organisation-view/*`; v4 detail pages with a previous submissions table (2 more years each); v3 `/v3/caseworking/data-comparison/*` results; v3 and v4 pages showing 000114's previous submissions (if the data fix is agreed). Nothing else.
  - Pages to open: `/` (the two new links), `/v4/organisation-view`, `/v4/organisation-view/organisation?id=000114&layout=sub`, the same with `&layout=side`, a compliance scheme in both layouts, a small producer, the compare and results pages for 000114 in each mode, and an out-of-nation ID by URL.
  - Scenarios to walk: S1–S27.

## 6. Verification

13 Nov 2026.

- **Built differently from the plan** (smaller, same outcome):
  - Payments are seeded in `app/lib/data/payments.js` from the submissions the page shows, with no `payments.json`. Fees are from the Regulations (epr-regs.md Sch 1: £2,620 large, £1,216 small, £8,174 scheme, £714 packaging resubmission), so no longer an Assumption. Due 28 days after submission is still an **Assumption**.
  - Compare is one year back at a time: the "How many years to compare" control was left out.
  - Shared parts gained optional params, defaults unchanged: `activity.njk` (`wf.noteLabel`, `wf.noteLead`, `item.detail`, `item.status`), `coc-previous-years` (`caption`), the allocation layer (`assignOne`, `assignees`, `isActive` exported), CSoC allocation returns `alloc`, the engine exports `thresholds()`.
  - Header size and payments read the registration rows, not the first submissions record: enrolment records carry a company type ("Companies House Company") as `typeLabel`.
- **Found in the build:**
  - **000114 is not a producer in v4.** It is an enrolment record only ("Companies House Company"), with no registration or packaging submissions, so its Registration and Packaging sections are empty. Demo producers with data in every section: 717273 Jason Plastics (large, three resubmissions), 272829 Bowland Foods (refused, unassigned resubmission: shows Assign), 123456 Valpak (compliance scheme, comparison hero).
  - Certificates keep 3 previous years: `buildPreviousCertificates` is shared with v3 and only 3 years long. The page shows the current year plus 3.
  - Some certificate dates in the data are after today (e.g. 717273's 2026 certificate "13 January 2027"), so they head the timeline.
- **Later rounds (13 Nov 2026), checked again:**
  - Producer size: 000108 and 272829 "Large producer", scheme 123456 "Not applicable"; two new data checks.
  - Summary timeline: 272829 four items (two unassigned resubmissions with Assign, an overdue payment, an assigned certificate); 717273 three; 123456 three; 100049 one (certificate Not submitted, dated 31 January 2027).
  - Case notes shows one heading, the section's own.
  - Cards link on the index still `[Link text]` / `[Hint]`: content designer options are with the user.
- `npm test`: pass. 13 suites, 203 tests (10 new engine tests), 17 of 17 data checks, all journey checks.
- Copy check: pass (`node scripts/check-copy.js`).
- Snapshot compare (`before-organisation-view` → `after-organisation-view`): 1,117 pages compared, 21 changed, 12 new, 0 status changes. Changed: `/` (two links) and 20 v3 `/caseworking/data-comparison/*` pages (regenerated data: Betapack 000114 and 2021 added). New: the organisation view pages. 3 v3 comparison pages not reached by the crawl; each returns 200 directly. No v4 detail page changed: their previous submissions table is hidden (4 Nov 2026), so 5 years shows only on the organisation view.
- Scenarios walked in the running prototype:
  - S2 ✓ assign on a case someone now holds is refused, error shown, true holder shown.
  - S3 ✓ assigning 272829's registration moved its H1 packaging to the same person.
  - S5 ✓ picker offers the section's team plus "(you)", with counts; empty submit errors.
  - S12 ✓ header uses the current record.
  - S13, S14 ✓ unknown or other-nation ID redirects to search.
  - S16 ✓ empty sections show "No data".
  - S17 ✓ scheme 123456: both registration sizes and the cancellation, each its own row.
  - S18 ✓ partly: paid, outstanding and overdue rows; resubmission charge for packaging.
  - S19, S21 ✓ by engine tests; modes the engine does not offer are never requested.
  - S23 ✓ findings show tag, title and reason; red [Tag], amber Check; nothing green.
  - S25 ✓ 000114's invalid statuses and date fixed.
  - S26 ✓ note saved with author and time, on the timeline; empty note errors.
  - S27 ✓ every row downloads (sample file per type).
  - Not walked: S1, S4, S6–S11, S15, S20, S22, S24 (000114 has comparison data, but no v4 submissions to compare from).
- Commit: closed by the user, 13 Nov 2026.
- Closed again (user, 14 Dec 2026). It was reopened on 16 Nov 2026 with no work recorded against it; no commit since names this brief. The page now sits under `/v4/explorations/`, which v4-wide work leaves out. Its change record: `04ae235a`.
