---
created: 2026-03-10T11:07:19.796Z
title: Add Certificate of Compliance review workflow
area: ui
files: []
---

## Problem

The prototype has no way to represent Certificate of Compliance (CoC) tasks. In the real service, producers upload verification data as part of their compliance obligations. This upload should trigger a task for regulator staff to review and approve the data. Currently there is no workflow, data model, or UI for this.

This should be a **new milestone** — it introduces a new submission type, a new task category, and a review/approval workflow that cuts across the existing dashboard, task allocation, and organisation views.

## Solution

New milestone covering:
1. **Data model** — Add CoC submission type to `submissions.json` with verification data fields, upload metadata, and approval status
2. **Producer upload flow** — Pages for producers to upload verification data (or simulate upload in prototype)
3. **Task creation** — CoC submissions generate review tasks visible on the regulator dashboard
4. **Review workflow** — Regulator can view uploaded data, flag issues, approve or reject with reasons
5. **Dashboard integration** — CoC tasks appear in existing task lists, filterable by type, with appropriate status tags
6. **Organisation view** — CoC history visible on the organisation detail page

Key considerations:
- How CoC tasks interact with existing allocation model (team assignment, self-assign)
- Status lifecycle: Uploaded → Under review → Approved / Rejected → Resubmitted
- Whether CoC tasks need a different review UI compared to registration/packaging data tasks
