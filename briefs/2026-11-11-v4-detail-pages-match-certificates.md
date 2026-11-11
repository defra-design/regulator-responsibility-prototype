---
title: v4 detail pages match certificate details
status: done
started: 2026-11-11
area: v4 detail pages (registration, packaging data, organisation details)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# v4 detail pages match certificate details

## 1. Context and goal

- **Problem and trigger:** v4 detail pages look different from each other. Certificate details shows each section as an h2 heading above a plain summary list. Registration and packaging data details put their sections in summary cards, and their caption is a size larger. The user asked to make them consistent with certificate details, mainly by turning summary cards into summary lists (11 Nov 2026). This picks up the out-of-scope item "summary cards vs plain sections" from `briefs/2026-11-11-v4-list-pages-1280-width.md`.
- **Who:** Admin user (Rachel Adams) and basic user (Sarah Sheridan), compliance-schemes team, in the signed-in regulator's own nation (`app/views/v4/VERSION.md`).
- **User needs:** None. A design consistency change, a team decision (user, 11 Nov 2026).
- **Evidence:** The reference is `/v4/certificates-of-compliance/admin-user/certificate-details?orgId=101030`, built from `v4/includes/detail-body.njk` and `detail-status-block.njk` (user, 11 Nov 2026: "this is what's in prod").
- **Outcomes:** A regulator moving between certificate, registration and packaging data details sees the same page structure: a caption and H1, then sections with an h2 heading above a summary list or text, with the same spacing between them.
- **Done looks like:** No `govuk-summary-card` is left on the registration or packaging data details pages. Their caption, H1 and section spacing use the same classes as certificate details. Organisation details uses the same H1 size and section break.
- **In scope:**
  - Registration details: the Submission details, Payment details, Producer comments and Regulator comments cards become an h2 heading above a summary list or text (user, 11 Nov 2026)
  - Packaging data details: the Submission details card becomes an h2 heading above a summary list (user, 11 Nov 2026)
  - The hidden Previous submissions card on both pages becomes an h2 heading above the table, so it matches if it is switched back on (user, 11 Nov 2026)
  - Caption and H1 classes as on certificate details (`govuk-caption-l govuk-!-margin-bottom-2`, `govuk-heading-xl govuk-!-margin-bottom-4`) on registration, packaging data and organisation details (user, 11 Nov 2026)
  - An invisible `govuk-section-break--l` between every section, as on certificate details (user, 11 Nov 2026)
- **Out of scope:**
  - The person summary cards on organisation details (approved people tabs): they stay cards (user, 11 Nov 2026)
  - Back link wording and the language toggle: not asked for this time (previous brief)
  - Any wording: carried across verbatim
  - Certificate details itself: it is the reference
  - v3: v3 and v4 are independent (CLAUDE.md)
- **Constraints:** v4 only. Detail pages stay 960px wide. Buttons, banners, the error summary, the Submission history (activity) section and the offline payment form keep working as they do.
- **Data:** None. Layout only; no records, fields, statuses or routes change.
- **Decisions already made:** Approved people cards stay; caption and H1, section breaks and the hidden Previous submissions are in scope; no user needs linked (user, 11 Nov 2026).
- **Assumptions:** None yet.

**Clarity:**

