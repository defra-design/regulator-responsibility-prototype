---
title: Find the code and words behind each v4 page
status: done
started: 2026-12-07
area: v4 includes and macros, words files, /content view
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Find the code and words behind each v4 page

## 1. Context and goal

- **Problem and trigger:** The user could not find where the words for the declaration and the recycling obligations on the CSoC details page live (7 Dec 2026). Includes are named after code parts (`detail-body`, `detail-materials`, `list-body`), not what they show, and area-only includes sit in the shared `app/views/v4/includes/` and `v4/macros/` folders, so the folder does not say which part of the prototype they belong to. Follows the words-files trial (`briefs/2026-11-17-content-doc-into-prototype.md`).
- **Who:** Content designers editing words files; designers and developers working in the prototype code. Not a regulator-facing change.
- **User needs:** None: internal team tooling. **Assumption**
- **Evidence:** User, 7 Dec 2026 (chat). Read-only map of v4 includes, 7 Dec 2026: of 34 include and macro templates in `v4/includes/` and `v4/macros/`, 16 are used by certificates of compliance (CSoC) only (`detail-*` ×5, `cancelled-submission-body`, the `allocation/` list set `list-body`, `search-panel`, `sub-nav`, `submissions-tabs`, `_table-cells`, the 3 `coc-*` macros); 1 by historical submissions only (`macros/submission-history`); 9 by more than one area. `approved-persons/includes/` and `certificates-of-compliance/includes/` already exist as area folders.
- **Outcomes:** Someone looking at a page can tell from the folder and file names which files make it and hold its words, without reading code. A content designer can get from a page to its words in one click.
- **Done looks like:** Every v4 include or macro used only by CSoC sits in the CSoC folder; every name says what it shows; every CSoC page links to its words; `/content` labels each table by page section, in page order. Snapshot compare shows no page changed.
- **In scope:** certificates of compliance (CSoC) only, as the first area (user, 7 Dec 2026: "csoc first then others", "just work on csoc for now"). (a) Move the v4 includes and macros only CSoC uses into `app/views/v4/certificates-of-compliance/` (`includes/`, `macros/`); (b) rename them to say what part of which page they show; their words files move and rename with them; every reference updated (templates, `app/routes/v4/certificates-of-compliance.js`, `app/lib/v4`, `pageContent()` and `load()` paths, tests, `VERSION.md`, `CLAUDE-REFERENCE.md`); (c) a "Words on this page" link on CSoC pages; (d) `/content` tables labelled by page section and in page order.
- **Out of scope:** registration, packaging data, approved people, historical submissions, manage organisation and explorations (later, one area at a time: user, 7 Dec 2026); v3 (kept as a record); page URLs (unchanged, so no `historicalPaths` entry); what any page shows (except the new link); historical records (done briefs, change records, assessment evidence) keep the paths they were written with.
- **Shared files:** includes used by more than one area stay in `app/views/v4/includes/`, with names that say clearly what they show (user, 7 Dec 2026: "shared stay in v4/includes just labelled clearly").
- **Constraints:** v4 only. Another session has an open brief on v4 approved people (`briefs/2026-12-07-approved-people-three-pages.md`) that plans changes in `approved-persons/includes/` and uses the shared allocation includes. Shared working tree: one commit, staged and committed in one command.
- **Data:** Not applicable: no data or state changes.
- **Decisions already made:** CSoC first, then the other areas; shared includes stay in `v4/includes/` with clear names (user, 7 Dec 2026). Words live in a `.content.md` file beside each template (user, 4 Dec 2026). `/content/<page path>` shows a page's words (user, 4 Dec 2026). Add a "Words on this page" link, section labels and page order (user, 7 Dec 2026).
- **Assumptions:** none left: v4 only follows from CLAUDE.md (v3 is a record).

