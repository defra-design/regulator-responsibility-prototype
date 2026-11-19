---
title: Why an assessment is clear
status: building
started: 2026-11-19
area: /assessments/<feature>
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# Why an assessment is clear

A small change, with a brief only for its wording.

## 1. Context and goal

- **Problem and trigger:** The user said, on 19 Nov 2026: "Once an assessment is clear, we should show a summary of why its clear on here http://localhost:3000/assessments/v4-csoc".
- **Done looks like:** when Doing the right thing or Built the right way is clear, the feature page lists each of that section's assessments, when it was assessed, and its items counted by pill.

## 4. Content

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| /assessments/<feature> | H2 and table caption | Why it's clear | User, 19 Nov 2026 ("a summary of why its clear") |
| /assessments/<feature> | Columns | Section / Assessment / Assessed / Result | Section and Assessment: existing, `app/views/assessment.njk`. Assessed and Result: Claude, interim (user, 18 Nov 2026: "you can provide these for now") |

## 5. Plan

- `app/utils/find-assessments.js`: each child's items counted by pill (`counts`).
- `app/views/assessment.njk`: the "Why it's clear" table, above What needs looking at, only for a clear section.
- A test for the counts. No prototype page changes.

## 6. Verification

Filled in during the Verify step.
