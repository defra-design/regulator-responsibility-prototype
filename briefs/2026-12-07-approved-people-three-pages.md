---
title: Approved people in three pages for the first CDP release
status: done
started: 2026-12-07
area: v4 approved people (/v4/approved-persons/index), v4 manage organisation (/v4/manage-organisation/), v4 home (/v4/regulator-index)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Approved people in three pages for the first CDP release

## 1. Context and goal

- **Problem and trigger:** The service is being re-platformed, so approved people change one step at a time (user, 7 Dec 2026). Today's v4 has one page for all approved and delegated people. It shows new applications, changes and delegated people together, and the remove and nominate journey starts from its organisation search. In the first release, only new applications move to the new way of working. Changes and delegated people stay on the current service's process. The user's words (7 Dec 2026, verbatim):
  > due to replatofmring, we have to change things incrementally:
  >
  > 1 - new applications for approved people with auto approve one page - icluding non verified and non cmpanies house
  > 2 - changes to approved people and delegated peple on another page using the current process - the current process can be found here http://localhost:3000/docs/cdp-across-journeys/audits/cdp-option-2-1-approved-people-side-by-side - these need to remain on the current service approach and we need to buold this intpo the v4 prootype to hel people understand the short term impact.

  Later in the same conversation (user, 7 Dec 2026, verbatim):
  > changes and delegated people go on page 2. The new page only shows applications for approved peple. you cant search or find orgnisations. this will be done via the current way of doing things, which is http://localhost:3000/docs/cdp-across-journeys/flows/regulator-journeys#group-current-manage-organisation-and-their-approved-person - we also need to include this current service jounrye. so we have 3 pages. 1 - new page for new enrolments. 2 - existing service for changes and delegated people like this http://localhost:3000/docs/cdp-across-journeys/flows/regulator-journeys#group-current-manage-applications-for-approved-and-delegated-people 3 - how you remove and nominate new people http://localhost:3000/docs/cdp-across-journeys/flows/regulator-journeys#group-current-manage-organisation-and-their-approved-person
- **Who:**
  - Audience for the prototype: the team and stakeholders. Walking the prototype shows the short-term impact: new applications move to the new way of working, while changes and delegated people stay on the current one, in separate places (user, 7 Dec 2026). No extra doc.
  - People in the prototype: the regulator enrolment team. v4 personas: admin user and basic user. All three pages show the regulator's own nation only (`app/views/v4/VERSION.md`; question 11).
- **User needs** (`/docs/caseworking/research/regulator-user-needs`, verbatim):
  - ACC-01: to check company profile information has been provided and is accurate, so that I know the organisation is who they say they are
  - ACC-04: to receive and decide requests to change an organisation's details or Approved Person in my workflow, so that changes are handled promptly and on record
  - ACC-05: to know whether an Approved Person application is a change or a new nomination, so that my decision has the intended effect
  - ACC-11: to verify the Approved Person for organisations not on Companies House within the service, so that the evidence is right first time and kept on record
  - ACC-12: to see and confirm what happens to delegates when an Approved Person changes, so that people acting for the organisation aren't removed without warning
- **Evidence:**
  - The current service, captured on rwd-dev9 on 28 Sep 2026: `/docs/cdp-across-journeys/audits/cdp-option-2-1-approved-people-side-by-side`, and the screens under `~/Desktop/rwd-dev9-screens/03-applications/`.
  - The current service journeys: `/docs/cdp-across-journeys/flows/regulator-journeys` (`app/docs/cdp-across-journeys/flows/regulator-journeys.flow.json`), groups "Manage applications for approved and delegated people" (Accept an application; Reject an application) and "Manage organisation and their approved person" (Remove the approved person, none nominated; Remove the approved person, someone new nominated).
  - Auto-approval of verified new applications, and the check results: `briefs/2026-12-03-approved-people-companies-house-verification.md` (done, built in v4).
  - Ratio: about 120 new applications a year against 4–5 changes of approved person a day (user, 3 Dec 2026).
- **Outcomes:** A person walking v4 sees the first release as regulators would have it:
  - New approved person applications are in one place, the new way: checked against Companies House, verified ones auto-approved, the rest allocated and reviewed.
  - Changes of approved person and delegated people are in another place, worked the way they are today on the live service.
  - Removing and nominating an approved person starts from its own page, the way it does today.
- **Done looks like:**
  - v4 home has a separate link to each of the three pages.
  - Page 1 lists only new approved person applications (verified and auto-approved, not verified, not on Companies House, entered by hand). It works as today's v4 list does, with its tabs and allocation, and the decisions are made on the organisation page. It has no organisation search.
  - Page 2 lists only pending changes of approved person and pending delegated people. It works as the live service does: an applications list, a View link, a details page with Accept and Reject, and a reason page for a rejection. Both the admin user and the basic user see every row.
  - Page 3 is the live service's remove and nominate journey: search, results, organisation, remove, nominated?, who, name, email, check answers, then one of five confirmation pages, as the live code does (`RemoveApprovedUserController.cs:141`, `:157`, `:170`). It does not return to the organisation page. (The current-service view in `regulator-journeys.flow.json` shows it returning there; the live code does not.)
  - Page 2's details page has the live Transfer link and page.
  - Page 1 has no Application type column. Page 1's organisation page has no Remove and no Nominate: both are on page 3 only.
- **In scope:**
  - Page 1: today's v4 approved people list, limited to new approved person applications, with its tabs, allocation and organisation page (user, 7 Dec 2026: "Yes, v4 as today"). The organisation search comes off this page.
  - Page 2: a copy of the live service's "Manage applications for approved and delegated people", for changes and delegated people. Pending only, as on the live service (user, 7 Dec 2026). No allocation: everyone sees every row (user, 7 Dec 2026: "Everyone sees all").
  - Page 3: the live service's "Manage organisation and their approved person" journey, for removing and nominating (user, 7 Dec 2026).
  - v4 home: a link to each page (user, 7 Dec 2026: "Two links on home"; three pages since the later answer).
- **Out of scope:**
  - Auto-accepting a change after an off-system Companies House check: that is the second iteration, `briefs/2026-12-07-nominate-approved-person-ch-check.md`, which stays parked (user, 7 Dec 2026).
  - Producer-facing pages and emails (user, 7 Dec 2026).
  - v3: v3 is a record, and v4 is independent (CLAUDE.md; user, 7 Dec 2026).
  - Reworking the remove and nominate journey: it stays as the current service has it (user, 7 Dec 2026).
- **Constraints:**
  - v4 only.
  - Pages 2 and 3 copy the current service. Their wording comes from the live service code (`.resx` and views), verbatim.
  - The auto-approval rules of 3 Dec 2026 stay as they are on page 1 (memory `project-v4-approved-people-ch-verification`).
  - One link per area on home has applied since 19 Oct 2026 (design option B, `/docs/cdp-across-journeys/design-options/manage-people-design-options`). For this release, this brief goes back to separate links, as the current service has them.
- **Data:**
  - Rows come from the central data, as today (`submissions.json`, `enrolments.json`, `organisations.json`), with the Companies House check in `app/data/v4-companies-house-checks.json`. Each application has a Type: New or Change, and a delegated person is always a Change (`VERSION.md`).
  - Page 1: approved person applications of type New, in every status (Pending; Accepted; Auto approved; Rejected; Removed).
  - Page 2: pending applications of type Change, both approved people and delegated people.
  - Decisions use `person.decision` (by, date, time, reason), as in `VERSION.md`.
  - Pieces that already exist: `app/views/v1/approved-person-applications/` (copies of the live list, details page and reject page) and `app/views/v4/manage-organisation/` (`index`, `search-results`, `organisation-details`, `confirm-remove`, `nominated-new-ap`, `select-new-ap`, `new-ap-name`, `new-ap-email`, `check-answers`, `check-answers-not-nominated`).
- **Decisions already made** (user, 7 Dec 2026):
  - Three pages: new applications; changes and delegated people; remove and nominate.
  - Page 2 copies the live service, rather than using v4's layout.
  - Page 1 is today's v4 list, limited to new applications.
  - Page 2 lists pending applications only. Everyone sees every row.
  - Removing and nominating is in scope, the way the current service does it.
  - Page 3 opens its own copy of the live service's organisation page, kept apart from the v4 organisation page that page 1 uses.
  - The v4 organisation page (from page 1) does not show pending changes or delegated people at all. They are decided only on page 2.
  - Pages 2 and 3 behave exactly as the live service does, taken from its code (`~/Github/epr-regulator-service`, main at 7edbd5b3, 13 Nov 2026). They are short-term pages for the migration, there to show people what to expect. They are built to this prototype's standards and code quality, not the live code's (user, 7 Dec 2026, verbatim: "For #2 and #3 review the code for epr-regulator-service and make sure they behave like the current service. these are short term paages whilst we migrate systems so i jsut need them to behave as the as-is service does to show people what to do expect. I asssume this code will give you hwat you need to build them. The code might not be to our sytandaed to ensure we build things in our current satdnard and code quality"). Later the same day the user asked for pages 2 and 3 to copy live's chrome, heading levels and markup too, and to ignore the house rules there (section 4).
- **Assumptions:**
  - **Assumption:** pages 2 and 3 share decisions with page 1 and the organisation page, through the same session state and `person.decision`, so they agree with each other.
  - **Assumption:** page 2's details page shows every pending change and delegated person for the organisation, as the live details page does.

**Clarity** (after round 4, 7 Dec 2026):

```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.7 / 0.7  ✓
Done                0.7 / 0.7  ✓
```

## 2. Scenarios

Listed by the `business-analyst` agent, 7 Dec 2026. R = `app/routes/v4/cdp-migration.js`. Spec = `briefs/2026-12-07-approved-people-three-pages/live-service-spec.md`: how the live service behaves, taken from `epr-regulator-service` main at 7edbd5b3, with every claim cited to file:line. Memory = `project-v4-approved-people-ch-verification`. "Today" is what the prototype does now.

