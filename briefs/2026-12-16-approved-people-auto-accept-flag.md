---
title: Approved people iteration 1, with auto accept behind a feature flag
status: done
started: 2026-12-16
area: v4 approved people (/v4/approved-persons, /v4/manage-organisation/organisation-details)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Approved people iteration 1, with auto accept behind a feature flag

## 1. Context and goal

- **Problem and trigger:** The v4 approved people pages auto-accept every new application that is verified at Companies House. Those applications go straight to Completed as "Auto accepted", and no caseworker sees them (brief `2026-12-03-approved-people-companies-house-verification.md`). The BA requirements now put auto-accept out of scope for increment 1 and in iteration 2 (Confluence v21, 16 Dec 2026). User, 16 Dec 2026: "auto approe needs to be a feature flag. we arent doiunfg this as increment 1, but will do it in future. this means that companies verfieid at companies house wont go into completed, they will go into unassigned. we can still keep the status as verified here [organisation details] … perhaps we could include something on the lsit page to make it easy to distinguish which have been verifeid".
- **Who:** Regulators in their own nation who work on new approved person applications: the admin user and the basic user in v4. The verified examples are English Companies House companies (`app/data/v4-companies-house-checks.json` `_about`). Developers building iteration 1 use the pages with the flag off.
- **User needs:** ACC-01 ("to check company profile information has been provided and is accurate", `app/docs/caseworking/research/_user-needs.json`).
- **Evidence:**
  - Confluence RTW page 6651971723, "Approved Person enrolment requirements", **v21, 16 Dec 2026** (Kate Larkin). Out of scope: "Auto-accepting enrolments that pass the Companies House checks". BR-13 "Requirement for the system to auto-accept an enrolment based upon business rules": iteration 2. BR-03 (iteration 1): "Regulators can see the Companies House verification outcome from submission". FR-09: show the result of the Companies House check, with three routes (verified; API down; entered manually).
  - The same page, **v26, 16 Dec 2026** (Roberto Real), read again on 16 Dec 2026 at the user's request: "make sure it aligns with this, so that we have all increment 1 covered, then increment 2 items as feature flags". Increment 1: BR-01 to BR-05, BR-07, BR-08, BR-09. Increment 2: BR-10 (transfer), BR-11 (organisation ID, a candidate), BR-13 (auto-accept). Out of scope: transfer, auto-accept, and changes to an existing approved person, including replacing them and the effect on delegated people. Coverage is in the table after the clarity scorecard.
  - User, 16 Dec 2026, this conversation (quoted above, and the decisions below).
  - Pattern: transfer is a future release behind the home page flag `a21-transfer`, off by default (memory `v4-ap-transfer-future-release`; `app/routes/v4/cdp-migration.js:2212`, `:3056`).
- **Outcomes:**
  - With the flag off, a regulator sees new applications verified at Companies House in Unassigned, waiting for a person to accept or reject them, like any other application.
  - On every tab of the list, a regulator can tell which applications are verified at Companies House without opening them.
  - On the organisation page, a verified application still says it is verified at Companies House, whatever its status.
  - With the flag on, the team can still demo auto-accept for iteration 2.
- **Done looks like:** With the flag off (the default), `/v4/approved-persons/index?tab=unassigned` lists 20 verified applications as Pending (the newest 20 at organisations with no delegated people), with a Companies House column showing which are verified. No row on any tab says "Auto accepted". Organisation 900143's page shows its application as Pending, with the line "Verified on Companies House". With the flag on, the pages behave as today, plus the column.
- **In scope:**
  - A new home page feature flag for auto-accept, off by default, written the way `a21-transfer` is.
  - Flag off: no application is auto-accepted. Verified applications follow the normal workflow (Unassigned, assign, accept or reject by a person).
  - Seeded data with the flag off: 20 verified applications become Pending in Unassigned: the newest 20 at organisations with no delegated people (user, 16 Dec 2026, option 1). The other 81 (79 on the list, 2 removed in the data) become Accepted by a named caseworker, in Completed (user, 16 Dec 2026).
  - The New applications list holds only new approved person applications: no changes of approved person and no delegated people (user, 16 Dec 2026: "we just wan tto make sure that this new page only has new approved people in it").
  - A Companies House column on every tab of the approved people list (Unassigned, Assigned to others, Assigned to me, To action, Completed), for the admin user and the basic user, flag on or off (user, 16 Dec 2026).
  - Organisation page: the verified line shows for a verified application whatever its status, with the flag off.
  - Flag on: today's behaviour (Auto accepted in Completed, nobody named as the decider), plus the column (user, 16 Dec 2026).
  - FR-22 to FR-24, notifying the producer: each accepted or rejected event in the organisation page's history gets one line saying the producer was notified, on the decision row, not a row of its own. Every notification shows as sent (user, 16 Dec 2026).
