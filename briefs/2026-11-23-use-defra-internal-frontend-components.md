---
title: Use the defra-internal-frontend package components
status: done
started: 2026-11-23
area: all versions (shared chrome, v3, v4)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Use the defra-internal-frontend package components

## 1. Context and goal

- **Problem and trigger:** The prototype keeps local copies of components that now also exist in the `defra-internal-frontend` package (`github:DEFRA/waste-regulator-components-fe`, installed 23 Nov 2026, commit `ca3e728`). The user asked to replace the local versions with the package ones (chat, 23 Nov 2026). The user built these components in the prototype. A front-end developer then built the package from them as the design system for production. The user wants the prototype kept in sync with it for consistency (user, chat, 23 Nov 2026).
- **Who:** The interaction designer who builds the prototype, and the front-end developer who owns the package (user, chat, 23 Nov 2026).
- **User needs:** [to confirm: this may have none, as it changes how pages are built and not what regulators see]
- **Evidence:**
  - Package contents: `node_modules/defra-internal-frontend/dist/wrc/` (read 23 Nov 2026).
  - Package setup guide: `docs/get-started/project-setup.md` in the package repo.
  - Local chrome: `app/views/macros/defra-internal/`, `app/assets/sass/_defra-internal.scss`, `app/views/layouts/main.njk`.
  - Earlier decision: shared design system plan, 22 Oct 2026 (`/docs/design-patterns/plans/shared-design-system`): v4 is the only consumer, v3 keeps its copies. Replaced for this package: it can change every version (user, chat, 23 Nov 2026).
- **Outcomes:** The prototype and the production service show the same components, because both take them from one package. A change to the package reaches the prototype by updating the pinned commit.
- **Done looks like:** No local copy remains of any package component: v3, v4 and the shared chrome call the package. Nothing that works today is lost or broken on the way (user, chat, 23 Nov 2026: "i want to make sure this isnt destructive or causes any major issues with what we currently have").
- **In scope:** Every package component, in every version (user, chat, 23 Nov 2026). See the assessment table.
- **Out of scope:** Changing any wording: the package's `t()` returns the prototype's current wording, character for character (user, 23 Nov 2026). Changing the package itself: the front-end developer owns it.
- **Constraints:**
  - Not destructive: no major issues with what exists today (user, 23 Nov 2026).
  - v3 and v4 are independent; never port changes between them (CLAUDE.md).
  - Content must not change. Several package components bring their own default wording or need a translation function.
  - The package is not a Prototype Kit plugin: it has no `govuk-prototype-kit.config.json`, so its macros are not global and its Sass is not picked up.
  - The package asks for Node 22 or later. The prototype runs on Node 20.19.5.
  - The package has no release tags. It is pinned to a commit.
- **Data:** Not needed: no records, fields or statuses change. The package's `wrcSubmissionStatusTag` covers CSoC statuses only (Pending, Accepted, Cancelled, Not submitted).
- **Decisions already made:**
  - Use all the package components (user, 23 Nov 2026).
  - The change can reach every version (user, 23 Nov 2026).
  - Where a package component behaves differently from the prototype (tabs, column sorting, heading caption position, search button), the package wins. The prototype changes to match, and the matching hard rules in CLAUDE.md are updated (user, 23 Nov 2026).
  - Wording for components that call `t()` comes from the prototype's current wording (user, 23 Nov 2026).
  - Package installed from GitHub, pinned to `ca3e728` (user, 23 Nov 2026, commit `50ced7b4`).
- **Assumptions:**
  - **Assumption:** the package was built from this prototype's v3 chrome and CSoC pages. Its templates carry this prototype's class names (`defra-internal-*`, `v3-search-panel`, `v3-compact-table`) and comments that point to `app/assets/sass/_defra-internal.scss`.

### Assessment: what the package has, and the local version of each

Counts are template files that use the local version, archive folders excluded.