**Clarity:** Goal and outcomes 0.8 ✓ · Users and evidence 0.7 ✓ · Scope 0.8 ✓ · Data and rules 0.8 ✓ · Done 0.7 ✓ (7 Dec 2026).

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | `detail-body` builds its parts' paths as `version + "/includes/detail-…"` (`detail-body.njk:141,192,204,237,258`); `cancelled-submission-body.njk:127` the same for `detail-materials`. | After the move they name the new folder. A search for `v4/includes/detail-` does not find them, and most sit in `{% if %}` branches, so a miss breaks only when that branch runs. | Code |
| S2 | Includes named in variables: `aboveTabsInclude` (`admin-user/certificates.njk:28`, `basic-user/certificates.njk:27`), `allocationPanelInclude` (`admin-user/certificates.njk:34`), `extraTabs[].include` (`:37`), rendered in `submissions-tabs.njk:250,286` and `list-body.njk:70`. | Each value follows its file. `report-download.njk:6` and `cancelled-tab-panel.njk:9` change their macro paths. | Code |
| S3 | The route reads words with `pageContent.load('v4/includes/detail-body')` (`routes/v4/certificates-of-compliance.js:814`). | Points at the moved file; the key test catches a wrong name. | Code; `tests/lib/page-content.test.js:15` |
| S4 | Each moved template reads its own words with `pageContent("v4/includes/…")` or `"v4/macros/…/template"`; `submissions-tabs.njk:69` reads `list-body`'s words. | Every string follows its file; words files keep the `<template>.content.md` pairing; `macro.njk` and `template.njk` move as a pair. | Code |
| S5 | `npm test` does not check `{% include %}`, `{% from %}`, `res.render` or variable paths. | A check that every quoted `v4/….njk` path in `app/views/v4` exists, so a broken include fails the tests. **Assumption** | Code (`page-content.test.js:11-15`) |
| S6 | States where a missed path fails only when opened: assign and search errors; the Cancelled tab; `?view=future`; statement against certificate; the cancelled submission page; Accepted against Pending details; a case held by someone else; previous years; the report download. | Each walked on both users and compared with before. The snapshot opens each page once by GET, so it misses the errors, the Cancelled tab and `?view=future`. | Code (`snapshot-v3.js:36-51`) |
| S7 | `coc-previous-years` is also imported by `explorations/organisation-view/includes/section-certificates.njk:3`. | It is not CSoC-only. See question 2. | Code |
| S8 | `assign-count`, `distribute-settings`, `distribute-review` are rendered by `app/lib/v4/allocation-layer.js:777,797,846,917`; `assign-to-basic-user` by `routes/v4/explorations/organisation-view.js:401,414`; `people-search` is included by two of them. | Not "unused": they stay in `v4/includes/allocation/`. | Code |
| S9 | `list-body`, `search-panel`, `sub-nav`, `submissions-tabs`, `_table-cells` sit in `includes/allocation/` but are the CSoC list; `VERSION.md:59,243` describe that folder. | They move to the CSoC folder named for the list; `VERSION.md` rewritten; `allocation/` keeps only the shared pieces. | Code; `VERSION.md` |
| S10 | `registration/includes/submissions-tabs.njk`, `packaging-data/includes/submissions-tabs.njk` exist; the CSoC folder already has `report-download`, `cancelled-tab-panel`, `email-preview`. | New CSoC names say the page and the part, follow the existing CSoC names, and do not repeat another area's name. **Assumption** on the naming rule | Code |
| S11 | `/content` reach reads quoted paths in template text (`content-view.js:25-29`), comments included. | After the move each words file lists the same pages as before. | Code |
| S12 | `content-view.js:44` and `snapshot-v3.js:43` treat anything outside an `includes` or `macros` folder as a page. | Moved files go in folders named exactly `includes` and `macros`. | Code |
| S13 | Most CSoC words are shared by the admin and basic pages, so "Words used only on this page" is often empty. | Section labels are how a designer finds the declaration or recycling obligations words. **Assumption** | Brief section 1; `content-view.njk:36-56` |
| S14 | `/content` order today is the order words files load, not page order. | Order and labels come from a stated source, checked against each page. See question 1. **Assumption** | Code (`page-content.js:49-52`) |
| S15 | `/content` shows only the words loaded in the state shown (a banner, error, Cancelled tab or future panel needs that state). | The link keeps the page's query string, so `/content` shows the same state. **Assumption** | Code (`content-view.js:93-107`) |
| S16 | The link goes in `layouts/v4.njk`'s footer strip beside "View page changes" and "View requirements" (`v4.njk:43-49`), which every v4 page shares. | Shown on CSoC pages only, pointing at `/content` + the request path and query; not on `/content` itself. **Assumption** on placement | Code |
| S17 | A page shown after a POST (assign error, cancel validation error). | The link is not shown on a POST render, since `/content` would GET a different page. **Assumption** | Code (`content-view.js:95`) |
| S18 | A page with no words file. | `/content` says "This page does not have a words file yet." | `content-view.njk:34` |
| S19 | The link text and section labels are new wording. | Listed in the Content table; a pure move of a words file passes the copy check; moves and word changes kept apart. | CLAUDE.md; `check-copy.js:110` |
| S20 | Comments in `admin-user/certificate-details.content.md:3`, `basic-user/certificate-details.content.md:4`, `cancelled-submission.content.md:3` name `v4/includes/detail-body.njk`. | Updated to the new path. | Code |
| S21 | Live docs naming the paths: `VERSION.md:58-61,189,243`, `CLAUDE-REFERENCE.md:746`, comments in `app/lib/v4/allocation-*.js` and `routes/v4/certificates-of-compliance.js:29`, `_assessments.json` feature `paths`, `_pattern-submissions-list.html:119-120`, scenario catalogue `source` strings. | Updated (CLAUDE.md: update every reference on a move). Briefs, change records and `changelog.json` keep old paths. | CLAUDE.md |
| S22 | `detail-submission-history.njk` is listed under the `v4-submission-history` feature (`_assessments.json:145`). | Its `paths` entry follows the move. | Code |
| S23 | The approved people brief uses shared `tabs-list`, `allocation-cells`, `allocation-panel`, `holder-message`, `activity` by path. | Moving CSoC-only files does not touch it; renaming shared files does. See question 3. | Both briefs |
| S24 | Snapshot compare. | Only the new link differs on CSoC pages; anything else is a broken move. | Brief section 1 |
| S25 | `scripts/data-states/csoc.js:122-126` reads v3's `detail-body`. | Not touched (v3 is a record). | CLAUDE.md |

