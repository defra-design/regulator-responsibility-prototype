# v4 allocation, first release: refinement pack

<!-- date: 2026-11-10 -->

<!-- description: Refinement and three amigos pack for v4 allocation's first release across registration, packaging data, approved person applications and certificates: stories, example maps, unhappy paths and open questions. -->

| | |
|---|---|
| Status | Prepared — 9 November 2026 |
| Session | [Date, time, length] — about 25 minutes a story, so allow two sessions for five stories |
| Perspectives needed | Business: product manager or business analyst · Development: developer · Test: tester · Also: designer and content designer (Q19) |
| Source | Prototype `/v4/regulator-index?persona=admin-user` (first release view), `app/views/v4/VERSION.md`, `app/lib/v4/allocation-layer.js`, [Allocation: roles and requirements](/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements), [Requirements log](/docs/cdp-across-journeys/requirements/cdp-option-2-1-requirements-log) |

Tags: `grounded` = a source shows it · `team-stated` = someone said it, with date · `assumption` = not yet evidenced.

**Words used here.** *Assign*: give a submission to a person. *Holder*: the person a submission is assigned to; *held* means it has one. *Submission*: a registration, packaging data or certificate submission. *Application*: an approved person application. *Case*: any of these. *Packaging period*: January to June or July to December. *Lane*: one list under a section's sub-navigation, such as Direct producers: Large. Requirement IDs (TL-, CW-, DR-, DF-) are in [roles and requirements](/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements); REG-, PKG-, ALC- and PRV- are in the [requirements log](/docs/cdp-across-journeys/requirements/cdp-option-2-1-requirements-log); VAL-S- and CSA-S- are tested scenarios.

The prototype already passes 179 tested scenarios: [v4 allocation lists](/docs/cdp-across-journeys/audits/allocation-prototype-gaps-registration-packaging-approved-people) and [v4 certificates allocation](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc). This pack spends the session on what the prototype cannot settle: where the live data comes from, the edge cases nobody has decided, and where the needs and the agreed decisions disagree. Allocation in the prototype is kept per browser session, so no rule involving two people at once has been proven (Q14).

## 1. Problem and context

- **Problem:** Regulators have no way to assign or track casework in RPD (the Report packaging data service). Assignment is managed in Grey IT, the regulators' own copies of the data, and team leaders chase caseworkers to update statuses by hand — `grounded` ([user needs log](/docs/caseworking/research/regulator-user-needs), CWM-04 and CWM-15 pain points).
- **Who can do it:** In the first release, everyone in a regulator team has the same role, the admin user: they see the queue, assign, assign to themselves and unassign — `grounded`, decided 3 November 2026 ([roles and requirements](/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements)). The Environment Agency has a big team; each devolved nation has a small team that may not allocate at all — `grounded` (DR-01).
- **User needs** (verbatim, [needs log](/docs/caseworking/research/regulator-user-needs)):
  - CWM-16 — "to see which submissions are assigned or unassigned" so "that I can track ongoing work and allocate new work"
  - CWM-04 — "to asign submissions to myself or others" so "work is prioritised and tracked and done by the right caseworkers with the relevant experience"
  - CWM-07 — "to assign a number of submissions at once across my team" so "I can assign large numbers of submissions easily"
  - CWM-08 — "to unassign submissions from caseworkers and myself" so "that I can re-assign them if needed"
  - CWM-21 — "to see what's assigned to me" so "that I can work on it"
  - CWM-23 — "to see submissions I've completed" so "I can return to them if needed"
  - CWM-13 — "to see the oldest submissions first" so "that I work on them in the right order"
- **Agreed requirements this slice covers:** TL-01, TL-02, TL-06 to TL-10, TL-12, CW-01, CW-03, DR-01 — `grounded`.
- **Timing and volume:** Registrations peak before the 1 October (large producers) and 1 April (small producers) deadlines. One compliance scheme's file can cover about 2,000 producers, and schemes re-submit about monthly — `grounded` (CLAUDE.md domain rules). A refused producer must re-submit within 28 days (Reg 28(3)(b), `app/docs/shared/guidance/epr-regs.md`), so re-submissions keep arriving through the year — `inferred` from the 28-day rule.
- **How we'll know it worked:** Open, see Q4. Defra's measures of how often allocation and case notes are used (DF-01, DF-02) are not planned — `grounded`.
- **Constraints:** A regulator only allocates producers to people in its own nation — `team-stated`, 21 October 2026.
- **Before and after in the journey:** Before: a producer submits registration, packaging data, a certificate or an approved person application in RPD. After: the holder reviews and decides it, on each section's own details page. No letters or emails: holders are not told when work is assigned to them — `grounded` (roles and requirements, Gaps).