**Complexity:** three pages and two personas, over about 10 application states (New or Change, approved or delegated person, Pending, Accepted, Auto approved, Rejected, Removed, held back). Pages 2 and 3 have no allocation, so that part is simple. The real complexity is that one organisation's people are now decided in three places. Hold-back, demote, replace, remove, transfer and nominate each read state that another page writes, and today the code assumes one list.

### In flight and across pages

| # | Scenario | Expected | Source | Today |
|---|---|---|---|---|
| S1 | A delegated person is pending on page 2, and the organisation's approved person is a New application, pending on page 1. | **Not built** (question 1; D1). Rare: the new enrolment is normally done first. The prototype has no example of it.  | Spec A4 "Special cases"; brief 2026-12-03 S2. **Assumption**: the hold reads the approved person's status wherever its row is listed. | Gap: `apHeldBack` (R:1319) reads only the rows it is given. |
| S2 | Page 2's details page for an organisation whose pending approved person is a New application. | **Not built** (question 1; D1).  | Spec A2 (live shows Accept and Reject on any approved person who is not accepted). | Not built. |
| S3 | The New approved person is accepted on page 1 (by hand or auto-approved) while someone has the delegated person's page 2 details open. | The page shows the approved person as Accepted, and Accept and Reject now show on the delegated person. A decision posted from the page before the change is still refused. | Spec A4; memory; brief 2026-12-03 S4. | Handled in one list (R:2750). Not checked across pages. |
| S4 | The New approved person is rejected on page 1 while a delegated person is pending on page 2. | The delegated person becomes a basic user, and the organisation leaves page 2 if it has nothing else pending. An old details link goes back to the list, and nothing is saved. | Memory ("become basic users"); brief 2026-12-03 S3. Live backend unknown (spec Open question 8). | Session handled by `demoteDelegates` (R:1256, R:2870). Not checked on page 2. |
| S5 | The approved person is removed on page 3 while their application is still pending on page 1. Live offers Remove on Pending cards. | Page 1 no longer shows it as pending work: it shows Removed, and any allocation is released. The decision is recorded once. | Spec Q23. **Assumption** for page 1's outcome. | Gap: Removed applies only to an Accepted row (R:1264). |
| S6 | The approved person is removed on page 3 while delegated people are pending on page 2. | The delegated people become basic users and leave page 2, as in S4. Page 3's confirm remove says they will be emailed. | Spec B4; memory. Live backend unknown (spec Open question 6). | Session handled (`completeRemoval` R:1690). Not checked on page 2. |
| S7 | An auto-approved person is removed on page 3. | As live: no reason (question 2). History records auto-approved, then removed. Page 1 shows Removed, never Rejected.  | Memory; spec B4 (live asks no reason). | Handled on the v4 organisation page (R:3543). Page 3 not built. |
| S8 | An auto-approved person is removed while delegated people are pending on page 2. | As S6. Page 1's organisation page history shows the removal. | Memory; brief 2026-12-03 S7. | Not checked across pages. |
| S9 | A nomination is made on page 3 (an existing member or someone new). | Page 3's approved person tab shows the nominee as pending, and its Nominate button is hidden. Page 2 is unchanged until the nominee applies. The example data also holds a nominee who has already applied, shown on page 2 as a pending Change (question 3).  | Spec B4; spec Open question 7. | Gap: `recordNomination` (R:1778) keeps one session note per organisation and makes no application row. A second nomination overwrites the first. |
| S10 | Remove and nominate in one journey, picking an existing member. | The old approved person goes. The nominee is a pending Change of approved person. Delegated people become basic users. A nominee who was a pending delegated person stops being listed as one. | Spec B4; ACC-05. **Assumption**. | Gap, as S9. |
| S11 | A Change of approved person is accepted on page 2. | Page 3 and page 1's organisation page both show them as the accepted approved person. Nominate stays hidden. | Memory (one approved person per organisation, `REPLACED_AP_IDS`). **Assumption**. | Shared state handled (R:1169). Not checked on page 3. |
| S12 | A Change of approved person is rejected on page 2. | As live: rejecting an approved person returns to the page 2 list with the banner; rejecting a delegated person returns to the details page. The 3 Dec rule applies: no approved person is left, and delegated people become basic users. The organisation is never deleted (question 4; D3).  | Spec A4. | Conflict: `REPLACED_AP_IDS` drops the old approved person whenever a pending one exists, so a rejected Change leaves the organisation with none and demotes its delegated people. |
| S13 | A Change row that was assigned on page 1 before the split is decided on page 2. | It is released from whoever held it. Allocation counts, Team workload and the basic user's dashboard count New applications only. | `VERSION.md` allocation. **Assumption**. | Gap: `apAllocation` seeds and counts Change rows (R:741-770); the dashboard "People applications" counts them (R:1879). |
| S14 | A basic user had Change rows assigned before the split. | They leave the user's To action. Page 2 shows every row to everyone. Nothing is lost. | Team decision, 7 Dec 2026. | Gap, as S13. |
| S15 | One organisation is opened from page 1's organisation page and from page 3's copy, and something is decided on either. | Both read the same state (session decisions, removals, demotions, nominations, `person.decision`). They never disagree about who the approved person is. | Section 1 Assumption. | Not checked: page 3 will be a new template over shared state. |
| S16 | Page 1's organisation page after the split. | It shows the New application and the accepted approved person, and no pending Change or delegated person at all, not even in the Delegated tab. It has no Remove and no Nominate: both are on page 3 only (question 5).  | Team decision, 7 Dec 2026. | Gap: `organisation-details` builds from every row (R:3425-3447). |
| S17 | Transfer an organisation to another regulator. | The live Transfer link and page are on page 2's details page (question 6). After a transfer the organisation leaves all three pages, and a banner shows once.  | Spec A4, A5; brief 2026-12-03 S26. | Page 1 handled (R:1246, R:1251). Page 2 not built. |
| S18 | An organisation's address puts it in another nation. | It is on no list, search or result for this regulator, on all three pages (question 11; D4). | `VERSION.md` "Each regulator's own nation"; spec Open question 3; user, 7 Dec 2026. | Handled for page 1 (R:1251, R:1530). |
| S19 | Time passes ("pending is recent" moves pending dates each day). | Page 2's Application date and oldest-first order stay stable. No pending Change is left out. | `VERSION.md` (4 Dec 2026); spec A3. | Gap: `loadRequests` caps non-New pending rows at 55 (R:1154). |
| S20 | Two regulators decide the same page 2 application. | The second, from an old page, is refused, and nothing is saved twice. | Spec Q4; brief 2026-12-03 S17. **Assumption**: live's double email is not copied. | Page 1 guards by holder (R:2734). Page 2 has no holder, so it needs an "already decided" guard. |
| S21 | Page 3 for an organisation with no application. | Its people come from the record and enrolments. Empty states follow live. | Spec B3. | Partly handled (`recordForOrganisation` R:1551). |

### Each page

| # | Scenario | Expected | Source | Today |
|---|---|---|---|---|
| S22 | Page 1's rows. | Only New approved person applications, in every status. Auto approved sits in Completed for both personas, unverified and not on Companies House rows go to review, and Removed shows grey. A Change or a delegated person never appears. No Application type column (question 7).  | Memory; section 1. | Gap: `loadRequests` keeps every row. |
| S23 | Page 2's rows. | Only pending Changes of approved person and pending delegated people, one row per organisation. The Type cell says approved person, delegated person or both. A decided one drops off. View is a button; the organisation name is not a link. | Spec A1, A2. | Not built. The v1 copy lists one row per person, with a link, so it is not reused as it stands. |
| S24 | Page 2's filters, paging and empty list. | Organisation name filter, plus Approved person and Delegated person checkboxes (both or neither means all). Filters are kept through the details and reject pages; Clear filters resets them. 20 rows a page. An empty list shows the table with no message, as live (question 8).  | Spec A3, Q10. | Not built. |
| S25 | Page 2's accept and reject. | Accept stays on the details page with the live banner. A rejected approved person returns to the list; a rejected delegated person returns to the details page. The reason is required free text, up to 200 characters, as live (question 9).  | Spec A4, A5. | Not built. |
| S26 | Page 3's journey, from search to confirmation. | As live: it ends on one of 5 confirmation pages, each with a link home. It does not go back to the organisation page. | Spec B4, B8; spec "Differences" (the flow doc's current view is wrong here). | v4 returns to the organisation page with a banner (R:3356): a design change, not live. |
| S27 | Page 3: an approved person who is Invited, Nominated or Pending. | Remove shows and Nominate is hidden, as live. | Spec Q23. | Not built. |
| S28 | Page 3's search and results. | Empty, too short, too long and no result states use live wording verbatim, but show one error message, not two (question 10). Results show a link, the type, the organisation ID and the Companies House number.  | Spec B3, Q13. | v4 search exists, but its wording differs from live. |
| S29 | A basic user on pages 2 and 3. | They see and do exactly what the admin user does. Page 1 still gates decisions by allocation.  | Spec A6, B6; team decision, 7 Dec 2026. | Not built. |
| S30 | A missing or wrong id on page 2 or 3 (no organisation, no person, nothing pending). | Redirect to the page's list or search. Never copy live's error page or crash. | Spec A4, Q3; v4 pattern (R:2762). **Assumption**. | Handled on v4 pages only. |
| S31 | v4 home. | Three links in place of "Manage approved and delegated people". | Section 1; spec A and B "Entry". | Gap: one link (`regulator-index.njk:33-37`). |
| S32 | Other places that count or list approved people. | The dashboard "People applications", the explorations' organisation view (`organisation-view.js:83-84`) and Team workload follow the split. | `VERSION.md`. **Assumption**. | Gap. |
| S33 | Page 1's organisation search comes off. | The route stops building search results (R:2701). Explorations that use `manage-organisation/index` keep working. | Section 1; `VERSION.md:266`. | Gap. |
| S34 | Back links. | Page 1's organisation page goes back to page 1. Page 3's organisation page goes back to its results. | Spec B3; R:3457. | Not built for page 3. |

