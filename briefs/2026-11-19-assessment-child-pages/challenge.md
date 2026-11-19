Review of "One presentation contract for assessment pages and their child pages". I edited no files and took no screenshots.

## A. Errors of fact

1. **The working copy is not uncommitted any more.** `git status` is clean. The other session's work is commit 5998e423, made today at 08:23. The rule "run steps 1 and 5 only after the other session commits" no longer applies, and the closing Risk line is out of date.
2. **"Six colours, one meaning each" is false.** There are 11 pills across 6 colours:
   - red: Not met, No example
   - blue: Changed on purpose, Resolved, plus the "Notes and thinking" phase tag on every child
   - grey: Future release, Design exploration, Removed, plus the states actor pills (Regulator, Organisation, System, System (demo))
   - purple: Open question, Left out on purpose: confirm
   - green: Met, plus the requirements doc's 18 "First release" pills
3. **"Re-check and Partial never appear in the same column" contradicts the proposal itself.** Section 3 puts the roll-up pill and the child's count strip together in the Status cell of "What needs looking at".
4. **Q3: dropping the archived readiness docs does not change v4 allocation's verdict.** It is "Not ready" either way, because Doing the right thing has 3 to resolve. Only the Built the right way lens changes, from Re-check to Not assessed.
5. **Q1: "moves the registration parent count from 12 to 5" is misleading.** The "to resolve" count is 5 either way; Design exploration never blocks. 12 versus 5 is the number of rows listed. Today the parent lists 16 rows: 5 blocking, 7 Design exploration and 4 Future release.
6. **The catalogue has no journey objects.** `_v4-csoc-allocation-scenarios.json` has no `journeys` array. `journey` is a string on each scenario, and 25 scenarios are in the "Future release: …" journeys. A per-journey `later: true` can't be set as described. One of those 25 is a gap: CSA-S-045, medium, rule-unclear.
7. **The A/B/C disagreement list is incomplete.** Comparing summary with pair flags:
   - Registration (A): change 1 vs 2, question 4 vs 3, and also explore 6 vs 7.
   - Packaging data (B): meets 17 vs 19, future 5 vs 6.
   - Approved people (C): question 3 vs 1, and also meets 9 vs 7.
   - Today the parent reads pair flags while the child's "What we found" reads summary, so parent and child already disagree. For registration the parent shows 3 Open question + 2 Needs changing; the child shows 4 + 1.
8. **Register `later` has no explore/future subtype.** `GROUP.later` is "Design exploration or a future release." D's 9 Later findings can't be given a "Future release" pill from the data. Mapping "explore and future → later" for A/B/C throws away the split that Q1 and the count strip depend on.
9. **"Compare the snapshot" checks nothing here.** `scripts/snapshot-v3.js` only crawls `/`, `/v3` and `/v4`. It never loads `/docs` or `/assessments`.
10. **The `_shared` precedent is only half true.** `build-side-by-side.js` is a repo script and does read `_shared/doc-export-client.js`. But `build-scenarios-doc.js` and `data-states.js` are packaged skills. `scripts/package-skills.js` REPO_ONLY rejects the string `.claude/skills/_shared` in packaged files, and a `_shared` file only ships through an `extra` entry (only userflow-diagram has one). A `status-pills.json` read by those scripts breaks packaging.
11. **The registry counts won't match the requirements doc's pills.** The registry says Met 12, Not met 1, Partial 1. The doc shows 86 Met, 3 Not met and 6 Partial pills (one per requirement per section). A count strip built from the registry will disagree with the pills on the same page.
12. **Minor:** CLAUDE.md's placeholder is `[Heading]`, not `[Placeholder]`. The letters are reused: "B" means the packaging side-by-side in section 4 but the CSoC allocation scenarios doc in "B's 20 need a decision" and "All 14 requirements…". "C's each waiting on a decision" is `_csoc-scenarios`.

## B. What it would break

