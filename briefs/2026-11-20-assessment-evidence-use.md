---
title: Where assessment evidence was used
status: done
started: 2026-11-20
area: /assessments/<feature>
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# Where assessment evidence was used

A small change, with a brief only for its wording.

## 1. Context and goal

- **Problem and trigger:** The user asked, on 20 Nov 2026, whether the evidence on `/assessments/v4-csoc` should be in the two sections, and whether it was used to make the audits. Then: "lets make it clearer how this evidence was used in the other docs".
- **Done looks like:** each evidence doc lists the assessments that cite it, and how many of their findings or scenarios do. A doc that no assessment cites says so.

## 4. Content

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| /assessments/<feature> | Column | Used in | Claude, interim (user, 18 Nov 2026: "you can provide these for now") |
| /assessments/<feature> | Cell, per assessment | [assessment title]: [N] finding / findings / scenario / scenarios | Claude, interim (same) |
| /assessments/<feature> | Cell, when none | Not used by any assessment | Claude, interim (same) |

## 5. Plan

- `app/utils/find-assessments.js`: `usedBy` for each evidence doc. It counts the child's findings or scenarios that cite the doc by file name, title, or an ID from the range the child's `sources` gives for it.
- `app/views/assessment.njk`: the Evidence list becomes a table, Evidence | Used in.
- A test. No prototype page changes.

## 6. Verification

20 Nov 2026.

- `npm test` passed on commit, including a new test: citations are counted by name and by ID range, and a doc nobody cites shows nothing.
- `/assessments/v4-csoc` checked in a screenshot. Requirements log: 5 needs-and-gaps findings and 1 scenario. Current service requirements: 18 findings. Error states audit: not used by any assessment.
- All 8 feature pages load (200). No prototype page changed.
