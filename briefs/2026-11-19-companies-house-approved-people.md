---
title: Companies House and approved people
status: done
started: 2026-11-19
area: v4 approved people
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Companies House and approved people

Superseded by `briefs/2026-12-03-approved-people-companies-house-verification.md` (user, 3 Dec 2026). Closed without a build.

## 1. Context and goal

- **Problem and trigger:** Opportunity area 1 of 3 (user notes, 19 Nov 2026, verbatim — saved for later, not yet scoped)
  - Companies house integration with approved people
  - Auto approve
  - Check information
  - Delegate people different
  - Organise by auto approve
  - Ones to check
  - Companies house look up
- **Who:** [persona, team, role, nation]
- **User needs:** [IDs from the user needs log (/docs/caseworking/research/regulator-user-needs), current IDs only, e.g. CWM-04]
- **Evidence:** [To add.] Related: project rule on automated decisions, `app/docs/shared/guidance/ai-playbook.md`.
- **Outcomes:** [what changes for the user that someone could observe, not the pages we build]
- **Done looks like:** [one or two sentences someone could check]
- **In scope:**
- **Out of scope:** [each with its reason]
- **Constraints:** From CLAUDE.md, "Auto approve" needs a decision here: a decision with legal effect stays with a human; automated output is shown as a finding to check, with its reason. [Others to add.]
- **Data:** [records, fields and statuses; where they come from; which states the mock data must show; how many rows]
- **Decisions already made:** Companies House checks run in the system, inline (user, earlier decision in memory `feedback-integrated-api-checks`). "Auto approve" is the future concept in `2026-11-26-auto-approve.md` and "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo) (user, 26 Nov 2026).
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
