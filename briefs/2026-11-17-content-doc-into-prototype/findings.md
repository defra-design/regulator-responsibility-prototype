# Findings: markdown content files, compared with the "Content doc into prototype" brief

Workflow run 2 Dec 2026 (5 agents: 3 readers, 1 assessment, 1 adversarial check). Read only: nothing in either repo was changed. Claims marked *(workflow, not re-checked)* come from one agent and were not opened again by hand.

Goal under test (user, 2 Dec 2026): a content designer writes in a markdown file that is easy to find, tagged to the page the change is on; the content is then updated, documented and easy to update again; and the change reaches every place it applies within that version folder.

## Answer

**Is it done differently?** Yes, at the root. In `content-driven-prototype` the markdown file *is* the page: an engine renders each screen from `content/<journey>/pages/<page-id>.md`. Here, copy lives in Nunjucks templates, includes, `app/lib` JS and package defaults. So a markdown file here can only be a **request and a record** that Claude applies. It can never be the source the page renders from.

**Do you need to change anything?** Yes. The brief was written for a different goal: a one-shot CSV or Sheet handover. It needs four changes:

1. **Format.** It proposes `briefs/_content-doc.csv`, a Google Sheet or .xlsx. Markdown is not an option.
2. **A findable home.** Content docs have no place to live and no naming rule that leads from a page to its file.
3. **A record that persists.** The doc is one-shot. After a run, nothing per page shows what changed.
4. **Reach within a version.** This is not defined, and a "whole version" reach would sweep in frozen folders. The brief's own example shows this.

## Brief stage

- **Status:** `draft`, and in practice still stage 1 (Context and goal). The body says "Not started (user, 17 Nov 2026)", Clarity is "Not scored", the Chosen column is empty, the Content columns are `[Column 1] … [Column 8]` and section 6 is empty.
- **Hook output is misleading.** The brief-status hook says "check every row … then ask the user to agree the brief". Every section differs from the template, so the hook treats them as filled. `nextStep()` never reads the brief's own Clarity line or its "Not started" marker (`scripts/brief-status.js:31-44`).
- **Open question 3 is already answered.** The live app auto-deploys from main (memory: heroku-deploy).

## How content-driven-prototype does it

- **One file per screen.** YAML frontmatter holds hint, options, errors and button. The first `# Heading` is the H1, and the body is markdown plus `:::` blocks for components. No HTML is allowed in the file (`content/README.md`; `app/lib/journey-engine/loader.js`).
- **The URL is the path.** `/<journey>/<page-id>` is served from `content/<journey>/pages/<page-id>.md`. Edits show on the next request, with no restart.
- **Shared pages.** A file in `content/shared/` updates every journey that uses it, across the whole repo. A Claude PreToolUse hook asks before Claude writes there (`.claude/hooks/guard-written-copy.sh`). A journey's own pages are not gated.
- **Copy variants.** A `page~b.md` file holds other wording. The loader refuses a variant that changes logic.
- **Handoff.** `handoff: YYYY-MM-DD` in `journey.yaml` makes CI tag the commit. The tools page shows "Changed since handoff", and a frozen copy is served at `/handoffs/<journey>/…`.
- **Tests.** Tests read copy through `copyOf()`, so rewording never breaks a test.
- **What it cannot reach:** hand-coded `app/views` pages, copy in JS, chrome includes, copy in `journey.yaml`, and data-driven lists (it has no loop block). For this repo, adopting the engine would mean rebuilding about 460 templates.

## The six goal points

