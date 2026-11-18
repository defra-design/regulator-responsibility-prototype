# Review of the "one parent assessment per feature" proposal

Nothing was edited. Repo: `/Users/alexcolbeck/Github/regulator-responsibility-prototype`, HEAD `a582d3e5`. I rebuilt some docs to test the proposal's claims, and only into my scratchpad.

## A. Errors of fact

1. **The open-count rule disagrees with the generator and the skill.** The proposal counts open items as gap + change + question. But `scripts/build-side-by-side.js` uses `TO_RESOLVE = ['gap','change','question','dropped']`, and refine-a-feature says "the first four groups are To resolve". Under the proposal's rule, #6 comes to 14, not the 17 it reports: `_csoc-option-2-1-needs-and-gaps.json` has 7 gap, 2 change, 5 question and 3 dropped. Once #7 is folded in, registration's 13 "not carried over" rows become `dropped` and drop out of the count.
2. **"About 40 v4 commits since 3 Nov" is wrong.** Counting `app/views/v4`, `app/lib/v4` and `app/routes/v4`, there are 52 commits after 3 Nov, or 62 including 3 Nov. A date-only cut-off cannot tell those two apart.
3. **The staleness evidence for registration, packaging and approved people is wrong.**
   - Approved people: the four commits cited (16 Nov, 14:23 to 14:49) all come before the side-by-side edits (16:59 to 17:20, last one `90afc997`).
   - Packaging: `7cd14e59` edited the packaging register itself, and `3f7fb2c0` (20:38) came after it. So the order within 16 Nov can be worked out; it is not "unconfirmed".
   - The real trigger is **`d3cd3614` (17 Nov, 14:49)**. It changed `v4/registration/index.njk`, `packaging-data/index.njk`, `approved-persons/index.njk` and `includes/allocation/search-panel.njk`. That is after the last real edit of all three registers (registration's was `bd2163e0` at 10:08). So registration is **not** "mostly fresh": all three need a re-check.
4. **The child dates are not assessment dates.**
   - `build-side-by-side.js` writes `artifact-date = model.date || today`, and none of the three side-by-side models has a `date`.
   - So #3, #4 and #5 all now say 2026-11-17. A wording-only rebuild (`b38c0aa5`, 17:25) did that. The proposal's "#5 (16 Nov)" does not match the file.
   - #6's last commit is also `b38c0aa5` (17:25), not 15:42. Doc commit times get bumped by bulk wording commits too.
5. **Accessibility has been assessed once already.** The proposal says C4 has no equivalents and accessibility is "Not assessed" everywhere.
   - #1 (`allocation-build-readiness-registration-packaging-approved-people.html`) has a Gate 4 WCAG 2.2 AA section. Dated 3 Nov, it says "no accessibility failure was found at level A or AA".
   - The archived `allocation-build-readiness-csoc` and `previous-years-build-readiness` have Gate 4 sections too.
   - These are stale, so they should count as **Re-check**, not Not assessed. Archiving #1 as proposed throws away the only accessibility evidence for the allocation lists.
6. **The `app/views/states/` path in model-data-states is not stale.** It is the default for other prototypes that use the packaged skill. This repo's path already sits in a `<!-- repo-only -->` block. "Fixing" it breaks the packaged plugin's default.
7. **There is no "refine" plugin.** refine-a-feature is part of `prototype-checks` (`PACKAGES` in `scripts/package-skills.js`). The proposal also misses that model-data-states is its own plugin, so it needs a version bump if `data-states.js` changes in step 2.
8. **The slug grep in step 5 is over-scoped.** Only `app/routes.js` references the `allocation-build-readiness-registration…` slug, in `DOCS_SECTIONS` and as a `DOCS_RENAMED` value. No skill text mentions it. `findDocByFilename` also searches archive folders, so the renamed URL keeps working after #1 is archived.
9. **"git diff shows only meta lines" after step 2 is false for two generators.**
   - Side-by-side docs: the artifact-date changes on any day after 17 Nov.
   - `data-states.js`: it writes today's date into `artifact-date` and into the body line "Checked on <today>".
   - The scenario docs are fine. I rebuilt #2, #18 and #20 into the scratchpad and got 0 lines of diff.
10. **`npm run data-states` with no arguments fails.** It needs a model path and otherwise prints the usage message and exits.
11. **CA status already lives in two places.** The requirements log (#9, `#allocation`) holds CA-03 ("Partly done") and CA-14 status as well as #22. The proposal treats #9 as a source with no verdict.
12. **Adding the CSoC allocation parent to the M2 group will silently do nothing.**
    - `DOCS_SECTION_OF` puts a doc in exactly one section, using `key` and `docs`.
    - `groupDocs` only sorts that section's own docs (`moreDocs` filtered by `d.section`).
    - So a plain string entry in M2 for a doc keyed under Assessments is dropped. It needs the `{doc, hash}` form.
13. **#8 (`error-states.html`) has no per-journey sections.**
    - Its h2s are "v4 prototype" and "CDP production". Journeys are rows in one "Error states by journey" table, plus "Allocation error states".
    - It is a list of error messages with patterns, not a list of open items. Any `assessment-open-<journey>` count would be invented by hand.

## B. Things it would break

1. **The copy hook.**
   - `scripts/check-copy.js` scans `app/routes.js` for keys ending in `title` and `description`. The new `DOCS_SECTIONS` "Assessments" title and description would block the commit unless they are in a brief's Content table or the commit has a `Copy-from-user` trailer. `a582d3e5` needed that trailer for the same kind of edit.
   - CLAUDE.md also forbids inventing copy. The lens and verdict labels (Right thing, Right way, Not assessed, Re-check, Clear, Ready for build) are new wording.
   - The hook skips `app/docs/`, so the parent docs themselves would pass.
2. **There is no brief.** This is "larger work" under CLAUDE.md: new pages, changed rules, changes across many docs. It needs stage 1 (the `brief` skill) and a `Brief:` trailer at close. The 9-step migration has neither.
3. **`npm test` could block every commit.** It runs before every commit, for all parallel sessions. If `assessments --check` fails when a *required* child is missing, every commit is blocked today: C4 is missing everywhere and C3 for five features. The check must only validate the JSON and that listed paths exist.
4. **A rebuild clears staleness without a re-check.** Side-by-side rebuilds (no `model.date`) and `data-states.js` stamp today's date. Any rebuild, including a wording-only one like `b38c0aa5`, turns Re-check into Clear. Step 2 of the migration would itself make #3 to #5 look fresh.
5. **"Nobody types a verdict" is not enforced.** No generated doc carries `<!-- docs-editor:off -->` (grep finds none). So the in-browser docs editor (`app/lib/docs-editor.js`, local only) lets anyone edit and save a parent's verdict text.
6. **Regenerating parents fills the "Recently updated" list.** That list shows the 10 docs most recently changed in git. Rewriting 8 parents and the index on every run, with counts that move on every v4 commit, pushes real doc updates off it and adds churn to history. If they are not regenerated, the committed counts go stale straight away.
7. **#2 loses its place on `/docs` when the Allocation section is removed.**
   - It falls back to its folder's section (CDP move & improve) and lands in the untitled tail of the workflow groups added in `a582d3e5` (17:37 today). The proposal does not mention those groups.
   - Its breadcrumb changes from Allocation to CDP move & improve.
   - The `?topic=allocation` alias is fine. I found no `/docs#allocation` links.
8. **Skill packaging.**
   - `package-skills.js` lists ready-for-build's files explicitly (`files: ['build-scenarios-doc.js']`), so `build-assessment.js` must be added there.
   - The `REPO_ONLY` patterns (`app/docs`, `regulator`, `csoc`, `cdp-`, `persona-journey-tracer`, `data-auditor`) are checked against every copied file, including JS. Repo-only blocks are only stripped from Markdown.
   - `qa-reviewer` is a packaged agent, so any C3 or persona-journey-tracer wording added to it must go in repo-only blocks.
   - Making `doc.slug` required breaks the documented default and the `test/smoke.js` fixtures, which have no slug. Setting the slug in `_csoc-scenarios.json` is enough.
9. **The gate rule changes without anyone being told.** ready-for-build fails Gates 1 to 3 only on high-severity gaps ("A gap is not a failure"). The parent's "any open gap means Not ready" would keep #18 (29 gaps, some low) Not ready for good.
10. **#18 would carry two verdicts.** Its catalogue `doc.summary` already says "Verdict, 13 November 2026: not ready yet". Step 2 does not remove it.
11. **Refinement verdicts answer a different question.** refine-a-feature step 6 verdicts (Ready to discuss, Needs team decisions, Too big: split) are about readiness for the session, and were added to the skill today (`73cd66ab`). Removing them deletes a deliberate output. #13's "not ready to build" records that the feature is hidden; it is not an assessment.
12. **Two old URLs already return 404.** `v4-error-states` and `cdp-production-error-states` were merged by `5596d745` with no `DOCS_RENAMED` entries. The proposal's URL audit missed this.
13. **Staging CLAUDE.md does nothing.** It is tracked as `claude.md`, so `git add CLAUDE.md` stages nothing on this Mac (per memory).

## C. Unneeded complexity, and existing machinery it could reuse

1. **Static parents and index could be one page built per request.** Instead of `build-assessment.js`, 8 parent JSONs, 8 parent HTML files and a generated index:
   - Use one registry JSON, a `find-assessments.js` and a Nunjucks view, the same way `/build-guides` works (`app/utils/find-build-guides.js` already reads `artifact-date` metas on each request).
   - Work out staleness on each request with git, as `recentlyUpdatedDocs` in `routes.js` already does, including its fallback when there is no `.git`.
   - This removes the problems in B4 to B6, the docs-chrome work, and the stale numbers on Heroku.
2. **Staleness needs a better signal.**
   - Record `assessed` (date and HEAD sha) per child, set only by an assessment run. Do not use `artifact-date`, which rule 5 says to bump on any real change.
   - Use narrow paths per feature. Whole-version paths flag every feature on any v4 commit; `1f418dc4` (a regulator-index exploration) touches `routes/v4/cdp-migration.js`.
   - Showing commit counts and SHAs conflicts with memory `feedback-readiness-docs-non-technical`. Show "Changed since <date>: re-check" instead.
3. **C5 is not needed as a lens.** "Fit with the live front end" is excluded from readiness docs by memory, and ready-for-build says live-service fit goes in the build guide. Error and empty states are already Gate 2, so they belong in C3 `edges`. Keep #8 as evidence.
4. **Fewer parents.** CA-01 to CA-14 is one set of requirements across four sections, served by one shared allocation component set, and #22 is shared. One allocation parent, with #2 and #18 as its two C3 children, beats two allocation parents plus a separate v4 CSoC parent.
5. **Skip the hand-written metas on #7, #8 and #22.** #7 is being folded in, #22 and #9 are sources, and #8 has no open-item concept. Count only generated children.
6. **Reuse what already tells you "where are we up to".**
   - `scripts/brief-status.js` already runs on every message and prints each brief's stage. One line per stale or not-ready parent answers the question with no new page.
   - Briefs already have `area:` frontmatter. A `feature:` key would link briefs to parents instead of listing them by hand.
   - `npm run a11y` (`a11y-check.js`) already exists as the automated first pass for C4.
7. **Keep the housekeeping separate.** Retargeting data-auditor, the change-themes memory and the journey-map count are unrelated, so they belong in separate commits.

## D. Docs and skills it did not map

- **service-assessment-check output** (`<section>-service-standard-readiness.html` in `audits/`, the rule 2 exception). It is an assessment doc type, but the proposal never places it.
- **v3 per-feature `scenarios.json` overlays**: `main/`, `allocation/`, `caseworking/dashboard`, `historical-certificates`. They are served by `app/routes/v3/scenarios.js` and created by `scripts/scaffold-scenarios.js`. The name clashes with C3, so it needs a line saying they are not C3.
- **Automated "right way" evidence**: `tests/routes/v4-sort.test.js`, `tests/lib/v4-people-picker.test.js`, `check:journeys`, `check:data` and `npm run snapshot`.
- **Team-decision sources for C1**: `app/views/v4/VERSION.md` decisions and the v3 feature `README.md` files.
- **Sitemaps and flows stored in `audits/`**: `allocation-sitemap-csoc`, `mvp-screen-sitemap` and `allocation-sitemaps-extra.flow.json`. They sit in the children's type folder.
- **v4 work with no parent**: regulator index (draft brief, design-options doc, `explorations/`), queried submissions (draft), compare previous submissions (draft) and people picker (17 Nov brief). Should explorations get parents at all?
- **Memory files that mention the old readiness model**:
  - `project-allocation-as-gate-decision` links a readiness doc path that no longer exists.
  - `reference-claude-skills-repo` says 1.7.0 puts the verdict in the scenarios doc.
  - `feedback-content-designer-owns-wording` mentions readiness reviews.
  - `feedback-removed-scenarios-delete` applies, but `removed` rows still exist: 2 in #18 and 6 in #20.
- **CLAUDE-AGENTS.md rule 5** (bump `artifact-date` on any real change) clashes with staleness by date. The proposal does not address it.

## E. Amendments, ranked

1. Count open register items with the generator's `TO_RESOLVE` (gap, change, question, dropped). For C3, count high-severity gaps only, or get the user to agree the stricter rule.
2. Give every child an explicit `assessed` date and sha, set only by an assessment run, and give the side-by-side models a `date`. Measure staleness against that sha on narrow per-feature paths.
3. Build the index and parents per request (like `/build-guides`) from one registry JSON, with git checked per request. Drop `build-assessment.js` and the generated HTML.
4. Start with a brief. Get the section title, lens labels and verdict words from the user, or use placeholders, and use a `Copy-from-user` trailer for the `routes.js` edit.
5. Make `assessments --check` in `npm test` validate the JSON and listed paths only. It must never fail because a required child is missing.
6. Lift #1's Gate 4 section into the allocation lists' C4, marked Re-check, before archiving #1.
7. Drop C5 as a child. Fold error and empty states into C3, and keep #8 and live-service fit as evidence and build-guide material.
8. Merge the two allocation parents. Place parents through the existing cdp-migration groups, or with `{doc, hash}` entries for M2.
9. Fix the staleness table: `d3cd3614` is the re-check trigger for registration, packaging and approved people.
10. For packaging:
    - add the new script to `package-skills.js` files
    - keep the JS generic
    - put agent edits in repo-only blocks
    - bump model-data-states if it is touched
    - leave `app/views/states/` alone
    - keep `doc.slug` optional and set it only in `_csoc-scenarios.json`
11. Keep the refinement "Ready to discuss" verdicts. Remove only build-readiness verdicts: #1, and the verdict in #18's `doc.summary`.
12. While editing `routes.js`, add `DOCS_RENAMED` entries for `v4-error-states` and `cdp-production-error-states`. Put the unrelated housekeeping in separate commits.
13. Surface stale and not-ready features through `brief-status.js`.

I did not start the server or open any served URL; the 301s, section placement and grouping above come from reading `routes.js`. I did not check #7 row by row, or whether v3 main is still going to implementation. The biggest risk is B3: a `--check` that fails on missing required children would block every commit from every session.