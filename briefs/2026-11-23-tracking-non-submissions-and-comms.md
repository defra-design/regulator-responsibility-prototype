---
title: Tracking non-submissions and sending comms
status: draft
started: 2026-11-23
area: [To confirm]
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Tracking non-submissions and sending comms

## 1. Context and goal

- **Problem and trigger:** (user, 23 Nov 2026, verbatim — saved for later, not yet scoped)
  - "how we can present a way for regulators to track non submissions and provide comms when needed"
  - Trigger: v4 no longer shows "Not submitted" (`briefs/2026-11-20-v4-no-not-submitted.md`). A case exists only once something is submitted, so v4 has no place to see who has not submitted, apart from Download report (Excel) for CSoC and the previous years table.
- **Who:** [persona, team, role, nation]
- **User needs:** [IDs from the user needs log (/docs/caseworking/research/regulator-user-needs), current IDs only, e.g. CWM-04]
- **Evidence:** [To add.] Related: `briefs/2026-11-20-v4-no-not-submitted.md` (done), its deferred question Q2, and scenario CSA-S-124 in `app/docs/certificates-of-compliance/audits/_v4-csoc-allocation-scenarios.json`. The v4 code for "Not submitted" is kept behind `SHOW_NOT_SUBMITTED`.
- **Outcomes:** [what changes for the user that someone could observe, not the pages we build]
- **Done looks like:** [one or two sentences someone could check]
- **In scope:**
- **Out of scope:** [each with its reason]
- **Constraints:** [regulations and deadlines, v3 or v4, frozen areas, the live service, what must keep working]
- **Data:** [records, fields and statuses; where they come from; which states the mock data must show; how many rows]
- **Decisions already made:** Non-submissions are a separate future case type that does not start from a submission; the v4 "no Not submitted" decision holds for submission cases (user selected, 26 Nov 2026). The "notified by email" confirmation wording stays as it is (user selected, 26 Nov 2026). Source: "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo), which puts late, missing and never-made submissions in a separate future "compliance intelligence" domain that raises them as cases, and puts outbound comms in a future notifications domain.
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
