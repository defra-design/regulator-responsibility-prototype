---
title: Screen wall for content designers
status: done
started: 2026-12-08
area: Prototype tooling; proof of concept on v4 CSoC (app/views/v4/certificates-of-compliance/)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Screen wall for content designers

## 1. Context and goal

- **Problem and trigger:** Content designers need to see individual screens and user flows to review and change wording. The user wants the NRF prototype's approach copied here: `/tools/journeys/<journey>` in `~/Github/nrf-prototypes` shows a flow diagram and a "screen wall" of live pages in iframes, with sample answers (`?preview=1`) and error states (user, 8 Dec 2026).
- **Who:** Content designers, working locally (user, 8 Dec 2026). They review a screen or state on the wall, edit its words file, reload to see the change, then mark the page ready for dev (user, 8 Dec 2026). Developers read what was handed over.
- **User needs:** None — internal team tooling, not a regulator need. **Assumption**
- **Evidence:** User, 8 Dec 2026. Findings in chat, 8 Dec 2026: of 202 steps in the 7 `.flow.json` models, 76 show the intended screen from the URL alone; 45 need setup actions, 17 redirect without earlier session state, and 63 have no URL. The kit writes every GET query parameter into the session (`node_modules/govuk-prototype-kit/lib/session.js:111`), so live iframes on one session overwrite each other's state and the viewer's.
- **Outcomes:** A content designer can find any v4 CSoC regulator screen, in each state it can be in, without knowing its URL, persona or the clicks that reach it; can see a words change in every state at once; and can tell developers which pages are ready and which changed since.
- **Done looks like (user, 8 Dec 2026):** A content designer opens one local page and sees every v4 CSoC regulator screen in every chosen state, without knowing URLs or personas; edits a words file and sees the change on reload; marks a page ready and sees "Changed since handoff" after a later edit. The first visible row of the wall is ready within 3 seconds on a laptop; other cards load as they scroll into view (user, 8 Dec 2026).
- **In scope (user, 8 Dec 2026):** v4 CSoC as the proof of concept. From NRF's tools page: the flow diagram and screen wall (live pages, grouped in rows, zoom, open and copy link); a states menu per card with filled-in states and every error message the page can show; copy variants (a `~b` words file beside a page shows as its own card) and side-by-side compare; mark a page ready for dev with a date, with a "Changed since handoff" tag when its words file changes after that commit; export every screen as JPGs. Filled-in states differ by certificate vs statement (producer vs compliance scheme) and by admin user vs basic user.
- **Out of scope:** Running on Heroku — content designers work locally (user, 8 Dec 2026). Porting NRF's journey engine (about 7,000 lines, YAML-driven pages) — this prototype stays in Nunjucks (user, 2 and 4 Dec 2026, `briefs/2026-11-17-content-doc-into-prototype.md`). A card per CSoC status (Pending, Accepted, Cancelled, Not submitted) and per allocation state — not chosen (user, 8 Dec 2026). NRF's frozen handoff copies (`/handoffs/<journey>/latest/<page>`) and git tags per handoff — not chosen (user, 8 Dec 2026). v3 CSoC — no words files (user chose v4, 8 Dec 2026).
- **Constraints:** Local only. v3 and v4 are independent. What every page shows must not change. Wall UI wording is new copy: placeholders unless the user gives it.
- **Data:** Pages: the regulator's journey only — lists, details, accept and cancel, for admin user and basic user (user, 8 Dec 2026); the email and producer-facing views are out, including the cancel email preview, the cancelled email and the producer certificate (user, 8 Dec 2026). Sample records: one certificate (producer) and one statement (compliance scheme) from `app/lib/data/certificates.js`, chosen at build; their status is whatever the page needs (Pending for accept and cancel). **Assumption** On a form page, "filled in" means a sample answer already selected, as NRF's `?preview=1` does (user, 8 Dec 2026). Error states: every error message the page can show: every key named `error`, `errors` or `*Error*` in the words files the page reads; no words file changes (user, 8 Dec 2026). Sample data must not write to anyone's session.
- **Decisions already made:** The prototype stays in Nunjucks, not markdown-driven; each v4 CSoC page's wording lives in a `.content.md` words file beside its template and can be viewed at `/content/<page path>` (user, 4 and 7 Dec 2026, `briefs/2026-11-17-content-doc-into-prototype.md`).
- **Assumptions:**

