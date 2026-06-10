# Allocation — CSOC requirements

> Status: Updated · Prototype version: v3 · Originally captured: 2026-06-03 · Last updated: 2026-06-10
> Purpose: Hand the allocation prototype design over to business analysts and engineers to scope and build.

## Contents

- [Overview](#overview)
- [Team size and ways of working](#team-size-and-ways-of-working)
- [Scope and decisions](#scope-and-decisions)
- [Personas](#personas)
- [Functional requirements](#functional-requirements)
- [User needs](#user-needs)
- [Accessibility notes](#accessibility-notes)



## Overview

This feature covers the allocation of certificates and statements of compliance (CSOC) for the 2026 relevant year. Two regulator personas — a team lead and a caseworker — share a single allocation and review-status store. Both see the same list of submissions and the same allocation state in real time.

The list is split by producer type (direct producers / compliance schemes) and filtered by review status using tabs. Both personas can search, sort, and open individual cases. Only the team lead can distribute, assign work and track the progress of submissions.



## Team size and ways of working

The same two roles — team lead and caseworker — scale to teams of different sizes. Team size and submission volume, not regulator type, decide whether a coordinating team-lead role is needed.

The devolved nations regulators — NRW (Wales), SEPA (Scotland) and NIEA (Northern Ireland) — each operate separately. They do not share cases or work across nations. Each runs its own small team. The Environment Agency (EA) runs much larger teams. The prototype models one large team and one small team to show both ways of working:

| Area | Large team | Small team |
|---|---|---|
| Modelled as | An EA team (compliance schemes) | One devolved nation regulator (NRW, SEPA or NIEA) |
| Team size | 11 people | 3 people |
| Roles | 1 team lead + 10 caseworkers | 3 caseworkers — no team lead role |
| Submission volume | High. Roughly 60 cases in-flight at any time, across two producer streams (direct producers and compliance schemes), split by a producer-type sub-navigation. | Low. Roughly 40 cases in-flight at any time, shown as a single combined list with no producer-type sub-navigation. |
| Ways of working | Managed. The team lead shares out the unallocated pool. Caseworkers review their assigned cases and can also self-assign and self-unassign. | Self-organising. Caseworkers claim cases from a shared pool (self-assign) and hand them back (self-unassign), coordinating directly between themselves. |
| Coordination | The team lead tracks progress and workload, and rebalances by unassigning. | No central allocator and no oversight dashboard. Members manage workload through self-assign and self-unassign. |

**Design principle:** Because caseworkers can self-assign and self-unassign, a team lead is optional. A large, high-volume team needs active coordination; a small, low-volume team self-organises with caseworkers alone. Each devolved nation runs its own separate small team, so the small-team model applies to each of them independently. Configuring these permissions per regulator is future scope (see [Gaps and deferred needs](#gaps-and-deferred-needs)).



## Scope and decisions

### Out of scope

| Area | Decision |
|------|----------|
| Role-based access control (RBAC) | Not built. Persona is set by session flag on first visit to each journey URL. No server-side permission checks on direct URL access. |
| Auto-email triggers | The cancellation email preview is shown as a design artefact. The prototype does not actually send emails. |
| Cancelled tab | Cancelled certificates fall out of all three status tabs by filter logic. They are only reachable via search or the "Assigned to me" tab. No dedicated Cancelled tab exists. See open questions. |
| Capacity limits | No cap on cases per caseworker. The team lead uses workload counts as a judgement guide, not a system-enforced limit. |
| Multi-team / multi-regulator | The prototype models one EA team as the large team and one devolved nation regulator as the small team (see [Team size and ways of working](#team-size-and-ways-of-working)). The devolved nations operate separately in real life; the prototype shows a single small team as an example rather than modelling NRW, SEPA and NIEA as separate regulators, and there is no cross-regulator separation of data or permissions. |
| The `assign.njk` page | An earlier bulk-assign page at `/allocation/assign`. Kept for reference but the pattern is broken — do not copy it. |

### Design decisions

| Decision | Notes |
|----------|-------|
| Caseworker can unassign their own cases | A caseworker returns their own case to the unallocated pool from the "Assigned to me" tab, without asking a team lead. This makes the team lead and caseworker roles enough on their own for a small team that self-organises — no separate self-organising journey is needed. A team lead can still unassign any caseworker's case. |
| Unassigning does not capture a reason | A team lead or caseworker returns a case to the unallocated pool in one action. No reason is asked for or recorded. |
| "Cancel" and "reject" | These are the same action in the prototype. Terminology is still to be confirmed with stakeholders — see open questions. |
| Producer-type sub-navigation | Direct producers and compliance schemes are shown in separate streams, selected by a sub-nav above the tabs. Counts in each tab reflect the current producer-type view only. |



## Personas

| Persona | Organisation | Role |
|---|---|---|
| Team lead  | Environment Agency | Oversees the queue. Distributes and unassigns cases. Adds case notes. Can also accept or cancel submissions. |
| Caseworker | Environment Agency | Claims and reviews cases. Returns their own cases to the unallocated pool. Accepts or cancels submissions. Adds case notes. Cannot bulk distribute or unassign another caseworker's cases. |



## Functional requirements

High-level requirements grouped by who can do what. IDs are stable so they can be referenced.

### Team lead (TL)

| ID | Requirement | Description |
|---|---|---|
| TL-1 | See allocation and review progress | View counts by status, plus submissions to action and total allocated. |
| TL-2 | Bulk assign submissions to caseworkers | Split the unallocated pending pool across caseworkers, then review and confirm. |
| TL-4 | Unassign selected cases from a caseworker | Return selected cases to the unallocated pool. |
| TL-6 | Accept a certificate / statement | Confirm the submission is accepted; record the outcome on the case. |
| TL-7 | Cancel a certificate / statement | Select a reason, review the check page, preview the email, confirm cancellation. |
| TL-8 | Add a case note | Add a shared note to a case, visible to the whole team. |
| TL-9 | Self-assign cases | Claim one or more unallocated cases from the Pending tab. |

### Caseworker (CW)

| ID | Requirement | Description |
|---|---|---|
| CW-1 | Accept a certificate / statement | Confirm the submission is accepted; record the outcome on the case. |
| CW-2 | Cancel a certificate / statement | Select a reason, review the check page, preview the email, confirm cancellation. |
| CW-3 | Add a case note | Add a shared note to a case, visible to the whole team. |
| CW-4 | Self-assign cases | Claim one or more unallocated cases from the Pending tab. |
| CW-5 | Unassign their own cases | Return one or more of their own cases to the unallocated pool from the "Assigned to me" tab. Cannot unassign another caseworker's cases. |



## User needs

This section restates the functional requirements as user needs in GDS form. Each need identifies the real goal and outcome, not the UI mechanism.

### Team lead needs

| I need to | so that | Done when |
|-----------|---------|-----------|
| see the current status and allocation of submissions | I can spot cases at risk of missing the 31 January deadline and identify resource gaps early | Nothing is slipping toward the deadline without me knowing, and I can see where the team is overloaded. |
| share out the unassigned cases across my team fairly | I can balance the team fairly without assigning cases one by one | The unallocated workload is split fairly across the team and every case has an owner. |
| unassign cases when a caseworker becomes unavailable | work does not stall | Cases that can't be handled are back in the unallocated pool and ready for someone else. |
| accept a submitted certificate or statement | the producer's submission is formally closed for this review period | The case is closed for this year and I can move on, confident the decision is on record for anyone who looks later. |
| reject a submission that isn't right and tell the producer why | the producer understands what went wrong and knows how to resubmit before the 31 January deadline | The producer knows exactly what was wrong and what to do, with enough time to resubmit before the deadline. |
| add a note to a case visible to everyone reviewing it | caseworkers have the context they need when they inherit a case and important decisions are not lost on handover | The next person to pick up the case has the context they need, and the reasoning behind decisions isn't lost. |
| take on unassigned cases when I have capacity | I can share the workload fairly | I'm working on cases that suit my capacity, and none are sitting idle waiting for an owner. |

### Caseworker needs

| I need to | so that | Done when |
|-----------|---------|-----------|
| accept a submitted certificate or statement | the producer's submission is formally recorded as complete and I can move to my next case | The case is closed for this year and I can move to my next submission. |
| reject a submission that isn't right and tell the producer why | the producer understands the issue and knows they must resubmit before the deadline | The producer knows exactly what was wrong and what to do, with enough time to resubmit before the deadline. |
| add notes to cases visible to the whole team | if a case is passed to someone else my findings are not lost and others have the context they need | The next person to review this case has the context they need, and my work isn't lost if the case moves to someone else. |
| take on unassigned cases when I have capacity | I can keep my workload steady and cases do not sit idle waiting to be reviewed | I'm working on cases that suit my capacity, and none are sitting idle waiting for an owner. |
| hand a case back to the pool when I cannot or should not handle it | work does not stall and the right person can pick it up | The case is back in the unallocated pool for someone else. I could return it without involving a team lead. |

### Gaps and deferred needs

The following user needs have been identified as important to the service but are not yet in functional requirements. They represent design debt or future scope.

| As a | I need to | so that | Rationale |
|------|-----------|---------|-----------|
| caseworker | understand what action to take when I open a case after 31 January | I do not make a decision in uncertainty about whether the producer can still resubmit | A case may still show as pending even if the deadline is past; the caseworker has no in-service guidance about what this means or what to do. |
| caseworker | see why my case was unassigned | I understand the decision and do not feel it was arbitrary | No reason is captured when a case is unassigned, so a caseworker has no way to find out why their case was handed back. |
| team lead or caseworker | find a case quickly by producer name, reference, or other detail | I can locate a case quickly without scrolling through tabs and lists | Currently there is no search feature; cases can only be found by navigating tabs and sorting. |
| product owner across nations | turn caseworker self-unassign (and other allocation permissions) on or off per regulator | each nation can run the model that suits its team size and ways of working | The team lead and caseworker roles now cover both large managed teams and small self-organising teams, with caseworker self-unassign the only difference. Whether a caseworker should self-unassign is a policy choice that differs by nation (EA, NRW, SEPA, NIEA). Role-based access control to configure these permissions per regulator is out of scope for the prototype — see scope decisions. |



## Accessibility notes

These are annotations on known dynamic behaviour, not a full audit.

| Element | Behaviour |
|---------|----------|
| Error summary | Receives focus on page load when errors are present (GOV.UK Frontend default behaviour). Both error summary and inline field message are shown — never one without the other. |
| Distribute-settings remaining counter | `aria-live="polite"` on the counter paragraph. Updates as number inputs change. |
| Checkbox labels on multi-select rows | Visually hidden label text: "Select [org name]". One checkbox per row, not grouped. |
| Status tags | Tags carry text ("Met"/"Not met", "Compliant"/"Not compliant", "Accepted"/"Cancelled") — colour is not the only signal. |
| Cancel email preview | Opens in a new tab (`target="_blank"`). Link text: "View the cancellation email (opens in new tab)". |
| Tab init script | A `DOMContentLoaded` script synthesises a click on the desired tab after GOV.UK tabs initialises, to set the active tab without triggering browser scroll-to-anchor. |
| Sortable tables | `aria-sort="ascending"` is set server-side on the column matching the default sort for each tab, so the initial sort state is announced correctly. |
| "Assigned to" column on "Assigned to me" tab | Column is hidden — every row there already belongs to the current user, so the column is redundant. `visually-hidden` is used for caption. |

**Responsive / device:** This tool is designed for desktop. No minimum viewport is currently defined. Wide allocation tables (7+ columns) may require horizontal scrolling at smaller viewports. This has not been designed for mobile. Record this as a design decision if confirmed desktop-only.

**Exports / print:** N/A — no export or print view exists in the allocation feature.

**Help and onboarding:** No dedicated in-service help. The "View current allocation by caseworker" details component on the team lead list is the only contextual aid. No first-use state beyond the seeded data.

**Change control:** Reviewed against prototype as at 2026-06-05. The caseworker breakdown panel moved below the allocation table in commit `c0e09e7`. The `assign.njk` page pattern is noted as broken — see scope decisions.