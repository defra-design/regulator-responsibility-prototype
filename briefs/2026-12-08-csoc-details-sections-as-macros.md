---
title: CSoC details page sections as macros
status: done
started: 2026-12-08
area: v4 certificates of compliance details and cancelled submission pages
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# CSoC details page sections as macros

## 1. Context and goal

- **Problem and trigger:** The CSoC details page is built from one shared body include (`certificates-of-compliance/includes/details-content.njk`) and five includes inside it that read the body's variables without being given them. A content designer has to go through several includes to find a section's words, and the same words are written twice: the declaration and the "Recycling obligations" heading are identical in `details-content.content.md` and `cancelled-submission-content.content.md` (content designer check, 7 Dec 2026, in `briefs/2026-12-07-v4-includes-by-area.md`). The user asked whether macros would be better (8 Dec 2026).
- **Who:** Content designers editing words files; designers and developers changing the page.
- **User needs:** None: internal team tooling. **Assumption**
- **Evidence:** User, 8 Dec 2026: "this will ensure all macros are in one template making it easier for a content designer to change labels and content without going through multuple includes". CLAUDE.md: "Anything rendered twice on one page must be a macro. A variant extends the existing macro… with a param". The two details page templates differ only in the back link, `showAssignedTo` and their words file (read 8 Dec 2026).
- **Outcomes:** Opening the details page template shows every section of the page, in page order, as a named macro call. All the page's own words are in one words file beside the page, so a content designer changes labels and content in one place per page.
- **Done looks like:** One CSoC details page template, rendered for both admin and basic users, that is a list of macro calls, one per section; each section's words come from the page's one words file, passed into the macro; the cancelled submission page works the same way with its own words file; no page looks different.
- **In scope:** the admin and basic user certificate details pages; the cancelled submission page (it shares the declaration and recycling obligations); their sections: status and organisation details, declaration, recycling obligations, submission history, accept and cancel buttons.
- **Out of scope:** the CSoC list pages (later); the producer certificate's declaration (different wording: it speaks to the producer as "you" and has a "verified by" line; merging wording is a content decision, not ours); shared includes used by other areas (`activity`, `holder-message`) and the shared `coc-previous-years` macro, which are called as they are; v3; page addresses.
- **Constraints:** v4 only. Never change wording: identical copies may become one; different copies stay apart. Shared working tree: one commit, staged and committed in one command.
- **Data:** Not applicable: no data or state changes.
- **Decisions already made:** One words file per page: the page passes each section's words into its macro (user, 8 Dec 2026, chosen over one words file per section). One details page template for both admin and basic users (user, 8 Dec 2026). Words live in a `.content.md` beside each template (user, 4 Dec 2026). CSoC-only includes live in the CSoC folder, named for the page they serve (user, 7 Dec 2026). Sections become macros (user, 8 Dec 2026). Do this before the "find words" and line-link tooling (user, 8 Dec 2026).
- **Assumptions:**
- **Trade-off the user chose:** with one words file per page, wording that two pages show is written in both files. The declaration, the status and organisation rows and the recycling obligations table words will be in both `certificate-details.content.md` and `cancelled-submission.content.md`, and must be edited in both. Shared includes from other areas (`activity`, `holder-message`) and the shared `coc-previous-years` macro keep their own words files, so `/content` still shows them as shared.

**Clarity:** Goal and outcomes 0.8 ✓ · Users and evidence 0.7 ✓ · Scope 0.8 ✓ · Data and rules 0.8 ✓ · Done 0.8 ✓ (8 Dec 2026).

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