**Complexity:** a rename-and-move of about 14 templates, 12 words files and about 40 path strings, for 10 CSoC pages. The risk is paths not written out in full (S1, S2, S8), which `npm test` and the snapshot do not reach (S5, S6).

**Gotchas:**
- A find-and-replace misses `version + "/includes/…"`, `d.version + '/includes/allocation/…'` and include names held in variables.
- Renaming `list-body` without `submissions-tabs` breaks at render (S4).
- Folders must be named exactly `includes` or `macros` (S12).
- Moving files out of `v4/includes/allocation` changes which assessment goes stale: `v4-allocation` lists that folder (`_assessments.json:8`).
- Shared working tree: stage and commit in one command.

**Questions for the team:**
1. Where does each `/content` table's section label and order come from? (S14) **Answered:** a `section:` line in each words file (user, 7 Dec 2026). Order is worked out from where each file's words first appear on the rendered page, so nothing extra to keep up.
2. `coc-previous-years` is used by an exploration too: keep it shared, or move it? (S7) **Answered:** keep it shared (user, 7 Dec 2026). It is not renamed in this brief, because renaming it means changing the exploration's import, which is out of scope.
3. Rename the shared includes now, or when each area moves? (S23) **Answered:** later, area by area (user, 7 Dec 2026). This brief moves and renames CSoC-only files; shared ones keep their names and get only a `section:` line.
- Answered: the link is on CSoC pages only (user, 7 Dec 2026: "just work on csoc for now").

## 3. Approach

- **Existing component or pattern to reuse:** the CSoC area folder `app/views/v4/certificates-of-compliance/includes/` (already holds 3 includes); the `/content` view and `pageContent()` from the words-files brief; the v4 layout's footer strip for the link.
- **Reuse across journeys or keep isolated:** CSoC only. Shared includes stay where they are, with their names.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | One flat `includes/` folder; each name starts with the page it serves (`details-…`, `list-…`, `cancelled-submission-…`) | Yes | Yes (user, 7 Dec 2026) |
| B | A subfolder per page (`includes/details/…`, `includes/list/…`) | | |

