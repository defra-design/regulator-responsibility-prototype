---
title: Comparing previous submissions
status: draft
started: 2026-11-16
area: [To confirm]
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Comparing previous submissions

## 1. Context and goal

- **Problem and trigger:** comparing previous submissions so that you can identify variances on the current submission (user, 16 Nov 2026 — saved for later, not yet scoped)
  - Added, opportunity area 3 of 3, "DR data comparison tool" (user notes, 19 Nov 2026, verbatim — saved for later, not yet scoped):
    - Look at this tool, paste some data in and how it works
    - Add inton Claude for analysis for how it works
    - Create a design brief for how this can go into the service
- **Who:** [persona, team, role, nation]
- **User needs:** [IDs from the user needs log (/docs/caseworking/research/regulator-user-needs), current IDs only, e.g. CWM-04]
- **Evidence:** [To add: the DR data comparison tool itself.] Related: earlier exploration in `app/views/v3/caseworking/data-comparison/`.
- **Outcomes:** [what changes for the user that someone could observe, not the pages we build]
- **Done looks like:** [one or two sentences someone could check]
- **In scope:**
- **Out of scope:** [each with its reason]
- **Constraints:** [regulations and deadlines, v3 or v4, frozen areas, the live service, what must keep working]
- **Data:** [records, fields and statuses; where they come from; which states the mock data must show; how many rows]
- **Decisions already made:** Comparing a re-submission with the earlier submissions on its case is in future design scope (user selected "Compare versions", 26 Nov 2026). Re-submissions sit on one case (`2026-11-26-one-case-with-re-submissions.md`). "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo) says every version stays fetchable and a diff can be shown to the caseworker. It covers the submissions of one case only; comparing year on year is not in that doc.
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