**Clarity (8 Dec 2026, round 3):** Goal and outcomes 0.8 ✓ · Users and evidence 0.8 ✓ · Scope 0.9 ✓ · Data and rules 0.7 ✓ (sample records chosen at build) · Done 0.8 ✓ (load time set 8 Dec 2026)

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Two cards on one page, for different personas, tabs or records | Each card shows its own state; the viewer's session (persona, tab, decisions, `v4-save-fails`, edit mode) is the same after the wall loads as before. Each wall card's request runs on a throwaway copy of the session, discarded after the request | User chose throwaway session, 8 Dec 2026; `node_modules/govuk-prototype-kit/lib/session.js:108-111`; `app/routes/v4/certificates-of-compliance.js:1703-1715` |
| S2 | Admin user card beside a basic user card | Each shows its own persona; the viewer's `currentUser` is not touched | `app/routes/v4/index.js:24-32`; `app/views/v4/VERSION.md` "Who you are" |
| S3 | Many card requests at once on one file-store session | Cards render the same on every load and in any order; no lost writes (follows from S1) | `session.js:96-120,141`. **Assumption** |
| S4 | A card's page redirects without setup (unknown `orgId`, wrong status, cancel check with no reason, nothing cancelled) | The card never shows a different screen under its label: the wall compares the final path with the expected one and flags the mismatch, naming the missing setup | brief §1 Evidence (17 redirects); `certificates-of-compliance.js:297-298,387-388,443,1944-1950` |
| S5 | A sample record is missing from the data | Wall error when it loads, not a blank card | `app/lib/data/certificates.js`. **Assumption** |
| S6 | Accept and cancel cards for the basic user | The sample record is one that persona holds (`alloc.holds`); checked when the wall loads | `certificates-of-compliance.js:299-304`; `app/lib/v4/allocation-layer.js:443-447` |
| S7 | Action cards need an eligible status | Accept uses a Pending record; cancel uses Pending or Accepted; if none exists the card says "no sample" | `certificates-of-compliance.js:202-207`; brief §1 Data |
| S8 | Producer and compliance scheme | Certificate card for the producer, statement card for the scheme; the cancel error uses the right noun | `certificates-of-compliance.js:366-370`; brief §1 In scope |
| S9 | States that show only after a POST: accepted and cancelled banners, `saveFailed`, assign/unassign banners, empty-form errors | A wall-only render flag makes the route render the state directly: no real POST, no change to any decision, allocation or session | User chose render flag, 8 Dec 2026; `certificates-of-compliance.js:330-351,361-377,402-419,463-469,1961-1971` |
| S10 | Showing an accepted or cancelled state | Never accepts or cancels the sample record; the viewer's lists and counts are unchanged after a wall load | brief §1 Data ("must not write to anyone's session") |
| S11 | Error state on a form | Error summary, inline message and "Error: " title prefix, as the real failed POST shows | `includes/common.content.md:16-19` |
| S12 | Which words are errors | Every key named `error`, `errors` or `*Error*`, or any key in a words file named for errors (`assign-error-text`), in the words files the page reads; plus `banners.saveFailed`, which the card table names. Not messages: the `list-tabs` `error: "Error:"` prefix and `assign-error-text`'s `noun`. A key no page can show yet is listed in the card's menu but cannot be picked. Corrected at build, 9 Dec 2026: the key rule alone matched `assign-error-text` by file name, not key name, and missed `saveFailed` | User chose key match, 8 Dec 2026; `accept-certificate.content.md:11-12`, `cancel-certificate.content.md:22`, `list-search.content.md:14`, `activity.content.md:15`, `certificate-details.content.md:37`, `list-tabs.content.md:13` |
| S13 | Page with no words file | The card still shows; its states menu offers no wording states and says why | `app/lib/content-view.js:121`; `briefs/2026-11-17-content-doc-into-prototype.md` §4 |
| S14 | Words file with an empty value | `load()` throws; the card shows the message, not a blank frame; other cards still load | `app/lib/page-content.js:23-28` |
| S15 | A `~b` file beside a page's own words file | Shows as its own card next to the base, through the same template; side-by-side compare works | brief §1 In scope; `page-content.js:21,79-82,97-103` |
| S16 | A `~b` file beside a shared words file (`common`, `status-tags`, `tabs-list`) | Not supported: listed as a wall error | User chose page words only, 8 Dec 2026 |
| S17 | `~b` with no base; base with no variant | Variant with no base is a wall error; base with no variant gets no variant card | **Assumption** |
| S18 | Tools that walk `.content.md` files meet a `~b` file | `/content` and the unread-words test know about variants, so `npm test` stays green; `check-copy` reads it as any words file (Q12) | `content-view.js:112`; `briefs/2026-12-08-all-v4-words-in-words-files.md` S27; CLAUDE.md copy check |
| S19 | Mark ready while a words file the page reads has uncommitted changes | Refused, with the reason; never records a commit that does not hold the words shown | User chose refuse if dirty, 8 Dec 2026 |
| S20 | Mark ready | One committed JSON file records page path, date and commit; developers see it through git | User chose committed JSON, 8 Dec 2026 |
| S21 | Mark again after an edit | The new date and commit replace the old; no history | brief §1 ("a date"). **Assumption** |
| S22 | A words file the page reads changes after its ready commit, including a shared one | "Changed since handoff" on every page that reads it, using `/content`'s reach | `content-view.js:35-60,102-134`; brief §1 In scope |
| S23 | Only the template changes | No "Changed since handoff" tag: the tag is about words files | brief §1 In scope |
| S24 | A marked page is renamed or moved | The mark shows as "page not found", not dropped or carried to another page | `briefs/2026-12-08-one-home-per-word.md`, `briefs/2026-12-08-tidy-v4-and-tools-file-names.md`. **Assumption** |
| S25 | A new v4 CSoC page is added | Cards come from walking the templates, as `/content` does; persona and sample record come from one small table; a page with no row still shows, saying what setup it lacks | User chose walk the templates, 8 Dec 2026; `content-view.js:36-38` |
| S26 | A card fails (500, 404, redirect loop, words file throws) | The card shows failed with the status; other cards still load; the wall shows how many failed | **Assumption** |
| S27 | 60 to 120 cards | Cards load as they scroll into view; first visible row ready within 3 seconds on a laptop | User, 8 Dec 2026 |
| S28 | JPG export | A script in `scripts/` (Playwright is a devDependency only); failed or loading cards are listed, not exported blank; edit mode off | `package.json:39-41`; `app/lib/words-edit.js:25` |
| S29 | Edit-content mode is on in the viewer's session | Wall cards render with edit mode off | `briefs/2026-11-17-content-doc-into-prototype.md` §5 item 7 |
| S30 | Viewer edits a words file with the wall open | Reloading a card shows the new words with no restart; tags update on the next load | `page-content.js:30-42` |
| S31 | The wall on Heroku | The wall and its routes do not exist when `process.env.DYNO` is set | brief §1 Out of scope; `words-edit.js:25` |
| S32 | Sample records' nation | Both sample records are in England's pool (both personas are Environment Agency); checked with `nationOf` when the wall loads | `app/lib/v4/regulator-nation.js:47-51`; VERSION.md |
| S33 | Two designers on one machine, or two tabs | One designer, one tab; marks are a committed file, so a second tab sees them on reload | **Assumption** |

