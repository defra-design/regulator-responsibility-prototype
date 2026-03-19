---
phase: 17
slug: certificate-detail-page
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-17
---

# Phase 17 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual browser verification (GOV.UK Prototype Kit) |
| **Config file** | none — prototype has no test framework |
| **Quick run command** | `npm run dev` + browser check |
| **Full suite command** | `npm run dev` + browser check all routes |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm run dev` + verify page renders
- **After every plan wave:** Check all detail page sections render correctly
- **Before `/gsd:verify-work`:** Full page walkthrough must pass
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 17-01-01 | 01 | 1 | COC-DET-05 | manual | `curl localhost:3000/v3/certificates-of-compliance/certificate-details?orgId=CS-001` | ❌ W0 | ⬜ pending |
| 17-01-02 | 01 | 1 | COC-DET-01 | manual | Browser: check material table renders 6 rows | ❌ W0 | ⬜ pending |
| 17-01-03 | 01 | 1 | COC-DET-06 | manual | Browser: check auto-approve tag on eligible org | ❌ W0 | ⬜ pending |
| 17-02-01 | 02 | 1 | COC-DET-02 | manual | Browser: check signer section + CH validation | ❌ W0 | ⬜ pending |
| 17-02-02 | 02 | 1 | COC-DET-03, COC-DET-04 | manual | Browser: check compliance history table | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Existing infrastructure covers all phase requirements. GOV.UK Prototype Kit serves pages directly — verification is browser-based.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Material table shows 6 rows with obligation/acquired/shortfall/status | COC-DET-01 | UI rendering in browser | Navigate to certificate-details?orgId=CS-001, count table rows, verify shortfall column |
| CH validation states render correctly | COC-DET-02 | Requires CH API mock state | Check signer section shows validation include with correct state |
| History table shows previous years | COC-DET-03, COC-DET-04 | UI rendering in browser | Check compliance history section for org with history records |
| Auto-approve indicator visible | COC-DET-06 | UI rendering in browser | Navigate to org where all materials are met, verify tag present |
| Signer differs from approved person flag | COC-DET-02 | Cross-data comparison | Navigate to org where signer differs from registration approved person |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
