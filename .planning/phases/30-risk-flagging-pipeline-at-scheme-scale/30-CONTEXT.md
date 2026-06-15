# Phase 30: Risk-flagging pipeline at scheme scale - Context

**Gathered:** 2026-06-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the **unified cross-process case record** (data model) plus the **copied signal engine** run across all four processes (packaging data, registration, approved/delegated person, certificate of compliance), producing one consistent, computable source of truth that every later phase reads.

The phase delivers: a self-contained `casework-poc.json` scheme dataset, a casework lib that runs the copied signal engine live over that data to derive per-process signals and cases, and a computable **auto-approvable (no signals) vs flagged** split keyed by `<process>-<orgId>-<period>`. Each flag states in plain language what was noticed and why, with a link to verify it — no opaque score. Flagged cases are routed to the team lead.

**In scope:** the `casework-poc.json` data file (~40 producers, per-process current + prior-year figures); a casework lib copying `buildSignals` / `buildCompareRows` from the org single view POC and generalising them to all four processes; the case model + auto-vs-flagged split; provisional thresholds config; a dev-only debug dump to verify the computation; `cw-` session/constant additions as needed.

**Out of scope (later phases):** the team-lead dashboard UI and its two visual variants (Phase 31); allocation (Phase 32); the caseworker work queue (Phase 33); auto-approval action, the auto-approved log, spot-check, reversal, and the orchestration audit trail (Phase 34); end-to-end wiring (Phase 35). Real analysis logic — all analysis is **mocked** for user research.

**Requirements:** FLAG-01, FLAG-02, FLAG-03, FLAG-04.

</domain>

<decisions>
## Implementation Decisions

### Mock data — source, scale, split
- **D-01:** **New self-contained `casework-poc.json`.** Generate a fresh, isolated data file of producers, each carrying the per-process **current + prior-year figures** the engine needs. Generated via the `mock-data-builder` agent, respecting the project's domain invariants (annual-cycle timing, obligation-status rules, persons schema). True to Phase 29's "casework owns `casework-poc.json`" decision ([[project-architecture]]) and the org single view POC's self-contained precedent. Keeps E2E-03 isolation clean. **Not** read from the existing shared data files at runtime — those are reference-only for realistic names/periods/figures (read for shape, not consumed live).
- **D-02:** **Scale ≈ 40 producers, ~75% clean / ~25% flagged** (≈10 flagged cases). Big enough to make scheme-scale dashboards and a populated cross-process queue feel real while the **cleared majority stays clearly visible** alongside the flagged minority. This split drives every downstream dashboard number (Phase 31) and the queue (Phase 33), so it is the load-bearing data decision for the whole milestone.

### Signal engine
- **D-03:** **Copy the engine into a casework lib and run it live.** Copy `buildSignals` and `buildCompareRows` from `app/routes/v3/org-single-view-poc.js` into a casework lib. Store per-process figures + prior years in `casework-poc.json`; the lib computes signals, cases, and the auto-vs-flagged split **at request time**. Truest to the goal's "run the copied signal engine at scheme scale", gives one code source of truth, and keeps thresholds tweakable (supports FLAG-04). Verdicts are **not** pre-baked into the data file.

### Per-process signals
- **D-04:** **Keep the existing engine signals** for the three processes the POC already covers, generalised from one producer to all producers:
  - **Packaging data** — failed automated file check (red); sharp ±20% year-on-year movement (red/amber); changed/resubmitted after first review (amber); submitted late (amber).
  - **Certificate of compliance / PRN** — behind the expected PRN purchase pace (red); a prior certificate outcome of "not met" (amber).
  - **Registration** — a registration decision outstanding for ≥ ~3 months (amber).
- **D-05:** **Approved/delegated person — new signal:** a **Companies House mismatch on the named person** flags the case (red), reusing the prototype's existing CH validation concept (`companies-house.js` / `person-validator.js`). This fills the gap where the current engine has no AP signal type, and fits the established CH-validation story without a new concept.

### Case model (locked by roadmap SC3 — recorded for downstream agents)
- **D-06:** A **case** is keyed by `<process>-<orgId>-<period>` — i.e. one process's submission for one org in one period. Multiple signals within that unit **collapse into a single case item**. A producer can therefore hold up to ~4 cases (one per process). Auto-approvable = a `<process>-<orgId>-<period>` unit with **zero signals**; flagged = one or more signals. The computable split is over these case units.

