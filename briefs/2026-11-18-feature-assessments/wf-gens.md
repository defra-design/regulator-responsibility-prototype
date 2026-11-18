# Inventory: what generates, feeds and remembers the assessment docs

Repo: /Users/alexcolbeck/Github/regulator-responsibility-prototype. Read only: no files were changed.

## 1. Generators and checkers

### Assessment and "right thing" generators (each one turns a model into a doc)

| Generator | Input | Output | npm |
|---|---|---|---|
| `.claude/skills/ready-for-build/build-scenarios-doc.js` (`--check` validates only) | `app/docs/<topic>/audits/_<feature>-scenarios.json` (has `generated`, `scope`, `doc`, `scenarios`) | `<doc.slug or filename without _>.html` in the same folder. The verdict goes in `doc.summary`; since prototype-checks 1.7.0 there is no separate build-readiness file | – |
| `scripts/build-side-by-side.js` | `app/docs/cdp-across-journeys/audits/_<slug>.json` (`sections` of screen pairs, optional `findings` register) | `<slug>.html` next to the model. Flags: meets, missing, change, explore, question, future. Findings groups: gap, change, question, dropped, later, decided, meets. Refine-a-feature writes its findings register with this | – |
| `.claude/skills/model-data-states/data-states.js` (+ adapter `scripts/data-states/csoc.js`) | `app/docs/certificates-of-compliance/reference/csoc-states.model.json`, data `app/data/certificates.json` | `csoc-states.html`. Exits 1 when a rule fails | `npm run data-states` |
| `.claude/skills/accessibility-review/a11y-check.js` | the running prototype (axe-core) | console output. The skill writes `app/docs/<topic>/audits/<feature>-accessibility.html`, but **none exists yet** | `npm run a11y` |
| `scripts/generate-user-needs.js` and `scripts/import-user-needs.js` | `app/docs/caseworking/research/_user-needs.json` (import step: CSV, also copied to `app/assets/user-needs/`) | `regulator-user-needs.html` plus CSV. Holds the "In prototype" status for each need ID | – |
| `scripts/generate-journey-maps.js` | `app/docs/caseworking/flows/_models.json` (8 teams) | `<team>-journey-map.html`. Only `direct-registration-journey-map.html` is on disk now | – |
| `scripts/generate-regulator-process-map.py`, `generate-grey-it-process-flow.py`, `generate-pom-h1-h2-comparison.py` | built-in data and source lists | `shared/overview/regulator-process-map.html`, `grey-it-process-flow.html`, `caseworking/archive/pom-h1-h2-comparison.html` | – |
| `scripts/capture-process-map-screens.js` | `app/assets/images/docs/regulator-process-map/screens.json` and live captures | cropped live screens for the process map | – |
| RPD pain points doc | spreadsheet | `cdp-across-journeys/research/rpd-regulators-pain-points.html`. **The generator was a one-off scratch script and is not in the repo** | – |

### Flows, sitemaps and screenshots (evidence for "right way")

| Script | Input | Output | npm |
|---|---|---|---|
| `.claude/skills/userflow-diagram/{capture-flow,build-flow-diagram,refresh-flow,record-flow}.js` | `app/docs/<topic>/flows/*.flow.json` | `<slug>.html` plus `app/assets/images/docs/<slug>/`. `refresh-flow --check` exits 1 if the UI drifted | – |
| `.claude/skills/sitemap-diagram/build-sitemap.js` | `*.sitemap.json` (reuses flow captures) | `<slug>.html` | – |
| `scripts/capture-allocation-sitemaps.js` | `certificates-of-compliance/audits/allocation-sitemap-csoc.sitemap.json` and `allocation-sitemaps-extra.flow.json` | `allocation-sitemap-csoc.html` | – |
| `scripts/capture-mvp-sitemap.js` | hard-coded shots (includes the old empty-state and error audits) | `app/assets/images/sitemap-coc-mvp/` for `mvp-screen-sitemap.html` (that HTML is hand-made) | – |
| `.claude/skills/capture-a-site/{capture,login,build-index}.js` and `scripts/site-flows/rwd-dev9-regulators.js` | the live RPD dev9 service | `~/capture-a-site/...` (outside the repo) with README.md and index.html | `npm run site-login` |
| `scripts/wce-journeys/export.js` | `journeys.json`, `regulator-journeys.flow.json` | a WCE journeys file, sent outside the repo | – |
| `scripts/screenshot.js`, `screenshot-page.js`, `journey-screenshot.js` (reads `docs/USER-JOURNEYS.md`) | the prototype | PNGs | `npm run screenshot`, `npm run screenshot-page`, `npm run journey-screenshot` |
| `.claude/skills/confluence-snapshot/*` | manifest | `~/Downloads/<date>/` docx and html | – |