## 2. Where it sits (story map slice)

| Journey step | In this slice | Later |
|---|---|---|
| See the work | S1 | Notifications of new work (CWM-01); priority (CWM-11, CWM-14) |
| Assign it | S2, S3 | Team workload and assign by number (TL-05, future release); suggest who worked on a producer last (CWM-03); allocate by area (CWM-06); assign from search (decided 2 November 2026: not in the first release) |
| Rebalance | S4 | Reassign in one step: not planned. A case is unassigned first |
| Keep a producer's work together | S5a | S5b packaging periods, S5c certificates and approved person applications (see S5's split) |
| Decide the case | Each section's details page | Caseworker-only queue (future release) |
| Look back | S1 (Completed) | Single producer view (PRV-01 to PRV-03) |

## 3. Stories

Each example is written "The one where [situation]" → result.

### S1. See the work split by who holds it

**As a** regulator caseworker **I need** to see which submissions are assigned or unassigned **so that** I can track ongoing work and allocate new work

Meets: CWM-16, CWM-21, CWM-23, CWM-13 · TL-01, TL-02, TL-10, CW-03 · Depends on: S5a (who holds what), Q12, Q13

**Example map**

| Rule | Examples | Questions |
|---|---|---|
| R1. Every list has four tabs: Unassigned, Assigned to me, Assigned to team, Completed — `grounded`, decided 2 November 2026 | "The one where nobody holds GYMAX LIMITED's registration" → it is one of 32 rows in Unassigned on Direct producers: Large | — |
| R2. Unassigned is the new work; there is no "new since last visit" marker — `grounded`, decided 6 July 2026 (TL-02) | "The one where a registration arrived this morning" → it sits in Unassigned with the others | — |
| R3. A case stays active until it is decided. Querying a registration does not change who holds it — `grounded` (VERSION.md; query route writes only the status) | "The one where Sarah Sheridan holds a registration and queries it" → it stays in Assigned to team, held by Sarah. "The one where an unassigned registration is queried" → it stays in Unassigned | — |
| R4. Unassigned, Assigned to me and Assigned to team open oldest first; Completed opens newest first — `team-stated`, 3 November 2026 (CWM-13) | "The one where two registrations were submitted on 2 and 9 October" → 2 October is first | — |
| R5. Completed is read-only and shows who decided each case — `grounded` (VERSION.md) | "The one where Rachel Adams grants a registration Sarah held" → Completed shows Rachel | — |
| R6. Completed keeps the last 12 months on registration, packaging data and approved person applications; certificates keep one relevant year — `team-stated`, 3 November 2026 (ALC-Q01) | "The one submitted 13 months ago and refused last week" → Open, see Q3 | Q3 |
| R7. Only producers in the signed-in regulator's nation — `team-stated`, 21 October 2026. A producer whose nation cannot be worked out is treated as England — `grounded` (`regulator-nation.js:29,38`) | "The one where a producer with a company number starting SC (a Scottish company) registers" → not on the Environment Agency's list | Q11, Q13 |
| R8. Search shows who holds each result, with no allocation actions — `grounded`, decided 2 November 2026 | "The one where Rachel searches for GYMAX LIMITED" → she sees who holds it, and assigns it from Unassigned | — |

**Unhappy paths**

| Condition | What happens | What the user sees |
|---|---|---|
| A tab with nothing in it | No table or buttons | "No unassigned submissions." (`app/lib/v4/allocation-workflows.js:123`) |
| More than 50 rows in a tab | Paginated | 50 rows a page |
| An old link to a status tab, such as `?tab=pending` | Opens Unassigned | — |
| The producer's registered address moves to Wales while the case is held | Open, see Q11 | — |

Also covered: JavaScript turned off (every tab panel is in the page), a phone screen, sorting by any column.

**Non-functional**

- Accessibility: tab labels carry their counts as text; the holder is shown as text, never by colour alone; sortable headers set `aria-sort`, and the order from the server matches the order after the browser re-sorts a column — `grounded` (roles and requirements, Accessibility notes).
- Performance: the largest realistic Unassigned list loads within [n] seconds — n agreed in Q17.