**Gotchas:**

- `pageContent.record()` keeps one list for the whole app (`content-view.js:146-152`). Wall requests at once can mix their files. Use the `AsyncLocalStorage` pattern in `page-content.js:97-103`.
- One-shot banner flags are deleted on read (`certificates-of-compliance.js:1961-1971`); the render flag (S9) must not depend on them.
- `saveFailed` is the placeholder `[Error message]` (`certificate-details.content.md:37`); the wall shows what the file says.
- Other sessions edit the same working tree; mark-ready reads the committed words file, not the file on disk.
- Words files are being renamed and merged by `briefs/2026-12-08-all-v4-words-in-words-files.md` (agreed) and `briefs/2026-12-08-one-home-per-word.md`; the wall reads words and keys live and keeps no copy.

**Questions for the team:**

1. How does each card get its own state? — Throwaway session copy per wall request (user, 8 Dec 2026).
2. How does the wall find a page's errors? — Keys named `error`, `errors` or `*Error*`; no words file changes (user, 8 Dec 2026).
3. What does the wall show for a state that needs a POST? — A wall-only render flag (user, 8 Dec 2026).
4. Where do ready marks live, and what if the words file is dirty? — One committed JSON file; refused while dirty (user, 8 Dec 2026).
5. Can shared words files have `~b` variants? — No, page words only (user, 8 Dec 2026).
6. Does "Changed since handoff" cover template changes? — No, words files only (brief §1).
7. Handoff history, or the latest only? — Latest only. **Assumption**
8. How is the card list made? — Walk the templates plus one table of persona and sample record (user, 8 Dec 2026).
9. Is concurrent use a real case? — No: one designer, one tab. **Assumption**
10. Are the cancel email preview, the cancelled email and the producer certificate on the wall? — No, all three stay off (user, 8 Dec 2026).
11. Load time target? — First visible row within 3 seconds on a laptop (user, 8 Dec 2026).
12. Who clears `check-copy` for new wording in a `~b` file? — No change: the check already reads every `*.content.md` file, `~b` included, and runs only on commits Claude makes (`.claude/settings.json`), never on a content designer's own commit. When Claude commits a variant, the wording is the designer's, so it carries a `Copy-from-user` trailer. Recommendation; user did not know, 8 Dec 2026. **Assumption**