**Gotchas:**
- `apHeldBack` only looks inside the rows it is given. A delegated person on page 2 and a New approved person on page 1 won't find each other unless one loader serves both.
- `loadRequests` feeds the lists, allocation counts, dashboard and organisation page. Filtering page 1 alone leaves allocation seeds, Team workload and the basic user's dashboard still counting Change rows.
- A nomination today is a session note, not an application row (R:1778), so page 2 can't see it without one.
- `REPLACED_AP_IDS` drops the old accepted approved person whenever a Pending or Rejected one exists, so "reject a Change and the old person stays" is not true in the data.
- Live's Remove link shows on Pending approved people (spec Q23); v4's Removed tag covers Accepted rows only.
- The live list's Application date is per organisation (`LastUpdate`), not per person, and "pending is recent" moves it daily.
- Live defects not to copy as behaviour: accept emails before saving and is also a GET (Q4, Q5); the invite is sent by GET (Q16); the reject "required" message may be blank (Q2); the nominated? page may crash on an empty submit (Q1); the broken visually hidden text (Q15). Live's missing labels and reused table label (Q24, Q25) are copied, as live (user, 7 Dec 2026; section 4).
- The current-service view in `regulator-journeys.flow.json` ends the remove journeys on the organisation page and an approved person rejection on the details page. The live code ends on confirmation pages and the list. The flow doc needs correcting (not part of this brief).

**Open questions for developers** (raised by the user, 7 Dec 2026; not built in the prototype):

- **D1. A pending New approved person on page 1 and a pending delegated person on page 2 for the same organisation.** Rare, because the new enrolment is normally done first. Which service decides the approved person, and how does the delegated person's hold see it across services? (S1, S2)
- **D2. New applications accepted in CDP must show on the current service.** Once a New application is accepted or auto-approved, it must show as the current approved person on the current service, with the ability to remove it. How is that data shared between the two services? User, verbatim: "Once new applications are accepted, we need to show them as the current approved person on the current service with the ability to remove. i am not sure how that data is accessed between services - this needs to be raised as an open question". In the prototype, all three pages read one shared state.
- **D3. An organisation left with no approved person.** The user understands production deletes the organisation (ACC-05 note, PP-07). What does the live backend do, and does it stay that way during the migration? The prototype keeps the 3 Dec rule and deletes nothing. The backend code is not on this machine; the user chose to leave this open for developers (7 Dec 2026).

- **D5. A New approved person decided in CDP who later has to be removed or replaced.** User, verbatim (7 Dec 2026): "make sure that we have noted down the issues around new applications then needing to be removed and nominbated like the old Azure process and how we handle that". In the first release, page 1 (CDP) only decides New applications. Removing an approved person, including undoing an auto-approval, and nominating someone else stay on the current service (Azure), on page 3, as today (question 5). The issues:
  - The person accepted or auto-approved in CDP has to be on the current service before anyone can remove them there (D2).
  - The removal has to come back to CDP, so page 1 shows Removed, never Rejected (S5, S7).
  - A wrong auto-approval is made in CDP but undone in the current service, as live: no reason is asked (question 2).
  - The replacement applies as a Change of approved person. It is decided on page 2, on the current service. It is never auto-approved, because a change is always reviewed (memory, v4 approved people CH verification). Auto-accepting a change is the parked second iteration (`briefs/2026-12-07-nominate-approved-person-ch-check.md`).
  - When nobody is nominated, the organisation has no approved person and must contact the service desk to nominate one (live inset, `RemoveApprovedUser/RemovedConfirmation.en.resx:34`). What happens to the organisation then is D3.
  - **How the prototype handles it:** all three pages read one shared state. A removal on page 3 shows as Removed on page 1, and the nominee's application shows on page 2 as a pending Change (S5, S7, S9, S10). How the two services share this in production is open, with D2.

- **D4. Nation scoping on the current service.** The live front end sends no nation to the backend for the applications list or the organisation search. Does the backend limit each regulator to its own nation? The prototype scopes pages 2 and 3 to the regulator's own nation (question 11).

**Questions for the team:** [each answered, or marked deferred by the user, before the brief is agreed]

1. ~~Page 2, organisation whose approved person is a pending New application (S1, S2).~~ **Answered, user, 7 Dec 2026:** not built in the prototype. It is rare: the new enrolment is normally done before a delegated person applies. Kept as an open question for developers (below). User, verbatim: "this is a rare use case. lets note this done somewhere as an open question to consider for devs. Its rare there will be a new approved person application and a pending delegated person. normally the new enrolment is always done prior to this. Lets keep this as an open question but for now dont include in the prototype."
2. ~~Removing an auto-approved person on page 3 (S7).~~ **Answered, user, 7 Dec 2026: "As live, no reason".**
3. ~~A nomination on page 3 (S9, S10).~~ **Answered, user, 7 Dec 2026: "Both, with a made-up applicant".** After nominating, page 3 shows the nominee as pending, and page 2 is unchanged until the nominee applies. The example data holds a nominee who has already applied and sits on page 2 as a pending Change.
4. ~~Rejecting a Change of approved person, or removing one (S4, S6, S12).~~ **Answered, user, 7 Dec 2026:** keep the 3 Dec rule (no approved person is left, and delegated people become basic users). The prototype never deletes the organisation. User, verbatim: "as far as im aware if no approved person is on the account the org is deleted. For this prottoype i dont want this to happen but i think prod is quire desrtructive. Keep 3rd Dec rule unless its vastly wrong". The live backend code is not on this machine. ACC-05's note supports the user: "Rejecting a replacement Approved Person currently deletes the whole account – a defect noted on the related pain point" (PP-07). Open question for developers (below).
5. ~~Page 1's organisation page (S16).~~ **Answered, user, 7 Dec 2026: "Move to page 3 only".** Page 1's organisation page only decides New applications. Removing, including undoing an auto-approval, and nominating happen on page 3.
6. ~~Transfer on page 2 (S17).~~ **Answered, user, 7 Dec 2026: "Include, as live".**
7. ~~Page 1's Type column (S22).~~ **Answered, user, 7 Dec 2026: "Remove".**
8. ~~Page 2's empty list (S24).~~ **Answered, user, 7 Dec 2026: "As live, no message".**
9. ~~Page 2's reject reason (S25).~~ **Answered, user, 7 Dec 2026: "As live, free text"** (required, 200 characters).
10. ~~Live defects (S28).~~ **Answered, user, 7 Dec 2026: "Wording yes, bugs no".** Every string is copied verbatim, typos included, but the pages behave correctly: one error message, a limit that matches its message, no crash, nothing sent by GET.
11. ~~Nation on pages 2 and 3 (S18).~~ **Answered, user, 7 Dec 2026: "Own regulator".** The user first chose "match live code to people are aware of it". The live front end sends no nation, but the list's caption is the regulator's name ("Environment Agency", rwd-dev9 capture `03-applications/01-browse/01-list.png`), and Transfer moves an organisation to another regulator. Both point to the backend scoping each list to the signed-in regulator. Asked again, the user chose own regulator. Pages 2 and 3 use `inRegulatorPool`, as v4 does. D4 stays open for developers to confirm.

## 3. Approach

- **Existing component or pattern to reuse:**
  - Page 1: today's v4 list and organisation page (`app/views/v4/approved-persons/`, `app/views/v4/manage-organisation/organisation-details.njk`), with the defra-internal-frontend tabs, sorting and pagination (`app/lib/v4/server-list.js`).
  - Pages 2 and 3: GOV.UK macros for every live component (summary list, summary card, table, pagination, checkboxes, radios, text input, character count, panel, notification banner, error summary). Heading levels, labels, chrome and font follow live (user, 7 Dec 2026; section 4). Where GOV.UK Frontend 6 renders a component differently from live's Frontend 4, scoped styles make it match (section 5).
  - The approved-people state already in `app/routes/v4/cdp-migration.js`: `loadRequests`, `apHeldBack`, `demoteDelegates`, `completeRemoval`, `recordNomination`, `recordForOrganisation`, `peopleFor`, `inRegulatorPool`.
- **Reuse across journeys or keep isolated:** pages 2 and 3 are isolated in their own folder, as short-term pages to delete after the migration. All three pages share one state and one loader.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | New folder `app/views/v4/current-service/` (page 2 and page 3 templates) and route file `app/routes/v4/current-service.js`. The approved-people state and loader move out of `cdp-migration.js` into `app/lib/v4/` (moved, not rewritten), so one loader with a scope option (new, change or all) serves all three pages, the allocation counts and the dashboard. The existing v4 `manage-organisation/` remove and nominate pages stay as they are, for the explorations and the parked 7 Dec brief. | Yes | Yes (user, 7 Dec 2026) |

| B | Same templates folder, with routes added inside `cdp-migration.js` beside the helpers. No move, but that file is already about 3,800 lines, and short-term routes mix with long-term ones. | | |
| C | Rework the existing v4 `manage-organisation/` pages into the live copy for page 3, and add the page 2 pages. Fewest new templates, but it changes what the explorations and the parked 7 Dec brief build on. | | |

**Changed by C8 (user, 7 Dec 2026): nothing moves.** `cdp-migration.js` keeps the approved-people state and loader, and passes its functions to `current-service.js`, as it already does for `explorations/organisation-view.js` (`cdp-migration.js:1926`).

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

