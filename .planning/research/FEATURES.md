# Feature Landscape

**Domain:** PRN obligation tracking for pEPR regulator case management prototype
**Researched:** 2026-03-10
**Milestone:** v1.2 -- PRN Obligation Tracking

## Table Stakes

Features that regulators expect from any PRN obligation monitoring tool. Missing these means the prototype cannot meaningfully demonstrate the workflow.

| Feature | Why Expected | Complexity | Dependencies | Notes |
|---------|--------------|------------|--------------|-------|
| Per-material obligation summary | PRN obligations are calculated and enforced per material -- you cannot offset glass shortfall with excess paper PRNs (Schedule 5 of the 2024 Regulations). Regulators need a per-material breakdown to assess compliance. | Medium | Requires mock obligation data per org | 6 material categories: plastic, paper/board, glass, aluminium, steel, wood |
| RAG status per organisation | Regulators use risk-based RAG scoring to prioritise monitoring. The Environment Agency restructured to a national compliance monitoring system using RAG scoring. This is the core hypothesis of the milestone. | Medium | Obligation data + threshold logic | RAG = timeline-based, not just "have they met it yet" |
| Obligation progress (PRNs acquired vs required) | Regulators need to see how much evidence an org has collected against their target. A simple "tonnes acquired / tonnes required" per material. | Low | Obligation data + mock PRN acquisition data | Show as fraction or percentage per material row |
| Annual deadline awareness | The compliance deadline is 31 January following the obligation year (e.g., 31 Jan 2026 for 2025 obligations). This is the anchor point for all RAG calculations. | Low | Date logic in route | Single fixed deadline, not per-material |
| "Chase PRN evidence" task type | A new task category that appears in caseworker task lists when an org's RAG status is amber or red. This is the actionable output of the monitoring. | Medium | RAG calculation, task system integration | Must integrate with existing `buildTaskList()` and `groupTasks()` |
| Dashboard PRN stats section | Team leads need an overview: how many orgs are red/amber/green, total obligations outstanding. Fits the existing stat cards pattern. | Low | RAG calculation across all orgs | Extend existing `v2-dashboard-summary` pattern |

## Differentiators

Features that go beyond basic monitoring and would make the prototype more compelling for user research -- testing whether regulators value these patterns.

| Feature | Value Proposition | Complexity | Dependencies | Notes |
|---------|-------------------|------------|--------------|-------|
| Material-level RAG breakdown on org page | Instead of just one RAG per org, show which specific materials are behind. A regulator can then advise the org exactly what evidence they need. | Low | Per-material obligation data already needed for table stakes | Natural extension of the per-material summary |
| Timeline visualisation of obligation progress | Show a horizontal bar or timeline for each org indicating where they are in the obligation year relative to evidence gathered. More intuitive than numbers alone. | Medium | Date calculations, custom SCSS | Could use simple progress bar with GOV.UK colours |
| Compliance scheme roll-up view | Compliance schemes obtain PRNs on behalf of their members (Reg 42-56). Regulators need to see scheme-level aggregate obligations. | High | Requires scheme-member relationship in data model | Important because compliance schemes are a major org type in the existing data |
| Obligation history / trend | Show whether an org met obligations in previous years. Repeat offenders need different regulatory treatment than first-time shortfalls. | Medium | Requires mock historical data | Useful for user research to test whether regulators want trend context |
| Bulk chase action | Select multiple amber/red orgs and trigger a batch "chase" action rather than one at a time. | Medium | Multi-select pattern (already built for unallocated tasks) | Reuse existing multi-select checkbox pattern from task allocation |
| December carry-over indicator | PRNs from December waste can be applied to either the current or following year's obligations. Flag orgs that may benefit from this flexibility. | Low | Data attribute on PRN records | Niche but regulatory-accurate detail from official guidance |
| PRN evidence detail view | Drill into individual PRN/PERN records for an org -- showing issuer (reprocessor/exporter), material, tonnage, date accepted. Gives regulators confidence the evidence is legitimate. | Medium | Mock PRN evidence records | Extends the org page with a detailed evidence table |

## Anti-Features