**Checks before the session**

| INVEST | Result | Why |
|---|---|---|
| Independent | Query | Needs S5a's rule for who holds a producer's other submissions |
| Negotiable | Pass | Tabs, order and the 12 months are all still open to change |
| Valuable | Pass | Meets CWM-16 on its own: the team can see the queue before anyone assigns |
| Estimable | Query | Depends on Q12 (people) and Q13 (nation) |
| Small | Pass | One list behaviour, built once for every section |
| Testable | Query | R6 cannot be tested until Q3 is answered, and needs a fixed date (Q18) |

Split proposal: none needed.

### S2. Assign selected submissions to one or more people

**As a** regulator caseworker **I need** to assign a number of submissions at once across my team **so that** I can assign large numbers of submissions easily

Meets: CWM-07, CWM-04 · TL-06, TL-07, TL-09 · Depends on: S1, Q2 and Q12 (who can be assigned work)

**Example map**

| Rule | Examples | Questions |
|---|---|---|
| R1. Tick rows on Unassigned, select Assign, set how many each person gets (yourself included), review, then confirm — `grounded` (VERSION.md, decided 2 November 2026) | "The one where Rachel ticks 6 and gives Sarah 3, James Cooper 2 and herself one" → 6 assigned, banner "6 submissions assigned", the list opens on Assigned to team | — |
| R2. Bulk assign sets how many each person gets, not which cases — `team-stated`, 21 October 2026 (CSA-S-039) | "The one where Rachel gives Sarah 3" → Sarah gets 3 of the ticked rows, in the order the data holds them, not oldest first | Q9 |
| R3. Only cases nobody holds can be assigned; a held case is unassigned first — `grounded` (roles and requirements, What an allocation is) | "The one where Rachel ticks a row James already holds" → Rachel sees an error; nothing is assigned | — |
| R4. The people offered are the section's team plus yourself — `grounded` (`allocation-layer.js:174-183, 519-522`). Certificates have a team per lane; approved person applications offer the first 4 people | "The one where Rachel assigns registrations" → the registration team and "(you)" are offered; other admin users are not | Q2, Q12 |
| R5. If others assign some of the cases before Confirm, the review page warns and Confirm must be selected again — `team-stated`, 21 October 2026 | "The one where James assigns 2 of the 6 while Rachel is on the review page" → Rachel is sent back to the review with the warning; whoever's cases were taken gets fewer | Q14 |
| R6. A producer's other submissions move with the one assigned (see S5a) and are not counted — `grounded` (`allocation-layer.js:323-340`) | "The one where Rachel assigns GYMAX LIMITED's registration to Sarah" → its January to June 2025 packaging data goes to Sarah too; the review and banner count only the registration | Q8 |

**Unhappy paths**

| Input or condition | Valid | Missing or default | Invalid | What the user sees |
|---|---|---|---|---|
| Rows ticked | One or more unassigned rows | None ticked | A row someone holds | None: "Select a submission to assign to a basic user" (`assign-error-text.njk:12`). Held: "This submission is already assigned" + suffix, or "These submissions are already assigned" (`assign-error-text.njk:20`) |
| How many each person gets | Whole numbers, at least one in total | Blank counts as 0 | Text, decimals | "Enter a whole number of 0 or more for [name]" (`allocation-layer.js:757`) |
| Total | Up to the number ticked | All 0 | More than ticked | All 0: "Assign at least one submission to a basic user" (`allocation-layer.js:764`). Too many: "You can only assign [n] submissions total" (`allocation-layer.js:765`) |
| Others assigned cases meanwhile | — | — | Some taken | "[n] submissions have been assigned to someone else since you set the numbers, so [n] will be assigned. Change the numbers if you need to." (`distribute-review.njk:44`) |
| Others assigned every ticked case meanwhile | — | — | All taken | Prototype today: "0 submissions assigned" banner (`list-messages.njk:23`) |
| The user goes back and selects Confirm again | — | — | — | Nothing new is assigned; the user sees the list |
| The user leaves without confirming | — | — | — | The selection and counts are dropped |
| Everything assigned to yourself | — | — | — | The list opens on Assigned to me, not Assigned to team |

**Non-functional**

