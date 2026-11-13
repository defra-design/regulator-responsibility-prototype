---
title: v4 explorations folder
status: done
started: 2026-11-13
area: v4 (folder structure)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# v4 explorations folder

## 1. Context and goal

- **Problem and trigger:** In v4, design explorations sit beside the work getting ready for the first release. The regulator index options A–D are `app/views/v4/regulator-index--*.njk`, next to the live `regulator-index.njk`. The organisation view is `app/views/v4/organisation-view/`, beside `registration/` and `packaging-data/`. First-release work behind feature flags may be done soon, so the team needs to tell at a glance what is ready for release and what is an exploration (User, 13 Nov 2026).
- **Who:** the design team, and the BA and developers reading v4 to find what is ready for release.
- **User needs:** Not needed. This changes the prototype's structure, not a regulator journey.
- **Evidence:** User, 13 Nov 2026. The home page card already lists these under a "Design exploration" heading (commit `0571ab40`), but the code doesn't separate them.
- **Outcomes:** anyone opening `app/views/v4/` or a v4 URL can tell an exploration from release work by its path: `/v4/explorations/…`.
- **Done looks like:**
  - Every exploration page is under `app/views/v4/explorations/`, and every exploration URL is under `/v4/explorations/`.
  - The v4 root holds only release work and its feature flags.
  - Every old URL redirects to the new one, keeping its query string.
  - The moved pages render exactly as they did.
- **In scope:**
  - Regulator index options A–D: `regulator-index--service-list`, `--cards`, `--search-cards` and `--dashboard` move to `explorations/regulator-index/service-list`, `cards`, `search-cards` and `dashboard`. Their include `includes/service-links.njk` moves with them, since only the explorations use it.
  - Organisation view: `app/views/v4/organisation-view/` moves to `app/views/v4/explorations/organisation-view/`, and `app/routes/v4/organisation-view.js` moves to `app/routes/v4/explorations/organisation-view.js`.
  - Routes for explorations go in `app/routes/v4/explorations/`.
  - 301 redirects from every old path, keeping the query string, as v4 did when `cdp-migration__allocation` was flattened (VERSION.md).
  - `historicalPaths`: not needed. The `cdp-migration-option-2-1` milestone already tracks all of `app/views/v4/` and `app/routes/v4/`, so the old and new paths are both inside it (checked 13 Nov 2026).
  - Links updated: the home page card (`app/views/index.njk`), the index layout design options doc, and VERSION.md. VERSION.md also gets a short section stating the rule: the v4 root is release work, and `explorations/` is not.
  - Regulator index option E (`briefs/2026-11-12-regulator-index.md`) is built straight into `explorations/regulator-index/`.
- **Out of scope:**
  - First-release feature flags (page width, previous submissions, Cancelled tab). They stay in the release lists because they're candidates for release (User, 13 Nov 2026).
  - Filters. Nothing in v4: the filter pages are frozen v3 Option 2 (`/v3/cdp-migration/registration/index--moj-filter*`), and v3 is not changed.
  - Any change to page content, behaviour or shared code (`app/lib/`).
  - v3's own regulator index variants and organisation view pages.
- **Constraints:** v4 only. Wording is carried across character for character. The persona switch, nation scoping and the chrome must work unchanged under the new path. Commits go to main (parallel sessions share one working tree).
- **Data:** None changes. The organisation view's session keys stay as they are, so anything in a session survives the move.
- **Decisions already made:**
  - `/v4/explorations/`, its own brief first, and the Q8 cancel rule moved to a separate release brief (User, 13 Nov 2026).
- **Assumptions:**
  - Option D's route handler, and option E's, stay in `cdp-migration.js` with their paths changed. They depend on its internals (`basicUserQueues`, `enrichCertificates`, the allocation configs). Moving them out would mean exporting those. See section 3.

**Clarity:**

```
Goal and outcomes   0.9 / 0.8  ✓
Users and evidence  0.7 / 0.7  ✓ structural change, the user's decision
Scope               0.9 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓ no data changes
Done                0.9 / 0.7  ✓
```

## 2. Scenarios

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Someone opens an old URL with its query, e.g. `/v4/regulator-index--dashboard?persona=basic-user` or `/v4/organisation-view/organisation?id=000114&layout=side` | A 301 redirect to the same page and query under `/v4/explorations/…` | Done looks like |
| S2 | The organisation view's search POST, assign picker and assign POST | Go to the new paths and still assign. The case appears on the release list's Assigned tab | `organisation-view.js:261,389,402` |
| S3 | Links out of the organisation view to the release detail pages (registration, packaging, manage organisation, certificates) | Unchanged: they still open the release pages | `organisation-view.js:67-86,324` |
| S4 | The persona switch on an exploration page (`?persona=`) | Works as it does now. The persona is shared with the release pages | `app/routes/v4/index.js:24` |
| S5 | Option D's live counts after a decision on a release list | Still change, from the same rows and decisions | `cdp-migration.js` option D route |
| S6 | The home page card's Design exploration links and variant links | Open the new paths directly, without a redirect | `app/views/index.njk:357-386` |
| S7 | The milestone card history for the moved files | Keeps their history before the move (`historicalPaths`) | CLAUDE.md; `milestones.json` |
| S8 | The snapshot compare | Old paths removed and new paths added, with the same HTML apart from URLs. No release page changes, except the home page's link targets | Done looks like |
| S9 | A parallel session edits a moved file during the move | Check `git status` first and move in one commit. Don't move files another session has uncommitted changes in | CLAUDE.md, commits |

