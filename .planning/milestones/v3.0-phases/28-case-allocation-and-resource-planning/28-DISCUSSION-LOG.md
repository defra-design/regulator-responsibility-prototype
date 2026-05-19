# Phase 28: Case allocation and resource planning - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-01
**Phase:** 28-case-allocation-and-resource-planning
**Areas discussed:** Allocation granularity, Assignment mechanism, Workload & capacity view, CoC-specific logic

---

## Allocation Granularity

| Option | Description | Selected |
|--------|-------------|----------|
| Per-organisation | Caseworker gets all certs for an org — matches 'case ownership' mental model | ✓ |
| Per-certificate | Individual cert assignments like v2 task-level model | |
| Hybrid | Default to org-level but allow reassignment of individual certs | |

**User's choice:** Per-organisation
**Notes:** User clarified that orgs submit 1 cert per year, so org-level and cert-level are effectively the same. Resubmissions replace the previous cert, they don't create multiple active certs. No grouping needed.

| Option | Description | Selected |
|--------|-------------|----------|
| Auto-route to owner | New certs for an allocated org automatically go to whoever owns that org | ✓ |
| Go to unallocated pool | New certs always start unallocated regardless of org ownership | |
| You decide | Claude picks the best approach | |

**User's choice:** Auto-route to owner
**Notes:** Maintains case continuity for resubmissions.

---

## Assignment Mechanism

| Option | Description | Selected |
|--------|-------------|----------|
| Team lead assigns | Team lead manually assigns orgs to caseworkers from a management view | ✓ |
| Auto-distribute only | System auto-distributes all unallocated certs evenly | |
| Self-assign from pool | Caseworkers pick orgs from an unallocated pool | |
| All three options | Build all three mechanisms | |

**User's choice:** Team lead assigns (primary), but with bulk auto-allocate as well
**Notes:** User specified two modes needed: (1) Bulk auto-allocate where team lead says who needs work and how many cases, system distributes; (2) Ad-hoc MoJ multi-select for smaller volumes. Both from a dedicated management page, not inline.

| Option | Description | Selected |
|--------|-------------|----------|
| Set number per person | Team lead enters how many cases each caseworker should get | ✓ |
| Tick available + even split | Team lead ticks who's available, system splits evenly | |
| Both with toggle | Default to even split but allow override per person | |

**User's choice:** Set number per person
**Notes:** Accounts for part-time workers, experience levels, and availability.

---

## Workload & Capacity View

| Option | Description | Selected |
|--------|-------------|----------|
| Workload + status breakdown | Per-caseworker: total allocated, how many awaiting review / accepted / cancelled | ✓ |
| Simple workload counts | Just total allocated per caseworker with a bar chart | |
| Capacity planning view | Show capacity, current load, and availability | |

**User's choice:** Workload + status breakdown

| Option | Description | Selected |
|--------|-------------|----------|
| Filtered 'My certs' view | Caseworker sees only certs allocated to them | ✓ |
| Main list with highlight | Same list for everyone but allocated certs highlighted | |
| You decide | Claude picks based on existing tab structure | |

**User's choice:** Filtered 'My certs' view

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, deadline indicators | Show time-based pressure alongside workload | |
| No, just counts | Keep it simple with allocation counts only | ✓ |
| You decide | Claude picks based on available data | |

**User's choice:** No, just counts

---

## CoC-specific Logic

| Option | Description | Selected |
|--------|-------------|----------|
| Awaiting review only | Only certs with 'awaiting review' status are allocatable | ✓ (primary) |
| Awaiting review + not submitted | Include not-submitted orgs too | ✓ (secondary) |
| All statuses | Allocate all orgs regardless of status | |

**User's choice:** Awaiting review as primary workflow; not submitted as secondary ad-hoc workflow near deadline
**Notes:** Not-submitted orgs are a separate, later workflow when caseworkers need to contact producers close to the deadline.

| Option | Description | Selected |
|--------|-------------|----------|
| Volume only | Distribute by count — obligation status doesn't change allocation | ✓ |
| Not-met first | Prioritise allocating 'not met' certs first | |
| You decide | Claude picks based on data model | |

**User's choice:** Volume only

| Option | Description | Selected |
|--------|-------------|----------|
| Both list and detail | Show caseworker name on table column and cert detail page | ✓ |
| Detail page only | Only show on cert detail | |
| You decide | Claude picks based on table column space | |

**User's choice:** Both list and detail

---

## Additional Decisions

- **File structure:** Phase 28 uses `v3/m3/` folder (milestone 3), NOT m2. Phase 27 was m2, this increments to m3.

## Claude's Discretion

- Route structure and session key naming for m3
- Allocation storage approach (likely session override pattern)
- Management/overview page layout
- "My certs" filter integration with tab structure
- Whether to reuse v2 allocation.js or create CoC-specific lib

## Deferred Ideas

None — discussion stayed within phase scope