- Accessibility: Select all ticks every row in the tab, including other pages; the page does not say how many are ticked until step 1 ("[n] of [n] left to assign") — `grounded`, accepted as not a gap (CSA-S-132). The error summary links to the select-all checkbox, with the same message inline (`list-messages.njk:60`).
- Security: only the admin user role can reach the assign routes — in the first release that is everyone — `grounded` (`allocation-layer.js` `guard`).
- Audit: whether each assignment records who assigned what to whom, and when (TL-11), is Q10.

**Checks before the session**

| INVEST | Result | Why |
|---|---|---|
| Independent | Pass | Works on S1's Unassigned tab alone |
| Negotiable | Pass | Steps and order are open |
| Valuable | Pass | The main way to assign work |
| Estimable | Query | Who can be assigned work (Q2, Q12) and a shared store (Q14) are outside this team |
| Small | Query | Six rules and eight unhappy paths: at the top end for one session |
| Testable | Query | The order cases are handed out is unspecified (Q9) |

Split proposal: if it runs over time, split by path — S2a assign all ticked rows to one person, S2b split them across several people. S2a meets TL-06 and TL-07 alone; S2b adds TL-09.

### S3. Assign submissions to myself

**As a** regulator caseworker **I need** to assign submissions to myself **so that** work is done by the right caseworkers with the relevant experience

Meets: CWM-04 · TL-12 · Depends on: S1

**Example map**

| Rule | Examples | Questions |
|---|---|---|
| R1. Only cases nobody holds — `grounded` (`allocation-layer.js` assign-to-me) | "The one where Rachel assigns GYMAX LIMITED to herself from Unassigned" → it moves to Assigned to me, banner "1 submission assigned to you" (`list-messages.njk:32`) | — |
| R2. A case someone else holds cannot be assigned to you; they must unassign it first — `grounded` | "The one where James holds it" → "You must unassign a submission before you can assign it to yourself" (`assign-error-text.njk:23`) | — |

**Unhappy paths**

| Input or condition | Valid | Missing or default | Invalid | What the user sees |
|---|---|---|---|---|
| Rows ticked | Unassigned rows | None ticked | Already yours | None: "Select a submission to assign to you" (`assign-error-text.njk:14`). Yours: "This submission is already assigned to you" + suffix, or "These submissions are already assigned to you" (`assign-error-text.njk:22`) |
| The case was decided or cancelled after the list loaded | — | — | Stale list | Prototype today: it is assigned anyway, and the producer's other submissions move with it (`allocation-layer.js:580-626`) |

**Checks before the session**

| INVEST | Result | Why |
|---|---|---|
| Independent / Negotiable / Valuable / Estimable / Small / Testable | Pass | Small and self-contained. Could fold into S2 (taking a share yourself) if the team prefers fewer stories |

Split proposal: none needed.

### S4. Unassign submissions

**As a** regulator caseworker **I need** to unassign submissions from caseworkers and myself **so that** I can re-assign them if needed

Meets: CWM-08 · TL-08 · Depends on: S1

**Example map**

| Rule | Examples | Questions |
|---|---|---|
| R1. Unassign from Assigned to team or Assigned to me; the case goes back to Unassigned — `grounded` (VERSION.md) | "The one where Sarah is on leave and Rachel unassigns her 5 cases" → back in Unassigned, banner "5 submissions unassigned" (`list-messages.njk:47`) | Q5 |
| R2. No reason is captured — `grounded`, decided 6 July 2026 (roles and requirements, Scope) | "The one where Rachel unassigns to balance workload" → no reason asked | — |
| R3. Unassigning adds an entry to the case's activity history on certificates only; registration, packaging data and approved person applications record nothing — `grounded` (`certificates-of-compliance.js:127`) | "The one where James asks who unassigned his registration" → Open, see Q10 | Q10 |
| R4. Unassigning a registration also unassigns the producer's other registration submissions and its January to June packaging data — `team-stated`, 3 November 2026 | "The one where Rachel unassigns GYMAX LIMITED's registration" → its January to June 2025 packaging data is unassigned too | — |

**Unhappy paths**

| Input or condition | Valid | Missing or default | Invalid | What the user sees |
|---|---|---|---|---|
| Rows ticked | Held rows | None ticked | Only unassigned rows | None: "Select a submission to unassign" (`assign-error-text.njk:13`). Unassigned: "This submission is already unassigned" or "These submissions are already unassigned" (`assign-error-text.njk:17`) |
| A mix of held and unassigned | — | — | Some held, some not | The held ones are unassigned; the banner counts only those |
| The case was decided or cancelled after the list loaded | — | — | Stale list | Prototype today: it is unassigned anyway (`allocation-layer.js:580-626`) |