```
Goal and outcomes   0.9 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.9 / 0.7  ✓ layout only
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

From `business-analyst`, 11 Nov 2026. Complexity: small. 4 templates, no logic change, 22 states to walk across 2 persona views.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Registration, Pending or Queried, first submission | Each section is an h2 over a plain list in two-thirds, with breaks between them. Grant, Query and Refuse show where canDecide | registration-details.njk:375-413 |
| S2 | Registration, Granted original | Same layout; Granted by and Granted date rows; only Cancel shows | registration-details.njk:255-272, 405 |
| S3 | Registration, Refused or Cancelled original | Same layout, action rows show. Buttons as today (existing behaviour, not changed here) | registration-details.njk:379-402 |
| S4 | Registration re-submission, Accepted or Rejected | Re-submission type row, Accepted by or Rejected by rows, button labels unchanged | registration-details.njk:311, 381 |
| S5 | Registration Organisation details row, with and without downloadUrl | Row with a Download action, or without one, inside the plain list | registration-details.njk:274-303 |
| S6 | Registration with missing fields | "Not provided" or "Not listed"; keys keep their width | registration-details.njk:148-242 |
| S7 | Registration success banners (grant, refuse, cancel, query, re-submission variants) | Banner above the caption in its own two-thirds row | registration-details.njk:72-134 |
| S8 | Registration blank case note (commentError) | Error summary first; "#comment-text" link still reaches the note field | registration-details.njk:52-57 |
| S9 | Payment details with feeBreakdown | h2 over the table and the offline payment form; table keeps its hidden caption and scroll pane, full width like the certificate materials table | payment-details-list.njk:18-60; detail-materials.njk |
| S10 | Payment details with the older registrationFees shape | h2 over a summary list | payment-details-list.njk:62-90 |
| S11 | Payment details with neither shape | h2 and the offline payment form only (as today inside the card) | payment-details-list.njk:18, 62, 94 |
| S12 | Offline payment form without the card | Posts back keeping `?ref`; hint at two-thirds; gap above the input checked | payment-details-list.njk:92-119 |
| S13 | Producer and Regulator comments | Each an h2 over a `govuk-body` paragraph in two-thirds; no inline padding | summary-card-comments.njk:11-29 |
| S14 | `summaryCardComments` imported by v1, v3 and v4 layouts | Only v4's call sites change; the macro file is not edited | layouts/v4.njk:2 |
| S15 | Packaging data, SubmissionPeriod set and unset | h2 reads "Submission details - {period} submission period" or "Submission details" | submission-details.njk:268 |
| S16 | Packaging data Pending or Queried, admin user and basic user | Warning text and Accept, Query, Reject show where canDecide | submission-details.njk:292-329 |
| S17 | Packaging data Accepted or Rejected | Action rows, reason row, Resubmission required row where it applies; no buttons | submission-details.njk:239-263 |
| S18 | Packaging data with no packagingDataFile | Download row absent, list lays out | submission-details.njk:219 |
| S19 | Packaging success banners and commentError | As S7 and S8 | submission-details.njk:65-124 |
| S20 | Previous submissions hidden (as now) | Nothing renders on either page; no stray break or empty h2 | template.njk:19-20 |
| S21 | Previous submissions switched on, with rows and with none | h2 over the table, or "No data" | template.njk:22-70 |
| S22 | Organisation details, all 4 tabs and the removed, nominated, accepted, rejected banners | H1 heading-xl, break --l; tabs and person cards unchanged | organisation-details.njk:136, 200, 215-338 |

**Gotchas:**

- Submission history (activity.njk:30) is already an h2 `govuk-heading-m`, so the new h2s sit at the same level.
- Previous submissions is hidden: its section break goes inside the macro's `{% if %}`, so a hidden section leaves no doubled break.
- Copy the reference's `govuk-!-margin-bottom-2` (caption) and `govuk-!-margin-bottom-4` (H1), or the pages still look different.
- New markup stays inside `{% block content %}`, where the kit's macros resolve (registration-details.njk:59-63).

**Questions for the team:** None that change the build. S3 (Refused and Cancelled registrations still offer Grant, Query and Refuse) is existing behaviour, noted, not changed here.

## 3. Approach

- **Existing component or pattern to reuse:** certificate details' section markup in `v4/includes/detail-body.njk`: `<h2 class="govuk-heading-m">`, then `govukSummaryList` in `govuk-grid-column-two-thirds`, separated by `<hr class="govuk-section-break govuk-section-break--l">`. The `govukSummaryList` macro without its `card` option.
- **Reuse across journeys or keep isolated:** v4 only. Each page keeps its own markup, as certificate details does; no new include.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Edit each page in place: drop the `card` option and the hand-built card shells, add the h2 and section breaks. Comments become an h2 and a `govuk-body` paragraph inline; `summaryCardComments` is no longer called | Yes: smallest change, matches how certificate details is written | |
| B | Change `summaryCardComments` to render an h2 and paragraph instead of a card, keeping its call sites | No: its name would no longer say what it renders, and its inline styles stay | |

## 4. Content

No wording is added, changed or removed. Each card title becomes an h2 with the same text:

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Registration details | H2 (was card title) | Submission details | Existing: `v4/registration/registration-details.njk:325` |
| Registration details | H2 (was card title) | Payment details | Existing: `v4/registration/registration-details.njk:343` |
| Registration details | H2 (was card title) | Producer comments | Existing: `v4/registration/registration-details.njk:351` |
| Registration details | H2 (was card title) | Regulator comments | Existing: `v4/registration/registration-details.njk:357` |
| Packaging data details | H2 (was card title) | Submission details - {period} submission period, or Submission details | Existing: `v4/packaging-data/submission-details.njk:268` |
| Both (hidden) | H2 (was card title) | Previous submissions | Existing: `v4/macros/submission-history/template.njk:66` |

**Wording to remove**

None.

**Content designer check:** Not needed, no wording changes.

## 5. Plan

- **Pages and files that change:**
  - `app/views/v4/registration/registration-details.njk`
  - `app/views/v4/packaging-data/submission-details.njk`
  - `app/views/v4/macros/submission-history/template.njk`
  - `app/views/v4/manage-organisation/organisation-details.njk`: H1 class and section break only
- **Must not change:** certificate details, the person cards on organisation details, every list and action page, all wording, routes, data, v3. `summary-card-comments.njk` stays (unused by these pages after the change).
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: v4 registration details, packaging data submission details, and organisation details pages only
  - Pages to open: registration details (pending and granted), packaging data details (pending and rejected), organisation details, certificate details beside them
  - Scenarios to walk: section 2

## 6. Verification

- `npm test`: passes, 12 suites, 193 tests, 15 of 15 checks, all journey checks.
- Copy check: passes on the staged diff (wording only moved from card titles to h2s).
- Snapshot compare (pages changed vs expected): 1,118 pages, 44 changed, all expected: 11 each of registration details, packaging data submission details, organisation details, and approved-persons application-details (which redirects to organisation details). 0 status changes.
- Scenarios walked (Playwright, Chromium, 1280 wide, 11 Nov 2026):
  - S1, S5, S6, S9, S13, S15, S16, S22: all 22 registration and packaging records and organisation 495051, as admin user and basic user. 0 summary cards on registration and packaging; caption `govuk-caption-l govuk-!-margin-bottom-2` and H1 `govuk-heading-xl govuk-!-margin-bottom-4` on every page; h2 order Submission details, Payment details, Producer comments, Regulator comments, Submission history (registration) and "Submission details - {period} submission period", Submission history (packaging); no duplicate ids. Organisation details keeps its 6 person cards.
  - S2, S7: granted R26EP8757358312: banner above the caption, Granted by and Granted date rows in the plain list, only Cancel registration left.
  - S17: rejected packaging R26EP2364155411: Rejected by, Rejected date, Reason for rejection, Resubmission required rows; no decision buttons.
  - S20: Previous submissions hidden, no stray h2 or break on either page.
  - Not walked: S8 and S19 (blank note error), S10 and S11 (no record has the older fee shape or no fees), S21 (section switched off). Their markup is unchanged apart from the section wrapper.
- Commit: this commit.