1. **The pill table's Bucket column contradicts "the section says whether it blocks".** If blocking is taken from the pill:
   - The 21 + 2 rule-unclear scenario gaps (all medium or low) get "Open question", whose bucket is To resolve. That breaks "only high-severity scenario gaps block".
   - States open questions are To resolve in the table but Not blocking in section 2.
   - "Partial" is not blocking by default. CA-14 has no `blocking` field in `_assessments.json` and only blocks because of the `{blocking: true}` default. Registration's 2 "change" items (Needs changing → Partial) would also drop. v4 allocation would go from 3 to 2 to resolve, and v4 registration from 5 to 3. That hides blockers.
2. **CSA-S-045 would disappear from the parent.** Its journey would carry `later: true`, so this gap moves to the good-to-know counts.
3. **Fixed scenarios would lose "Met".** The proposal maps "Fixed on …" to "Resolved", so the ~60 fixed scenarios that pass would show Resolved. The Met count would no longer equal the passes.
4. **`npm test` would fail.** `tests/lib/find-assessments.test.js` (lines 116–133) asserts Missing, Later, Meets, Works, High and Medium, and expects Design exploration and Future release as items. CLAUDE.md says fix the code, not the test, unless the user agrees. The plan doesn't mention this.
5. **CLAUDE-AGENTS.md "Feature assessments" would go out of date.** Lines 134, 138 and 141 describe "the child's own pill" and "Later, Design exploration and Future release are listed as Not blocking". Neither that file nor the feature-assessments memory is in the file list.
6. **The shared plugins would change for other teams.** The generic builders ship in prototype-checks and model-data-states. Renaming Works to Met, dropping "Decisions needed" and dropping `shortId` changes their output for everyone. That needs the full claude-skills routine: generalise, smoke test, test in a new kit, independent security review, version bump. None of it is planned.
7. **It reverses a recorded rule.** refine-a-feature SKILL.md lines 82–93 and `_docs.scss` lines 839–843 say: "Not GOV.UK tags: those are for copies of the service's own statuses." No live child uses `.status`; only the two archived readiness docs do. So the change touches no child, but it alters every future refinement pack and audit. It also makes doc ratings look like service status tags, for example on the states doc, which lists CSoC statuses.
8. **It removes rows the user can see today.** Design exploration and Future release rows leave the parent. The user asked to add passes and said "the structure is looking good". They did not ask for these rows to go.
9. **Wording removals are missing from the approval list:**
   - D's count line "4 findings to resolve: 0 gaps, 0 needs changing, 4 open questions, 0 left out on purpose to confirm. 8 resolved."
   - the states summary bullets
   
   Also, the "Gaps" and "Needs changing" h3s stay while the rows under them say "Not met" and "Partial". That mixes vocabulary on one page, against the user's "same language".
10. **Process.**
    - This is larger work, so it needs a brief. The feature-assessments brief is `status: done`.
    - `check-copy.js` will block the `assessment.njk` wording (Severity header, new heading) without an open brief's Content table.
    - `check-copy` excludes `app/docs/*`, so wording changes in the generated docs are not machine-checked and must be listed by hand.

## C. Unnecessary complexity

1. **The shared pills JSON read by packaged skills.** It's cheaper to:
   - keep each generator's map;
   - put this repo's labels in the per-project config the generic tools already have (the catalogue `doc` block, as with `doc.chrome`, and `model-data-states.config.json`), so shared defaults don't change;
   - add one jest test that the parent's map equals what the generators print.
2. **The states generator relabel.** The one live states page shows none of Fail, Warning, Open, Answered or Blocked; only "Pass" ×19. Defer it.
3. **The refine-a-feature and `_docs.scss` rule change.** No live child needs it.
4. **Wrapping `findingsTable` in `moj-scrollable-pane`.** `_docs.scss` already sets panes to `overflow: visible` in docs (doc-tables-full-width memory), so it does nothing.
5. **The count strip in four places:** child, parent block, What needs looking at, and the roll-up. Up to 7 tags in one cell.
6. **Three buckets.** The user framed it as two: need actioning and good to know. Ask whether "Not blocking" folds into one of them before building a third section everywhere.