**Sources.** L = `~/Github/epr-regulator-service/src/EPR.RegulatorService.Frontend.Web/Resources/Views/` (`.en.resx`), SR = `…/Resources/SharedResources.resx`, both at main 7edbd5b3. Line numbers are each string's `<value>` line, read from the files on 7 Dec 2026; the spec cites the `<data>` line above it. Live strings are copied verbatim, typos and capitals included (question 10: "Wording yes, bugs no"). `{name}` and similar mark a value filled in from the data: the Slot says which.

**Pages 2 and 3 mimic live, not the house rules** (user, 7 Dec 2026, verbatim: "keep live pages as verbatim including the headers and h1s as this wil be on a diferent platform so will need to be exactly the same. we need to swtich out the header and nav to the old versions for these ages so will need to built out header and nav forr these. they will also need to use gds transport forn. keep isolated to these pages" and "ignore house rules on this as theses need to mimnic live - only for the page 2 and 3"). So on pages 2 and 3 only:
- The browser titles, the heading levels and the chrome (header, phase banner, language links) are live's.
- No house-rule additions: no "Select all that apply" hint, no visually hidden text on Change links, no table captions, and no labels where live has none.
- The font is GDS Transport.
- Question 10 still holds for behaviour: one error message, a limit that matches its message, no crash, nothing sent by GET. Live's broken visually hidden text (spec Q15) and its doubled error summary (spec Q9) are bugs, so they are not copied.

**Chrome on pages 2 and 3** (live `Views/Shared/_Layout.cshtml`; strings from SR and L `Shared/Components/…`)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| 2, 3 | Skip link | Skip to main content | SR:136 |
| 2, 3 | Header logo text | GOV.UK | `Views/Shared/Components/Header/Default.cshtml:12` |
| 2, 3 | Header service name (live has a trailing space, dropped by the page) | pEPR: Regulators’ Service | SR:121 |
| 2, 3 | Header link | Sign out | L `Shared/Components/Header/Default.en.resx:22` |
| 2, 3 | Phase banner tag ("Beta" from `appsettings.json:79`) | beta | L `Shared/Components/PhaseBanner/Default.en.resx:25` |
| 2, 3 | Phase banner text, with "feedback" as the link | This is a new service – your feedback will help us to improve it. | L `…/PhaseBanner/Default.en.resx:31`, `:34`, `:37` |
| 2, 3 | Language links (shown: `appsettings.json:253`, and Welsh is supported, `Constants/Language.cs:6`). The page has no Welsh, so the links go nowhere | English / Cymraeg | .NET culture native names, `Views/Shared/Components/LanguageSwitcher/Default.cshtml:12-18` |
| 2, 3 | Footer heading | Get help | L `Shared/Partials/Govuk/_Footer.en.resx:148`; `Views/Shared/Partials/Govuk/_Footer.cshtml:93` |
| 2, 3 | Footer line; the address is a mail link | Email: eprcustomerservice@defra.gov.uk | L `Shared/Partials/Govuk/_Footer.en.resx:145`; address `appsettings.json:114`; `Views/Shared/Partials/Govuk/_Footer.cshtml:95` |
| 2, 3 | Footer line (number hard-coded) | Telephone: 0300 060 0002 | L `Shared/Partials/Govuk/_Footer.en.resx:151`; `Views/Shared/Partials/Govuk/_Footer.cshtml:96` |
| 2, 3 | Footer line | Monday to Friday, 8:30am to 4:30pm | L `Shared/Partials/Govuk/_Footer.en.resx:142` |
| 2, 3 | Footer heading, visually hidden (hard-coded) | Support links | `Views/Shared/Partials/Govuk/_Footer.cshtml:100` |
| 2, 3 | Footer links, in live's order | Cookies / Privacy / Accessibility statement | L `Shared/Partials/Govuk/_Footer.en.resx:124`, `:121`, `:139`; `Views/Shared/Partials/Govuk/_Footer.cshtml:102-115` |
| 2, 3 | Footer licence line, with "Open Government Licence v3.0" as the link | All content is available under the Open Government Licence v3.0, except where otherwise stated | L `Shared/Partials/Govuk/_Footer.en.resx:127`, `:136`, `:133`; `Views/Shared/Partials/Govuk/_Footer.cshtml:122-123` |
| 2, 3 | Footer copyright link | © Crown copyright | L `Shared/Partials/Govuk/_Footer.en.resx:130`; `Views/Shared/Partials/Govuk/_Footer.cshtml:127` |
| 2, 3 | The prototype's own button above the footer, as on every v4 page (section 5 keeps it). Not live wording | View page changes | `app/views/layouts/v4.njk:46`, unchanged |

**Browser titles on pages 2 and 3.** Live's pattern is "{Title} - {service name} - GOV.UK" (`_Layout.cshtml:24`), with a hyphen, not the v4 en dash. No "Error: " prefix: live has none.

| Page | Title (exact) | Source |
|---|---|---|
| All | {Title} - pEPR: Regulators’ Service - GOV.UK | `Views/Shared/_Layout.cshtml:24`; SR:121 |
| 2: list (A1), for every regulator, as live (spec Q9) | Environment Agency | L `Applications/Applications.en.resx:137` |
| 2: details (A2) | Enrolment Requests | L `Applications/EnrolmentRequests.en.resx:22` |
| 2: reject (A3) | Enrolment Rejection | L `Applications/EnrolmentDecision.en.resx:22` |
| 2: transfer (A4) | Transfer {organisation name}? | L `Applications/TransferApplication.en.resx:22` |
| 3: search (B1) | What is the name or ID of the organisation you want to manage? | L `SearchManageApprovers/RegulatorSearchPage.en.resx:77` |
| 3: results (B2) | Results / No results found | L `SearchManageApprovers/RegulatorSearchResult.en.resx:21`, `:24` |
| 3: organisation (B3) | Organisation Details | L `SearchManageApprovers/RegulatorCompanyDetail.en.resx:181` |
| 3: confirm remove | You have selected {name} to be removed from {organisation} account | L `RemoveApprovedUser/Confirm.en.resx:22` |
| 3: nominated? | Has the organisation nominated a new approved person? | L `RemoveApprovedUser/NominationDecision.en.resx:22` |
| 3: who | Who has been nominated to apply as the new approved person? | L `RemoveApprovedUser/ApprovedPersonListPage.en.resx:21` |
| 3: check (existing member or No) | Check your answers before confirming nominated approved person | L `RemoveApprovedUser/NominateApprovedUserConfirmation.en.resx:22` |
| 3: name | What is the name of the nominated approved person? | L `InviteNewApprovedPerson/EnterPersonName.en.resx:22` |
| 3: email | What is their email address? | L `InviteNewApprovedPerson/EnterPersonEmail.en.resx:22` |
| 3: check (someone new) | Check the details of the nominated approved person before confirming | L `InviteNewApprovedPerson/Confirmation.en.resx:22` |
| 3: the five confirmation pages | (none: live sets no title, so the tab shows only "- pEPR: Regulators’ Service - GOV.UK") | The five views set no `ViewData["Title"]`, for example `RemoveApprovedUser/RemovedConfirmation.cshtml` |

**Shared on pages 2 and 3**

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| 2, 3 | Back link | Back | SR:124 |
| 2, 3 | Button | Continue | SR:127 |
| 3 | Button (check answers, existing member or No) | Confirm | SR:130 |
| 2 | Link | Cancel | SR:133 |
| 3 | Radio, summary value, Employee of organisation value | Yes | SR:142 |
| 3 | Radio, summary value, Employee of organisation value | No | SR:139 |
| 3 | Summary list action | Change | SR:145 |
| 2, 3 | Error summary title | There is a problem | L `Shared/Partials/Govuk/_ErrorSummary.en.resx:22` |
| 2, 3 | Table label, read by screen readers (both tables have no caption, as live) | Organisation Application Listing | `Views/Shared/Components/ApplicationsList/Default.cshtml:6`; `Views/Shared/Partials/_OrganisationSearchResultList.cshtml:9` |
| 2 | Character count hint under the transfer reason box (hard-coded on live; the reject box has an empty hint, as live) | You can enter up to 200 characters | `Views/Applications/TransferApplication.cshtml:100`; `EnrolmentDecision.cshtml:44` |
| 2 | Character count messages, as the user types. The same as the GOV.UK component's defaults, so nothing is set | You have {count} characters remaining / You have 1 character remaining / You have 0 characters remaining / You have {count} characters too many / You have 1 character too many | SR:217–229 |

**Home** (`/v4/regulator-index`)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Home | Link to page 1 | [Link text] | Placeholder (C1, user, 7 Dec 2026). Replaces "Manage approved and delegated people", `app/views/v4/regulator-index.njk:37` |
| Home | Description of page 1 | [Description] | Existing placeholder: `regulator-index.njk:38` |
| Home | Link to page 2 | Manage applications for approved and delegated people | L `Home/LandingPage.en.resx:130` |
| Home | Description of page 2 | View, accept or reject applications for approved and delegated persons | L `Home/LandingPage.en.resx:133` |
| Home | Link to page 3 | Manage organisations and their approved person | L `Home/LandingPage.en.resx:151` |
| Home | Description of page 3 | Remove or invite approved persons | L `Home/LandingPage.en.resx:154` |

**Page 1: new applications** (`/v4/approved-persons/index` and its organisation page)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| List | H1 | [Heading] | Placeholder (C1, user, 7 Dec 2026). Replaces "Manage approved and delegated people", `app/views/v4/approved-persons/index.njk:46` |
| List | Browser title | [Heading] – pEPR – GOV.UK | Placeholder and the v4 suffix (C1). Replaces `index.njk:20` |
| List | Every other heading, tab, column and status | — | Unchanged, except the columns under Wording to remove |