- **Out of scope:**
  - A separate "Iteration 1" folder under "Stable versions for build": the main pages with the flag off are iteration 1 (user, 16 Dec 2026).
  - A filter or tab for verified applications: the user chose a column.
  - Changes of approved person and delegated people (the current service's pages): out of scope for increment 1 in Confluence v21.
  - Transfer: already behind `a21-transfer`.
  - The wider "auto approve" idea for every case type in `briefs/2026-11-26-auto-approve.md`: that brief stays open on its own.
  - v3: v3 and v4 are independent (CLAUDE.md).
  - FR-04, telling direct producers from compliance schemes: the list and organisation page show the company type (`applications-tabs.njk:79`, `organisation-details.njk:236-239`). Not chosen for this brief (user, 16 Dec 2026). A follow-up.
  - Removing, replacing and nominating an approved person, and making delegated people basic users: a later increment in Confluence v26, but they stay as the prototype shows them today, with no flag (user, 16 Dec 2026). The New view already hides Remove and Nominate (`cdp-migration.js:3949`).
  - Failed notifications and re-sending them (FR-24, second half): an open question for the BA (Confluence: "Not sure how we do this with Notify").
  - BR-08 reporting: Confluence says it needs user research first. Team workload stays as it is.
  - The current-service pages (the Changes page, its transfer link): they stand for the live service.
- **Constraints:**
  - v4 only. The flag defaults to off, so iteration 1 is what a developer sees unless they turn the flag on.
  - CLAUDE.md: a decision with legal effect stays with a human. With the flag off, this now holds for every application.
  - The other v4 lists (registration, packaging data, CSoC) and the Changes page must not change.
  - Central data only, never a v4 overlay that contradicts it (memory `v4-approved-people-ch-verification`, user 3 Dec 2026).
- **Data:**
  - `app/data/v4-companies-house-checks.json` (`new`): 115 entries. 104 `verified`, 10 `not-on-companies-house`, 1 `entered-by-hand`. 101 of the verified ones reach the list (checked 16 Dec 2026). All 101 are Accepted in the data and shown as Auto accepted (`cdp-migration.js:1408`). The 6 pending new applications today are all at enrolment-only organisations (900181 to 900186), and none is verified.
  - Flag off: 20 verified applications are Pending and unassigned. They are the newest 20, by the data's own application date and time, at organisations with no delegated people. 44 of the 101 have none. 900143 (app-9218, 7 Aug 2026) is the newest, so it is one of the 20. The other 81 are Accepted, with a named caseworker as the decider. In the build (16 Dec 2026), app-9104 (900102) was swapped for the 21st, app-20259 (106381): it was removed after acceptance in the data, so it cannot be Pending.
  - **Known inconsistency (user, 16 Dec 2026, option 1):** the 20 organisations already have registration submissions. That breaks the 3 Dec 2026 rule that a pending new application belongs to an enrolment-only organisation. Accepted because choosing organisations with no delegated people leaves delegates and the Changes page as they are.
  - The column reads the check that is already on each row (`check.key`, `check.tagText`). Values from `applications-tabs.content.md` `checkTags`: Verified, Other company type, Unverified. Today no page shows them.
  - Organisation page: `organisation-details.njk:331-338`, words `person.verified` and `person.notVerified`.
- **Decisions already made:**
  - User, 16 Dec 2026: auto-accept goes behind a feature flag for a future iteration; verified applications go to Unassigned; keep "verified" on the organisation page; show verified on the list.
  - User, 16 Dec 2026: seeded data is a mix (20 newest Pending, the rest Accepted by a caseworker); a Companies House column, not a tag or filter; on every tab; flag on = today plus the column; no separate iteration folder.
  - User, 16 Dec 2026 (option 1 of 3): the 20 are the newest at organisations with no delegated people. The list holds only new approved people.
  - This reverses two 3 Dec 2026 decisions, with the flag off only: verified new applications are auto-approved, and the list has no Companies House column (memory `v4-approved-people-ch-verification`).
  - User, 16 Dec 2026 (after reading Confluence v26): FR-09's three routes match the prototype's three checks, so no change. FR-22 to FR-24 are in. FR-04 is not. The later-increment items stay as they are.
  - User, 16 Dec 2026, the goal: "1 - align the build with requirements 2- show stakehodleers what gets built in iteration 1, what gets built afterwards in iteration 2 and a simple way to switcgh between the 2 using featrue toggles rather than creating multuple folders with similar stuff in".
  - User, 16 Dec 2026: "feature flag for each in case delivery plans change - better flexibility". One flag per iteration 2 item (auto-accept, transfer), not one iteration switch. This brief does not depend on any change to the home page's flags form.
  - User, 16 Dec 2026: the notification goes on the decision row, as sent only. This reverses the 16 Dec 2026 choice to drop the separate "notified" row (`cdp-migration.js:1925`) only in that the fact is shown again; there is still no row of its own.
- **Assumptions:**
  - The flag's session key is `a21-auto-accept`. **Assumption**.
  - The 81 older applications get their decider and decision date the way other seeded decisions do (`seededDecision`). **Assumption**.
  - With the flag off, the verified line on the organisation page stays after a person accepts or rejects, as "Not verified on Companies House" already does (`organisation-details.content.md:141-143`). **Assumption**.
  - The column is sortable, like the other columns. **Assumption**.

**Clarity:** (16 Dec 2026, after 2 rounds)

```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.7 / 0.7  ✓  ACC-01, Confluence v21
Scope               0.8 / 0.7  ✓
Data and rules      0.7 / 0.7  ✓  20 Pending (no delegates), 81 Accepted
Done                0.8 / 0.7  ✓
```

**Requirements coverage** (Confluence v26, checked against the v4 pages on 16 Dec 2026)

| Requirement | Increment | In the prototype | This brief |
|---|---|---|---|
| FR-01 own nation | 1 | Yes (`inRegulatorPool`, `cdp-migration.js:1398`) | No change |
| FR-02 tell new from updates | 1 | Yes, by the page split: the New list holds new applications only | S28 |
| FR-03 find or search | 1 | Yes (list search) | No change |
| FR-04 direct producer or compliance scheme | 1 | No: company type is shown | Out of scope, follow-up |
| FR-05 record every action, with date, time and regulator | 1 | Yes, by name, not regulator ID | No change |
| FR-06 history, FR-07 notes | 1 | Yes | S27 adds the Companies House event |
| FR-08, FR-09 Companies House outcome, three routes | 1 | Yes. Verified (API) = `verified`, "Verified". API down (on Companies House, not verified) = `entered-by-hand`, "Unverified". Entered manually (not checked) = `not-on-companies-house`, "Other company type" (user, 16 Dec 2026) | The column shows it on the list (S15) |
| FR-10 to FR-13 assign, bulk assign, holder, unassign | 1 | Yes (admin user assigns, by design) | No change |
| FR-14 to FR-17 decide, reason, no second decision, recorded | 1 | Yes | With the flag off, every verified application is decided by a person (S1) |
| FR-22, FR-23 notify on accept and reject | 1 | Partly: the reject banner says an email was sent; nothing is recorded | S29, S30 |
| FR-24 record whether sent; failures re-sent | 1 | No | Sent only (S29). Failures: open question |
| BR-08 reporting | 1 | Team workload only | Out of scope (needs research) |
| BR-10 / BR-06 transfer | 2 | Behind `a21-transfer` | No change |
| BR-11 organisation ID | 2 (candidate) | Nothing | Nothing to build |
| BR-13 auto-accept | 2 | Not flagged | Behind the new flag `a21-auto-accept` |
| Changes to an existing approved person (remove, replace, delegated people) | Later | Not flagged; hidden in the New view | No change (user, 16 Dec 2026) |

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

From the `business-analyst` agent (16 Dec 2026). It read the code and did not run the prototype. Line numbers are in `app/routes/v4/cdp-migration.js` unless the row says otherwise.

**Complexity:** two flag states, two personas and five tabs, plus decisions in the session that outlive a flag switch. The hard part: "auto accepted" is worked out in three places from "verified and Accepted" (`:1408`, `:1912`, `organisation-details.njk:331`). So with the flag off, a person's acceptance of a verified application looks the same as an auto-approval. That stays true until the rule also knows the flag, or knows that a person decided it.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Flag off. A person accepts a verified application | Accepted, never "Auto accepted". Actioned by names the person. The history says a person accepted it. The organisation page does not say auto accepted. Today's rule would get this wrong | Brief section 1; CLAUDE.md (human decision); `:1408`, `:1912`, `organisation-details.njk:331` |
| S2 | Flag off, a person accepts. Then the flag is switched on | A decision a person made stays a person's decision: Accepted, with the person named. The flag changes what the system does, not records that already exist | **Assumption**, from CLAUDE.md |
| S3 | One of the 20 seeded Pending verified applications. Then the flag is switched on mid-session | The seed follows the flag: it shows Auto accepted, as today, unless a person decided it in the session (S2) | User, 16 Dec 2026 (question 1) |
| S4 | Flag on. An auto-accepted application is removed with a reason. Then the flag is switched off | Removed, with the reason and the removed event in the history, as today (`:1414`, `:1850`). Nothing turns it back to Pending | `:1414`, `:1850`; brief 2026-12-03 Q7 |
| S5 | Flag off. A person removes an application they accepted | No reason is asked: `askReason` is false for a person's acceptance. Removing still changes the delegated people to basic users | `:4046-4063`, `:1851` |
| S6 | Flag on, an application is auto-accepted. Then the flag is switched off and the user opens Remove | The reason is still asked. Whether it was auto-approved comes from what happened at the time, not from the flag now (needs the fact in S2) | `:4046` |
| S7 | Flag off. One of the 81 seeded Accepted verified applications is opened or removed | Actioned by names a caseworker, not "Not applicable". The history shows an accepted event with that name, 2 to 10 days after submission (`seededDecision`, `:925`). Remove does not ask a reason | Brief section 1 (assumption); `:925` |
| S8 | Flag off. Unassigned size | Unassigned grows by 20, on top of today's seed (every new application is unassigned, then 24 more, `:862`). The tab count, the home page and Team workload agree | `:862-865`, `:1460` |
| S9 | Choosing the 20 | The newest 20 at organisations with no delegated people. Chosen once, on the data's own application date and time, and marked in the data, not the dates `recentPending` moves (`app/lib/data/applications.js:28-43`). Stays the same across reloads and when the date changes | `applications.js:28-43`; **Assumption** |
| S10 | Pending new applications are never capped (`:1460`) | Unassigned shows all of them. With the flag on, the 20 are not Pending, so Unassigned goes back to its size today | `:1459-1469` |
| S11 | The flag is switched on while some of the 20 are assigned to people | Auto accepted, and its assignment is cleared. No row is left with a holder after it is decided | User, 16 Dec 2026 (question 1) |
| S12 | The admin user assigns a verified Pending application to a basic user. Then the flag is switched on | Auto accepted. The assignment is cleared, as for any decided row. It leaves the basic user's To action | User, 16 Dec 2026 (question 1) |
| S13 | A basic user's Completed | Flag on: every auto-approved application is added to every basic user's Completed (`:3000-3006`) and search (`:3026`), as today. Flag off: nothing is added. The basic user sees only what they decided. The 81 show only in their caseworker's Completed (and the admin user's) | `:3000-3027`; brief section 1 |
| S14 | Flag off. A basic user searches for an organisation with a verified Pending application they do not hold | Not found, like any other application they do not hold. With the flag on, an auto-approved one is found, as today | `:3018-3027` |
| S15 | The Companies House column, on every tab, for the admin user and the basic user, flag on or off | One column on Unassigned, Assigned to others, Assigned to me, To action and Completed. Each cell holds one of Verified, Other company type or Unverified, from `check.tagText` | Brief section 1; `:1362-1378`; `applications-tabs.content.md` `checkTags` |
| S16 | Sorting the column | Sorts by `check.sortValue`. Ties are newest first, then by organisation. Needs a key in `AP_SORT_COLUMNS` (about `:2980`) and a sorting column header | `:1335-1340`, `:2980`; brief section 1 (assumption) |
| S17 | A tab with no rows | The tab's empty text, as today. No table and no column | **Assumption**; v4 empty states |
| S18 | Flag off. A verified approved person is Pending | None of the 20 organisations has delegated people, so no delegate is held back and the Changes page does not change. If one is added later, the existing rule holds them back (`:1475-1479`) | User, 16 Dec 2026 (option 1); `:1475` |
| S19 | Flag on. The approved person is auto-accepted | Their delegated people do not wait, as today | `:1475` |
| S20 | Flag off. A person rejects a verified Pending application | Rejected. The delegated people become basic users (`demoteDelegates`, `:3269`). The organisation page keeps the verified line | `:3269`; brief section 1 (assumption) |
| S21 | Switching the flag | A home page checkbox. The POST (`:2205-2212`) writes the session key, as `a21-transfer` does. The `?a21-auto-accept=on` address works too. One helper reads it. Off when the session has no value | Brief section 1; `:2212`, `:3056`; `VERSION.md:232` |
| S22 | Flag off. The organisation page for a verified Pending application (for example 900143) | Pending, with "Verified on Companies House". The line shows for any status when the check is verified. It no longer depends on auto-approval (`njk:338`). Flag on, Accepted: "Auto accepted", as today | `organisation-details.njk:331-338`; brief section 1 |
| S23 | The history on the organisation page | Flag off: submitted, assigned, then accepted by a person. Flag on: auto-approved, as today. One row never mixes the two | `:1912`; `activity.content.md:49` |
| S24 | Another nation's verified application | Never in Unassigned, the counts, the column or search, as today | `:1399` (`inRegulatorPool`) |
| S25 | The other lists (registration, packaging data, CSoC) and the Changes page | No change | Brief section 1 (constraints) |
| S26 | Transfer (`a21-transfer` on) with an auto-accepted application | As today. This brief does not change transfer | `:3056`; memory `v4-ap-transfer-future-release` |
| S28 | The New applications list, flag on or off | Only new approved person applications. No change of approved person and no delegated person | User, 16 Dec 2026; `loadRequests` scope `new` (`:1455-1458`) |
| S29 | A person accepts or rejects a new application, flag on or off | The accepted or rejected history event has one more line: the producer was notified. No separate notified row. Same for the seeded decisions (the 81, and any other decided application in the data) | User, 16 Dec 2026; Confluence v26 FR-22, FR-23, FR-24 |
| S30 | A rejection | The decision row keeps its reason line, and the notified line follows it. The reason is what the producer is told (FR-23) | Confluence v26 FR-23; `activity.njk:89` |
| S31 | Flag on, an auto-accepted application | The auto approved event has the notified line too: the producer is told whoever accepted it. **Assumption** | Confluence v26 FR-22 |
| S32 | Removal, transfer and the current-service pages | No notified line: removal and transfer are a later increment. The current-service pages still record their own notified events, which the history already filters out (`cdp-migration.js:1925-1927`) | User, 16 Dec 2026 |
| S27 | The history for any verified application, flag on or off, whatever its status | A system event at submission that records the Companies House outcome, before any assigned or decided event. Wording is a placeholder (section 4). This brings back a check row in the history, which was removed on 3 Dec 2026 (`:1911`) | User, 16 Dec 2026 (question 4); Confluence v21 BR-03, FR-09 |

