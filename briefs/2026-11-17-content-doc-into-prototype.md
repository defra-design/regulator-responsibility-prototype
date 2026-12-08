---
title: Content doc into prototype
status: done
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
- **Decisions already made:** The prototype stays in Nunjucks; it is not markdown-driven, because a markdown engine cannot handle its data-driven lists, persona views and case states. The content designer's markdown file is a request and a record that Claude applies, not the source a page renders from (user, 2 Dec 2026; evidence: `findings.md` beside this brief). **Changed 4 Dec 2026 (user):** content design is kept apart from data and logic, so a content designer can change wording simply, without making the logic or data any more complicated. Each page's wording moves into a words file beside its template, and the page renders from that file. The prototype stays in Nunjucks, with no markdown engine (evidence: NRF analysis in chat, 3 Dec 2026, `DEFRA/nrf-prototypes` at 44a0152). The decision record `markdown-driven-prototype-decision.md` needs updating to match.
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
| F | Words file beside each template: `<page>.content.md` (YAML front matter of named wording, markdown body) sits next to `<page>.njk`; the template reads it with a `pageContent()` global and fills gaps such as `{orgName}` with a `fill` filter. Option values, data, routes and state stay where they are. The words file can be viewed by URL. Every page follows it, list and details pages included; wording built in JS (`app/lib/v4/allocation-workflows.js`) moves to the words file of the page or include that shows it. Rule for designers: anything not data is content (user, 4 Dec 2026). Data (organisation names, references, dates, amounts) stays in the mock data; fixed words inside table rows (status tags, "No data", link and button text) are content. Shared wording has one home (v4 only): a words file beside a shared include, or a shared v4 words file for wording with no include, such as status labels; a page never overrides it. The `/content` view splits each page's wording into "This page only" and "Shared", and lists the pages a shared change reaches. Trial: every v4 CSoC page, as an isolated approach, because it uses allocation and so tests the effect on shared components (user, 7 Dec 2026; replaces the 5 decision pages agreed 4 Dec). Other pages move when someone works on them | Yes (Claude, 3 Dec 2026) | Yes: beside the template, viewable by URL (user, 4 Dec 2026); trial is v4 CSoC (user, 7 Dec 2026) |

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
| Every v4 CSoC page and the shared parts it uses (option F) | All wording | Moved into each page's `.content.md` character for character; no wording added, changed or removed | Each page's current template |
| Every v4 CSoC page and the shared parts it uses (option F) | Pieces of moved wording the copy check cannot trace to where they came from (page titles, words chosen by a condition, sentences with data, JS variables). Each is unchanged on the page: snapshot compare and full-page check, 7 Dec 2026 | - GOV.UK · of compliance – GOV.UK · of compliance submitted · Statement · Certificates and statements of compliance — Admin user — pEPR – GOV.UK · assigned submission · accepted submission · submissions assigned to others · These are completed submissions for the · relevant year. · These are accepted submissions for the · Certificates and statements of compliance — Basic user — pEPR – GOV.UK · Confirm and send cancellation email - · You need to resubmit your certificate of compliance · From: · Extended Producer Responsibility for Packaging (pEPR) · noreply@notifications.service.gov.uk · Department for Environment, Food & Rural Affairs · Dear · packagingproducers@environment-agency.gov.uk · Select why you are cancelling this · as not met · Cancelled submission – · Email: submission cancelled – · of compliance submission has been cancelled · of compliance for · ) for the · compliance year has been cancelled by your regulator. · Review the reason for cancellation and resubmit your · of compliance before the deadline of · 31 January · of compliance – · met its · recycling obligations and complied with all other regulation 43 requirements. · recycling obligations but did not comply with all other regulation 43 requirements. · did not meet its · recycling obligations but did comply with all other regulation 43 requirements. · recycling obligations or comply with all other regulation 43 requirements. · Recycling obligations · Glass recycling obligation breakdown · By entering your name and submitting this · of compliance, you are verifying: · you are an approved or delegated person who is eligible to submit this · of compliance on behalf of · verified by: · View submission from · to assign to a basic user · to unassign · to assign to you · is already unassigned · s are already unassigned · is already assigned · s are already assigned · is already assigned to you · s are already assigned to you · You must unassign a · before you can assign it to yourself · is unassigned. · The information on this · was correct at the time of submission. · Cancelled by · Cancelled date · they are an approved or delegated person who is eligible to submit this · has been cancelled and an email sent to the · is not submitted so the information will update if changed by the · Accepted by · Accepted date · cancelled submissions · Accept - - GOV.UK · Error: – of compliance – GOV.UK · Error: Certificates and statements of compliance — Admin user — pEPR – GOV.UK · Error: Certificates and statements of compliance — Basic user — pEPR – GOV.UK · Confirm and send cancellation email - - GOV.UK · Contact packagingproducers@environment-agency.gov.uk . · Cancel - - GOV.UK · Cancelled submission – – GOV.UK · Dear , · Your of compliance for ( ) for the compliance year has been cancelled by your regulator. · Review the reason for cancellation and resubmit your of compliance before the deadline of 31 January . · Met · Not met · Recycling obligations to meet · Tonnage awaiting acceptance · Tonnage accepted · Tonnage outstanding · Address · Name on account · Date of submission · the information you are submitting is accurate · you understand that you may face enforcement action if you submit false or misleading information · of compliance – – GOV.UK · met its recycling obligations and complied with all other regulation 43 requirements. · met its recycling obligations but did not comply with all other regulation 43 requirements. · did not meet its recycling obligations but did comply with all other regulation 43 requirements. · did not meet its recycling obligations or comply with all other regulation 43 requirements. · By entering your name and submitting this statement of compliance, you are verifying: · you are an approved or delegated person who is eligible to submit this statement of compliance on behalf of · Statement verified by: · By entering your name and submitting this certificate of compliance, you are verifying: · you are an approved or delegated person who is eligible to submit this certificate of compliance on behalf of · Certificate verified by: · Assigned to by · View submission from (opens in new tab) · Select a to assign to a basic user · Select a to unassign · Select a to assign to you · You must unassign a before you can assign it to yourself · is unassigned. [Inset text] · Download list (CSV) · The information on this was correct at the time of submission. · they are an approved or delegated person who is eligible to submit this of compliance on behalf of · has been cancelled and an email sent to the . · This is not submitted so the information will update if changed by the . · Totals · View for (opens in new tab) | Each page's template or route, moved verbatim |
| Shared tab words, CSoC column headings and the CSoC producer type navigation (plan item 5, option C) | Pieces of moved wording the copy check cannot trace (split by the `{noun}` gaps, or a heading written more times in JS than in the words file). Each is unchanged on the page: snapshot compare and config dump, 8 Dec 2026 | assigned to the team · s assigned to the team · Percentage met · Regulation 43 | `app/lib/v4/allocation-workflows.js`, moved verbatim |
| CSoC submission status tags (plan item 6) | Status values the tags showed straight from the data, now looked up in the words file. Each is unchanged on the page: snapshot compare, 8 Dec 2026 | Not submitted: Not submitted · Submitted | `app/lib/data/certificates.js` and `app/lib/coc-utils.js` values, moved verbatim |
| `/content/<page path>` | Caption | The page path (data) | Not copy |
| `/content/<page path>` | H1 and page title | Content on this page | User, in chat 8 Dec 2026 ("yes - Content on this page"). Replaces "Words on this page" (Claude, written, user asked 7 Dec 2026) |
| `/content/<page path>` | Body | Change the words on this page. Data, such as organisation names, references and dates, is not shown as editable. It comes from the prototype's example data. | content-designer, 7 Dec 2026; user chose it |
| `/content/<page path>` | Body | Text in curly brackets, such as {orgName}, marks where data goes. Do not change it. | content-designer, 7 Dec 2026; user chose it |
| `/content/<page path>` | Link (`{page name}` is the page's H1, data) | View {page name} | content-designer, 7 Dec 2026; user chose it |
| `/content/<page path>` | H2 (built as a heading, not a table caption, because the group can hold more than one words file; each table's caption is its file name) | Words used only on this page | content-designer, 7 Dec 2026; user chose it |
| `/content/<page path>` | Hint | Changing these words changes this page only. | Claude, written (user asked, 7 Dec 2026) |
| `/content/<page path>` | H2 | Shared words | content-designer, 7 Dec 2026; user chose it |
| `/content/<page path>` | Hint | Changing these words changes every page that uses them. | Claude, written (user asked, 7 Dec 2026) |
| `/content/<page path>` | Table caption per shared file | The file name (data) | Not copy |
| `/content/<page path>` | Column headers | Name, Words | Claude, written (user asked, 7 Dec 2026) |
| `/content/<page path>` | Link (visually hidden suffix: the file name) | Edit on GitHub | Claude, written (user asked, 7 Dec 2026) |
| `/content/<page path>` | Label before the pages a shared file reaches | Used on pages | content-designer, 7 Dec 2026; user chose it |
| `/content/<page path>` | Empty state | This page has no words of its own. | Claude, written (user asked, 7 Dec 2026) |
| `/content/<page path>` | Empty state | This page uses no shared words. | Claude, written (user asked, 7 Dec 2026) |
| `/content/<page path>` | Page with no words file yet | This page does not have a words file yet. | content-designer, 7 Dec 2026; user chose it |

**Round 2 wording (plan items 7 and 8, waiting for agreement).** The edit controls need wording; none exists yet, so each is a placeholder until the user gives it.

| Page | Element | Wording | Source |
|---|---|---|---|
| Any v4 page, on your own computer | Switch to turn editing on and off | Edit content markdown | User, in chat 8 Dec 2026 ("Edit words on this page - Edit content markdown"). Replaces the content designer's "Edit words on this page" |
| Any v4 CSoC page | Footer link to the words view | Content markdown | User, in chat 8 Dec 2026 ("Content markdown"), correcting "Content markfown". Replaces "Words on this page" |
| `/content` view | Title of `status-tags.content.md` | Submission status tags | Claude, written (user asked 8 Dec 2026: "you write i can tweak") |
| `/content` view | Title of `tabs-list.content.md` | Allocation tabs | Claude, written (user asked 8 Dec 2026: "you write i can tweak") |
| `/content` view | Title of `panel-above-tabs.content.md` | Heading above the tabs | Claude, written (user asked 8 Dec 2026: "you write i can tweak") |
| `/content` view | Title of `materials.content.md` | Material names | Claude, written (user asked 8 Dec 2026: "you write i can tweak") |
| `/content` view | Title of `v4/includes/defra-internal-frontend.content.md` | Search, page links and language switcher | Claude, written (user asked 8 Dec 2026: "you write i can tweak") |
| Editing panel | Heading | Edit content | User, in chat 8 Dec 2026 ("Edit these words to Edit content"). Replaces the content designer's "Edit these words" |
| Editing panel | Removed: which file and how many pages the words are on | These words come from the file below and appear on the pages listed. Changing them changes every one of those pages. The page fills in any gaps in curly brackets, such as {orgName}, with data. | User asked to remove it, 8 Dec 2026 |
| Editing panel | Title above the words file's path | Markdown file | User, in chat 8 Dec 2026 ("Words file - Markdown file"). Replaces the content designer's "Words file" |
| Editing panel | Title above the list of other pages using the words (this page left out; hidden when there are none) | Other pages that will change | content designer (content-designer agent), from the user's "a title saying other pages that will change", 8 Dec 2026 |
| Editing panel | Save | Save and reload page | content designer (content-designer agent, user asked 8 Dec 2026: "use the content designer to populate the feature placeholders") |
| Editing panel | Cancel | Cancel | content designer (content-designer agent, user asked 8 Dec 2026: "use the content designer to populate the feature placeholders") |
| Editing panel | Error: the words could not be saved | These words were not saved. The file could not be written, or the key no longer exists. Try again, or edit the file instead. | content designer (content-designer agent, user asked 8 Dec 2026: "use the content designer to populate the feature placeholders") |
| Editing panel | The error, with its visually hidden prefix | Error: These words were not saved. The file could not be written, or the key no longer exists. Try again, or edit the file instead. | Prefix from `v4/certificates-of-compliance/includes/list-tabs.content.md` `error`; the message from the content designer |
| Editing panel | Removed: the placeholders the content designer's wording replaces | Error: [Error message] | Placeholder, removed 8 Dec 2026 |
| Every v4 CSoC page | Wording still in code (item 8) | Moved verbatim into words files; no wording added, changed or removed | Each piece's current file |
| Cancel email preview (item 8) | The four reasons' paragraphs, moved verbatim | The name you typed into the certificate of compliance declaration does not match the name on your account. · Resubmit your certificate of compliance before 31 January 2027 making sure that the name you type into the declaration exactly matches: · Your recycling obligations have changed since you submitted your certificate of compliance. · Meet your new recyling obligations and resubmit your certificate of compliance before 31 January 2027. · You have time to buy enough packaging recycling notes (PRNs) or packaging export recycling notes (PERNs) to meet your recycling obligations. · Buy enough PRNs or PERNs to meet the recycling obligations detailed in the report packaging data service and resubmit your certificate of compliance before 31 January 2027. · You have asked us to cancel your certificate of compliance. · Resubmit your certificate of compliance before 31 January 2027. | `app/lib/data/certificates.js` `CANCEL_REASON_TEMPLATES`, which v3 keeps |
| Details and producer certificate (item 8) | Material names and glass rows, moved verbatim | Aluminium · Glass · Paper, board or fibre-based composite material · Plastic · Steel · Wood · Glass remelt · Remaining glass · Totals | `app/lib/coc-utils.js` `STANDARD_MATERIALS` (v3 keeps it); `app/routes/v4/certificates-of-compliance.js` |
| Every v4 page with a package component (item 8) | The package's words, moved verbatim | Search · English · Cymraeg · [Label] · No data · Previous · Next · Page {page} · Results pages | `app/lib/defra-internal-frontend.js` `WORDING` (v3 keeps it) |
| CSoC list (item 8) | Tags, moved verbatim from the column config | Met · Not met · Compliant · Not compliant | `app/lib/v4/allocation-workflows.js` |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | |

**Content designer check:** Run 7 Dec 2026 on the `/content` view wording. Suggestions for items 3, 4, 5, 6, 8, 13 and 16 (`content-designer`); the rest OK. The user applied all of them, for the `/content` view only, not the prototype's own pages (7 Dec 2026).

## 5. Plan

Option F, trial on v4 CSoC (7 Dec 2026). The option E plan that was here was built and removed on 2 Dec; its record is in section 6.

- **Pages and files that change:**
  1. **Loader, new, about 40 lines** (`app/lib/page-content.js`, registered in `app/filters.js` or the kit's globals): a `pageContent("<template path>")` global that reads the `.content.md` beside the template (Nunjucks does not tell a global which template called it, so the path is passed) (YAML front matter with the installed `js-yaml`, body with the installed `marked`), and a `fill` filter for gaps such as `{orgName}`. It reads the file on each request, so edits show on the next page load.
  2. **Words files, new, beside each template:** the 10 v4 CSoC pages and 3 CSoC includes in `app/views/v4/certificates-of-compliance/`, and the 3 CSoC macros (`v4/macros/coc-report-download`, `coc-cancelled-panel`, `coc-previous-years`).
  3. **Shared v4 parts the CSoC pages use, each with a words file beside it:** `v4/includes/allocation/` (`list-body`, `list-messages`, `assign-error-text`, `search-panel`, `sub-nav`, `submissions-tabs`, `_table-cells`, `holder-message`, `activity`, and the allocation panel `list-body` picks at render time), `v4/includes/detail-body.njk` and the `detail-*.njk` includes it pulls in, `v4/includes/cancelled-submission-body.njk`. Four of these (`activity`, `assign-error-text`, `holder-message`, `list-messages`) are also used by v4 registration, packaging data, approved people or manage organisation: those pages read the same shared words file and must look exactly the same.
  4. **Templates:** each file in 2 and 3 swaps its literal wording for keys. Option values, conditions, data and layout stay as they are.
  5. **Wording in JS:** about 40 pieces in `app/routes/v4/certificates-of-compliance.js` (errors, empty states, labels) move to the words file of the page that shows them; the route reads the key. The wording in `app/lib/v4/allocation-workflows.js` (tab labels, captions, empty states; also used by the other v4 lists) moves to one shared allocation words file. No logic changes: each string becomes a lookup. **Chosen 8 Dec 2026 (user): option C**, read on each request, so edits show on reload. Scope as offered to the user: the admin and basic user tab words (`adminTabs`, `ownWorkTabs`) go to `v4/includes/allocation/tabs-list.content.md`, which every v4 list reaches; the CSoC column headings to `v4/certificates-of-compliance/includes/list-table-cells.content.md`; the producer type navigation to a new `list-producer-type-nav.content.md` beside its template. `/content` also records words a route reads before it renders.
  6. **Shared v4 status labels:** one words file for the CSoC status tag labels, keyed by the status value the logic already uses. Built 8 Dec 2026 (user asked): the submission status tags (Pending, Accepted, Cancelled, Not submitted, Submitted) go to `v4/certificates-of-compliance/includes/status-tags.content.md`, in the CSoC folder because registration's statuses are a different vocabulary. The status value stays as it is in the data and the route, which sort and branch on it; only the tag looks up its words. Four templates read it: the list and search cells, the Cancelled tab table (its own `cancelledTag` word moves here), and the details pages' submission history and previous years tables.
  7. **`/content` view, new:** one route and one template. `/content/<page path>` renders the page, records which words files it used, and shows them in the two groups with the wording in section 4.
  8. **Checks:** a test that every key a template or route asks for exists in its words file; `scripts/check-copy.js` reads `.content.md` files, and wording that moves between a template or JS file and a words file counts as moved, not added or removed.
  9. **Readable titles** on every words file in `/content`: "Producer type sub-navigation" done 8 Dec 2026 (user gave it, commit 7f631403). The other five (`status-tags`, `tabs-list`, `panel-above-tabs`, `materials`, `v4/includes/defra-internal-frontend`): done 8 Dec 2026, written by Claude at the user's request ("you write i can tweak"), for the user to tweak.

  **Round 2, 8 Dec 2026. Waiting for the user to agree.** The user found `/content` hard to use: hard to find the file for a given piece of text, and some wording missing (8 Dec 2026). Chosen (user, 8 Dec 2026): edit the words on the page itself, and move every remaining piece of v4 CSoC wording out of code.

  7. **Edit the words on the page itself (v4, own computer only):**
     - A switch on every v4 page turns edit mode on for your session.
     - In edit mode, `pageContent` tags each value with invisible markers (zero-width characters), which survive escaping, `fill` and macros. A small script finds them and outlines each piece of wording, and removes markers from attributes (aria-label, title, value), so forms still post plain values.
     - Click a piece and a panel shows its words as written, `{gaps}` included, with the file and the pages it is used on. Save writes only that value's line(s) in the `.content.md` file, keeping comments. The file is re-read to confirm it parses and holds the new value; otherwise it is put back and an error shows. Then the page reloads.
     - Safety: the save route answers only when the request comes from localhost and the Origin header matches, and never when `NODE_ENV` is production (Heroku). It writes only to an existing `.content.md` under `app/views`, and only to a key that is already there.
     - Off by default: with edit mode off, pages are byte for byte the same as now.
     - Shortcut, as with `/content`: one edit-mode flag for the whole app during a request. Fine locally.
     - **Built 8 Dec 2026**, after item 8. As planned, with these differences:
       - The switch sits in the v4 footer beside the "Content markdown" link (CSoC pages), and on any v4 page while edit mode is on. It is a button with `aria-pressed` for its state, so it needs only one label. The footer is outside `<main>`, so the snapshot does not see it.
       - The edit-mode flag is per request (`AsyncLocalStorage`), not app-wide.
       - Marks are taken out of attributes, `<title>`, `<script>`, `<style>`, `<textarea>`, `<option>` and comments on the server, so words in an aria-label, title or option cannot be edited on the page: use `/content`.
       - Words JS builds for the page in `allocation-workflows.js` (tabs, column headings, list heading, search words, producer type navigation) are marked. Words the CSoC route builds itself (the admin and basic user list tabs, activity labels) are not yet: another session is changing that file (`briefs/2026-12-08-one-home-per-word.md`).
       - Saving checks that Origin and Host are both localhost, on any port: `npm run dev` serves pages on 3000 through a proxy that rewrites Host to the app's own port.
       - shortcut: that proxy listens on the whole network and sends no forwarded headers, so every request through port 3000 reaches the app from this computer. Someone on the same network who writes the request by hand, with a localhost Origin, can save through port 3000 (tested, 8 Dec 2026); a browser on another computer or another website cannot. Port 2950 refuses them. They can change only an existing value in an existing v4 words file. Upgrade if the prototype runs on an untrusted network: bind the proxy to localhost.
       - Accepted by the user, 8 Dec 2026 ("yes"): the goal is to edit locally, then commit and push to GitHub as usual; any change shows in `git diff` and the copy check before it is pushed.
       - The fields the panel posts are named `words-edit-…` and taken out of session data again, because the kit keeps every posted field.
       - shortcut: a comment written after a value on the same line is lost when that value is saved.
  8. **Move the rest of the v4 CSoC wording out of code** (each piece verbatim):
     - **CSoC list:** caption ("2026 relevant year"), search label, heading and workload wording from `allocation-workflows.js` (CSoC only; the other lists keep theirs).
     - **Library words for v4:** status row tags, pagination ("Previous", "Next" and the aria labels). These come from `app/lib/defra-internal-frontend.js` `t()`, shared with v3. For a `/v4` page, `t()` reads a v4 words file. v3 keeps the JS words unchanged. This also ends the two homes for the status words.
     - **Cancel reasons and material names on v4 CSoC pages:** these come from `app/lib` files v3 uses. v4 gets its own words keyed by the existing code (`aluminium`, the reason key), looked up in the template or route. The data and v3 stay the same.
     - **Met, Not met, Compliant, Not compliant and No data:** one shared CSoC words file; the page words files that repeat them point to it.
     - Then re-run the on-screen check: no wording on a v4 CSoC page is missing from its `/content` page, other than data.
     - **Built 8 Dec 2026** (user agreed round 2, "yes do it", 8 Dec 2026). Built first, as a pure move, before item 7:
       - CSoC list heading and caption → `includes/list-content.content.md` (`heading`, `caption`); search label, empty-search error and no-results line → `includes/list-search.content.md`; the Met, Not met, Compliant and Not compliant tags → `includes/list-table-cells.content.md` `tags`, and the columns' "No data" reads its existing `noData`.
       - `t()`: a request for `/v4/…` reads `v4/includes/defra-internal-frontend.content.md` (search button, page links, language switcher, No data tag) and the status tags from `status-tags.content.md`, so the status words have one home. v3 keeps `WORDING`. The request's version comes from `AsyncLocalStorage` (`pageContent.middleware`), not an app-wide flag.
       - Cancel reasons: the label is read from the cancel page's own radios (`cancel-certificate.content.md` `options`, `{Producer}` filled), the email's two paragraphs from `cancel-certificate-email-preview.content.md` `reasons`, keyed by the reason. `{{ cert.signer.name }}` became the gap `{signerName}`. The label and first paragraph are still stored with the cancelled submission, as recorded data.
       - Material names → `includes/materials.content.md`, keyed by the material; the producer certificate's "Glass remelt", "Remaining glass" and "Totals" → `producer-certificate.content.md`.
       - Not moved: the CSoC `headlineHeading`, workload wording and `mineUnassignLabel` (tagged and checked on every page: never shown); the hidden draft bullet in `details-declaration` (inside an HTML comment). Met, No data and the other words repeated across words files stay where they are: removing repeats is `briefs/2026-12-08-one-home-per-word.md`.
  - **Scenarios to walk for 7:**
    - edit a page-only word
    - edit a shared word (the panel says it is used on more pages)
    - a `{gap}` value (the panel shows `{orgName}`, not the name)
    - a multi-line value
    - words inside an aria-label or button
    - a tab label built in JS
    - a value that would break the YAML (quotes, colon)
    - two saves in a row
    - edit mode off (pages unchanged)
    - the Heroku build (no switch, save refused)
  - **How we check 7 and 8:**
    - snapshot with edit mode off: 0 pages changed for item 7; 0 for item 8
    - render every v4 page in edit mode: no errors
    - save round trip test
    - test that save is refused from a non-local origin

- **Must not change:** what any page shows (wording, layout, data); v3, including `app/lib/coc-report.js` and other `app/lib` files v3 uses, whose wording stays where it is; routes' logic, `app/lib/data/`, `app/lib/state/`; v4 chrome (`layouts/v4.njk`, header, footer), which is shared by every v4 page and is left for later.
- **How we check it:**
  - `npm test` passes, with the new missing-key test
  - Snapshot compare: no page changes. Every v4 CSoC page, and the v4 registration, packaging data, approved people and manage organisation pages that share allocation includes, must be identical. The only new pages are under `/content/`
  - Open the `/content` view for a CSoC list, a details page and the cancel journey, as admin user and basic user
  - Scenarios to walk: change a page-only word (one page changes); change a shared allocation word (every list changes); delete a key (the test fails and names the file); a gap `{orgName}` left out (the page shows the wording without the name: check it is caught); a page with no words file (`/content` says so); a `.md` edit shows on reload without a restart
  - Count before and after: how many template lines and JS lines changed, to judge whether the logic got harder to read

## 6. Verification

Option F, v4 CSoC trial, 7 Dec 2026:

- `npm test`: 23 suites, 341 tests pass, including the new words-file key test (`tests/lib/page-content.test.js`) and the copy check's words-file test; data and journey checks pass.
- Snapshot compare (1,008 pages, `content-before` → `content-after`): 20 changed, all the admin and basic user producer certificate pages, and all 20 differ only in whitespace (indentation of the declaration, whose two branches were merged into one with `{document}` gaps). 0 pages differ in words or markup.
- Full-page check (title, back link, error states; outside `<main>` too) on 36 CSoC, registration, packaging data and approved people pages, including the accept and cancel POST errors: 0 of 36 changed, whitespace ignored.
- Copy check: the wording it can trace cancels out as moved; the 115 pieces it cannot trace are listed in section 4, each unchanged on the page per the two checks above.
- Scenarios walked: a page-only word changes one page only; a shared word (`tabs-list`) changes registration, packaging data and approved people together; a deleted key fails the test and names the file and key; an empty value (`back:`) stops the page with "back has no words"; a page with no words file says so in `/content`; an edit shows on the next reload with no restart. Not caught: a content designer removing a `{gap}` from a sentence (the page just leaves the data out).
- Not done in this trial: wording built in `app/lib/v4/allocation-workflows.js` (tab labels, captions, empty states) and `app/lib` (cancel reasons), v4 chrome, status tag labels, `allocation-cells.njk` (not reached by CSoC). Three words files hold HTML round data (`search-panel` resultsFor, `activity` viewSubmission, `allocation-panel--allocation-first` assignTo).
- Action states against a true before (the commit before d0a58544, served from a worktree on a second port, one session per journey, redirects followed): CSoC admin list action errors (nothing selected, already unassigned), assign to me and unassign banners, Assigned to me, team, completed and Cancelled tabs, search with and without a term; basic user accept and cancel journeys with an organisation (check, email preview, confirm, cancelled email, cancelled submission, the four cancel reasons, the accept error); registration, packaging data and approved people assign errors and banners, and `?view=future`. 53 pages, 0 changed in words or markup (3 differ only in the clock time of the decision).
- `/content` reach: follows includes named in a variable (`allocationPanelInclude`, `aboveTabsInclude`, a tab's `include`), `version ~ "…"` includes, macros' `./template.njk`, and words a template reads from another file. The activity timeline labels moved from the admin details words file to `detail-body.content.md`, the include both details pages share, so their reach is right. A words file with no template beside it is never shown as "only this page".
- Size of the change: templates +466 −363 lines, words files +647, route +37 −26. Logic changes beyond a move: `CANCELLED_TAB_SPECS` became `cancelledTabSpecs(words)` so edits show on reload; the producer certificate's statement and certificate declarations became one block with `{document}` gaps.
- Not checked: the compliance scheme (statement) version of the cancel and accept pages (no scheme can be cancelled in a fresh session), distribute, the basic user "Your tasks" labels with work in them.
- Plan item 5, option C, 8 Dec 2026:
  - Config dump (every tab spec for both nouns, the column builders, the producer type navigation, CSoC `columnsFor` and `searchColumnsFor` for both producer types with and without obligations, and the other workflows' columns and tabs): identical before and after, keys sorted. Only the order of keys inside each tab object changed.
  - `npm test`: 24 suites, 354 tests pass, including a new test that every tab, CSoC column and producer type item has its words. Deleting a tab's `emptyText` fails it.
  - Snapshot compare (`before-allocation-words` → `after-allocation-words`): 1,014 pages, 0 changed.
  - `/content`: the CSoC admin and basic user lists now show `tabs-list.content.md` and `list-producer-type-nav.content.md` under Shared content. The tab words list the CSoC, registration, packaging data and approved people lists under Used on pages. Registration, packaging data, approved people and the certificate details page list the same files as before.
  - Edit on reload: changing the Unassigned tab label showed on the CSoC, registration and packaging data lists on the next load, with no restart.
  - Not moved (still in JS): the other workflows' own wording (list headings, search wording, workload wording, their column headings), the CSoC list heading and caption, search wording, workload wording, `mineUnassignLabel`, column tag labels (Met, Not met, Compliant, Not compliant) and empty text (No data), and the registration lanes navigation.
  - Shortcut: `/content` keeps one list of files for the whole app while a request runs, so two `/content` requests at once could mix their files. Fine locally; noted in `app/lib/content-view.js`.
- Plan item 6, 8 Dec 2026:
  - `npm test`: 24 suites, 365 tests pass, including a new test that each of the five submission statuses (a fixed list, from the three functions that set them) has its words. Deleting `Submitted` fails it.
  - Snapshot compare (`before-status-tags` → `after-status-tags`): 1,062 pages, 0 changed.
  - Marker check: with "ZZ " before every label, all five labels showed with the marker across the snapshot, and the flagged Cancelled tab (`?a21-cancelled-tab=on`, not reached by the snapshot) showed it on all 10 rows. The only bare status tags left are the status row at the top of the details, accept, cancel and cancelled submission pages, which the `defra-internal-frontend` package draws with words from `app/lib/defra-internal-frontend.js`. That file is shared with v3, so it stays.
  - `/content`: the CSoC lists and details page list `status-tags.content.md` under Shared content.
  - Not moved: the details page status row (above); Met, Not met, Compliant and Not compliant, which sit in several page words files and in `allocation-workflows.js`, and two of those words files (`certificate-details`, `details-status-and-organisation`) had another session's changes open.
- Open: none of the plan items is left unbuilt.

Export link (plan items 1–4), 2 Dec 2026: built and checked as below, then removed at the user's request. Plan item 5 was not started. The record below is kept for reference.

- `npm test`: 20 suites, 275 tests pass; data and journey checks pass.
- Copy check: run by the commit hook.
- Snapshot compare (pages changed vs expected): 1142 pages, 2 changed. `/` adds the flag checkbox (expected). `/v4/certificates-of-compliance/admin-user/certificate-details` changed only in tab counts (Assigned to me 0 → 5, Assigned to team 65 → 60), from shared session state between captures, not this change: the link is off by default.
- Scenarios walked (Playwright): flag off → no link on v4; flag on → checkbox checked on the home page, no link on v3, link on `/v4/registration` and a registration details page; each downloads `<path>-<query>.md` with front matter and one line per piece of wording, table body rows left out.
- Commit: 0c1e69d5 (built); removed in the commit that follows it.
- Plan item 8, 8 Dec 2026:
  - `npm test`: 24 suites, 372 tests pass.
  - Value checks in node: `t()` on a v4 request gives the same words as `WORDING` for every key, and v3 still reads `WORDING`; each cancel reason's label (producer and scheme), first and second paragraph (with the signer's name) and each material name match the old JS exactly (0 differences).
  - Snapshot compare (`before-round-2` → `after-item-8`, 1,062 pages, v3 and v4): 1 changed, the prototype index `/`, from another session's uncommitted `index.njk` edit, not this work. `/v4/regulator-index?persona=admin-user` not reached for the same reason (its link changed).
  - Cancel journey, admin user, a producer (101030) and a compliance scheme (242526): reason, check page ("Producer can meet recycling obligations" / "Compliance scheme can meet recycling obligations"), confirm, details page shows the recorded reason, cancelled email shows the reason's paragraph. Email preview for both, all four reasons: both paragraphs shown.
  - On-screen check (page text against every words file the page read): admin and basic user lists (unassigned, mine, completed schemes, search with and without results, empty search), the flagged Cancelled tab, admin and basic details, producer certificate, email preview. Left over: data only (names, dates, addresses, recorded cancel and history reasons from `app/data/certificates.json`), the page links' "⋯" (a character in the package's template) and the flow recorder tool.
- Plan item 7, 8 Dec 2026:
  - `npm test`: 419 tests pass, including `tests/lib/words-edit.test.js`. That file covers: the writer on a sample file (plain, quoted and spaced keys, a block value, a colon, quotes and #, two lines, empty), with comments and the notes below the words kept; a missing key or a group refused; nothing written outside v4 words files; the local-only rule (another computer, another site, https, no Origin); marks out of attributes and the title; no marks outside edit mode or on empty words; no routes, switch or marks when `DYNO` is set. The key test now also reads `pageContent.pageContent(` in JS.
  - Snapshot, edit mode off (`after-item-8` → `after-item-7`, 1,062 pages): 2 changed, the basic user's cancelled submission pages, whitespace only, from the other session's merge of that page into certificate details. No page holds a mark.
  - Every v4 page in the snapshot rendered in edit mode (264): no new errors (`/v4/submission-history/historical-submissions` gives 500 with edit mode off too), no marks in a tag or title, no unclosed marks; 181 pages have words to edit, 3,216 pieces.
  - Walked in a browser (Playwright): switch off, nothing outlined; on, 69 pieces on the admin list; a tab label built in JS (panel: `adminTabs.unassigned.label`, `tabs-list.content.md`, 6 pages) saved and showed on reload; a gap value shows `unassigned {noun}{n_s}`; Cancel closes; a value with a colon, quotes and # and a two-line value saved and read back exactly; three saves in a row; words inside a button (Search); the details page (90 pieces, 4 nested); switch off again, no script. Saving the original value back left the file byte for byte as it was.
  - Save refused (403, file unchanged) from another site's Origin and with no Origin.
  - Every v4 page with edit mode off and on, same starting session (265 pages, the flagged Cancelled tab included): `<main>` is the same once the marks are out; 174 pages carry marks. The CSoC Excel downloads (producers, schemes) and the registration and packaging data CSV downloads, with edit mode on: no marks. Switched off again with the same cookie: no page has a mark.
  - The writer over every value in every v4 words file (29 files, 394 values), with its own words and with a value holding a colon, quotes and #: each file reads back exactly, with only that value changed.
  - The posted fields (`words-edit-…`) are not kept in session data; only the switch's own on/off key is.
  - Through port 3000 from another computer on the network, with a hand-written localhost Origin: saved (200). Through port 2950: refused (403). Recorded as a shortcut above.
  - Not checked: a screen reader with the panel; words whose value holds tags across elements (outlines the element round them, by design).