**Moves and renames** (each `.njk` and its `.content.md`; `macro.njk` and `template.njk` move together):

| From | To |
|---|---|
| `v4/includes/detail-body` | `v4/certificates-of-compliance/includes/details-content` |
| `v4/includes/detail-status-block` | `v4/certificates-of-compliance/includes/details-status-and-organisation` |
| `v4/includes/detail-materials` | `v4/certificates-of-compliance/includes/details-recycling-obligations` |
| `v4/includes/detail-submission-history` | `v4/certificates-of-compliance/includes/details-submission-history` |
| `v4/includes/detail-action-buttons` | `v4/certificates-of-compliance/includes/details-accept-and-cancel-buttons` |
| `v4/includes/cancelled-submission-body` | `v4/certificates-of-compliance/includes/cancelled-submission-content` |
| `v4/includes/allocation/list-body` | `v4/certificates-of-compliance/includes/list-content` |
| `v4/includes/allocation/search-panel` | `v4/certificates-of-compliance/includes/list-search` |
| `v4/includes/allocation/sub-nav` | `v4/certificates-of-compliance/includes/list-producer-type-nav` |
| `v4/includes/allocation/submissions-tabs` | `v4/certificates-of-compliance/includes/list-tabs` |
| `v4/includes/allocation/_table-cells` | `v4/certificates-of-compliance/includes/list-table-cells` |
| `v4/certificates-of-compliance/includes/cancelled-tab-panel` | `v4/certificates-of-compliance/includes/list-cancelled-tab` |
| `v4/certificates-of-compliance/includes/report-download` | `v4/certificates-of-compliance/includes/list-report-download` |
| `v4/certificates-of-compliance/includes/email-preview` | `v4/certificates-of-compliance/includes/cancel-email-preview` |
| `v4/macros/coc-cancelled-panel/` | `v4/certificates-of-compliance/macros/list-cancelled-table/` |
| `v4/macros/coc-report-download/` | `v4/certificates-of-compliance/macros/list-report-download-button/` |

Kept where they are, names unchanged: `v4/macros/coc-previous-years/` (also used by an exploration) and the shared `v4/includes/allocation/` files (`holder-message`, `activity`, `list-messages`, `assign-error-text`, `allocation-panel--allocation-first`, `tabs-list`, and the assign and distribute screens the routes render).

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Every CSoC page (GET only) | Footer link to `/content` + the page's address | Words on this page | Existing: `app/views/content-view.njk:27` |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/admin-user/certificates.content.md`) | Page title, deadline notice and tabs | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/basic-user/certificates.content.md`) | Page title, deadline notice and tabs | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/admin-user/certificate-details.content.md`) | Page title and back link | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/basic-user/certificate-details.content.md`) | Page title and back link | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/accept-certificate.content.md`) | Accept question, buttons and error | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/cancel-certificate.content.md`) | Cancel reasons, button and error | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/cancel-certificate-check.content.md`) | Confirm and send cancellation email page | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/cancel-certificate-email-preview.content.md`) | Cancellation email | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/email-cancelled.content.md`) | Cancellation email sent | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/cancelled-submission.content.md`) | Page title and back link | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/producer-certificate.content.md`) | Producer view of certificate or statement | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/includes/cancel-email-preview.content.md`) | Email from, to and subject | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/includes/details-content.content.md`) | Banners, errors, caption, Regulation 43, declaration and activity | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/includes/details-status-and-organisation.content.md`) | Status and organisation details | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/includes/details-recycling-obligations.content.md`) | Recycling obligations tables | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/includes/details-submission-history.content.md`) | Submission history table | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/includes/details-accept-and-cancel-buttons.content.md`) | Accept and cancel buttons | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/includes/cancelled-submission-content.content.md`) | Caption, inset text, status, organisation details, declaration and recycling obligations | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/includes/list-content.content.md`) | All submissions heading and bulk action buttons | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/includes/list-search.content.md`) | Search results and clear search link | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/includes/list-tabs.content.md`) | Tab contents, selected submissions and download | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/includes/list-table-cells.content.md`) | Table cells and select boxes | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/macros/list-cancelled-table/template.content.md`) | Cancelled tab count, download link and table | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/certificates-of-compliance/macros/list-report-download-button/template.content.md`) | Download report button | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/macros/coc-previous-years/template.content.md`) | Previous years table | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/includes/allocation/activity.content.md`) | Activity section: add note form and activity table | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/includes/allocation/allocation-panel--allocation-first.content.md`) | Allocation panel and team workload | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/includes/allocation/assign-error-text.content.md`) | Assign and unassign errors | Claude draft for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/includes/allocation/holder-message.content.md`) | Messages about who can action the case | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |
| `/content` view | Section label (`section:` in `v4/includes/allocation/list-messages.content.md`) | Banners after assigning or unassigning, and error title | Content designer suggestion, chosen by the user, 7 Dec 2026 for the /content tool, approved (user, 7 Dec 2026) |

