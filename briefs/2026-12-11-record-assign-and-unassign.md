---
title: Record assign and unassign on every v4 section
status: draft
started: 2026-12-11
area: v4 allocation on registration, packaging data and approved people
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Record assign and unassign on every v4 section

## 1. Context and goal

- **Problem and trigger:** Certificates record each assign, unassign and decision with who, date and time. Registration, packaging data and approved people record decisions only. Found again in the v4 allocation assessment, 10 December 2026, by clicking through each section (CA-14, Partial). In triage the user chose "Agree a fix now" (11 December 2026): record assign and unassign on the other three sections like certificates.
- **Who:** In the first release, every regulator in their own nation (all users).
- **User needs:** CWM-24, "to see an audit trail of actions and comments" so that "I take the case history in to consideration in future decisions".
- **Evidence:** CA-14: "Every assignment, unassignment and decision is recorded with the date and time, the user, their role and their regulator, so case allocation activity can be reported on across EA, NRW, SEPA and NIEA" (`app/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements.html`). Assessment: `/assessments/v4-allocation`.
- **Outcomes:** A regulator who opens a registration, packaging data submission or approved people application can see who assigned or unassigned it, to whom, and when.
- **Done looks like:** Assign, Assign to me, bulk assign and Unassign, from the list or the details page, each add one row to the case's history on the three sections, as on certificates. CA-14's assign and unassign part is Met in every section.
- **In scope:** Registration, packaging data and approved people in v4: the list's buttons, bulk assign, and the Assigned to row's links on details pages.
- **Out of scope:** v3 (independent of v4). Certificates (already recorded). A report on allocation activity across regulators (CA-14's purpose, not asked for here).
- **Constraints:** v4 only. `app/routes/v4/cdp-migration.js` has another session's uncommitted transfer work (11 December 2026): do not build until it is committed.
- **Data:** Session only, as on certificates. No mock data changes. Assigned by, assigned to, date and time.
- **Decisions already made:**
  - Fix CA-14 on the three sections, like certificates (user, 11 December 2026).
  - **To reconcile:** on 22 October 2026 registration left assignment out of its history on purpose: "the team wants the CSoC principle: record actions, not the name of whoever holds a case that nobody has acted on yet" (commit `656537ae`; the comment above `registrationActivity` in `cdp-migration.js` says "Assignment is not an action, so it is left out"). Certificates do show assigns. See question 1.
- **Assumptions:**
  - On registration and packaging data the history shows only with the "Showing previous submissions on the current submission" feature flag on, as it does today and as certificates do. **Assumption**
  - Cases that the sample data starts with someone holding get no made-up assign event. **Assumption**

**Clarity:** not scored yet: questions 1 to 3 below come first.

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | | | |

**Gotchas:**

**Questions for the team:** [each answered, or marked deferred by the user, before the brief is agreed]

1. Show assign and unassign in the history people see, which replaces the 22 October choice?
2. Assigning one registration also moves the producer's other open registrations and its January to June packaging data. Does each case that moves get its own event, or only the one that was clicked?
3. CA-14 also asks for the user's role and regulator. Record them now, or leave that part open?

## 3. Approach

- **Existing component or pattern to reuse:** the allocation layer already calls `onAllocate` on every assign and unassign (`app/lib/v4/allocation-layer.js:739`, `:1068`, `:1078`); only certificates pass it. The shared history table already draws an assigned event (`app/views/v4/includes/allocation/activity.njk`).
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
