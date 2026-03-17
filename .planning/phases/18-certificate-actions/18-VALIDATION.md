---
phase: 18
slug: certificate-actions
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-17
---

# Phase 18 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual browser testing (GOV.UK Prototype Kit) |
| **Config file** | none — prototype has no test framework |
| **Quick run command** | `npm run dev` + browser check |
| **Full suite command** | `npm run dev` + manual walkthrough |
| **Estimated runtime** | ~30 seconds per flow |

---

## Sampling Rate

- **After every task commit:** Run `npm run dev` and verify affected page renders
- **After every plan wave:** Walk through all three action flows end-to-end
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 18-01-01 | 01 | 1 | COC-ACT-01 | manual | `npm run dev` → approve flow | N/A | ⬜ pending |
| 18-01-02 | 01 | 1 | COC-ACT-05, COC-ACT-06 | manual | `npm run dev` → session override | N/A | ⬜ pending |
| 18-02-01 | 02 | 1 | COC-ACT-02 | manual | `npm run dev` → query flow | N/A | ⬜ pending |
| 18-02-02 | 02 | 1 | COC-ACT-03 | manual | `npm run dev` → cancel flow | N/A | ⬜ pending |
| 18-02-03 | 02 | 1 | COC-ACT-07 | manual | `npm run dev` → reason display | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. GOV.UK Prototype Kit has no test framework — all verification is manual browser testing.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Approve flow with banner | COC-ACT-01 | Prototype — no automated tests | Click Approve on detail page → confirm page → check banner displays on redirect |
| Query with materials | COC-ACT-02 | Prototype — no automated tests | Click Query → verify not-met materials pre-selected → add reason → submit → check banner and details section |
| Cancel with re-submission | COC-ACT-03 | Prototype — no automated tests | Click Cancel → add reason → select re-submission → submit → check banner, details section, and re-submission tag |
| Auto-approve sorting | COC-ACT-04 | Already complete in Phase 16 | Verify met certificates appear first on review tab |
| Status on list page | COC-ACT-06 | Prototype — no automated tests | After action, navigate to list → check certificate appears in Completed tab with correct status tag |
| Reason display | COC-ACT-07 | Prototype — no automated tests | View queried/cancelled certificate detail → verify reason section appears with stored text |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