Features to explicitly NOT build. These are out of scope per PROJECT.md or would overcomplicate the prototype.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Real PRN marketplace integration | Out of scope -- prototype uses mock data. The real NPWD (National Packaging Waste Database) is a separate Environment Agency system. | Generate realistic mock PRN data in JSON with material types, tonnages, dates, and issuer names |
| PRN purchasing/trading | The prototype shows obligation status from the regulator's perspective, not transactions. Trading is a producer-side concern. | Show the result (PRNs acquired) not the process (how they were bought) |
| Automated enforcement actions | Regulators retain decision authority. The prototype flags risk; it does not auto-send notices or penalties. PROJECT.md established this pattern with "flag mismatches, don't auto-reject". | Surface RAG status and provide a "chase" task; the regulator decides what action to take |
| Waste disposal fee calculation | Part 5 of the regulations covers disposal costs (Reg 57-83), but this is a separate workflow from PRN evidence tracking. Mixing them dilutes the prototype focus. | Keep disposal fees as a future milestone if needed |
| Reprocessor/exporter accreditation management | Part 6 of the regulations. This is a different user group and workflow entirely. | Only reference reprocessors as the source name on mock PRN evidence records |
| Individual producer drill-down within schemes | While compliance schemes act for members, modelling the full scheme-member hierarchy is a large data modelling effort for a prototype. | Show scheme-level obligations only. If user research reveals demand, add member drill-down later |
| Nation-specific obligation splits | PRN obligations apply UK-wide. Nation data is a separate reporting requirement with its own deadline (1 October). | Keep nation data reporting as its existing separate concern |
| Glass re-melt sub-target tracking | Schedule 5 includes a separate glass re-melt target (75% in 2025). This is a sub-category within glass. Too granular for a prototype. | Treat glass as a single material category |
| PRN price/market data | PRN prices fluctuate on the open market. This is commercially sensitive information irrelevant to the regulator's compliance monitoring role. | Show tonnage only, not financial value of PRNs |

## Feature Dependencies

```
Mock obligation data (new JSON file, keyed by orgId)
  |
  +---> Per-material obligation summary (org page)
  |       |
  |       +---> RAG status per organisation (calculated from progress + time)
  |               |
  |               +---> Dashboard PRN stats section (counts of red/amber/green)
  |               |
  |               +---> "Chase PRN evidence" task type (amber/red orgs become tasks)
  |               |       |
  |               |       +---> Bulk chase action (differentiator)
  |               |
  |               +---> Material-level RAG breakdown on org page (differentiator)
  |
  +---> Annual deadline awareness (31 Jan cutoff)
          |
          +---> RAG status per organisation (timeline-based thresholds)

Mock PRN evidence records (separate JSON)
  |
  +---> PRN evidence detail view (differentiator)
  |
  +---> December carry-over indicator (differentiator)
```

Key dependency: everything flows from the mock obligation data. This must be designed first.

## RAG Status Calculation Logic

This is the core algorithm for the milestone. Based on research into Environment Agency RAG scoring practices and the existing SLA tier pattern in `sla-config.json`.

### Inputs per organisation per material

- `obligationTonnes` -- tonnes of PRN evidence required (derived from packaging data x material target %)
- `acquiredTonnes` -- tonnes of PRN/PERN evidence obtained so far
- `deadlineDate` -- always 31 January following the obligation year
- `currentDate` -- today (for time-elapsed calculation)

### RAG thresholds (timeline-based, not just progress-based)

The RAG status should factor in BOTH how much evidence is gathered AND how much time remains. An org at 30% progress in March is fine; at 30% progress in December is alarming. This mirrors how regulators actually think about compliance risk.

**Proposed algorithm:**

```
progressPercent = acquiredTonnes / obligationTonnes
timeElapsedPercent = days since 1 Jan / days to 31 Jan following year (396 days)
expectedProgressPercent = timeElapsedPercent (linear expectation)
```

| Condition | RAG | Tag colour | Meaning |
|-----------|-----|------------|---------|
| progressPercent >= 1.0 | GREEN | green | Obligation fully met |
| progressPercent >= expectedProgressPercent * 0.75 | GREEN | green | Gathering evidence at a reasonable pace |
| progressPercent >= expectedProgressPercent * 0.5 | AMBER | yellow | Falling behind expected pace, may need prompting |
| progressPercent < expectedProgressPercent * 0.5 | RED | red | Significantly behind, needs regulator contact |
| deadline passed AND progressPercent < 1.0 | RED | red | Deadline missed, enforcement consideration |

This mirrors the existing `sla-config.json` pattern (using `yellowPercent: 0.75` for threshold tiers) and can be added as a new config section.

### Org-level RAG (aggregate)

Take the worst RAG status across all materials for that org. If any material is RED, the org is RED. This determines whether a "Chase PRN evidence" task is generated.

### Chase task generation rule

- RED org --> "Chase PRN evidence" task with `tier: 'overdue'` (appears at top of queue)
- AMBER org --> "Chase PRN evidence" task with `tier: 'approaching'` (appears in middle)
- GREEN org --> no chase task generated

## Material Categories and Recycling Targets

From Schedule 5 of The Producer Responsibility Obligations (Packaging and Packaging Waste) Regulations 2024:

| Material | 2025 Target | 2026 Target | 2027 Target | Notes |
|----------|-------------|-------------|-------------|-------|
| Plastic | 55% | 57% | 59% | Largest public/political attention |
| Paper/board/fibre | 75% | 77% | 79% | Typically highest volume |
| Glass | 74% | 76% | 78% | Separate re-melt sub-target exists (not modelled) |
| Aluminium | 61% | 62% | 63% | Lower volumes, specialist reprocessors |
| Steel | 80% | 81% | 82% | Highest target percentage |
| Wood | 45% | 46% | 47% | Lowest target, smallest volumes typically |

For mock data, use these percentages against each org's notional packaging tonnage per material to derive obligation amounts.

## Mock Data Structure Recommendation

### New file: `app/data/obligations.json`

Keyed by orgId, containing per-material obligation and evidence data.

```json
{
  "123456": {
    "orgName": "Aluminium Packaging Recycling Organisation",
    "obligationYear": "2025",
    "deadline": "2026-01-31",
    "materials": {
      "plastic": { "obligationTonnes": 120.5, "acquiredTonnes": 88.2 },
      "paper": { "obligationTonnes": 340.0, "acquiredTonnes": 340.0 },
      "glass": { "obligationTonnes": 95.0, "acquiredTonnes": 42.0 },
      "aluminium": { "obligationTonnes": 18.5, "acquiredTonnes": 12.1 },
      "steel": { "obligationTonnes": 45.0, "acquiredTonnes": 38.0 },
      "wood": { "obligationTonnes": 22.0, "acquiredTonnes": 22.0 }
    }
  }
}
```

### New file: `app/data/prn-evidence.json` (for detail views)

```json
[
  {
    "prnId": "PRN-2025-001234",
    "orgId": "123456",
    "material": "plastic",
    "tonnes": 15.5,
    "issuer": "Greenway Reprocessors Ltd",
    "issueDate": "2025-03-15",
    "type": "PRN",
    "status": "Accepted"
  }
]
```

### Generate data for 15-25 organisations

Mix of compliance schemes and direct producers, with a realistic spread:
- 3-5 orgs with all materials GREEN (obligation met or on track)
- 5-8 orgs with some AMBER materials (behind pace)
- 3-5 orgs with RED materials (significantly behind)
- 2-3 orgs with obligation fully met across all materials
- Not all orgs have all 6 materials -- smaller producers may only handle 2-3 material types

## Integration Points with Existing Codebase

| Existing Component | How PRN Features Integrate |
|-------------------|---------------------------|
| `buildTaskList()` in `lib/case-management.js` | Add new task type `'prn-evidence'` for chase tasks. New urgency calculation using RAG status (red = overdue tier, amber = approaching tier) instead of SLA days. |
| `groupTasks()` in `routes/v2/dashboard.js` | Add `'prn-evidence'` to `TYPE_LABELS` map ("Chase PRN evidence"). New section on dashboard. |
| `TYPE_LABELS` in `routes/v2/dashboard.js` | Add entry: `'prn-evidence': 'Chase PRN evidence'` |
| `team-config.json` | Add `'prn-evidence'` to `taskTypes` for `compliance-schemes` and `direct-producers` teams. NOT for `enrolment` team (PRN obligations are not person-related). |
| `sla-config.json` | Add RAG threshold config for `'prn-evidence'` task type, using deadline-based pattern. |
| Organisation view (`organisation.njk`) | Add new tab or section showing obligation summary table with per-material progress and RAG tag indicators. |
| Dashboard stat cards (`v2-dashboard-summary`) | Add PRN obligation stat card(s) showing count of red/amber/green orgs alongside existing submission type counts. |
| `submissions.json` | No changes needed -- obligations are a separate data concern linked by `orgId`. |
| `filterTasksForTeam()` in `lib/rbac.js` | Already filters by `taskTypes` from team config. Adding `'prn-evidence'` to team config is sufficient. |
| Allocation system (`lib/allocation.js`) | Chase tasks can be allocated/self-assigned using existing allocation infrastructure. No changes needed to allocation logic. |

## MVP Recommendation

Prioritise these for v1.2:

1. **Mock obligation data** (`obligations.json`) -- everything depends on this
2. **RAG calculation module** (`lib/prn-obligations.js`) -- new utility following pattern of `lib/case-management.js`
3. **Per-material obligation summary on org page** -- new tab or section showing material breakdown with progress bars/percentages and RAG tags
4. **Dashboard PRN stats** -- extend existing stat cards to show red/amber/green org counts
5. **"Chase PRN evidence" task type** -- integrate into `buildTaskList()` so it appears in caseworker queues with correct priority ordering
6. **Material-level RAG on org page** -- low effort once per-material data exists, and directly demonstrates the value proposition

Defer:
- **Compliance scheme roll-up**: High complexity, test whether regulators ask for it in research first
- **Timeline visualisation**: Nice-to-have, test with simple numbers and tags first
- **Obligation history**: Requires additional mock data; defer unless user research specifically calls for trend context
- **Bulk chase action**: Reuses existing multi-select pattern but adds complexity to the chase workflow; defer to see if one-at-a-time chase is sufficient
- **PRN evidence detail view**: Useful but secondary to the overview/RAG workflow; can be added quickly if research shows demand
- **December carry-over**: Edge case detail, defer

## Confidence Assessment

| Area | Confidence | Reason |
|------|------------|--------|
| Material categories and targets | HIGH | Directly from Schedule 5 of the 2024 Regulations (legislation.gov.uk) |
| Annual deadline (31 Jan) | HIGH | Confirmed on GOV.UK guidance page |
| RAG scoring approach | MEDIUM | Environment Agency uses RAG scoring for compliance monitoring (confirmed via multiple sources), but the specific threshold algorithm is a prototype design decision, not a regulatory requirement |
| Per-material enforcement (no cross-subsidy) | HIGH | Explicitly stated in GOV.UK guidance: "You cannot use excess PRNs or PERNs acquired for one material to substitute meeting your obligation in another material" |
| Integration with existing codebase | HIGH | Based on direct analysis of `case-management.js`, `sla-config.json`, `team-config.json`, and dashboard route handler |
| December carry-over rule | HIGH | Explicitly documented in GOV.UK guidance |
| Chase task workflow | MEDIUM | Logical extension of existing task system, but the trigger conditions (which RAG threshold generates a task) are design decisions to validate in research |

## Sources

- [Extended producer responsibility for packaging: recycling obligations and waste disposal fees - GOV.UK](https://www.gov.uk/guidance/extended-producer-responsibility-for-packaging-recycling-obligations-and-waste-disposal-fees) -- official guidance on PRN obligations, deadlines, material rules
- [Schedule 5 -- Recycling obligation targets by material (2024 Regulations)](https://www.legislation.gov.uk/uksi/2024/1332/schedule/5/made) -- statutory recycling targets by material and year
- [National Packaging Waste Database (NPWD)](https://npwd.environment-agency.gov.uk/) -- existing EA system for PRN tracking
- [Agency highlights enforcement amid PRN compliance fears - letsrecycle.com](https://www.letsrecycle.com/news/agency-highlights-enforcement-amid-prn-compliance-fears/) -- EA enforcement context
- [Packaging Recovery Note system guide - British Glass](https://www.britglass.org.uk/knowledge-base/resources-and-publications/packaging-waste-recovery-note-system-guide) -- industry perspective on PRN system
- [Packaging EPR explained - Clarity Environmental](https://clarity.eco/knowledge/extended-producer-responsibility-the-complete-guide/) -- overview of EPR obligations
- Existing codebase analysis: `sla-config.json`, `case-management.js`, `team-config.json`, `dashboard.js`
