---
phase: 12
slug: pipeline-integration-and-dashboard
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-03-16
---

# Phase 12 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual testing (GOV.UK Prototype Kit) |
| **Config file** | none |
| **Quick run command** | `npm run dev` then manual browser testing |
| **Full suite command** | Manual walkthrough of all user journeys |
| **Estimated runtime** | ~5 minutes per role/team combination |

---

## Sampling Rate

- **After every task commit:** `npm run dev` + manual check of affected views
- **After every plan wave:** Full role-switching walkthrough (TL CS, TL DP, TL EN, CW CS, CW DP, CW EN)
- **Before `/gsd:verify-work`:** All 6 role/team combinations verified, PRN section hidden for enrolment
- **Max feedback latency:** ~30 seconds (page reload)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 12-01-01 | 01 | 1 | PRN-INT-01 | manual | Inspect team-config.json for prn-evidence taskType | N/A | ⬜ pending |
| 12-01-02 | 01 | 1 | PRN-INT-02 | manual | Browse /v2/dashboard as CS team lead, verify PRN entries | N/A | ⬜ pending |
| 12-02-01 | 02 | 2 | PRN-DASH-01 | manual | Browse /v2/dashboard as team lead (CS and DP), verify stat cards | N/A | ⬜ pending |
| 12-02-02 | 02 | 2 | PRN-DASH-02 | manual | Browse /v2/dashboard as caseworker (CS and DP), verify table; check enrolment sees no PRN | N/A | ⬜ pending |
| 12-03-01 | 03 | 3 | PRN-INT-03 | manual | Browse /v2/dashboard as team lead, verify assign dropdown per org and POST /v2/prn-assign works | N/A | ⬜ pending |
| 12-03-02 | 03 | 3 | PRN-INT-04 | manual | Browse /v2/dashboard as team lead, verify auto-distribute button for red RAG orgs | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. No test framework to configure.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| team-config.json has prn-evidence for CS and DP teams | PRN-INT-01 | Config file inspection | Open app/data/team-config.json, verify prn-evidence in taskTypes for compliance-schemes and direct-producers but NOT enrolment |
| PRN obligations generate dashboard entries | PRN-INT-02 | UI rendering check | Browse /v2/dashboard as CS team lead, verify PRN section shows red/amber orgs |
| Team lead sees PRN stat cards | PRN-DASH-01 | UI rendering check | Browse /v2/dashboard as team lead for CS and DP teams, verify stat cards with red/amber/green counts |
| Caseworker sees PRN table, not stat cards | PRN-DASH-02 | UI rendering + role check | Browse as caseworker (CS, DP) — verify table visible, stat cards hidden. Browse as enrolment — verify no PRN section |
| Team lead can assign PRN org to caseworker | PRN-INT-03 | UI interaction check | Browse as team lead, use assign dropdown on a PRN org row, verify POST /v2/prn-assign stores allocation |
| Team lead can auto-distribute red RAG orgs | PRN-INT-04 | UI interaction check | Browse as team lead, click auto-distribute button, verify all red RAG orgs get allocated across caseworkers |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