**Gotchas:**
- The Prototype Kit auto-serves `app/views/v4/explorations/**` at the matching URL, so a page that needs route locals (option D) must keep an explicit route at its new path, or it renders without data.
- Nunjucks `include` and `import` paths inside the moved pages (`v4/includes/service-links.njk`, `version ~ "/includes/before-content.njk"`) need updating where they point at moved files.
- `organisation-view.js` builds `BASE` from `d.version`, so its new `BASE` is `'/' + d.version + '/explorations/organisation-view'`.

**Questions for the team:** none open.

## 3. Approach

- **Existing pattern to reuse:** the `cdp-migration__allocation` → `/v4` move: folder moved, old URLs redirected (VERSION.md).
- **Reuse across journeys or keep isolated:** isolated. Explorations get their own folder, and keep sharing v4's chrome, data, decisions and allocation.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Move the views and the organisation view route file. Option D's route stays in `cdp-migration.js` with its new path and a comment marking it an exploration | Yes: smallest move, no shared code changes | **Yes** (User, 13 Nov 2026) |
| B | Also move the option D and E handlers into `app/routes/v4/explorations/regulator-index.js`, exporting the helpers they need from `cdp-migration.js` | | |

## 4. Content

Not needed. No wording is added, changed or removed. Moved pages carry their wording across character for character. The home page card's link text and hints don't change; only their `href`s do.

**Wording to remove:** none.

## 5. Plan

- **Pages and files that change:**
  - Move (`git mv`): `app/views/v4/regulator-index--{service-list,cards,search-cards,dashboard}.njk` → `app/views/v4/explorations/regulator-index/{service-list,cards,search-cards,dashboard}.njk`; `app/views/v4/includes/service-links.njk` → `app/views/v4/explorations/regulator-index/includes/service-links.njk`; `app/views/v4/organisation-view/` → `app/views/v4/explorations/organisation-view/`; `app/routes/v4/organisation-view.js` → `app/routes/v4/explorations/organisation-view.js`.
  - `app/routes/v4/cdp-migration.js`: option D's route path, the organisation view `require` path, and a 301 redirect for each old path.
  - `app/views/index.njk`: the `href`s only.
  - `app/docs/cdp-across-journeys/design-options/regulator-index-layout-design-options.html`: link `href`s only.
  - `app/views/v4/VERSION.md`: an "Explorations" section with the rule and what is in the folder.
- **Must not change:** every release page under `app/views/v4/`, `app/lib/`, v3, the data, the feature flags, and the moved pages' rendered HTML apart from URLs.
- **How we check it:**
  - `npm test` passes.
  - Snapshot compare: only the moved pages (old removed, new added) and the home page's links.
  - Grep: no `regulator-index--` or `/v4/organisation-view` left in `app/` outside the redirects and `historicalPaths`.
  - Pages to open: every moved page at its new URL as both personas, and each old URL to confirm the redirect.
  - Scenarios to walk: S1–S6, then S7 on the milestone card.

## 6. Verification

- `npm test`: 203 of 203 jest tests pass, 17 of 17 data checks pass, and every journey check passes. The first run failed 15 journey checks because the server returned 500: `registerCompareRoutes` couldn't see `PATH`. Fixed, then re-run green.
- Copy check: `node scripts/check-copy.js` exits 0. No wording added or removed.
- Snapshot compare (`before-v4-explorations-folder` against `after-v4-explorations-folder`): 1137 pages; 28 old paths not reached and 28 new. Only `/` changed: the link `href`s, plus another session's uncommitted feature flag checkbox, which isn't part of this commit. All 28 moved pages are identical to their old HTML once URLs are normalised.
- Scenarios walked:
  - S1: old URLs return 301 to the new path and keep the query, e.g. `/v4/regulator-index--dashboard?persona=basic-user` and `/v4/organisation-view/organisation?id=000108&layout=side`.
  - S2: search POST → `/v4/explorations/organisation-view/search-results`. Assigning Bowland Foods `R26EP2728293031-R1` from the organisation view returns 302 to its page, and the case shows on `/v4/registration/index?producer-type=large-producer&tab=team`.
  - S3–S5: the moved pages' HTML is identical to before, so links out, the persona switch and option D's counts are unchanged.
  - S6: every home page link returns 200 at its new path.
  - S7: no change needed.
  - S8: as the snapshot compare above.
  - S9: `git status` checked. Another session has uncommitted edits in `app/views/index.njk` (a new flag) and three v4 detail templates; only this brief's lines are committed.
- Commit: this commit.
