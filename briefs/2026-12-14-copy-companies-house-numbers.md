---
title: Copy Companies House numbers for a FAME check
status: agreed
started: 2026-12-14
area: v4 approved people first (/v4/approved-persons/index), then other v4 submission types
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Copy Companies House numbers for a FAME check

**Agreed 14 Dec 2026. Build not started:** the user asked to keep it not started. Start the build only when the user asks.

## 1. Context and goal

- **Problem and trigger:** Today regulators copy a column of numbers out of a spreadsheet and paste them into FAME to get a bulk report on whether people are on Companies House (user, 14 Dec 2026). The user asked for a way to copy the column in the prototype's UI, without a spreadsheet, that is accessible. In v4 a new approved person verified through the Companies House API is auto-approved (brief `2026-12-03-approved-people-companies-house-verification`). This is the fallback for rows that cannot be auto-accepted (user, 14 Dec 2026: "this is for a fallback is they cant do auto accept").
- **Who:** Every regulator user who works on approved person applications, in their own nation. Same for all users: the admin and basic user split is a future release (user, 14 Dec 2026; see memory "allocation first release vs future").
- **User needs:** ACC-01 ("to check company profile information has been provided and is accurate", PP-01; also PP-55). ACC-01's note: "Checks agains Companies house are frequent and ongoing to ensure compliance. These checks are currently done manually - either directly on the Companies house website, or via 3rd party sofware (FAME)".
- **Evidence:**
  - User, 14 Dec 2026: the number pasted into FAME is the Companies House number, not the RPD organisation ID.
  - EA `(Template) Enrolment Tracker.xlsx` (`app/assets/spreadsheets/Grey IT spreadsheets/EA/`): `RPD Report` and `FAME Report` are pasted inputs; the hidden `Checks` tab looks up the director name in FAME "for that company number" → "Approve", otherwise "For Review".
  - `app/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS.md` section 7: regulators copy data between FAME and spreadsheets; the Enrolments team reports this as a primary pain point.
  - `app/docs/cdp-across-journeys/flows/approved-people-process-map.md:60`: "Assigned regulator checks within 28 days: Companies House website or FAME".
- **Outcomes:** A regulator gets the Companies House numbers of the applications they need to check by hand straight from the list, ready to paste into FAME, with no RPD report export or spreadsheet column to copy. (agreed by the user, 14 Dec 2026).
- **Done looks like:** On `/v4/approved-persons/index`, any user can tick rows on a tab with work to do, copy, and paste one Companies House number per line into another app. It works by keyboard and with a screen reader, and without JavaScript. Ticked rows with no company number are left out and the user is told how many. Behind a feature flag (agreed by the user, 14 Dec 2026).
- **In scope:** The v4 approved people list: the regulator ticks rows that could not be auto-accepted and copies their Companies House numbers. Built as a shared include so other v4 lists can use it later (user, 14 Dec 2026).
- **Out of scope:**
  - Bringing FAME's bulk report back into the prototype: the report still goes into the tracker (user, 14 Dec 2026).
  - Other v4 lists (registration, packaging data, CSoC): later, using the shared include (user, 14 Dec 2026).
  - Different behaviour for admin and basic users: future release (user, 14 Dec 2026).
  - A Companies House column on the list (user, 3 Dec 2026: no Companies House column).
- **Constraints:**
  - v4 only. v3 is a record.
  - Accessible: WCAG 2.2 AA. Works by keyboard; the result is announced to screen readers; it still works without JavaScript or when the browser blocks the clipboard.
  - The v4 lists are split into pages on the server (`app/lib/v4/server-list.js`), so copying only the visible table would miss rows.
  - No copy component in `@defra/waste-regulator-components-fe`, GOV.UK Frontend or MoJ Frontend (checked 14 Dec 2026).
  - The list has no Companies House column (user, 3 Dec 2026).
  - Row checkboxes exist today only on the admin user's tabs, for assigning (`app/views/v4/includes/allocation/table-cells.njk`: unassigned, team, mine, completed). The basic user's "To action" and "Completed" tabs have none (kind `own`).
- **Data:**
  - Companies House number: `organisation.companiesHouseNumber` in `app/data/organisations.json` (543 organisations; numbers are real).
  - Check result for new approved people: `app/data/v4-companies-house-checks.json` (`verified`, `not-on-companies-house`, `entered-by-hand`). Not listed there = a change of approved person. Changes and delegated people always need review.
