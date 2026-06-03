# Allocation (team lead) — prototype requirements

> Status: Draft for scoping · Prototype version: v3 · Captured: 2026-06-03
> Purpose: Hand the allocation team-lead prototype design over to business analysts and engineers to scope and build.

## Overview

This is the team-lead view of the certificates and statements of compliance allocation milestone. A team lead oversees the regulator's queue of compliance certificates and statements for the 2026 relevant year and distributes the work to caseworkers in their team.

The page lists every certificate and statement of compliance for a chosen producer type, shows the allocation and review progress across the whole queue, and gives the team lead the tools to share work out: bulk-distribute pending submissions across the team, assign selected cases to one caseworker, unassign cases back into the pool, and reassign an individual case to a different caseworker. A producer-type sub-navigation splits the queue into direct producers and compliance schemes so the team lead can work one stream at a time.

The team lead works alongside a caseworker persona against the same dataset and the same shared allocation state — actions taken by the team lead are reflected in the caseworker's view and vice versa. The caseworker view is covered separately.

## Personas

| Persona | What they do here |
|---|---|
| Team lead (Rachel Adams, Environment Agency) | Oversees the certificate/statement queue. Sees allocation and review progress at a glance, bulk-distributes pending submissions to caseworkers, assigns selected cases to a caseworker, unassigns cases back to the pool, and reassigns an individual case. Can also open a case to view detail, add case notes, and see previous years. |
| Caseworker (Sarah Sheridan, Environment Agency) | Picks up and reviews cases (self-assign, accept, cancel). Shares the same dataset and allocation state. Covered in a separate requirements doc. |

## Prototype links

| Page / view | URL |
|---|---|
| Team-lead list — Pending tab (default) | http://localhost:3000/v3/certificates-of-compliance/allocation/team-lead/certificates#pending |
| Team-lead list — compliance schemes stream | http://localhost:3000/v3/certificates-of-compliance/allocation/team-lead/certificates?producer-type=compliance-scheme#pending |
| Team-lead list — Accepted tab | http://localhost:3000/v3/certificates-of-compliance/allocation/team-lead/certificates#accepted |
| Team-lead list — Not submitted tab | http://localhost:3000/v3/certificates-of-compliance/allocation/team-lead/certificates#not-submitted |
| Certificate / statement detail | http://localhost:3000/v3/certificates-of-compliance/allocation/team-lead/certificate-details?orgId=100032 |
| Distribute pending submissions (step 1 — settings) | http://localhost:3000/v3/certificates-of-compliance/allocation/distribute-settings |
| Distribute pending submissions (step 2 — review) | http://localhost:3000/v3/certificates-of-compliance/allocation/distribute-review |
| Assign selected cases to a caseworker (picker) | http://localhost:3000/v3/certificates-of-compliance/allocation/team-lead/assign-to-caseworker |
| Reassign an individual case | http://localhost:3000/v3/certificates-of-compliance/allocation/team-lead/reassign-case?orgId=100032 |

## High-level requirements

- **View certificates and statements of compliance for a relevant year** in a single queue.
- **View direct producers and compliance schemes in separate streams** via a producer-type sub-navigation.
- **See allocation and review progress for the whole queue** — counts of submissions that are not submitted, pending, and accepted, plus totals for submissions to action and total allocated.
- **Filter the queue by review status** using tabs: Assigned to me, Pending, Accepted, Not submitted.
- **Search the queue by organisation name or ID.**
- **See who each case is currently assigned to** (caseworker name, or "Unallocated").
- **Bulk-distribute pending submissions across the team** — set how the unallocated pool is split between caseworkers, then review before confirming.
- **Assign one or more selected cases to a single caseworker** via multi-select and a caseworker picker.
- **Unassign one or more selected cases** back into the unallocated pool.
- **Reassign an individual case to a different caseworker.**
- **See each caseworker's current workload** (cases awaiting review and total allocated) when assigning or reassigning, to inform the choice.
- **Open a case to view its detail** — obligation/compliance status, material breakdown, and previous years' history.
- **Add and view case notes** against a case (shared, append-only log visible to all personas).
- **Re-sort the queue by any column** (organisation, assignee, percentage met, date submitted), with a sensible default sort per tab.