### Checks that prove the prototype works

| Script | What it checks | Output | npm |
|---|---|---|---|
| `scripts/check-v3-data.js` | domain rules in the data | exit 1 on a failure | `npm run check:data` (part of `npm test`) |
| `scripts/check-v3-journeys.js` | a decision shows in every journey that shares it, against the running prototype | exit 1 on a failure | `npm run check:journeys` (part of `npm test`) |
| `scripts/snapshot-v3.js capture` and `compare` | rendered `<main>` of every v3 and v4 page | `tmp/snapshots/<name>/` (gitignored) | `npm run snapshot` |
| `scripts/check-main.js` | v3/main stays isolated | exit code | `npm run check:main` |
| `scripts/check-copy.js` | pre-commit copy gate against the open brief's Content table | blocks the commit | – |
| `scripts/brief-status.js` | stage of each open brief (hook on every prompt) | text to Claude | – |
| `scripts/discover-routes.js` | route graph | console | `npm run discover-routes` |
| `scripts/scaffold-scenarios.js` | stubs `app/views/v3/.../scenarios.json` for each CoC page; runs on server boot from `app/routes/v3/scenarios.js` | `scenarios.json` in 4 folders | – |

The four `scenarios.json` files are an older per-page scenario system, separate from the `_*-scenarios.json` catalogues: `main`, `allocation`, `caseworking/dashboard`, `caseworking/historical-certificates`.

### Change history

| Script | Input | Output | npm |
|---|---|---|---|
| `scripts/generate-changelog.js` | git log and `milestones.json` | `app/data/changelog.json` | `npm run changelog` |
| `.claude/skills/record-a-change/capture.js` | prototype page, and git for the before shot | `app/assets/images/changes/<slug>/` | `npm run capture-change` |
| `scripts/capture-csv-preview.js` | a live CSV or xlsx export | picture of the file for a record | `npm run capture-csv-preview` |

Data generators and one-off migrations are not assessment tools: `generate-certificates`, `enrich-certificates-ch`, `update-ch-data`, `join-organisation-data`, `resubmissions-own-rows`, `generate-data-comparison-poc`. Neither are `create-version`, `promote-to-main` or `package-skills`.

## 2. JSON catalogues and the docs they build

| Model | Generated doc | Notes |
|---|---|---|
| `certificates-of-compliance/audits/_csoc-scenarios.json` (120 scenarios, 20 Oct) | `audits/csoc-scenarios-and-gaps.html` | **Trap:** the model has no `doc.slug`, so a rebuild writes `audits/csoc-scenarios.html`. That collides by name with `flows/csoc-scenarios.html`, and the index needs names unique across `app/docs`. Set `doc.slug` before rebuilding |
| `certificates-of-compliance/audits/_v4-csoc-allocation-scenarios.json` (157 scenarios, 13 Nov) | `allocation-prototype-gaps-csoc.html` | verdict: "not ready yet" |
| `cdp-across-journeys/audits/_v4-allocation-lists-scenarios.json` (62 scenarios, 3 Nov) | `allocation-prototype-gaps-registration-packaging-approved-people.html` | – |
| `cdp-across-journeys/audits/_cdp-option-2-1-{registration,packaging-data,approved-people}-side-by-side.json` | matching `*-side-by-side.html` | – |
| `cdp-across-journeys/audits/_csoc-option-2-1-needs-and-gaps.json` | `csoc-option-2-1-needs-and-gaps.html` | findings register; the refine-a-feature example |
| `certificates-of-compliance/reference/csoc-states.model.json` | `csoc-states.html` | – |
| `caseworking/research/_user-needs.json` | `regulator-user-needs.html` | – |
| `caseworking/flows/_models.json` | journey maps | – |
| `*.flow.json`: `cdp-across-journeys/flows/regulator-journeys`; CoC flows `allocation-user-flows-csoc`, `csoc-scenarios`, `current-year-history`; audits `allocation-sitemaps-extra`; 2 more under `archive/` | same-name `.html` | – |
| `*.sitemap.json`: `allocation-sitemap-csoc`; 1 under `archive/` | same-name `.html` | – |