**Gotchas:**

- "Auto accepted" is worked out in three places (`:1408`, `:1912`, `organisation-details.njk:331`). Work it out once in `loadRequests`, and have the organisation page and `apHistoryFor` read that.
- `apHistoryFor` (`:1912`) reads the status in the data, not the session's decision (`:1406`). So today a person accepting in the session gets no accepted event.
- If the flag only changes what the code shows, the 81 still need a decider in the code. If the JSON changes, flag on cannot bring back today's seed. Question 2 decides which.
- `recentPending` moves the dates of Pending applications. The "newest 20" in the data and on screen can differ. Choose by the data's own date.
- The flag can be switched at any time, and the session is shared. Someone testing who switches mid-session will see both kinds of row. That is expected.
- Application details (`:3936` passes `request.autoApproved`) also needs checking.
- The approved people scenarios catalogue: V4AP-S-004, -005, -037, -043 and -061 describe auto-accept as the default. With this change they hold with the flag on only (checked 16 Dec 2026).
- `recentPending` (`app/lib/data/applications.js:28-43`) moves the date of every pending application into the last 28 days. The 20 will show recent dates on the list, not their dates in the data.

**Questions for the team:**

1. When the flag is switched on, what happens to verified applications that are Pending (S3, S11, S12)? **Answered (user, 16 Dec 2026):** the seed follows the flag. With the flag on, the 20 are Auto accepted, as today. A decision a person made in the session always wins. One that was only assigned becomes Auto accepted, and its assignment is cleared.
2. With the flag on, do the 20 seeded Pending applications show as Auto accepted again, as today, or stay Pending? **Answered with question 1:** Auto accepted again, so the split depends on the flag. Where it lives is in section 3.
3. Content designer: the column's heading, and whether its cells use the `checkTags` words. Moved to section 4.
5. Confluence v26 conflicts with itself: BR-10 says "transfer a case to another environment agency after acceptance", while FR-21 and TBC-03 say a decided enrolment cannot be transferred. For the BA. **Deferred**: transfer stays behind `a21-transfer`, unchanged.
6. FR-24: how are failed notifications found and re-sent through Notify? For the BA. **Deferred** (user, 16 Dec 2026: sent only).
4. Should the history show a Companies House event for a verified application that a person decides (BR-03: "Regulators can see the Companies House verification outcome from submission")? **Answered (user, 16 Dec 2026):** yes, add a history event (S27).