## 3. Approach

- **Existing component or pattern to reuse:** `/content` (`app/lib/content-view.js`): its template walk and `reach()` give the card list and which words files each page reads (S22, S25); `pageContent.record()` with the `AsyncLocalStorage` pattern in `app/lib/page-content.js:97-103` records them per request. The Heroku gate in `app/lib/words-edit.js:25` (S31). From `~/Github/nrf-prototypes`: `app/assets/javascripts/tools/screen-wall.js` (480 lines), `app/assets/javascripts/tools/flow-diagram.js` (371 lines) and `app/views/tools/compare.html` (137 lines). NRF's journey engine (`app/lib/journey-engine/`) is not copied.
- **Reuse across journeys or keep isolated:** v4 CSoC only for the proof of concept (brief §1). The card table is per area, so another v4 area can add its own later. **Assumption**

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Copy NRF's browser code for the wall, compare and flow diagram; feed it from a new server model built on `/content`'s template walk and one small table of persona and sample record per page | Yes | Yes (user, 8 Dec 2026; flow diagram copied too, not the sitemap skill) |
| B | Build a new wall page in Nunjucks with GOV.UK components and a little JavaScript | No | No |

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Wall | H1 | [Heading] | Placeholder |
| Wall | Intro | [Body] | Placeholder |
| Wall | Zoom label | Zoom | NRF `app/views/tools/journey.html`:399 |
| Wall, flow diagram | Legend | [Body] | Placeholder (NRF's legend at NRF `app/views/tools/journey.html`:397 describes NRF's journeys) |
| Wall, flow diagram | Error | Could not lay out the flow:  | NRF `app/assets/javascripts/tools/flow-diagram.js:356`; the error message follows |
| Card | Menu button title | Options | NRF `app/views/tools/journey.html`:229 |
| Card | Menu button, hidden text | Options for {{ page.id }} | NRF `app/views/tools/journey.html`:229 |
| Card menu | Legend | Show | NRF `app/views/tools/journey.html`:233 |
| Card menu | Radio | Latest | NRF `app/views/tools/journey.html`:234 |
| Card menu | Radio | Error state | NRF `app/views/tools/journey.html`:240 |
| Card menu | Select label | Which error to show for {{ page.id }} | NRF `app/views/tools/journey.html`:242 |
| Card menu | Link | Open in new tab | NRF `app/views/tools/journey.html`:255 |
| Card menu | Button and title | Copy link | NRF `app/views/tools/journey.html`:256 |
| Card menu | Button aria-label | Copy link to {{ page.id }} | NRF `app/views/tools/journey.html`:256 |
| Card menu | Link | Compare side by side | NRF `app/views/tools/journey.html`:258 |
| Card, variant | Title suffix | (copy: {{ copy.label }}) | NRF `app/views/tools/journey.html`:331 |
| Card, ready mark | Title | Ready for dev | NRF `app/views/tools/journey.html`:268 |
| Card | Tag, page handed over and unchanged | Ready for dev | NRF `app/views/tools/journey.html`:268 (same wording as the title above; added at build, 9 Dec 2026) |
| Card menu | Copy link, done | Copied | NRF `app/assets/javascripts/tools/screen-wall.js:129` (added at build, 9 Dec 2026) |
| Card menu | Copy link, failed | Copy failed | NRF `app/assets/javascripts/tools/screen-wall.js:132` (added at build, 9 Dec 2026) |
| Card, ready mark | Button | Mark ready for dev | NRF `app/views/tools/journey.html`:278 |
| Card, ready mark | Button | Hand over again | NRF `app/views/tools/journey.html`:281 |
| Card, ready mark | Text | Handed over on {{ mark.on }}. | NRF `app/views/tools/journey.html`:273 |
| Card, ready mark | Status | Saving… | NRF `app/assets/javascripts/tools/screen-wall.js:426` |
| Card, ready mark | Error | Could not save:  | NRF `app/assets/javascripts/tools/screen-wall.js:441`; the error message follows |
| Card, ready mark | Refused: words file has uncommitted changes (S19) | [Placeholder text] | Placeholder |
| Card | Tag | Changed since handoff | User, 8 Dec 2026 (brief §1) |
| Card | Landed on a different screen (S4) | [Placeholder text] | Placeholder |
| Card | No sample record (S7) | [Placeholder text] | Placeholder |
| Card | Ready mark for a page that no longer exists (S24) | [Placeholder text] | Placeholder |
| Card | Loading | [Placeholder text] | Placeholder |
| Card | Failed, with status (S26) | [Placeholder text] | Placeholder |
| Card | No words file, so no wording states (S13) | [Placeholder text] | Placeholder |
| Wall | Count of failed cards (S26) | [Placeholder text] | Placeholder |
| Wall | Variant with no base, or a shared-file variant (S16, S17) | [Placeholder text] | Placeholder |
| Compare | Back link | Screen wall | NRF `app/views/tools/compare.html`:40 |
| Compare | H1 | {{ page.id }} | NRF `app/views/tools/compare.html`:42 |
| Compare | No variant yet | [Placeholder text] | Placeholder (NRF's text at NRF `app/views/tools/compare.html`:48 names NRF's `.md` files) |
| Compare | Legend | Width | NRF `app/views/tools/compare.html`:53 |
| Compare | Radio | Desktop | NRF `app/views/tools/compare.html`:54 |
| Compare | Radio | Mobile | NRF `app/views/tools/compare.html`:55 |
| Compare | Checkbox | Show error state | NRF `app/views/tools/compare.html`:68 |
| Compare | Link | Open in new tab | NRF `app/views/tools/compare.html`:77 |