**Hand-made assessment docs (no model; these drift):**
- `cdp-across-journeys/audits/`: `allocation-build-readiness-registration-packaging-approved-people.html` (still a key doc, although memory says build readiness was archived), `error-states.html` (v4 and CDP combined), `live-service-v4-gap-analysis.html` (made by business-analyst agents)
- `cdp-across-journeys/requirements/`: `cdp-option-2-1-requirements-log.html`, `live-regulator-service-requirements.html`, `current-service-certificates-requirements.html`, `v4-allocation-refinement.md`, 2 build guides
- `certificates-of-compliance/`: `audits/mvp-screen-sitemap.html`, `requirements/allocation-roles-and-requirements.html` (CA-01..14 status), `csoc-admin-list-refinement.md`, 4 build guides
- `design-patterns/requirements/defra-internal-components-build-guide.html`

**Archived assessments:**
- `archive/` holds 82 files, including `allocation-build-readiness-csoc`, `previous-years-build-readiness`, and 10 `cdp-option-2-*-gaps.html`.
- `CW_GREY_IT_FEATURE_GAPS.md` is now in `caseworking/archive/`.

**How the docs are listed:**
- The `/docs` index is driven by `DOCS_FOLDERS`, `DOCS_SECTIONS` (sections: users-and-rules, cdp-migration, allocation, certificates-of-compliance with groups Milestone 1, 2 and 3, caseworking, design-patterns) and `DOCS_RENAMED` (about line 770 of `app/routes.js`).
- `/build-guides` lists files automatically by name: `app/utils/find-build-guides.js` picks up `*-build-guide.html` under `<topic>/requirements/`.
- **Nothing lists audits together by feature, and no doc rolls them up.** Verdicts, findings and statuses are spread across scenarios docs, side-by-sides, the requirements log, `allocation-roles-and-requirements`, the user-needs "In prototype" column and the refinement `.md` files.

## 3. milestones.json and the /changes system

- **`app/data/milestones.json`** (`_readme`, `_historicalPaths`, `githubRepo`, `milestones`):
  - It has 17 milestones. Each maps an index.njk card to `paths`, `excludePaths` and `historicalPaths`, matched as path prefixes. Card titles are copied verbatim from the h3s.
  - `snapshots/` and `archive/` are ignored.
  - Never delete a historical path.
  - Milestones are prototype areas (cards), not assessments. No milestone has a status or readiness field.
- **`generate-changelog.js` and `app/data/changelog.json`:**
  - Commits are grouped by a `Change: <slug>` trailer, and only the first trailer counts.
  - The JSON is committed because `.git` is not in the Heroku slug.
- **Change records:**
  - There are 111 records in `app/data/changes/*.json` (`slug`, `title`, `type`, `categories`, `date`, `why`, `milestones`, `needs`, `pages`, `beforeAfter`). 29 carry need IDs.
  - `app/utils/find-changes.js` merges them over the changelog. `/changes` lists records only, and `/changes/<slug>` 404s when a slug has no record.
  - Milestone cards show the last 3 records that have `pages`.
  - `CHANGES_MOVED_TO_BUILD_GUIDES` (`routes.js` line 1451) redirects records that became build guides.
  - Change themes: the code and `app/views/change-theme.njk` exist, but there is no `app/data/change-themes/` folder, so no themes exist.
  - `/bugs` (`app/data/bugs/`, production against prototype) holds only its README, no bugs.
- **How records relate to assessments:**
  - A record answers "what changed and why" for a business analyst. It is not an assessment.
  - The only links are the `needs` IDs and the brief's `Change:` and `Brief:` trailers.
  - Briefs (`briefs/*.md`, 19 files: 12 done, 6 draft, 1 building) hold the scenarios and the Verify step, but they are not linked to the audit docs.
  - Orphan: record `index-pages-drop-the-repeated-heading.json` points at milestone `caseworking-end-to-end`, which is not in `milestones.json`.

## 4. Memory rules (memory dir `/Users/alexcolbeck/.claude/projects/-Users-alexcolbeck-Github-regulator-responsibility-prototype/memory/`)

