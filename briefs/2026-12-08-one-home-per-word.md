---
title: One home for each word in the v4 words files
status: done
started: 2026-12-08
area: v4 words files (app/views/v4/**/*.content.md): CSoC pages and the shared allocation includes
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# One home for each word in the v4 words files

## 1. Context and goal

- **Problem and trigger:** The same words are kept in more than one words file, so a content designer who changes one has to find and change every copy, and a missed copy leaves two pages saying different things. A scan on 8 Dec 2026 found 81 words held in more than one place across the v4 words files (`/private/tmp/claude-501/s/673740565048/scratchpad/dups.txt`). Trigger: removing duplicated words from the Cancelled tab feature flag (commits e9a3b70f, 8bfe226c), then the user asked to "review the other pages and feature flags to ensure we are reducing the load on content designers" (user, 8 Dec 2026).
- **Who:** Content designers, who change the wording in the words files; the prototype owner, who applies it.
- **User needs:** None — internal team tooling, not a regulator need. **Assumption**
- **Evidence:** User, 8 Dec 2026. The duplicate scan above. Option F of `briefs/2026-11-17-content-doc-into-prototype.md` (user, 4 and 7 Dec 2026): "Shared wording has one home (v4 only): a words file beside a shared include, or a shared v4 words file for wording with no include, such as status labels; a page never overrides it."
- **Outcomes:** A content designer changes a word in one place and every page that shows it changes. Words that mean different things stay separate, so changing one never changes the other by accident.
- **Done looks like:** Running the duplicate scan again lists only the words the user agreed should stay separate, and every page shows exactly the same wording as before.
- **In scope:** words are shared only where the same kind of element repeats (user, 8 Dec 2026). The sorting below was proposed by Claude for the user to confirm (user, 8 Dec 2026).
  1. **The cancelled submission page becomes a state of certificate details** (user, 8 Dec 2026). 50 of its 51 words already match `certificate-details.content.md` exactly, key for key; only the browser tab title differs ("Cancelled submission – {orgName} – GOV.UK"). It already uses the details page's Declaration and Recycling obligations macros. Its own status and organisation macro differs only in its rows (no Assigned to or Accepted rows, the signer's row labelled with their role, always a Cancelled tag) and it leaves out Current year, Previous years, activity and the buttons.
  2. **The same element on several pages** shares one home:

  | Words | Element | Where now |
  |---|---|---|
  | "Error: " | page title prefix on an error | 5 page files |
  | "There is a problem" | error summary title | 5 files |
  | "Back" | back link | accept, cancel, cancel check, email cancelled |
  | "Continue" | button | accept, cancel |
  | "certificate", "statement", "Certificate", "Statement" | the document's name, filled into sentences | 7 files (not producer certificate) |
  | "producer", "compliance scheme" | the organisation's type, filled into sentences | cancel, certificate details |
  | "No data", "Not applicable" | empty value in a row or cell | 12 and 3 places |
  | "{date} at {time}" | date and time | certificate details (2), cancelled submission |
  | " (opens in new tab)" | link suffix | submission history, previous years |
  | "Back to home", deadline notice | the list page for each persona | admin user and basic user lists |
  | "From:", "To:", "Subject:", sender, department, "What you need to do" | the cancellation email | email preview page, its macro, email cancelled page |
  | "Enter a note" | the note field's error | certificate details, activity |
  | "Contents", "All submissions", "Assign", "Download list (CSV)" | the allocation list, tabs and panel | CSoC list includes and the shared allocation includes |
  | "Assigned to", "Actioned by", "Unassigned" | the list table's columns and cells | list table and search results (same table) |
  | "s" | plural ending | list search, list messages |
  | "Completed" tab words (label, count line, caption, empty message) | the Completed tab | admin user and basic user tabs, same file |
- **Out of scope:**
  - The producer certificate page (`producer-certificate.content.md`) keeps its own words, though many match certificate details: the producer sees a different service, so a content designer may want different words there (user, 8 Dec 2026).
  - The same words in different kinds of element keep their own copies (user, 8 Dec 2026): "Organisation ID", "Organisation name", "Date submitted", "Submission status", "Regulation 43", "Recycling obligations", "Cancelled by", "Reason" and "Reason for cancellation" as a list column, a details row, a heading or an email heading; "Assigned to" as a details row; "Actions" and "Action" in different tables; "Assigned to me" as a panel row and a tab; "Unassigned" as a details row, an activity entry and a tab; "Compliance scheme" and "Name on account" (producer certificate).
  - Words that look the same but mean different things, such as "Completed" as a tab and "Completed" as a status — a content designer may want to change one without the other (user, 8 Dec 2026, group 3).
  - Changing any wording — what every page says stays exactly the same.
  - Wording still written directly in templates and JS (the other feature flags, registration, packaging data and approved people) — those pages have no words files yet; they move when someone works on them (`briefs/2026-11-17-content-doc-into-prototype.md`, option F).
  - v3 — it has no words files.
