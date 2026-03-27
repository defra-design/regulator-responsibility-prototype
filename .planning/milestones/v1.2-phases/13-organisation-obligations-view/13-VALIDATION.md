---
phase: 13
slug: organisation-obligations-view
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-16
---

# Phase 13 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual testing (prototype project) |
| **Config file** | none |
| **Quick run command** | `npm run dev` then browser verify |
| **Full suite command** | Manual walkthrough of all org pages |
| **Estimated runtime** | ~60 seconds per verification cycle |

---

## Sampling Rate

- **After every task commit:** Run `npm run dev` then browser verify
- **After every plan wave:** Manual walkthrough of all org pages
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 13-01-01 | 01 | 1 | PRN-ORG-01 | manual | Browse to `/v2/organisation?orgId=123456&section=obligations` | N/A | ⬜ pending |
| 13-01-02 | 01 | 1 | PRN-ORG-02 | manual | Check orgs with different RAG statuses (red: 101112, amber: 141516, green: 505152) | N/A | ⬜ pending |
| 13-01-03 | 01 | 1 | PRN-ORG-03 | manual | Visual inspection of progress bars and deadline text | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. No automated test framework in this prototype project — all verification is manual browser testing.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Per-material obligation table renders | PRN-ORG-01 | Prototype project — no test framework | Browse to org page with `?section=obligations`, verify 6-column table with correct data |
| RAG tags per material row | PRN-ORG-02 | Visual verification needed | Check orgs 101112 (red), 141516 (amber), 505152 (green) — verify tag text and colour |
| Progress bars and deadline | PRN-ORG-03 | Visual verification needed | Check bar fill percentages match data, deadline text shows correct date and days remaining |
| Dashboard backward compatibility | PRN-ORG-01 | Cross-feature check | After data model change, verify Phase 12 dashboard PRN section still renders correctly |
| Empty state for non-PRN orgs | PRN-ORG-01 | Edge case | Browse to org with no PRN data — section should be hidden |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