| Package component | What it is | Local version | v3 files | v4 files | Shared files | Fit |
|---|---|---|---|---|---|---|
| `wrcHeader` | Defra top bar | `defraHeader` in `app/views/macros/defra-internal/header/` | 4 error pages, 3 branding examples | 0 | `layouts/main.njk`, `includes/defra-chrome/docs-header.njk` | Close. Params differ: local shows `organisation` on the right, package shows a `navigation` account menu |
| `wrcFooter` | Defra footer | `defraFooter` in `app/views/macros/defra-internal/footer/` | 1 branding example | 0 | `layouts/main.njk`, `includes/defra-chrome/docs-footer.njk` | Same markup. Package adds params for the labels |
| `wrcServiceHeader` | `govukServiceNavigation` in a wrapper, plus an English and Welsh language bar | Direct `govukServiceNavigation` calls, styled by `.defra-internal .govuk-service-navigation` | 4 | 0 | `layouts/main.njk`, `docs-header.njk` | Partial. The language bar needs `t()`, which the prototype does not have |
| Header, footer and service header Sass | 313 lines in three partials | `app/assets/sass/_defra-internal.scss`, 444 lines | n/a | n/a | n/a | Close. Package needs a `variables` file the consumer supplies; local has the same variable names |
| `wrcSearch` | MoJ search with a text button, in `v3-search-panel` | Hand-built `moj-search` forms; v4 uses `v4/includes/search-button.njk` | 28 | 7 | 0 | Differs: package has a text button, v4 has the icon button |
| `wrcSubnavigation` | MoJ sub navigation | `moj-sub-navigation` markup | 26 | 4 | 0 | Close. Package Sass repeats MoJ Frontend's own sub navigation styles |
| `wrcTabsList` | Tab list of links to separate pages | Manual `govuk-tabs__list`, and `v3/macros/coc-submissions-tabs` | 19 | 6 | 0 | Differs: prototype tabs render every panel on one page |
| `wrcSortingColumnHeader` | Column header that sorts by reloading the page | `moj-sortable-table`, sorts in the browser | 24 | 6 | 0 | Differs in behaviour |
| `pagination/template.njk` | Pagination. Include only, no macro | `govukPagination` or `govuk-pagination` markup | 7 | 0 | 0 | Needs `t()` |
| `wrcSubmissionStatusTag` | CSoC status tag | `govukTag` calls in `v3/includes/detail-status-block.njk` and `v4/includes/detail-status-block.njk`, and in list pages | to count | to count | 0 | Same colours. Needs `t()`. CSoC statuses only |
| `wrcStatusTag` | Green or red tag for a true or false value | `govukTag` calls for Compliant / Not compliant and Met / Not met in `detail-status-block.njk` | 1 | 1 | 0 | Close. Package shows "No data" as plain text, not hint text |
| `wrcHeading` | H1 with the caption below it | Captions sit above the H1 (CLAUDE.md hard rule) | n/a | n/a | n/a | Differs |
| `wrcOrganisationLink` | Link built from live service URL parts | None | 0 | 0 | 0 | No local version. Needs `localeUrl()` |
| `wrcCookieBanner`, `wrcGoogleAnalytics`, `wrcCsrfField` | Live service plumbing | None | 0 | 0 | 0 | Not used in the prototype |
| Sass only: `moj-scrollable-pane` | Table cells wrap | Same rule in `_v3.scss:64` and `_v4.scss:66` | 97 | 28 | 0 | Same |
| Sass only: `tab-panel` | `.v3-compact-table` at 16px; also sets every `.govuk-table tbody th` to normal weight | `.v3-compact-table` rules in `_v3.scss:114` | 45 | 0 | 0 | The `tbody th` rule is global and would change row headers in every table |
| Sass only: `notification-banner` | `wrc-notification-banner--cancelled` | None | 0 | 0 | 0 | No local version |
| Sass only: `button-group`, `cookie-banner`, `sorting-column-header` | Small global rules | None | 0 | 0 | 0 | No local version |
| Assets | Favicons and crest | Local favicon and crest | n/a | n/a | n/a | To compare |

**Clarity:**

```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.7 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.7 / 0.7  ✓
Done                0.7 / 0.7  ✓
```

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Package tabs: each tab is a link to its own page (`tabs-list/template.njk:5`). Today every panel is rendered and the tab is chosen by `?tab=`, a `#hash` and a session key. | Each tab is a real URL and the route renders only the current panel. `?tab=` keeps working for existing links. Back and Forward move between tabs. The `#hash` scroll code (`application.js:175-183`) and panel-hiding classes become dead code. | Decision (package wins); `v4/includes/allocation/submissions-tabs.njk:10-11,92,266`; `routes/v4/certificates-of-compliance.js:1827-1828,1965` |
| S2 | A tab label shows a count while the other panels are no longer rendered. | The route still supplies every tab's count. Counts equal the rows that tab would show and exclude other nations. | **Assumption**: follows from `tab.count` at `submissions-tabs.njk:94` |
| S3 | A bad or missing `?tab=`. | Falls back to the default tab. `validTab` already does this and is kept. | `routes/v4/certificates-of-compliance.js:221,1827` |
| S4 | A regulator ticks rows, then clicks another tab or a sort header. | The selection is lost with no warning. Today one form wraps all panels. See Q2. | Decision (package wins); `_table-cells.njk:96-101`; `application.js:194` |
| S5 | A bulk action (Assign, Unassign) after a tab or sort reload. | Acts only on rows in the current panel. The redirect returns to the same tab, sort and page, with the version in the path. | CLAUDE.md hard rule on POST redirects; `routes/v4/certificates-of-compliance.js:2517,2561` |
| S6 | Package sort header link is `baseUrl` + `&sort=col[dir]` (`sorting-column-header/template.njk:5`). | `baseUrl` already holds `?` and the tab, search term and page. Every list route reads `sort`, applies it, and passes `sort.column` and `sort.direction`. | Decision (package wins); package template line 5 |
| S7 | Default sort: v4 work tabs oldest first, Completed newest first, ties by organisation name A to Z. | With no `?sort=` the order is unchanged. A column click keeps the tie rule in both directions; the route does it, as `data-sort-tiebreak` is gone. Tests on `byKeyThenName` and `newestFirst` stay green. | `tests/routes/v4-sort.test.js:14-25`; memory v4-oldest-first |
| S8 | Sort is remembered per list and tab today (`data-sort-remember`, sessionStorage). | The URL holds the sort, so a reload keeps it. Leaving a tab and returning loses it unless the route stores it. See Q3. | `application.js:346-361`; `v4/registration/includes/submissions-tabs.njk:59` |
| S9 | Columns that do not sort, and the select-all checkbox header. | Use `sortable: false`. No column becomes sortable that is not sortable today. | `_table-cells.njk:117-133`; package line 2 |
| S10 | Multi-select and sortable on one table. | The prototype's own select-all JS still works. A header with a link and a checkbox stays keyboard-reachable. | `_table-cells.njk:92-113`; `application.js:194` |
| S11 | Client-side pagination (`data-paginate-rows`) is replaced by the package pagination include, with `&page=`. | The route slices the rows. Page links keep the tab, sort and search. A page past the end is clamped. Select-all covers every page today; after the swap it covers the page on screen. See Q2. | `application.js:382-430`, `application.js:191`; `pagination/template.njk:12-60` |
| S12 | "Download list (CSV)" posts the on-screen row order from the DOM. | The CSV follows the same `sort` as the URL and holds every row, not one page. The Excel export-all is untouched. | `application.js:513-549`; memory csv-current-state-then-history |
| S13 | Pages outside v3 and v4 that use client sort or paging (v2 tables, assessments pages, docs). | Depends on Q1. | Decision; `moj-sortable-table` in 39 files |
| S14 | `wrcSearch` has a text button. v4 uses the icon button. | v4 shows the text button on all 7 call sites. Hidden fields (tab, sort) go in `hiddenFields`. The `searchButtonType: "button"` hook, for searches that filter without submitting, is lost. See Q5. | Decision; `v4/includes/search-button.njk:8-13`; package `search/template.njk:14-48` |
| S15 | A search term, then a sort click, then a tab click. | Each link keeps the search term. Clearing a search returns to page 1. An empty result shows the page's existing empty text and no pagination. | **Assumption**: follows from S6 and S11; package pagination hides at one page (line 9) |
| S16 | `wrcHeading`: caption below the H1, fixed two-thirds column, `govuk-heading-xl`. | All captions move below the H1. The CLAUDE.md hard rule on caption position is updated in the same change. Pages with a long H1 or a different H1 size are checked. | Decision; package `heading/template.njk:3-9` |
| S17 | The package header takes `navigation` (an account menu), not `organisation`. The local header shows the regulator's organisation on the right. | The regulator's organisation does not disappear from v3 and v4. See Q4. Docs pages show no organisation. | `layouts/main.njk:53-54`; `macros/defra-internal/header/template.njk:43-44`; package `header/template.njk:53` |
| S18 | The package service header adds an English and Welsh language bar. | No language bar appears unless wanted. A missing `t()` does not cause a 500. | package `service-header/template.njk:16-29` |
| S19 | `t()` and `localeUrl()` are missing; a missing global throws at render. | Both are registered before any package template runs. `t` returns the prototype's current wording, character for character. An unknown key never shows as a key string. A unit test checks `t` against the current wording. | Decision (wording parity) |
| S20 | Pagination Previous, Next and the page ARIA labels. | `t()` returns what `govukPagination` shows today, character for character. A mismatch is a content change: stop and ask. | Decision; `pagination/template.njk:6,10,18,54` |
| S21 | `wrcSubmissionStatusTag` knows only Pending, Accepted, Cancelled, Not submitted. Any other status renders blue. | Used for CSoC only. Registration statuses stay on the local tag. v4 never passes "Not submitted". | `submission-status-tag/template.njk:1-11`; memory case-management-no-not-submitted; commit `fddbadf8` |
| S22 | Sass load: the package uses `@use "govuk-frontend"` and `@use "variables"`. | The stylesheet compiles. Local styles keep working. The `$govuk-font-family` re-assert at the top of `application.scss` still applies. Tested 23 Nov 2026: the Kit's compile cannot resolve `@use "govuk-frontend"` today. | `application.scss:20-32`; `node_modules/govuk-prototype-kit/lib/build.js:197-199` |
| S23 | Package `tab-panel` Sass sets `.govuk-table tbody th` to normal weight for every table. | Row headers outside `.v3-compact-table` do not change, or the change is agreed. Checked by snapshot. | package `tab-panel/_index.scss:6` |
| S24 | Package subnavigation Sass repeats MoJ's sub navigation styles. | The version's sub navigation looks the same after the swap. | package `subnavigation/_index.scss` |
| S25 | Pages outside v3 and v4 that wear the chrome: error pages, branding examples, the docs header and footer, the homepage, `/changes`, and about 72 static docs spliced by `docs-chrome.js`. | Docs keep the docs variant. v0 to v2 stay on GDS chrome. `regulator-index-gds` stays unbranded. A broken header call would break every doc at once, so docs are opened in the check. | `app/lib/branding.js:36-53`; `app/lib/docs-chrome.js:14,36,55` |
| S26 | Tests and snapshot. | `npm test` passes. Journey checks that click a tab or read a hidden panel are updated to follow the links, with the user's agreement, not loosened. Snapshot diffs are listed in the plan and nothing else changes. | `package.json:18-21`; `tests/routes/v4-sort.test.js` |

