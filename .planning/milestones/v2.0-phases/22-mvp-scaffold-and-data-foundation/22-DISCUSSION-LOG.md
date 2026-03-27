# Phase 22: MVP scaffold and data foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-24
**Phase:** 22-mvp-scaffold-and-data-foundation
**Areas discussed:** MVP navigation and entry point, Data subset strategy, MVP visual distinction, Session key namespace

---

## MVP navigation and entry point

| Option | Description | Selected |
|--------|-------------|----------|
| Link from v3 regulator-index | Add an 'MVP' section/link on the existing v3 dashboard | ✓ |
| Standalone MVP landing page | Separate page at /v3/mvp/coc/ with its own intro | |
| Both — index link + standalone | MVP has its own landing page but also linked from index | |

**User's choice:** Link from v3 regulator-index
**Notes:** None

| Option | Description | Selected |
|--------|-------------|----------|
| Separate section below exploration | A clear 'MVP prototype' section with heading and link | ✓ (modified) |
| Inline alongside exploration links | MVP link sits next to existing CoC links | |
| You decide | Claude picks the approach | |

**User's choice:** Separate section, but MVP is the first item seen (at the top, before exploration links)
**Notes:** User specified MVP should be the first thing stakeholders see on the page

---

## Data subset strategy

| Option | Description | Selected |
|--------|-------------|----------|
| 8-10 curated orgs | Small set covering key scenarios | |
| All 25 from certificates.json | Use the full dataset | ✓ |
| 12-15 orgs | Middle ground | |

**User's choice:** All 25 from certificates.json
**Notes:** Full dataset simplifies implementation — no whitelist filtering needed

---

## MVP visual distinction

| Option | Description | Selected |
|--------|-------------|----------|
| Same v3 layout, no distinction | MVP uses exact same GOV.UK layout | ✓ |
| Caption or phase banner | Add subtle 'MVP — Increment 1' caption | |
| Different service name in header | Change header to distinguish MVP | |

**User's choice:** Same v3 layout, no distinction
**Notes:** MVP should look like a real service

---

## Session key namespace

| Option | Description | Selected |
|--------|-------------|----------|
| Share v3 currentUser | MVP inherits same Sarah Sheridan caseworker | ✓ |
| MVP-specific default user | Set a different default user for MVP routes | |

**User's choice:** Share v3 currentUser
**Notes:** Simpler and consistent

---

## Claude's Discretion

- Route file internal structure and helper organisation
- Session key naming conventions beyond `mvp-coc-` prefix
- Data loading helper patterns

## Deferred Ideas

None — discussion stayed within phase scope
