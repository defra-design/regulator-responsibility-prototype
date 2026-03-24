---
phase: 24
slug: accept-and-cancel-actions
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-24
---

# Phase 24 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node.js `require()` smoke test + grep verification |
| **Config file** | none — GOV.UK Prototype Kit, no test runner |
| **Quick run command** | `node -e "require('./app/routes/v3/mvp-coc.js')"` |
| **Full suite command** | `node -e "require('./app/routes/v3/mvp-coc.js'); console.log('OK')"` |
| **Estimated runtime** | ~1 second |

---

## Sampling Rate

- **After every task commit:** Run `node -e "require('./app/routes/v3/mvp-coc.js')"`
- **After every plan wave:** Run full suite + grep acceptance criteria
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 2 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 24-01-01 | 01 | 1 | ACTION-01,02,03,04,05,06,REG-02 | smoke+grep | `node -e "require('./app/routes/v3/mvp-coc.js')"` | ✅ | ⬜ pending |
| 24-01-02 | 01 | 1 | ACTION-01,08 | grep | `grep -c 'accept-certificate' app/views/v3/mvp/coc/accept-certificate.njk` | ❌ W0 | ⬜ pending |
| 24-02-01 | 02 | 2 | ACTION-03,04,05,06 | grep | `grep -c 'cancel-reason' app/views/v3/mvp/coc/cancel-certificate.njk` | ❌ W0 | ⬜ pending |
| 24-02-02 | 02 | 2 | ACTION-01,02 | grep | `grep -c 'govukButton' app/views/v3/mvp/coc/certificate-details.njk` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Existing infrastructure covers all phase requirements. No new test framework or fixtures needed — prototype uses require() smoke tests and grep verification.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Accept flow redirects to detail page with success banner | ACTION-01 | Browser interaction required | Browse to detail page, click Accept, confirm, verify banner and status change |
| Cancel flow shows warning text and redirects with banner | ACTION-03 | Browser interaction required | Browse to detail page, click Cancel, select reason, add note, confirm, verify warning text shown and banner after redirect |
| Resubmitted certificates show visual indicator | ACTION-02,04 | Visual verification | Cancel a cert, then check it reappears in Awaiting review with resubmission tag |
| Tab counts update after accept/cancel | ACTION-01 | Browser verification | Accept a cert, return to list, verify count changes across tabs |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 2s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-03-24
