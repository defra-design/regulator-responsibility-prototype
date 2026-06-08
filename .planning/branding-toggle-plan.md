# Branding toggle — GDS ⇄ Defra (whole prototype)

**Status:** Planned, not started.
**Goal:** One application-wide toggle that switches the whole prototype between
GDS branding and the Defra (`internal-defra`) design system, in a low-friction
way — a new page should be brand-aware with **zero** branding code.

## Decisions

- **Scope:** whole prototype (baseline / v1 / v2 / v3).
- **Toggle UI:** a link in the footer.
- **Demo pages:** keep `regulator-index-defra` / `-gds` as frozen side-by-side
  examples — the toggle drives everything else.

## How branding works today

Each page's brand is decided by three coordinated things, currently set
*per page* via block overrides:

| Control | GDS (default) | Defra | Where it's set today |
|---|---|---|---|
| Header | `govukHeader` in `block header` | `internal-defra/header.njk` | base layout `main.njk` (GDS); Defra page overrides the block |
| Footer | per-version `includes/footer.njk` | `internal-defra/footer.njk` | each version layout's `block footer`; Defra page overrides it |
| Container / font | — | `internal-defra` class → Arial | Defra page sets `containerClasses` |

"Going Defra" today means a page hand-overrides two blocks and sets a class.
That per-page friction is what this plan removes.

## Target architecture

Decide once, in the shared base layout, off a single session flag. Every page
inherits it.

### 1. Global branding flag
- Session value `data.branding` → `'gds'` (default) or `'defra'`.
- New global route in `app/routes.js`: `GET /set-branding/:brand` → validate,
  set `req.session.data.branding`, redirect to `req.get('Referer')`
  (fallback `/`).
- No per-page state.

### 2. Parameterise the Defra header & footer (the only real work)
`internal-defra/header.njk` currently hardcodes the user name, "Environment
Agency", the service name, and a `serviceUrl` pointing at the demo page. Rework
it to read the **same inputs the GDS header already uses** — `serviceName`,
`serviceUrl`, `currentUser`, and the nav array (Change role / Sign out) — so it
renders correctly on any page in any version. The footer is already generic; it
only needs the switch link (step 4).

### 3. Centralise the branch in shared chrome
- **Header** — in base layout `main.njk`, wrap `block header`:
  `data.branding == 'defra'` → `internal-defra/header.njk`, else the existing
  GDS header.
- **Footer** — create one shared `includes/site-footer.njk` that branches:
  Defra → `internal-defra/footer.njk`, else → `version ~ "/includes/footer.njk"`.
  Each version layout's `block footer` (baseline/v1/v2/v3) becomes a one-line
  include of it. DRY, and it's where the toggle link lives.
- **Container / font** — add `internal-defra` to the `.govuk-width-container`
  class wherever each version layout renders it (so the phase banner, language
  toggle and content all get Arial), keyed off the same flag.
- After this, **no page ever overrides header/footer again** — new pages
  included.

### 4. The footer toggle link
In shared `site-footer.njk`, a small "Switch to Defra branding" ⇄ "Switch to
GOV.UK branding" link (text flips on the current flag) pointing at
`/set-branding/defra` or `/set-branding/gds`. Appears on every page in every
brand, so you can always switch back.

### 5. Body class for clean scoping
Add `branding-defra` to `bodyClasses` when Defra is active — keeps the existing
`.internal-defra` Arial rule working and gives a hook for future brand-wide CSS.

### 6. Leave the demo pages alone
`regulator-index-defra` / `-gds` stay as frozen side-by-side examples. Confirm
they still render sensibly once the Defra header reads shared variables (they
may need a couple of locals set, or can keep their own block overrides as
self-contained demos).

## Watch-outs

- The Defra header inherits whatever `serviceName` each version passes — v1/v2
  may show different service names than the CoC pages. Eyeball once wired.
- The `_internal-defra.scss` header comment says these classes "only appear on
  the regulator-index-defra page" — that becomes stale; update it.

## Effort / risk

~1 small route + parameterising 2 includes + ~5 layout edits. Low risk, fully
reversible (flip default back to `'gds'`).

## Suggested build order

1. Step 2 — parameterise the Defra header — landed on its own and sanity-checked
   before flipping any global switch.
2. Steps 1, 3, 4, 5 — wire the flag, centralise the branch, add the footer
   toggle.
3. Step 6 — verify the frozen demo pages still render.
