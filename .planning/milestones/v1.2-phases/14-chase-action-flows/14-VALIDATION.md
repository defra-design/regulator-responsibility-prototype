---
phase: 14
slug: chase-action-flows
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-16
---

# Phase 14 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual testing (GOV.UK Prototype Kit) |
| **Config file** | none |
| **Quick run command** | `npm run dev` + manual browser testing |
| **Full suite command** | Manual walkthrough of all chase flows |
| **Estimated runtime** | ~5 minutes (full manual walkthrough) |

---

## Sampling Rate

- **After every task commit:** Run `npm run dev` and manually verify the modified flow
- **After every plan wave:** Full manual walkthrough of single chase, bulk chase, undo, filter tabs, and org page history
- **Before `/gsd:verify-work`:** All three success criteria verified manually
- **Max feedback latency:** ~30 seconds (page load)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 14-01-01 | 01 | 1 | PRN-TASK-01 | manual-only | Navigate to PRN org, click Chase, fill form, verify banner and undo | N/A | ⬜ pending |
| 14-02-01 | 02 | 2 | PRN-TASK-02 | manual-only | Dashboard, select checkboxes, click Chase selected, verify flow | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Existing infrastructure covers all phase requirements.* No test framework to set up for a prototype project.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Single chase flow with undo | PRN-TASK-01 | GOV.UK Prototype Kit has no test framework — visual/interactive prototype | Click Chase on org page -> fill reason + message -> submit -> verify success banner -> click undo -> verify reversal |
| Bulk chase flow | PRN-TASK-02 | GOV.UK Prototype Kit has no test framework — visual/interactive prototype | Select multiple orgs via checkboxes -> click Chase selected -> review page -> fill reason + message -> submit -> verify banner |
| Chased status visual indicator | PRN-TASK-01 | Visual verification required | After chasing, verify "Chased" tag appears alongside RAG tag on dashboard and org page |
| Filter tabs | PRN-TASK-02 | Interactive UI verification | Click All / Not chased / Chased tabs, verify correct filtering of dashboard rows |

---

## Validation Sign-Off

- [x] All tasks have manual verification instructions
- [x] Sampling continuity: manual check after every task commit
- [x] Wave 0 covers all MISSING references (none needed)
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
