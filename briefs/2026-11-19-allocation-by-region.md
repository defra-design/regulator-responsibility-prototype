---
title: Allocation by region
status: draft
started: 2026-11-19
area: v4 allocation
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Allocation by region

## 1. Context and goal

- **Problem and trigger:** (user notes, 19 Nov 2026, verbatim — saved for later, not yet scoped)
  - Write a brief for allocation by region
  - For long list of people to allocate, can we do dropdown with search or just search?
  - H1 to be allocated along with Reg
  - Lets try and do this within registration. Can we just include a tasklist? (Registration, Fees, Packaging) — the task list itself is in `2026-11-19-registration-task-list.md`
  - (user note, 26 Nov 2026, verbatim) allocation by region - regional teams get submissions based on their area and they then allocate out to the team that works this. This would rquire roles being set in the service to udnerstand who is in which region. but need to explore how esle we can achieve this attribution
- **Who:** [persona, team, role, nation]
- **User needs:** [IDs from the user needs log (/docs/caseworking/research/regulator-user-needs), current IDs only, e.g. CWM-04]
- **Evidence:** [To add.] Related briefs: `2026-11-17-v4-people-picker.md` (done: A-Z, 90 people and a search), `2026-11-19-registration-task-list.md`. Agreed requirements CA-01 to CA-14 (13 Nov 2026).
- **Outcomes:** [what changes for the user that someone could observe, not the pages we build]
- **Done looks like:** [one or two sentences someone could check]
- **In scope:**
- **Out of scope:** [each with its reason]
- **Constraints:** [regulations and deadlines, v3 or v4, frozen areas, the live service, what must keep working]
- **Data:** [records, fields and statuses; where they come from; which states the mock data must show; how many rows]
- **Decisions already made:** Regulators allocate only within their own nation; v4 allocates by producer, packaging H1 follows registration and H2 is separate (earlier decisions in memory `project-v4-regulator-nation-pools`, `project-v4-producer-level-allocation`). To confirm: how "region" relates to nation.
  - Future design (user, 26 Nov 2026, verbatim): roles and teams "should be set in entra ID"; "correct assignment is per case and task"; "all seprate but h1 packagaing data should be linked to registration and assigned autimaclly to whoever was assigned to the reg case". This replaces producer-level allocation for future design; the built v4 pages still allocate by producer. Whether basic users assign themselves work is an "open quesiton about future option".
  - Source: "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo). Its pools are agency + team + case type, with several teams in an agency and team membership held in Entra ID. It has no "region".
  - Teams (user selected "Teams only", 26 Nov 2026): design for several teams in a nation; no cross-nation view for senior roles. Open questions for the architect: `app/docs/cdp-across-journeys/requirements/case-management-alignment.md` (Q2, Q7).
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
