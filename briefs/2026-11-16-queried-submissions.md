---
title: Queried submissions
status: draft
started: 2026-11-16
area: v4 registration and packaging data
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Queried submissions

## 1. Context and goal

- **Problem and trigger:** How we present queried submissions for packaging data and registration submissions (user, 16 Nov 2026 — saved for later, not yet scoped)
- **Who:** [persona, team, role, nation]
- **User needs:** [IDs from the user needs log (/docs/caseworking/research/regulator-user-needs), current IDs only, e.g. CWM-04]
- **Evidence:** SUB-Q01 in the v4 requirements log (`app/docs/cdp-across-journeys/requirements/cdp-option-2-1-requirements-log.html#submission-history`), with SUB-03, SUB-04, SUB-D01 and REG-04. [More to add. Mark anything without a source **Assumption**.]
- **Outcomes:** [what changes for the user that someone could observe, not the pages we build]
- **Done looks like:** [one or two sentences someone could check]
- **In scope:**
- **Out of scope:** [each with its reason]
- **Constraints:** [regulations and deadlines, v3 or v4, frozen areas, the live service, what must keep working]
- **Data:** [records, fields and statuses; where they come from; which states the mock data must show; how many rows]
- **Decisions already made:** Future design (user, 26 Nov 2026, verbatim): "agree with doc. Same case but updated version. the goal is still to have a record of all submited versions for a case". So a query is answered on the same case, by a re-submission. This changes the 22 Oct 2026 model (every submission is its own row) for future design; the built v4 pages still follow the old model. Source: "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo), which has queried → respond → in-review on one case. Related: `2026-11-26-one-case-with-re-submissions.md`.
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
