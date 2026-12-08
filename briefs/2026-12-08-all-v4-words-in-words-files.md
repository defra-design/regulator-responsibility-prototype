---
title: All v4 words in words files
status: building
started: 2026-12-08
area: v4, all of app/views/v4 except explorations/ and current-service/, and the v4 routes and lib (app/routes/v4/, app/lib/v4/)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# All v4 words in words files

Starts only after the CSoC proof of concept is complete (user, 8 Dec 2026): `briefs/2026-11-17-content-doc-into-prototype.md` and `briefs/2026-12-08-one-home-per-word.md`, both done. Agreed by the user, 8 Dec 2026. Build started 8 Dec 2026.

## 1. Context and goal

- **Problem and trigger:** Wording in v4 lives in three places: words files (`.content.md`), templates (`.njk`) and JS (routes, `app/lib/v4/`, data). A content designer cannot tell where to go to change a word. On 8 Dec 2026, 26 of 138 v4 templates had a words file. The trigger was a comparison with `nrf-prototypes`, where every page's words are in one markdown file (chat, 8 Dec 2026). The user wants it "100% consistent that all content lives in this file and we dont get any confusion about where to go" (user, 8 Dec 2026).
- **Who:** Content designers, who change wording in the words files at `/content/<page path>`. The prototype owner, who applies the changes.
- **User needs:** None. This is internal team tooling, not a regulator need. **Assumption**
- **Evidence:** User, 8 Dec 2026. Option F of `briefs/2026-11-17-content-doc-into-prototype.md` (user, 4 and 7 Dec 2026): each v4 page's wording lives in a words file beside its template, and pages without one "move when someone works on them". This brief replaces "when someone works on them" with "all of v4". Count of v4 templates with and without a words file: chat, 8 Dec 2026.
- **Outcomes:** A content designer changes any word that v4 shows by opening its words file, and never needs a template or a JS file. No new words get written straight into a v4 template.
- **Done looks like:** A test in `npm test` finds no words written straight into a v4 template, and no wording left in v4 JS. The snapshot compare shows every v4 page with the same words and markup as before.
- **In scope:**
  - Every template under `app/views/v4/`, except `explorations/` and `current-service/` (user, 8 Dec 2026).
  - Wording written in v4 JS: route error messages, tab labels and captions in `app/lib/v4/allocation-workflows.js`, and status labels from data. JS reads the words files with `load()` from `app/lib/page-content.js` (user, 8 Dec 2026).
  - A test that fails when a v4 template has words written straight into it (user, 8 Dec 2026).
- **Out of scope:**
  - v3. It is kept as a record (memory `project-v3-kept-as-record`).
  - `app/views/v4/explorations/` and `app/views/v4/current-service/`, their routes (`app/routes/v4/explorations/`, `app/routes/v4/current-service.js`) and `layouts/v4-current-service.njk`. They are old and redundant (user, 8 Dec 2026, second change). The test lists them as exceptions.
  - Changing any wording. Every word moves character for character.
  - A markdown page engine, and the other ideas from the nrf comparison (user, 8 Dec 2026).
  - Merging duplicate words across words files. That is `briefs/2026-12-08-one-home-per-word.md`.
- **Constraints:**
  - What every v4 and v3 page shows must not change. The snapshot compare must show no change in words or markup.
  - v3 and v4 share data and helpers (`app/lib/data/`, `app/lib/state/`, `app/lib/coc-utils.js`; `app/views/v4/VERSION.md`). v3 must keep working unchanged.
  - Words files keep their template's name (`app/views/v4/VERSION.md`, "Naming and folders").
  - `tests/lib/page-content.test.js` checks that every key a template or route asks for is in the words file it loads.
  - Feature flag words go in their own group, between START and END comments (memory `feedback-flagged-words-marked`).
- **Data:** No data records change. Status labels that v4 shows straight from data values are looked up in a words file, as the CSoC status tags already do (option F, plan item 6).
- **Decisions already made:**
  - Each v4 page's wording lives in a `.content.md` file beside its template. The prototype stays in Nunjucks, with no markdown engine (user, 4 Dec 2026).
  - Shared wording has one home, and a page never overrides it (user, 4 Dec 2026, option F).
  - The scope is all of v4 except `explorations/` and `current-service/`, starting after the CSoC proof of concept. **Changed 8 Dec 2026 (user):** the first answer included them; the user then left them out as old and redundant. JS wording moves too. A failing test keeps it complete (user, 8 Dec 2026).
  - The proof of concept is complete when both `briefs/2026-11-17-content-doc-into-prototype.md` and `briefs/2026-12-08-one-home-per-word.md` are done (user, 8 Dec 2026).
  - Wording that comes from JS shared with v3 (`app/lib/data/`, `app/lib/coc-utils.js`): v4 looks it up in a v4 words file, as the CSoC status tags already do. The shared JS stays as it is, so v3 does not change (user, 8 Dec 2026).
  - The test counts as words: any visible text between tags, and text in macro params such as `text:`, `html:`, `titleText:`, `label:`, `hint:` and `caption:`. Class names, links, field names and option values are not words (user, 8 Dec 2026).