No page that a regulator sees changes wording. The wall reads every words file as it is.

**Wording to remove**

None.

Not copied from NRF: per-card "Export JPG" and "Stamp with today's date" (`journey.html:257`), because export is a script (S28); "Adds handoff: … to journey.yaml" and the hand-over-again hints (`journey.html:279,282`), "Marked ready for dev again on …" (`:270`) and "The copy has changed since." (`:272`), because they describe NRF's `journey.yaml` marks; the compare page's "Sample" and "Default" (`compare.html:58-60`), because samples are set per card.

**Content designer check (8 Dec 2026):** the content designer's findings, for the content designers to weigh up. They do not block the build:
1. One state, several terms: "Ready for dev", "Mark ready for dev", "Hand over again", "Handed over on", "Changed since handoff".
2. "Error state" (card menu) and "Show error state" (compare) are two labels for one idea.
3. "Could not save: " differs from the words-edit panel's "These words were not saved." (`app/views/includes/words-edit-panel.njk:17`).
4. "copy" for a variant; the repo's tools say "words" (`app/views/tools/content/view.njk:30,55`; `words-edit-panel.njk:7-8`).
5. "Open in new tab"; `/content` says "View {{ pageName }}" (`app/views/tools/content/view.njk:57`).
6. "Ready for dev"; the repo's tools say "Ready for build" (`app/views/tools/assessments/macros/assessment-tag/template.njk:15,19`).
7. "Changed since {{ date }}" on `/assessments` (`app/views/tools/assessments/feature.njk:69`) has a different meaning from the wall tag. Low priority.
8. "Latest" also used in "Latest changes" (`app/views/includes/milestone-changes.njk:38`). Low priority.