### Flag shape (locked by roadmap FLAG-02 — recorded for downstream agents)
- **D-07:** Every flag states, in **plain language, what was noticed and why**, carries a severity (red "Investigate" / amber "Check"), and a **link to verify it** — deep-linking out to the relevant org single view / review journey per process. **No opaque single risk score.** The POC signal object shape `{ severity, title, detail, href, linkText, tag }` already is this contract — preserve it.

### Routing (locked by roadmap FLAG-03 — recorded for downstream agents)
- **D-08:** Flagged cases are **routed to the team lead** (the model marks them as team-lead-bound). The dashboard that surfaces this is Phase 31; Phase 30 produces the routed data.

### Provisional thresholds (FLAG-04)
- **D-09:** **Single provisional thresholds config** in the casework lib — all thresholds (±20% variance, the 10-tonne absolute-change floor, PRN pace %, the months-waiting registration cutoff, etc.) live in one clearly-commented config object, **each labelled provisional / awaiting sign-off**, exposed so a later UI can show and change them. (Runtime override via a `cw-` session key was considered and deferred — see Deferred Ideas.)

### Output surface
- **D-10:** **Model-only + dev-only debug dump.** Phase 30 ships the casework lib + `casework-poc.json` exposing the case list and auto-vs-flagged split, plus a **lightweight dev-only debug view** (e.g. a `?debug=cases` JSON dump) to verify the computation proves SC3. The Phase 29 persona stubs **stay bare**; Phase 31 builds the real dashboard. No throwaway presentable UI in this phase.

### Isolation (locked by E2E-03 — carried from Phase 29)
- **D-11:** The casework area reads/writes **only `cw-` session keys**, never reads/writes `coc-`, `mvp-coc-`, `m3-`, `mr3-`, or `v2-allocations`, and **never imports** from CoC main, CoC allocation, or the per-process allocation tools — it **deep-links out only**. The engine code is **copied**, not imported. Extend the `cw-` `SESSION_KEYS` constants block (single source of truth in `casework.js`) with anything new this phase needs.

