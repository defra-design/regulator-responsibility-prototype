---
phase: 15
slug: coc-data-foundation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-16
---

# Phase 15 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual verification (prototype project) |
| **Config file** | None |
| **Quick run command** | `node -e "require('./app/lib/coc-utils.js')"` |
| **Full suite command** | `npm run dev` (visual check) |
| **Estimated runtime** | ~2 seconds |

---

## Sampling Rate

- **After every task commit:** Run `node -e "require('./app/lib/coc-utils.js')"`
- **After every plan wave:** Run `npm run dev` (visual check + spot-check 3-4 records)
- **Before `/gsd:verify-work`:** All 4 verification commands must pass
- **Max feedback latency:** 2 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 15-01-01 | 01 | 1 | COC-DATA-01 | manual | `node -e "const d=require('./app/data/certificates.json'); console.log(Object.keys(d.certificates).length)"` | ❌ W0 | ⬜ pending |
| 15-01-02 | 01 | 1 | COC-DATA-02 | manual | `node -e "const d=require('./app/data/certificates.json'); const u=require('./app/lib/coc-utils.js'); const k=Object.keys(d.certificates)[0]; const c=d.certificates[k]; console.log(c.submissionStatus, u.getObligationStatus(c.materials))"` | ❌ W0 | ⬜ pending |
| 15-01-03 | 01 | 1 | COC-DATA-03 | manual | Verify by counting records per status bucket | ❌ W0 | ⬜ pending |
| 15-01-04 | 01 | 1 | COC-DATA-04 | manual | `node -e "const d=require('./app/data/certificates.json'); const k=Object.keys(d.certificates); console.log(k.filter(id => d.certificates[id].history.length > 0).length, 'orgs with history')"` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `app/data/certificates.json` — covers COC-DATA-01, COC-DATA-03, COC-DATA-04
- [ ] `app/lib/coc-utils.js` — covers COC-DATA-02

*Both files are created during Wave 1 execution.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| 20-30 orgs with realistic distribution across status buckets | COC-DATA-03 | Edge case variety requires human judgement | Count orgs per bucket: auto-approve (5-8), partial (4-6), not-met (2-3), near-miss (2-3), late (2-3), non-submission (2-3), already-reviewed (2-3) |
| Per-material tonnage values look realistic | COC-DATA-01 | Realistic data quality is subjective | Spot-check 3-4 orgs: obligation tonnes should vary by material, paper/card highest, wood lowest |
| Historical records span multiple years | COC-DATA-04 | Compliance year coverage requires review | Verify at least 3 orgs have 2+ years of history data |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 2s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