**Gotchas:**
- `&sort=` and `&page=` are appended with no check: a `baseUrl` with no `?` gives a broken link.
- v3 tabs inside `data-module="govuk-tabs"` lose the GOV.UK Tabs JavaScript.
- The CSV link takes its row order from the DOM. Under server paging it would export one page unless the link changes.
- A search `hiddenFields` value that is null is skipped, so an undefined tab or sort drops out of the next search silently.
- Registration statuses passed to the package status tag render blue with no error.
- `.govuk-table tbody th` changes tables on pages nobody is editing.
- The Kit only loads plugin settings from `node_modules/<package>/govuk-prototype-kit.config.json`. The package has none, so its templates and macros need another way in.
- v3 `main/` is canonical and its allocation is frozen.

**Complexity:** Three kinds of swap. Markup only (header, footer, service header, sub navigation, status tag, heading, search): about 100 files, low risk once `t()` and Sass work. Server-side (tabs, sorting, pagination): about 45 files across 8 routes, and the routes must hold state the browser holds today. Shared chrome outside v3 and v4: docs, error pages, branding examples, v0 to v2.

**Questions for the team:** [each answered, or marked deferred by the user, before the brief is agreed]
- Q1. Does "every version" include v0, v1, v2 and the archived v3 folders? **Answered (user, 23 Nov 2026):** shared chrome plus every live page in v3 and v4. v0, v1, v2 and archive folders keep their own tables, tabs and search.
- Q2. Is losing ticked checkboxes on a tab, sort or page change acceptable, and does "Select all" cover only the page on screen? **Answered (user, 23 Nov 2026):** accept the loss. Ticks clear on a tab, sort or page change, and select-all covers the page on screen.
- Q3. Is the sort for a list remembered when a regulator leaves and returns, as it is today? **Answered (user, 23 Nov 2026):** no. The URL holds the sort.
- Q4. Where does the regulator's organisation show, as the package header has no param for it? **Answered (user, 23 Nov 2026):** in the service navigation end slot, using the package's `regulatorContext`.
- Q5. Does the v4 search hook for filtering without submitting have to survive? **Answered (user, 23 Nov 2026):** no. Every search submits the page.

