---
phase: 26
slug: coc-dashboard-progress-overview-with-half-doughnut-charts
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-27
---

# Phase 26 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual browser verification (GOV.UK Prototype Kit) |
| **Config file** | none — prototype has no test framework |
| **Quick run command** | `npm run dev` + visual inspection |
| **Full suite command** | `npm run dev` + visual inspection of all variants |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm run dev` + visually verify changed page
- **After every plan wave:** Check all variant pages render correctly
- **Before `/gsd:verify-work`:** Full visual inspection of both variants
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 26-01-01 | 01 | 1 | D-04, D-06 | manual | `npm run dev` → check CSS renders | N/A | ⬜ pending |
| 26-01-02 | 01 | 1 | D-07, D-10 | manual | `npm run dev` → check counts | N/A | ⬜ pending |
| 26-02-01 | 02 | 1 | D-12, D-13 | manual | `npm run dev` → check both variants | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. This is a GOV.UK Prototype Kit project — validation is visual/manual browser inspection rather than automated test suites.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Half-doughnut arc renders correctly | D-04 | CSS visual rendering | Load certificates page, verify semicircle arc with conic-gradient |
| Percentage and counts display inside/below arc | D-05 | Typography layout | Verify bold percentage inside arc, "X of Y" below |
| Colours match GOV.UK tag colours | D-06 | Visual colour match | Compare chart colours to tab tag colours |
| All 4 charts show correct counts | D-07, D-10 | Data accuracy | Verify counts match tab counts |
| Big-stats variant renders large numbers | D-12 | Visual design | Load stats variant, verify bold oversized numbers |
| 2x2 grid layout on grey panel | D-02, D-03 | Layout verification | Verify grid alignment and panel background |

---

## Validation Sign-Off

- [ ] All tasks have manual verification steps
- [ ] Sampling continuity: visual check after every task
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