## D. Missed child types and statuses

1. **Scenario gap types.**
   - `no-example-data`: 6 low gaps in CSA. These should take "No example", not "Not met".
   - `contradicts-rule`: not mapped.
   - `notAGap` and `resolvedGap`: present in all three catalogues and ignored by the builder.
2. **States pills.** Actor pills (grey) and evidence pills (Inferred is orange, not red) are not covered.
3. **Requirements pills.**
   - "First release" (green, 18 pills) clashes with Met.
   - "Exploration" is a scope tag on an h3, not an item status.
4. **The archived accessibility children have no `items` in the registry.** The CSoC readiness doc shows 8 "Gap" and 1 "Not met", but the parent shows Re-check with nothing listed. Q3 should say so.
5. **The parent's current "Later" grey pill** is not in the vocabulary table.
6. **Other users of the loader:** `/assessments` (`assessments.njk`) and `scripts/brief-status.js` also call `findAssessments`, and neither is reviewed.
7. **D lives in `archive/`** but is a live child. "Archived docs not changed" needs to say D is the exception.

## E. Amendments, ranked

1. Remove Bucket from the pill definition. Blocking comes only from the source rules:
   - register gap, change, question or dropped, unresolved
   - high-severity scenario gaps
   - Fail — A or AA
   - registry `blocking`, default true
   
   Add jest cases that pin CA-14 as blocking, registration at 5 and v4 allocation at 3.
2. Rebase on HEAD 5998e423 and drop the "wait for the other session" step.
3. Write a brief. Its Content table lists every relabel, header change and removal (including D's count line, "Decisions needed", "None." and "What we found"). Use `[Heading]`.
4. Leave the packaged generators' defaults alone. Supply labels through project config or repo-only blocks plus a parity test. If the defaults must change, run the full claude-skills routine.
5. Don't reverse the `.status` rule. Limit the "use `govuk-tag`" rule to assessment children and ask the user first.
6. Keep the Design exploration and Future release rows on the parent's Not blocking until Q1 is answered. Answer the user's actual question: passes become a count with a link to the child.
7. Give register `later` findings a subtype (`explore` or `future`), or keep them as two groups, before promising per-pill counts.
8. For scenarios:
   - Allow `later` only on pass or removed; a gap never goes to good to know.
   - Set it per scenario, or as a `doc.laterJourneys` list.
   - `no-example-data` → "No example".
   - Fixed and passing → "Met", with the "Fixed on" line kept.
9. Treat A/B/C → findings as a refine-a-feature re-run, so it legitimately sets `assessed`. List every count disagreement (item 7 of A) for the user.
10. Verification:
    - replace the snapshot check with a diff of the rebuilt HTML plus screenshots of the docs and `/assessments`;
    - get the user's agreement before updating `find-assessments.test.js`;
    - update CLAUDE-AGENTS.md "Feature assessments" and the feature-assessments memory.
11. Leave the count strip off the hand-written requirements doc, or say which unit it counts (requirements, or cells).
12. Defer the states and accessibility-review SKILL changes until those children are re-run.
13. Correct the "one meaning each" claim and the clash claim, fix the reused letters, and drop the pane wrap in docs.

I took no screenshots and didn't check the rendered A/B/C/D pages or mobile layout. The facts above come from `app/utils/find-assessments.js` (HEAD), `scripts/build-side-by-side.js`, `.claude/skills/ready-for-build/build-scenarios-doc.js`, `.claude/skills/model-data-states/data-states.js`, `scripts/package-skills.js`, `scripts/snapshot-v3.js`, `tests/lib/find-assessments.test.js` and `app/docs/_assessments.json`.