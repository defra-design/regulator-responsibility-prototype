---
title: One case with re-submissions
status: draft
started: 2026-11-26
area: v4 registration, packaging data and CSoC [to confirm]
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# One case with re-submissions

## 1. Context and goal

- **Problem and trigger:** Future design: a re-submission belongs to the same case as the original submission, and is not its own row. User, verbatim: "agree with doc. Same case but updated version. the goal is still to have a record of all submited versions for a case" (26 Nov 2026 — saved for later, not yet scoped)
- **Who:** [persona, team, role, nation]
- **User needs:** [IDs from the user needs log (/docs/caseworking/research/regulator-user-needs), current IDs only, e.g. CWM-04]
- **Evidence:** "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo): one case per submission; an amended submission updates the case with a new reference; every version stays on record and each decision is tied to the version it was made against. Related briefs: `2026-11-16-queried-submissions.md`, `2026-11-16-compare-previous-submissions.md`, `2026-11-11-v4-resubmission-tree-rows.md` (done), `2026-11-13-v4-historical-submissions-page.md` (done). [More to add. Mark anything without a source **Assumption**.]
- **Outcomes:** [what changes for the user that someone could observe, not the pages we build]
- **Done looks like:** [one or two sentences someone could check]
- **In scope:**
- **Out of scope:** [each with its reason]
- **Constraints:** Granted and Accepted can be cancelled: "regulations say granted and accepted can be cancelled so this is a regaultion requirement, proposal isnt true" (user, 26 Nov 2026). To confirm with the architect: whether a new submission after a cancellation is the same case or a new one. [Others to add.]
- **Data:** [records, fields and statuses; where they come from; which states the mock data must show; how many rows]
- **Decisions already made:** One case, every submission kept (user, 26 Nov 2026). Registration, packaging data and CSoC are separate cases; H1 packaging links to registration (user, 26 Nov 2026). This changes the 22 Oct 2026 model, and the CLAUDE.md rule "Every submission is its own row in the UI", for future design only: the built v4 pages and that rule are unchanged until the user says so.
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