No other wording changes. Moved words files move character for character; their comment lines that name old paths are updated (comments are not shown on any page).

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | |

**Content designer check** (7 Dec 2026). The user chose the content designer's suggestions (user, 7 Dec 2026: "go with content designer reocmendations then"); the labels above use them.

| Label | Issue | Content designer's suggestion |
|---|---|---|
| Page title, deadline notice and tab descriptions | Vague; file holds tab labels, summaries and empty states | Page title, deadline notice and tabs |
| Page title, deadline notice and your tasks | Does not match the admin list label | Page title, deadline notice and tabs |
| Accept question | Leaves out the options, button and error | Accept question, buttons and error |
| Cancel reason question | Leaves out the reasons, hints, button and error | Cancel reasons, button and error |
| Check before you cancel | The page heading is "Confirm and send cancellation email" | Confirm and send cancellation email page |
| Certificate or statement | Does not say it is the producer's view | Producer view of certificate or statement |
| Banners, caption, declaration, headings and activity | "Headings" vague; leaves out errors and Regulation 43 | Banners, errors, caption, Regulation 43, declaration and activity |
| Recycling obligations table | Two tables (obligations and glass) | Recycling obligations tables |
| Caption, status, organisation details and declaration | Leaves out inset text and the recycling obligations heading | Caption, inset text, status, organisation details, declaration and recycling obligations |
| Assign, unassign and assign to me buttons | Leaves out the "All submissions" heading | All submissions heading and bulk action buttons |
| Search and search results | Repeats "search"; leaves out the clear search link | Search results and clear search link |
| Tab contents, selection and download | "Selection" abstract | Tab contents, selected submissions and download |
| Cancelled tab table | Leaves out the count and download link | Cancelled tab count, download link and table |
| Activity timeline | The file's heading is "Submission history": an add-note form and activity table | Activity section: add note form and activity table |
| Message when someone else holds the case | Leaves out the unassigned messages | Messages about who can action the case |
| Banners after assigning | Leaves out the unassign banner and error title | Banners after assigning or unassigning, and error title |

Overall: four label shapes; one shape suggested (the part of the page first, then what it holds). Also found: the email from, to and subject words are in two words files, and `details-content` and `cancelled-submission-content` repeat the caption, declaration and status words, so one edit can miss a page (not in scope here). Placeholders still in live words files: `saveFailed` "[Error message]", `refusedBanner` "[Notification banner text]", `basicUserPlaceholder` "[Inset text]".

## 5. Plan