| # | Goal point | content-driven-prototype | This brief (option D) | Gap here |
|---|---|---|---|---|
| 1 | Markdown, easy to find | Strong: the path follows the URL | Not met: CSV or Sheet, with no home and no index. Briefs are 43 files listed by status only (`app/routes.js` listBriefs) | Format, and a naming rule from page to file |
| 2 | Tagged to the page | Strong: the file is the page | Met by URL: "Page URL" and "How to see it" columns, plus `find-copy.js --pages` | A URL is where the designer saw the wording. It does not give every file that renders it: `/v4/registration` draws on 15 templates plus `app/lib/v4/allocation-workflows.js` *(workflow, not re-checked)*. `--pages` misses layout imports and route-rendered pages |
| 3 | Content updated | Strong: save, and it shows | Met: find-copy locates, one batched table, verbatim edit, then tests, snapshot and copy check | Two known misses, already flagged as rows: wording built in JS (S4) and wording wrapped across lines (find-copy matches one line at a time) |
| 4 | Documented | Partial: git tags, "Changed since handoff" and frozen handoff copies. No reason or requester per change | Strong: dated brief, `check-copy.js` on commit, `Brief:` and `Change:` trailers, `/changes/<slug>` | The record is split over a done brief, a commit and a change record. Nothing on the page's side points to it. **This repo is ahead here, so keep its mechanism** |
| 5 | Easy to update again | Strong: edit the same file | Not met: the doc is one-shot. Once the brief is `done`, check-copy ignores it (`scripts/check-copy.js` agreedCopy). The wording sits in three places | No living per-page file. Even with one, templates stay the source and can change under it, so a re-run will always depend on "Already applied" and "Wording changed since the doc" (S7, S8) |
| 6 | Every place in the version | Weak: wording repeated across pages is copied into each file. `content/shared` is repo-wide, which would break v3/v4 independence | Partial: see below | See below |

## Goal 6 in detail: reaching every place in one version

**What already exists.** `change-copy-everywhere` already has the radius. Step 4 offers one option per folder ring, smallest first, with match counts. Code, data and docs are a separate question, and the default is none (`.claude/skills/change-copy-everywhere/SKILL.md:129-150`). So the gap is not new values for "Apply to". The gap is **mapping the designer's column onto those rings, with a default**.

**Wording repeats within a version.** In a sample of about 11 strings, wording usually appeared in 2 to 8 files per version *(workflow, not re-checked)*. For example:

| Wording | v4 | v3 |
|---|---|---|
| "Back to all submissions" | 3 files | 14 files |
| "The organisation has been notified by email." | 4 files | 11 files |
| "Submit offline payment" | 1 file | 4 files |

**What a "whole version" reach would get wrong:**

- **Frozen folders are inside the version.**
  - One of the 4 v3 copies of "Submit offline payment" is `v3/cdp-migration/registration/includes/payment-details-list.njk`.
  - `app/views/v4/VERSION.md:12-14` says Option 2 (`v3/cdp-migration/`) "is frozen there as the agreed design v4 was built from".
  - v3 CSoC allocation is frozen too (CLAUDE.md).
  - The skill's default excludes are only v0–v2 and the change logs.
- **Other folders that would be swept in.** `v3/archive/` holds 15 `.html` explorations and `v4/explorations/` holds more. Also, `check-copy.js` only diffs `*.njk` (`scripts/check-copy.js:32`), so changes to the v3 `.html` files are not checked at commit.
- **Version-owned copy outside the views.** `app/lib/v4/*.js` is v4-only. For example, `captionText: 'Unassigned ' + n + 's'` at `app/lib/v4/allocation-workflows.js:124`. Route files hold wording too: error messages in `app/routes/v4/cdp-migration.js` *(workflow, not re-checked)*. Both land in the "Code" bucket, which defaults to out of scope.
- **Copy shared by v3 and v4.** `coc-report.js`, `app/lib/data/certificates.js` (cancel reasons) and `navigation.js` are shared. Brief S3's example is out of date: `app/lib/allocation-workflows.js` is now v3-only, and v4 requires its own `app/lib/v4/allocation-workflows.js`.
- **Chrome outside `vN/`.** `layouts/v3.njk`, `layouts/v4.njk` and `includes/` sit in `app/views`. The "whole of v4" ring misses them, and the next ring up pulls in v3.
- **A grep hit is not a rendered place.** `successTitle: 'Submission has been granted'` in `app/lib/v4/allocation-workflows.js` is never read by a v4 template. "Unassigned submissions" renders but has no literal match.

## What to take from content-driven-prototype, and what not