### Claude's Discretion
- Exact casework lib file name(s) and internal structure; exact `cw-` constant/session-key names added this phase.
- Exact field names in the case record and the `casework-poc.json` schema.
- Exact dev debug route/param.
- The precise set of `cw-` threshold constant names and their grouping.
- Severity mapping (red/amber) per signal, following the existing engine's choices.
- The exact verify-link targets per process (which existing review journey / org single view section each deep-links to).
- A consistent `<period>` token across processes (data year for packaging, compliance year for CoC, registration year, AP application period) — define and document it.
- How `mock-data-builder` shapes the ~40 producers so the ~75/25 split and per-process signal mix come out coherent and domain-valid.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope & requirements
- `.planning/ROADMAP.md` § "Phase 30: Risk-flagging pipeline at scheme scale" — goal + the 4 success criteria (analyse all four processes vs prior years; plain-language reason + verify link, no score; computable auto-vs-flagged split keyed `<process>-<orgId>-<period>` with signals collapsed to one case item; route flagged to team lead, ±20% provisional).
- `.planning/REQUIREMENTS.md` — FLAG-01..FLAG-04; the four-process definition; Out of Scope (no auto-reject, no "approve all flagged", no opaque score, mocked analysis, don't modify CoC/allocation tools).
- `.planning/PROJECT.md` — v4.0 milestone; "Risk-led flagging pipeline … reuses the org single view POC signal engine at scheme scale"; isolated casework module decision.
- `.planning/phases/29-scaffold-and-isolation/29-CONTEXT.md` — Phase 29 isolation discipline, `cw-` keys, persona plumbing, and the explicit deferral of `casework-poc.json` + the unified case record to Phase 30 (D-07 there).

### The signal engine to copy (most important)
- `app/routes/v3/org-single-view-poc.js` — **THE engine source.** `buildCompareRows` (~line 224 — ±20% year-on-year flag with a 10-tonne absolute-change floor) and `buildSignals` (~line 361 — failed checks, PRN pace, sharp YoY movement, resubmission, late, not-met history, registration awaiting decision). Copy and generalise these.
- `app/data/org-single-view-poc.json` — the self-contained single-producer data shape to scale up (sections: `registration`, `packagingData`, `prnPurchase`, `approvedPersons`, `certificate`, `demoDate`).

### Scaffold to build on
- `app/routes/v3/casework.js` — Phase 29 scaffold: `SESSION_KEYS` (`cw-` single source of truth), `PERSONAS` (team-lead / caseworker), `applyPersonaForJourney`, `registerCaseworkRoutes`.

### Approved/delegated-person signal (CH validation reuse)
- `app/lib/companies-house.js` and `app/lib/person-validator.js` — the existing CH validation / match-mismatch concept reused for the AP signal (D-05).

### Reference data (shape only — not consumed live)
- `app/data/submissions.json`, `app/data/certificates.json`, `app/data/previous-submissions.json` — realistic org names, periods, and figures to inform the generated mock data. `app/data/data-loader.js` — flattening helpers if useful.

### Conventions
- `CLAUDE.md` — routes-vs-templates separation (never build HTML in routes), version-prefixed POST redirects, the `_unchecked` checkbox sentinel, placeholder-copy rule, **never change existing prototype copy**, the pEPR annual-cycle timing + obligation-status invariants, and data conventions.
- `app/views/v3/VERSION.md` — read before working in v3.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **`buildSignals` + `buildCompareRows`** (`org-single-view-poc.js`): the entire signal engine — copy into a casework lib and run across all producers/processes. The signal object `{ severity, title, detail, href, linkText, tag }` is the FLAG-02 contract.
- **`org-single-view-poc.json`**: a self-contained per-producer structure to scale from 1 → ~40 producers.
- **CH validation** (`companies-house.js` / `person-validator.js`): reused for the approved/delegated-person mismatch signal.
- **`mock-data-builder` agent**: generates the ~40-producer dataset respecting domain invariants.

### Established Patterns
- **`cw-` session-prefix isolation** is the boundary; `SESSION_KEYS` in `casework.js` is the single source of truth — extend it, never reach into other prefixes.
- **Engine code is copied, not imported** — preserves E2E-03 isolation (no import from CoC/allocation modules).
- **Self-contained mock JSON arranged around a fixed demo date** so timelines, periods, and signals stay coherent (POC `_note` precedent).

### Integration Points
- The casework lib's case list + auto-vs-flagged split is **the single source of truth consumed by Phase 31** (dashboard), Phase 32 (allocation), Phase 33 (queue), Phase 34 (auto-approval), Phase 35 (E2E).
- Verify links deep-link **out** to the relevant org single view / existing review journey per process — never importing them.

</code_context>

<specifics>
## Specific Ideas

- ~40 producers, ~75% clean / ~25% flagged (≈10 flagged cases).
- Approved/delegated-person signal = Companies House mismatch on the named person (red).
- Engine runs **live** over stored figures (not pre-baked).
- Dev-only debug dump (e.g. `?debug=cases`) to verify the computable split.
- All thresholds in one provisional, clearly-labelled config.

</specifics>

<deferred>
## Deferred Ideas

- **Runtime threshold override via a `cw-` session key** — considered for FLAG-04; not chosen for Phase 30 (config is enough for a data phase). Could become a Phase 31 affordance when a UI surfaces the thresholds for sign-off.
- **Thin presentable proof list in the team-lead stub** — considered as the Phase 30 output; deferred. Phase 31 owns the real team-lead dashboard (in two variants). Phase 30 uses a dev-only debug dump instead.
- **Producer-level grouping of cross-process cases** — the case unit is `<process>-<orgId>-<period>`; rolling a producer's up-to-4 cases under a single producer view is a dashboard/queue concern for Phases 31/33, not the pipeline.

### Reviewed Todos (not folded)
The `todo.match-phase` keyword matcher surfaced CoC-feature todos (e.g. "Add MoJ sortable table pattern to data tables", "Add Certificate of Compliance review workflow", "Add CSV export to CoC portfolio view", "Design periodic reminder emails and trigger UI"). All are **feature-level UI items for the existing CoC tool** — keyword false-positives (data / packaging / compliance / certificate), unrelated to a four-process risk-flagging data pipeline. **None folded** — same call as Phase 29.

</deferred>

---

*Phase: 30-risk-flagging-pipeline-at-scheme-scale*
*Context gathered: 2026-06-15*
