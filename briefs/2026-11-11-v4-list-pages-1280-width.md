---
title: v4 list pages at 1280 pixels wide
status: done
started: 2026-11-11
area: v4, every page (1280 width behind a feature flag) and the regulator index (feature flags)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# v4 list pages at 1280 pixels wide

## 1. Context and goal

**Revision, 12 Nov 2026 (reopens this brief).** The user asked: "every page in v4 gets the 1280px grid, with a feature flag so we can turn it on and off", and "a place to store feature flags for users on the index page".

- **What changes:**
  - Every v4 page (lists, detail, decision, allocation, regulator index, manage account) is 1280px wide when the flag is on.
  - Flag off: every v4 page is 960px, list pages included (user, 12 Nov 2026).
  - Off by default (user, 12 Nov 2026). **Consequence:** in a new session the list pages go back to 960px until someone turns the flag on.
  - The regulator index gets a feature flags area listing three flags: 1280px on every page (new), previous submissions (`?resubmissions=tree`, existing) and the future allocation view (`?view=future`, existing) (user, 12 Nov 2026).
  - The flags are held in the session for every persona until changed.
- **Supersedes:** the 11 Nov out-of-scope lines below for the regulator index, `manage-account/index`, and detail and decision pages "stay 960px".
- **Wording:** Claude drafts the feature flags wording because it is for prototyping only (user, 12 Nov 2026). It is listed in section 4 for the user to agree.
- **Still out of scope:** v3; removing or merging columns; the scrollable pane's accessible name.
- **Follow-up, 12 Nov 2026:**
  - The feature flags move from the v4 regulator index to the home page's Caseworking in CDP card (`app/views/index.njk`).
  - They use small checkboxes. The wording moves verbatim from section 4.
  - Saving returns to `/?tab=caseworking&section=cdp-migration` (user, 12 Nov 2026).
  - The card's Future iteration group stays, because it also covers components (user, 12 Nov 2026).

**First release, 11 Nov 2026 (done, kept as the record):**

- **Problem and trigger:** GOV.UK Frontend caps page content at 960px. On the v4 certificates Completed tab, columns on the right sit out of view in the scrollable pane: Assigned to for the admin user; Reason, Re-submission status and Assigned to for the basic user. Measured 10 Nov 2026 in the wide tables design options doc (`app/docs/cdp-across-journeys/design-options/wide-tables-design-options.html`), which recommends option C: a 1280px page on the v4 list pages. Trigger: the user asked to implement option C (11 Nov 2026).
- **Who:** Admin user (Rachel Adams) and basic user (Sarah Sheridan), compliance-schemes team, signed-in regulator's own nation (`app/views/v4/VERSION.md`).
- **User needs:** CWM-12, CWM-20 (to see and sort my work in one place), CWM-21 (to see what's assigned to me). Confirmed by the user, 11 Nov 2026.
- **Evidence:** wide tables design options doc, 10 Nov 2026: measurements, screen analytics (70% of screens 1366px or wider), GOV.UK Layout ("you can make it wider if your content requires it"), MoJ probation design system (recommends 1280px). Team decision 10 Nov 2026: scrolling for the basic user on 1280px screens is acceptable.
- **Outcomes:** On screens 1366px or wider, both users see every column of every v4 list without scrolling sideways. On 1280px screens the admin user sees every column; the basic user scrolls only for Assigned to.
- **Done looks like:** On the v4 list pages, at a 1366px viewport, no column header ends past the right edge of the scrollable pane for either persona; the header, service navigation, content and footer line up at 1280px; detail and action pages are unchanged at 960px.
- **In scope:**
  - v4 list pages: `certificates-of-compliance/admin-user/certificates`, `certificates-of-compliance/basic-user/certificates`, `registration/index`, `packaging-data/index`, `approved-persons/index` (user, 11 Nov 2026: every v4 list page)
  - The allocation screens reached from a list: `includes/allocation/assign-to-basic-user`, `assign-count`, `distribute-settings`, `distribute-review` (user, 11 Nov 2026: no width change mid-flow)
  - `manage-organisation/search-results` (user, 11 Nov 2026)
  - Defra header, service navigation, phase banner and footer widen with the page on those pages (user, 11 Nov 2026)
  - Running text on every v4 page, list or detail, sits in a two-thirds column, so it lines up with the summary list and goes full width on smaller screens. No custom line-length CSS (user, 11 Nov 2026, replacing the first 75-character cap)
  - The top summary list on registration, packaging data and organisation details detail pages moves into a two-thirds column, as on certificates (user, 11 Nov 2026)
- **Out of scope:**
  - Other differences between detail pages (summary cards vs plain sections, back link wording, language toggle): separate, later (user, 11 Nov 2026)
  - File download page and regulator index dashboard cards: one short line, and a card component
  - Detail and decision pages (certificate details, registration details, submission details, accept, cancel, query, grant, refuse and so on): stay 960px (design options doc recommendation)
  - Regulator index and `manage-account/index`: not list pages (user, 11 Nov 2026)
  - Removing or merging columns (option D): not needed, team decision 10 Nov 2026
  - The scrollable pane's accessible name: open question for the accessibility lead in the design doc
  - v3: independent of v4 (CLAUDE.md)
- **Constraints:** v4 only. The scrollable pane stays (WCAG 2.2 AA reflow at 400% zoom). Supported: Edge and Chrome, desktop and laptop, 1280 × 720 minimum (browser and device support page, 10 Nov 2026). Use GOV.UK Frontend's own width setting, inside the `.v4` SCSS wrapper.
- **Data:** None. Layout only; no records, fields or statuses change.
- **Decisions already made:** Option C recommended (design options doc, 10 Nov 2026). Basic user scrolling at 1280px acceptable (team, 10 Nov 2026). Every v4 list page, the allocation screens and organisation search results; chrome widens too; paragraphs capped at 75 characters (user, 11 Nov 2026). Built for the prototype to test, not signed off by the product manager (user, 11 Nov 2026).
- **Assumptions:** none left from section 1.

**Clarity:**

```
Goal and outcomes   0.9 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓ (need IDs to confirm)
Scope               0.8 / 0.7  ✓ (two pages marked Assumption)
Data and rules      0.9 / 0.7  ✓ layout only
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Admin user, certificates list, every tab, at 1366 | Every column header inside the pane, Assigned to visible | Brief done-looks-like; wide tables doc |
| S2 | Basic user, certificates, To action and Completed, at 1366 | Reason, Re-submission status and Assigned to visible | Brief outcomes |
| S3 | Basic user, Completed, at 1280 × 720 | Every column visible except Assigned to, which scrolls | Team decision 10 Nov 2026; wide tables doc |
| S4 | Admin user, every tab, at 1280 × 720 | Every column visible | Wide tables doc |
| S5 | Registration, packaging data (all three lanes) and approved people, both users, every tab | As S1 and S2 | `app/views/v4/VERSION.md` |
| S6 | Empty tab or lane | Empty state reads normally at 1280 | **Assumption** |
| S7 | Search results and no-results error on each list | Results table in its pane; error summary and inline error aligned with the heading | `v4/includes/allocation/search-panel.njk` |
| S8 | Admin user presses Assign with nothing selected | Redirects to the list at 1280 with the error summary | `v4/includes/allocation/list-messages.njk` |
| S9 | Success banner after assign, unassign or distribute | Banner reads normally at 1280 | **Assumption** |
| S10 | Allocation panel, future view (`?view=future`) | Two half columns balanced, panel pane keeps its scroll shadows | `allocation-panel--allocation-first.njk` |
| S11 | Header, service navigation with account menu, phase banner and footer on a list page | All line up with the content at 1280 | User, 11 Nov 2026 |
| S12 | List → detail → back | Detail page and its chrome at 960, list and its chrome at 1280; back link at each page's left edge | Brief out of scope |
| S13 | Detail and decision pages | Unchanged at 960 | Brief must not change |
| S18 | List → assign or distribute → back to list | 1280 throughout, forms keep their two-thirds column | User, 11 Nov 2026 |
| S19 | Manage organisation search results | 1280, table in its pane | User, 11 Nov 2026 |
| S20 | Running text on any v4 page (Power BI paragraph, tab descriptions, allocation panel, declaration, Regulation 43, inset and warning text, comments) | In a two-thirds column, aligned with the summary list | User, 11 Nov 2026 |
| S21 | Detail pages side by side (certificates, registration, packaging data, organisation details) | Top summary list two-thirds on all four | User, 11 Nov 2026 |
| S14 | Sort, change tab, switch lane, switch persona | Width stays the same on the same page | **Assumption** |
| S15 | 400% zoom (about 320px) | Pane scrolls, no page-level sideways scroll | WCAG 2.2 AA 1.4.10 |
| S16 | Screens 1280, 1366, 1440, 1920 | Chrome and content match; centred with equal margins at 1920 | Wide tables doc |
| S17 | v3 pages | Unchanged | CLAUDE.md, v3 and v4 independent |

**Revision scenarios, 12 Nov 2026** (S12 and S13 are replaced by R4 and R3):

| # | Scenario | Expected | Source |
|---|---|---|---|
| R1 | New session, flag never touched | Every v4 page 960, lists included; the flags area shows all three unchecked | User, 12 Nov 2026 |
| R2 | Admin user turns the 1280 flag on and saves | Back on the regulator index with the flag checked; the index and every page after it are 1280, chrome included | User, 12 Nov 2026 |
| R3 | Flag on: certificate, registration and packaging details, decision pages (accept, cancel, query, grant, refuse), manage account, regulator index | 1280; running text and summary lists stay in their two-thirds columns | User, 12 Nov 2026 |
| R4 | Flag on: list → detail → back | No width jump; back link at the same left edge | Replaces S12 |
| R5 | Flag on, then switch persona (`?persona=`) | Flag stays on | **Assumption**: flags are per session, not per persona |
| R6 | Turn flags off again and save | Every page back to 960; previous submissions and future view off | User, 12 Nov 2026 |
| R7 | Previous submissions flag on | Registration and packaging lists show the tree, as `?resubmissions=tree` does | `app/views/v4/VERSION.md` |
| R8 | Future allocation view flag on, then visit the regulator index again | Flag stays checked and the admin lists keep the panel | User, 12 Nov 2026; see the reset gotcha |
| R9 | A URL toggle (`?view=first-release`, `?resubmissions=column`) after saving flags | The URL wins, and the flags area shows the new state on the next visit | `allocation-layer.js` `futureView`, `cdp-migration.js` `resubmissionTree` |
| R10 | Basic user opens the regulator index | Sees the same flags area; the future view flag changes nothing on their lists (admin lists only) | **Assumption** |
| R11 | Save with nothing checked | All three off; no error (unchecking is a valid choice) | GOV.UK checkboxes pattern |
| R12 | 400% zoom with the flag on | No page-level sideways scroll | WCAG 2.2 AA 1.4.10 |

**Revision gotchas:**

- `GET /v4/regulator-index` deletes the future view on every visit (`app/routes/v4/cdp-migration.js:1639`), so a flag saved there would be undone the next time the index opens. The reset has to go. Afterwards, coming in through the index no longer starts from the first-release view.
- The per-page `{% set widePage = true %}` in 10 templates no longer decides anything, because flag off means 960 everywhere. Remove those lines so there is one switch.
- The Prototype Kit saves any `?key=value` in the session. The flag can also be turned on with `?a21-page-width=wide` without any extra code.

**Gotchas:**

- The header, service navigation and footer are rendered by `layouts/main.njk` with their own `govuk-width-container`, outside v4's content container. `containerClasses` alone widens only the content. Widening the chrome needs a class on `<body>`, scoped in `.v4 { }`.
- The width signal must come from each list page, not the shared `list-body.njk`, or detail pages would widen too.
- Use GOV.UK Frontend's `govuk-width-container` mixin with a width, not a bare `max-width`, or the side margins go wrong between 1280 and 1340px viewports.
- The footer users see is `macros/defra-internal/footer/template.njk`, not `v4/includes/footer.njk` (only shown when unbranded).
- Long paragraphs (the Power BI paragraph on registration, tab summaries, notices) will run past 75 characters a line, against the MoJ probation guidance.
- The width jumps between a list and its detail page on screens 1366px or wider.

**Questions for the team:**

- Allocation screens at 960 or 1280? 1280 (user, 11 Nov 2026).
- Organisation search results? 1280 (user, 11 Nov 2026).
- Line length past 75 characters? Cap paragraphs (user, 11 Nov 2026).
- User needs? CWM-12, CWM-20, CWM-21 (user, 11 Nov 2026).
- Is a width jump between list and detail acceptable? Deferred to the product manager: the prototype is for the team to test.
- Accessible name for the scrollable pane: deferred, open in the design doc for the accessibility lead.

## 3. Approach

- **Existing component or pattern to reuse:** GOV.UK Frontend's `govuk-width-container($width)` mixin; the v4 layout's page variables (`containerClasses` in `layouts/v4.njk`); `.cc-width-container--full` in `_v4.scss` as the precedent for a width modifier.
- **Reuse across journeys or keep isolated:** v4 only, one flag any v4 page can set.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Each wide page sets `{% set widePage = true %}`. `layouts/v4.njk` adds a body class, and one rule in `.v4 { }` widens every `govuk-width-container` (header, navigation, content, footer) to 1280 with the mixin, and caps paragraphs | Yes | Yes (user, 11 Nov 2026) |
| B | Routes pass `widePage: true` to each render call | No: touches 10 render calls across two route files for a template concern | |
| C | `layouts/v4.njk` matches the URL against a list of wide paths | No: a hidden list that drifts when pages move | |

**Revision, 12 Nov 2026:**

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| R-A | Session key `a21-page-width` (`wide` or unset). `layouts/v4.njk` reads `data['a21-page-width']` and adds `app-page--wide`; the existing SCSS rule is kept. Remove `widePage` from the 10 templates. The flags area is a `govukCheckboxes` form on the regulator index, posting to `POST /v4/feature-flags`, which writes the three session keys (`a21-page-width`, `a21-resubmission-view`, `a21-list-view`), strips `_unchecked` and redirects to `/v4/regulator-index` | Yes: one switch, reuses the existing toggle keys so URL toggles and the form agree | |
| R-B | As R-A, but the flags live on their own page linked from the index | No: one more page, and the user asked for the flags on the index | |
| R-C | Flags in the changelog modal or the prototype's `/manage-prototype` | No: the modal isn't on every persona's index, and the kit page is outside v4 | |

## 4. Content

First release: not needed, layout only.

**Revision, 12 Nov 2026:** feature flags area on the regulator index. Drafted by Claude for prototyping, with the user's leave (12 Nov 2026). **For the user to agree.**

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| `v4/regulator-index` | Legend (H2) | Feature flags | Claude draft, user leave 12 Nov 2026 |
| `v4/regulator-index` | Hint | Prototype only. Select all that apply. | Claude draft; "Select all that apply" is the project's checkbox hint (CLAUDE.md) |
| `v4/regulator-index` | Checkbox label | Every page 1280 pixels wide | Claude draft |
| `v4/regulator-index` | Checkbox hint | When off, every page is 960 pixels wide. | Claude draft |
| `v4/regulator-index` | Checkbox label | Previous submissions under each re-submission | Claude draft, from `VERSION.md` "Previous submissions in the lists" |
| `v4/regulator-index` | Checkbox hint | Registration and packaging data lists. Replaces the Submission type column. | Claude draft, from `VERSION.md` |
| `v4/regulator-index` | Checkbox label | Future allocation view | Claude draft, from `VERSION.md` "the future option" |
| `v4/regulator-index` | Checkbox hint | Admin user lists. Shows the allocation panel with Assign and Team workload. | Claude draft, from `VERSION.md` |
| `v4/regulator-index` | Button | Save feature flags | Claude draft |

**Wording to remove**

None.

**Content designer check:** Run on the table above when the user agrees the wording.

## 5. Plan

- **Pages and files that change:**
  - `app/views/layouts/v4.njk`: add the body class when `widePage` is set
  - `app/assets/sass/_v4.scss`: one block inside `.v4 { }`
  - Set `widePage` in: `v4/certificates-of-compliance/admin-user/certificates.njk`, `v4/certificates-of-compliance/basic-user/certificates.njk`, `v4/registration/index.njk`, `v4/packaging-data/index.njk`, `v4/approved-persons/index.njk`, `v4/manage-organisation/search-results.njk`, `v4/includes/allocation/assign-to-basic-user.njk`, `assign-count.njk`, `distribute-settings.njk`, `distribute-review.njk`
- **Must not change:** every other v4 page, all of v3, all wording, table columns, the scrollable pane, data and routes.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: only the 10 pages above, and only by the body class
  - Pages to open: the five lists for both users, organisation search results, one assign and one distribute screen, one detail page
  - Scenarios to walk: S1 to S20, column visibility measured in a browser at 1280, 1366 and 1920

**Revision plan, 12 Nov 2026:**

- **Pages and files that change:**
  - `app/views/layouts/v4.njk`: `wide` comes from `data['a21-page-width'] == 'wide'`, not `widePage`
  - Remove `{% set widePage = true %}` from the 10 templates listed above
  - `app/views/v4/regulator-index.njk`: the feature flags form below the list, in the same two-thirds column
  - `app/routes/v4/cdp-migration.js`: `POST /feature-flags` writes the three keys and redirects to `'/' + version + '/regulator-index'`. Remove the future view reset from `GET /regulator-index`
  - `app/assets/sass/_v4.scss`: update the comment only; the rule stays
  - `app/views/v4/VERSION.md`: one paragraph on the feature flags
- **Must not change:** v3; every other regulator index design option (`regulator-index--*.njk`); all wording except the section 4 table; the scrollable pane; data; the toggle URLs `?resubmissions=` and `?view=`.
- **How we check it:**
  - `npm test` passes
  - Snapshot compare: only `v4/regulator-index` changes in `<main>`; every other page's `<main>` stays the same
  - R1 to R12 walked in a browser at 1280, 1366 and 1920, flag off and on, for both users
  - Pages to open: regulator index, certificate details, registration details, one decision page and one list, with the flag on

## 6. Verification

**First release, 11 Nov 2026:**

- `npm test`: passes, 12 suites, 193 tests, 15 of 15 checks, all journey checks.
- Copy check: passes, no wording changed.
- Snapshot compare (pages changed vs expected): 1,118 pages, 0 changed. Expected: the snapshot keeps only `<main>`, and this change is a body class and CSS. It confirms no content changed on any page.
- Scenarios walked (Playwright, Chromium, 11 Nov 2026; viewport less 15px for a Windows scrollbar):
  - S1, S2, S5 at 1351 and 1905: no column header past the pane's right edge on any of the five lists, either user, every tab panel.
  - S3, S4 at 1265 (1280 screen): only the basic user's certificates Completed tab has Assigned to out of view, as agreed. Admin user: none.
  - S11, S16: header, content and footer line up at 30–1235 (1265), 36–1316 (1351), 313–1593 (1905).
  - S12, S13: registration details stays 960 (153–1113 at 1265), chrome included.
  - S15: at 320px no page-level sideways scroll on any page.
  - S18: assign-count, assign-to-basic-user, distribute-settings and distribute-review render with the wide class (registration and certificates).
  - S19: organisation search results wide.
  - S20: paragraphs capped (widest 1001px, a `govuk-body-l` at 75ch).
  - S6–S10, S14, S17: not walked one by one. Covered by the shared mechanism (one body class per page; no list template changed) and the snapshot showing `<main>` unchanged.
- Follow-up, 11 Nov 2026 (two-thirds text and summary lists):
  - Scan of 90 v4 URLs (56 paths), both users, 1351px: no running text wider than two-thirds except the file download line and the dashboard cards (out of scope).
  - Snapshot compare against the first commit: 90 pages changed, all on the paths edited; with the wrapper `div`s removed, 0 pages differ, so no wording or other markup changed.
  - `npm test` passes (193 tests, 15 of 15 checks, all journey checks); copy check passes.
- Commit: see git log.

**Revision, 12 Nov 2026 (feature flags):**

- `npm test`: passes, 12 suites, 193 tests, 15 of 15 checks, all journey checks.
- Snapshot compare (HEAD served from a temporary worktree against the working tree): 1,117 pages, 7 changed.
  - Expected: the 4 `v4/regulator-index` variants, which add the feature flags form and nothing else.
  - Not from this change: 3 v3 compliance-checking pages differ by "Uses sample data in this prototype.", because the worktree had no `.env`, so Companies House used sample data.
  - The page width is a body class, which the snapshot does not keep.
- Scenarios walked against the dev server, 12 Nov 2026:
  - R1: new session, no `app-page--wide` on the index or certificates list; the form shows three checkboxes, none checked.
  - R2, R3: saving the 1280 flag redirects to the index with it checked. The index, certificate details and the registration list have `app-page--wide`. At 1366, certificate details content and header are both 1280 wide (Playwright).
  - R5: switching to `?persona=basic-user` keeps the flag on.
  - R6, R11: saving with nothing checked turns all three off, with no error.
  - R7: with previous submissions on, the registration Completed tab loses the Submission type column (4 → 0).
  - R8: the future view stays on after visiting the index again; the admin certificates list shows Team workload.
  - R9: `?view=first-release` on a list unchecks the future view on the index.
  - R12: at 320px with the flag on, no page-level sideways scroll.
  - v3 regulator index has no wide class.
- Not walked: R4 (list → detail → back) and R10 (basic user's lists with the future view on). Both are covered by one body class from the session, and by `futureView` being used only on admin lists.

**Follow-up, 12 Nov 2026 (flags on the home page):**

- `npm test` passes: 193 tests, 15 of 15 checks, all journey checks.
- The home page renders one `govuk-checkboxes--small` form on the Caseworking in CDP card.
- The v4 regulator index no longer has the form.
- Saving the 1280 flag redirects to `/?tab=caseworking&section=cdp-migration` with it checked, and the v4 index is wide.
- Future iteration is still on the card.

**Follow-up, 12 Nov 2026 (confirmation):**

- The page must not jump when saving, and the button stays as it is (user, 12 Nov 2026). Saving posts in the background and a toast fixed to the top of the window reads "Feature flags updated" for 4 seconds. The page keeps its place. Without JavaScript the form posts and redirects to the card, as before.
- Wording: `Feature flags updated` (user, 12 Nov 2026, verbatim). The tick is `aria-hidden`. The toast is a `role="status"` live region, so screen readers announce it.
- The panel round the form: white with a grey border, 14px text and 18px checkboxes (user, 12 Nov 2026). The 44px touch target is unchanged.
- Checked in Playwright: after Save, the URL and scroll position are unchanged, the toast shows and then clears after 4 seconds, and the flag is still checked after a reload.

**Follow-up, 12 Nov 2026 (future view not a flag):**

- The Future allocation view checkbox is removed from the feature flags, because the card's Future iteration buttons open that view (user, 12 Nov 2026).
- `POST /v4/feature-flags` no longer writes `a21-list-view`.
- `GET /v4/regulator-index` resets the view again, so the First release Admin user button opens the first-release lists.
- Checked:
  - Two checkboxes on the card.
  - The Future iteration Admin user button opens the panel.
  - Saving the flags keeps the panel.
  - The First release Admin user button opens the lists without the panel.
  - The width flag stays on.