- **Assumptions:**
  - The `macro.njk` wrappers hold no words, so they need no words file. **Assumption**

**Clarity (8 Dec 2026, round 2):**

```
Goal and outcomes   0.9 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

From `business-analyst`, 8 Dec 2026. "POC" means `briefs/2026-11-17-content-doc-into-prototype.md`. "1R" means section 1 of this brief.

**Complexity:** about 60 templates with words to move, once explorations (about 22) and current-service (about 17) are left out (user, 8 Dec 2026). By area: registration about 11, manage-organisation about 10, packaging data about 8, approved persons about 6, manage-account 5, shared includes about 15, submission history 3. About 10 v4 JS files hold words: `allocation-workflows.js` (139 regex matches), `cdp-migration.js` (46), `certificates-of-compliance.js` (27), `allocation-layer.js` (5, the hardest: sentences joined in code), and others. 2 layouts or includes outside `app/views/v4` show on the v4 pages in scope (`layouts/v4.njk`, `includes/page-context-card.njk`); `layouts/v4-current-service.njk` is out of scope. Most of the build is mechanical. The risk is in the test, and in words that JS builds. Counts come from regex matches and are approximate.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Sentence built in JS from a noun and a number, with a plural (`'Enter how many ' + wf.copy.noun + 's to assign'`, "There is/are only N") | The words file holds whole sentences with `{noun}` and `{count}` gaps, and the plural as a gap or as two keys. Same text for 0, 1 and many, in the error summary and the inline error | `app/lib/v4/allocation-layer.js:788-791,883,890-891`; POC section 6 |
| S2 | Plural `{n_s}` in tab summary text (`'pending submission{n_s}'`) | Same text for 1 and many. `fill` leaves `{n_s}` for the code to fill later, as it already does | `allocation-workflows.js:216-219`; `page-content.js:55-57` |
| S3 | Words inside a template expression (`result{{ "s" if … }}`, `{% set backLinkText = "Back to home" %}`) | The test counts strings inside `{{ }}` and `{% set %}` as words. They move to the words file | `registration/index.njk:19,80` |
| S4 | Page title with a conditional prefix (`{% if searchError %}Error: {% endif %}…`) | An `errorPrefix` key plus a title. The same `<title>` with and without an error. Both error variants are in the snapshot | `registration/index.njk:10-12`; `one-home-per-word.md` |
| S5 | Same template, admin user and basic user (basic user "Your tasks" labels, "Assigned to me" tab, holder messages) | Both personas' words are in words files, under keys a content designer can tell apart | `allocation-workflows.js` (`adminTabs`, `ownWorkTabs`); POC section 6 |
| S6 | Success banners and errors after a POST (assign, accept, cancel, validation) in registration, packaging data, approved people and manage organisation | Every banner and error is in a words file. The check covers the post-action states, which a plain page snapshot misses | POC section 6 (53 action states); `page-messages.njk`; `list-messages.content.md` |
| S7 | Feature-flag words in templates not yet moved (`a21-previous-submissions`, `a21-cancelled-tab`, `area-filter`, `registration-details`, `submission-details`, `historical-submissions`) | Each flag's words go in their own group between START and END comments. The page is unchanged with the flag off and on. Each flag gets a flag-on check, because the snapshot does not reach flags | Memory `feedback-flagged-words-marked`; POC section 6 |
| S8 | Words JS takes from shared v3/v4 data (statuses, `displayStatus`, cancel reasons, material names, producer-type labels) | v4 looks each value up in a v4 words file. The data and v3 stay as they are. A missing value fails a test. Registration, re-submission and CSoC words stay in separate groups | 1R; `status-tags.content.md`; `tests/lib/page-content.test.js:116-121`; CLAUDE.md "never blur the two vocabularies" |
| S9 | A data value the words file does not list (a new status or material) | Decide: fail loudly, or show the raw value | `page-content.test.js:117`. **Assumption** |
| S10 | Words from `t()` in the `defra-internal-frontend` macros (status tag, pagination, search, header) | v4 already reads `v4/includes/defra-internal-frontend.content.md`. A test checks it has every key `WORDING` has, so no v4 page loses words silently | `app/lib/defra-internal-frontend.js:35-42`; `page-content.js:66-72` |
| S11 | `t()` runs outside a request (a test, a script, the snapshot tool) | `isV4()` is false there, so the check must run inside the middleware | `page-content.js:68-72` |
| S12 | Chrome v4 shows from outside `app/views/v4` (`layouts/v4.njk`, `layouts/v4-current-service.njk`, `includes/page-context-card.njk`, `branding.js`, `navigation.js`, `changelog-modal.njk`) | Question 1. If in scope, v3 must stay byte-identical | `layouts/v4.njk:2,33,48,53`; POC section 5 |
| S13 | Macro used by several pages (`details-*`, `history-table`, `list-cancelled-table`, `list-report-download-button`) | The macro reads `params.words` or loads its own file. The key test checks every page that imports it | `page-content.test.js:53-82` |
| S14 | Include shared by several areas (`v4/includes/allocation/*`) | One words file per include. `/content` shows it as shared and lists every page it reaches | POC section 5; `content-view.js:35-46` |
| S15 | Include chosen at render time (`allocationPanelInclude`, a tab's `include`) | The test and `/content` follow the named variables | POC section 6; `page-content.test.js:15` |
| S16 | Page whose words come from the template and a route (`res.render(…, { title, heading })` in `cdp-migration.js:2039-2740`) | The route loads the page's words file with `load()`. The page's words stay in one file | POC section 5; `content-view.js` |
| S17 | Word a route reads under a key chosen by data (`words.tabs[id]`, `words.submissionStatus[status]`) | The key test cannot see these, so each lookup gets its own test, as the tab and status tests do | `page-content.test.js:94-121`; `allocation-workflows.js:94` |
| S18 | **Out of scope (user, 8 Dec 2026).** Explorations that reuse current-service or shared templates (regulator index options, organisation view cards) | An exploration's own words are in its own file. Words it shares with a real page are read from that one file, never copied | `VERSION.md:32-48`; `cdp-migration.js:2039` |
| S19 | **Out of scope (user, 8 Dec 2026).** `current-service/` pages (copied from the live service, short-term) | Words move character for character, including the live service's spelling | 1R; `VERSION.md:68` |
| S20 | Email preview and email pages | Sender, headers and body each have one home. HTML in words stays HTML and is not escaped | `one-home-per-word.md`; POC section 6 |
| S21 | Words that are partly data (names in headings, dates, counts, references) | Only the fixed part moves, with `{gap}`s for the data | POC option F |
| S22 | A content designer removes or mistypes a `{gap}` | Nothing catches it today. Decide whether the new test checks that the gaps match what the code fills | POC section 6. **Assumption** |
| S23 | `aria-label`, `title`, `alt`, `placeholder`, button `value=`, `<title>`, `visuallyHiddenText:`, `legend:`, `summaryText:`, `prefix:`/`suffix:`, `errorMessage:` | The test counts these as words too | 1R; `check-copy.js:30`. **Assumption**: the 1R list is not complete |
| S24 | Things the test must not flag: class names, hrefs, `name=`, option `value:`, macro paths, numbers, `&nbsp;`, punctuation, comments | A short exceptions list, with one reason per entry. A template with only these needs no words file | 1R; `check-copy.js` `clean()` and `visible()` |
| S25 | The test checks whole files, not the diff | It needs a starting point: every v4 template clean at once, or a list of folders not yet moved that shrinks to nothing | 1R. **Assumption**: question 3 |
| S26 | `/content/<page>` for pages that had no words file | Every page has one, or says it holds no words | `content-view.js:46`; POC section 4 |
| S27 | A words file with no template beside it (`defra-internal-frontend.content.md`, `materials.content.md`) | Shown as shared. A test finds a words file nothing reads | POC section 6. **Assumption** |
| S28 | Folder and name rules for the new files | Each follows `VERSION.md` "Naming and folders" | `VERSION.md:70-81` |
| S29 | `check-copy.js` on each move commit | Moved words cancel out. Pieces it cannot trace are listed in the Content table, as the POC did (115 pieces). Smaller commits keep each list short | POC sections 4 and 6; `check-copy.js:110` |
| S30 | Snapshot compare | 0 pages differ in words or markup. Whitespace differences are listed and explained. Flag, POST-error and persona states are added to the check | POC section 6; 1R |
| S31 | An edit to words JS reads (tab specs, route code) shows on reload | Words are read per request, not cached when the app starts. Each module constant with words becomes a function, as the POC did for `cancelledTabSpecs(words)` | POC section 6; `allocation-workflows.js:215-229,491-503` |
| S32 | Same word with two meanings or in two places in the new files | Not merged here (that is `one-home-per-word.md`). New files follow its sorting | 1R; `one-home-per-word.md` |
| S33 | The POC briefs are still being built in the same files | This brief starts only when both are done | 1R; git status |
| S34 | v3 untouched | v3 renders the same bytes. Shared JS (`app/lib/data/`, `coc-utils.js`, `state/`, `WORDING` in `defra-internal-frontend.js`) is not edited | 1R |

**Gotchas:**
- The key test only sees keys written as `words.a.b` after `pageContent("…")` or `load('…')`. Keys chosen by data need their own tests.
- The test matches a variable name even inside a comment, so the shared variable is `commonWords`, never `common`.
- `load()` fails on an empty value. Blank words need `""`, and trailing spaces need quotes. Some tab specs use `emptyText: ' '`.
- `check-copy.js` only sees JS keys that end in label, text, title and so on. Words under other keys (`noun`, `type`, `name`) slip past. The new test must not copy that limit.
- `cdp-migration.js` mixes data and words. A `label:` can be a tab name (words) or an option in a nation list (data?). See question 4.
- A string inside a Nunjucks expression is invisible to a check that only reads text between tags. The test needs to read `{{ }}` and `{% %}` string literals.
- Moving words can change the whitespace round inline elements (the POC saw 20 pages).
- A macro called by another macro cannot see the page's variables. Each new macro that takes words needs the `params.words` pattern.
- No new npm package is expected.

**Questions for the team:** answers from the user, 8 Dec 2026.
1. **Answered:** yes. The words v4 shows from layouts and chrome move into v4 words files, and v3 keeps rendering exactly as now.
2. **Answered:** no. Prototype-only words (page-context cards, the changelog modal, feature-flag labels) stay where they are. The test lists them as exceptions.
3. **Answered:** the test lands first, with a list of folders still to move. Each area moves in its own commit and leaves the list. Done when the list is empty.
4. **Answered:** tab and lane labels, status labels and tags, and nation and region labels move. Example text that belongs to a record (notes, reasons) stays as data in `app/data`. Only fixed lists, such as the reason options a regulator picks from, move (user, 8 Dec 2026, second round).
5. **Answered:** the JS check flags any string of two or more words in v4 routes and lib, with a short exceptions list.
6. **Answered:** yes. A whitespace-only difference is accepted if it is listed in the brief.
7. **Answered:** fail loudly. The page shows an error naming the file and the missing value, and a test lists every known value.
8. **Answered:** yes. The test fails if a words file's `{gaps}` do not match what the code fills.

The questions as asked:
1. Are the v4 layouts and chrome outside `app/views/v4` in scope (`layouts/v4.njk`, `layouts/v4-current-service.njk`, `includes/page-context-card.njk`, `branding.js`, `navigation.js`, `changelog-modal.njk`)? (S12)
2. Do prototype-only words move (page-context cards, the changelog modal, feature-flag panel labels)?
3. One pass, or the test first with a shrinking list of folders still to move, then one area at a time? (S25, S29)
4. What counts as data in JS: nation and region option labels, `displayStatus` and tag maps, lane and tab definitions in `cdp-migration.js`, example text in `app/data`?
5. Does the JS check scan for any string of two or more words (with an exceptions list), or only listed keys?
6. Is a whitespace-only difference in the snapshot acceptable if it is listed, as in the POC?
7. A data value missing from the words file: fail loudly, or show the raw value? (S9)
8. Should the test also check that a words file's `{gaps}` match what the code fills? (S22)

## 3. Approach

- **Existing component or pattern to reuse:** the words files and their loader (`app/lib/page-content.js`: `pageContent()`, `load()`, `fill`), the key test (`tests/lib/page-content.test.js`), the `/content` view (`app/lib/content-view.js`), and `check-copy.js`'s rules for what is not wording (`clean()`, `visible()`). Moving words follows the CSoC proof of concept: one words file beside each template, a shared include's words beside the include, and JS reading words per request (`cancelledTabSpecs(words)`). The Nunjucks parser is already installed (`nunjucks.parser.parse`). It splits a template into visible text (`TemplateData`) and string values with their key (`Pair text: "Save it"`, `Set b = "Back to home"`), checked 8 Dec 2026.
- **Reuse across journeys or keep isolated:** shared. One test covers all of v4 in scope. Shared includes keep one words file read by every area that uses them (S14).

The options are only about how the test finds words. Moving the words is the same in each.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | **Line-by-line patterns**, as `check-copy.js` does: text between tags, and values of keys ending in label, text, title and so on. JS: the same patterns. Quick to write, but misses words inside `{{ }}` and `{% set %}` (S3), words under other keys such as `noun` (gotchas), and joined sentences (S1). Does not meet the user's answer to question 5 | | |
| B | **Read templates with the Nunjucks parser, and JS strings with a pattern.** Templates: visible text and `aria-label`, `alt`, `title`, `placeholder` (S23) from `TemplateData`; every string value in `{{ }}`, `{% set %}` and macro params, except values under keys that are never words (`classes`, `href`, `name`, `id`, `value`, `attributes`…; S24). JS in `app/routes/v4/` and `app/lib/v4/`: any string of two or more words (question 5), with a short exceptions list. Plus: a list of folders not yet moved that shrinks to nothing (question 3), every data value a words file looks up (question 7), and `{gaps}` matching what the code fills (question 8). No new package | Yes. It finds every case the scenarios name, using tools already installed | Yes (user, 8 Dec 2026) |
| C | **Check the rendered pages.** Render every v4 page in every state, and fail if any text on the page is not in a words file. Catches chrome and `t()` words too, but only for states the run reaches: flags, POST errors and personas need setting up (S6, S7), it is slow, and data in a gap makes matching unreliable | | |

## 4. Content

No wording is added, changed or removed. Every word moves from a template or JS into a words file, character for character.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Every v4 page in scope | All wording | Moved verbatim into the words file beside its template, or beside the shared include that shows it | Each page's current template, include or JS |
| Every v4 page in scope | Pieces `check-copy.js` cannot trace as moved (page titles, words chosen by a condition, sentences with data, joined JS strings) | Listed in this table in the commit that moves them, one row per area, as the CSoC proof of concept did. Each must be unchanged on the page, shown by the snapshot compare | Each area's commit |
| Registration (`v4/registration/` and its `includes/`) | Pieces `check-copy.js` cannot trace as moved: page titles, words chosen by a condition, sentences with data or a link, the section names of the new words files. Each is unchanged on the page: snapshot compare and action states against a true before, 8 Dec 2026 | Re-submission · Submission type · Not provided · Submission details · Page title, back link, reason, buttons and error title · Error: · Why are you cancelling this registration? - · - GOV.UK · Page title, back link, question, buttons and error title · Grant registration - · Accept re-submission - · Are you sure you want to grant this registration? · Organisation summary · Not listed · View on Companies House register · To view a summary of the organisation, brand and partner details and any previous submissions, · log in to Power BI · Feature flag only: Filtering submissions by area · Fee table · Offline payment form · Feature flag only: Use tree view to display re-submissions and previous submissions · Previous submissions, · View submission · Completed tab notice and table · Showing submissions from the last 12 months. Find historical submissions on the · organisation details page · First submission · Page title, heading and back link · Manage registration submissions – pEPR – GOV.UK · This list shows the current pending submissions and the latest actioned submissions. To view older submissions · Search and search results · for " · Producer type navigation and download · Query registration - · Refuse registration - · Reject re-submission - · Why are you refusing this registration submission? · Page title, back link and caption · Banners after a decision · Submission has been granted · 's submission has been granted · 's re-submission has been accepted · Submission has been refused · 's registrationsubmission has been refused · 's re-submission has been rejected · Payment details and comments · Decision buttons and back link · Grant registration · Refuse registration · Feature flag only: Showing previous submissions on the current submission · Why are you cancelling this registration? - - GOV.UK · - - GOV.UK · To view a summary of the organisation, brand and partner details and any previous submissions, log in to Power BI . · Sub-total · Total outstanding · Previous submissions, : View submission from · Showing submissions from the last 12 months. Find historical submissions on the organisation details page . · Error: Manage registration submissions – pEPR – GOV.UK · This list shows the current pending submissions and the latest actioned submissions. To view older submissions log in to Power BI . · result for " ". · Search results · Query registration - - GOV.UK · Enter a note · 's re-submission has been accepted 's submission has been granted · 's re-submission has been rejected 's registrationsubmission has been refused · Organisation details | `app/views/v4/registration/` templates, moved verbatim; section names written for the new words files |
| Packaging data (`v4/packaging-data/` and its `includes/`) | Pieces `check-copy.js` cannot trace as moved: page titles, words chosen by a condition, sentences with data or a link, the section names of the new words files. Each is unchanged on the page: snapshot compare and action states against a true before, 8 Dec 2026 | No · Re-submission · Not provided · Submission type · Page title, back link, question, buttons and error title · Error: · Accept submission - · - GOV.UK · Organisation summary · To view a summary of the packaging data and any previous submissions, · log in to Power BI · Feature flag only: Filtering submissions by area · Feature flag only: Showing previous submissions on the current submission · Feature flag only: Use tree view to display re-submissions and previous submissions · Previous submissions, · View submission · Completed tab notice and table · First submission · Page title, heading and back link · Manage packaging data submissions – pEPR – GOV.UK · Banner after a decision · You have · 's packaging data submission. · Search and search results · for " · Producer type navigation and download · Page title, back link, reason, buttons and error title · Why are you querying this packaging data submission? - · Page title, back link, reason, question, buttons and error title · Reject submission - · We'll use this information in an email to · and add it to the submission details. · the submitter · Page title, back link and caption · Banners after a decision · Submission details · Submission details - · submission period · Reason for query · Warning, decision buttons and back link · cannot resubmit until this submission has been actioned. · Accept submission - - GOV.UK · To view a summary of the packaging data and any previous submissions, log in to Power BI . · Previous submissions, : View submission from · Error: Manage packaging data submissions – pEPR – GOV.UK · You have 's packaging data submission. · result for " ". · Search results · Why are you querying this packaging data submission? - - GOV.UK · Reject submission - - GOV.UK · We'll use this information in an email to and add it to the submission details. · Enter a note | `app/views/v4/packaging-data/` templates, moved verbatim; section names written for the new words files |
| Approved persons (`v4/approved-persons/` and its `includes/`) | Pieces `check-copy.js` cannot trace as moved: page titles, words chosen by a condition, sentences with data or a link, the section names of the new words files. Each is unchanged on the page: snapshot compare and action states against a true before, 8 Dec 2026 | Transfer · Page title, back link, question, buttons and error title · Error: · Accept application - · - GOV.UK · 's application? · Completed tab notice and table · Showing applications from the last 12 months. Find historical applications on the · organisation details page · Not provided · Page title, headings and back link · Banner after a transfer · You’ve transferred · to the · Page title, back link, reason, buttons and error title · Reject application - · Page title, back link, question, reason, buttons and error title · Accept application - - GOV.UK · Showing applications from the last 12 months. Find historical applications on the organisation details page . · You’ve transferred to the · Error: Reject application - - GOV.UK · Error: Transfer - GOV.UK | `app/views/v4/approved-persons/` templates, moved verbatim; section names written for the new words files |

**Wording to remove:** none.

**Content designer check:** Not needed. No wording is added, changed or removed, so there is nothing to check for consistency. Duplicate words across files are for `briefs/2026-12-08-one-home-per-word.md`.

## 5. Plan

- **Pages and files that change:**
  1. **The test, first commit.** New `tests/lib/v4-words-only.test.js` (option B). It reads every `.njk` under `app/views/v4/` (except `explorations/` and `current-service/`) and `layouts/v4.njk` with `nunjucks.parser.parse`, and fails on visible text, on `aria-label`, `alt`, `title` and `placeholder` values, and on string values in `{{ }}`, `{% set %}` and macro params, except under keys that are never words. It reads every `.js` under `app/routes/v4/` and `app/lib/v4/` (except `routes/v4/explorations/` and `current-service.js`) and fails on any string of two or more words. Each exception (prototype-only words, non-word keys) has a one-line reason. A `NOT_YET_MOVED` list holds the folders and files still to move, so the test passes on the first commit.
  2. **The test, extra checks.** Every data value a words file looks up is listed in that file, and a missing one fails with the file and value (question 7). Every `{gap}` in a words value matches the gaps the code fills (question 8). Every key in `WORDING` (`app/lib/defra-internal-frontend.js`) is in `v4/includes/defra-internal-frontend.content.md` (S10).
  3. **`app/lib/page-content.js`:** a lookup by data value that fails loudly when the value is missing (question 7). Nothing else changes.
  4. **One commit per area**, each moving the words and taking the area off `NOT_YET_MOVED`:
     - registration (`v4/registration/` and its `includes/`)
     - packaging data (`v4/packaging-data/` and its `includes/`)
     - approved persons (`v4/approved-persons/` and its `includes/`)
     - manage organisation and manage account (`v4/manage-organisation/`, `v4/manage-account/`)
     - submission history (`v4/submission-history/` and its `macros/`)
     - the remaining CSoC macros and includes, and `v4/includes/allocation/` parts without a words file
     - shared v4 includes (`v4/includes/area-filter.njk`, `before-content.njk`, `footer.njk`, `search-button.njk`)
     - v4 JS: `app/lib/v4/allocation-workflows.js`, `allocation-layer.js`, `allocation-workload.js`, `allocation-list-view.js`, `search-term.js`, `app/routes/v4/cdp-migration.js`, `certificates-of-compliance.js`. Module constants with words become functions that read words per request (S31)
     - chrome: the words `layouts/v4.njk`, `app/lib/branding.js` and `app/lib/navigation.js` give v4. v4 looks them up in a v4 words file. v3 keeps its words in place
  5. **`app/views/v4/VERSION.md`:** one rule. Every word v4 shows lives in a words file, and the test enforces it.
- **Must not change:**
  - Any word or markup on any v3 or v4 page.
  - v3 templates, and the shared JS v3 uses (`app/lib/data/`, `app/lib/state/`, `app/lib/coc-utils.js`, `WORDING` in `defra-internal-frontend.js`).
  - `app/views/v4/explorations/`, `app/views/v4/current-service/`, their routes and `layouts/v4-current-service.njk`.
  - Prototype-only words: page-context cards, the changelog modal (`v4/includes/changelog-modal.njk`), feature flag labels.
  - Example text that belongs to a record in `app/data/`.
- **Assumptions to check at build:**
  - The `macro.njk` wrappers hold no words. **Assumption**
  - `app/views/v4/regulator-index.njk` is the prototype's v4 home page, so it counts as prototype-only words. **Assumption**: ask before moving it.
- **How we check it:**
  - `npm test` passes after every commit. On the last commit `NOT_YET_MOVED` is empty.
  - Snapshot: `npm run snapshot capture before-all-v4-words` before the first area, then capture and compare after each area. Pages expected to change: none. Whitespace-only differences are listed in section 6 (question 6).
  - Extra states the snapshot does not reach, checked before and after each area: POST errors and success banners (S6), each feature flag on (S7), both personas (S5), 0, 1 and many for plurals (S1, S2).
  - `node scripts/check-copy.js` passes on each commit, with the untraceable pieces listed in section 4.
  - Pages to open: one page per area at `/content/<page path>`, to show its words file is complete.
  - Scenarios to walk: S1 to S17 and S20 to S34. S18 and S19 are out of scope.

## 6. Verification

Filled in during the Verify step.

- **Before snapshot (8 Dec 2026):** `before-all-v4-words`, 1,061 pages. `/v4/submission-history/historical-submissions` was already a 500 when opened with no query (`template not found: v4/undefined/includes/organisation-summary.njk`), before any change.
- **States the crawl does not reach** (POST errors and banners, flags on, both personas, plurals): each area commit compares them against a true before, the commit before it served from a git worktree on a second port, as the CSoC proof of concept did.
- **Commit 1, the test:** `tests/lib/v4-words-only.test.js`. Files off `NOT_YET_MOVED` must have no words. Each entry on the list must still have words, so an entry left behind fails. Fixtures pin what is and is not words. At the start, 32 entries are on the list. The CSoC files the proof of concept moved come out clean, except the email preview's GOV.UK logo text, the producer certificate's operator name and address, and the `"submission"` fallbacks in two allocation includes. Those stay on the list to be decided with their area.
- **Commit 2, extra checks:** every `{gap}` in a words value that a template fills must be filled, and a fill written out in full must match the gaps exactly (question 8). It checks 51 of the 72 fill uses in v4. The other 21 take words or values only known at run time (macro params), so they are skipped. A `[Placeholder]` value is exempt from "has no gap", because it has no words yet. Every key the defra-internal-frontend package asks for has its v4 words, checked inside a v4 request (S10, S11). The lookup by data value that fails loudly (plan item 3, question 7) comes with the first area that looks status words up by value.
- **Registration (`v4/registration/` and its `includes/`), 8 Dec 2026:**
  - 10 templates, 10 new words files, one beside each template or include. `app/views/v4/registration/` is off `NOT_YET_MOVED`. Words shared with other areas are not reused: each page keeps its own copy of "Error: ", "There is a problem", "Back", "Continue" and "Back to home". The details page's blank-note error reads `v4/includes/allocation/activity.content.md`, as the CSoC details page does.
  - A sentence with a link (the Power BI sentences, the Completed tab notice) is one value with a `{link}` gap and the link words as their own key; the template builds the `<a>`, as `email-cancelled.njk` does with `{org}` and `{deadline}`. Values with `'` or `"` shown straight on the page (the banner headings, the producer comment, the search result count) use `| safe` with the data escaped, as `list-search.njk` does, so the HTML is byte for byte the same.
  - `npm test`: 26 suites, 559 tests pass. Copy check: the pieces it cannot trace are listed in section 4.
  - Snapshot compare (`before-all-v4-words` → `after-registration-words`): 1,061 pages, 17 changed, 0 status changed. None from this change: all 17 (6 registration details, 11 packaging data details) lose the empty grid row the decision refused banner left, removed in commit 94998a30 after the before snapshot was taken.
  - States the crawl does not reach, against HEAD (1fa25643) served from a worktree, title and `<main>`: 92 states, 0 different. Admin and basic user lists, every tab and lane; search with no term, too short, 0, 1 and many results; `?view=future`; tree view (list, search, unassigned); list assign to me (none selected, one), Assigned to me, unassign; flags on (area, tree view, previous submissions): list, search, details pending, re-submission and granted, Submission history page, blank note; grant, refuse and query an original, accept and reject a re-submission, cancel a granted original, each with the details page before and after assigning, the page, posted empty and posted done (banner); grant answered No; basic user details. No whitespace-only differences.
- **Packaging data (`v4/packaging-data/` and its `includes/`), 8 Dec 2026:**
  - 8 templates, 8 new words files, one beside each template or include. `app/views/v4/packaging-data/` is off `NOT_YET_MOVED`. As on registration, each page keeps its own copy of shared words, and the details page's blank-note error reads `v4/includes/allocation/activity.content.md`.
  - The Power BI sentence in the organisation summary is one value with a `{link}` gap. The list's decision banner, the reject page's sentence and the details banners have a `'` shown straight on the page, so they use `| safe` with the data escaped. The reject page's "the submitter" is its own key, filling `{submitter}` when no one is named. The details heading with a submission period and the warning are whole values with `{period}` and `{orgName}` gaps.
  - `npm test`: 26 suites, 583 tests pass. Copy check: the pieces it cannot trace are listed in section 4.
  - Snapshot compare (`after-registration-words` → `after-packaging-words`): 1,061 pages, 0 changed, 0 status changed.
  - States the crawl does not reach, against HEAD (31cafcd9) served from a worktree, title and `<main>`: 118 states, 0 different. Admin and basic user lists, every tab and producer type; search with no term, too short, 0, 1 and many results (the basic user's search finds only their own cases, so 0 and many), and terms with `'`, `&`, `<` and `"`; `?view=future`; tree view (list, search, unassigned); list assign to me (none, one, two), Assigned to me, unassign (none, one), assign to a basic user with none selected; flags on (area, tree view, previous submissions): list, search, details pending, re-submission and an org with `&`, Submission history page, blank note; flags off: details, Submission history page, blank note; accept, accept answered No, reject (resubmission yes and no, reason only), query, and accept a re-submission, each with the details page before and after assigning, the page, posted empty and posted done, with the list banner (redirect followed) and the details banner (redirect not followed, as the list clears it first) for accept and reject, on orgs with `&` in the name; basic user details. No whitespace-only differences.
  - Not reached by any data: a submission with no submitter ("the submitter") or no submission period (the plain "Submission details" heading). Both checked by rendering the old and new expressions side by side with and without data: the same HTML. No pending organisation in the admin user's pool has a `'` in its name; `'` in data was checked the same way.
- **Approved persons (`v4/approved-persons/` and its `includes/`), 8 Dec 2026:**
  - 5 templates, 5 new words files, one beside each template or include. `app/views/v4/approved-persons/` is off `NOT_YET_MOVED`. As on registration and packaging data, each page keeps its own copy of shared words. The 8 fixed reject reasons, the regulators' names and the route's error messages stay in `app/routes/v4/cdp-migration.js`, for the JS commit.
  - The Completed tab notice is one value with a `{link}` gap. The accept and reject legends and the reject hint are whole values with a `{name}` gap, filled in macro params, which escape. The transfer banner has `’`, not `'`, so plain `fill` gives the same HTML. The placeholders (`[Heading]`, `[Label]`, `[Radio 9]`) move as they are, quoted.
  - The words test does not read string values inside a `{% set x %}…{% endset %}` block: the reject page's `[Label]` and hint and the transfer page's reason label passed it while still in the template. They moved anyway. No other file off `NOT_YET_MOVED` has words hidden there.
  - `npm test`: 26 suites, 597 tests pass. Copy check: the pieces it cannot trace are listed in section 4.
  - Snapshot compare (`after-packaging-words` → `after-approved-persons-words`): 1,061 pages, 0 changed, 0 status changed.
  - States the crawl does not reach, against HEAD (b02ded26) served from a worktree, title and `<main>`: 106 states, 0 different. Admin and basic user lists, every tab, Completed page 2 and sorted; `?view=future`; list assign to me (none, one, two), Assigned to me, unassign (none, one), assign to a basic user (none, one), assign from Completed with none selected, and assign in the future view; accept (posted empty, answered No, answered Yes), reject (posted empty, Other left empty, Other with text, each of the 8 fixed reasons) and transfer (posted empty, a regulator with no reason, done, to each of the 3 regulators, with the list banner and the list after it), each with the page before and after assigning, on Fenwick & Dale for the `&`; basic user opening each action page without holding it. Each action page was checked to render its form. The list has no search and the templates check no feature flags, so neither has a state. No whitespace-only differences.
  - Not reached by any data: "Not provided" (no row in either persona's list lacks an organisation type), and a name with `'` (the 16 applications with one are decided or outside the admin user's list). Both checked by rendering the old and new expressions side by side, page titles included: the same HTML. The accept and reject legends, the reject hint and the transfer legend would differ only for a missing name or organisation name ("undefined" before, nothing now); no application in the data has either missing.
- **Test fix, 8 Dec 2026:** the test did not read string values inside a `{% set x %}…{% endset %}` block, because Nunjucks keeps that body outside the fields the test walked. The approved persons move found it (the reject page's "[Label]" and hint, and the transfer page's reason label, passed while still in the template; they moved anyway). Both walkers, the words check and the `{gap}` check, now read the block, and a fixture pins it. No file off `NOT_YET_MOVED` had other words hidden this way.