## 3. Approach

- **Existing component or pattern to reuse:**
  - The flag: the `a21-transfer` pattern. A checkbox in the home page's feature flags form (`app/views/index.njk:514-518`), written by `POST /v4/feature-flags` (`cdp-migration.js:2212`). One helper reads it, like `canTransfer` (`:3055`). Off by default.
  - The column: the package's `wrcSortingColumnHeader`, as the other columns in `applications-tabs.njk`. It sorts by `check.sortValue` (`:1335-1340`).
  - The cell: the words from `checkTags`, with the icons used under the status on the organisation page (`v4-verified-tick`, `v4-not-verified-icon`, `organisation-details.njk:338`) (user, 16 Dec 2026).
  - The history event: the existing system events in `apHistoryFor` (`:1900-1918`) and `activity.content.md` `approvedPeopleEvents`.
- **Reuse across journeys or keep isolated:** isolated to v4 approved people (the New applications list and the organisation page). v3, the other v4 lists and the Changes page do not change.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Mark the 20 in `app/data/v4-companies-house-checks.json` (a file only v4 reads). v4 reads the flag in one place and works out each row's status and "auto accepted" once in `loadRequests`. The list, the basic user's Completed and search, the organisation page, the history, application details and Remove all read that one value. `submissions.json` does not change | Yes: v3 reads `submissions.json` (`app/lib/data/applications.js`, used by `app/routes/v3/`), and the marker keeps the 20 the same on every load (S9) | Yes (user, 16 Dec 2026) |
| B | Pick the 20 newest in code on every load. No data change | No: `recentPending` moves pending dates, so the 20 could change | |
| C | Change the statuses in `submissions.json` | No: v3 shares it | |