**Rules that hold:**
- `project-scenarios-and-gaps-in-ready-for-build`: scenarios and gaps is step 3 of ready-for-build, not its own skill. The catalogue JSON is the only source, and the HTML is never hand-edited.
- `feedback-readiness-docs-non-technical` (13 Nov):
  - Readiness docs are for design and product people: user needs and requirement IDs, no code or file paths.
  - **One home per fact:**
    - requirements doc: requirement status
    - generated prototype gaps doc: verdict, scenarios and data states
    - refinement pack: the team conversation
    - build readiness: archived
  - This is the nearest existing statement of a parent/child model.
- `project-build-guides`:
  - Build guides are named `<feature>-build-guide.html` in `requirements/`. ready-for-build writes them, and they describe the user experience.
  - They follow a fixed structure: Existing/Proposed columns, verb-led titles, contents rail, and User flows and Try it sections.
- `feedback-removed-scenarios-delete`: delete scenarios for removed or future-only features. Do not mark them `result: "removed"`, even though the skill says to.
- `project-service-assessment-check`:
  - Rates the 14 Service Standard points and reuses ready-for-build and accessibility-review results.
  - Writes `<section>-service-standard-readiness.html`.
  - The project is in beta, but the skill asks which phase on every run.
- `reference-claude-skills-repo`:
  - prototype-checks 1.7.0 writes the verdict into the scenarios doc's `doc.summary`.
  - refine-a-feature is in 1.8.0, with the push still pending the user's yes. It refreshes stale scenarios, sitemap and flows itself.
  - Skills are written in this repo and packaged out to the skills repo.
- `project-notes-and-thinking-library`: `/docs` is "Notes and thinking". Nothing in it is signed off, docs are short TL;DRs, and the URL stays `/docs`.
- Evidence rules:
  - `feedback-evidence-from-docs-not-prototype`: the prototype is never evidence.
  - `feedback-provenance-claims`: a Source column on claims, with inferences flagged.
  - `feedback-pain-points-primary-research-only`: two tiers of valid source; analysis docs are not evidence.
- `project-regulator-user-needs`: 49 needs. The log is generated; refresh it with the import and generate scripts. Only the "(NEW)" tab, kept verbatim.
- `reference-rpd-regulators-pain-points`: 45 pain points, used as reference for v4. Its generator was a scratch script.
- `project-allocation-agreed-requirements`:
  - CA-01..14 is the source of truth; 12 of 14 are met, with gaps at CA-03 and CA-14.
  - Status is kept in `allocation-roles-and-requirements` as a living doc.
- `project-regulator-journey-maps` and `project-wce-service-map-journeys`: both generated. Never rename a slug once it has been sent.
- Change history:
  - `project-change-log-system`, `feedback-change-record-tldr`: the record's `why` is at most 300 words; offer a record once, at the end of the work.
  - `feedback-before-after-audit`: a before/after audit goes in a temp doc in the scratchpad, not the repo.
  - `feedback-open-impacted-pages-after-change`: open each impacted page and give a URL table in chat.
- Doc style:
  - `feedback-content-brevity`
  - `feedback-doc-contents-rail`
  - `feedback-design-approach-records-no-risks`
  - `feedback-allocation-design-record`: one running doc per design challenge.

**Contradictions and stale memory:**
1. **Build readiness archived, but not everywhere.** The CSoC build-readiness doc is archived, but the registration/packaging/approved-people one is still a live key doc in `audits/`. The service-assessment-check skill still reads `audits/*build-readiness*.html` and the archived CSoC one.
2. **Scenarios doc naming.** The skill now says `<Area> prototype gaps` with a slug. Memory and the skill's file table still say `<feature>-scenarios-and-gaps.html`, and `_csoc-scenarios.json` has no slug (the trap in section 2).
3. **Removed scenarios.** `feedback-removed-scenarios-delete` overrides the skill's re-check step, which still says `result: "removed"`. The skill text was not updated.
4. **Pain-point sources.** The valid-source list in `feedback-pain-points-primary-research-only` cites `/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS`, which is now in `caseworking/archive/`. `rpd-regulators-pain-points` (primary research) is missing from that list.
5. **Change themes.** `project-change-themes` describes `app/data/change-themes/` and a `cancelled-submission-behaviour` theme. Neither exists now, and the "TODO generalise into skill" is stale.
6. **Where "Recording changes" lives.** `project-change-log-system` and `app/data/changes/README.md` say it is in CLAUDE.md; it moved to CLAUDE-AGENTS.md. The same memory says CLAUDE.md is tracked lower-case as `claude.md`; worth re-checking.
7. **Self-assign rule.** `project-allocation-first-release-vs-future` says the "basic user never self-assigns" rule applies only to the future release. CLAUDE.md still states it without that limit.
8. **Journey maps.** `project-regulator-journey-maps` says eight maps are on disk; only `direct-registration-journey-map.html` exists. The other seven are not generated or committed, or were removed.
9. **Unindexed memory files.** Two are not in MEMORY.md: `feedback-cross-check-existing-memory-before-writing.md` and `project-org-single-view-worked-example.md`.
10. **Missing memory.** No memory exists for `build-side-by-side` findings registers, `error-states.html`, `live-service-v4-gap-analysis`, the accessibility audits, or refine-a-feature outputs (`<feature>-refinement.md`, `current-service-<feature>-requirements.html`). Those conventions live only in skill text.

