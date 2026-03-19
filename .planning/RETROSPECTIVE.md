# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v2.0 — Certificate of Compliance

**Shipped:** 2026-03-19
**Phases:** 7 | **Plans:** 15
**Timeline:** 3 days (2026-03-16 to 2026-03-18)
**Git:** 25 commits, 118 files changed, 18,496 insertions

### What Was Built
- CoC data foundation with 25 organisations, two-status model, per-material obligations across 6 materials
- 3-tab certificate list (Review, Completed, Tracking) with filter panels and MOJ sortable tables
- Certificate detail page with per-material obligation breakdown, CH signer validation, compliance history
- Approve/query/cancel action flows with session override mechanism
- Non-submission outreach management with activity log and toggleable scenario mode
- Simple allocation with MOJ multi-select pattern
- Organisation notes and templated email flow with activity timeline

### What Worked
- Reusing established v3 patterns (filter panels, session flags, MOJ sortable tables) accelerated all phases
- Shared lib/ modules (companies-house.js, person-validator.js) worked across v2 and v3 without modification
- Two-status model (submission + obligation) was clean to implement and display
- Tab-specific session key prefixes prevented filter state leaking — a pattern worth keeping
- Session override mechanism for actions avoided mutating mock JSON data

### What Was Inefficient
- ROADMAP.md plan checkboxes for phases 18-21 got out of sync (showed `[ ]` when plans were actually complete) — manual tracking alongside gsd-tools creates drift
- Some phase completion dates were misaligned in the progress table (column shift)
- Contact-producer routes were built in Phase 19 then deprecated in Phase 21 — could have been designed as email flow from the start if Phase 21 scope was known earlier

### Patterns Established
- `registerXxxRoutes(router)` modular route pattern for feature folders in v3
- Activity log as unified timeline (notes + emails + system events) replacing separate action detail sections
- MoJ sub-navigation with manual HTML and `--current` modifier class
- Email template content helper with cert and currentUser for personalised defaults
- Scenario mode pattern: convert data at read time without modifying JSON

### Key Lessons
1. When multiple phases will touch the same UI area (e.g., contact flow in Phase 19 → email flow in Phase 21), design the final pattern upfront rather than building and deprecating
2. Session override mechanism is the right approach for prototype actions — keeps mock data reusable across sessions
3. Two-status model (procedural vs substantive compliance) maps well to regulator mental models and should be maintained

### Cost Observations
- Model mix: ~80% opus (planning + execution), ~20% haiku (design-reviewer audits)
- Average plan execution: 2.7 minutes
- Notable: 15 plans across 7 phases executed in approximately 42 minutes total

---

## Milestone: v1.2 — PRN Obligation Tracking

**Shipped:** 2026-03-16
**Phases:** 4 | **Plans:** 9

### What Was Built
- Mock obligation data with RAG calculator for per-material PRN tracking
- Dashboard integration with stat cards and obligations table
- Per-material obligation view on organisation page with progress bars
- Single and bulk chase action flows with undo banner pattern

### What Worked
- TDD approach for RAG calculator produced reliable calculations
- Existing v2 dashboard patterns (stat cards, tables) extended cleanly

### Patterns Established
- RAG calculator as pure function utility
- Bulk action with checkboxes, select-all, review page pattern

---

## Milestone: v1.1 — Companies House Validation

**Shipped:** 2026-03-01
**Phases:** 4 | **Plans:** 7

### What Was Built
- Companies House API client with mock fallback
- Person validation with name matching, role mapping, partial match detection
- Inline validation UI in review workflow

### What Worked
- Mock fallback when no API key means prototype works everywhere
- TDD for person-validator caught edge cases in name format matching

### Patterns Established
- API client with mock fallback pattern
- Session-cached validation results per orgId

---

## Milestone: v1.0 — Case Management Dashboard

**Shipped:** 2026-02-25
**Phases:** 7 | **Plans:** 13

### What Was Built
- v2 version scaffold with priority calculation engine
- Task dashboard with SLA indicators, org views, allocation, RBAC
- Full end-to-end journey: dashboard → task → action → update

### What Worked
- Versioned architecture (v1/v2 side by side) enabled safe experimentation
- Case management model validated hypothesis about regulator efficiency

### Patterns Established
- Versioned routes and views architecture
- Session flag pattern for success banners
- Auto-distribute allocation with preview/confirm

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Phases | Plans | Timeline | Key Change |
|-----------|--------|-------|----------|------------|
| v1.0 | 7 | 13 | 2 days | Initial scaffold + full dashboard |
| v1.1 | 4 | 7 | 4 days | TDD approach for validation logic |
| v1.2 | 4 | 9 | 7 days | RAG calculator, bulk actions |
| v2.0 | 7 | 15 | 3 days | Modular routes, reused shared libs |

### Top Lessons (Verified Across Milestones)

1. Session-based state (flags, overrides, caches) is the right level for prototypes — avoids mutating shared JSON
2. Shared lib/ modules (companies-house, person-validator, prn-obligations) pay off across versions
3. GOV.UK pattern reuse (filter panels, sortable tables, notification banners) accelerates every phase
4. Two-status models (submission/obligation, task/SLA) map well to regulator workflows
