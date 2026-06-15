---
phase: 29-scaffold-and-isolation
reviewed: 2026-06-15T00:00:00Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - app/routes/v3/casework.js
  - app/views/v3/casework/team-lead.njk
  - app/views/v3/casework/caseworker.njk
  - app/routes/v3/index.js
  - app/views/index.njk
findings:
  critical: 0
  warning: 1
  info: 4
  total: 5
status: issues_found
---

# Phase 29: Code Review Report

**Reviewed:** 2026-06-15
**Depth:** standard
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Phase 29 is a deliberately thin, no-UI scaffold: an isolated v3 `casework` route module (`app/routes/v3/casework.js`) that renders two bare persona stubs, a one-line additive registration in `app/routes/v3/index.js`, and a placeholder index card in `app/views/index.njk`.

The scaffold meets its stated isolation contract well. I verified the following claims hold:

- **Zero imports** in `casework.js` — no `require`/`import` of any kind. The "never imports from CoC main / allocation / per-process allocation tools; deep-links out only" claim is true (E2E-03 satisfied).
- **Session-key discipline** — the only session write is `currentUser` (a v3-global, shared by design); no other session key is touched, and the `cw-` prefix convention is documented as the future boundary.
- **`index.js` change is purely additive** — one `require` line and one registration call, displacing nothing (confirmed via diff of commit `25c2fe1`).
- **Persona objects are faithfully copied** from `allocation.js` (lines 992–1011), correctly reduced to `team-lead` + `caseworker`.
- **No route/view collision** — no other `/casework` route exists and there is no `casework.njk` at the v3 view root that would auto-serve and shadow the handler.
- **Templates render cleanly** against the v3 layout — they override only `pageTitle` and `content`; the layout supplies `beforeContent`, phase banner, and footer. `{{ version }}` resolves from `res.locals.version` set in `app/routes.js` (URL-derived), so the un-passed `version` in the `res.render` call is not a defect.
- **Placeholder-copy rule** is correctly observed — `[Casework — team lead]`, `[content coming]`, `[Casework]`, `[Description]` are all bracketed tokens, no invented copy.

One real correctness issue found (a stale-persona gap that does not bite the bare stubs today but is a latent trap for the next phase), plus several minor scaffold-hygiene observations.

## Warnings

### WR-01: `applyPersonaForJourney` cannot refresh the caseworker persona over the v3 default user — stale `currentUser` (missing `teamLabel`/`roleLabel`)

**File:** `app/routes/v3/casework.js:60-70` (interaction with `app/routes/v3/index.js:84-94`)
**Issue:** The v3 default-currentUser middleware (`index.js` lines 85–92) sets `currentUser = { id: 'cs-cw-01', name: 'Sarah Sheridan', role: 'caseworker', team: 'compliance-schemes' }` — note it has **no `teamLabel` and no `roleLabel`**. The casework `caseworker` persona shares the *same* `id` (`cs-cw-01`) and `role` (`caseworker`). The guard in `applyPersonaForJourney` only refreshes `currentUser` when id OR role differs:

```javascript
if (!current || current.id !== persona.currentUser.id || current.role !== persona.currentUser.role) {
  req.session.data['currentUser'] = persona.currentUser
}
```

So the normal flow — user lands on any v3 page first (default user is set), then navigates to `/v3/casework?view=caseworker` — leaves `currentUser` as the *incomplete default object*, never the richer persona. `applyPersonaForJourney` silently no-ops. The full caseworker persona (`teamLabel: 'Environment Agency'`, `roleLabel: 'Caseworker'`) is therefore only ever applied if the user happens to hit the casework route as their very first v3 request — an unreliable ordering.

This does not break the current bare stubs (they read neither field), but it is a real logic gap baked into the scaffold's foundational helper. The moment a Phase 30+ casework page renders `currentUser.teamLabel` / `roleLabel` (as the allocation pages do), the caseworker view will show blanks while the team-lead view works — a confusing, hard-to-trace inconsistency.

**Fix:** Make the guard sensitive to the fields the personas actually carry, so a partial/stale user is always upgraded. Either compare the full persona shape, or trigger a refresh when an expected field is absent:

```javascript
if (!current
    || current.id !== persona.currentUser.id
    || current.role !== persona.currentUser.role
    || current.roleLabel !== persona.currentUser.roleLabel
    || current.teamLabel !== persona.currentUser.teamLabel) {
  req.session.data['currentUser'] = persona.currentUser
}
```

Alternatively (cleaner), have the casework route always assign its persona on entry rather than diffing — the comment at lines 57–59 already states the intent is that "?view= always wins over the v3 default-currentUser fallback", which the current diff logic does not guarantee for the caseworker case.

## Info

### IN-01: `SESSION_KEYS` / `PERSONA: 'cw-persona'` is declared but never read or written

**File:** `app/routes/v3/casework.js:24-26`
**Issue:** `SESSION_KEYS` is described as "the single source of truth" and the "isolation boundary", but no code reads or writes `cw-persona` (or any `cw-*` key). It is currently dead. The file comment (lines 22–23) explicitly flags this as "seeded thin for the scaffold; later phases (30+) extend it", so this is expected scaffold state, not a defect — recorded only so it is not mistaken for a wired-up boundary. Verify a later phase actually consumes it; an unused "single source of truth" that drifts is worse than none.
**Fix:** No change required for Phase 29. Track that Phase 30 wires `SESSION_KEYS.PERSONA` into an actual session read/write so the declared isolation boundary becomes real.

### IN-02: `activeView` is passed to both templates but never used

**File:** `app/routes/v3/casework.js:88`
**Issue:** `res.render(version + '/casework/' + view, { activeView: view })` passes `activeView`, but neither `team-lead.njk` nor `caseworker.njk` references it (confirmed by grep). Dead render data.
**Fix:** Drop `{ activeView: view }` until a template needs it, or leave it as a deliberate seam for Phase 30 — but if kept, add a one-line comment noting it is reserved, so a future reader does not hunt for a non-existent consumer.

### IN-03: Casework index card uses `index__card--mvp` while its sibling "Future iterations" cards use `index__card--milestone`

**File:** `app/views/index.njk:268`
**Issue:** The new card sits under the "Future iterations" heading next to the Org single view card, which uses `index__card--milestone` (line 281). The casework card uses `index__card--mvp`. Whether intentional or copy-paste drift, the mismatched modifier class in the same visual group is worth a deliberate confirmation — pick the class that matches the intended card styling for this group.
**Fix:** Confirm the intended styling. If casework should match its "Future iterations" sibling, use `index__card--milestone`; if the `--mvp` look is intended, leave as-is. No functional impact either way.

### IN-04: New feature folder `app/views/v3/casework/` has no `README.md`

**File:** `app/views/v3/casework/` (folder)
**Issue:** CLAUDE.md's feature-folder convention states each v3 CoC-style feature folder "has a README.md ... and its own route file". The casework folder currently contains only the two stubs. The route-module header comment is thorough, so context is not lost, but the per-folder README convention is unmet.
**Fix:** Add a short `app/views/v3/casework/README.md` capturing the folder's purpose, the two personas, the isolation contract (cw- keys, no CoC imports), and the deep-links-out-only rule — even a few lines satisfies the convention and orients the next phase.

---

_Reviewed: 2026-06-15_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