## 3. Approach

- **Existing component or pattern to reuse:** The package's own macros and Sass. Local wiring only where the Kit needs it: a way to load the package's templates, a `t()` and `localeUrl()` global, and the Sass `variables` the package expects (the values are already in `app/assets/sass/_defra-internal.scss:42-58`).
- **Reuse across journeys or keep isolated:** Reused everywhere: shared chrome, v3 and v4 (user, 23 Nov 2026).

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A. Staged, wiring first | Step 0: wire the package in and prove it on one page, with no other page changed. Step 1: chrome. Step 2: markup-only components (sub navigation, status tag, heading, search). Step 3: tabs, sorting and pagination, one list at a time, v4 before v3. Each step has its own snapshot compare, `npm test` run and commit. A local copy is deleted only after its step passes. | Yes | Yes (user, 23 Nov 2026) |
| B. One change | Every component swapped and every local copy deleted in one build and one commit. Shortest path, but a failure is hard to trace and to undo. | | |
| C. Package changes first | Ask the front-end developer for the changes listed below, then do A. Cleanest result, but waits on someone else. | | |

**To raise with the front-end developer, whichever option is chosen:**
- Add a `govuk-prototype-kit.config.json`, so the Kit loads the templates, macros and Sass as a plugin.
- `@use "govuk-frontend"` and `@use "variables"` do not resolve in the Kit's Sass compile.
- `tab-panel` sets `.govuk-table tbody th` to normal weight for every table.
- The package asks for Node 22; the prototype runs Node 20.
- No release tags, so the prototype pins a commit.

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

No wording is meant to change. The rows below are the values the local `t()` returns for each package key, each taken from what the prototype shows today. Wording a page passes in as a param (search labels, sub navigation `aria-label`s, tab labels, column labels, H1s and captions) is carried across verbatim and is not listed.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| CSoC lists and details, v3 and v4 | Status tag, `submissionStatus.pending` | Pending | Existing: `app/views/v4/includes/detail-status-block.njk:54` |
| CSoC lists and details, v3 and v4 | Status tag, `submissionStatus.accepted` | Accepted | Existing: `app/views/v4/includes/detail-status-block.njk:50` |
| CSoC lists and details, v3 and v4 | Status tag, `submissionStatus.cancelled` | Cancelled | Existing: `app/views/v4/includes/detail-status-block.njk:52` |
| CSoC lists and details, v3 only | Status tag, `submissionStatus.notSubmitted` | Not submitted | Existing: `app/views/v3/includes/detail-status-block.njk:43` |
| CSoC details, v3 and v4 | `wrcStatusTag` `trueText` and `falseText` for Regulation 43 | Compliant / Not compliant | Existing: `app/views/v4/includes/detail-status-block.njk:38,40` |
| CSoC details, v3 and v4 | `wrcStatusTag` `trueText` and `falseText` for the obligation | Met / Not met | Existing: `app/views/v4/includes/detail-status-block.njk:26,28` |
| CSoC details, v3 and v4 | `wrcStatusTag`, `statusTag.noData` | No data | Existing: `app/views/v4/includes/detail-status-block.njk:24` |
| Every search, v3 and v4 | Search button, `common.search` | Search | Existing: `app/views/v3/caseworking/data-comparison/find.njk:19`; in v4 the same word is visually hidden today, `app/views/v4/includes/search-button.njk:19`, and becomes visible |
| Paginated lists, v3 and v4 | `pagination.previous` | Previous | Existing: `app/assets/javascripts/application.js:452` |
| Paginated lists, v3 and v4 | `pagination.next` | Next | Existing: `app/assets/javascripts/application.js:477` |
| Paginated lists, v3 and v4 | `pagination.pageAriaLabel` | Page {page} | Existing: `app/assets/javascripts/application.js:467` |
| Paginated lists, v3 and v4 | `pagination.navAriaLabel` | Results pages | Existing: `app/assets/javascripts/application.js:396` |
| Every page with the service header | Language bar, `languageSwitcher.english` | English | Existing: `app/views/v4/includes/language-selector.njk:2` and `app/views/v3/includes/language-selector.njk:2` |
| Every page with the service header | Language bar, `languageSwitcher.welsh` | Cymraeg | Existing: `app/views/v4/includes/language-selector.njk:2` and `app/views/v3/includes/language-selector.njk:2` |
| Every page with the service header | Language bar `aria-label`, `languageSwitcher.label` | [Label] | Placeholder: no wording exists in the prototype. Stays a placeholder for now (user, 23 Nov 2026) |
| `v3/branding/examples/header.njk`, `header-with-navigation.njk` | Account menu item, name | Syed Raza | Existing: `app/views/v3/branding/examples/header-with-navigation.njk` before step 1 (commit `a49dfa09`, line 41). Moved from the navigation's end slot to the package header's `navigation` |
| `v3/branding/examples/header.njk`, `header-with-navigation.njk` | Account menu item, visually hidden prefix | Signed in as | Existing: same line. Moved with the name |
| `layouts/main.njk`, `v3/branding/examples/header-with-navigation.njk`, `service-navigation.njk` | Regulator at the end of the navigation band | Environment Agency | Existing: `app/views/layouts/main.njk` before step 1 (commit `a49dfa09`, line 54). Moved from the header's `organisation` param |
| `v4/explorations/organisation-view/organisation.njk` | Sub navigation `aria-label` | Secondary navigation region | Existing: the default of MoJ's macro the page used before, `node_modules/@ministryofjustice/frontend/moj/components/sub-navigation/template.njk:1`. Passed in so the label does not change |
| `v4/includes/allocation-cells.njk` | Column headings "Assigned to" and "Actioned by", and "status" after the noun | Actioned by | Existing: the same file before the pilot (commit `3eae1d21`, line 93). Moved into a variable so the heading can also be a sort link |

**Wording to remove**

