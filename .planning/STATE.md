---
gsd_state_version: 1.0
milestone: v3.0
milestone_name: CoC MVP
status: Awaiting next milestone
stopped_at: Completed quick task 260409-f0a
last_updated: "2026-05-19T11:24:06.729Z"
last_activity: 2026-05-19 — Milestone v3.0 completed and archived
progress:
  total_phases: 5
  completed_phases: 3
  total_plans: 7
  completed_plans: 7
  percent: 100
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-19)

**Core value:** Regulators can see everything they need to do, in priority order, and complete tasks with fewer clicks
**Current focus:** Phase 27 — bulk-email-notifications-for-producers

## Current Position

Phase: Milestone v3.0 complete
Plan: —
Status: Awaiting next milestone
Last activity: 2026-05-19 — Milestone v3.0 completed and archived

## Performance Metrics

**Velocity (v1.0):**

- Total plans completed: 13
- Average duration: 2.7min
- Total execution time: 0.55 hours

**v1.1 Execution:**

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 07 | 01 | 3min | 2 | 5 |
| 07 | 02 | 1min | 2 | 1 |
| 10 | 01 | 2min | 2 | 2 |
| 08 | 00 | 2min | 1 | 1 |
| 08 | 01 | 2min | 2 | 1 |
| 09 | 01 | 3min | 2 | 2 |
| 09 | 02 | 4min | 2 | 2 |

**v1.2 Execution:**

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 11 | 01 | 2min | 2 | 2 |
| 11 | 02 | 3min | 2 | 2 |
| 12 | 01 | 2min | 2 | 2 |
| 12 | 02 | 2min | 2 | 2 |
| 12 | 03 | 2min | 2 | 2 |
| 13 | 01 | 3min | 2 | 2 |
| 13 | 02 | 2min | 2 | 3 |
| 14 | 01 | 3min | 2 | 5 |
| 14 | 02 | 3min | 2 | 4 |

**v2.0 Execution:**

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 15 | 01 | 2min | 1 | 1 |
| 15 | 02 | 2min | 1 | 2 |
| 16 | 01 | 3min | 2 | 4 |
| 16 | 02 | 3min | 2 | 4 |
| 17 | 01 | 3min | 2 | 2 |
| 17 | 02 | 5min | 2 | 4 |
| 18 | 01 | 3min | 2 | 2 |
| 18 | 02 | 2min | 2 | 3 |
| 19 | 01 | 3min | 2 | 5 |
| 19 | 02 | 4min | 2 | 5 |
| 20 | 01 | 2min | 2 | 2 |
| 20 | 02 | 1min | 2 | 3 |
| 21 | 01 | 4min | 2 | 8 |
| 21 | 02 | 3min | 2 | 5 |
| 21 | 03 | 2min | 1 | 1 |
| Phase 23 P02 | 3min | 2 tasks | 2 files |
| Phase 24 P01 | 4min | 2 tasks | 3 files |
| Phase 24 P02 | 1min | 1 tasks | 1 files |
| Phase 26 P02 | 2min | 2 tasks | 3 files |
| Phase 27 P01 | 2min | 2 tasks | 6 files |
| Phase 27 P02 | 1min | 1 tasks | 4 files |
| Phase 28 P03 | 15min | 2 tasks | 3 files |

## Accumulated Context

### Decisions

See PROJECT.md Key Decisions table for full log.
v2.0 decisions archived to `.planning/milestones/v2.0-ROADMAP.md`.

- [Phase 23]: Removed h2 from materials include so parent template controls all section headings consistently
- [Phase 24]: Cancel sets reviewStatus to Pending (not Cancelled) to simulate resubmission per D-09
- [Phase 24]: Used Nunjucks push pattern for dynamic summary list rows to support conditional resubmission and audit trail rows
- [Phase 26]: Extracted getCertificatesRenderData helper to share data logic across 3 route handlers
- [Phase 27]: Duplicated enrichCertificates into m2-notifications.js for self-containment
- [Phase 27]: Contacted tag uses govuk-tag--blue and placed after resubmission tag for co-display
- [Phase 28]: Reused MVP accept/cancel action routes for prototype simplicity

### Roadmap Evolution

- v1.0: 7 phases (1-6, 10) — shipped 2026-02-25
- v1.1: 3 phases (7-9) — shipped 2026-03-01
- v1.2: 4 phases (11-14) — shipped 2026-03-16
- v2.0: 7 phases (15-21) — shipped 2026-03-19

- Phase 27 added: Bulk email notifications for producers
- Phase 28 added: Case allocation and resource planning

### Blockers/Concerns

None

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 260320-irb | Remove query concept from v3 CoC - tags, email workflow, activity log, action pages | 2026-03-20 | 5e60d35 | [260320-irb-remove-query-concept-from-v3-coc-tags-em](./quick/260320-irb-remove-query-concept-from-v3-coc-tags-em/) |
| 260324-ntq | Post-deadline time machine toggle — deadline banner, conditional actions, CSV export | 2026-03-24 | ce84ad9 | [260324-ntq-post-deadline-time-machine-toggle-past-3](./quick/260324-ntq-post-deadline-time-machine-toggle-past-3/) |
| 260324-v0x | Move ~277 not-submitted certs to awaiting review on advance-deadline | 2026-03-24 | 808d223 | [260324-v0x-move-most-not-submitted-items-to-awaitin](./quick/260324-v0x-move-most-not-submitted-items-to-awaitin/) |
| 260402-tmc | Build 3 copy/download variants for submissions table — per-row copy, multi-select CSV, multi-select clipboard | 2026-04-02 | 20f1310 | [260402-tmc-build-3-copy-download-variants-for-submi](./quick/260402-tmc-build-3-copy-download-variants-for-submi/) |
| 260409-f0a | Add producer organisation view interstitial with search, details, and 7-year compliance history | 2026-04-09 | 80a3a2f | [260409-f0a-add-producer-organisation-view-interstit](./quick/260409-f0a-add-producer-organisation-view-interstit/) |

## Session Continuity

Last session: 2026-04-09T09:58:00Z
Stopped at: Completed quick task 260409-f0a
Resume file: None

## Operator Next Steps

- Start the next milestone with /gsd-new-milestone
