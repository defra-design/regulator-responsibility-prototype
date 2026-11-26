---
title: Re-structure how we present registration
status: draft
started: 2026-11-19
area: v4 registration and packaging data
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Re-structure how we present registration

## 1. Context and goal

- **Problem and trigger:** (user notes, 19 Nov 2026, verbatim — saved for later, not yet scoped)
  - Task list: Registration, Reg fee, Packaging file H1
  - Packagaing data only includes H2 packaging then
  - Also re-submissions?
  - Could become confusing as re-submission isnt tied to registration? Or is it?
  - From the allocation notes: H1 to be allocated along with Reg. Lets try and do this within registration. Can we just include a tasklist? (Registration, Fees, Packaging)
- **Who:** [persona, team, role, nation]
- **User needs:** [IDs from the user needs log (/docs/caseworking/research/regulator-user-needs), current IDs only, e.g. CWM-04]
- **Evidence:** [To add.] Related briefs: `2026-11-19-allocation-by-region.md`, `2026-11-16-queried-submissions.md`.
- **Outcomes:** [what changes for the user that someone could observe, not the pages we build]
- **Done looks like:** [one or two sentences someone could check]
- **In scope:**
- **Out of scope:** [each with its reason]
- **Constraints:** [regulations and deadlines, v3 or v4, frozen areas, the live service, what must keep working]
- **Data:** [records, fields and statuses; where they come from; which states the mock data must show; how many rows]
- **Decisions already made:** Original and re-submission stay separate; every submission is its own row (user, 22 Oct 2026, memory `project-resubmission-follows-decision`). v4 packaging is its own process (memory `project-v4-packaging-separate-process`). This brief may reopen both: confirm.
  - Reopened for future design (user, 26 Nov 2026, verbatim): "agree with doc. Same case but updated version. the goal is still to have a record of all submited versions for a case"; "correct assignment is per case and task. registration is a task, packaging is a task. csoc is a task. we should do regi and packaging as linked cases yes"; "all seprate but h1 packagaing data should be linked to registration and assigned autimaclly to whoever was assigned to the reg case". Source: "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo), where a case has required tasks, each with its own state and assignee, and the case cannot be decided until they are done.
  - Open (user, 26 Nov 2026, verbatim: "not sure it could be 1 or 2, open for exploration in future versions"): H1 packaging is its own case either way. Option 1: the registration page lists it as a task that links to that case and shows its status. Option 2: the registration page only links to it. Open questions for the architect: `app/docs/cdp-across-journeys/requirements/case-management-alignment.md` (Q2).
- **Assumptions:**

**Clarity:** [final scorecard from the brief skill's clarity gate: Goal and outcomes, Users and evidence, Scope, Data and rules, Done]

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | | | |

**Gotchas:**

**Questions for the team:** [each answered, or marked deferred by the user, before the brief is agreed]

## 3. Approach

- **Existing component or pattern to reuse:**
- **Reuse across journeys or keep isolated:**

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | | | |
| B | | | |

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| | [H1, label, hint, button, error, column…] | | [Existing: file:line · User, date · Placeholder] |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| | |

**Content designer check:** [consistency findings for the user to decide]

## 5. Plan

- **Pages and files that change:**
- **Must not change:**
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare:
  - Pages to open:
  - Scenarios to walk:

## 6. Verification

Filled in during the Verify step.

- `npm test`:
- Copy check:
- Snapshot compare (pages changed vs expected):
- Scenarios walked:
- Commit:
