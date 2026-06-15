# Phase 29: Scaffold and isolation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-15
**Phase:** 29-scaffold-and-isolation
**Areas discussed:** Persona switching, Empty stub shell, Discoverability, Scaffold scope

---

## Persona switching — mechanism

| Option | Description | Selected |
|--------|-------------|----------|
| Visible toggle | On-screen switcher in the casework header (reusing the allocation view-toggle pattern); flip persona without touching the URL | |
| Persona-picker landing | A "choose your view" interstitial first, then you're in that persona; `?view=` drives it underneath | |
| URL only (`?view=`) | No on-screen control; switch by editing `?view=team-lead` / `?view=caseworker` | ✓ |

**User's choice:** URL only (`?view=`)
**Notes:** Truest to a bare scaffold; an on-screen control can be added later if research needs it.

## Persona switching — persistence

| Option | Description | Selected |
|--------|-------------|----------|
| Sticky in session | `?view=` stored in a `cw-` session key, persists across pages until changed | |
| Stateless (per request) | Persona read fresh from `?view=` each request, default when absent; every link must carry `?view=` | |

**User's choice:** Free-text — *"do it the same way we do in the prototype for allocation - just use string to set caseworker or team lead."*
**Notes:** Resolved by mirroring `app/routes/v3/allocation.js` — `PERSONAS` string map (`:989`) + `applyPersonaForJourney` (`:1044`) writes the persona's `currentUser` into session on route entry. This makes persona sticky via session `currentUser`, re-applied from `?view=` on entry. Supersedes the binary above and confirms the mechanism choice.

## Empty stub shell

| Option | Description | Selected |
|--------|-------------|----------|
| Bare placeholder | `<h1>` + bracketed `[content coming]` per persona; real shell designed later | ✓ |
| Minimal shared shell | Small shared casework layout now (header + persona indicator + section skeleton) | |

**User's choice:** Bare placeholder
**Notes:** Shared header/nav shell deferred to Phase 31 (dashboard) / Phase 33 (queue). Stubs reuse `layouts/v3.njk`.

## Discoverability

| Option | Description | Selected |
|--------|-------------|----------|
| Keep unlinked for now | Direct URL only; add the index card in a later phase once there's content | |
| Link from index now | Add a casework entry to the v3 index immediately, flagged as new | ✓ |

**User's choice:** Link from index now
**Notes:** Surface both persona entry points (as allocation does). Casework is a new top-level area, not a CoC `main/` feature folder, so `iterations.js` change-flags don't apply — add a manual "new" marker.

## Scaffold scope

| Option | Description | Selected |
|--------|-------------|----------|
| Thin scaffold | Routes + bare stubs + persona plumbing + `cw-` constants seeded as needed; `casework-poc.json` + case record stay Phase 30's job | ✓ |
| Fat scaffold | Also stub `casework-poc.json` shape + declare the full `cw-` key set up front | |

**User's choice:** Thin scaffold
**Notes:** Still satisfies SC3 — the `cw-` constants block is the single source of truth from day one, grown per phase. Data file deliberately deferred to the pipeline phase.

---

## Claude's Discretion

- Default landing for `/v3/casework/` with no `?view=` → set to **team-lead** (scheme oversight is the natural entry); flippable.
- Exact `cw-` constant names, route-file internal structure, SCSS partial naming/scoping, and index card copy/placement.

## Deferred Ideas

- Shared casework header/nav shell → Phases 31/33.
- `casework-poc.json` data file + unified cross-process case record → Phase 30.
- Visible persona toggle / persona-picker landing → later, if research needs a non-URL switch.
- 18 keyword-matched todos reviewed but not folded (feature-level UI, unrelated to a no-UI scaffold).