Step 1 removes no wording from any page. The rows below are wording that leaves a local file because the package's own template now shows the same words.

| Page | Wording (exact) |
|---|---|
| `app/views/macros/defra-internal/footer/template.njk` (deleted) | Get help |
| `app/views/macros/defra-internal/footer/template.njk` (deleted) | Email: |
| `app/views/macros/defra-internal/footer/template.njk` (deleted) | Telephone: |
| `app/views/macros/defra-internal/footer/template.njk` (deleted) | Support links |
| `app/views/macros/defra-internal/footer/template.njk` (deleted) | All content is available under the |
| `app/views/macros/defra-internal/footer/template.njk` (deleted) | Open Government Licence v3.0 , except where otherwise stated |
| `app/views/v3/branding/examples/header-with-navigation.njk`, `service-navigation.njk` | Signed in as Syed Raza |
| v3 and v4 pages that include `language-selector.njk` | The `\|` separator between English and Cymraeg (`app/views/v4/includes/language-selector.njk:2`), removed in step 1: the package's language bar draws its own separator. |

**Content designer check:** Every row matches its cited file and line, character for character. The content designer's consistency findings (23 Nov 2026), for the user to decide:
1. Pagination Previous and Next: v3 lists that use `govukPagination` read "Previous page" and "Next page", with " page" visually hidden (`app/views/v3/caseworking/dashboard/includes/sub-nav-table.njk:133-134`). The table above has "Previous" and "Next". **Decided (user, 23 Nov 2026):** use "Previous" and "Next".
2. Pagination nav label: `govukPagination` lists use "Pagination" (`sub-nav-table.njk:132`). The table above has "Results pages". **Decided (user, 23 Nov 2026):** use "Results pages".
3. Empty state: "No data" holds in the CSoC status block. Other live pages use "Not applicable" (`app/views/v4/includes/allocation-cells.njk:134`) and "Not provided" (`app/views/v3/caseworking/manage-registration/allocation/includes/registration-details-body.njk:97`). **Decided (user, 23 Nov 2026):** "Not applicable" where the data is never shown, "No data" where it is not showing yet. "No data" stays for the status tag.
4. Status tags outside the four CSoC statuses: "Submitted late" (`app/views/v3/certificates-of-compliance/main/certificates--task-filters.njk:263`) and "Submitted" (`app/views/v3/certificates-of-compliance/exploration/notifications/certificate-details.njk:127,130`). The package tag would render these blue. **Decided (user, 23 Nov 2026):** ignore, it is v3.
5. "Not compliant" in the table above; "Non-compliant" at `app/views/v3/caseworking/dashboard/includes/progress-dashboard-sr-table.njk:27`. **Decided (user, 23 Nov 2026):** ignore, it is v3.

## 5. Plan

Option A: four steps, each with its own snapshot compare, `npm test` run and commit. A local copy is deleted only after its step passes. If a step needs a file not listed, stop and ask.

- **Pages and files that change:**
  - **Step 0, wiring. No existing page changes.**
    - Local wiring so the Kit finds the package's templates in `node_modules/defra-internal-frontend/dist` (how is proven in this step; if it cannot be done without changing the package, stop and ask).
    - `t()` and `localeUrl()` Nunjucks globals in a new `app/lib/` file, with a unit test that checks every row of the Content table.
    - The Sass `variables` the package expects, with the values from `app/assets/sass/_defra-internal.scss:42-58`, and the package Sass loaded from `app/assets/sass/application.scss`.
    - One new test page that renders each package component.
  - **Step 1, chrome.** `app/views/layouts/main.njk`, `app/views/includes/defra-chrome/docs-header.njk`, `docs-footer.njk`, the four `app/views/v3/error-pages/*.njk`, `app/views/v3/branding/examples/*.njk`, `app/assets/sass/_defra-internal.scss` (rules the package now owns are removed), `app/views/v3/includes/before-content.njk` and `app/views/v4/includes/before-content.njk` (language selector). Then delete `app/views/macros/defra-internal/header/` and `footer/`, and update its `README.md`.
  - **Step 2, markup-only components, live v3 and v4 pages.** Sub navigation (26 v3 files, 4 v4), CSoC status tags and true or false tags (`detail-status-block.njk` in v3 and v4, and list pages), heading (pages with an H1 and caption), search (28 v3 files, 7 v4). Then delete `app/views/v4/includes/search-button.njk`, the `.v3-search-panel` and `moj-scrollable-pane` rules the package now owns in `_v3.scss` and `_v4.scss`. Update the caption and search button hard rules in `CLAUDE.md` and `CLAUDE-REFERENCE.md`.
  - **Step 3, tabs, sorting and pagination, one list at a time, v4 before v3.** Tab includes and macros (19 v3 files, 6 v4), sortable tables (24 v3 files, 6 v4), paginated lists, and the routes under `app/routes/v4/` and `app/routes/v3/` that feed them. Then remove the client-side sort memory, pagination and tab hash code from `app/assets/javascripts/application.js`, and point the CSV download at the server sort. Update the tabs hard rule in `CLAUDE.md` and `CLAUDE-REFERENCE.md`.
- **Must not change:**
  - Any wording (checked by `scripts/check-copy.js` and the `t()` unit test).
  - v0, v1, v2 and every archive folder, except through the shared chrome.
  - Registration status tags: the package tag is for CSoC statuses only.
  - v4 never shows "Not submitted".
  - Default sort orders (`tests/routes/v4-sort.test.js`).
  - The Excel export-all.
  - Row headers in tables outside `.v3-compact-table`, unless the user agrees the change in step 0.
  - The package itself.
