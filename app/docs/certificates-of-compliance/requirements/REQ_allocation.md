# Allocation — CSOC requirements

> Status: Draft for scoping · Prototype version: v3 · Captured: 2026-06-03
> Purpose: Hand the allocation prototype design over to business analysts and engineers to scope and build.

## Contents

- [Overview](#overview)
- [Personas](#personas)
- [Functional requirements](#functional-requirements)
- [Journeys](#journeys)
- [Prototype links](#prototype-links)
- [Screenshots](#screenshots)



## Overview

This feature covers the allocation of certificates and statements of compliance (CSOC) for the 2026 relevant year. Two regulator personas — a team lead and a caseworker — share a single allocation and review-status store. Both see the same list of submissions and the same allocation state in real time.

The list is split by producer type (direct producers / compliance schemes) and filtered by review status using tabs. Both personas can search, sort, and open individual cases. Only the team lead can distribute, assign work and track the progress of submissions.

## Personas

| Persona | Organisation | Role |
|---|---|---|
| Team lead  | Environment Agency | Oversees the queue. Distributes, assigns, and unassigns cases. Adds case notes. Does not review. |
| Caseworker | Environment Agency | Claims and reviews cases. Accepts or cancels submissions. Adds case notes. Cannot distribute or unassign. |



## Functional requirements

High-level requirements grouped by who can do what. IDs are stable so they can be referenced.

### Shared (SH)

| ID | Requirement | Description |
|---|---|---|
| SH-1 | View the full case list | See all certificates and statements of compliance for the relevant year in one list. |
| SH-2 | Filter by producer type | Switch between direct producers and compliance schemes. |
| SH-3 | Filter by review status | Filter the list using tabs: Pending, Accepted, Not submitted, Assigned to me. |
| SH-4 | Search the list | Find a submission by organisation name or ID. |
| SH-5 | Sort the list | Sort by any column, with a sensible default sort for each tab. |
| SH-6 | Open a case | Open a case to see its full detail: status, material breakdown, history, and notes. |
| SH-7 | Add a case note | Add a shared note to a case, visible to the whole team. |

### Team lead only (TL)

| ID | Requirement | Description |
|---|---|---|
| TL-1 | See allocation and review progress | View counts by status, plus submissions to action and total allocated. |
| TL-2 | Distribute pending submissions | Split the unallocated pending pool across caseworkers, then review and confirm. |
| TL-3 | Assign selected cases to a caseworker | Multi-select cases and assign them to one caseworker. |
| TL-4 | Unassign selected cases | Return selected cases to the unallocated pool. |

### Caseworker only (CW)

| ID | Requirement | Description |
|---|---|---|
| CW-1 | Land on "Assigned to me" by default | Open the list on the caseworker's own cases, across every status. |
| CW-2 | Self-assign unallocated cases | Claim one or more unallocated cases from the Pending tab. Cannot assign to others or bulk-distribute. |
| CW-3 | Accept a certificate or statement | Record that a submission meets requirements. |
| CW-4 | Cancel a certificate or statement | Cancel with a reason; creates a new "Not submitted" record so the producer can resubmit. |


## Journeys

### Team lead

1. Arrives at the Pending tab (direct producers, default). Reads the progress stats.
2. Switches between direct producers / compliance schemes and status tabs as needed.
3. Distributes work: clicks "Distribute", sets counts per caseworker, reviews the proposed split, confirms.
4. Or assigns selected cases: selects rows, clicks "Assign to caseworker", picks a caseworker, confirms.
5. Or unassigns selected cases: selects rows, clicks "Unassign", confirms.
6. Opens a case to add a note.

### Caseworker

1. Arrives on the "Assigned to me" tab — their current cases.
2. Switches to the Pending tab to find unallocated work; selects one or more rows and claims them with "Assign to me".
3. Opens a case to review it: reads the obligation/compliance status, material breakdown, Regulation 43 (if applicable), previous years.
4. Accepts the certificate/statement, or cancels it (selects a reason, reviews the check page, previews the email if needed, confirms).
5. Adds case notes at any point from the detail page.


## Prototype links

### Team lead

| Page / view | URL |
|---|---|
| List — Pending tab (default) | http://localhost:3000/v3/certificates-of-compliance/allocation/team-lead/certificates#pending |
| List — compliance schemes stream | http://localhost:3000/v3/certificates-of-compliance/allocation/team-lead/certificates?producer-type=compliance-scheme#pending |
| List — Accepted tab | http://localhost:3000/v3/certificates-of-compliance/allocation/team-lead/certificates#accepted |
| List — Not submitted tab | http://localhost:3000/v3/certificates-of-compliance/allocation/team-lead/certificates#not-submitted |
| Certificate / statement detail | http://localhost:3000/v3/certificates-of-compliance/allocation/team-lead/certificate-details?orgId=100032 |
| Distribute pending submissions (step 1 — settings) | http://localhost:3000/v3/certificates-of-compliance/allocation/distribute-settings |
| Distribute pending submissions (step 2 — review) | http://localhost:3000/v3/certificates-of-compliance/allocation/distribute-review |
| Assign selected cases to a caseworker (picker) | http://localhost:3000/v3/certificates-of-compliance/allocation/team-lead/assign-to-caseworker |

### Caseworker

| Page / view | URL |
|---|---|
| List — Assigned to me (default) | http://localhost:3000/v3/certificates-of-compliance/allocation/caseworker/certificates |
| List — Pending tab (claim work) | http://localhost:3000/v3/certificates-of-compliance/allocation/caseworker/certificates?tab=pending |
| List — compliance schemes stream | http://localhost:3000/v3/certificates-of-compliance/allocation/caseworker/certificates?producer-type=compliance-scheme |
| Certificate / statement detail | http://localhost:3000/v3/certificates-of-compliance/allocation/caseworker/certificate-details?orgId=107643 |
| Accept a certificate | http://localhost:3000/v3/certificates-of-compliance/allocation/caseworker/accept-certificate?orgId=107643 |
| Cancel a certificate (step 1 — reason) | http://localhost:3000/v3/certificates-of-compliance/allocation/caseworker/cancel-certificate?orgId=107643 |



## Screenshots

### Team lead — Pending tab (default landing)
![Team-lead pending list with progress stats and pending submissions table](/public/images/requirements/allocation-team-lead/team-lead-pending.png)
The default view shows the 2026 relevant year, search, the producer-type filter, allocation-progress stats (Not submitted / Pending / Accepted, plus Submissions to action and Total allocated), the Distribute button, and the Pending table with multi-select and Assign / Unassign actions.

### Team lead — compliance schemes stream
![Team-lead list filtered to compliance schemes showing Regulation 43 and Recycling obligations columns](/public/images/requirements/allocation-team-lead/team-lead-compliance-schemes.png)
The same page filtered to compliance schemes. The table shows Regulation 43 and Recycling obligations columns instead of the direct-producer columns.

### Team lead — certificate / statement detail
![Certificate of compliance detail page for a single organisation](/public/images/requirements/allocation-team-lead/team-lead-certificate-details.png)
A case opened from the list, showing obligation status, material breakdown, previous years, and case notes.

### Team lead — distribute pending submissions (step 1)
![Distribute settings page for splitting the unallocated pool across caseworkers](/public/images/requirements/allocation-team-lead/distribute-settings.png)
Step 1: split the unallocated pending pool across the team's caseworkers.

### Caseworker — Assigned to me (default landing)
![Caseworker list showing the Assigned to me tab with their own cases](/public/images/requirements/allocation-caseworker/caseworker-assigned-to-me.png)
The caseworker's view of their own cases, with search, the producer-type filter, and status tabs.

### Caseworker — Pending tab (claim work)
![Caseworker Pending tab showing unallocated cases with an Assign to me action](/public/images/requirements/allocation-caseworker/caseworker-pending.png)
The Pending tab shows unallocated cases. The caseworker can select one or more and claim them with "Assign to me".

### Caseworker — certificate / statement detail
![Caseworker certificate detail with Accept and Cancel actions](/public/images/requirements/allocation-caseworker/caseworker-certificate-details.png)
A case opened for review, showing obligation status, material breakdown, previous years, and case notes. The caseworker can accept or cancel it.
