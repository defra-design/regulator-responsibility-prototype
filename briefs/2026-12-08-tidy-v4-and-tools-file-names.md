---
title: Tidy v4 and internal docs file names and folders
status: done
started: 2026-12-08
area: v4 views (app/views/v4/), internal docs pages (app/views/*.njk)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Tidy v4 and internal docs file names and folders

## 1. Context and goal

- **Problem and trigger:** In v4, some files sit at the wrong level or have names that do not say what they are. `v4/macros/coc-previous-years` is CSoC only but sits in the shared macros folder and says "coc". `v4/historical-submissions.njk` sits loose at the v4 root. The internal docs pages (`assessment.njk`, `assessments.njk`, `bug.njk`, `bugs.njk` and others) sit loose beside the version folders. The user asked for a front-end engineer review so that names are human-readable and a content designer can find and edit files easily (user, 8 Dec 2026).
- **Who:** Content designers, designers and developers working in the prototype code. No change for regulators.
- **User needs:** None: internal team tooling. **Assumption**
- **Evidence:** User, 8 Dec 2026 (chat). Two read-only front-end-engineer reviews, 8 Dec 2026 (in chat): one of `app/views/v4/`, one of the internal docs pages. Follows `briefs/2026-12-07-v4-includes-by-area.md`, which moved CSoC-only includes into the CSoC folder and left shared files to be renamed "later, area by area".
- **Outcomes:** From the folder and file names alone, someone can tell which area a file belongs to and what it shows.
- **Done looks like:** Every file in the Plan is at its new path with no old path left anywhere in `app/`, `scripts/`, `tests/` or the CLAUDE docs. The snapshot compare shows zero pages changed. Every internal docs URL still works.
- **In scope:** v4 views and the internal docs views in the Plan below.
- **Out of scope:**
  - v3, including `v3/macros/coc-*`: v3 is kept as a record (user, 8 Dec 2026).
  - Any page URL change (except deleting the unused `/v4/registration/file-download`, user, 8 Dec 2026), including `approved-persons/` and the `new-ap-*` pages: user chose "keep URLs" (8 Dec 2026).
  - Any change to wording: CLAUDE.md.
  - `v4/current-service/`: a short-term copy of live, to be deleted.
  - Splitting `app/routes.js` or `index.njk`: flagged by the review, separate work.
  - The stale `app/views/changes/` paths in the record-a-change skill: separate fix.
  - Words files for areas other than CSoC: separate work.
- **Constraints:** v4 only. Do this before the screen wall (`briefs/2026-12-08-screen-wall.md`), so that brief builds on the final paths (user, 8 Dec 2026). The working tree is shared, so stage and commit in one command.
- **Data:** Not applicable: no data or state changes.
- **Decisions already made:** v4 only; keep URLs; tidy before the screen wall (user, 8 Dec 2026). Shared files stay in `v4/includes/` with clear names (user, 7 Dec 2026).
- **Assumptions:** none.

**Clarity:** Goal and outcomes 0.8 ✓ · Users and evidence 0.7 ✓ · Scope 0.8 ✓ · Data and rules 0.9 ✓ · Done 0.8 ✓ (8 Dec 2026).

## 2. Scenarios

`business-analyst` not run: this is a rename with no behaviour change, so nothing can change while a regulator holds a case. Scenarios come from the two reviews.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | A moved template reads its words with `pageContent("<old path>")`. | Each `pageContent` path follows its file; the words file keeps the same base name beside it. | Review, v4 |
| S2 | The organisation-view exploration imports `coc-previous-years`. | The exploration imports it from the CSoC folder. Explorations may reuse release parts. | `explorations/organisation-view/includes/section-certificates.njk:3` |
| S3 | `historical-submissions.njk` is rendered by two routes. | Only the `res.render` path changes; `/v4/registration/historical-submissions` and `/v4/packaging-data/historical-submissions` keep working. | `app/routes/v4/cdp-migration.js:2402,3214` |
| S4 | Include paths are held in variables (`allocationPanelInclude`). | Each value follows its file. | `certificates-of-compliance/admin-user/certificates.njk:34` |
| S5 | `_assessments.json` and the scenarios JSON cite old paths, some with line numbers. | Updated in the same commit, so `/assessments` links still open. | Review, v4 |
| S6 | Internal docs pages are rendered by route, but `skills.njk` and `test/*.njk` are served by their path. | Only route-rendered pages move. `skills.njk` and `test/` stay. | Review, internal docs |
| S7 | A moved internal docs page is also served by the kit at its new path (for example `/tools/bugs/index`). | Same as today, where `/assessment` and `/bug` are reachable by path. Accepted. | Review, internal docs |

**Gotchas:**
- `check-copy.js` reads the staged diff. A pure rename shows no wording added or removed, as long as git sees it as a rename.
- `routes.js:1434` reads `views/index.njk` by path. `index.njk` does not move.

**Questions for the user:** Q1–Q4 under Approach, all answered 8 Dec 2026.

## 3. Approach

- **Existing component or pattern to reuse:** the CSoC folder layout from `briefs/2026-12-07-v4-includes-by-area.md`: area files in `<area>/includes/` and `<area>/macros/`, named after the page part they serve (`details-…`, `list-…`).
- **Reuse across journeys or keep isolated:** not applicable.

| Question | Options | Recommended | Chosen |
|---|---|---|---|
| Q1 Name for the moved CSoC "previous years" macro | `details-previous-years` (matches the other `details-…` macros in the CSoC folder) · `csoc-previous-years` | `details-previous-years` | `details-previous-years` (user, 8 Dec 2026) |
| Q2 Folder for the internal docs pages | `app/views/tools/` · `app/views/docs/` (clashes with `/docs` and `app/docs/`) · leave at root | `tools/` | `tools/` (user, 8 Dec 2026) |
| Q3 Merge the two `previous-submissions.njk` copies (registration and packaging data differ only in comments) | Merge into `v4/includes/previous-submissions.njk` · leave both | Merge | Keep both: the files' headers record the user's 11 Nov 2026 decision that each list keeps its own markup (user, 8 Dec 2026) |
| Q4 Delete dead files | Empty folders `macros/coc-cancelled-panel`, `macros/coc-report-download` · `includes/manage-registration/summary-card-comments.njk` (needs its import line removed from `layouts/v4.njk`) · `registration/file-download.njk` (nothing links to it, but deleting it removes the URL `/v4/registration/file-download`) | Empty folders and `summary-card-comments` yes; `file-download` no (keep URLs); `changelog-modal` no (low confidence) | Delete the empty folders, `summary-card-comments` and `file-download`; keep `changelog-modal` (user, 8 Dec 2026) |

## 4. Content

No wording is added or changed. Files move with their wording character for character. The only wording removed is on the deleted, unused page `/v4/registration/file-download` (Q4, user, 8 Dec 2026).

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| `/v4/registration/file-download` | Your file is downloading |
| `/v4/registration/file-download` | Once that is complete, click the link below to go back. |
| `/v4/registration/file-download` | Go back to submissions details |

**Content designer check:** not needed.

## 5. Plan

- **Pages and files that change (v4):**

| Old path (under `app/views/v4/`) | New path |
|---|---|
| `macros/coc-previous-years/` (macro, template, words) | `certificates-of-compliance/macros/details-previous-years/`; macro `cocPreviousYears` → `detailsPreviousYears` (Q1) |
| `historical-submissions.njk` | `submission-history/historical-submissions.njk` |
| `macros/submission-history/` | `submission-history/macros/history-table/` (macro name `submissionHistory` kept) |
| `includes/allocation-cells.njk` | `includes/allocation/table-cells.njk` |
| `includes/allocation-messages.njk` | `includes/allocation/page-messages.njk` |
| `includes/allocation/allocation-panel--allocation-first.njk` + words | `includes/allocation/panel.njk` + words |
| `includes/allocation-panel.njk` + words | `includes/allocation/panel-above-tabs.njk` + words |
| Dead files | per Q4 |

- **Pages and files that change (internal docs, under `app/views/`):**

| Old path | New path |
|---|---|
| `assessments.njk`, `assessment.njk` | `tools/assessments/index.njk`, `tools/assessments/feature.njk` |
| `macros/assessment-tag/` | `tools/assessments/macros/assessment-tag/` |
| `bugs.njk`, `bug.njk` | `tools/bugs/index.njk`, `tools/bugs/bug.njk` |
| `changes.njk`, `change.njk`, `change-theme.njk` | `tools/changes/index.njk`, `tools/changes/change.njk`, `tools/changes/theme.njk` |
| `build-guides.njk` | `tools/build-guides/index.njk` |
| `docs-index.njk`, `docs.njk` | `tools/docs/index.njk`, `tools/docs/page.njk` |
| `content-view.njk` | `tools/content/view.njk` (follow-up commit, 8 Dec 2026) |
| `skills.njk` | `tools/skills/index.njk`, with a `/skills` route so the URL stays (user, 8 Dec 2026) |

- **References updated with them:** every `include`, `import`, `from`, `pageContent`, `res.render` and comment path in `app/`, `scripts/`, `tests/`; `app/docs/_assessments.json` and the scenarios JSON source strings; `app/views/v4/VERSION.md`; `CLAUDE-REFERENCE.md` and `CLAUDE-AGENTS.md` where they name a moved path. Done briefs, change records and `changelog.json` keep the paths they were written with.
- **VERSION.md naming rules added:** plain words, not abbreviations; one-area files in that area's folder, two-area files in `v4/includes/` or `v4/macros/`; all allocation parts in `includes/allocation/`; `--suffix` only for a variant of a file that exists.
- **Must not change:** any page URL, except `/v4/registration/file-download`, which is removed (user, 8 Dec 2026); any wording; `skills.njk`, `test/`, `layouts/`, `includes/defra-chrome/` (used by `layouts/main.njk`), `includes/milestone-changes.njk`, `index.njk`, `error.njk`; v3; `v4/current-service/`; files under `approved-persons/` and `manage-organisation/`; the allocation includes that `app/lib/v4/allocation-layer.js` renders by path.
- **How we check it:**
  - `npm run snapshot capture before-tidy-file-names` before the first move.
  - `npm test` passes.
  - `npm run snapshot compare before-tidy-file-names after-tidy-file-names`: zero pages changed.
  - A search for each old path returns only done briefs, change records and `changelog.json`.
  - Pages to open: `/assessments`, `/assessments/v4-submission-history`, `/bugs`, `/build-guides`, `/changes`, one change, one change theme, `/docs`, one doc, `/content/v4/certificates-of-compliance/certificate-details`, `/v4/registration/historical-submissions`, `/v4/packaging-data/historical-submissions`, a v4 CSoC details page, and the organisation-view exploration's certificates section.

## 6. Verification

- `npm test`: passes (exit 0, "All journey checks pass").
- Copy check: run by the commit hook. Files moved as renames; no wording added or removed.
- Snapshot compare `before-tidy-file-names` → `after-tidy-file-names`: 1015 pages, 0 changed, 0 status changed. Not reached after: `/v4/registration/file-download` (deleted, Q4) and `/v4/historical-submissions` (the template served by its path with no data, as before). New: `/v4/submission-history/historical-submissions` (the same template at its new path).
- Internal docs pages, saved before and after: `/assessments`, `/assessments/v4-allocation`, `/bugs`, `/build-guides`, `/changes`, one change, `/docs`, one doc, one brief, `/skills`, and both submission history pages with a `ref`. All 12 are byte-identical. A bug page and a change theme page could not be opened: no bugs or themes exist.
- Search for old paths: none left outside done briefs, change records, `changelog.json`, v3 and dated audit reports.
- Scenarios: S1–S7 covered by the snapshot, the page comparison and the search.
- Commit: this one.