- **How we check it:**
  - `npm test` passes after every step. A journey check that clicks a tab or reads a hidden panel is changed only with the user's agreement.
  - Pages expected to change in the snapshot compare: step 0 none; step 1 every page with the Defra chrome (header and service navigation markup only); step 2 pages with sub navigation, CSoC status tags, a captioned H1 or a search; step 3 every tabbed, sorted or paginated list in v3 and v4.
  - Pages to open: the step 0 test page; one docs page, one error page and the homepage (step 1); the v4 and v3 CSoC list and a certificate detail (steps 2 and 3); v4 registration, packaging data and approved people lists (step 3).
  - Scenarios to walk: S19, S22, S23 in step 0. S17, S18, S25 in step 1. S14, S16, S20, S21, S24 in step 2. S1 to S13, S15 in step 3. S26 in every step.

Agreed by the user, 23 Nov 2026. Build started with step 0 only.

## 6. Verification

Filled in during the Verify step.

### Step 0, wiring (23 Nov 2026)

- **How the package is wired in:**
  - Templates: the Kit's loader accepts a template name that is a file path from the project root, so a page imports a macro with `{% from "node_modules/defra-internal-frontend/dist/wrc/components/<name>/macro.njk" import <macro> %}`. No plugin config is needed. This is the same `{% from %}` pattern the local `defraHeader` already uses.
  - Wording: `t()` and `localeUrl()` in `app/lib/defra-internal-frontend.js`, registered in `app/functions.js`.
  - Sass: `_govuk-frontend.scss` and `_variables.scss` at the project root, because the project root is the Kit's only Sass load path. The first forwards GOV.UK Frontend's settings, tools and helpers only, so no GOV.UK CSS is output twice. The package compiles to its own stylesheet, `/public/stylesheets/defra-internal-frontend.css` (18 KB), which only the test page links.
  - Test page: `/test/defra-internal-frontend`.
- `npm test`: passes, with 15 new checks in `tests/lib/defra-internal-frontend.test.js`.
- Copy check: passes.
- Snapshot compare (pages changed vs expected): `before-defra-internal-frontend` against `after-defra-internal-frontend-step0`: 1155 pages compared, 0 changed, 0 status changed, 0 new. Expected none. `/v4/historical-submissions` returns 500 in both when opened with no submission; it was like that before this work.
- Scenarios walked:
  - S19: passes. Every package component on the test page renders, with the prototype's wording, and an unknown key gives an empty string.
  - S22: passes. The stylesheet compiles in the running prototype and the page has no console or network errors.
  - S23: settled. The package's global `tbody th` rule makes table row headers normal weight. **Decided (user, 23 Nov 2026):** override it with the weight the prototype uses today. The override is in `app/assets/sass/defra-internal-frontend.scss`, and row headers on the test page are bold again.
- Not covered in step 0: `wrcCookieBanner`, `wrcGoogleAnalytics` and `wrcCsrfField`, which the prototype does not use. The cookie banner imports a template by a search path the Kit does not have.
- Commits: `fd53ca93`, `a49dfa09` (row header override).

### Step 1, chrome (23 Nov 2026)

- **What changed:**
  - `layouts/main.njk` calls `wrcHeader`, `wrcServiceHeader` and `wrcFooter`. The account menu (name and Sign out) is now in the top bar. The regulator's organisation is at the end of the navigation band. The package's language bar replaces the `language-selector.njk` include in v3 and v4.
  - The four v3 error pages, the docs header and footer, and the four branding examples call the package macros.
  - The local `header/` and `footer/` macros and the v3 and v4 `language-selector.njk` are deleted.
  - The package's header, service header and footer Sass is imported in `application.scss`, so the static docs get it too. The separate stylesheet from step 0 is gone. The row header override returns in step 2, with the package's table styles.
- **Differences from the plan, for the user to check:**
  - Docs pages (homepage, Notes and thinking, change log, static docs) call `govukServiceNavigation` inside the package's wrapper class, not `wrcServiceHeader`. `wrcServiceHeader` always shows the language bar, and the docs have no language bar today.
  - One local Sass rule stays in `_defra-internal.scss`: the green links for a service navigation called outside the package's service header. Producer view version 2 uses it. Without it, its links turned blue.
  - `/v3/branding/regulator-index-gds` uses the v3 `before-content.njk` with GOV.UK chrome, so it lost its language selector and has no language bar.
  - Sign out in the top bar is blue. It was green in the navigation band. This is the package's style.
  - The crest in the lock-up differs by a few pixels. This is the package's rendering.
- `npm test`: passes.
- Copy check: passes. No wording on any page changed; the Content section lists the wording that moved between files.
- Snapshot compare: `before-defra-internal-frontend` against `after-defra-internal-frontend-step1`: 1155 pages, 1 changed. That page is `/v4/historical-submissions`, which showed an error before and after; only its stack trace text differs. The snapshot covers `<main>` only, so the chrome was checked with screenshots.
- Screenshots, before and after, top and bottom of 18 pages: no page errors. Footers are pixel-identical on every page. Docs, homepage and error page headers differ only in the crest. v1 is unchanged. Producer view version 2 is unchanged.
- Scenarios walked:
  - S17: passes. The organisation shows at the end of the navigation band on v3 and v4.
  - S18: passes for v3 and v4, which show the language bar with "English" and "Cymraeg". Docs show no language bar.
  - S25: passes. Docs keep the docs variant, v0 to v2 stay on GOV.UK chrome, and a static doc renders with the chrome. `regulator-index-gds` stays unbranded but loses its language selector (see above).
- A macro imported once in `layouts/main.njk` reaches the layout's own blocks. Whether it reaches a child page's blocks is still not proven; step 2 tests it.
- Commit: `e85d6032`.
- Stale after this step: `/docs/design-patterns/requirements/defra-internal-components-build-guide` still describes the local macros.

### Step 2a, sub navigation (23 Nov 2026)

