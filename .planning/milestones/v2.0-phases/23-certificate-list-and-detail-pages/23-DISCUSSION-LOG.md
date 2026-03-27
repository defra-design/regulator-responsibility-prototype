# Phase 23: Certificate list and detail pages - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-24
**Phase:** 23-certificate-list-and-detail-pages
**Areas discussed:** List page layout and columns, Detail page structure, Sorting and status display, Data presentation

---

## List page layout and columns

### List structure

| Option | Description | Selected |
|--------|-------------|----------|
| Single flat table | One table, no tabs, no filters | |
| Two-section page | Split into Submitted / Not yet submitted sections | |
| Tabbed like exploration | Reuse 3-tab pattern from v3 exploration | ✓ |

**User's choice:** Use the same tab approach, sortable table and search as the exploration at `/v3/certificates-of-compliance/certificates-of-compliance`
**Notes:** User specified this directly before options were presented — they knew exactly what they wanted.

### List extras

| Option | Description | Selected |
|--------|-------------|----------|
| Notification badges on tabs | Count badges per tab | ✓ |
| Assign bar and checkboxes | MOJ multi-select with assign button | |
| Strip all extras | Tabs + table + search only | |
| Contact action on Not yet submitted | Contact link in in-progress tab | |

**User's choice:** Keep notification badges only. Strip assign bar, checkboxes, filters, scenario mode, contact action.

### Columns

| Option | Description | Selected |
|--------|-------------|----------|
| Simplify columns | Remove Assigned to / Actioned by, keep Organisation, Type, Obligation, Date | ✓ |
| Match exploration exactly | Keep all columns including assignment | |
| Minimal columns | Organisation + Obligation + Date only | |

**User's choice:** Simplify columns — remove allocation-related columns since allocation is out of scope.

---

## Detail page structure

### Page layout

| Option | Description | Selected |
|--------|-------------|----------|
| Sub-nav like exploration | MoJ sub-nav with MVP sections | |
| Single scrollable page | Stack all sections vertically | ✓ |
| Match exploration exactly | Keep all 4 sub-nav sections | |

**User's choice:** Single scrollable page, but with approved person and contact information in the summary list above materials.
**Notes:** User clarified before options were presented that they wanted approved person and contacts in the header summary list.

### Summary list format

| Option | Description | Selected |
|--------|-------------|----------|
| Combined summary | All fields in one summary list | |
| Two summary lists | Separate lists for certificate info and people | |
| Summary list with sections | Single list with visual breaks between certificate and people sections | ✓ |

**User's choice:** Summary list with sections — visual breaks between certificate info and person/contact info.

---

## Sorting and status display

### Sort mechanism

| Option | Description | Selected |
|--------|-------------|----------|
| MoJ sortable columns | All columns sortable via header click | ✓ |
| Obligation column only | Only obligation status column sortable | |
| Server-side sort dropdown | Dropdown above table for sort order | |

**User's choice:** MoJ sortable columns — same as exploration.

### Status columns on list

| Option | Description | Selected |
|--------|-------------|----------|
| Obligation only on list | Only obligation tags, review status on detail page | |
| Both statuses on list | Two tag columns on every tab | |
| Match exploration per tab | Different columns per tab as exploration does | ✓ |

**User's choice:** Match exploration's per-tab column pattern.

---

## Data presentation

### Materials table

| Option | Description | Selected |
|--------|-------------|----------|
| Reuse exploration table | Same columns: Material, Obligations, Accepted, Outstanding, Status with totals | ✓ |
| Simplified table | Drop Outstanding column | |
| Summary list instead | govukSummaryList per material | |

**User's choice:** Reuse exploration table exactly.

### Content below summary

| Option | Description | Selected |
|--------|-------------|----------|
| Materials only below summary | Just materials table under header | |
| Materials + declaration statement | Declaration section showing compliance/non-compliance + date signed, then materials | ✓ |
| Materials + signer section | Separate signer section below materials too | |

**User's choice:** Materials table plus declaration statement section.

---

## Claude's Discretion

- Route file internal structure and helper organisation
- Declaration statement section format (inset text, summary list, or panel)
- Exact column set per tab (adapt exploration pattern minus allocation columns)
- Session key naming within `mvp-coc-` namespace

## Deferred Ideas

- CSV export to CoC portfolio view — separate todo, not MVP scope
- Full CoC review workflow todo — broader than Phase 23 (list/detail only)