## 5. Plan

- **Pages and files that change:**
  1. **Card sandbox, built and proved first (S1-S3, S10, S13, S29).** *As built: `app/lib/screen-wall.js` `sandbox`, the first middleware in `app/routes.js`.* Middleware at the top of `app/routes.js`. For a request with the wall's card flag, it replaces `req.session.data` with the session defaults plus that request's query, and blocks the session save, so nothing a card does reaches any stored session. It works because the kit merges the query in memory (`node_modules/govuk-prototype-kit/lib/session.js:108-111`) and saves only when the response ends. Edit mode is off in the sandbox. Links clicked inside a card carry no flag and use the viewer's session. **Assumption**
  2. **`app/lib/screen-wall.js` (new).** *As built (9 Dec 2026): when the wall loads, it renders each page's own cards once (`_wallWords`) to record the words files each card reads. `reach()` alone misses files a route reads in JS (such as the email words on the cancel check page) and the library's words. Changed since handoff uses what the cards read, plus `reach()`, plus each error state's file.* Builds the card list by walking the v4 CSoC templates through `app/lib/content-view.js` (S25), and joins it to the card table. Finds error keys by name (S12) and variants (S15-S17). Checks the sample records' holder, status and nation when the wall loads (S5-S8, S32). Works out "Changed since handoff" from the words files each page reads (S22-S23). Serves the wall routes only when `process.env.DYNO` is not set (S31).
  3. **`app/data/screen-wall/v4-csoc.json` (new).** One row per page: persona, sample `orgId` (certificate and statement) and the filled-in answers.
  4. **`screen-wall-ready-marks.json` at the repo root (new, committed; outside `app/` so writing it does not restart the kit).** Page path, date and commit. Marking is refused while a words file the page reads has uncommitted changes (S19-S21, S24).
  5. **`app/views/tools/screen-wall/index.njk` and `compare.njk` (new).** Copied from NRF's `journey.html` and `compare.html`; wording per section 4. URL `/screen-wall/v4-csoc`. **Assumption**
  6. **`app/assets/javascripts/tools/screen-wall.js` and `flow-diagram.js` (new).** Copied from NRF and fed by item 2. Adds lazy loading (S27), redirect detection (S4) and per-card failure (S26).
  7. **Wall styles (new SCSS file).** NRF's wall styles are inline in `journey.html`; they move to a SCSS file, because this repo allows no inline style.
  8. **`app/routes/v4/certificates-of-compliance.js`.** A wall-only render flag for the POST states (S9, S11). It does nothing without the card flag. *As built (9 Dec 2026): `wallState()`, run for every request under the journey, sets a card's state with the journey's own helpers: the persona holds the record (`_wallHold`), the decision is made with its banner (`_wallDecision`), the form shows its error (`_wallError`). Each acts only when the sandbox has set `req.wallCard`. The accept and cancel error builders move into two functions that the POST and the card share, with the same output. Other states use the session keys the pages already read, set from the card's query.*
  9. **`app/lib/page-content.js`.** Reads `<name>~b.content.md` for a variant card (S15).
  10. **`app/lib/content-view.js`.** Treats a `~b` file as a variant of its page, not as a shared file (S18). If needed, exports the template walk for item 2. *Not needed (9 Dec 2026): `reach()` walks `.njk` files only and is already exported, and no test walks words files, so a `~b` file breaks nothing.*
  11. **`scripts/screen-wall-export.js` (new).** Playwright JPG export of every card. It lists failed cards instead of exporting them (S28).
  12. **`tests/lib/screen-wall.test.js` (new).** The sandbox leaves a stored session file unchanged; the error-key match; "Changed since handoff"; marking refused while a file is dirty.
