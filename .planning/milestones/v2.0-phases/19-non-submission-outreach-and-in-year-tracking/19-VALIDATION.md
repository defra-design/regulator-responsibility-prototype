---
phase: 19
slug: non-submission-outreach-and-in-year-tracking
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-17
---

# Phase 19 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual browser testing (GOV.UK Prototype Kit) |
| **Config file** | none |
| **Quick run command** | `npm run dev` + browser check |
| **Full suite command** | Manual walkthrough of all requirements |
| **Estimated runtime** | ~5 minutes |

---

## Sampling Rate

- **After every task commit:** `npm run dev` + visual check of affected pages
- **After every plan wave:** Full manual walkthrough of all 7 requirements
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 19-01-01 | 01 | 1 | COC-NSUB-01 | manual | Browse to `?tab=tracking`, verify "Not submitted" orgs visible | N/A | ⬜ pending |
| 19-01-02 | 01 | 1 | COC-NSUB-02 | manual | Click "Contact producer", fill form, verify activity log entry | N/A | ⬜ pending |
| 19-01-03 | 01 | 1 | COC-NSUB-03 | manual | Record contact, check detail page activity log and tracking tab | N/A | ⬜ pending |
| 19-01-04 | 01 | 1 | COC-NSUB-04 | manual | Check review tab for late certs at bottom with orange tag | N/A | ⬜ pending |
| 19-01-05 | 01 | 1 | COC-TRACK-01 | manual | Check tracking tab shows progress percentages | N/A | ⬜ pending |
| 19-01-06 | 01 | 1 | COC-TRACK-02 | manual | Check tracking tab for yellow "Needs attention" tags | N/A | ⬜ pending |
| 19-01-07 | 01 | 1 | COC-SCEN-01 | manual | Add `?scenario=late-submissions` to URL, verify extra data, clear | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. No automated test framework needed for this prototype project.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Non-submitters visible on tracking tab | COC-NSUB-01 | UI prototype — no automated DOM testing | Browse to certificates list, click tracking tab, verify "Not submitted" orgs with status tags |
| Contact producer form works | COC-NSUB-02 | Session-based form — requires browser interaction | Click "Contact producer" on a non-submitter detail page, fill form, verify redirect with banner |
| Outreach history displays | COC-NSUB-03 | Visual check of activity log rendering | After recording contact, check detail page activity log and tracking tab outreach indicator |
| Late submissions flagged | COC-NSUB-04 | Visual tag presence on review tab | Check review tab for late certificates with orange "Late" tag, sorted last |
| PRN obligation progress | COC-TRACK-01 | Visual check of progress data | Check tracking tab shows acquisition percentages per material |
| Needs attention flagging | COC-TRACK-02 | Threshold-based visual indicator | Check tracking tab for yellow "Needs attention" tags on qualifying orgs |
| Scenario toggle | COC-SCEN-01 | URL parameter + session toggle | Add `?scenario=late-submissions`, verify extra data appears, clear session to reset |

---

## Validation Sign-Off

- [ ] All tasks have manual verify instructions
- [ ] Sampling continuity: manual check after every task commit
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
