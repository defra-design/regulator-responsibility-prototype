# v3/main — the live source of truth

This is the **live, dev-ready tier** of v3. Each subfolder here is a feature that
has been signed off and promoted from its working folder. Developers build from
this code. Everything in here is a **self-contained copy** — no template, include,
layout or route reaches outside `v3/main/`.

## The promotion pipeline

Work flows one direction only:

```
EXPLORATION                 CONSOLIDATION              LIVE (this folder)
v3/<feature>/<experiment>/  →  v3/<feature>/working/  →  v3/main/<feature>/
many sibling experiments       one integrated build      frozen, self-contained
share includes, link freely    (pull in the winners)     dev-ready copy
```

- **Exploration** — messy and plural. No rules; share includes, link freely.
- **working/** — the single integrated version of the feature. The staging area.
- **v3/main/<feature>/** — a frozen copy of `working/` taken at sign-off.

`main` never holds exploration work — only the consolidated result.

## Isolation rules (enforced by `npm run check:main`)

- Every page, include/partial and layout a feature needs is **copied in** to
  `v3/main/<feature>/` (use a local `includes/` folder). Nothing references
  `v3/includes/*` or another feature folder.
- Live pages extend `layouts/v3-main.njk`, never `layouts/v3.njk`.
- Live routes live in `app/routes/v3/main/<feature>.js`, mounted at `/v3/main`,
  and only `res.render('v3/main/...')`.
- `lib/`, `data/`, `utils/` and `filters.js` are the shared engine and stay
  common. If a live feature must fork engine logic, copy that module into a
  `main`-scoped file rather than mutating the shared one.

## Promoting a feature

```
node scripts/promote-to-main.js <feature> [--from <source-folder>]
```

Then follow the printed checklist (resolve any shared includes, wire the route
module, run `npm run check:main`, smoke-test the live URLs).
