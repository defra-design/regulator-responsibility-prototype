---
created: 2026-03-11T10:53:23.681Z
title: Explore task list pattern for organisation page actions
area: ui
files:
  - app/views/v2/organisation.njk
  - app/routes/v2/organisation.js
---

## Problem

The organisation page currently shows information about an organisation but doesn't provide a clear, consolidated view of everything that needs actioning. Caseworkers need to quickly see what outstanding work exists for an organisation across multiple domains.

Items that need surfacing as actionable tasks:
- **Approved person** — review/verification status
- **Registration submissions** — pending review, awaiting info, etc.
- **Packaging data submissions** — pending review, data quality checks
- **PRN obligations** — obligation tracking, compliance status
- **Certificates of Compliance** — review workflow, issuance

A `govukTaskList` pattern (or similar) could provide a structured checklist showing each area with its current status (e.g., "Not started", "In progress", "Completed"), giving caseworkers a single view of what needs doing for that organisation.

## Solution

Explore using the `govukTaskList` component on the organisation page. Consider:
- Where it sits in the page layout (e.g., prominent section at top, or a dedicated tab)
- How task statuses are derived from submission/obligation data
- Whether tasks are static categories or dynamically generated from actual pending items
- How it interacts with existing sub-navigation tabs
- Could also explore a simpler approach using summary list or tag-based status rows
