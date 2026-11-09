---
title: [Title]
status: draft
started: YYYY-MM-DD
area: [version and folder, e.g. v4 allocation]
---

<!-- status: draft → agreed → building → done. The copy check reads every brief that is not done. -->

# [Title]

## 1. Context and goal

- **Problem:**
- **Who:** [persona, team, role]
- **User needs:** [IDs from /docs/caseworking/research/regulator-user-needs, e.g. CWM-04]
- **Evidence:** [links to the research, requirement, regulation or team decision behind this. Mark anything without a source **Assumption**.]
- **Done looks like:** [one or two sentences someone could check]

## 2. Scenarios

Include empty, error and permission states. Each row becomes a check in step 7.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | | | |

## 3. Approach

- **Existing component or pattern to reuse:**
- **Reuse across journeys or keep isolated:**

| Option | What it means | Chosen |
|---|---|---|
| A | | |
| B | | |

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
- **Proof:** `npm test` · snapshot compare (expected pages: …) · pages to open · scenarios to walk

## 6. Verification

Filled in at the end.

- `npm test`:
- Copy check:
- Snapshot compare (pages changed vs expected):
- Scenarios walked:
- Commit:
