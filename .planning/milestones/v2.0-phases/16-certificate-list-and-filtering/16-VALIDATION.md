---
phase: 16
slug: certificate-list-and-filtering
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-17
---

# Phase 16 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual testing (GOV.UK Prototype Kit) |
| **Config file** | none |
| **Quick run command** | `npm run dev` then manual browser testing |
| **Full suite command** | Full manual walkthrough of all tabs with filter application |
| **Estimated runtime** | ~5 minutes per full walkthrough |

---

## Sampling Rate

- **After every task commit:** `npm run dev` then manual verify in browser
- **After every plan wave:** Full manual walkthrough of all 3 tabs with filter application
- **Before `/gsd:verify-work`:** All 7 requirements manually verified
- **Max feedback latency:** 30 seconds (page load)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 16-01-01 | 01 | 1 | COC-LIST-01 | manual | Navigate to /v3/regulator-index | N/A | ⬜ pending |
| 16-01-02 | 01 | 1 | COC-LIST-02 | manual | Navigate to /v3/certificates-of-compliance/certificates-of-compliance | N/A | ⬜ pending |
| 16-01-03 | 01 | 1 | COC-LIST-06 | manual | Check coc-filtering.js exports | N/A | ⬜ pending |
| 16-02-01 | 02 | 1 | COC-LIST-03 | manual | Apply filters on review tab, verify results narrow | N/A | ⬜ pending |
| 16-02-02 | 02 | 1 | COC-LIST-04 | manual | Click column headers, verify sort order changes | N/A | ⬜ pending |
| 16-02-03 | 02 | 1 | COC-LIST-05 | manual | Click each tab, verify data matches expected subset | N/A | ⬜ pending |
| 16-03-01 | 03 | 2 | COC-LIST-07 | manual | Click tracking tab, verify RAG tags and progress | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Existing infrastructure covers all phase requirements — no automated test framework for this prototype project.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Link appears on regulator-index | COC-LIST-01 | UI visual check | Navigate to /v3/regulator-index, verify "Manage certificates of compliance" link exists |
| Feature folder and route module | COC-LIST-02 | File structure check | Verify views/v3/certificates-of-compliance/ and routes/v3/certificates-of-compliance.js exist |
| Filter panel with checkboxes | COC-LIST-03 | Interactive UI | Apply obligation status + submission status filters, verify AND between groups |
| MOJ sortable table | COC-LIST-04 | Interactive UI | Click organisation name, obligation status, submission date headers |
| Three tabs with correct subsets | COC-LIST-05 | Data verification | Check auto-approve (all met), needs review (not met/partial), not submitted tabs |
| Filtering library logic | COC-LIST-06 | Logic verification | Apply multi-group filters, verify AND between groups, OR within groups |
| PRN obligation tracking tab | COC-LIST-07 | Interactive UI | Click tracking tab, verify RAG status tags and progress indicators |

---

## Validation Sign-Off

- [ ] All tasks have manual verify instructions
- [ ] Sampling continuity: manual verify after each task commit
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
