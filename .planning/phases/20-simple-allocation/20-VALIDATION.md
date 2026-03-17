---
phase: 20
slug: simple-allocation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-17
---

# Phase 20 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual browser testing (GOV.UK Prototype Kit) |
| **Config file** | none — prototype has no automated test framework |
| **Quick run command** | `npm run dev` + manual browser verification |
| **Full suite command** | Manual walkthrough of acceptance criteria |
| **Estimated runtime** | ~60 seconds per manual check |

---

## Sampling Rate

- **After every task commit:** Run `npm run dev` and verify changed page renders correctly
- **After every plan wave:** Full manual walkthrough of all acceptance criteria
- **Before `/gsd:verify-work`:** All acceptance criteria verified in browser
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 20-01-01 | 01 | 1 | COC-ALLOC-01 | manual | Browser: review tab checkboxes render | n/a | ⬜ pending |
| 20-01-02 | 01 | 1 | COC-ALLOC-01 | manual | Browser: select-all checkbox works | n/a | ⬜ pending |
| 20-01-03 | 01 | 1 | COC-ALLOC-01 | manual | Browser: assign POST redirects with banner | n/a | ⬜ pending |
| 20-01-04 | 01 | 1 | COC-ALLOC-02 | manual | Browser: "Assigned to" column shows names | n/a | ⬜ pending |
| 20-01-05 | 01 | 1 | COC-ALLOC-02 | manual | Browser: detail page shows assignee row | n/a | ⬜ pending |
| 20-01-06 | 01 | 1 | COC-ALLOC-02 | manual | Browser: "Assigned to" filter works | n/a | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. GOV.UK Prototype Kit provides the dev server; MOJ Frontend v8 is already installed. No additional test framework needed for a prototype.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Multi-select checkboxes render on review tab | COC-ALLOC-01 | Prototype — no automated DOM testing | Load /v3/certificates-of-compliance, click Review tab, verify checkboxes appear |
| Select all checkbox selects/deselects all rows | COC-ALLOC-01 | JS interaction | Click "Select all", verify all row checkboxes toggle |
| Assign action stores allocation in session | COC-ALLOC-01 | Session state | Select certs, pick regulator, click Assign, verify success banner and session data |
| Assigned to column shows regulator name | COC-ALLOC-02 | Visual verification | Check review tab table for "Assigned to" column with names |
| Detail page shows assignee in summary list | COC-ALLOC-02 | Visual verification | Click into a certificate, check for "Assigned to" row |
| Assigned to filter narrows table results | COC-ALLOC-02 | Filter interaction | Apply "Assigned to" filter, verify table updates |
| Seed allocations appear on first load | COC-ALLOC-01 | Session state | Clear session, load review tab, verify 5-8 certs show as pre-assigned |

---

## Validation Sign-Off

- [ ] All tasks have manual verification instructions
- [ ] Sampling continuity: every task verified in browser after commit
- [ ] No automated test framework needed (prototype project)
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