**Page 2: applications list** (live A1)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| List | Back link | Back to home | SR:169 |
| List | H1, styled as a caption (`govuk-caption-xl`), as live: the signed-in regulator (C3, user, 7 Dec 2026; spec Q9) | Environment Agency | SR:190 |
| List | H1, Northern Ireland | Northern Ireland Environment Agency | SR:193 |
| List | H1, Scotland | Scottish Environment Protection Agency | SR:196 |
| List | H1, Wales | Natural Resources Wales | SR:199 |
| List | H2, styled XL, under the H1, as live (spec Q9) | Applications for approved and delegated people | L `Applications/Applications.en.resx:128` |
| List | Success banner title | Success | SR:211 |
| List | Banner after rejecting an approved person; {name} = first and last name | You rejected {name} as an approved person. The organisation cannot submit data. | L `Applications/Applications.en.resx:134` |
| List | Banner after a transfer; {organisation}, and {regulator} from the live config, with no abbreviation (C4, user, 7 Dec 2026). Page 1's banner keeps "(NIEA)" and the others | You’ve transferred {organisation} to the {regulator} | L `Applications/Applications.en.resx:131` (curly apostrophe); {regulator} from `appsettings.json:230` via `TransferApplication.cshtml:89` |
| List | {regulator} values in that banner | Environment Agency / Northern Ireland Environment Agency / Scottish Environment Protection Agency / Natural Resources Wales | `epr-regulator-service` `src/EPR.RegulatorService.Frontend.Web/appsettings.json:230` (KeyValue) |
| List | Filter heading | Filter options | L `Shared/Partials/_RegulatorApplicationFilters.en.resx:121` |
| List | Filter label | Organisation name | L `…/_RegulatorApplicationFilters.en.resx:124` |
| List | Checkbox legend | Application type | L `…/_RegulatorApplicationFilters.en.resx:127` |
| List | Checkbox | Approved person | L `…/_RegulatorApplicationFilters.en.resx:130` |
| List | Checkbox | Delegated person | L `…/_RegulatorApplicationFilters.en.resx:133` |
| List | Button | Apply filters | SR:205 |
| List | Button styled as a link | Clear filters | SR:208 |
| List | Column | Organisation | L `Shared/Components/ApplicationsList/Default.en.resx:15` |
| List | Column | Application date | L `…/ApplicationsList/Default.en.resx:18` |
| List | Column | Type | L `…/ApplicationsList/Default.en.resx:21` |
| List | Column | Action | L `…/ApplicationsList/Default.en.resx:24` |
| List | Type value (one or both, stacked) | Approved person | L `…/ApplicationsList/Default.en.resx:27` |
| List | Type value | Delegated person | L `…/ApplicationsList/Default.en.resx:30` |
| List | Row action | View | SR:151 |
| List | Empty list | — | No message: the table shows with no rows, as live (question 8; spec Q10) |

