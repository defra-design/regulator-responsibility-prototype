---
phase: 11
slug: prn-data-foundation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-10
---

# Phase 11 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node.js built-in assert / manual verification |
| **Config file** | none — prototype project, no test runner configured |
| **Quick run command** | `node -e "const m = require('./app/lib/prn-obligations.js'); console.log(Object.keys(m))"` |
| **Full suite command** | Manual verification via node REPL |
| **Estimated runtime** | ~2 seconds |

---

## Sampling Rate

- **After every task commit:** Run `node -e "const m = require('./app/lib/prn-obligations.js'); ..."` with relevant inputs
- **After every plan wave:** Run full manual test with multiple reference dates
- **Before `/gsd:verify-work`:** All three requirements verified with node REPL commands
- **Max feedback latency:** 2 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 11-01-01 | 01 | 1 | PRN-DATA-01 | smoke | `node -e "const d = require('./app/data/prn-obligations.json'); console.log(Object.keys(d.obligations).length)"` | N/A (data file) | ⬜ pending |
| 11-01-02 | 01 | 1 | PRN-DATA-02 | unit | `node -e "const m = require('./app/lib/prn-obligations.js'); const r = m.calculateMaterialRAG({totalTonnes:100, prnAcquiredTonnes:20}, 0.55, new Date('2025-10-01')); console.log(r)"` | ❌ W0 | ⬜ pending |
| 11-01-03 | 01 | 1 | PRN-DATA-03 | smoke | `node -e "const c = require('./app/data/sla-config.json'); console.log(JSON.stringify(c.prnBased))"` | N/A (config file) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `app/lib/prn-obligations.js` — the module being created (is the deliverable itself)
- No test framework to install — prototype project uses manual verification

*Existing infrastructure covers smoke tests via node REPL.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Data file has realistic distribution across 6 materials and 3 RAG states | PRN-DATA-01 | Qualitative check — distribution needs human judgement | Open prn-obligations.json, verify each material type appears in at least 3 orgs, check mix of red/amber/green per material |
| Post-deadline auto-red override | PRN-DATA-02 | Edge case requires specific date scenario | Run calculator with refDate after 2026-01-31 and material below 100% — must return red |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 2s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
