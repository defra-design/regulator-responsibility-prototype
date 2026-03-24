---
phase: 23
slug: certificate-list-and-detail-pages
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-24
---

# Phase 23 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | GOV.UK Prototype Kit dev server (manual verification) |
| **Config file** | none — prototype has no test framework |
| **Quick run command** | `npm run dev` + browser check |
| **Full suite command** | `npm run dev` + full page walkthrough |
| **Estimated runtime** | ~30 seconds per page check |

---

## Sampling Rate

- **After every task commit:** Browser check affected pages render without errors
- **After every plan wave:** Full walkthrough of list and detail pages
- **Before `/gsd:verify-work`:** All pages render, all links work, all data displays correctly
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 23-01-01 | 01 | 1 | LIST-01, LIST-02, LIST-03, LIST-04 | manual | `curl -s http://localhost:3000/v3/mvp/coc/certificates \| grep -c "govuk-table"` | N/A | ⬜ pending |
| 23-02-01 | 02 | 1 | DETAIL-01, DETAIL-02, DETAIL-03, DETAIL-04 | manual | `curl -s "http://localhost:3000/v3/mvp/coc/certificate-details?orgId=100001" \| grep -c "govuk-summary-list"` | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. GOV.UK Prototype Kit provides the dev server; no test framework needed for prototype validation.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| List page shows all certificates with status | LIST-01, LIST-02 | Prototype — no test framework | Navigate to `/v3/mvp/coc/certificates`, verify all orgs shown with submission and obligation status |
| List sortable by met/not-met | LIST-04 | Client-side JS sort | Click obligation column header, verify sort order changes |
| Detail shows declaration and materials | DETAIL-01, DETAIL-04 | Visual check | Click any org link, verify declaration section and materials table render |
| Detail shows contact and signer | DETAIL-02, DETAIL-03 | Visual check | On detail page, verify summary list contains contact details and approved person |
| Back link returns to list | Navigation | Link target check | Click back link on detail, verify returns to list page |

---

## Validation Sign-Off

- [ ] All tasks have manual verify instructions
- [ ] Sampling continuity: every task verified after commit
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
