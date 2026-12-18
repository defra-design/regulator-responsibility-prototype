---
title: Iteration links from preset feature flags, starting with approved people
status: done
started: 2026-12-18
area: home page (Caseworking in CDP card), v4 feature flags, v4 approved people
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Iteration links from preset feature flags, starting with approved people

## 1. Context and goal

- **Problem and trigger:** Each iteration so far has needed its own folder, for example CSoC Iteration 2 at `/v4/certificates-of-compliance/iteration-2/` (`briefs/2026-12-14-stable-iterations.md`). The user wants iterations to be links that set a predefined set of the home page feature flags, "instead of having to create duplicate folders", so people can see "whats being built" (user, 18 Dec 2026).
- **Who:** People who open the prototype home page to see an iteration: engineers building it, user research participants, and stakeholders at demos (user, 18 Dec 2026). The approved people pages show the first release's all users persona, as today.
- **User needs:** Not applicable to the iteration links: they change how the prototype is organised. Historical submissions for approved people: ACC-13 "to see an organisation's history of Approved Persons and delegates, and the decisions made on them" / "I know who could act for it at any point"; ACC-02 "to see everyone linked to an organisation and their role" / "I know who can act for it". Iteration 1: CWM-04 "to asign submissions to myself or others" (Assign to others), CWM-24 "to see an audit trail of actions and comments" (Case notes). From `app/docs/caseworking/research/_user-needs.json`, verbatim.
- **Evidence:**
  - User, 18 Dec 2026 (this conversation): the iteration lists and decisions below.
  - Approved Person enrolment requirements, Confluence RTW page 6651971723, version 31, 17 Dec 2026 (Kate Larkin): BR-02 and BR-13 (history and notes, increment 1); BR-04 (assignment, increment 1) and Q1 "Is assignment to others needed?" answered "Not for increment 1"; BR-08 (transfer, increment 2), the out of scope list and Q5 answered "Yes, remove"; BR-10 (auto accept, increment 2); BR-12 "Regulators can see an organisation's previous applications" (increment 2).
  - The grid already reads `ff-<row>-<workflow>` keys from any URL (`app/lib/v4/feature-flags.js` `applyQuery`), and its Copy link writes every cell as on or off (`app/views/index.njk`).
- **Outcomes:**
  - Someone on the home page opens approved people Iteration 1 or Iteration 2 in one click, and sees exactly what that iteration delivers, whatever flags were set before.
  - A new iteration is a few lines of data, not a copied folder.
  - A regulator on an approved people organisation can open the organisation's history: the people who can act for it now, then its earlier applications and the decisions made on them (ACC-13, BR-12).
- **Done looks like:** Under Stable versions for build on the Caseworking in CDP card, an Approved people section has Iteration 1 and Iteration 2 links. Each opens the v4 regulator index with the Approved people column of the grid set to that iteration: Iteration 1 = Case notes and Assign to others on, the rest off; Iteration 2 = those two plus Historical submissions, Auto accept and Transfer to a regulator. With Historical submissions on, an approved people organisation page links to a page showing the current active people first, then previous applications.
- **In scope:**
  - Iteration presets as data in `app/data/v4-feature-flags.json`, and links that set them.
  - Approved people Iteration 1: Case notes, Assign to others (user, 18 Dec 2026).
  - Approved people Iteration 2: Iteration 1's flags plus Historical submissions, Auto accept applications verified at Companies House, Transfer to a regulator: cumulative (user, 18 Dec 2026).
  - Each link opens the v4 regulator index (user, 18 Dec 2026).
  - Historical submissions built for approved people: "similar approach to other pages and lets iterate after initial build" (user, 18 Dec 2026). It shows every application, the current one included, "wirth showing current active people as well - so primary current acrtive people then previous applications" (user, 18 Dec 2026).
  - Example data for previous applications: an earlier rejected application followed by a new one, and an approved person accepted then removed followed by a new person (user, 18 Dec 2026).
- **Out of scope:**
  - The CSoC Iteration 2 folder stays as it is: not asked for.
  - Changing what Transfer to a regulator does: "any new application is correct, it needs to include pending" (user, 18 Dec 2026).
  - BR-11 (registration details that do not match the application): not in the user's lists.
  - Withdrawn or cancelled applications in the history: not chosen (user, 18 Dec 2026).
  - Team workload and Filtering by area in the presets: not in the user's lists, so off in both iterations.
