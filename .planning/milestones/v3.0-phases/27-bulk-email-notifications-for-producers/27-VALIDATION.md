---
phase: 27
slug: bulk-email-notifications-for-producers
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-01
---

# Phase 27 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual browser testing (GOV.UK Prototype Kit) |
| **Config file** | None — prototypes don't use automated tests |
| **Quick run command** | `npm run dev` then manual browser check |
| **Full suite command** | Manual walkthrough of all flows |
| **Estimated runtime** | ~60 seconds per walkthrough |

---

## Sampling Rate

- **After every task commit:** `npm run dev` — verify page renders without errors
- **After every plan wave:** Full manual walkthrough: select scenario, review count, preview email, send, check history, check contacted flag
- **Before `/gsd:verify-work`:** Full suite must be green — all 4 scenarios show correct counts, sent history populates, contacted flag appears on list and detail pages
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 27-01-01 | 01 | 1 | OUT-02 | manual | Browser: scenario selection page renders with radio buttons | N/A | ⬜ pending |
| 27-01-02 | 01 | 1 | OUT-02 | manual | Browser: recipient count displays after scenario selection | N/A | ⬜ pending |
| 27-01-03 | 01 | 1 | OUT-02 | manual | Browser: email preview renders correctly | N/A | ⬜ pending |
| 27-01-04 | 01 | 1 | OUT-02 | manual | Browser: success banner displays after send | N/A | ⬜ pending |
| 27-02-01 | 02 | 2 | OUT-02 | manual | Browser: sent history table populates | N/A | ⬜ pending |
| 27-02-02 | 02 | 2 | OUT-02 | manual | Browser: contacted flag on submissions list | N/A | ⬜ pending |
| 27-02-03 | 02 | 2 | OUT-02 | manual | Browser: contacted flag on detail page | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. No automated test framework needed for prototype.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Scenario selection filters correct producers | OUT-02 | Prototype uses session data, no test harness | Select each scenario, verify count matches expected filter criteria |
| Email preview matches template | OUT-02 | Visual check of rendered Nunjucks template | Click preview link, compare to existing email template |
| Sent history persists across page loads | OUT-02 | Session persistence check | Send notification, navigate away, return to history tab |
| Contacted flag visible in table and detail | OUT-02 | Visual DOM check | Send notification, check submissions list for tag, open detail page |

---

## Validation Sign-Off

- [ ] All tasks have manual verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without manual verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