- **Must not change:** What any regulator page shows without the wall flag. Every words file. The viewer's session. v3. Heroku: no wall routes, and no new `require()` of a devDependency under `app/`.
- **How we check it:**
  - `npm test` passes, including the new test file
  - Pages expected to change in the snapshot compare: none
  - Pages to open: `/screen-wall/v4-csoc`; its compare page for one card; `/v4/certificates-of-compliance` lists and a details page, before and after loading the wall, in the same browser session
  - Scenarios to walk: S1-S33. S1, S10 and S29 are checked by comparing the session file's hash before and after a wall load.

## 6. Verification

Filled in during the Verify step, 9 Dec 2026.

- `npm test`: pass. 28 suites, 671 tests, data and journey checks green, exit 0. One earlier run ended with "fetch failed" in the journey checks; the rerun passed with no change.
- Copy check: pass, on the staged files of this commit. The card's copy suffix and the "Handed over on" line are split across template lines so each fragment matches the Content table verbatim; the page renders the same.
- Snapshot compare (pages changed vs expected): not run. The user asked to skip it on 9 Dec 2026. The prototype pages change only through `_wall` flags, which do nothing without them (sandbox test).
- Scenarios walked:
  - S1, S2, S8: 36 cards in 7 rows, admin and basic user, producer and scheme, side by side.
  - S3, S29: the viewer's session file hash is unchanged across card requests and redirects, and no session file is added (`tests/lib/screen-wall.test.js`, with a control that proves a save would show). The viewer's page shows 66 edit marks; the same page as a card shows 0.
  - S4, S6, S7: the basic user's accept card redirected without the hold; `_wallHold` fixes it. A card that lands elsewhere shows the landed note and is listed by the probe.
  - S9, S10, S11: all 48 error URLs show their error; the accept, cancel, assign, unassign and save-failed states show. Assign and unassign banners only for the admin user, by design.
  - S12: rule widened at build (see the S12 row); keys no page shows are listed and disabled.
  - S15, S16: a temporary `accept-certificate~b` showed on its own card and on the compare page; a `~b` beside `common` showed as a wall error. Both files removed.
  - S19 to S22: marking a clean page saved `{on, commit}` and showed "Handed over on 9 December 2026."; the admin list, whose includes have another session's uncommitted edits, was refused with 409. A mark made before the page's last words change showed "Changed since handoff" and "Hand over again" on all 4 of its cards. `screen-wall-ready-marks.json` put back to `{}`.
  - S27: wall HTML in about 0.85 s, first row ready in about 2.6 s on a warm server.
  - S28: the export saved 78 JPGs, none failed.
  - S31: with `DYNO` set, every wall URL returns 404 and the card flags do nothing.
  - S32: all four samples are England; 131415 (Scotland) not used.
  - Not walked on their own: S5, S13, S14, S17, S18, S23, S24, S25, S26, S30, S33. The code handles S5, S17, S25 and S26 (wall problems list); the rest were not checked.
- Commit: this commit.