- **Constraints:** v4 only. The grid, its Save and Copy link keep working. Approved people main keeps the user research screens apart from what the flags add (memory, 16 Dec 2026).
- **Data:** Grid cells are session keys `ff-<row>-approved-persons`. Approved people applications come from `app/data/enrolments.json` and the persons in the submission records (`loadRequests` in `app/routes/v4/cdp-migration.js`); no organisation has more than one application today (11 enrolment organisations, none with two). New example data goes in the central files, never a v4 overlay (memory, 3 Dec 2026): at least one organisation with a rejected then new application, and one with a removed approved person then a new one.
- **Decisions already made:** User, 18 Dec 2026: Assign to others stays in Iteration 1 (against Q1); transfer on any new application, pending included, stays in Iteration 2 (against Q5); build Historical submissions for approved people and iterate after; Iteration 2 is cumulative; links open the regulator index; history shows current active people, then previous applications. Brief agreed, and an organisation has more than one application "only for the feature flag showing historical submisions" (user, 18 Dec 2026, at build): with Historical submissions off for approved people, the two example organisations stay as they are today, so the tests that allow one approved person per organisation do not change.
- **Assumptions:**
  - A link changes only the Approved people column of the grid, writing every cell on or off. **Assumption**.

**Clarity:** (18 Dec 2026)

```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.7 / 0.7  ✓  example data shape to settle in scenarios
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

From the `business-analyst` agent, 18 Dec 2026. Part A (iteration links) S1–S17, Part B (approved people history) S18–S27. In-flight first within each.

**Complexity:** Part A is small: one grid column, 6 cells once Historical submissions reaches approved people; presets only write session keys through `applyQuery`. Part B is the real work: one new page and new example data that meets four rules that hide or reshape people (`REPLACED_AP_IDS`, `SEEDED_REMOVED_IDS`, `SEEDED_DEMOTED_ORGS`, one approved person per organisation) and three live triggers (transfer, auto accept, removal).

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Iteration 2 opened, then Iteration 1, same session | Iteration 1 turns Historical submissions, Auto accept and Transfer off; Case notes and Assign to others stay on. The link writes an explicit off for each cell. | User, 18 Dec 2026; `feature-flags.js` `applyQuery` honours an explicit `off` |
| S2 | Decisions made under Iteration 2, then Iteration 1 opened | The link gives a clean start for approved people: it clears this session's approved people decisions, transfers, removals, assignments and case notes, then sets the flags. Other journeys' session data is untouched. | User, 18 Dec 2026 (Q1: "Flags and a clean start") |
| S3 | Auto accept changed while the list or organisation page is open | Next load re-derives the rows. A person's own decision this session stays theirs. | `briefs/2026-12-16-approved-people-auto-accept-flag.md` S2, S3 |
| S4 | Transfer turned off, or the org transferred in another tab, with a transfer page open | A late transfer post is refused and goes back to the organisation page. After a transfer the org leaves lists and search. | `briefs/2026-12-15-feature-flag-grid.md` S9; `canTransfer`; user, 15 and 18 Dec 2026 |
| S5 | Assign to others or Case notes turned off, then a late post | Assign to others posts go back to the list. A late note post does not crash; notes already recorded are kept. | Grid brief S1, S8, S14; `allocation-layer.js:812` |
| S6 | Two regulators on one application, one holding it | Only the holder can decide; the other is told it is held. Iteration 1 makes held cases common. | `organisation-details.njk` `canDecide` |
| S7 | Iteration link used while the grid is open in another tab, then that tab saved | Save writes every cell from that tab, so it overwrites the preset. Last write wins, by design of Save. | `feature-flags.js` `save` |
| S8 | Iteration link and the other columns | CSoC, Registration and Packaging data cells, page width and the chosen area are untouched. | Brief section 1 **Assumption** |
| S9 | Iteration 1 state, Approved people column | Case notes and Assign to others on; Transfer, Auto accept, Historical submissions, Team workload off. | User, 18 Dec 2026; `v4-feature-flags.json` |
| S10 | Iteration 2 state | Case notes, Assign to others, Historical submissions, Auto accept, Transfer on; Team workload off. | User, 18 Dec 2026 (cumulative) |
| S11 | Assign to others on with Team workload off | Coherent: assign follows `assign-others` only; Team workload only draws the panel. | `allocation-layer.js:677-680`; grid brief S11–S13 |
| S12 | Regulator index opened by the link, no `view` key | The index's reset does not affect approved people lists, which follow the grid. | `cdp-migration.js` regulator-index route; `allocation-layer.js` `gridded` |
| S13 | Preset data must not use the old `view` key | `view=future` turns Team workload and Assign to others on for every workflow, which would break S8 and S9. Presets use `ff-*` keys only. | `v4-feature-flags.json` `from` |
| S14 | Old link `a21-previous-submissions=on` after Historical submissions reaches approved people | It turns the new approved people cell on too, as it does for registration and packaging data. | `v4-feature-flags.json`; grid brief S21, S29 |
| S15 | Grid Save and Copy link with the new cell | Written and copied like any other cell; Copy link needs no change. | `index.njk` Copy link script; `feature-flags.js` `save` |
| S16 | Link opened in a fresh browser with no session | The cells are set without visiting the home page first. | Grid brief S27, S28 |
| S17 | Persona when the link opens the index | All users, the first release persona (`persona=all-users`), as the home page's Open prototype button. | User, 18 Dec 2026 (Q2) |
| S18 | History page for an org transferred this session | Not found for this regulator: back to the organisation search, as search does. | `_v4-approved-people-scenarios.json` "A transferred organisation leaves the search" |
| S19 | History page URL with a bad or missing id, or another nation's org | Back to the organisation search, as `organisation-details` does. | `cdp-migration.js` organisation-details route |
| S20 | History page URL opened with its cell off | Still opens, as registration and packaging data do. | Grid brief S37 (user, 16 Dec 2026) |
| S21 | Entry link on the organisation page | A row linking to the page, only with `ffOn('historical-submissions', 'approved-persons')`, opening in a new tab like registration and packaging data. | `registration-details.njk` history row; `organisation-summary.njk` |
| S22 | Order and content of the page | Current active people first: the approved person, then delegated people apart. Then every application, the current one included, newest first, with person, role, type, submitted date, status, and who decided and when. | User, 18 Dec 2026; ACC-13, ACC-02; BR-12 |
| S23 | Approved person accepted, then removed, then a new person applied | Old person shows Removed, never Rejected; new person Pending. While the new one is pending there is no active approved person. | User, 18 Dec 2026; memory (removed shows Removed) |
| S24 | Earlier application rejected, then a new one | Both rows show on the history page; the old one has its reason and who decided. The organisation page's Approved person tab shows only the new applicant. The org's delegated people stay basic users. | User, 18 Dec 2026 |
| S25 | Auto accept flag and the status of the same person | Flag on and verified: Auto accepted, nobody named. Flag off: Pending or Accepted by a named caseworker. | Auto accept brief |
| S26 | Admin user and basic user | Same page, same content, no allocation actions on it. | First release: all users same rights (memory) |
| S28 | Historical submissions off for approved people | Morgan & Rees shows only its rejected application and Hartley & Shaw its accepted person, as today: no second application in the lists, search, organisation page or timeline. On: both second applications appear everywhere. | User, 18 Dec 2026, at build |
| S27 | Case notes on and off | The history page does not repeat the activity timeline or the note form; each follows its own cell. | Grid brief S37a (user, 16 Dec 2026) |

**Gotchas:**

- **G1** `REPLACED_AP_IDS` hides an accepted approved person when the org also has a pending or rejected one. The history page must read every applicant directly (as `apHistoryFor` already does), not `loadRequests`.
- **G2** A stale grid tab overwrites an iteration link (S7).
- **G3** With Team workload off, the first-release wording applies even with Assign to others on (`assign-error-text.njk`). For the content designer.
- **G4** An earlier Rejected approved person stays on the organisation page's Approved person tab beside the new one, because only Accepted people are replaced. See Q3.
- **G5** `SEEDED_DEMOTED_ORGS` turns the delegated people of any org with a rejected or removed approved person into basic users, even with a new application pending. See Q3.
- **G6** `getApplicants` skips a person id it has seen. New data needs new person ids. Central data only; never renumber orgId.
- **G7** The registration history page leaves the current submission out of its table; this page includes it (user, 18 Dec 2026). Do not reuse that rule.
- **G8** `recentPending` moves pending dates into the last 28 days, so a pending application always looks newest. Check the order.
- **G9** Statuses use approved people words (Pending, Accepted, Rejected, Auto accepted, Removed), never registration's. The EA Enrolment Tracker says Pending / Approved / Rejected (memory `reference-ea-enrolment-and-change-ap-trackers`); v4 already says Accepted.
- **G10** The organisation page does not check a session transfer today; the new page should (S18).

**Questions for the team:**

- **Q1** (user): does an iteration link also reset session decisions? **Answered 18 Dec 2026:** "Flags and a clean start" (S2).
- **Q2** (user): which persona does the link open as? **Answered 18 Dec 2026:** All users (S17).
- **Q3** (user): with an earlier rejected application and a new one pending, does the rejected person still show on the Approved person tab, and do delegated people stay basic users? **Answered 18 Dec 2026:** "No, history page only"; "Yes, stay basic users" (S24, G4, G5).
- **Q4** (content designer): wording for the history row, page heading, sections, columns. Placeholders until supplied (section 4).
- Answered: BR-12 on Confluence v31 is one line, "Regulators can see an organisation's previous applications", with no detailed requirements or questions under it (read 18 Dec 2026). EA tracker vocabulary from memory (G9).

## 3. Approach

From the `feature-breakdown` agent, 18 Dec 2026.

- **Existing component or pattern to reuse:** Part A: the Stable versions for build markup in `app/views/index.njk` (unchanged, a new journey entry beside CSoC and Registration); `eachCell` in `app/lib/v4/feature-flags.js`; the `MO_PAGES + '/clear'` reset route in `app/routes/v4/cdp-migration.js`. Part B: `app/views/v4/submission-history/historical-submissions.njk` as the sibling page; `wrcHeading`, `govukTable` in `moj-scrollable-pane`, `govukTag`, `.app-empty-state`; the inputs of `apHistoryFor` (`applications.getApplicants`, `apPersonForFlag`, `chCheckFor`, `seededDecision`, `withApplicationOverride`); the new-tab entry row from `packaging-data/includes/organisation-summary.njk`; `peopleFor`.
- **Reuse across journeys or keep isolated:** The history page is approved people only. The registration and packaging data `history-table` macro has submission columns (reference, period, Download), so it is not reused (see option C/D). `feature-flags.js` is shared by all of v4; the new preset function is opt-in.

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"arial","fontSize":"16px","primaryTextColor":"#0b0c0c","lineColor":"#0b0c0c","clusterBkg":"#ffffff","clusterBorder":"#b1b4b6","edgeLabelBackground":"#ffffff"},"flowchart":{"nodeSpacing":12,"rankSpacing":40,"padding":18}}}%%
flowchart TB
  U(["Engineer, researcher or stakeholder who wants to see an iteration"]) -->|starts in| A1
  subgraph A1["<b>OPENING AN ITERATION</b>"]
    subgraph A1i[" "]
      direction TB
      S1["<b>1. Picks an iteration link</b><br>Chooses Iteration 1 or Iteration 2 under Approved people<br><small>NEW</small><hr>Details · Reuse<br>Link · Reuse"]
      S2["<b>2. Regulator index opens</b><br>Opens as all users, with that iteration's features set and earlier work cleared<br><small>NEW</small><hr>Regulator index · Reuse"]
    end
  end
  A1 -->|opens work on| A2
  subgraph A2["<b>CHECKING AN ORGANISATION</b>"]
    subgraph A2i[" "]
      direction TB
      S3["<b>3. Sees the new applicant</b><br>An earlier rejected person is no longer on the Approved person tab<br><small>CHANGED</small><hr>Tabs · Reuse<br>Summary card · Reuse"]
      S4["<b>4. Opens the history</b><br>Follows a row on the organisation page into a new tab<br><small>NEW</small><hr>Summary list · Extend"]
      S5["<b>5. Sees who can act now</b><br>Approved person first, then delegated people<br><small>NEW</small><hr>Table · Reuse<br>Heading with caption · Reuse<br>Empty state text · Reuse"]
      S6["<b>6. Reads earlier applications</b><br>Every application, current one included, newest first, with decisions<br><small>NEW</small><hr>Table · Reuse<br>Tag · Reuse"]
    end
  end
  classDef new fill:#dbd5e9,stroke:#3d2375,color:#0b0c0c,stroke-width:2px
  classDef changed fill:#fff7bf,stroke:#594d00,color:#0b0c0c,stroke-width:2px
  classDef person fill:#1d70b8,stroke:#1d70b8,color:#ffffff,font-weight:bold
  class S1,S2,S4,S5,S6 new
  class S3 changed
  class U person
  style A1 stroke-width:3px
  style A1i fill:none,stroke:none
  style A2 stroke-width:3px
  style A2i fill:none,stroke:none
```

| Rank | ID | Feature | Class | Reuse or extend from | Depends on |
|---|---|---|---|---|---|
| 1 | F1 | Example data: one org with an earlier rejected approved person then a new pending one; one with an approved person accepted, removed, then a new one pending. New person ids, central files, a Companies House check entry for each | New | `app/data/enrolments.json`, `v4-companies-house-checks.json` | — |
| 2 | F2 | Clean start: clear this session's approved people decisions, transfers, removals, nominations, assignments, notes | New | `AP_SESSION`, `ORG_SESSION`, `apAllocation` keys; `/clear` route | — |
| 3 | F3 | Historical submissions row reaches Approved people | Extend | `v4-feature-flags.json` row `historical-submissions` | — |
| 4 | F4 | Iteration presets as data | New | `v4-feature-flags.json` | F3 |
| 5 | F5 | Earlier rejected approved person leaves the Approved person tab once a newer application exists; delegated people stay basic users (do not use `REPLACED_AP_IDS`, which would undo the demotion) | Extend | `peopleFor` | F1 |
| 6 | F6 | History rows: person, role, type, submitted, status, who decided and when; Removed; Auto accepted with the flag on; newest first, current included | New | `apHistoryFor` inputs | F1, F5 |
| 7 | F7 | Apply a preset: write every cell of a workflow on or off | Extend | `feature-flags.js` beside `save`, using `eachCell` | F4 |
| 8 | F8 | History route with guards: bad id, other nation, transferred this session → organisation search; opens with its cell off | New | `organisation-details` route guard | F6 |
| 9 | F9 | History page: heading with organisation caption, back link, current active people, then applications; words file | New | `historical-submissions.njk` sibling | F8 |
| 10 | F10 | Iteration link route: clean start, apply preset, redirect to `/v4/regulator-index?persona=all-users` | New | `/clear` route | F2, F7 |
| 11 | F11 | Preset tests | Extend | `tests/lib/v4-feature-flags.test.js` | F7 |
| 12 | F12 | Entry row on the organisation page, new tab | Extend | `organisation-details.njk` summary list; packaging data entry row | F3, F8 |
| 13 | F13 | Approved people entry with Iteration 1 and Iteration 2 links | Extend | `index.njk` `stableVersions` | F10 |
| 14 | F14 | History route tests | New | `tests/routes/v4-approved-people.test.js` | F8, F9 |