- **What changed:** the 11 templates that called MoJ's `mojSubNavigation` macro now call the package's `wrcSubnavigation` (4 in v4, 7 in v3). `wrcSubnavigation` is imported once in `layouts/main.njk`, which reaches every page and include. The package's sub navigation Sass is imported in `application.scss`.
- **Not changed, for the user to decide:** 19 v3 templates build the sub navigation by hand. 8 of them show a count badge inside a link, and `wrcSubnavigation` takes plain text only, so the badge would be lost. The other 11 have their own spacing or link classes, which the package fixes at one value, so their spacing would shift.
- `npm test`: passes.
- Copy check: passes.
- Snapshot compare: `after-defra-internal-frontend-step1` against `after-dif-step2a`: 89 of 1155 pages changed, all of them whitespace only. With whitespace ignored, 0 pages differ.
- Screenshots: the 18 pages match the step 1 screenshots pixel for pixel, apart from one line of text on the homepage that is outside the chrome. S24 passes: the sub navigation looks the same with the package's Sass loaded.
- Proven: a macro imported once in `layouts/main.njk` reaches child pages and includes.
- Commit: `3f95a52b`.

### Step 2b, status tags on the certificate detail pages (23 Nov 2026)

- **What changed:** `detail-status-block.njk` and `cancelled-submission-body.njk`, in v3 and v4, call `wrcSubmissionStatusTag` for the submission status and `wrcStatusTag` for Met / Not met and Compliant / Not compliant. Both are imported once in `layouts/main.njk`.
- **Kept as it is today:** the tags stay at their current size, by passing the package's `fontSize` param (its default is a smaller tag). "No data" stays in hint text, as the local markup: the package would show it as plain text.
- **Not changed, for the user to decide:** status tags in the v3 list pages. They carry a size class, extra wording ("Not met · 80%") or statuses the package does not know ("Submitted late", "Awaiting review"), and `wrcSubmissionStatusTag` has no param for any of these.
- `npm test`: passes.
- Copy check: passes.
- Snapshot compare: `after-dif-step2a` against `after-dif-step2b`: 133 of 1155 pages changed. The only difference outside whitespace is on 73 of them: the Pending tag gains the class `govuk-tag--blue`. GOV.UK Frontend 6 has no rule for that class and the default tag is already blue, so it looks the same. S21 passes: registration statuses are untouched, and v4 passes "Not submitted" only on the monitoring branch that existed before.
- Commit: `8d3ed19b`.

### Step 2c, search in v4 (23 Nov 2026)

- **Decisions (user, 23 Nov 2026):** search goes ahead, with its differences documented. Heading stays local for now, documented. Hand-built v3 sub navigation stays. v3 list status tags stay. A differences document, by component, with tables, is written at the end of the work.
- **What changed:** four v4 searches call the package's `wrcSearch`: `registration/index.njk`, `packaging-data/index.njk`, `approved-persons/index.njk` and the shared `includes/allocation/search-panel.njk` (the CSoC lists). `wrcSearch` is imported once in `layouts/main.njk`. The search rule in `CLAUDE.md` and `CLAUDE-REFERENCE.md` is updated.
- **What a regulator sees:** a green "Search" text button in place of the icon button. Nothing else.
- **Lost with the package search:** `spellcheck="false"` and `autocomplete="off"` on the input, which the package has no param for.
- **Not changed:**
  - `v4/explorations/regulator-index/dashboard.njk`: its search posts, and `wrcSearch` always uses GET.
  - `v4/includes/allocation/people-search.njk`: it filters a list on the page and has no form. `v4/includes/search-button.njk` stays for these two.
  - The 28 v3 searches, in line with the user's "leave v3" for the other components. **Assumption**, to confirm.
  - Heading (`wrcHeading`): left local, so the caption rule in `CLAUDE.md` is unchanged.
- `npm test`: passes.
- Copy check: passes.
- Snapshot compare: `after-dif-step2b` against `after-dif-step2c`: 28 of 1155 pages changed, all in v4, all in the search form: the package's wrapper `div`, the attribute order on the form, the text button, and no `spellcheck` or `autocomplete`. Hidden fields, input names, ids, labels and error messages are the same.
- Scenarios walked: S14 passes for the four converted searches (search term kept, hidden fields sent, the too-short error shown). 
- Commit: `7469ac83`.

### Differences document (23 Nov 2026)

- Written at `/docs/design-patterns/requirements/defra-internal-frontend-differences`: every difference between the package and the prototype, by component, in tables, with what the prototype did about each and a list to raise with the front-end developer. It covers steps 0 to 2 as built, and the step 3 components (tabs, sorting, pagination) as surveyed. Update it when step 3 is built.

### Step 2d, heading in v4 (23 Nov 2026)