## E. Constraints any reorganisation must respect

1. **Generated docs are never hand-edited.** Change the model and rebuild. This covers the scenarios gaps docs, side-by-sides and findings registers, `csoc-states`, `regulator-user-needs`, journey maps, flows and sitemaps, the process map, the grey IT flow, `changelog.json` and the WCE export. A parent doc should either be generated from the child models or link to them, never copy their numbers by hand.
2. **Docs stay in folders that already exist.** They live in `app/docs/<topic>/<type>/`; no new topic or type folder without asking. Types in use: audits, requirements, research, flows, reference, design-options, overview, guidance, archive, plus caseworking's own (product, problem-statements, compliance-checks).
3. **URLs others link to:**
   - URLs are `/docs/<topic>/<type>/<base>`, and base names must be unique across `app/docs`.
   - A rename or merge adds an entry to `DOCS_RENAMED` in `app/routes.js`; never remove one.
   - Retired change records go in `CHANGES_MOVED_TO_BUILD_GUIDES`.
   - Legacy `/artifacts` and flat `/docs/<file>` URLs keep redirecting.
   - Hash links into docs (`#admin-user` and similar) must survive.
4. **Renamed or moved prototype folders** get their old path added to `historicalPaths` in `app/data/milestones.json` (never delete one). Card titles stay verbatim with the index.njk h3s.
5. **Index placement** is decided only in `DOCS_SECTIONS` (key, docs, groups). Scenarios docs go in a section's `docs`, not its `key`. `_`-prefixed files and `.json` are hidden.
6. **Build guides** must keep the name `<feature>-build-guide.html` under `requirements/`, or `/build-guides` stops listing them.
7. **Archiving is moving to `app/docs/<topic>/archive/`,** which the index marks archived and the changelog ignores. Never delete; the 232MB of retired snapshots are only on git tag `snapshots-archived-2026-07-16`.
8. **Skills are written here** and packaged with `scripts/package-skills.js`. Shared skills must stay repo-neutral, with repo-specific text in `<!-- repo-only -->` blocks. Any skill change needs the full review and new-kit test routine, and a version bump. Several skills are already published: prototype-checks 1.7.0, 1.8.0 pending.
9. **Content rules:**
   - Doc copy is a TL;DR, with sources tagged and inferences flagged.
   - The prototype is never evidence; pain points cite primary research only.
   - Readiness docs are non-technical.
   - Nothing in the library is "signed off".
   - User needs and pain-point wording stays verbatim.
   - Prototype UI copy must not change; `check-copy.js` blocks it at commit.
10. **Commits and audits:**
    - One commit per task, straight to main, with `Change:` and `Brief:` trailers and only one `Change:` per commit.
    - `npm test` must pass (it includes `check:data` and `check:journeys`, which need the running server).
    - `npm run snapshot` compare must show only the planned pages.
    - The before/after audit stays out of the repo.
11. **v3 and v4 stay independent;** never port between them. v3 CoC `main/` is canonical, and Option 2 and CSoC allocation are frozen.
12. **The live-service captures are outside the repo** (`~/capture-a-site/`, `~/Desktop/rwd-dev9-screens`). Never retake live screens from a refine or audit run. No credentials ever go through chat.

I did not open the docs index pages in a browser, read each hand-made audit's content, or check whether each generated HTML still matches its model (`--check` and `refresh-flow --check` were not run). The `_csoc-scenarios.json` slug trap and the missing journey maps are worth confirming before any reorganisation.
