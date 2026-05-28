# Index page explorations

Workspace for exploring improvements to the regulator's home page (`/v3/regulator-index`).

Each `.njk` file in this folder is an alternative layout for the regulator-index entry point. Drop new variants here to compare them side by side from the project home page (`/`) under "Future iterations → Index page explorations".

## Convention

- One `.njk` file per layout idea.
- Named `regulator-index--<slug>.njk` if you want it to appear in the variants modal alongside the live page (see `CLAUDE.md` → "Tabbed list pages — snapshot rule" and the date-suffix iteration convention).
- Self-contained: only include from this folder's `includes/` (if any), `app/views/v3/certificates-of-compliance/main/includes/` (if reusing those components is intentional), or `app/views/includes/` (global).

## Status

Empty. Add the first variant when an idea is ready to prototype.