- **Constraints:** v4 only. What every page shows must not change: the snapshot compare must show no changed pages. `tests/lib/page-content.test.js` checks that every key a template or route asks for is in the file it loads.
- **Data:** Not applicable — no mock data changes.
- **Principle (user, 8 Dec 2026):** a content designer must be able to change words without wading through complexity, and change a word once to change it everywhere it means the same thing.
- **Decisions already made:**
  - Each v4 CSoC page's wording lives in a `.content.md` words file beside its template, viewable at `/content/<page path>` (user, 4 and 7 Dec 2026).
  - Shared wording has one home; a page never overrides it (user, 4 Dec 2026, option F).
  - **Changed 8 Dec 2026 (user):** earlier on 8 Dec the user accepted that certificate details and the cancelled submission page each keep their own copy of the words they share (commit c4e76659, memory `project-cancelled-page-mirrors-certificate-details`). The user now wants one home for those words.
  - Feature flag words keep only what the flag adds, between START and END comments (user, 8 Dec 2026).
- **Assumptions:**

**Clarity (8 Dec 2026, round 1):** Goal and outcomes 0.9 ✓ · Users and evidence 0.8 ✓ · Scope 0.8 ✓ (sorting to confirm) · Data and rules 0.8 ✓ (no data changes) · Done 0.9 ✓

## 2. Scenarios

From `business-analyst`, 8 Dec 2026. Complexity: the risk is in `certificate-details.njk`, not in moving the words. Details already branches on `cert.reviewStatus == 'Cancelled'`, so the cancelled state needs its own flag from the route.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Admin user and basic user open `/cancelled-submission` | Same page as today; back link `journeyBase + /certificates?producer-type=<type>`, no `&tab=` | `cancelled-submission.njk:25-29`; details adds `&tab=` (`certificate-details.njk:36`) |
| S2 | Producer and compliance scheme | Certificate or statement words; scheme has the Regulation 43 row but no Regulation 43 section | `cancelled-submission.njk:19`, cancelled macro `:28`, `certificate-details.njk:154` |
| S3 | `?cancellation=<n>` | The nth cancellation, oldest first; out of range or not a number falls back to the latest | route `cancelledSubmissionLocals` |
| S4 | Latest cancellation, certificate still Cancelled | Submission time kept only when the date is the certificate's own | route |
| S5 | Latest cancellation, since re-submitted | Shown as Cancelled; no buttons, no Assigned to row, not the live date | route (`reviewStatus: 'Cancelled'`) |
| S6 | No `by`, no date or no time | No Cancelled by row without `by`; no date row without a date; date without "at" when no time | cancelled macro `:66-71` |
| S7 | No company number | "No data" in place of the Companies House link | both macros |
| S8 | No submission date | "No data" | cancelled macro `:51-57` |
| S9 | Flag `a21-previous-submissions` on | No Activity section on the cancelled state | `certificate-details.njk:177,197` |
| S10 | Flag `a21-cancelled-tab` on or off | Page unchanged | route |
| S11 | Sticky footer variant | No buttons | `certificate-details.njk:232` |
| S12 | Unknown orgId, or nothing cancelled | As today: `certFor`, or back to details | route `:433-438` |
| S13 | What the cancelled state leaves out | No Current year, Previous years, email link, banners, Assigned to, Name on account; signer row labelled with their role; inset full width; declaration not in a grid | `cancelled-submission.njk`, details `:142-226` |
| S14 | Browser tab title | "Cancelled submission – {orgName} – GOV.UK" | `cancelled-submission.content.md` |
| S15 | Certificate details in every state it has today | Pending (buttons, admin Assigned to row, holder refusal), Accepted, Cancelled now (Previous years and email link stay), Not submitted, every banner, error title prefix, Activity flag on and off: unchanged | `certificate-details.njk` |
| S16 | Every page whose words move to a shared home | Same words on the page; key test finds every key | `tests/lib/page-content.test.js` |
| S17 | `/content` for the cancelled page and for certificate details | Lists the details words and the shared file; the button that opens the page's words file still shows | `app/lib/content-view.js` (`own` holds files used on one page only) |