- **Decision (user, 23 Nov 2026):** convert heading, and list it in the differences document. Also: document the lost search attributes.
- **What changed:** 9 v4 templates call the package's `wrcHeading`, imported once in `layouts/main.njk`. The package's heading Sass is imported. The caption rule in `CLAUDE.md` is updated. The differences document has the heading as built and a new "What was lost" section.
- **What a regulator sees:** the caption is below the H1 and smaller; a long heading wraps at two-thirds width; the two organisation view comparison H1s are bigger.
- **Not changed:** `v4/registration/cancel-registration.njk` (its H1 is the question's label), and the 62 v3 templates. **Assumption**, to confirm: v3 stays, as for the other components.
- `npm test`: passes.
- Copy check: passes.
- Snapshot compare: `after-dif-step2c` against `after-dif-step2d`: 91 of 1155 pages changed, all in v4. On 90 the only difference is the heading markup, with the same words (and, on the CSoC lists, the empty hidden field removed in step 2c's fix). The other is `/v4/historical-submissions`, the page that already errored.
- Commit: `3eae1d21`.

### Step 3 pilot, the v4 approved people list (23 Nov 2026)

- **Decision (user, 23 Nov 2026):** pilot tabs, sorting and pagination on the v4 approved people list only, so the behaviour can be seen before the other lists change.
- **What changed:**
  - `app/lib/v4/server-list.js` (new): reads `sort=column[direction]` and `page=N`, sorts the active tab, returns one page of 20 rows. 7 unit tests in `tests/lib/v4-server-list.test.js`.
  - The approved people route in `app/routes/v4/cdp-migration.js` calls it for the active tab.
  - `v4/approved-persons/includes/applications-tabs.njk` renders one panel, with the package's `wrcTabsList`, `wrcSortingColumnHeader` and pagination include. MoJ's sortable table, the browser paging and the tab hash script are gone from this list.
  - `v4/includes/allocation-cells.njk`: `headTrail` takes an optional `sort`. Without it, the registration and packaging data lists get the same headings as before.
  - The package's sorting column header Sass is imported. The tabs rule in `CLAUDE.md` names the exception.
- **Walked in a browser** (S1, S3, S4, S5, S6, S7, S9, S10, S11): tabs are links and Back returns to the tab, sort and page; a bad tab opens the default tab; a column click sorts A to Z, a second click reverses it; the default order and its arrow are unchanged; ties go A to Z by name (unit test); page 2 shows the remaining rows; a page past the end opens a real page; select all ticks the rows on screen; Assign to me returns to the same tab. No console errors.
- **Limits of the pilot:**
  - After an assign or unassign, the list opens on the same tab at its default sort and page 1. S5 expected the sort and page to be kept.
  - A tab change or a search drops the sort.
  - S12 (CSV) is not covered: this list has no download.
  - S2: the tab counts come from the route for every tab, as before.
- `npm test`: passes.
- Copy check: passes.
- Snapshot compare: `after-dif-step2d` against `after-dif-step3-pilot`: 5 pages changed, all the approved people list or pages that redirect to it. 27 new pages are the tab and sort links the crawler now follows; 29 pages are no longer reached from the first page of the default tab, because their rows are on another tab or page.
- The other three v4 lists and all v3 lists are not converted.
- Commit: `a0aec65a`.

### Step 3, the other v4 lists: registration, packaging data, CSoC (23 Nov 2026)

- **Decision (user, 23 Nov 2026):** convert the other three v4 lists the same way.
- **What changed:**
  - `app/routes/v4/cdp-migration.js`: one helper, `serverTab`, sorts and pages the active tab for registration, packaging data and approved people. Each list has its own column map (`REG_SORT_COLUMNS`, `PD_SORT_COLUMNS`, `AP_SORT_COLUMNS`), from the values the table's `data-sort-value` attributes held. The approved people "Application type" sort key is now `type`, shared with the other lists' "Submission type".
  - The registration and packaging data reports (`export-all`) follow the sort on screen: the "Download report (CSV)" link carries `sort=`, and the route sorts the file with it. With no sort, the file keeps its order, newest first.
  - `app/lib/v4/server-list.js`: `sortBy` for the reports; numbers compare as numbers ("85" before "100"), as the browser did; column keys can hold a hyphen (`assigned-to`). 1 new unit test.
  - `app/lib/v4/allocation-list-view.js`: `sortAndPageTab` for the CSoC lists. It sorts on the sort values the column config already declares, so every column the browser could sort is sortable on the server.
  - `app/routes/v4/certificates-of-compliance.js`: both CSoC routes call it. The basic user's "To action" and "Completed" are now `?tab=to-action` and `?tab=completed`.
  - Templates: `v4/registration/includes/submissions-tabs.njk`, `v4/packaging-data/includes/submissions-tabs.njk`, `v4/includes/allocation/submissions-tabs.njk` and `_table-cells.njk` (CSoC) render one panel with the package's tabs, sort headers and pagination. New `v4/includes/allocation/tabs-list.njk` holds the tab links for the three cdp-migration lists. MoJ's sortable table, the browser paging, the remembered sort and the tab hash script are gone from all four v4 lists. `application.js` keeps them for v3.
  - `CLAUDE.md`, `CLAUDE-REFERENCE.md` and the differences document describe the four lists.
- **Walked in a browser** (registration, packaging data, CSoC admin user, CSoC basic user): the active tab and the default arrow are right (work tabs oldest first, Completed newest first); a column click sorts A to Z; Next opens page 2 with the sort kept; select all ticks the rows on screen; a tab click opens that tab; Assign to me returns to the same tab with the success banner. The CSoC Cancelled tab flag works: the Assigned tab's two tables follow the sort and are not paged; the Cancelled tab still sorts in the browser. A sorted report matches the sort. No console errors.
- **Search kept (route checker finding):** the tab, sort and page links carry the search term (`reg-search`, or `mvp-coc-search` on CSoC), so a search stays on screen when the reader changes tab, sorts or pages. This applies to the approved people list too.
- **Limits:** as the pilot, plus: with the Cancelled tab flag on, the Assigned tab's two tables show every row; the CSoC Excel report keeps its own order.
- `npm test`: passes (270 tests, data and journey checks).
- Copy check: passes. No wording added, changed or removed.
- Snapshot compare: `before-v4-lists` against `after-v4-lists`: 27 pages changed, all four v4 lists or the action and detail pages that open a list when they get no reference. 11 pages (CSoC cancelled submissions, linked from hidden tabs before) are no longer reached from the first page of the default tab.
- Commit: `20ae1e16`.

### Close (23 Nov 2026)

- **Decision (user, 23 Nov 2026):** close the brief at v4.
- **Done:** chrome (all versions), sub navigation, status tags, search and heading in v4, and tabs, sorting and pagination on the four v4 lists.
- **Not done, left as they are:**
  - v3 lists keep MoJ's sortable table, browser paging and tabs. `application.js` keeps that code for them.
  - The 28 v3 searches and the 62 v3 headings with a caption.
  - The v4 searches that post (regulator index dashboard) or have no form (people search).
- **Open:** the language bar's `[Label]` placeholder needs wording. The build guide at `/docs/design-patterns/requirements/defra-internal-components-build-guide` is out of date.