**Checks before the session**

| INVEST | Result | Why |
|---|---|---|
| Independent | Pass | Needs only S1 |
| Negotiable / Valuable / Small | Pass | — |
| Estimable / Testable | Query | Whether an audit record is needed outside certificates is undecided (Q10) |

Split proposal: none needed.

### S5. Keep a producer's work with one person

**As a** regulator caseworker **I need** every submission from a producer I hold to come to me **so that** a queried or re-submitted case goes back to the caseworker who knows it

Meets: CWM-04 ("done by the right caseworkers with the relevant experience") · REG-01, REG-02, PKG-01 · `team-stated`, 22 October 2026 · Depends on: S2, S4

**Example map**

| Rule | Examples | Questions |
|---|---|---|
| R1. Registration is allocated by producer: the original, re-submissions and a compliance scheme's large and small submissions share one holder — `team-stated`, 22 October 2026 | "The one where Priya Patel is assigned ERP UK LIMITED's large submission" → its small submission, not yet submitted, is Priya's too, though no list shows it | Q7, Q15 |
| R2. A re-submission goes to whoever holds the producer now. REG-02 and PKG-01 say "the caseworker who worked on the original submission" — these disagree | "The one where Priya granted A to Z Catering's original and Sarah now holds the producer" → the re-submission is Sarah's in the prototype; REG-02 says Priya's | Q1 |
| R3. Packaging data follows the registration: January to June for large producers, the full year for small producers — `grounded` (REG-01) | "The one where Rachel assigns GYMAX LIMITED's registration to Sarah" → its January to June 2025 packaging data is Sarah's too | — |
| R4. Large producers' July to December packaging data is assigned on its own and never moved by the registration — `team-stated`, 3 November 2026 | "The one where James holds a producer's July to December 2025 data and Rachel unassigns its registration" → James keeps it | — |
| R5. A cancelled registration is kept as a record. It is no longer linked to the producer's other submissions — `team-stated`, 22 October 2026 | "The one where a registration is cancelled, then the producer's packaging data is assigned" → the cancelled registration does not move | — |
| R6. Approved person applications and certificates are assigned one by one — `grounded` (VERSION.md) | "The one where GYMAX LIMITED's approved person applies" → it arrives in Unassigned, whoever holds the registration | Q6 |
| R7. A cancelled certificate leads to a new certificate, assigned from Unassigned — `grounded`, decided 2 November 2026 | "The one where a scheme's certificate is cancelled and it submits again" → in Unassigned, not with the previous holder | — |

**Unhappy paths**

| Condition | What happens | What the user sees |
|---|---|---|
| The holder leaves the team | Prototype today: the cases stay held, and re-submissions still go to them | Assigned to team, with "Unassigned" in the Assigned to column (`allocation/table-cells.njk:117-119`). Open, see Q5 |
| The producer registers again next year | Prototype today: the new registration goes to this year's holder, because a producer's submissions are linked across years | Open, see Q7 |
| January to June packaging data was assigned to someone else by hand, then the registration is reassigned | Prototype today: the packaging data moves to the registration's new holder without being unassigned first, which breaks S2 R3 | — |

**Checks before the session**

| INVEST | Result | Why |
|---|---|---|
| Independent | Query | Changes how S2 and S4 count and move cases |
| Negotiable | Pass | — |
| Valuable | Pass | Without it, every re-submission goes back to Unassigned |
| Estimable | Query | Depends on what links a producer's submissions in the live data (Q15) |
| Small | Fail | Seven rules covering three types of work |
| Testable | Query | R2 has two answers until Q1 is settled |

Split proposal (by rule): S5a registration (R1, R2, R5), S5b packaging data periods (R3, R4), S5c certificates and approved person applications (R6, R7). S5c needs little new build: drop S5c as a story and move its rules into S2.

## 4. Questions for the session

S5 has the most questions, which tells us we still have a lot to learn about it. Ask each perspective only what the sources could not answer.

**Prototype issues found while preparing.** These are not decisions for the session, but the tester should know them: a decided or cancelled case on a stale list can still be assigned or unassigned (S3, S4); the "0 submissions assigned" banner (S2); a holder who has left shows as "Unassigned" (S5); January to June packaging data assigned by hand is overwritten by a registration reassignment (S5); scenario CSA-S-105 still expects assign actions in search results, which contradicts S1 R8.