- **Pages and files that change:**
  - `git mv` the 16 templates, their words files and the 2 macro folders in section 3.
  - Every path to them: the CSoC pages (`admin-user/` and `basic-user/` `certificates.njk` and `certificate-details.njk`, `cancelled-submission.njk`, `cancel-certificate-email-preview.njk`, `email-cancelled.njk`), the moved files themselves (`version + "/includes/…"` in S1, variable includes in S2, `pageContent("…")` in S4), `app/routes/v4/certificates-of-compliance.js:814` and its path comments, comments in `app/lib/v4/allocation-*.js`.
  - A `section:` line at the top of the 30 words files in section 4. `app/lib/content-view.js`: `rows()` skips `section`; each table is labelled by it; tables in page order (first place a file's words appear in the page's HTML; files not found go last); the file path shown under each table.
  - `app/views/content-view.njk`: caption is the section label; the file path as small text with the Edit link.
  - The link: `app/lib/content-view.js` middleware sets `res.locals` with the `/content` address on GET requests under `/v4/certificates-of-compliance/`; `app/views/layouts/v4.njk` footer strip shows the link only when it is set.
  - New test: every quoted `v4/….njk` path in `app/views/v4` and `app/routes/v4` exists (S5), alongside `tests/lib/page-content.test.js`.
  - Live docs: `app/views/v4/VERSION.md` (58-61, 189, 243), `CLAUDE-REFERENCE.md:746`, `app/docs/_assessments.json` `paths` (`v4-allocation`, `v4-submission-history`), `app/docs/design-patterns/patterns/_pattern-submissions-list.html:119-120`, catalogue `source` strings in `_v4-csoc-allocation-scenarios.json` and `_v4-allocation-lists-scenarios.json`; words-file comments that name `v4/includes/detail-body.njk` (S20).
- **Must not change:** what any page shows, apart from the new link; page addresses; registration, packaging data, approved people, historical submissions, manage organisation and explorations templates; the shared includes' names and folders; `coc-previous-years`; v3; briefs, change records and `changelog.json`.
- **How we check it:**
  - `npm test` passes, with the new path test.
  - `npm run snapshot capture before-v4-includes-by-area` before, `after-…` after; compare shows no CSoC page changed. The approved people brief is building in another session on the same working tree, so its pages may show changes that are not this brief's (the snapshot keeps `<main>`, so the footer link does not show).
  - The 53-state journey probe (assign and unassign errors and banners, accept and cancel journeys, Cancelled tab, `?view=future`, the other three lists) gives the same words and markup before and after.
  - `/content` for each CSoC page: same words files as before, each with its label, in page order; "Used on pages" lists unchanged.
  - `node scripts/check-copy.js` passes.
  - Pages to open: the admin and basic lists and details pages, the cancel journey, and their `/content` pages.
  - Scenarios to walk: S1–S24.

## 6. Verification

7 Dec 2026.

- `npm test`: 343 passed, all journey checks pass. New `tests/lib/v4-template-paths.test.js`: every `"v4/….njk"`, `version ~ "/….njk"` and `pageContent("v4/…")` path in `app/views/v4`, `app/routes/v4` and `app/lib/v4` exists, with a self-check that each kind of path is found.
- Snapshot compare `before-v4-includes-by-area` → `after-v4-includes-by-area`: 1,013 pages, 0 changed (it keeps `<main>`, so the footer link does not show).
- Full-page compare, before and after, one session per journey (S1, S2, S6): 32 CSoC action states, 21 registration, packaging data and approved people states, and 36 CSoC pages. The only differences are the new "Words on this page" link (on every CSoC page reached by GET) and the clock time of a decision made during the run. The other three lists: 0 changed. Pages rendered after a POST (accept error) have no link (S17).
- `/content` for 13 pages (both lists, `?view=future`, both details pages, accept, cancel, cancel check, email preview, cancelled email, cancelled submission, producer certificate, registration): the same words files and the same "Used on pages" lists as before, with the new paths (S11). Each table is captioned with its `section:` label, file path under it. Details page order: page title, banners and declaration, status and organisation, recycling obligations, submission history, previous years, who can action the case, accept and cancel buttons (S14).
- Link only on CSoC pages: `/v4/registration` has none (S16); it keeps the query string (S15).
- Not moved, as planned: `coc-previous-years` (S7), the assign and distribute screens (S8), the shared allocation includes (S23); v3 untouched (S25).
- Docs updated: `VERSION.md` file map, `CLAUDE-REFERENCE.md:746`, `_assessments.json` (`v4-submission-history` paths; `v4-csoc` and `v4-allocation` list the whole CSoC folder, so the moved files stay covered), the two scenario catalogues, `case-management-alignment.md`, `_pattern-submissions-list.html`, and comments that named old files.
- Not checked: S18 (every CSoC page has a words file, so no page shows "does not have a words file yet"); the compliance scheme (statement) cancel and accept pages after a cancellation.
- Assessments: v4 CSoC, v4 allocation and v4 submission history now say "Changed since" (paths moved); no re-assessment in this brief.