Cell style options were tags, plain text, or text with the organisation page icons. **Chosen (user, 16 Dec 2026):** text with the organisation page icons. "Other company type" has no icon on the organisation page today, so it shows as text only. **Assumption**.

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Home page, Caseworking in CDP card, feature flags | Checkbox label | Auto accept applications verified at Companies House | User, 16 Dec 2026 (chose the content designer's option) |
| Home page, Caseworking in CDP card, feature flags | Checkbox hint | Verified applications are accepted with no caseworker named. | User, 16 Dec 2026 (chose the content designer's option) |
| `/v4/approved-persons/index`, every tab | Column header | Companies House check | User, 16 Dec 2026 (chose the content designer's option) |
| `/v4/approved-persons/index`, every tab | Cell, verified | Verified | Existing: `app/views/v4/approved-persons/includes/applications-tabs.content.md:21` |
| `/v4/approved-persons/index`, every tab | Cell, not on Companies House | Other company type | Existing: `applications-tabs.content.md:22` |
| `/v4/approved-persons/index`, every tab | Cell, entered by hand | Unverified | Existing: `applications-tabs.content.md:23` |
| `/v4/manage-organisation/organisation-details` | Line under the status, now for any status of a verified application | Verified on Companies House | Existing: `app/views/v4/manage-organisation/organisation-details.content.md:140` (wording unchanged) |
| `/v4/manage-organisation/organisation-details`, history | System event at submission: the Companies House outcome (S27) | [Body] | Placeholder |
| `/v4/manage-organisation/organisation-details`, history | Line on an accepted, rejected or auto approved event: the producer was notified (S29) | [Body] | Placeholder |
| `/v4/manage-organisation/organisation-details` | Status, flag on only. Moved into a "Feature flag only" group with START and END comments (memory `flagged-words-marked`) | Auto accepted | Existing: `organisation-details.content.md:139` (wording unchanged) |
| Words editor only (`organisation-details.content.md`, `activity.content.md`), not on a page | The "Feature flag only" group's section title | Feature flag only: Auto accept applications verified at Companies House | The words files' convention (`registration/index.content.md:74`, memory `flagged-words-marked`) with the checkbox label above |
| `/v4/manage-organisation/organisation-details`, history | Auto approved event, flag on only. Moved into a "Feature flag only" group | [Body] | Existing: `app/views/v4/includes/allocation/activity.content.md:49` (wording unchanged) |

The list's status column also says "Auto accepted" with the flag on. That text is written in `cdp-migration.js:1437` and stays there unchanged.

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| `applications-tabs.content.md:19-20` (a comment, not shown) | "No page shows them today." is no longer true. Only the comment changes |

**Content designer check** (16 Dec 2026). These are the content designer's findings, listed for the user to decide:

1. The list says "Verified" and the organisation page says "Verified on Companies House" for the same result (`applications-tabs.content.md:21`, `organisation-details.content.md:140`).
2. The list says "Unverified" and the organisation page says "Not verified on Companies House" for the same entered-by-hand check (`applications-tabs.content.md:23`, `organisation-details.content.md:143`).
3. "Other company type" (`applications-tabs.content.md:22`) is a reason the check does not apply, not a result. The organisation page already says "Not applicable" (`organisation-details.content.md:35`) for a row that does not apply to an organisation that is not a Companies House company.
4. The column header has to fit three values that mix results ("Verified", "Unverified") with a reason ("Other company type").
5. `checkTags` has a fourth key, `review: Unverified` (`applications-tabs.content.md:24`). It cannot reach this list: the New list only holds applications in `v4-companies-house-checks.json`, whose checks are verified, not-on-companies-house or entered-by-hand (`cdp-migration.js:1363-1368`).
6. The flag labels on the home page are sentence case with no full stop. Some are noun phrases ("Transfer to a regulator") and some are verb phrases ("Increase max width to 1280x") (`index.njk:487`, `:514-518`).
7. Most flags have a hint (`index.njk:488`, `:494`, `:500`, `:511`). Transfer has none.

## 5. Plan

- **Pages and files that change:**
  - `app/views/index.njk`: one checkbox in the Caseworking in CDP card's feature flags form, after "Transfer to a regulator".
  - `app/routes/v4/cdp-migration.js`:
    - `POST /v4/feature-flags` writes `a21-auto-accept` (`on` or `off`).
    - One helper reads the flag.
    - `loadRequests` works out each row's status and `autoApproved` once, from the flag, the marker on the 20 and any decision a person made in the session. With the flag off, the 81 get a named decider through `seededDecision`.
    - The basic user's Completed and search (`:3000-3027`), `apHistoryFor` (`:1900-1918`), `isAutoApproved` (`:4046`) and application details (`:3936`) read that one value.
    - New: the Companies House event in the history (S27).
    - `AP_SORT_COLUMNS` (`:2977`) gets a key for the new column.
    - S11 and S12: with the flag on, an auto-accepted row is held by no one, so the list treats it as unassigned in `cdp-migration.js`, before `apAllocation.stamp`. The shared `app/lib/v4/allocation-layer.js` does not change. **Assumption**: to confirm in the build.
  - `app/data/v4-companies-house-checks.json`: a marker on the 20 (the newest verified, at organisations with no delegated people), and one sentence about it in `_about`. `scripts/sync-companies-house.js` does not write this file (checked 16 Dec 2026).
  - `app/views/v4/approved-persons/includes/applications-tabs.njk` and `.content.md`: the column (header, and a cell with its icon). The header comment and the content comment follow the change.
  - `app/views/v4/manage-organisation/organisation-details.njk` and `.content.md`: the verified line shows for any status. Auto accepted comes from the row, not from the template's own rule. The words that only show with the flag on move into a "Feature flag only" group.
  - `app/views/v4/includes/allocation/activity.content.md`: the new history event and the notified line as placeholders. The auto approved event moves into a "Feature flag only" group.
  - `app/views/v4/includes/allocation/activity.njk`: a decision row can carry one optional extra line (`item.notified`), after the reason. Shared with the other v4 histories, which never set it, so they do not change.
  - `apHistoryFor` (`cdp-migration.js`): the notified line on accepted, rejected and auto approved events, from the data and from this session (S29 to S31).
  - `app/lib/data/applications.js`: export `recentPending`, one line, so the 20 get a date in the last 28 days like any other pending application. v3 does not change: nothing it calls changes (found in the build, 16 Dec 2026).
  - `app/views/v4/VERSION.md`: one paragraph on the flag, beside `a21-transfer`.
  - One new test, `tests/routes/v4-approved-people-auto-accept.test.js` (beside the existing `v4-approved-people.test.js`), for the status rule: flag off, flag on, and a person's decision winning (S1, S2, S3, S7, S12), and the notified line on decision events (S29).
- **Must not change:**
  - `app/data/submissions.json` and everything in v3.
  - The other v4 lists (registration, packaging data, CSoC, CSoC Iteration 2), and the Changes page.
  - Transfer (`a21-transfer`).
  - With the flag on, approved people behave as they do today, apart from the new column, the Companies House history event and the notified line.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: `/v4/approved-persons/index` (every tab, both personas); the organisation pages and application details of verified applications; every organisation page whose history has an accepted or rejected event (the notified line); anything that counts approved people, which goes up by 20 in Unassigned with the flag off (the v4 regulator index and Team workload). No other page.
  - Pages to open, with the flag off and on: `/v4/approved-persons/index?tab=unassigned`, `?tab=completed`, the basic user's To action and Completed, `/v4/manage-organisation/organisation-details?id=900143&view=new`, an organisation with delegated people and a verified Pending approved person (S18), and the home page's feature flags form.
  - Scenarios to walk: S1 to S32. S25 is checked by the snapshot compare.
  - Assessments: the change makes the v4 approved people scenarios catalogue (`app/docs/cdp-across-journeys/audits/_v4-approved-people-scenarios.json`) and its findings register stale. V4AP-S-004, -005, -037, -043 and -061 describe auto-accept, which becomes true with the flag on only. They are not re-assessed in this brief.
  - The test asserts on event keys, not wording: with the flag on, two history events are both `[Body]`.
  - Memory `v4-approved-people-ch-verification` is updated with the reversed 3 Dec decisions once the brief is agreed.

## 6. Verification

16 Dec 2026.

- `npm test`: passes (41 suites, 849 tests; data and journey checks exit 0). `tests/routes/v4-approved-people.test.js`: two tests described auto-accept as the default, so they now run with the flag on; the two "central data" tests leave out the 20 marked applications, the inconsistency the user accepted (option 1). New: `tests/routes/v4-approved-people-auto-accept.test.js`, 8 tests.
- Copy check: passes (run on a temporary copy of the index). It first flagged the words files' group title "Feature flag only: Auto accept applications verified at Companies House"; added to section 4.
- Snapshot compare (1588 pages): 15 changed, 0 status changes, no v3 page.
  - Expected: the home page (the new checkbox); `/v4/approved-persons` and `/index` (Unassigned 6 → 26, Completed 57 → 48, the new column); accept, reject, reject check, transfer and transfer check with no id, which show the list (the same counts); the approved people explorations (admin user and basic user lists); the regulator index explorations (dashboard, summary, grouped), which count approved people.
  - Completed is 48, not 37: the admin user's Completed keeps the last 12 months, and 9 of the 20 were in it.
  - 12 pages not reached and 30 new: the crawl takes 12 pages per path, and the list now links to different organisations. The organisation pages in both crawls (900181 to 900185) have no decisions, so they did not change. The organisation pages were checked by hand instead.
- Scenarios walked (running prototype unless marked "test"):
  - S1, S2: assigned and accepted app-9218 (900143) with the flag off: Accepted, Accepted by Rachel Adams, the history's accepted event with the notified line; still Accepted after the flag was turned on. Also test.
  - S3, S22: 900143 with the flag off is Pending, "Verified on Companies House"; with the flag on, Auto accepted with the same line.
  - S7, S29: 606162 with the flag off: Accepted by Michael O'Brien, history "Accepted application … by Michael O'Brien" with the notified line. Also test.
  - S8: Unassigned 26 with the flag off, 6 with it on.
  - S11, S12: assigned app-9218, then turned the flag on: Assigned to me 1 → 0, Auto accepted, the holder released.
  - S13: basic user (exploration) Completed: 5 with the flag off, 102 with it on.
  - S15, S16: the column on Unassigned and Completed; sorted descending, every verified row comes first.
  - S21: the home page form saves the flag and clears it (Unassigned 6, then 26). `?a21-auto-accept=on` works too.
  - S23, S27, S31: test, and `apHistoryFor` for 900143: flag off: submitted, then the Companies House event; flag on: then the auto approved event with the notified line.
  - S28: test: every row on the New list is a new approved person.
  - S9: the 20 are marked in the data. app-9104 swapped for app-20259 (removed after acceptance).
  - S25: snapshot: no registration, packaging data, CSoC or Changes page changed.
  - Not walked, unchanged code read instead: S4, S5, S6 (Remove is not in the New view; `isAutoApproved` reads the row's `autoApproved`), S10, S14, S17, S18, S19, S20, S24, S26, S30 (a rejection's session entry gets the notified line, from the same code as S1), S32.
- Assessments: the v4 approved people scenarios catalogue and its findings register are now stale (V4AP-S-004, -005, -037, -043, -061 hold with the flag on only). Not re-assessed.
- Branches (user, 16 Dec 2026): kept off main so the screens tested in user research stay live. Two stacked branches:
  - `approved-people-updates`: the Companies House check column, the verified line for any status, the Companies House history event and the notified line. No flag; auto accept stays as on main.
  - `approved-people-auto-accept-flag`, on top of it: the `a21-auto-accept` flag, off by default, the 20 Pending, the seeded caseworker decisions, the home page checkbox and the flag's tests.
  - Both: `npm test` exits 0 and the copy check passes.
