# Allocation — product scope

> Status: Draft · Open for team contributions · Created: 2026-06-09
> Scope: The **allocation** of certificates and statements of compliance (CSOC) to a regulator team. Covers the **team lead** and **caseworker** roles only.
>
> This is a high-level scope summary. It deliberately does **not** repeat the core CoC requirements (viewing submissions, accept, cancel, add a reason, notifications, public register, auditing) — those live in the [main CoC scope](/docs/certificates-of-compliance/requirements/COC_REQUIREMENTS). For the detailed allocation design, see [Allocation — CSOC requirements](/docs/certificates-of-compliance/requirements/REQ_allocation).

## Scope Definition

Allocation gives a regulator team a way to share out and track the review of submissions. It builds on the existing CoC submissions list — it does not replace it. Allocation is being delivered in **Increment 2 (RPD)**.

Two roles share one allocation and review-status store, so any action by one is visible to the other in real time:

- **Team lead** — oversees the queue, distributes and unassigns work, tracks progress.
- **Caseworker** — claims and reviews the cases assigned to them.

### In scope

- Team lead can see the team's allocation and review progress
- Team lead can bulk distribute the unallocated pool across caseworkers
- Team lead can unassign cases to return them to the unallocated pool
- Team lead can view current workload by caseworker
- Caseworker can view the submissions allocated to them
- Caseworker (or team lead) can claim unallocated cases for themselves
- A shared case note can be added to a submission, visible to the whole team

### Out of scope

- Role-based access control (RBAC): persona is set by a session flag in the prototype only; the live service will use server-side permissions
- Capacity limits — no cap on cases per caseworker; workload counts show capacity but are not enforced limits
- Multi-team / multi-nation allocation — scoped to a single team (EA compliance schemes); regulators do not share cases across nations
- A dedicated Cancelled tab — users find cancelled submissions through search or "Assigned to me" only
- Auto-email triggers — the cancellation email is shown as a design artefact, not sent
- Accept, cancel, add a reason, notifications, public register, auditing — covered by the [main CoC scope](/docs/certificates-of-compliance/requirements/COC_REQUIREMENTS)

## Business Requirements

DRAFT — allocation requirements only. Requirements already captured in the main CoC scope are not repeated here.

| Requirement | Channel | Increment 1 | Increment 2 |
|---|---|---|---|
| **ALLOCATION — TEAM LEAD** | | | |
| As a team lead, I can see my team's allocation and review progress (counts by status, cases to action, total allocated) | RPD | | Yes |
| As a team lead, I can bulk distribute the unallocated submissions across my caseworkers | RPD | | Yes |
| As a team lead, I can review the proposed allocation before confirming it | RPD | | Yes |
| As a team lead, I can unassign cases and return them to the unallocated pool | RPD | | Yes |
| As a team lead, I can claim unallocated cases | RPD | | Yes |
| As a team lead, I can view current workload by caseworker | RPD | | Yes |
| **ALLOCATION — CASEWORKER** | | | |
| As a caseworker, I can view the submissions allocated to me | RPD | | Yes |
| As a caseworker, I can claim one or more unallocated submissions for myself | RPD | | Yes |
| **ALLOCATION — SHARED** | | | |
| As a team lead or caseworker, I can add a case note to a submission, visible to the whole team | RPD | | Yes |
| As a team lead or caseworker, I can see who a submission is allocated to | RPD | | Yes |

## Business rules

| Business rule | Approved by and date |
|---|---|
| A team lead and a caseworker share the same allocation and review-status store. Any action by either is visible to the other in real time. | |
| Only a team lead can unassign a case. A caseworker who needs to hand back a case asks their team lead. | |
| We do not collect a reason when unassigning a case. | |
| A case can only be claimed if it is currently unallocated. An already-assigned case must be unassigned first. | |
| Direct producers and compliance schemes are shown as separate streams; allocation counts reflect the current stream only. | |
| Cancelled submissions do not appear in the Pending, Accepted or Not submitted tabs. | |

## Design documentation

| Artefact | Notes |
|---|---|
| [Allocation design details](/docs/certificates-of-compliance/requirements/REQ_allocation) | Personas, journeys, states, content inventory, validation. |
| Working prototype | https://regulator-responsibility-app-359d82a07820.herokuapp.com/ (password: regulator) |
| Allocation design options | _Add link_ |

## User Research

_To be added by the team._

## Technical Documentation

_To be added by the team._

## Assumptions

| Assumption | Raised by and date | Notes |
|---|---|---|
| The prototype is scoped to a single team (EA compliance schemes) and a single nation. | | |
| The service has access to current team membership data (the caseworkers in each team). | | |
| Persona is applied by a session flag in the prototype; the live service will enforce role-based access control. | | |

## Risks

| Risk | Raised by and date | Notes |
|---|---|---|
| Caseworkers have no self-service way to hand back a case they cannot handle, which may overload the team lead. | | |
| No system-enforced capacity limit, so a caseworker could be over-allocated. | | |
| | | |

## Dependencies

| Dependency | Raised by | Notes |
|---|---|---|
| Role-based access control / permissions from the platform to enforce who can distribute and unassign. | | |
| A source of truth for team membership (caseworkers per team). | | |

## Supporting documents

| Area | Link |
|---|---|
| | |

## Decisions log

| Id | Decision | Decision made by (Name, role) and date | Comments |
|---|---|---|---|
| 1 | Caseworkers cannot unassign their own cases — only a team lead can. | | |
| 2 | Unassigning does not capture a reason. | | |
| 3 | Direct producers and compliance schemes are shown as separate streams. | | |

## Outstanding actions and questions

| Id | Question | Raised by and date | Answer |
|---|---|---|---|
| 1 | Should there be a dedicated Cancelled tab, or is reaching cancelled submissions via search / "Assigned to me" enough? | | |
| 2 | Is it intentional that a caseworker cannot hand back a case? If so, what is the expected process? | | |
| 3 | Should the distribute step block submitting when every caseworker count is 0, rather than showing a "nothing to assign" state? | | |
| 4 | Is allocation confirmed desktop-only? If so, record the minimum supported viewport. | | |

## Sessions

| Session | Date held | Stakeholders in attendance | Outcome/Actions |
|---|---|---|---|
| | | | |
