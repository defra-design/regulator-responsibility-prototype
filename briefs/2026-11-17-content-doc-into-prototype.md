---
title: Content doc into prototype
status: draft
started: 2026-11-17
area: Prototype tooling (briefs, change-copy-everywhere, check-copy)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Content doc into prototype

Not started (user, 17 Nov 2026). Saved for later from a workflow exploration in chat on 17 Nov 2026; sections below hold its recommendation, not yet discussed or agreed.

## 1. Context and goal

- **Problem and trigger:** Content designers want to improve wording on prototype pages, but find it hard to find the right version, folder or state of a page in GitHub (user, 17 Nov 2026). We want them to hand over a file and have Claude transfer the agreed wording into the prototype.
- **Who:** Content designers (fill in the doc); the prototype owner (runs it with Claude).
- **User needs:** None — internal team tooling, not a regulator need. **Assumption**
- **Evidence:** User, 17 Nov 2026. Workflow findings (read-only, 17 Nov 2026): v3 has 349 templates and v4 105; the same wording often appears in v3 and v4 (e.g. "Submit offline payment" in `v4/registration/includes/payment-details-list.njk` and 4 v3 includes); some wording is built in JS (`app/lib/v4/allocation-workflows.js:124`).
- **Outcomes:** A content designer can get agreed wording into the prototype without opening GitHub, and can see which rows were applied, where, and why any were not.
- **Done looks like:** A 5-row trial doc goes in verbatim through one brief and one commit, with a Result for every row.
- **In scope:** A content doc format; applying it through a brief; per-row results; the change record.
- **Out of scope:** New scripts (`content-sheet.js`, `read-sheet.js`) — not needed until a trial shows it; writing results back into a Google Sheet — not verified; a template-path marker on pages — the URL already identifies the page; one row changing v3 and v4 together — they are independent.
- **Constraints:** Claude never writes or rewords copy; wording goes in verbatim; `scripts/check-copy.js` must pass without a `Copy-from-user` trailer; v3 and v4 are independent; v3 Option 2 and CSoC allocation are frozen.
- **Data:** Not applicable — no mock data changes.
- **Decisions already made:** None yet.
- **Assumptions:** Designers work from the hosted prototype URL. **Assumption**

**Clarity:** Not scored — brief not started.

## 2. Scenarios

From the workflow's checks against this repo (17 Nov 2026). Not yet run through `business-analyst`.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Current wording found once, in the URL's page or one of its includes | Ready: applied verbatim at file:line | Workflow, 17 Nov 2026 |
| S2 | Same wording in v4 and v3 (e.g. "Submit offline payment") | Only the URL's version changes; other version listed for information | Workflow, 17 Nov 2026 |
| S3 | Wording in a v4 page and in shared `app/lib/*.js` (e.g. "Search by organisation name or ID") | Decision row; never edited without the owner, as it would change v3 | Workflow, 17 Nov 2026 |
| S4 | Wording built in JS (e.g. `captionText: 'Unassigned ' + n + 's'`) | Not found: built in code; owner decides | Workflow, 17 Nov 2026 |
| S5 | Wording only shown after a POST, with data in it (grantSuccess banner, `v4/registration/registration-details.njk:77`) | Designer gives "How to see it" steps and a fragment without names; walked by hand at verify | Workflow, 17 Nov 2026 |
| S6 | Variable in the middle of a sentence (`Assigned to {{ a }} on {{ b }}`) | check-copy blocks it today; Decision row unless the one-line `agreedCopy()` change is made | Workflow probe, 17 Nov 2026 |
| S7 | Doc is stale: current wording gone, new wording present | Already applied | Workflow, 17 Nov 2026 |
| S8 | Doc is stale: neither found | Not applied: wording changed since the doc | Workflow, 17 Nov 2026 |
| S9 | Curly vs straight quotes, dashes, nbsp differ between doc and source | Flagged at locate time; designer confirms; nothing fixed silently | Workflow, 17 Nov 2026 |
| S10 | Row not marked Agreed | Skipped: not Agreed | Workflow, 17 Nov 2026 |
| S11 | Pipe or line break inside a cell | Decision row | Workflow, 17 Nov 2026 |

**Gotchas:** check-copy drops fragments containing `;`, so removed wording with entities (`&rsquo;`) is not checked — the per-row grep is the proof. Commits made on the GitHub web UI skip the hook and this flow.

**Questions for the team:**
1. Google Sheet (read through the Drive connector, pinned to a revision) or .xlsx files?
2. Make the one-line `check-copy.js` change for mid-sentence variables now, or wait until a row needs it?
3. Does Heroku deploy main automatically, so designers can see results at `/changes/content-<slug>`?

## 3. Approach

- **Existing component or pattern to reuse:** `brief` skill and Content table; `change-copy-everywhere` and its `find-copy.js`; `scripts/check-copy.js`; `record-a-change`.
- **Reuse across journeys or keep isolated:** Works across all versions; tooling only.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Minimal: the content doc becomes a brief; no new scripts, two skill edits | | |
| B | Reliability-first: anchored apply with two checks; about 240 lines of new scripts | | |
| C | Designer round trip: sheet in, results written back into the same sheet | | |
| D | A plus: "Apply to" column with no v3+v4 option, one batched confirmation table, shared `app/lib` matches always a Decision, "Already applied" detection | Yes (workflow, 17 Nov 2026) | |

**Flow (option D):**
1. Content designer fills one row per change from the hosted prototype and marks it Agreed.
2. Owner says "apply this content doc <link or path>".
3. Claude reads the Agreed rows exactly and locates each with `find-copy.js`: Ready, Decision, Already applied, Not found, or Quote/dash differs.
4. Owner confirms one table; only flagged rows need an answer. `content-designer` checks the new wording; findings go to the owner and designer.
5. Claude writes `briefs/<date>-content-<slug>.md` with the rows verbatim in section 4.
6. Snapshot before, one edit per row, per-row grep, `npm test`, snapshot compare, `check-copy.js`, open each URL.
7. One commit with `Brief:` and `Change:` trailers, applied and not-applied IDs in the body. Offer `record-a-change`. Print ID | Result | Commit for the sheet.

## 4. Content

Not needed: no prototype page wording changes. Column names for the content doc are to be agreed by the user before building:

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| `briefs/_content-doc.csv` | Header row | [Column 1] … [Column 8] | Placeholder — workflow suggested ID, Page URL, How to see it, Current wording, New wording, Apply to, Status, Notes |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | |

**Content designer check:** Not run.

## 5. Plan

- **Pages and files that change:**
  1. `briefs/_content-doc.csv` — header row only.
  2. `.claude/skills/change-copy-everywhere/SKILL.md` — "Batch from a content doc" note, about 15 lines.
  3. `.claude/skills/brief/SKILL.md` — "Content doc" section, about 30 lines, and "apply this content doc" in its trigger description.
  4. Optional: `scripts/check-copy.js` `agreedCopy()` also reads briefs with `{{…}}` stripped (1 line), plus one case in `tests/scripts/check-copy.test.js`.
- **Must not change:** Any prototype page; check-copy's existing behaviour for other briefs.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: none
  - Pages to open: none for the tooling; the trial's pages for the trial run
  - Scenarios to walk: S1–S11 with a 5-row trial doc

## 6. Verification

Filled in during the Verify step.

- `npm test`:
- Copy check:
- Snapshot compare (pages changed vs expected):
- Scenarios walked:
- Commit:
