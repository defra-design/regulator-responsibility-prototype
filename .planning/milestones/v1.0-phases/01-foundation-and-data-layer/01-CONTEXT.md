# Phase 1: Foundation and Data Layer - Context

**Gathered:** 2026-02-23
**Status:** Ready for planning

<domain>
## Phase Boundary

v2 version scaffold (routes, views, layout, SCSS independent of v1) and a case-management utility that transforms raw submission data into priority-sorted, type-normalised flat tasks with urgency tiers. No UI beyond a bare v2 layout page.

</domain>

<decisions>
## Implementation Decisions

### SLA thresholds & urgency model
- Two distinct urgency models coexist:
  - **Deadline-based** (packaging data, registrations): Fixed calendar deadlines drive urgency
    - Packaging deadline: 1 April and 1 October
    - Registration deadline: 1 April (large producers), 1 October (small producers)
    - Urgency colour derived from proximity to the relevant deadline date
  - **Age-based** (approved persons, org details changes): 28-day SLA from submission date
    - Yellow at 75% of 28 days (~21 days)
    - Red at 100% of 28 days (28+ days)
- Both models use the same three-tier colour scheme: red (overdue), yellow (approaching), blue (on track)
- Display text shows "submitted X days ago" for all task types — colour is derived from deadline/SLA proximity, not from the displayed age

### Task type normalisation
- Four task types: registrations, packaging data, approved persons, org details changes
- One task per type per organisation:
  - 1 registration task per org
  - 1 packaging data task per org
  - N approved person tasks per org (one per person)
  - 1 org details task per org (if changes pending)
- Org details changes are derived from existing submission fields (not a separate data source)
- Utility filters to **pending tasks only** — completed/actioned items are excluded from the task list
- All four types exist in the current submissions.json data

### Claude's Discretion
- v2 scaffold structure (route/view/SCSS file organisation)
- Exact normalised field names and shapes in the flat task model
- How to derive org details change tasks from existing data fields
- Priority sorting implementation within urgency tiers

</decisions>

<specifics>
## Specific Ideas

- SLA thresholds should be configurable (not hard-coded) so they can be tuned later
- The percentage-based approach (75%/100%) keeps yellow/red proportional even though the two urgency models (deadline vs age) work differently under the hood

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 01-foundation-and-data-layer*
*Context gathered: 2026-02-23*