## Screenshots

### Team-lead list — Pending tab (default landing)
![Team-lead pending list with progress stats and pending submissions table](/public/images/requirements/allocation-team-lead/team-lead-pending.png)
The default view: 2026 relevant year heading, search, producer-type sub-nav, the allocation-progress stat panel (Not submitted / Pending / Accepted, plus Submissions to action and Total allocated), the Distribute pending submissions button, and the multi-select Pending table with Assign / Unassign actions.

### Team-lead list — compliance schemes stream
![Team-lead list filtered to compliance schemes showing Regulation 43 and Recycling obligations columns](/public/images/requirements/allocation-team-lead/team-lead-compliance-schemes.png)
The same page filtered to the compliance-schemes stream. The table swaps the direct-producer columns for Regulation 43 and Recycling obligations columns appropriate to statements of compliance.

### Certificate / statement detail
![Certificate of compliance detail page for a single organisation](/public/images/requirements/allocation-team-lead/team-lead-certificate-details.png)
A single case opened from the list — obligation status, material breakdown, previous years, and case notes, with the team-lead reassign action available.

### Distribute pending submissions — settings (step 1)
![Distribute settings page for splitting the unallocated pool across caseworkers](/public/images/requirements/allocation-team-lead/distribute-settings.png)
Step 1 of the bulk-distribute flow: choose how the unallocated pending pool is split across the team's caseworkers.

### Reassign an individual case
![Reassign case picker listing caseworkers with their current workload](/public/images/requirements/allocation-team-lead/reassign-case.png)
Single-case reassign picker — choose which caseworker the case should sit with; each name shows their current workload (cases awaiting review and total).

## Journey

- Team lead lands on the list (Pending tab) for the default direct-producers stream.
- Reads the progress stats to understand queue load and allocation state.
- Switches producer-type stream (direct producers / compliance schemes) and/or status tab as needed; can search by organisation.
- Distributes work, via one of:
  - **Bulk distribute** → distribute settings (step 1) → distribute review (step 2) → confirm → back to list with confirmation.
  - **Assign selected** → multi-select cases on a tab → caseworker picker → confirm → back to list with confirmation.
  - **Unassign selected** → multi-select cases → unassign → back to list with confirmation.
- Opens an individual case for detail → can add a case note, or **reassign** the case to a different caseworker → back to detail/list with confirmation.

## Notes for scoping

- **Shared allocation state.** Team lead and caseworker operate on one shared allocation map and one shared review-status store. An assign/unassign/reassign by the team lead is immediately visible to the caseworker, and a caseworker's self-assign/accept/cancel is visible to the team lead. Build needs a single source of truth for allocation and review status, not per-persona copies.
- **Persona / access control is not modelled.** The prototype switches persona by URL with no real authentication or RBAC. Who can distribute/assign/unassign/reassign vs only review must be defined for the real build.
- **Team scope.** The prototype is scoped to one regulator team (Environment Agency, compliance-schemes team) with a fixed set of caseworkers. How teams, regions, and the four regulators (EA, NRW, SEPA, NIEA) map to allocation scope is an open question.
- **Seeded starting state.** The prototype seeds a realistic allocation distribution on first visit (a slice assigned to the demo caseworker, the rest spread across the team). Real allocation state would come from the system of record.
- **Relevant year is fixed.** The page is hard-set to the 2026 relevant year. Year selection / multi-year handling is not in the prototype.
- **Distribute step 2 (review) requires in-flight state.** The distribute-review page only renders after step 1 has staged a proposed split; it cannot be linked to directly without that session state.
- **Cancelled cases sit outside the progress buckets.** When a case is cancelled a new "Not submitted" record is created for re-submission, so cancelled cases are treated as historical and excluded from the Not submitted / Pending / Accepted counts. Confirm this lifecycle is the intended real-world behaviour.
- **Open question:** is there a need for an audit trail of who distributed/assigned/reassigned what and when, beyond the case notes log? The prototype does not surface allocation history.