**Gotchas:**
- The cancelled route sets no `activeTab`; the cancelled state keeps today's back link instead of the admin one.
- The cancelled route must not pass `stickyFooter`, `holder`, `commentError` or banner flags.
- `/cancelled-submission` links are built in `submissionUrlsFor`, `app/lib/data/certificates.js:99` and `app/lib/coc-utils.js`: the address stays.
- `VERSION.md:60` names the cancelled page's macro; update it.
- The page-content test checks a macro's `words.…` keys against the first `pageContent` call in each page that imports it, and matches a variable name even in comments: name the shared variable `commonWords`, never `common`.

**Questions for the team:** none blocking.

## 3. Approach

- **Existing component or pattern to reuse:** `certificate-details.njk` and its words file; the variant rule in CLAUDE.md (a variant extends the existing macro with a param, never a copied file); the `/content` view, which lists a page's own and shared words files.
- **Reuse across journeys or keep isolated:** v4 CSoC only; both personas use the same templates already.
- **Open items agreed (user, 8 Dec 2026):** "{date} at {time}" has one key, read by both sections; the Completed tab's words have one group, read by the admin user's and the basic user's tabs.
- **How C works:** no change to the words loader. A template or macro that shows a shared word loads the shared file itself (`{% set commonWords = pageContent("…/includes/common") %}`), so the `/content` view lists it under the page and the key test checks it. Where a word already lives in a shared include's file, that file is its home and the other copy reads it, so `common.content.md` holds only words with no other home.

**Cancelled submission page**

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | One words file, two templates: delete `cancelled-submission.content.md`; the cancelled page reads `certificate-details.content.md`, which gains the cancelled tab title. Templates stay as they are | | |
| B | A state of certificate details: A, plus the cancelled page's template and its status macro are removed. The route keeps the `/cancelled-submission` address (links in history tables and the download keep working) and renders `certificate-details.njk` in a cancelled state, which hides what the cancelled page leaves out. The status and organisation macro takes a cancelled variant | Yes: what the user asked; one page and one words file to look after | ✓ (user, 8 Dec 2026) |

**Words the same element repeats on several pages**

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| C | One small shared words file for v4 CSoC (`certificates-of-compliance/includes/common.content.md`) holding only those words, each with a comment saying where it shows. A page's own file says at the top which shared files it also uses | Yes: one place to look, and short | ✓ (user, 8 Dec 2026) |
| D | No new file: each word moves into the words file of the include or macro that shows it (for example the error summary words into one error include) | | |

## 4. Content

No wording is added, changed or removed: words move between files, character for character. Comments in words files (where a word shows, which shared files a page uses) are notes, not page wording.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| None | | | |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | |

**Content designer check:** Not needed: no wording changes.

## 5. Plan

**Proof first.** Before any change: `npm run snapshot capture before-one-home-per-word`, and save curl output of a fixed set of pages (both personas; producer and compliance scheme; `?cancellation=0` on an organisation with more than one cancellation; a cancellation with no `by`; no company number; `a21-previous-submissions` on; certificate details Pending, Accepted, Cancelled and Not submitted; accept, cancel, cancel check, email preview, email cancelled, both list pages and the Completed tab). Diff again after the build.

- **Pages and files that change:**
  1. **Cancelled page becomes a state of certificate details.**
     - `app/routes/v4/certificates-of-compliance.js`: the `/cancelled-submission` route renders `certificate-details` with `cancelledSnapshot: true`. Address and `cancelledSubmissionLocals` unchanged.
     - `certificate-details.njk`: when `cancelledSnapshot`, its own tab title and back link, full-width inset, no Regulation 43 section, declaration not in a grid, no Current year, Previous years, Activity, buttons, banners or email link.
     - `macros/details-status-and-organisation/template.njk`: a `cancelledSnapshot` param gives the cancelled rows (always Cancelled; by, date and reason each on their own; signer row labelled with their role; "No data" when there is no submission date; Regulation 43 never "No data").
     - `certificate-details.content.md` gains `cancelledPageTitle: "Cancelled submission – {orgName} – GOV.UK"`, carried across verbatim.
     - Deleted: `cancelled-submission.njk`, `cancelled-submission.content.md`, `macros/cancelled-submission-status-and-organisation/`.
  2. **Shared words.** New `certificates-of-compliance/includes/common.content.md`, each word with a comment saying where it shows: `errorPrefix` ("Error: "), `errorSummaryTitle` ("There is a problem"), `back` ("Back"), `continue` ("Continue"), `producer` and `complianceScheme` groups (`document`, `Document`, `producer`, `Producer`), `noData` ("No data"), `notApplicable` ("Not applicable"), `dateAt` ("{date} at {time}"), `opensInNewTab` (" (opens in new tab)"), and for the two list pages `backToHome` ("Back to home") and `deadlineNotice` ("The submission deadline of 31 January 2027 has passed."). Each template or macro that shows one loads it as `commonWords`, and its own copy is deleted: accept, cancel, cancel check, email cancelled, certificate details and its macros, the previous years macro, list table cells, list search, the cancelled list table, both list pages.
     - Words with a shared include already: the other copy reads that file and deletes its own. Email From, To, Subject, sender, department: `macros/cancel-email-preview/template.content.md` (the email preview page reads it); "What you need to do" moves there too, read by both email pages. "Enter a note": `v4/includes/allocation/activity.content.md`. "All submissions", "Assign", "Contents", "s": the allocation include files. "Assigned to", "Actioned by", "Unassigned" for the list table: `list-table-cells.content.md`, read by list search. "Download list (CSV)": `list-tabs.content.md`.
     - `cancel-certificate.content.md` keeps "as not met" and "" for its own sentence, outside the shared groups.
     - `v4/includes/allocation/tabs-list.content.md`: one `completed` group, read by the admin user's and the basic user's tabs (`app/lib/allocation-workflows.js`).
     - Every page words file that uses `common.content.md` says so in a comment at the top.
  3. **Records.** `app/views/v4/VERSION.md`; memory `project-cancelled-page-mirrors-certificate-details` (now one page).
