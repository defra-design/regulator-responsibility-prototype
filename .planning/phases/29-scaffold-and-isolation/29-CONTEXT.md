# Phase 29: Scaffold and isolation - Context

**Gathered:** 2026-06-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Lock the casework module's namespace, folder structure, route registration, `cw-*` session-key constants, and persona plumbing **before any feature work**, so isolation and session-key discipline are designed in, not retrofitted.

This phase delivers a **fourth isolated v3 module** that renders empty persona stubs and proves the structure works. No feature UI is built here — that is Phases 30–35.

**In scope:** route module `routes/v3/casework.js` registered with one line in `routes/v3/index.js`; `views/v3/casework/` folder with bare persona stubs; `?view=` persona plumbing (team-lead / caseworker); a `cw-` session-key constants module; an index link.

**Out of scope (later phases):** the `casework-poc.json` data file and unified cross-process case record (Phase 30); any dashboard, queue, allocation, or auto-approval UI (Phases 31–34); the shared casework header/nav shell (emerges in Phases 31/33).

**Requirement:** E2E-03 — the casework area is fully isolated and does not modify or break CoC main, CoC allocation, or the per-process allocation tools.
</domain>

<decisions>
## Implementation Decisions

### Persona switching & plumbing
- **D-01:** Mirror the **allocation persona pattern**. Create a casework `PERSONAS` map keyed by the strings `team-lead` and `caseworker` (each holding a `currentUser` object), plus an `applyPersonaForJourney`-style helper that writes the matched persona's `currentUser` into `req.session.data['currentUser']` on route entry. Pattern source: `app/routes/v3/allocation.js:989` (the `PERSONAS` map) and `:1044` (`applyPersonaForJourney`). User direction, verbatim: *"do it the same way we do in the prototype for allocation — just use string to set caseworker or team lead."*
- **D-02:** Persona is supplied via the **`?view=team-lead|caseworker` querystring** (roadmap SC2). **No visible on-screen toggle** in this phase. Persona is effectively sticky because it lives in session `currentUser` and is re-applied from `?view=` on each route entry — identical to allocation's behaviour.
- **D-03:** **Default landing** — `/v3/casework/` with no `?view=` resolves to the **team-lead** view (scheme oversight is the natural entry point). Set as a sensible default; easily flipped later.

### Empty stub shell
- **D-04:** Each persona renders a **bare placeholder** — an `<h1>` plus a bracketed `[content coming]` placeholder token (per CLAUDE.md placeholder-copy rule) — reusing the existing `app/views/layouts/v3.njk` layout. **No shared casework header/nav shell** is built yet; it is designed when the team-lead dashboard (Phase 31) and caseworker queue (Phase 33) land. Truest to a no-UI scaffold.

### Discoverability
- **D-05:** **Link `/v3/casework/` from the v3 index now, flagged as new.** Surface both persona entry points (mirroring how allocation exposes its personas). Implementation note: casework is a **new top-level area**, not a CoC `main/` feature folder, so `app/lib/iterations.js`'s automated change-flags do **not** apply — add the index card/link with an explicit "new" marker by hand.

### Scaffold scope (thin)
- **D-06:** Phase 29 delivers exactly: `casework.js` route module (registered one line in `routes/v3/index.js`), `views/v3/casework/` with bare persona stubs, persona plumbing, and a `cw-` session-key **constants module** seeded with only what the scaffold needs (e.g. persona), to be grown per later phase. The constants block is the single source of truth from day one (satisfies SC3).
- **D-07:** `app/data/casework-poc.json` and the unified cross-process case record are **explicitly out of Phase 29** — they belong to Phase 30 (pipeline), which owns the case record.
- **D-08:** **Isolation discipline (E2E-03):** the casework area reads/writes **only** `cw-` session keys and never reads or writes `coc-`, `mvp-coc-`, `m3-`, `mr3-`, or `v2-allocations`. It never imports from CoC main, CoC allocation, or the per-process allocation tools; it **deep-links out only**. After registration, CoC main, CoC allocation, and the per-process allocation tools must all still load and work unchanged (SC4).

### Claude's Discretion
- Exact `cw-` constant names and the route file's internal structure.
- SCSS partial naming/scoping — follow the `_v3.scss` pattern (a `_v3-casework.scss` partial scoped under a `.casework` wrapper, imported in `application.scss`) if any styling is needed for the stubs.
- Precise index card copy and placement — use bracketed placeholder copy per CLAUDE.md.
- The team-lead default landing (D-03) is set but flippable.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope & requirements
- `.planning/ROADMAP.md` § "Phase 29: Scaffold and isolation" — goal + the 4 success criteria (URL/folder, `?view=` persona, `cw-*` constants + no foreign keys, existing tools unchanged).
- `.planning/REQUIREMENTS.md` — **E2E-03** (full isolation), and the "Modifying CoC main / allocation / per-process tools" out-of-scope boundary.
- `.planning/PROJECT.md` — v4.0 milestone scope; the "fourth isolated module (`routes/v3/casework.js`, `views/v3/casework/`, `data/casework-poc.json`, `cw-*` session keys); deep-links out, never imports" decision.