| # | Question | For | Story | Answer |
|---|---|---|---|---|
| Q1 | Does a re-submission go to whoever holds the producer now (the prototype), or to "the caseworker who worked on the original submission" (REG-02, PKG-01)? A to Z Catering, VALPAK and Clarity Environmental differ today. | Business | S5 | — |
| Q2 | Who can someone assign work to: anyone in their regulator (everyone is an admin user), the team for that process, or a team per lane, as certificates have? England works in teams per process; the devolved nations don't. The open question of 22 October 2026 — keep large and small lanes separate or combine them — sits here too. | Business | S2 | — |
| Q3 | Completed keeps 12 months. Should that run from the date submitted (the prototype, because rows have no decision date) or the decision date? | Business | S1 | — |
| Q4 | How will we know allocation is working? Is there a measure for this release? | Business | All | — |
| Q5 | If the holder leaves the team or is on long leave, what happens to their work? What happens to the re-submissions that would go to them? | Business, Development | S4, S5 | — |
| Q6 | Should approved person applications follow whoever holds the producer, as registration does? | Business | S5 | — |
| Q7 | Does a producer's holder carry over to next year's registration, or start again each relevant year? | Business | S5 | — |
| Q8 | Assigning a registration also moves the scheme's other-size submission and the January to June packaging data, without showing or counting them. Should the review page show what else will move? | Business, Design | S2 | — |
| Q9 | Should bulk assign hand out the oldest cases first (CWM-13)? The prototype uses the order the data holds them. | Business, Test | S2 | — |
| Q10 | Is a record of who assigned and unassigned a case needed for registration, packaging data and approved person applications (TL-11)? Only certificates record it, and their "Met" for TL-11 holds only there. | Business, Design | S2, S4 | — |
| Q11 | Can a regulator decide a case from another nation's producer opened by its address? What happens to a held case whose producer moves nation? | Business | S1 | — |
| Q12 | Where do people, their roles and their team come from in the live service (sign-in and user management)? The prototype's personas are placeholders. | Development | S1, S2 | — |
| Q13 | Where does a producer's nation come from in the live data? The prototype works it out from the company number and postcode, and treats unknowns as England. | Development | S1 | — |
| Q14 | The live service needs a shared, persistent allocation store. How does it stop a second person confirming the same cases? | Development, Test | S2, S3 | — |
| Q15 | What links a producer's submissions in the live data, and when does a re-submission get its holder: when it arrives from RPD, or when the list is read? | Development | S5 | — |
| Q16 | On day one, does all work start Unassigned, or are Grey IT assignments brought across? | Business, Development | All | — |
| Q17 | What is the largest realistic Unassigned list, for example after 1 October? Does Select all across pages work at that size, or does paging move to the server? | Test, Development | S1, S2 | — |
| Q18 | The 12-month window uses today's date. Can the test environment fix the date? | Test | S1 | — |
| Q19 | Some messages name the "basic user" ("Select a submission to assign to a basic user", `assign-error-text.njk:12`; "Assign at least one submission to a basic user", `allocation-layer.js:764`; also `distribute-review.njk:69`, `distribute-settings.njk:102-103`), but in the first release everyone is an admin user. On the approved person list they say "submission" where the list says "application". Content designer to review. | Content | S2 | — |

## 5. Assumptions

| # | Assumption | Riskiest? | How we'll check |
|---|---|---|---|
| A1 | Checking the Unassigned tab is enough to notice new work; no notification is needed in the first release. The CWM-01 pain point says regulators check reports by hand today to find new events. | Yes | Watch a team use the first release; Q4 |
| A2 | 50 rows a page with Select all works at peak volumes, for example after 1 October | Yes | Q17; test with realistic volumes |
| A3 | A small devolved team can use the same list without allocating at all | No | DR-01 is agreed. The prototype has no devolved regulator yet, so confirm with a devolved team in research |

## 6. Running the session

- One story at a time, about 25 minutes each. If a story runs over, split it or send it back.
- Start with S5's rules, then S2: they carry most of the questions. S3 and S4 are short.
- Walk the map: confirm or correct each rule, add examples. Park any question nobody can answer, and move on.
- The business perspective decides whether an edge case is in scope.
- For each story ask: "How will I know that this story has been accomplished?" Then ask each person for a thumbs up or down on readiness.
- Development: bring what you know about Q12 to Q15. They are the most likely blockers; Q1, Q3 and Q9 can also block testing.