- **Must not change:** any page's HTML apart from whitespace; the `/cancelled-submission` address and its links; v3; `producer-certificate` (out of scope); `activity.content.md`'s "No data" (the allocation include also serves registration, packaging data and approved people); the words in group 3 and the different-element list in section 1.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: only the cancelled submission pages, and only in whitespace. Proof: the saved curl output matches before and after once whitespace is ignored
  - The duplicate scan lists only the words section 1 keeps separate
  - Pages to open: `/content` for certificate details and the cancelled page; one cancelled page per persona
  - Scenarios to walk: S1–S17

## 6. Verification

**Changes from the plan (8 Dec 2026):**
- `list-table-cells.content.md` keeps its own "No data" and "Unassigned", and `v4/includes/allocation/list-messages.content.md` keeps its own "There is a problem". These are shared tables and messages that every v4 list uses, not only CSoC, so the same rule applies as for `activity.content.md`. `allocation-workflows.js` also reads the table's "No data".
- The Completed tab was done after the first commit, once the other session had committed its change to `tabWords()`. `tabs-list.content.md` now has one top-level `completed` group, and `tabWords(null, 'completed', noun)` reads it for both personas.
- Fixed during the build: the cancel page's "{notMet}" was filled on the wrong reason's hint.

**Results:**
- `npm test`: 25 suites and 415 tests pass.
- Before and after HTML, ignoring whitespace (`<main>` of each page, or the whole page where there is none):
  - 2,017 GET pages match. These are certificate details for all 454 organisations, both personas, with `a21-previous-submissions` and `a21-cancelled-tab` both off and both on. The set also covers every `/cancelled-submission` with `cancellation` unset, 0, 1 and out of range; all list tabs, both personas, flags off and on; and the email preview.
  - 56 decision-flow pages match, comparing the last commit (run from a worktree) with the working tree, title and `<main>`. For each persona there are 2–3 cases, and the flow covers:
    - accept error and cancel error
    - the cancel page with a reason held
    - the check page and the email preview
    - a blank case note error
    - the cancel and accept banners
    - certificate details when the certificate is cancelled now
    - the email cancelled page and the cancelled submission
    - search error and search results
- Browser tab titles: the cancelled page still shows "Cancelled submission – {orgName} – GOV.UK"; details still shows "{orgName} – Certificate of compliance – GOV.UK".
- `/content`: the cancelled page lists `certificate-details.content.md` and `includes/common.content.md`; details and accept list the shared file.
- Duplicate scan: 81 → 46. What is left: the producer certificate, the same words in different elements, the shared allocation files above, and words added since by other work ("[Placeholder text]", "Select a {noun} to assign").
- Completed tab (second commit): `npm test` 25 suites and 419 tests pass. The tab words built by `adminTabs()` and `ownWorkTabs()` for "submission", "application" and "approved person" are the same from the last commit and from the working tree (JSON diff, no differences). The Completed tab loads for both personas on CSoC, registration, packaging data and approved people, with its caption ("Completed submissions" or "Completed applications").
- Snapshot compare: 1,062 pages, 2 changed. Both are basic user `/cancelled-submission?orgId=100105` pages (cancellation 0 and 1), and both are the same once whitespace is ignored. One page is no longer reached: `/v4/certificates-of-compliance/cancelled-submission`. That was the deleted template, which the kit served with no data. The crawler starts from every template, and nothing links to it.
- Commits: `1ba69f1d` (cancelled state and shared file), then the Completed tab.