### Persona pattern to mirror (most important)
- `app/routes/v3/allocation.js:989` — the `PERSONAS` string-keyed map (`team-lead` / `caseworker` → `currentUser`).
- `app/routes/v3/allocation.js:1044` — `applyPersonaForJourney(req, key)` — sets `currentUser` from the string. **This is the exact pattern to copy.**
- `app/views/v3/certificates-of-compliance/allocation/includes/view-toggle.njk` — the snapshot-stable `?view=` querystring switch precedent (casework uses `?view=` for persona; no visible toggle).

### Isolation/namespace precedent (the v3.0 MVP scaffold did this for `mvp-coc-`)
- `.planning/milestones/pre-v4.0-research/SUMMARY.md` § "Phase 1: Scaffold and foundation" + "Critical Pitfalls 1–3" — namespace-before-code discipline (session pollution, URL collision, route conflict), directly analogous to `cw-` isolation.
- `app/routes/v3/main-coc.js` + `app/views/v3/certificates-of-compliance/main/` — a live isolated-module precedent to copy in structure.

### Route registration & index link
- `app/routes/v3/index.js` — the one-line `registerCaseworkRoutes(router)` registration point; also the default-`currentUser` middleware (note: persona plumbing must set `currentUser` per route like allocation, not rely on this default).
- `app/views/index.njk` + `app/routes.js` (index render, ~line 506) + `app/lib/iterations.js` — the milestone-card / change-flag mechanism for the index link (manual "new" marker for the casework top-level area).

### Layout, styling, conventions
- `app/views/layouts/v3.njk` — the layout the bare stubs reuse.
- `app/assets/sass/_v3.scss` + `app/assets/sass/application.scss` — scoped-partial SCSS pattern.
- `CLAUDE.md` — routes-vs-templates separation, POST-redirect version prefix, placeholder-copy rule, session conventions, "never modify main/" and "self-contained features" principles.
- `app/views/v3/VERSION.md` — read before working in v3.
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **Allocation persona machinery** (`allocation.js:989` `PERSONAS`, `:1044` `applyPersonaForJourney`): copy the shape into casework — string-keyed map → `currentUser`, applied on route entry.
- **`?view=` querystring switch** (`allocation/includes/view-toggle.njk`): the querystring-driven, snapshot-stable switching precedent; casework drives persona off `?view=`.
- **v3 layout** (`layouts/v3.njk`): bare stubs render inside it — no new layout file.
- **Route-module registration pattern** (`routes/v3/index.js`): every module exports `registerXxxRoutes(router)` and is registered with one line; casework follows suit.
- **`main-coc.js` + `main/`**: working example of an isolated v3 module with its own namespaced session prefix.

### Established Patterns
- **Session-key prefixes are the isolation boundary.** Existing live prefixes: `coc-`, `mvp-coc-`, `m3-` (CoC allocation), `mr3-` (registration allocation), `v2-allocations`. Casework introduces a **new `cw-` prefix** and touches none of the others — this is the core of E2E-03.
- **Persona = `currentUser` in session.** Allocation writes the persona's `currentUser` per route; casework mirrors this, so persona is "sticky" via session without a visible toggle.
- **SCSS is scoped per version** under a `.{version}` wrapper and imported into `application.scss`.

### Integration Points
- `routes/v3/index.js` — add the one `registerCaseworkRoutes(router)` line.
- `app/views/index.njk` — add the casework card/link with a manual "new" marker.
- Session `currentUser` — set by the persona helper on casework route entry.
</code_context>

<specifics>
## Specific Ideas

- User's explicit reference for persona handling: *"do it the same way we do in the prototype for allocation — just use string to set caseworker or team lead."* → the `allocation.js` `PERSONAS` + `applyPersonaForJourney` pattern is the canonical model, supplied via `?view=`.
- No visible persona toggle wanted in this phase — switch by editing `?view=` in the URL (true bare scaffold).
</specifics>

<deferred>
## Deferred Ideas

- **Shared casework header/nav shell** — deliberately deferred to when the dashboard (Phase 31) and queue (Phase 33) land. Not a new capability, just sequencing; the scaffold stays bare.
- **`casework-poc.json` data file + unified cross-process case record** — owned by Phase 30 (pipeline).
- **Visible persona toggle / persona-picker landing** — not built now; can be added later if research needs a non-URL way to switch persona.

### Reviewed Todos (not folded)
- 18 pending todos were auto-matched to Phase 29 by keyword (`views`, `routes`, `index`), but all are **feature-level UI items** (commenting system, sitemap, org-level allocation, index redesign, PRN/CoC features, etc.) unrelated to a no-UI scaffold/isolation phase. **None folded** — they belong to other phases/workstreams.
</deferred>

---

*Phase: 29-scaffold-and-isolation*
*Context gathered: 2026-06-15*