| # | Scenario | Expected (unchanged) | Source |
|---|---|---|---|
| S1 | Admin opens a case that is unassigned or held by someone else. `holder-message.inset` picks its wording from `a21.isAdmin`, which a macro cannot see. | Admin sees the admin unassigned inset; basic user the basic one; a held case names the holder for both. The persona is passed in, never left to fall through to basic wording. | `holder-message.njk:29-41`; `briefs/2026-12-02-action-only-assigned-cases.md` |
| S2 | The case is reassigned while the page is open, then Accept is pressed. | Details shows the refused banner; buttons replaced by the inset. | routes 292-296; details-content 60-67 |
| S3 | The case is decided in another tab or by someone else. | No second banner; buttons follow status (Pending: Accept and Cancel; Accepted: Cancel; Cancelled: none). | buttons 19-54; `_v4-csoc-allocation-scenarios.json` ~1621 |
| S4 | One-time accept or cancel banner. | Shows once; accept wins if both; cancel banner grey. | routes 1945-1950, 2200-2205; details-content 84-111 |
| S5 | Blank case note, or "Save fails" on. | Error summary linking `#comment-text`, inline error, "Error: " title prefix for both personas; `saveFailed` summary. | details-content 38-53; route `takeCommentError` |
| S6 | Cancelled case, cancelled before. | No Current year, no buttons, the email link; earlier cancellations link to `cancelled-submission?cancellation=n`. | details-content 200, 242-246; history 10-14 |
| S7 | `a21-previous-submissions` on or off. | Off: Current year table then Previous years. On: Activity after Previous years. The page computes the flag and includes `activity.njk` itself (an include in a macro sees none of the page's values). | details-content 199-228 |
| S8 | Producer or compliance scheme. | Certificate or Statement wording throughout; Regulation 43 row and section for schemes. Derived once in the page and passed in. | details-content 29-31, 145-158 |
| S9 | Not submitted (`isMonitoring`). | Probably unreachable in v4 (`SHOW_NOT_SUBMITTED=false`, redirects at 1932, 2184). Branches kept so nothing is removed. **Assumption** | routes 195 |
| S10 | Missing data: no breakdown, no glass, no company number, empty history, no cancel reason, no signer. | "No data" or rows left out, as today; never an error. | recycling 77-84, 165-167; status 58-64; history 45-47 |
| S11 | Recycling obligations totals and glass split. | Totals and Met/Not met as today; `set` inside loops still sums inside a macro; `aria-labelledby` ids kept, once per page. | recycling 4-163; CLAUDE.md obligation rule |
| S12 | Cancelled submission page. | Its own rows, order and `signer.personType` key; redirects for no cancellation or unknown orgId; any persona can open it. Its status section is not merged with the details page's (different rows). | cancelled-submission-content 33-108; routes 428-435 |
| S13 | Basic user opens a case not theirs by address. | Opens; no Assigned to row; inset instead of buttons. Admin gets Assigned to on open cases only. | status 110-122 |
| S14 | One template for both personas. | Admin back link keeps `&tab=`; basic has none and never prints "undefined"; Assigned to for admin only. | both details templates 19-30 |
| S15 | Addresses and anchors. | Both addresses stay; add-comment returns to `#case-notes`; `#comment-text` still found. | routes 1982-1994; activity 39, 47 |
| S16 | Words passed into a macro as a parameter. | A key the macro reads that the words file lacks fails a test, not prints blank. **Gap** today: the words test only checks `{% set x = pageContent() %}` refs. | `tests/lib/page-content.test.js` |
| S17 | Paths. | New macro and words paths exist (path test); removed include and words files deleted; the comment at `registration-details.njk:293` updated. | `tests/lib/v4-template-paths.test.js` |
| S18 | Copy check. | Wording merged from several files into one per page is listed in the Content table, so the commit is not blocked. | `scripts/check-copy.js:110-139` |
| S19 | `/content`. | The page's words are "own" for each persona. With one words file per page, the per-section labels agreed on 7 Dec are lost for these pages unless `/content` splits the file by section (question 1). `activity`, `holder-message`, `coc-previous-years` stay shared. | `content-view.js` |
| S20 | Activity labels read by the route. | `activityLabelsFor` loads the page words file; `examples/submission-history` follows. | routes 812-822, 2256-2275 |
| S21 | Dead pieces: `assignBanner`, the v4 sticky footer, an HTML comment in the declaration. | Carried over unchanged, so the page stays identical and no wording is removed. | routes; details-content 176-180 |
| S22 | Snapshot compare. | The two details pages and the cancelled page match apart from whitespace. | brief section 1 |
| S23 | Everything else (v3, lists, accept, cancel, email, producer certificate). | Untouched. | greps |

**Complexity:** 2 personas × 3 statuses × 2 producer types × 3 holder states × 6 one-time or flagged states. The move is mechanical; the risk is silent: about 14 page values the includes read today must each be passed to a macro, and a missing one prints blank or falls to another branch (S1), with no error.

**Gotchas:**
- A macro sees only its parameters and globals; "import with context" passes only the importing file's top level. `version`, `a21`, `data`, `holder`, `journeyBase`, `docTypeLower` must be passed.
- An include inside a macro sees none of the page's values (`activity.njk` reads six; `holder-message` reads `a21`).
- The details body has more parts than the five includes: banners, heading and caption, the snapshot or live inset, Regulation 43, the Recycling obligations heading, Previous years heading, the email link.
- The cancelled page's words are close copies of the details page's, not exact; its status section has different rows.

**Questions for the team:**
1. `/content` for a one-file page: one long table, or one table per section of the file? (S19) **Answered:** one table per section: the words file is grouped by section, each group with its own `section:` label, shown in page order (user, 8 Dec 2026).
- Decided by Claude as the build's defaults, from the code (BA questions 1–7): persona from the existing `a21.isAdmin`, passed into the macros that need it; the one template at `v4/certificates-of-compliance/certificate-details.njk`, rendered by both routes; a test that every words key a macro reads exists (S16); dead pieces carried over unchanged (S21); the self-organising and preassigned routes left alone (not mounted in v4, out of scope); the cancelled page keeps its own status and declaration macros (different rows); no spreadsheet check (no regulator process changes).

## 3. Approach

- **Existing component or pattern to reuse:** the v4 macro pattern (`macro.njk` that includes `./template.njk`, as `coc-previous-years`); `pageContent()` and `fill`; the `/content` view.
- **Reuse across journeys or keep isolated:** CSoC only. The recycling obligations and declaration macros are used by the details and cancelled submission pages.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Sections as macros; one details page template for both personas; one words file per page, grouped by section; the page passes its whole `words` to each macro | Yes | Yes (user, 8 Dec 2026: macros; one words file per page; one template; one table per section) |
| B | Sections as macros, each with its own words file | | No (user chose one words file per page) |

**Readable words files** (user, 8 Dec 2026: "simple and human readble markdown files and fields… Reference nrf-prototypes"). As in `DEFRA/nrf-prototypes` `content/*/pages/*.md` (for example `assume-liability-1/pages/developer-record.md`):
- The file opens with a plain comment: which page, its address, and when each part shows.
- Each section group starts with its `section:` label and a comment saying where on the page it appears and when.
- A comment above any wording that shows only sometimes, or that has gaps, says when it shows and what fills each gap.
- Gaps have plain names: `{docType}` and `{docTypeLower}` become `{Document}` and `{document}` (certificate or statement), as the cancel page already uses; `{orgName}`, `{name}`, `{date}` stay. What the page shows does not change.
- Unlike NRF, show/hide rules (`when:`) stay in the template, so the words file holds words only.

**How it fits together**
- `certificate-details.njk` (new, one for both personas): loads `certificate-details.content.md`, works out the shared values once (document type, the previous-submissions flag), then lists the sections in page order: banners and errors, heading and caption, inset, status and organisation, Regulation 43, declaration, recycling obligations, submission history, previous years (shared macro), activity (shared include, included by the page), accept and cancel buttons.
- Each section macro takes the page's `words` and the values it needs, named in its call. Nothing is read from the page without being passed.
- `cancelled-submission.njk` does the same with `cancelled-submission.content.md`: its own status and organisation macro (different rows), and the shared declaration and recycling obligations macros.

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| `/content` view | `section:` of `(top level)` in `v4/certificates-of-compliance/certificate-details.content.md` | Page title and back link | Existing: section label approved 7 Dec 2026 |
| `/content` view | `section:` of `banners` in `v4/certificates-of-compliance/certificate-details.content.md` | Banners and errors | Claude draft, split from the approved "Banners, errors, caption, Regulation 43, declaration and activity" |
| `/content` view | `section:` of `heading` in `v4/certificates-of-compliance/certificate-details.content.md` | Caption and inset text | Claude draft, as above |
| `/content` view | `section:` of `statusAndOrganisation` in `v4/certificates-of-compliance/certificate-details.content.md` | Status and organisation details | Existing: approved 7 Dec 2026 |
| `/content` view | `section:` of `regulation43` in `v4/certificates-of-compliance/certificate-details.content.md` | Regulation 43 | Claude draft, as above |
| `/content` view | `section:` of `declaration` in `v4/certificates-of-compliance/certificate-details.content.md` | Declaration | Claude draft, as above |
| `/content` view | `section:` of `recyclingObligations` in `v4/certificates-of-compliance/certificate-details.content.md` | Recycling obligations tables | Existing: approved 7 Dec 2026 |
| `/content` view | `section:` of `submissionHistory` in `v4/certificates-of-compliance/certificate-details.content.md` | Submission history table | Existing: approved 7 Dec 2026 |
| `/content` view | `section:` of `actions` in `v4/certificates-of-compliance/certificate-details.content.md` | Accept and cancel buttons | Existing: approved 7 Dec 2026 |
| `/content` view | `section:` of `activity` in `v4/certificates-of-compliance/certificate-details.content.md` | Activity | Claude draft, as above |
| `/content` view | `section:` of `(top level)` in `v4/certificates-of-compliance/cancelled-submission.content.md` | Page title and back link | Existing: approved 7 Dec 2026 |
| `/content` view | `section:` of `heading` in `v4/certificates-of-compliance/cancelled-submission.content.md` | Caption and inset text | Claude draft, as above |
| `/content` view | `section:` of `statusAndOrganisation` in `v4/certificates-of-compliance/cancelled-submission.content.md` | Status and organisation details | Existing: approved 7 Dec 2026 |
| `/content` view | `section:` of `declaration` in `v4/certificates-of-compliance/cancelled-submission.content.md` | Declaration | Claude draft, as above |
| `/content` view | `section:` of `recyclingObligations` in `v4/certificates-of-compliance/cancelled-submission.content.md` | Recycling obligations tables | Existing: approved 7 Dec 2026 |
| Details and cancelled submission pages | Every word the pages show | Unchanged. Words move from the section words files into the page's one words file, character for character. Identical copies in several files become one copy per page (for example "No data"). | Existing: the words files listed in section 5 |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None shown on a page | Section labels of the deleted words files (`details-content`, `details-status-and-organisation`, `details-recycling-obligations`, `details-submission-history`, `details-accept-and-cancel-buttons`, `cancelled-submission-content`, `admin-user/` and `basic-user/certificate-details`), replaced by the group labels above |
| None shown on a page | The old section label of `cancelled-submission-content`: Caption, inset text, status, organisation details, declaration and recycling obligations |
| Still on the pages, fewer copies in the words files | One copy per page where there were several (admin and basic words files merged; the cancelled page's body and the details sections merged into its words file): Back to all submissions; Compliant; Not compliant; Submitted on; Reason for cancellation; Company number; Email address; Phone number; signed the declaration to verify that:; the information they submitted is accurate; they understand that they may face enforcement action if they submit false or misleading information; Case assigned; This case is now assigned to you.; has been accepted.; declared they have complied with all other requirements in regulation 43.; declared they have not complied with all other requirements in regulation 43.; Current year; Previous years; View the email sent to; Actions; All values are in tonnes.; Glass remelt; Remaining glass; Date actioned; Action; No previous submissions |

**Content designer check:** the 5 new labels are pieces of the approved label "Banners, errors, caption, Regulation 43, declaration and activity", split by section; for the user to approve.

## 5. Plan

- **Pages and files that change:**
  - New `app/views/v4/certificates-of-compliance/certificate-details.njk` and `.content.md` (the admin and basic page words merged: the same text, plus admin's unused `document` gap word; and the words of the five details sections, grouped by section).
  - New macros in `app/views/v4/certificates-of-compliance/macros/`: `details-status-and-organisation/`, `details-regulation-43/`, `details-declaration/`, `details-recycling-obligations/`, `details-submission-history/`, `details-accept-and-cancel-buttons/`, `cancelled-submission-status-and-organisation/`. Each `macro.njk` + `template.njk`, no words file of its own.
  - `cancelled-submission.njk` and `.content.md`: list its sections as macro calls; its words file takes the words of `cancelled-submission-content` and the recycling obligations table, grouped.
  - Deleted: `includes/details-content`, `details-status-and-organisation`, `details-recycling-obligations`, `details-submission-history`, `details-accept-and-cancel-buttons`, `cancelled-submission-content` (each `.njk` and `.content.md`); `admin-user/certificate-details` and `basic-user/certificate-details` (`.njk` and `.content.md`).
  - `app/routes/v4/certificates-of-compliance.js`: both details handlers render the new template (addresses unchanged); `activityLabelsFor` loads the new words file.
  - `app/lib/content-view.js`: a words file's group with its own `section:` becomes its own table, in page order.
  - `tests/lib/page-content.test.js`: also checks every `words.x.y` a macro reads exists in the words file of each page that imports the macro (S16).
  - Live docs and comments naming the deleted files (`VERSION.md`, `registration-details.njk:293`, `activity.njk:25`, `_assessments.json` `v4-submission-history` paths).
- **Must not change:** what any page shows; page addresses; the list pages, accept, cancel, email and producer certificate pages; shared `activity`, `holder-message`, `coc-previous-years`; v3.
- **How we check it:**
  - `npm test` passes, with the macro words-key check.
  - Snapshot before and after: 0 pages changed in words or markup. Expected bookkeeping only: the crawl starts from template files, so `/v4/certificates-of-compliance/certificate-details` (the new template, opened with no organisation) appears as new, and the bare `admin-user/` and `basic-user/certificate-details` addresses (no organisation) may no longer be reached. The details pages reached from the lists must all match.
  - The 89-state before-and-after compare (CSoC actions, the other lists, the 36 CSoC pages) shows no change; plus states for S1 (admin and basic on an unassigned and a held case), S5 (blank note), S7 (`a21-previous-submissions` on), S8 (a compliance scheme), S12 (cancelled submission).
  - `/content` for both details pages and the cancelled page: one labelled table per section, in page order.
  - `node scripts/check-copy.js` passes.
  - Pages to open: admin and basic details, a scheme's details, a cancelled submission, and their `/content`.
  - Scenarios to walk: S1–S23.

## 6. Verification

- `npm test`: 24 suites, 347 tests passed. New: every macro that takes the page's words is checked against the words file of each page that imports it (this caught `declaration.noData` missing from the cancelled page's words; added there with a note that it never shows on that page), and a `/content` grouping test.
- Copy check: passes. Every piece of wording is still on the pages; only copy counts fell (persona words files merged, sections merged into one file per page), listed in section 4.
- Snapshot compare (`before-csoc-details-macros` → `after-csoc-details-macros`): 1,013 pages, 25 changed, all whitespace only (checked with whitespace stripped: 0 differ). 2 not reached: the bare `admin-user/` and `basic-user/certificate-details` addresses, whose template files are gone (expected). 4 new: the new template's own address and pages the crawler reached from it (expected).
- Scenarios walked: S1–S23 through the 97-state details set (both personas, producers and schemes, Pending/Accepted/Cancelled/not submitted, flags on and off, add note with and without text, accept, cancel, assign, cancelled submission pages): 0 of 97 changed, whitespace ignored. Journeys: 32 steps, only clock times changed; 21 steps, 0 changed; 36 steps, differences only in the page's scripts (which also differ between two runs on the same code) and the account name on 5 addresses with no persona in them; cause not traced, no difference in page content. The holder message states are all in the 97-state set (assigned to someone else 17, unassigned admin 28, unassigned basic 34, refused banner 3), unchanged.
- `/content`: the details page shows one table per section, in page order (Page title and back link, Banners and errors, Caption and inset text, Status and organisation details, Regulation 43, Declaration, Recycling obligations tables, Submission history table, Activity, Accept and cancel buttons); the cancelled page shows its 5.
- Commit: this one.
