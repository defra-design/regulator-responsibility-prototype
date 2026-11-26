# Case management platform: questions for the architect

<!-- date: 2026-11-26 -->

<!-- description: Open questions for the solutions architect, from checking the v4 prototype and the planned design work against the W&CE Case Management high-level solution overview (v0.3). -->

| | |
|---|---|
| Status | Open — 26 November 2026. A running doc: add the answer under each question when it arrives. |
| Checked against | "W&CE Case Management — HL Solution Overview (WIP)", version 0.3, 24 November 2026 (solutions architect). Not in this repository. Called "the overview" below. |
| Compared with | The v4 prototype (`app/views/v4/VERSION.md`) and the open design briefs in `briefs/`. |
| Scope | User flows, processes and workflow. Not queues, events or deployment. |

Tags: `grounded` = a source shows it · `team-stated` = someone said it, with date · `inferred` = our reading, not yet confirmed.

## Where the design direction already follows the overview

Decided by the designer on 26 November 2026, for future design work. The built v4 pages do not all do this yet. `team-stated`

- One case holds every submitted version. A re-submission is a new version of the same case (`briefs/2026-11-26-one-case-with-versions.md`).
- Assignment is for each case and each task (`briefs/2026-11-19-allocation-by-region.md`).
- Roles and teams are set in Entra ID. An agency can have several teams.
- One dashboard across case types is the entry point. The lists for each case type stay as filtered views of it (`briefs/2026-11-12-regulator-index.md`).
- Non-submissions are a separate future case type (`briefs/2026-11-23-tracking-non-submissions-and-comms.md`).

## Questions

### Q1. Can a case be cancelled after it is accepted or granted?

- **The overview says:** the first CSoC delivery has the states SUBMITTED → ACCEPTED | CANCELLED. Its registration example has `approved` and `rejected` as terminal states. ("How we're delivering it"; "How cases and tasks are configured".) `grounded`
- **What we need:** a regulator can cancel an Accepted CSoC and a Granted registration. The designer says the regulations require this. `team-stated` (26 November 2026; regulation reference to add)
- **In the prototype:** the Cancel action shows on an Accepted CSoC (`app/views/v4/includes/detail-action-buttons.njk`). Cancelled is a status for registration originals (`CLAUDE.md`, "Domain"). `grounded`
- **Question:** can a case type allow a move out of an accepted or granted state? If a producer submits again after a cancellation, is that the same case or a new one?

### Q2. Can one case link to another, and take its assignee?

- **The overview says:** each case is assigned on its own. It does not describe a link between cases. ("What a case is made of".) `grounded`
- **What we need:** registration, packaging data and CSoC are separate cases. Packaging data for January to June links to the producer's registration, and goes to the person who holds the registration. `team-stated` (26 November 2026)
- **Still open on our side:** whether the registration page shows that packaging data as a task, or only as a link (`briefs/2026-11-19-registration-task-list.md`).
- **Question:** can the Auto Assignment Service use a rule such as "give this case to the holder of the linked case"? Can a case record a link to another case?

### Q3. Who makes the legal decision on a case that is approved automatically?

- **The overview says:** a future Auto Approval Service checks a new case at intake. A case that meets the criteria moves to a terminal state with no caseworker. ("Core concepts"; "Components".) `grounded`
- **Our rule:** a decision with legal effect stays with a human, and automated output is shown as a finding to check ([AI playbook](/docs/shared/guidance/ai-playbook)). The playbook says to check with legal whether UK GDPR Article 22 applies. `grounded`
- **Question:** who is the decision maker on record for these cases? Has legal reviewed the approach? Can a case type send auto-approved cases to a person to confirm?

### Q4. Where does a view of one organisation live?

- **The overview says:** the platform does not show submission content. Each case UI shows one case. It does not describe a view of one organisation across cases, case types and years. ("Key principles"; "Components".) `grounded`
- **What we need:** an organisation view with history across years (`briefs/2026-11-12-organisation-view.md`, `briefs/2026-11-19-historical-data.md`; user needs INV-01 to INV-03 in the [user needs log](/docs/caseworking/research/regulator-user-needs)). `grounded`
- **Question:** which part of the architecture serves this view? Can it read the cases for one organisation from the CM Backend?

### Q5. Are packaging data and approved people case types?

- **The overview names:** CSoC, producer registration and organisation creation approval, with Batteries and Digital Waste Tracking later. It does not name packaging data or approved person applications. `grounded`
- **In the prototype:** v4 has four areas of work: CSoC, registration, packaging data and approved people (`app/views/v4/VERSION.md`). `grounded`
- **Question:** will packaging data and approved person applications be case types? In which order do case types follow CSoC?

### Q6. Can a list show data that changes after the case is created?

- **The overview says:** the source system supplies `displayData` when the case is created, and the dashboard list sorts, filters and pages on those fields. ("Source system contract".) `grounded`
- **What we need:** most v4 list columns are known at creation: organisation name, organisation ID, reference number, date submitted, relevant year. Some can change later, such as a re-submission's status and the CSoC percentage met. `inferred` (from `app/views/v4/VERSION.md` and the list includes; not checked column by column)
- **Question:** is `displayData` updated when a new version of a submission arrives? Can a list search on fields in it?

### Q7. Is self-assignment set for each role or agency?

- **The overview says:** cases are assigned "individually, in bulk, or by self-assignment". ("Core concepts".) `grounded`
- **Our position:** in the first release everyone can assign to themselves. In a later release, basic users may not. This is not decided. `team-stated` (26 November 2026; see [roles and requirements](/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements))
- **Question:** can self-assignment be turned on or off for a role, a team or an agency?

### Q8. Who does "outbound communications to regulators" mean?

- **The overview says:** CM does not own "Outbound communications to regulators — handled by a future notifications domain". It also lists a Notification Service that emails caseworkers and team leaders. ("What CM does not own"; "Components".) `grounded`
- **In the prototype:** a confirmation page tells the regulator that the organisation has been notified by email, straight after a decision. `grounded` (v4 registration and packaging data confirmation pages)
- **Question:** does that line mean emails to producers? Which part sends a producer the outcome of a decision, and how soon after the decision?

### Q9. What starts "in review"?

- **The overview says:** its registration example moves from `submitted` to `in-review` on a "pick-up" action. `grounded`
- **Our position:** a case is in review when a user starts to work on it. How the pages show this is not designed (`briefs/2026-11-26-in-review-status.md`). `team-stated` (26 November 2026)
- **Question:** is pick-up something the caseworker does on purpose, or does opening the case start it? Is it the same action as self-assignment?

## Not covered

- The three diagrams under "Solution" in the overview are empty in the copy we read. A flow shown only in a diagram is not checked here.
- Part 2 of the overview (event and topic design) was not available.
