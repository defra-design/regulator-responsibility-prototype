---
created: 2026-03-17T08:30:27.228Z
title: Add organisation comments and progress tracking for CoC workflow
area: ui
files:
  - app/routes/v2/notes.js
  - app/views/v2/notes/
  - app/views/v2/organisation.njk
  - app/views/v2/includes/org-notes.njk
---

## Problem

Regulators reviewing Certificates of Compliance need to track progress on each organisation — recording conversations, decisions, follow-up actions, and internal observations over the compliance cycle. The existing v2 notes feature (`app/routes/v2/notes.js`) provides a basic add-note flow with subject/body fields and session storage, but it needs to be evaluated and potentially extended for the CoC context where notes serve as an audit trail of regulator-organisation interactions during the annual certification process.

Key gaps to assess:
- Whether the current notes model (subject, body, author, date) captures enough context for CoC tracking (e.g., linked to specific obligations, tagged by type like "phone call", "query raised", "decision")
- Whether notes need categorisation (e.g., progress update, conversation record, internal decision)
- How notes integrate into the CoC review workflow on the organisation page
- Whether the timeline/history view is sufficient for regulators to understand the full picture at a glance

## Solution

Extend or redesign the existing notes feature for the CoC milestone:
1. Review current notes implementation and decide what to keep/change
2. Consider adding note types or categories relevant to CoC (conversation, query, decision, reminder sent)
3. Ensure notes display as a timeline on the organisation page within the CoC context
4. Consider linking notes to specific obligations or submissions where relevant
5. Build on existing session storage pattern but consider whether notes.json seed data is needed for realistic prototyping
