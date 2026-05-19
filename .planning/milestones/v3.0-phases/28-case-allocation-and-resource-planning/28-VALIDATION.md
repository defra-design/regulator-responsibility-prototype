---
phase: 28
slug: case-allocation-and-resource-planning
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-01
---

# Phase 28 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | GOV.UK Prototype Kit (manual browser testing) |
| **Config file** | none — prototype, no automated test framework |
| **Quick run command** | `npm run dev` + browser verification |
| **Full suite command** | Manual walkthrough of allocation flows |
| **Estimated runtime** | ~60 seconds per flow |

---

## Sampling Rate

- **After every task commit:** Run `npm run dev` + verify changed pages render
- **After every plan wave:** Full manual walkthrough of allocation flows
- **Before `/gsd:verify-work`:** All flows must render correctly
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 28-01-01 | 01 | 1 | D-14 | manual | `npm run dev` + check m3 routes | ❌ W0 | ⬜ pending |
| 28-01-02 | 01 | 1 | D-04 | manual | `npm run dev` + check allocation pages | ❌ W0 | ⬜ pending |
| 28-02-01 | 02 | 2 | D-10 | manual | `npm run dev` + check overview page | ❌ W0 | ⬜ pending |
| 28-02-02 | 02 | 2 | D-11 | manual | `npm run dev` + check my certs filter | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- Existing infrastructure covers all phase requirements (prototype uses manual browser testing)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Bulk allocation distributes certs correctly | D-04, D-06 | UI prototype — no test framework | Set caseworker numbers, submit, verify certs distributed to correct caseworkers |
| Ad-hoc assignment via multi-select | D-04 | UI prototype — no test framework | Select certs with checkboxes, assign to caseworker, verify assignment |
| Team lead overview shows correct counts | D-10 | UI prototype — no test framework | Compare overview counts against cert list data |
| My certs filter shows only allocated certs | D-11 | UI prototype — no test framework | Switch to caseworker view, verify only assigned certs shown |
| Assigned-to visible on list and detail | D-13 | UI prototype — no test framework | Check table column and detail page show caseworker name |

---

## Validation Sign-Off

- [ ] All tasks have manual verify instructions
- [ ] Sampling continuity: manual check after each task
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
