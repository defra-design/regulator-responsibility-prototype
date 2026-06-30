# Phase 32: Allocation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-30
**Phase:** 32-allocation
**Areas discussed:** Single-assign entry and flow, Batch-assign pattern, Reassign and unassign surface, Post-assign feedback

---

## Single-assign entry and flow

### Where should 'Assign' appear?

| Option | Description | Selected |
|--------|-------------|----------|
| Cases list row only | 'Assign' link in the action column of each row in cases.njk — team lead stays in context | ✓ |
| Do-next list + cases list | Assign links in both the top-5 do-next panel and the cases list rows | |
| Dashboard workload panel | Assign from the per-caseworker panel | |

**User's choice:** Cases list row only

---

### What does the single-assign flow look like?

| Option | Description | Selected |
|--------|-------------|----------|
| Dedicated picker page — radio per caseworker | GOV.UK radio-button page listing mock caseworkers, pre-selected for reassign | ✓ |
| Inline action — hidden panel or accordion | Expand a hidden panel within the row (no new page) | |
| You decide | Leave the flow shape to the planner | |

**User's choice:** Dedicated picker page — radio per caseworker

---

### After assigning, where does the team lead land?

| Option | Description | Selected |
|--------|-------------|----------|
| Back to the cases list | Redirect to cases.njk with a success notification banner | ✓ |
| A dedicated confirmation page | Full GOV.UK confirmation page before returning to the list | |

**User's choice:** Back to the cases list

---

## Batch-assign pattern

### What's the batch-assign entry point?

| Option | Description | Selected |
|--------|-------------|----------|
| MoJ multi-select on the cases list | Checkbox column + 'Assign selected' toolbar on cases.njk | ✓ |
| Separate batch-assign page | Dedicated 'Select cases to assign' page, then pick caseworker | |
| You decide | Leave the batch entry point to the planner | |

**User's choice:** MoJ multi-select on the cases list

---

### What happens after clicking 'Assign selected'?

| Option | Description | Selected |
|--------|-------------|----------|
| Same radio picker page as single-assign | Reuse the caseworker picker page; applies chosen caseworker to all selected | ✓ |
| A batch-specific 'confirm assignment' page | Summary page listing N selected cases + chosen caseworker before committing | |
| You decide | Leave the batch confirm flow to the planner | |

**User's choice:** Same radio picker page as single-assign

---

## Reassign and unassign surface

### What does the picker page show when a case is already assigned?

| Option | Description | Selected |
|--------|-------------|----------|
| Pre-selected radio + unassign option on same page | Current caseworker pre-selected; 'Unassign' radio option at the bottom | ✓ |
| Separate 'Reassign' and 'Unassign' links/actions | Different entry points or pages for each action | |
| You decide | Leave the reassign/unassign surface to the planner | |

**User's choice:** Pre-selected radio + unassign option on same page

---

### What label does the action link use?

| Option | Description | Selected |
|--------|-------------|----------|
| 'Assign' always, regardless of state | Simpler — picker page handles both cases | |
| 'Assign' when unassigned, 'Change' when assigned | GOV.UK 'change' pattern language for editing an existing assignment | ✓ |
| You decide | Leave the link label to the planner | |

**User's choice:** 'Assign' when unassigned, 'Change' when assigned

---

## Post-assign feedback

### How should the team lead be informed that the assignment was saved?

| Option | Description | Selected |
|--------|-------------|----------|
| Success notification banner on return to cases list | Session-flashed govukNotificationBanner; fast for rapid allocation | ✓ |
| Full GOV.UK confirmation page | Dedicated confirmation page with 'Back to cases' link | |
| You decide | Leave the feedback approach to the planner | |

**User's choice:** Success notification banner on return to cases list

---

### Should the banner be specific or generic?

| Option | Description | Selected |
|--------|-------------|----------|
| Specific — name who was assigned or unassigned | e.g. '[Case] assigned to [Caseworker name]' or '[Case] unassigned' | ✓ |
| Generic — just confirm success | e.g. 'Assignment saved' | |
| You decide | Leave banner copy to the content designer | |

**User's choice:** Specific — name who was assigned or unassigned

---

## Claude's Discretion

- Exact route paths and view filenames for the picker page
- Session keys for `ASSIGN_PENDING` and `ASSIGN_FLASH`
- MoJ multi-select module wiring details (separate data-module wrapper)
- Exact notification banner copy (content designer to finalise)

## Deferred Ideas

- Full caseworker work queue (Phase 33)
- Auto-approval log, spot-check, reversal (Phase 34)
- End-to-end wiring verification (Phase 35)
