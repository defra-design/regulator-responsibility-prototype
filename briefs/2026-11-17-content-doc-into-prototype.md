---
title: Content doc into prototype
status: draft
started: 2026-11-17
area: Prototype tooling (briefs, change-copy-everywhere, check-copy)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Content doc into prototype

Saved for later on 17 Nov 2026; picked up 2 Dec 2026. The user chose option E and the export link was built (commit 0c1e69d5), then removed the same day: the user judged it would not be useful (2 Dec 2026). Findings: `findings.md` beside this brief.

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
- **Decisions already made:** The prototype stays in Nunjucks; it is not markdown-driven, because a markdown engine cannot handle its data-driven lists, persona views and case states. The content designer's markdown file is a request and a record that Claude applies, not the source a page renders from (user, 2 Dec 2026; evidence: `findings.md` beside this brief).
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

- **Existing component or pattern to reuse:** `brief` skill and Content table; `change-copy-everywhere` and its `find-copy.js`; `scripts/check-copy.js`; `record-a-change`; the Defra footer's links (`app/views/layouts/main.njk`) and the v4 feature flags on the home page.
- **Reuse across journeys or keep isolated:** v4 only (user, 2 Dec 2026). v3 can follow later.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Minimal: the content doc becomes a brief; no new scripts, two skill edits | | |
| B | Reliability-first: anchored apply with two checks; about 240 lines of new scripts | | |
| C | Designer round trip: sheet in, results written back into the same sheet | | |
| D | A plus: "Apply to" column with no v3+v4 option, one batched confirmation table, shared `app/lib` matches always a Decision, "Already applied" detection | Yes (workflow, 17 Nov 2026) | |
| E | Export link: a link in the v4 footer, behind a feature flag, downloads the page's wording as a `.md` file; the designer edits lines in place; Claude compares it with a fresh export to get old → new pairs, then applies them as in D | Yes (2 Dec 2026) | Built, then dropped: not useful (user, 2 Dec 2026) |

**Flow (option E):**
1. Content designer turns on the flag, opens the page in the state they want and selects the footer link. A `.md` file downloads: front matter (`url`, `version`, `exported`, `apply-to`) and one line per piece of wording.
2. They change wording in place, leave other lines as they are, and set `apply-to`.
3. Owner gives Claude the file. Claude exports the same URL fresh and compares line by line to get each old → new pair.
4. Claude locates each pair with `find-copy.js` (Ready, Decision, Already applied, Not found, Quote/dash differs) and the owner confirms one table.
5. Claude writes `briefs/<date>-content-<slug>.md` with the pairs verbatim in section 4, keeps the designer's file beside it, then steps 6–7 of option D.

## 4. Content

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| None | Export link removed (2 Dec 2026) | | |
| `app/routes.js` (`DOCS_SECTIONS`) | Docs index section title for the decision record | Decision records | User asked for the section in chat, 2 Dec 2026 |
| `app/routes.js` (`DOCS_SECTIONS`) | Docs index section description | Decisions the team has made about the prototype and how we work, and why. | Claude, written for the new section (user asked for it, 2 Dec 2026) |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | |

**Content designer check:** Not run.

## 5. Plan

- **Pages and files that change:**
  1. `app/assets/javascripts/content-export.js` — new: builds the markdown from `main` and downloads it.
  2. `app/views/layouts/main.njk` — on v4 pages with the flag on, adds the link to the Defra footer's links and loads the script. (v4 pages use the branded footer, not `v4/includes/footer.njk`.)
  3. `app/views/index.njk` — one item in the v4 feature flags.
  4. `app/routes/v4/cdp-migration.js` — the feature flags POST saves the new flag (one line).
  5. Later, after a trial export: `.claude/skills/brief/SKILL.md` — "Content doc" section for the apply side.
- **Must not change:** Any v4 page with the flag off; v3; check-copy's behaviour.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: the home page only (new flag item)
  - Pages to open: home page; a v4 list and a v4 details page with the flag on, then export each
  - Scenarios to walk: flag off (no link); flag on (link shows, file downloads, hidden tab panels included, table body rows left out)

## 6. Verification

Export link (plan items 1–4), 2 Dec 2026: built and checked as below, then removed at the user's request. Plan item 5 was not started. The record below is kept for reference.

- `npm test`: 20 suites, 275 tests pass; data and journey checks pass.
- Copy check: run by the commit hook.
- Snapshot compare (pages changed vs expected): 1142 pages, 2 changed. `/` adds the flag checkbox (expected). `/v4/certificates-of-compliance/admin-user/certificate-details` changed only in tab counts (Assigned to me 0 → 5, Assigned to team 65 → 60), from shared session state between captures, not this change: the link is off by default.
- Scenarios walked (Playwright): flag off → no link on v4; flag on → checkbox checked on the home page, no link on v3, link on `/v4/registration` and a registration details page; each downloads `<path>-<query>.md` with front matter and one line per piece of wording, table body rows left out.
- Commit: 0c1e69d5 (built); removed in the commit that follows it.