- **Decisions already made:**
  - Companies House number, not RPD organisation ID (user, 14 Dec 2026).
  - Only for rows that cannot be auto-accepted (user, 14 Dec 2026).
  - Could be done for other submission types, so this is its own brief (user, 14 Dec 2026).
  - Only the rows the regulator ticks are copied, not the whole tab (user, 14 Dec 2026).
  - Build on approved people only now, reusable by other v4 lists later (user, 14 Dec 2026).
  - Ticked rows with no company number (not on Companies House) are left out of the copy, and the user is told how many (user, 14 Dec 2026).
  - Same for every user; no admin and basic user split (user, 14 Dec 2026).
  - Only on tabs with work to do, not Completed (user, 14 Dec 2026). Auto-approved rows sit in Completed, so the work tabs hold only rows that need a check by hand.
  - Behind a feature flag, off by default (user, 14 Dec 2026). v4 flags are session keys set by the checkbox form on the home page's Caseworking in CDP card (`POST /v4/feature-flags`, `app/views/v4/VERSION.md` "Feature flags on the home page"). Flag-only words go in their own group in the `.content.md` file (memory "flagged words marked").
  - Today, after FAME gives the bulk report, the regulator pastes it into the tracker spreadsheet, which works out Approve or For review (user, 14 Dec 2026; matches the EA Enrolment Tracker's `FAME Report` and `Checks` tabs).
- **Assumptions:**
  - **Assumption:** FAME accepts a list of company numbers pasted in, one per line.
  - **Assumption:** some Defra browsers may block the clipboard.

**Clarity:** (14 Dec 2026, agreed by the user) Goal and outcomes 0.8 / 0.8 · Users and evidence 0.8 / 0.7 · Scope 0.8 / 0.7 · Data and rules 0.8 / 0.7 · Done 0.8 / 0.7

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | A ticked row is accepted or rejected by someone else before the regulator copies | Its number is not copied. The regulator is told how many ticked rows were no longer work to do. The rest still copy. | **Assumption**, from "only tabs with work to do" (s1) and assign's `decided` bucket (`app/lib/v4/allocation-layer.js:793-807`) |
| S2 | A ticked row is reassigned or unassigned before the copy | Still copied: holding does not matter for a number check | s1: same for every user. **Assumption:** holding is irrelevant (Q3) |
| S3 | The regulator ticks rows, then pages, sorts, changes tab or searches | Only the ticks on the current page are copied, and the page makes that clear | User, 14 Dec 2026 (Q2). Paged on the server (`app/lib/v4/server-list.js:52-65`) |
| S4 | An organisation's approved person row and delegated person row are both ticked | The number goes in twice, one line per ticked row | User, 14 Dec 2026 (Q4). VERSION.md "One row per application" |
| S5 | A ticked row's organisation is transferred out of the nation before the copy | Left out; never shown or copied | Domain rule: another nation's record never appears (CLAUDE-REFERENCE.md "Domain rules"). `knownSelection` drops unknown ids (`allocation-layer.js:784-788`) |
| S6 | The flag is off, or turned off while a page with ticks is open | The page works as today. A copy request with the flag off returns to the list with no error | s1: behind a feature flag. **Assumption:** the server checks the flag |
| S7 | A ticked row moves between Pending and Queried, or its person is removed while pending | Still work to do: copied. A row that becomes Removed is not copied | **Assumption**, from "tabs with work to do"; Removed set at `app/routes/v4/cdp-migration.js:1391` |
| S8 | Two regulators copy the same rows at the same time | Nothing changes for either: copy writes no status, allocation or timeline entry | **Assumption**, from "FAME's report coming back in is out of scope" (s1) |
| S9 | Nothing ticked and the regulator presses copy | Error summary and inline error, as assign does (problem `empty`, `allocation-layer.js:844-847`) | CLAUDE.md "Components": `govukErrorSummary` plus inline `errorMessage` |
| S10 | Rows ticked, none has a company number (e.g. enrolment-only 900181–900188) | Nothing copied; the regulator is told how many had no number | s1 decision (user, 14 Dec 2026); `companiesHouseNumber: ""` for 900181 in `app/data/organisations.json` |
| S11 | Some ticked rows have a number, some do not | Copy those with numbers, one per line; the left-out count is in the same result | s1 decision (user, 14 Dec 2026) |
| S12 | Exactly 1 ticked row left out, then several | The count is right for 1 and for many; wording is the content designer's | s1. **Assumption:** 1 and many forms |
| S13 | The browser blocks the clipboard or the copy fails | The numbers are shown on the page, selectable, and the regulator is told the copy did not happen | s1 constraint and **Assumption** (some Defra browsers block the clipboard) |
| S14 | JavaScript is off | Copy submits the form; the list reloads with the result above the table, the numbers one per line, ready to select | s1 Done: works without JavaScript. The assign form already posts without JavaScript (`app/views/v4/approved-persons/index.njk:138`) |
| S15 | Screen reader user copies | The result (how many copied, how many left out) is announced | s1: WCAG 2.2 AA. **Assumption:** a polite live region, no focus move |
| S16 | Keyboard only | Every checkbox and the copy control are in tab order; each checkbox names its organisation | s1. Existing label pattern `table-cells.njk:117-119` |
| S17 | A user on the basic user's "To action" tab (kind `own`) | Gets the checkbox column, select-all and copy, as on the admin tabs | s1: same for every user. Today `own` has no checkboxes (`table-cells.njk:67-72,114`) |
| S18 | Completed tab, any user | No copy control. The existing Completed behaviour is unchanged | s1 decision (user, 14 Dec 2026); `selKind` is `""` for Completed (`applications-tabs.njk:58`) |
| S19 | A tampered or stale form posts ids not on the user's tabs | Not copied: the copy reads only rows the user's own tabs hold | **Assumption**, from `ownSearch` (`cdp-migration.js:259-263`) |
| S20 | Admin tabs: the copy and assign buttons act on the same ticks | Copy never assigns and assign never copies; the buttons are visibly separate | **Assumption**, from the one form posting to assign (`index.njk:138`) and `formaction` variants (`table-cells.njk:42-46`) |
| S21 | Search results above the tabs | No checkboxes and no copy on search results | **Assumption**, from the read-only search table (`index.njk:84-130`) |
| S22 | A tab or page is empty | No copy control | `applications-tabs.njk:66` renders the table and buttons only when rows exist |
| S23 | Numbers pasted into FAME | Plain text, one per line, no quotes, no blank last line; leading zeros and prefixes such as `SC` kept exactly as held | User, 14 Dec 2026 (Q5). s1 **Assumption** (FAME takes a pasted list) |
| S24 | Another v4 list adopts the include later | One shared include takes the ticked rows, the number field and the active tab; only the data source is approved-people-specific | s1 decision (user, 14 Dec 2026) |
| S25 | Pages that change with this one | Home page flag form and `POST /v4/feature-flags` (new key), the include's and page's `.content.md` (flag-only group), the list template. Counts, search, Excel export and timeline do not change | s1; `cdp-migration.js:2178-2188`; memory "flagged words marked" |
| S26 | A delegated person row held back behind a pending approved person (`apHeldBack`) is ticked | Copied like any other row | User, 14 Dec 2026 (Q6) |

**Complexity (business analyst):** Medium. One list and one new action, but ticks are lost on every page, sort, tab or search reload, and rows can go stale between ticking and copying. That forces one choice: does the server build the number list, or the browser?

**Gotchas:**

- An organisation "not on Companies House" has no company number to paste into FAME: left out, and the user is told how many (user, 14 Dec 2026).
- Select-all only ticks the rows on the page (20), although its script comment says "all pagination pages" (`app/assets/javascripts/application.js:190-192`).
- The checkbox `name` is `selected-orgs` but its value is the person application id (`table-cells.njk:117`). The copy must map id → organisation → `companiesHouseNumber` (via `current-shape.js:88,123`). The row itself does not carry the number.
- The visible "Organisation ID" column is the RPD organisation ID (`submissionId: record.orgId`). Copying it would paste the wrong value into FAME.
- `isAdmin` is true unless the persona is `basic-user` (`allocation-layer.js:184-186`), so in the first release everyone sees the admin tabs.
- A new flag must be added to the flags handler (`cdp-migration.js:2178-2188`), or it is never set.
- Not checked yet: whether the "not on Companies House" records (`app-9501` to `app-9511`) have an empty number.

**Questions for the team:**

1. Server or browser builds the list (changes S1, S3, S13, S14). For stage 3, Approach.
2. Ticks across pages and sorting. **Answered:** this page only, and say so (user, 14 Dec 2026).
3. May a user copy rows another user holds? s1 "same for every user" says yes. **Answered by s1**, unless the user says otherwise.
4. One organisation with two ticked rows. **Answered:** twice, one line per ticked row (user, 14 Dec 2026).
5. FAME format. **Answered:** exactly as held (user, 14 Dec 2026).
6. Held-back delegated person rows. **Answered:** yes, they can be ticked (user, 14 Dec 2026).
7. All wording (left-out count, empty-tick error, clipboard fallback, announcement) is the content designer's: placeholders until then.

## 3. Approach

- **Existing component or pattern to reuse:**
  - Row checkboxes, select-all and the one form around the table: `app/views/v4/includes/allocation/table-cells.njk` (`open`, `headLead`, `rowLead`) and the assign form at `app/views/v4/approved-persons/index.njk:138`.
  - A second action on the same ticks: the `formaction` buttons in `table-cells.njk` `buttons` (Assign to me, Unassign).
  - Empty-tick error: `errorOpen` / `errorClose` and the error summary, as assign does (problem `empty`, `allocation-layer.js:844-847`).
  - Copy to clipboard: `app/assets/javascripts/docs-code-copy.js` adds a button only when the Clipboard API exists. Its "Copied" text resets after 2 seconds and has no live region, so it is a pattern to follow, not a file to reuse as it is.
  - No copy component in `@defra/waste-regulator-components-fe`, GOV.UK Frontend or MoJ Frontend.
- **Reuse across journeys or keep isolated:** a shared include in `app/views/v4/includes/`, used by approved people now (user, 14 Dec 2026).

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | **Server builds the list, JavaScript adds the clipboard.** A "[Button label]" button posts the ticked rows (`formaction`) to a route that reads the current data, then reloads the list with a result above the table: the numbers in a read-only text box, one per line, the counts left out, and a copy-to-clipboard button added by JavaScript (with a status message for screen readers). Without JavaScript, or when the clipboard is blocked, the text box is still there to select. | Yes: one source of truth, so S1, S5, S10, S11 and S19 are decided on current data; S13 and S14 need no second path | Chosen (user, 14 Dec 2026) |
| B | **Browser only.** Each row carries its company number; JavaScript copies the ticked rows' numbers in one click. | No: fails "works without JavaScript"; counts use the page as loaded, so S1 and S5 can be stale | |
| C | **Both.** A as the base, plus JavaScript that copies in one click without a reload when the clipboard works. | No: two paths to build and keep in step, for one fewer click | |

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

All new wording is flag-only: it goes in its own group in the `.content.md` file, with `section: "Feature flag only: [Label]"` (memory "flagged words marked"). The four reused lines stay where they are in `table-cells.content.md`, with a comment only, because they are shared with unflagged pages.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Home page (`app/views/index.njk`), Feature flags | Checkbox label | [Label] | Placeholder |
| Home page, Feature flags | Checkbox hint | [Hint] | Placeholder |
| Approved people list, work tabs | Copy button | [Button label] | Placeholder |
| Approved people list, work tabs | Copy button, read out by screen readers only | ` selected {rows}` | Existing: `app/views/v4/includes/allocation/table-cells.content.md:19` |
| Approved people list, work tabs | Only this page's ticks are copied (S3) | [Hint] | Placeholder |
| Approved people list, work tabs | Nothing ticked: error summary and inline error (S9) | [Error message] | Placeholder |
| Approved people list, work tabs | Inline error, read out by screen readers only | `Error:` | Existing: `table-cells.content.md:24` |
| Approved people list, basic user's To action tab | Select-all checkbox, read out by screen readers only (S17) | `Select all` | Existing: `table-cells.content.md:26` |
| Approved people list, basic user's To action tab | Row checkbox, read out by screen readers only (S17) | `Select {label}` | Existing: `table-cells.content.md:27` |
| Approved people list, result | Heading | [Heading] | Placeholder |
| Approved people list, result | Text box label | [Label] | Placeholder |
| Approved people list, result | 1 ticked row had no company number (S10–S12) | [Body] | Placeholder |
| Approved people list, result | Several ticked rows had no company number (S10–S12) | [Body] | Placeholder |
| Approved people list, result | 1 ticked row is no longer work to do (S1, S5, S7) | [Body] | Placeholder |
| Approved people list, result | Several ticked rows are no longer work to do (S1, S5, S7) | [Body] | Placeholder |
| Approved people list, result | Copy to clipboard button (JavaScript only) | [Button label] | Placeholder |
| Approved people list, result | Nothing to copy: every ticked row was left out | [Body] | Placeholder |
| Approved people list, result | Status message, 1 number copied (S15) | [Body] | Placeholder |
| Approved people list, result | Status message, several numbers copied (S15) | [Body] | Placeholder |
| Approved people list, result | Status message, clipboard blocked (S13) | [Body] | Placeholder |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | Nothing is removed |

**Content designer check** (14 Dec 2026). The content designer's findings, for the user to decide:

1. The four reused lines match their source exactly (`table-cells.content.md:19, 24, 26, 27`). Check that `{rows}` gets `applications` on the approved people tabs (`applications-tabs.content.md:9`, `buttonsNoun`).
2. The nothing-ticked error could follow the assign pattern, "Select a {noun} to assign" (`app/views/v4/includes/allocation/assign-error-text.content.md:11-14`), with the noun "application".
3. Two existing words for an organisation not on Companies House: `Not listed` (`app/views/v4/registration/includes/organisation-summary.content.md:19`) and `Other company type` (`app/views/v4/approved-persons/includes/applications-tabs.content.md:22`). The left-out wording could use one of them.
4. "Companies House number" is the v4 term (`organisation-summary.content.md:13`, `manage-organisation/organisation-details.content.md:75`, `manage-organisation/search-results.content.md:15`). `Company number` appears once, on CSoC (`certificates-of-compliance/certificate-details.content.md:82`).
5. The "no longer work to do" wording should not name an organisation transferred to another nation (S5).
6. The noun "application" fits approved people (`table-cells.content.md:9-10`, `assigned-to.content.md:16-17`).

## 5. Plan

- **Pages and files that change:**
  - `app/views/index.njk`: one more checkbox in the Feature flags form.
  - `app/routes/v4/cdp-migration.js`: the flags handler (`2178-2188`) writes the new session key, off by default; a new POST route under the approved people action base takes the ticked ids, checks the flag, reads the current rows of the user's work tabs, and returns to the list with the result (S1, S5, S6, S9–S12, S19, S26).
  - New shared include `app/views/v4/includes/copy-company-numbers.njk` and its `.content.md` (flag-only group): the copy button, the "this page only" hint, and the result (text box, left-out counts, copy-to-clipboard button, status region). Takes the rows' result and the active tab, nothing approved-people-specific (S24).
  - `app/views/v4/approved-persons/includes/applications-tabs.njk`: with the flag on, on work tabs only, use the include and show the checkboxes on the basic user's To action tab (S17, S18).
  - `app/views/v4/includes/allocation/table-cells.njk`: only if needed to show checkboxes on kind `own`, through a parameter, so other lists are unchanged.
  - New small script in `app/assets/javascripts/` (or added to `application.js`): adds the copy-to-clipboard button only when the Clipboard API exists; writes the status into a `role="status"` region (S13, S15).
  - A Jest test for the route's number list: numbers as held, one per line, duplicates kept, rows with no number and rows no longer work to do counted and left out (S1, S4, S10, S11, S23, S26).
  - `app/views/v4/VERSION.md`: one paragraph on the flag.
- **Must not change:**
  - v3, and every v4 list other than approved people (registration, packaging data, CSoC).
  - With the flag off, the approved people list is exactly as today.
  - Completed tabs, search results, tab counts, the Excel export, allocation and the timeline: copying writes nothing (S8, S18, S21, S25).
  - Assign and unassign behave as today on the same ticks (S20).
- **How we check it:**
  - `npm test` passes, including the new test.
  - Pages expected to change in the snapshot compare: the home page (`/`) only. The snapshot renders with flags off, so no v4 page should change.
  - Pages to open, with the flag on: `/v4/approved-persons/index` as the admin user (Unassigned, Assigned to team, Assigned to me, Completed) and as the basic user (To action, Completed); with the flag off, the same list.
  - Scenarios to walk: S1, S3, S4, S6, S9, S10, S11, S13 (clipboard blocked), S14 (JavaScript off), S15 (VoiceOver), S16 (keyboard), S17, S18, S20, S22, S23, S26. By reading code: S5, S8, S19, S21, S24, S25.
## 6. Verification

Filled in during the Verify step.

- `npm test`:
- Copy check:
- Snapshot compare (pages changed vs expected):
- Scenarios walked:
- Commit:
