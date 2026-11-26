---
title: Update v4 to the case management model
status: draft
started: 2026-11-26
area: v4 (registration, packaging data, CSoC, approved people, allocation)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Update v4 to the case management model

## 1. Context and goal

- **Problem and trigger:** (user, 26 Nov 2026, verbatim — saved for later, not yet scoped)
  - lets do 3 with a brief to update the design to reflect the technical solution. most still works form a UI view,  its just the code may need chaanging. all context to brief and we can work througb it in more detail another time
  - ("3" was the option to replace the CLAUDE.md rules with the new model now. Done on 26 Nov 2026: see Decisions already made.)
  - Trigger: the review of v4 against "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo). Open questions for the architect: `app/docs/cdp-across-journeys/requirements/case-management-alignment.md`.
- **Who:** [persona, team, role, nation]
- **User needs:** [IDs from the user needs log (/docs/caseworking/research/regulator-user-needs), current IDs only, e.g. CWM-04]
- **Evidence:** "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo). The four review reports of 26 Nov 2026 (case and task model; allocation and dashboard; notes, decisions and audit; planned work) are summarised below and in the related briefs. [More to add. Mark anything without a source **Assumption**.]
  - What the built v4 does that differs from the model (from the review; check each before scoping):
    - Every submission is its own row with its own status. Packaging re-submissions are separate rows keyed `-R1`, and the newest supersedes (`app/lib/v4/packaging-submissions.js`; `briefs/2026-11-11-v4-resubmission-tree-rows.md`, done).
    - Registration and packaging data are allocated by producer; H1 packaging follows registration (`familyKeyOf` / `familyOwners` in `app/lib/v4/allocation-layer.js`; `app/views/v4/VERSION.md`).
    - On CSoC, a cancellation leads to a new certificate, allocated from Unassigned (`app/views/v4/VERSION.md`).
    - One roster for each nation, no teams; nation is derived in `app/lib/v4/regulator-nation.js`.
    - Pages do not stop a user who opens a case by its address (memory `project-allocation-workload-and-decided-cases`).
  - Related briefs, one for each part: `2026-11-26-one-case-with-re-submissions.md`, `2026-11-16-queried-submissions.md`, `2026-11-16-compare-previous-submissions.md`, `2026-11-19-registration-task-list.md`, `2026-11-16-compliance-checks.md`, `2026-11-19-allocation-by-region.md`, `2026-11-12-regulator-index.md`, `2026-11-26-in-review-status.md`, `2026-11-26-attachments.md`, `2026-11-26-caseworker-notifications.md`, `2026-11-26-withdrawn-by-producer.md`, `2026-11-23-tracking-non-submissions-and-comms.md`, `2026-11-26-auto-approve.md`.
- **Outcomes:** [what changes for the user that someone could observe, not the pages we build]
- **Done looks like:** [one or two sentences someone could check]
- **In scope:** [To scope.] Requirements the user has given so far (26 Nov 2026):
  - A re-submission belongs to the same case as the original submission; every submission stays on record.
  - Assignment is for each case and each task. Registration, packaging data and CSoC are separate cases. H1 packaging links to registration and is assigned automatically to whoever holds the registration case.
  - Roles and teams are set in Entra ID; several teams in a nation.
  - Access to a case outside the user's pool, verbatim: "design it this way in a futrue state when we have lead and caseworker rjles. add to this breif as part of the requirement". So in the future state with lead and caseworker roles, a caseworker sees only the cases in their own pool, as the architect's overview says.
- **Out of scope:** [each with its reason]
- **Constraints:** Granted and Accepted can be cancelled: "regulations say granted and accepted can be cancelled so this is a regaultion requirement, proposal isnt true" (user, 26 Nov 2026). v3 and v4 stay independent; this brief is v4 only. The user expects most of the UI to stay and the code to change. [Others to add.]
- **Data:** [records, fields and statuses; where they come from; which states the mock data must show; how many rows]
- **Decisions already made:** (user, 26 Nov 2026)
  - The rule "Every submission is its own row in the UI" in `CLAUDE.md` and `CLAUDE-REFERENCE.md` was replaced with the one case with re-submissions model on 26 Nov 2026. The built v4 pages do not follow it yet; this brief is the work to bring them in line.
  - Open: whether a re-submission keeps its own status (today it has Pending, Queried, Accepted, Rejected), and whether H1 packaging shows as a task on the registration page or only as a link.
  - Case history stays behind the `a21-previous-submissions` flag. The "notified by email" wording stays. No cross-nation view for senior roles.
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