**Page 2: organisation's applications** (live A2)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Details | H1 | {organisation name} | Data |
| Details | Heading | Organisation type | L `Applications/EnrolmentRequests.en.resx:37` |
| Details | Organisation type value | {the record's organisationType}, for example Companies House Company | Data (`submissions.json`), as live A2 |
| Details | Heading | Registered address | L `…/EnrolmentRequests.en.resx:40` |
| Details | Heading | Companies House number | L `…/EnrolmentRequests.en.resx:43` |
| Details | Link after the number | View on Companies House register | L `…/EnrolmentRequests.en.resx:52` |
| Details | No number | Not listed | L `…/EnrolmentRequests.en.resx:49` |
| Details | Nation label (not for a compliance scheme; trailing space) | Registered nation: | L `…/EnrolmentRequests.en.resx:46` |
| Details | Nation values | England / Northern Ireland / Scotland / Wales | SR:178, :181, :184, :187 |
| Details | Link (not for a compliance scheme) | Transfer to another environmental regulator | L `…/EnrolmentRequests.en.resx:55` |
| Details | H2 | Applications | L `Shared/Components/EnrolmentRequestDetails/Default.en.resx:15` |
| Details | H3 | Approved person | L `…/EnrolmentRequestDetails/Default.en.resx:18` |
| Details | H3 (only with delegated people) | Delegated person | L `…/EnrolmentRequestDetails/Default.en.resx:21` |
| Details | Card title | {first name} {last name} | Data |
| Details | Tag on an accepted person | Accepted | SR:160 |
| Details | Approved person rows | Company role / Telephone / Email | L `Shared/Partials/_EnrolmentRequestApprovedUser.en.resx:22`, `:25`, `:28` |
| Details | Approved person inset (not accepted yet), with its two line breaks | If you reject the approved person, the organisation will not be able to submit data.<br />It could also result in the deletion of an entire organisation if the request is coming from a CSO with Compliance Schemes in different Nations.<br />Before Rejecting, please check with regulators in all impacted Nations so that they are aware of this application. | L `…/_EnrolmentRequestApprovedUser.en.resx:31` |
| Details | Buttons | Accept / Reject | SR:154, :157 |
| Details | Delegated person rows | Telephone / Email / Employee of organisation / Job title | L `Shared/Partials/_EnrolmentRequestDelegatedUser.en.resx:22`, `:25`, `:28`, `:31` |
| Details | Employee of organisation values (hard-coded on live) | Yes / No | `Views/Shared/Partials/_EnrolmentRequestDelegatedUser.cshtml:43` |
| Details | Delegated person inset while the approved person is not accepted (no buttons) | You must accept or reject the approved person first. | L `…/_EnrolmentRequestDelegatedUser.en.resx:34` |
| Details | Banner title after accepting | Accepted | L `Shared/Partials/Govuk/_ApplicationAccept.en.resx:22` |
| Details | Banner heading after accepting; {role} = Approved person or Delegated person | {first name} {last name} is now accepted as {role} | L `…/_ApplicationAccept.en.resx:25`, `:28`, `:31` |
| Details | Banner after rejecting a delegated person | You rejected {name} as a delegated person | L `Applications/EnrolmentRequests.en.resx:61` |
| Details | Success banner title | Success | SR:211 |
| Details | Link | Go back to all applications | L `…/EnrolmentRequests.en.resx:58` |

**Page 2: reason for rejecting** (live A3)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Reject | Label as H1; {first name} {last name} of the person rejected | Why are you rejecting {first name} {last name}? | L `Applications/EnrolmentDecision.en.resx:25` |
| Reject | Hint; {first name} {last name} of the organisation's approved person (the person rejected, when that is the approved person), as live. Not a defect: the approved person gets the email in both cases (`ApplicationsController.cs:331-348`) | We use this information in an email to {first name} {last name} | L `…/EnrolmentDecision.en.resx:28` |
| Reject | Error, empty (live may show it blank, spec Q2) | Enter your reason for rejecting {name} | L `…/EnrolmentDecision.en.resx:31` |
| Reject | Error, over 200 characters | Your summary must be 200 characters or less | L `…/EnrolmentDecision.en.resx:34` |

**Page 2: transfer** (live A4)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Transfer | Legend as H1 | Transfer {organisation name}? | L `Applications/TransferApplication.en.resx:22` |
| Transfer | Hint | You can transfer this application to another agency if you need to. | L `…/TransferApplication.en.resx:25` |
| Transfer | Radios, each regulator but the organisation's own | Environment Agency (EA) / Northern Ireland Environment (NIEA) / Scottish Environment Protection Agency (SEPA) / Natural Resources Wales (NRW) | L `…/TransferApplication.en.resx:40`, `:43`, `:49`, `:46` |
| Transfer | Revealed text area label | Tell us why you’re transferring this application | L `…/TransferApplication.en.resx:28` |
| Transfer | Error, no regulator chosen | Select which agency you want to transfer this application to | L `…/TransferApplication.en.resx:31` |
| Transfer | Error, no reason | Enter why you’re transferring this application | L `…/TransferApplication.en.resx:34` |
| Transfer | Error, over 200 characters | Your summary must be 200 characters or less | L `…/TransferApplication.en.resx:37` |

**Page 3: search and results** (live B1, B2)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Search | H1. The input has no label and is described by the hint, as live (spec Q24) | What is the name or ID of the organisation you want to manage? | L `SearchManageApprovers/RegulatorSearchPage.en.resx:77` |
| Search | Hint | For example, Acme Org Ltd or 123 456 | L `…/RegulatorSearchPage.en.resx:80` |
| Search | Error, empty | Enter the name or ID of the organisation | L `…/RegulatorSearchPage.en.resx:74` |
| Search | Error, under 3 characters, letters in the term (one message, not live's two) | Organisation name must be 3 characters or more | L `…/RegulatorSearchPage.en.resx:68`. **Assumption:** the message follows the term: digits only gives the ID message |
| Search | Error, under 3 characters, digits only | Organisation ID must be 3 digits or more | L `…/RegulatorSearchPage.en.resx:71` |
| Search | Error, over 254 characters, letters in the term | Organisation name must be 254 characters or less | L `…/RegulatorSearchPage.en.resx:62` |
| Search | Error, digits only and over 6 digits (live fires at over 254; the limit follows the message, question 10) | Organisation ID must be 6 digits | L `…/RegulatorSearchPage.en.resx:65`. **Assumption** |
| Results | H1 | Results | L `Shared/Partials/_OrganisationSearchResultList.en.resx:121` |
| Results | Columns | Organisation / Organisation ID / Companies House number | L `…/_OrganisationSearchResultList.en.resx:124`, `:127`, `:130` |
| Results | Type under the name | Compliance scheme / Direct producer | L `…/_OrganisationSearchResultList.en.resx:133`, `:136` |
| No results | H1 | No results found | L `Shared/Partials/_NoOrganisationSearchResults.en.resx:21` |
| No results | Body | Check the organisation name or ID is correct and try again. | L `…/_NoOrganisationSearchResults.en.resx:24` |

**Page 3: organisation** (live B3)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Organisation | H1 | {organisation name} | Data |
| Organisation | Headings | Organisation ID / Organisation type / Registered address / Companies House number | L `SearchManageApprovers/RegulatorCompanyDetail.en.resx:121`, `:124`, `:127`, `:130` |
| Organisation | Organisation type values | Compliance scheme / Direct producer | L `…/RegulatorCompanyDetail.en.resx:172`, `:175` |
| Organisation | Companies House link | View on Companies House register | L `…/RegulatorCompanyDetail.en.resx:136` |
| Organisation | No number | Not listed | L `…/RegulatorCompanyDetail.en.resx:133` |
| Organisation | Tabs title | Contents | L `…/RegulatorCompanyDetail.en.resx:139` |
| Organisation | Tabs | Approved person / Delegated persons / Admin users / Basic users | L `…/RegulatorCompanyDetail.en.resx:142`, `:145`, `:148`, `:151` |
| Organisation | Tag, Invited or Nominated (capitals, as live) | APPLICATION PENDING | L `Shared/Partials/ManageApprovedUser/_ApprovedPerson.en.resx:21` |
| Organisation | Tag, Pending | APPLICATION AWAITING APPROVAL | L `…/_ApprovedPerson.en.resx:24` |
| Organisation | Card action on every approved person | Remove | SR:241 |
| Organisation | Approved person rows | Company role / Telephone / Email | SR:238, :232, :235 |
| Organisation | Delegated person rows | Telephone / Email / Employee of organisation / Job title | SR:232, :235, :244, :247 |
| Organisation | Admin and basic user rows | Email | SR:235 |
| Organisation | Warning, no approved person | There is currently no approved person for this organisation | L `…/RegulatorCompanyDetail.en.resx:157` |
| Organisation | Warning icon text | Warning | L `…/RegulatorCompanyDetail.en.resx:154` |
| Organisation | Button, no approved person | Nominate new approved person | L `…/RegulatorCompanyDetail.en.resx:169` |
| Organisation | Empty tabs | There are no delegated persons for this organisation / There are no admin users for this organisation / There are no basic users for this organisation | L `…/RegulatorCompanyDetail.en.resx:160`, `:163`, `:166` |

**Page 3: remove and nominate** (live B4–B11)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Confirm remove | H1; {name}, {organisation} | You have selected {name} to be removed from {organisation} account | L `RemoveApprovedUser/Confirm.en.resx:22` |
| Confirm remove | Warning, first sentence (both sentences sit in one warning block, as live) | The organisation will not be able to submit packaging data until it has a new approved person. | L `…/Confirm.en.resx:25` |
| Confirm remove | Warning, second sentence | Any delegated persons linked to the organisation will receive an email telling them they are basic users and unable to submit data. | L `…/Confirm.en.resx:28` |
| Nominated? | Legend as H1 | Has the organisation nominated a new approved person? | L `RemoveApprovedUser/NominationDecision.en.resx:22` |
| Nominated? | Radios | Yes / No | L `…/NominationDecision.en.resx:25`, `:28` |
| Nominated? | Error (live may crash instead, spec Q1) | Select whether a new approved person has been nominated or not | L `…/NominationDecision.en.resx:31` |
| Who | Legend as H1 (XL, as live) | Who has been nominated to apply as the new approved person? | L `RemoveApprovedUser/ApprovedPersonListPage.en.resx:21` |
| Who | Hint | Select an existing member of this account, or someone new. | L `…/ApprovedPersonListPage.en.resx:24` |
| Who | Radio per member, email as its hint | {first name} {last name} | Data |
| Who | Last radio | Someone new | L `…/ApprovedPersonListPage.en.resx:27` |
| Who | Error | Select who has been nominated to be an approved person | L `…/ApprovedPersonListPage.en.resx:30` |
| Check (existing member or No) | H1 | Check your answers before confirming nominated approved person | L `RemoveApprovedUser/NominateApprovedUserConfirmation.en.resx:22` |
| Check (existing member or No) | Rows | Has a new approved person been nominated? / Name | L `…/NominateApprovedUserConfirmation.en.resx:25`, `:28` |
| Name | H1 | What is the name of the nominated approved person? | L `InviteNewApprovedPerson/EnterPersonName.en.resx:22` |
| Name | Labels | First name / Last name | L `…/EnterPersonName.en.resx:25`, `:28` |
| Name | Errors, empty | Enter their first name / Enter their last name | L `…/EnterPersonName.en.resx:34`, `:43` |
| Name | Errors, digits | First name must not include numbers / Last name must not include numbers | L `…/EnterPersonName.en.resx:37`, `:46` |
| Name | Errors, over 35 characters (live fires at 35, spec Q14; the prototype fires over 35, as the message says) | First name must be 35 characters or less / Last name must be 35 characters or less | L `…/EnterPersonName.en.resx:40`, `:49` |
| Email | H1. The input has no label and is described by the hint, as live (spec Q24) | What is their email address? | L `InviteNewApprovedPerson/EnterPersonEmail.en.resx:22` |
| Email | Hint | An email will be sent to them telling them how to apply to be a nominated person. You will need to accept or reject their application. | L `…/EnterPersonEmail.en.resx:25` |
| Email | Error, empty | Enter their email address | L `…/EnterPersonEmail.en.resx:46` |
| Email | Error, format | Enter an email in the correct format, like name@example.com | L `…/EnterPersonEmail.en.resx:52` |
| Email | Error, over 254 characters | Email address must be 254 characters or less | L `…/EnterPersonEmail.en.resx:49` |
| Email | Error, already a user | Email address already exists | L `…/EnterPersonEmail.en.resx:37` |
| Check (someone new) | H1 | Check the details of the nominated approved person before confirming | L `InviteNewApprovedPerson/Confirmation.en.resx:22` |
| Check (someone new) | Rows | Has a new approved person been nominated? / Name / Email address | L `…/Confirmation.en.resx:25`, `:31`, `:34` |

**Page 3: confirmation pages** (live B8, B12). Each has a green panel, the body, an H2, two paragraphs in an inset and a link home.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| All five | Link | Go to home | SR:172 |
| Removed, none nominated | Panel | Approved person removed | L `RemoveApprovedUser/RemovedConfirmation.en.resx:22` |
| Removed, none nominated | Body; {name}, {organisation} | You have selected {name} to be removed from {organisation} account | L `…/RemovedConfirmation.en.resx:28` |
| Removed, none nominated | H2 | What happens next | L `…/RemovedConfirmation.en.resx:25` |
| Removed, none nominated | Inset | The organisation has not nominated a new approved person. They cannot submit packaging data. | L `…/RemovedConfirmation.en.resx:31` |
| Removed, none nominated | Inset | You need to ask the organisation to contact the service desk to nominate a new approved person. | L `…/RemovedConfirmation.en.resx:34` |
| Member nominated, nobody removed | Panel | Email sent to nominated approved person | L `RemoveApprovedUser/EmailSentToNominatedApprovedPerson.en.resx:20` |
| Member nominated, nobody removed | Body; {nominee}, {organisation} | We've sent an email to {nominee} asking them to apply to be an approved person for {organisation}. | L `…/EmailSentToNominatedApprovedPerson.en.resx:23` |
| Member nominated, nobody removed | Inset | Once {nominee} has made the application to change their account permissions to submit data, you will need to accept or reject the request. | L `…/EmailSentToNominatedApprovedPerson.en.resx:29` |
| Removed, member nominated | Panel | Account permissions have changed | L `RemoveApprovedUser/AccountPermissionsHaveChanged.en.resx:22` |
| Removed, member nominated | Body; {name}, {organisation}, {nominee} | You have removed {name} from {organisation}. We've sent an email to {nominee} asking them to apply to be an approved person. | L `…/AccountPermissionsHaveChanged.en.resx:25` |
| Removed, member nominated | Inset | Once {nominee} has made an application to change their account permissions to submit data, you will need to accept or reject the request. | L `…/AccountPermissionsHaveChanged.en.resx:32` |
| Someone new nominated, nobody removed | Panel | Email sent to nominated approved person | L `InviteNewApprovedPerson/EmailSentToNominatedApprovedPerson.en.resx:22` |
| Someone new nominated, nobody removed | Body; {nominee} | We've sent an email to {nominee} asking them to apply to be an approved user by creating an account. | L `…/EmailSentToNominatedApprovedPerson.en.resx:28` |
| Someone new nominated, nobody removed | Inset (live has a trailing space, dropped by the page) | Once {nominee} has created an account, you need to accept or reject it. | L `…/EmailSentToNominatedApprovedPerson.en.resx:31` |
| Removed, someone new nominated | Panel | Account permissions have changed | L `InviteNewApprovedPerson/AccountPermissionHaveChanged.en.resx:22` |
| Removed, someone new nominated | Body; {name}, {organisation}, {nominee} ("sent and email" as live) | You have removed {name} from {organisation}. We've sent and email to {nominee} asking them to apply to be an approved person by creating an account. | L `…/AccountPermissionHaveChanged.en.resx:25` |
| Removed, someone new nominated | Inset | Once {nominee} has created an account, you need to accept or reject it. | L `…/AccountPermissionHaveChanged.en.resx:31` |
| Four of five (not "Removed, none nominated") | H2 | What you need to do next | L `RemoveApprovedUser/EmailSentToNominatedApprovedPerson.en.resx:26` and the other three |
| Four of five | Inset, second paragraph | If {nominee} does not apply to be an approved user, you will need to contact them. | L `RemoveApprovedUser/EmailSentToNominatedApprovedPerson.en.resx:32` and the other three |

**Live wording not used**, and why:
- "Update failed" (accept failure, hard-coded in `ApplicationsController.cs:475`): the prototype's accept cannot fail (spec Q4).
- "Important" and "Transferred from … to …" banner, and the "Transfer Comments" row (L `Applications/EnrolmentRequests.en.resx:31`, `:25`, `:34`; `_EnrolmentRequestApprovedUser.en.resx:34`): shown only on an organisation transferred in from another regulator. The example data has none.
- "Indirect producer" and "Member of {0} compliance scheme" (L `…/_OrganisationSearchResultList.en.resx:139`, `:142`; `RegulatorCompanyDetail.en.resx:178`): the example data has no indirect producers.
- "Previous" and "Next" (L `Shared/Partials/_PaginationNavigation.en.resx:22`, `:25`): the pagination component already says them.
- The cookie banner (L `Shared/Components/CookieBanner/Default.en.resx`): live shows it only until cookies are chosen, and the prototype sets no cookies to choose.
- The feedback footer (`_Footer.cshtml:24-96`): it is off on live (`ShowYourFeedbackFooter: false`, `appsettings.json:254`).

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| Page 1 list (`approved-persons/index.njk`): organisation search heading | Change an approved person |
| Page 1 list: search label | Search by organisation name or ID |
| Page 1 list: search results line | result / for / Clear search |
| Page 1 list: search results table caption | Search results |
| Page 1 list: search results columns | Organisation / Organisation ID |
| Page 1 list: no results | Check the spelling, or search for part of the organisation name or ID. |
| Page 1 list: search error summary title | There is a problem |
| Page 1 list: browser title prefix after a search error | Error: |
| Page 1 list (`applications-tabs.njk:87`): column, and its values New and Change | Application type |
| Page 1 list (`applications-tabs.njk:86`): column, and its value, now always "Approved person" (C2, user, 7 Dec 2026) | Role |
| Page 1 organisation page: no longer shown there (the wording stays in `organisation-details.njk` for the explorations) | Remove · the existing placeholder link `[Nominate a new approved person]` (`organisation-details.njk:273`) · the removed and nominated banners |
| Page 1 list H1 and browser title, and the home link (C1) | Manage approved and delegated people |

**Questions on content** (C1–C4 answered, user, 7 Dec 2026):

- ~~C1. Page 1's name.~~ **"Placeholders".** `[Heading]` on the H1 and browser title, `[Link text]` on the home link, until content design names it.
- ~~C2. Page 1's Role column.~~ **"Remove it".**
- ~~C3. Page 2's caption.~~ **"Keep it, as live".** The regulator's name stays above the H1, against the house caption rule.
- ~~C4. The regulator name in page 2's transfer banner.~~ **"Follow the code on page 2".** Plain names from the live config. Page 1's banner stays as it is, so the two pages differ.
- ~~C5. The footer on pages 2 and 3.~~ **"Live footer too"** (user, 7 Dec 2026): the footer rows are in Chrome above. The question was: You asked for live's header and nav. Live's footer is: "Get help", "Email: eprcustomerservice@defra.gov.uk", "Telephone: 0300 060 0002", "Monday to Friday, 8:30am to 4:30pm", then Cookies, Privacy, Accessibility statement, the licence line and Crown copyright (L `Shared/Partials/Govuk/_Footer.en.resx:121-157`; `_Footer.cshtml:99-134`). The v4 footer says "8am to 6pm". Use live's footer too, or keep the v4 footer?

**Copy check.** `scripts/check-copy.js` reads each template line with its data values taken out, so a string with a fill-in reaches it as its fixed parts joined. These are those fixed parts, all made of the wording above:
- You rejected as an approved person. The organisation cannot submit data.
- You rejected as a delegated person
- You’ve transferred to the
- Why are you rejecting ?
- Transfer ?
- You have selected to be removed from account
- We've sent an email to asking them to apply to be an approved person for .
- Once has made the application to change their account permissions to submit data, you will need to accept or reject the request.
- You have removed from . We've sent an email to asking them to apply to be an approved person.
- Once has made an application to change their account permissions to submit data, you will need to accept or reject the request.
- We've sent an email to asking them to apply to be an approved user by creating an account.
- Once has created an account, you need to accept or reject it.
- You have removed from . We've sent and email to asking them to apply to be an approved person by creating an account.
- If does not apply to be an approved user, you will need to contact them.
- All content is available under the Open Government Licence v3.0 , except where otherwise stated (the footer licence line: the check joins the text either side of its link with a space; the page has none)
- View page changes (the prototype button, Chrome above)
- If you reject the approved person, the organisation will not be able to submit data. It could also result in the deletion of an entire organisation if the request is coming from a CSO with Compliance Schemes in different Nations. Before Rejecting, please check with regulators in all impacted Nations so that they are aware of this application.
- [Heading] – pEPR – GOV.UK
- Removed from page 1: result for " ". · Error: Manage approved and delegated people – pEPR – GOV.UK · Manage approved and delegated people – pEPR – GOV.UK

At build, a fixed part the check reports that is not listed here is added only if it is made of the wording above and the title pattern. Anything else stops the build.

**Content designer check** (`content-designer`, 7 Dec 2026). Findings for the content designer to decide. None changes this brief, because pages 2 and 3 copy live wording verbatim (question 10).
- **Same thing, different names:**
  - "approved person" and "approved user" (page 3 confirmation pages).
  - "Delegated person", "Delegated persons" and "delegated people" (pages 2 and 3, home).
  - "invite" on the home description and "Nominate" on every page 3 control.
  - "agency", "regulator" and "environmental regulator" in the transfer journey.
  - "summary", "reason" and "why" for the same text box.
  - "What happens next" and "What you need to do next" across the five confirmation pages.
  - "the application" and "an application" in two versions of the same sentence.
  - "Pending", "APPLICATION PENDING" and "APPLICATION AWAITING APPROVAL" for the same state.
  - Curly apostrophes on page 2, straight ones on page 3.
- **Same words, different meanings:** "Application type" on page 2 means approved or delegated person. It used to mean New or Change on page 1.
- **Northern Ireland's regulator has three forms:**
  - "Northern Ireland Environment (NIEA)" (radio)
  - "Northern Ireland Environment Agency" (caption and page 2 banner)
  - "Northern Ireland Environment Agency (NIEA)" (page 1 banner)
- **Live style faults stakeholders will see:**
  - The capitals tags.
  - "sent and email".
  - In the approved person inset: "Before Rejecting, please", the unexpanded "CSO", and the capitals on "Compliance Schemes" and "Nations".
  - The capital in "is now accepted as Approved person".
  - "Agency" missing from the NIEA radio.
  - The colon and trailing space in "Registered nation: ".
- **Wrong citations it found** (fixed above):
  - The confirm remove row.
  - The 254-digit search error row.
  - The transfer banner source.
  - The `index.njk` and `regulator-index.njk` line numbers.
  - The bracketed existing link.

## 5. Plan

**Data checked first (7 Dec 2026).** `loadRequests` gives 676 rows for 462 organisations. None of them has a pending New approved person and a pending delegated person (D1), so S1 and S2 need no data change. Open rows by kind:
- New approved person, pending: 6. This is all page 1 will have open (C6).
- Change of approved person, pending: 72.
- Delegated person, pending: 82.

**Pages and files that change**

*Shared state (Approach A, with C8: nothing moves)*
- `loadRequests` in `app/routes/v4/cdp-migration.js` gets a scope option: `new`, `change` or `all`. The default is `all`, so a caller that passes nothing, including the tests and the explorations, gets what it gets today.
  - The 55-row cap applies to `new` and `all` only, so page 2 lists every pending Change (S19).
- `cdp-migration.js` calls `require('./current-service').registerCurrentServiceRoutes(router, deps)`, beside the explorations' call at `:1926`. `deps` holds the functions pages 2 and 3 need: `loadRequests`, `apHeldBack`, `demoteDelegates`, `completeRemoval`, `recordNomination`, `recordForOrganisation`, `peopleFor`, `inRegulatorPool` and the session keys.
- `app/routes/v4/cdp-migration.js`:
  - Page 1's list, allocation seeds and counts, Team workload and the basic user's dashboard "People applications" use `new` (S13, S14, S22, S32).
  - The page 1 list stops building organisation search results (S33).
  - Page 1's organisation page shows only the New application and the accepted approved person (S16).
- ~~`app/data/submissions.json`: one made-up person added to one organisation's record, as a nominee who has already applied (question 3).~~ **Not done at build (7 Dec 2026).** v3 reads the same file, and v3 must not change. The 72 pending Changes of approved person already show a nominee who has applied, on page 2. **Accepted, user, 7 Dec 2026**: "as long as pages 2 and 3 have some working examples ot test use cases this is fine". The examples are in section 6.

*Page 1*
- `app/views/v4/approved-persons/index.njk`: `[Heading]` H1 and browser title, and the search panel removed.
- `app/views/v4/approved-persons/includes/applications-tabs.njk`: the Role and Application type columns removed.
- `app/views/v4/manage-organisation/organisation-details.njk`: one new param that hides Remove, the nominate link and the removed and nominated banners. Page 1 passes it. The explorations don't, so they keep them (question 5).

*Home*
- `app/views/v4/regulator-index.njk`: three links in place of one (S31).

*Pages 2 and 3*
- New `app/routes/v4/current-service.js`, registered from `cdp-migration.js` (above). It holds the POSTs and redirects for pages 2 and 3:
  - accept, reject, transfer, filters, search, remove, nominate and invite;
  - an "already decided" guard, so a decision posted from an old page is refused (S20);
  - redirects for a missing or wrong id (S30).
- New `app/views/v4/current-service/`, one template per live page:
  - Page 2 (4 templates): `applications`, `enrolment-requests`, `enrolment-decision`, `transfer-application`.
  - Page 3 (10 templates): `search`, `search-results`, `organisation`, `confirm-remove`, `nomination-decision`, `approved-person-list`, `nominate-confirmation`, `enter-person-name`, `enter-person-email`, `confirmation`.
  - `confirmation-page`: one template for all five confirmation pages, with a variant param.
  - Markup copies live's heading levels and the components that render the same, using GOV.UK macros. No house-rule additions.
- New `app/views/layouts/v4-current-service.njk`. It extends `layouts/main.html` directly, not `layouts/v4.njk`, because the `v4` body class restyles tags, tables and checkboxes (`_v4.scss`) and carries the 1280px width flag. Its only body class is `app-live-service`. It replaces three things with live's:
  - the header (GOV.UK logo, service name, Sign out);
  - the area above the content (phase banner, language links, back link);
  - the browser title pattern.
  - It also replaces the footer with live's (C5). The prototype's "View page changes" button stays.
  - The service name links to v4 home. Sign out and the language links go nowhere (`#`).
- New `app/views/v4/current-service/includes/live-header.njk` and `live-footer.njk`. The markup is copied from live `Components/Header/Default.cshtml` and `_Footer.cshtml`, with the links pointing nowhere.
- `app/lib/branding.js`: one line, `['/v4/current-service', null]`. These pages leave the Defra brand, so:
  - the `defra-internal` body class goes;
  - the font falls back to GDS Transport, whose font files are already compiled in (`settings.scss:25`, `:33`).
  - Nothing else moves to the GDS chrome.
- New `app/assets/sass/_live-service.scss`, imported in `application.scss`. It is custom SCSS, because live runs GOV.UK Frontend 4 and the prototype runs 6, and they render differently (capture `03-applications/01-browse/01-list.png`). Its styles:
  - the GOV.UK Frontend 4 styles for what renders differently in 6: the black header with its blue bar, the tag (capitals, as "BETA" in the capture), and the footer (C5). Taken from `epr-regulator-service`'s `node_modules/govuk-frontend` 4.x;
  - live's own rules: `epr-header`, `language-toggle` and the filter panel (`assets/scss/application.scss:35-125`, `components/_language_toggle.scss`).
  - Any other difference found against the captures is listed in Verification, not fixed silently.
  - All of it is scoped to one body class that only the new layout sets.
- `app/views/v4/VERSION.md`: a line for the `current-service/` folder and why it is short-term.

**Must not change**
- v3: every file.
- The explorations (`app/views/v4/explorations/`, `app/routes/v4/explorations/`). They keep their Remove and Nominate. They keep reading every row (C7).
- The existing v4 `manage-organisation/` remove, nominate and check pages, and the parked 7 Dec nominate brief they belong to.
- Page 1's transfer page and banner, including "(NIEA)".
- The other v4 lists (registration, packaging data, CSoC) and their allocation.
- The Defra header, service navigation, footer and Arial font on every page outside `/v4/current-service/`.
- The GDS chrome on v0, v1, v2 and `/v3/branding/regulator-index-gds`.
- Page 1 wording other than the rows in section 4.
- The files from other sessions: `app/filters.js`, `briefs/2026-11-17-content-doc-into-prototype.md`, `example.env`, `app/lib/page-content.js`, `scripts/mural/`.

**Questions on the plan**
- ~~C5.~~ **"Live footer too"** (user, 7 Dec 2026): section 4.
- ~~C6.~~ **"Keep the 6"** (user, 7 Dec 2026): no data change. Page 1 will have only 6 open New applications, from today's data. That is a thin Unassigned tab for an allocation list. A New application must belong to an organisation with no submissions (`tests/routes/v4-approved-people.test.js:84`, `:94`), so more would mean new organisations in the data, not relabelled Changes.
- C7. Decided by default, as "Must not change" says: the explorations keep reading every row. S32's Assumption about the explorations' organisation view is dropped.
- ~~C8.~~ **"Pass them in, no move"** (user, 7 Dec 2026). The move in Approach A. `loadRequests` and its helpers reach about 40 names in `cdp-migration.js`, including helpers other v4 lists share (`allocationLayer`, `seededDecision`, `toIsoDate`, `inRegulatorPool`, `orgUrlFor`). Moving them all is a large change to shared code. The alternative is the pattern `app/routes/v4/explorations/organisation-view.js` already uses: `cdp-migration.js` passes its functions to the new route file, and nothing moves.
- ~~C9.~~ **"Yes: look like live, no bugs"** (user, 7 Dec 2026). Live faults. Question 10 ("Wording yes, bugs no") said the pages behave correctly. Your new note says "exactly the same". The brief now copies live's missing labels, the H1 as a caption and the "Environment Agency" title. It still fixes the two error messages at once, the 35-character limit, the possible crash and the GET submits. Is that the right line?

**How we check it**
- Before the build: `npm run snapshot capture before-approved-people-three-pages`.
- `npm test` passes. No test checks the house rules on templates. `tests/routes/v4-approved-people.test.js` requires `loadRequests` and `apHeldBack` from `cdp-migration.js`, so they stay exported there.
- `node scripts/check-copy.js` passes.
- Snapshot compare. Only these pages change:
  - v4 home;
  - page 1's list tabs and its organisation pages;
  - the dashboard, Team workload and the allocation pages that count approved people.
  - New pages under `/v4/current-service/` show as added.
  - Any other changed page stops the build.
- Pages to open, given as a table of URLs at the end:
  - home;
  - page 1's Unassigned and Completed tabs;
  - one page 1 organisation page;
  - every page 2 and page 3 page, including each error state and all five confirmation pages.
- The chrome, set side by side with the live captures (`~/Desktop/rwd-dev9-screens/03-applications/01-browse/01-list.png`, `07-manage-organisations/`):
  - the header, phase banner and language links match;
  - the font, by computed style, not by eye: GDS Transport on pages 2 and 3; Arial on page 1 and one other v4 page; unchanged on `/v3/branding/regulator-index-gds`. The snapshot compares HTML only, so it cannot catch a style that leaks.
- Scenarios to walk: S3 to S34 in the running prototype, as both the admin user and the basic user. S1 and S2 are not built (question 1).

## 6. Verification

7 Dec 2026, against the running prototype with a fresh session.

- `npm test`: passes. Jest 23 suites, 341 tests; data checks 17 of 17; journey checks all pass.
- Copy check: passes, once two rows were added in section 4: the footer licence line as the check joins it, and the prototype's "View page changes" button.
- Snapshot compare (`before-` against `after-approved-people-three-pages`): 1,008 pages, 13 changed, 22 new, 17 not reached. All as planned:
  - Changed: v4 home (4 persona variants); page 1's list and the page 1 routes that render it (`accept-application`, `reject-application`, `transfer-organisation`, `/v4/approved-persons`); the explorations' dashboard and summary, whose people count drops from 55 to 6 (S32).
  - New: the 21 page 2 and page 3 pages, and one page 1 organisation page.
  - Not reached: page 1 organisation pages for Change rows, and the explorations' remove and nominate pages the crawler found through them. Page 1 no longer lists those rows or links Remove and Nominate (S16, S22).
- Font, by computed style: GDS Transport on pages 2 and 3; Arial on page 1. `/v3/branding/regulator-index-gds` is unchanged in the snapshot, and the new styles are scoped to `.app-live-service`.
- Chrome against `~/Desktop/rwd-dev9-screens/03-applications/01-browse/01-list.png`: the black header with its blue bar, the BETA tag, the language links, the filter panel and the table match. One difference was found and fixed: Frontend 6 wrapped the filter checkbox labels under their boxes.
- Scenarios walked (scripted, then checked by eye on screenshots):
  - Page 2: list, 20 rows a page, the type filters, an empty filter result (S23, S24); a delegated person held back until the approved person is accepted, then offered (S3); the accept banner, and a second decision from an old page refused (S20, S25); reject errors (empty, over 200); a delegated person back to details, an approved person back to the list with its banner (S12, S25); transfer errors and banner, after which the organisation leaves pages 2 and 3 (S17); a wrong organisation id redirects (S30).
  - Page 3: each search error, no results, results (S28); Remove on accepted and pending approved people, with APPLICATION AWAITING APPROVAL (S11, S27); remove with no nomination, after which delegated people are basic users and Nominate shows (S6); all five confirmation pages, with no title and no back link (S26); nominate a member, someone new, and remove and nominate in one journey (S9, S10); the nominee shows as APPLICATION PENDING (S9); the name, email and "already exists" errors.
  - Across pages: a pending New approved person removed on page 3 leaves page 1's Unassigned and shows Removed in Completed (S5); page 1's organisation page has no Remove or Nominate (S16); page 1 has no search, Role or Application type (S22, S33); home has the three links (S31).
  - Found and fixed: a transferred organisation still opened on page 3. Page 3's organisation page and results now leave it out (S17).
  - Not walked as the basic user: pages 2 and 3 read no persona, so both users see the same (S29).
- Working examples (fresh session; organisation IDs from the central data):
  - Page 2, approved person and delegated person both pending: 000100 Aluminium Packaging Recycling Organisation, 545556 ERP UK Ltd (S3, S12, S25).
  - Page 2, approved person only: 000128 Premier Packaging Manufacturers Ltd, 303132 CRC INDUSTRIES UK LIMITED (S12, S25).
  - Page 2, delegated person only: 242526 Valpak Retail, 900144 Toyota Motor Manufacturing (UK) Limited (S25).
  - Page 2, compliance scheme (no transfer link): 000095 Veolia ES WEEE Compliance Scheme (UK) Limited.
  - Page 3, accepted approved person (remove, then nominate): 100032 COVESTRO UK LIMITED, 100036 Tamar Packaging Limited (S6, S9, S10).
  - Page 3, pending approved person (Remove shows, Nominate hidden): 900181 Ashworth Crafts, 000128 Premier Packaging Manufacturers Ltd (S27).
  - Page 3, no approved person (Nominate shows): 900101 IRSAP UK LIMITED (seeded as removed).
- Build notes:
  - `submissions.json` was not changed (section 5); the user accepted this, given working examples.
  - Pages 2 and 3 get `removeApprovedPerson`, `decide` and the other helpers passed in from `cdp-migration.js`, not `completeRemoval` and `recordNomination`, which carry the v4 page's own redirects and banners.
  - Edge case: page 1's `application-details` redirect adds `view=new` to any New application, including one opened from the explorations, so that organisation page then hides Remove and Nominate.
- Commit: see the `Brief:` trailer in git log.