**Build first:** data (F1), reset (F2), grid row (F3); then presets (F4) and the tab rule (F5); then rows and the preset helper (F6, F7); then the routes and page (F8–F10) with tests; last the entry row and home page links (F12, F13).

**Knock-on effects:** F1 adds pending rows, so approved people list counts and snapshot pages change. F3 means the old `a21-previous-submissions=on` link also turns the new cell on. F5 reaches every `peopleFor` caller in v4 (and old `current-service/` and `explorations/` folders, left as they are).

**Questions from the breakdown:**

- **Q5** (user): the clean start clears the shared application decisions store, which v3 enrolment allocation also reads. **Answered 18 Dec 2026:** "The whole store".
- **Q6** (user): does the earlier rejected application stay in the list's Completed tab once a newer one exists? **Answered 18 Dec 2026:** yes, it stays in Completed.
- **Q7** (user): does the history row show on the page 1 view (`?view=new`) as well as the full organisation page? **Answered 18 Dec 2026:** both views.
- **Q8** (engineering): which organisations host the two examples: must be in `organisations.json`, in the England pool, with no approved person application yet. Claude picks and lists them in section 5.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Reset as a GET route in `cdp-migration.js` (`/v4/approved-persons/iteration/<id>`): it clears, applies the preset and redirects. It already holds the session keys; the redirect carries no flag keys, so Copy link and bookmarks never repeat a reset. | Yes | ✓ (user, 18 Dec 2026) |
| B | Reset as a query key read by the flags middleware on every request. One URL, but `feature-flags.js` cannot see the approved people keys without a circular import, and a stray key on any URL would clear work. | No | |
| C | History page draws its own `govukTable` with approved people columns. | Yes | ✓ (user, 18 Dec 2026) |
| D | Extend the `submission-history/macros/history-table` macro with an approved people variant (CLAUDE.md: variants extend the existing macro). Its columns (reference, period, Download) share nothing with approved people, so most of the macro would branch. | No | |

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Home page, Stable versions for build | Details summary | Approved people | Existing: `app/data/v4-feature-flags.json` workflow label `approved-persons` |
| Home page, Stable versions for build | Link | Iteration 1 | User, 18 Dec 2026 (typed "iteraiton 1"; to confirm) |
| Home page, Stable versions for build | Link | Iteration 2 | Existing: `app/views/index.njk` CSoC link text; user, 18 Dec 2026 |
| Organisation page | Summary list row name | [Row name] | Placeholder |
| Organisation page | Summary list link (opens in new tab) | [Link text] | Placeholder |
| History page | Browser tab | [Page title] | Placeholder |
| History page | Back link | Back | Existing: `organisation-details.content.md` `back` (same word in `historical-submissions.content.md`) |
| History page | Caption above H1 | the organisation's name | Data (`orgName`) |
| History page | H1 | [Heading] | Placeholder |
| History page | H2, current active people | [Heading] | Placeholder |
| History page | Table caption, current active people | [Table caption] | Placeholder |
| History page | Column | Name | Existing: `organisation-details.content.md` `person.rows.name` |
| History page | Column, approved or delegated person | [Column 1] | Placeholder |
| History page | Column | Company role | Existing: `organisation-details.content.md` `person.rows.companyRole` |
| History page | Column | Status | Existing: `organisation-details.content.md` `person.rows.status` |
| History page | Empty state, no active people | [Body] | Placeholder |
| History page | H2, applications | [Heading] | Placeholder |
| History page | Table caption, applications | [Table caption] | Placeholder |
| History page | Column | Name | Existing, as above |
| History page | Column | Application type | Existing: `organisation-details.content.md` `person.rows.applicationType` |
| History page | Column | Submitted on | Existing: `organisation-details.content.md` `summary.submittedOn` |
| History page | Column | Status | Existing, as above |
| History page | Column, applications | Company role | Existing, as above (S22: "person, role, type") |
| History page | Column, who decided | [Column 2] | Placeholder |
| History page | Column, date decided | [Column 3] | Placeholder |
| History page | Column | Reason for rejection | Existing: `organisation-details.content.md` `person.rows.rejectionReason` |
| History page | Status values | Pending, Accepted, Rejected, Removed, Auto accepted | Existing: Pending, Accepted, Rejected from approved people data; Auto accepted from `organisation-details.content.md` `autoAcceptFlag.autoAccepted`; Removed only in code (`cdp-migration.js` `loadRequests` `displayStatus`), no words file |
| History page | Cell with no value yet (pending), and no applications at all | No data | Existing: `submission-history/macros/history-table/template.content.md` `noData` |
| History page | Cell that will never have a value | Not applicable | Existing: `organisation-details.content.md` `notApplicable` |
| Words files | `section:` label of each flag-only block (words view, not on a page) | Feature flag only: Historical submissions | Existing pattern: "Feature flag only: …"; grid row label in `v4-feature-flags.json` |
| Example data | Names, roles, dates, rejection reason | Made-up values in the style of the existing enrolments; the rejection reason is one of the 8 fixed EA reasons, verbatim | Existing: `app/data/enrolments.json`; reject reasons words file |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | |

Not changed (flag for the content designer): the grid hint for Historical submissions, "Adds a link on the submission details page to the organisation’s earlier submissions.", now also covers approved people.

**Content designer check:** (`content-designer` agent, 18 Dec 2026; the content designer's findings, for the user to decide, not decisions)

1. The approved people list says "Date submitted" (`approved-persons/includes/applications-tabs.content.md` `columns.dateSubmitted`), as does the registration history table; the brief reuses "Submitted on" from the organisation page's new applications view.
2. The organisation page has both "Status" and "Application status" (`organisation-details.content.md` `person.rows`).
3. Transfer has three forms: grid "Transfer to a regulator", organisation page "Transfer to another environmental regulator", user's "Trasnfer to another org". Not changed by this brief.
4. "Historical submissions" (grid row label) uses data wording for people's applications (project rule: submissions = data, applications = people).
5. The grid hint for Historical submissions describes the registration and packaging link, not an organisation page row. Unchanged here; it keeps its curly apostrophe if kept.
6. The same entry row elsewhere is "Submission history" / "View submission history (opens in new tab)".
7. "Application history" is already the organisation page's timeline heading (`organisation-details.content.md` `activityHeading`); a new H1 or row with that name would clash.
8. Three browser title patterns exist (organisation page, approved people list, submission history page).
9. Back link source corrected to the organisation page (same word).
10. "Removed" has no words file; it is only in code.
11. The organisation page's decided rows use "{verb} by" and "{verb} date".
12. The organisation page's empty tabs say "No approved person found." and "No delegated persons.".
13. "Iteration 2" matches the CSoC link. The v3 CSoC card has a heading "Iteration 1 - Core workflow" (`index.njk`), on a different card from Caseworking in CDP.


## 5. Plan

- **Pages and files that change:**
  - `app/data/v4-feature-flags.json`: `approved-persons` added to the `historical-submissions` row; an `iterations` list (Approved people Iteration 1 and Iteration 2, every cell of the column on or off).
  - `app/lib/v4/feature-flags.js`: a function that applies a preset (writes every cell of one workflow on or off).
  - `app/routes/v4/cdp-migration.js`: the iteration route (`/v4/approved-persons/iteration/<id>`: clear approved people session state, including the whole application decisions store, apply the preset, redirect to `/v4/regulator-index?persona=all-users`); the history route and its rows; the history URL passed to the organisation page; `peopleFor` hides an earlier rejected approved person once a newer application exists, keeping the delegates demoted.
  - `app/data/enrolments.json`: a `laterApplication` on Morgan & Rees (900188, rejected) and on Hartley & Shaw (900190, accepted): a new pending approved person each, and for Hartley & Shaw the first person's removal. Kept out of `persons`, so it is read only with Historical submissions on for approved people (S28). New person ids.
  - `app/lib/data/applications.js`: reads `laterApplication` when asked; off by default.
  - `app/data/v4-companies-house-checks.json`: a check entry for each new pending person, if the tests require it.
  - `app/views/v4/manage-organisation/organisation-details.njk` and `.content.md`: the entry row, both views, behind `ffOn('historical-submissions', 'approved-persons')`.
  - New: `app/views/v4/manage-organisation/application-history.njk` and `.content.md` (the history page).
  - `app/views/index.njk`: an Approved people entry in `stableVersions` with the two links.
  - `tests/lib/v4-feature-flags.test.js`, `tests/routes/v4-approved-people.test.js`: preset and history tests.
  - `app/views/v4/VERSION.md`: a short note on iteration links and the history page.
- **Must not change:** the grid's rows other than Historical submissions; its Save and Copy link; CSoC, registration and packaging data pages; the CSoC Iteration 2 folder; v3; the approved people list's Completed tab (the earlier rejected application stays there); Transfer's behaviour.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: home page, and the new history page. The crawl starts every page in a fresh session with the flags off, so the approved people list and organisation pages must not change (S28).
  - Pages to open: home page Caseworking in CDP card; both iteration links; Morgan & Rees and Hartley & Shaw organisation pages and their history pages; the approved people list.
  - Scenarios to walk: S1, S2, S8–S10, S13, S16, S17 (links); S18–S28 (history).

## 6. Verification

18 Dec 2026.

- `npm test`: 864 tests, 17 data checks and every journey check pass. The two "one approved person per organisation" tests are unchanged (S28).
- Copy check: run on the staged files by the commit hook.
- Snapshot compare (pages changed vs expected): 1,608 pages; only the home page changed, and 3 new (the history page and the two iteration links), as expected. Taken before the fixes below, which reach only the history page and the clean start.
- Scenarios walked: S1, S2, S4, S5, S8–S10, S13, S14, S16–S28, in the running prototype. Not walked: S3, S6, S7, S11, S12, S15 (existing behaviour this does not touch).
- Found and fixed while checking: a pending delegated person left the history once the approved person was rejected or removed (S22); an auto accepted date in another format; the clean start kept the current service pages' part-finished journeys (S2).
- Open: the placeholders in section 4. For a Removed person, [Column 2] and [Column 3] say who accepted them and when; the removal is on the timeline.
- Commit: the one with this brief's `Brief:` line.