**Worth borrowing:**

- **The URL-to-path naming idea**, for where content files live, so a page leads to its file. This is a naming rule only, not the engine. v4 needs a rule for route-rendered pages, because there are 72 `res.render` calls in `app/routes/v4` *(workflow, not re-checked)*.
- **A per-page "what changed" view.** Its handoff shows a page's copy as it was handed over. Here, two unused hooks for this already sit in the layouts:
  - `page-context-card.njk` shows a per-page modal from each v3 feature folder's `scenarios.json`. This is v3 only.
  - A hidden "View page changes" button and an imported `changelogModal` macro are in `layouts/v3.njk` and `layouts/v4.njk`. The macro is called only from v1 pages.

**Not worth adopting:**

- **Markdown as the rendering source.** It would mean rebuilding the templates, and it breaks the minimal-change rule and the v3 single-data-source rule.
- **A repo-wide shared folder.** It would cross v3 and v4.
- **The PreToolUse guard hook.** `check-copy.js` at commit already blocks wording that is not agreed.
- **Copy variants, handoff tags and `copyOf()` tests.** Copy variants need the engine. No test here hard-codes page copy *(workflow grep, not re-checked)*, so rewording does not break `npm test`. The snapshot compare is the real gate.

## Decisions for you

None of these is settled. They are the questions the brief needs answered before section 3 can be chosen.

1. **Source or record?** Confirm that the markdown file here is a request and a record that Claude applies, not a source the page renders from.
2. **Granularity.** One content file per page URL, or one per feature folder per version? Per page is easier to find from a URL. Per folder suits goal 6, because version-wide wording appears in one place.
3. **Home.** Where do the files live, and are they served on the hosted site?
   - A subfolder of `briefs/` is not read by brief-status or check-copy. That is good, because old wording would not count as agreed forever.
   - But `/docs/briefs/:file` serves only top-level briefs (`app/routes.js`), so designers could not see the files without a new route.
   - A new library folder needs your agreement (CLAUDE-AGENTS.md).
4. **Living record.** Should each file keep a log of rows already applied (date, commit, change slug) under the rows still to apply? This is the workflow's "option E": D's apply flow, run from a per-page file that persists. It needs no change to `check-copy.js`, because the rows still pass through a normal dated brief.
5. **Default reach.** What does the "Apply to" column default to: the page, the feature folder or the whole version? Which folders are always excluded? Candidates: `v3/cdp-migration/`, v3 CSoC allocation, `v3/archive/`, `v4/explorations/`. Does `app/lib/v4` and `app/routes/v4` copy count as v4?
6. **Link from the page.** Should a page link to its content file, perhaps by reusing the hidden "View page changes" button? Section 1 rules out a page marker, saying "the URL already identifies the page". The evidence above does not support that reason.
7. **Column names.** Still `[Column 1] … [Column 8]`. The workflow suggested ID, Page URL, How to see it, Current wording, New wording, Apply to, Status, Notes. These are not agreed.

## Smaller corrections for the brief and skills (when you agree them)

- **Section 1 evidence.** Update the template counts: v3 has 333 `.njk` plus 15 `.html`, and v4 has 114 `.njk` (17 Nov said 349 and 105).
- **Section 2.** Replace S3's example with a lib that really is shared. Add scenarios for: several copies in one version, a match in a frozen folder, v4-only JS or route copy, and a second request for a page already changed. Then run `business-analyst`.
- **`brief` skill step 7.** It says check-copy proves each wording "matches the prototype exactly". It does not: check-copy only checks the staged diff against open briefs. The per-row grep and find-copy's re-run are the real proof.
- **`brief-status.js`.** Optional: make the draft step read "Clarity: Not scored" so a brief like this one is not reported as ready to agree.

## Not checked

- `content-driven-prototype` was read but not run: no `npm run dev`, no tests.
- Within-version duplication was sampled on about 11 strings, not measured across all folders.
- The `{{ }}` mid-sentence block in check-copy (S6) was read from code, not run against a staged diff.
- No page was opened in a browser.
