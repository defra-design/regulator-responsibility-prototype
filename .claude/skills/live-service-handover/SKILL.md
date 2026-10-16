---
name: live-service-handover
description: >
  Hand a finished prototype feature to the engineers who build it in the live
  pEPR Regulators' Service (waste-packaging-regulators-fe). Maps every
  prototype page to the live route, components and mocks it should use,
  checks it against the GOV.UK Design System and the govuk-frontend version
  the live service runs, and drafts the code in the live repo's own
  conventions (hapi controller, Nunjucks template, locale strings, MSW mocks,
  vitest tests) as a patch engineers review and apply. Never writes to the
  live repo. Use when the user says "hand this to the devs", "how would this
  be built in the live service", "draft the code for the live service",
  "live service handover", "map this to waste-packaging-regulators-fe", or
  after ready-for-build says a feature is Ready.
---

# live-service-handover

The prototype is where a design is worked out. Engineers build it in
`waste-packaging-regulators-fe` (the live service). This skill turns a
prototype feature into what they need to start: a **mapping** to the live
code, a **Design System check**, and **draft code** in their conventions that
passes their own tests.

The user designs; engineers build. So:

- **Never write to the live repo.** No edits, no branches, no `git fetch`, no
  commits, no pushes, no PRs in `/Users/alexcolbeck/Github/waste-packaging-regulators-fe`.
  Read it only. All draft code goes into a throwaway clone (step 4).
- The draft is a starting point for engineers, not a finished build. Say so in
  the handover, and say what was assumed.
- Copy moves **verbatim** from the prototype into the live locale files. No
  rewording, no "fixing" — the CLAUDE.md content rule applies here too. Where
  the prototype has no copy, use bracketed placeholders (`[Heading]`).

## Inputs

Ask for anything not given (one message, short):

1. **The feature**: a prototype URL, a folder, or a user flow.
2. **Its build guide**, if ready-for-build has written one
   (`app/docs/<topic>/requirements/<feature>-build-guide.html`). Link to it
   rather than repeat it. If there is none, offer to run ready-for-build first;
   carry on if the user says no, and note it in the handover.

## Step 1: read the live service fresh

Read `waste-packaging-regulators-fe/AGENTS.md` in full every run. It is the
authority on the live conventions; where it disagrees with the summary below,
it wins and the summary is out of date — tell the user.

Note the checkout's commit and how far it is behind `origin/main`
(`git -C <fe> status -sb`). Engineers build on the latest main, so the clone in
step 4 uses that, not the local checkout.

The conventions that matter most for a handover (verify each still holds):

| Prototype | Live service |
|---|---|
| Express route in `app/routes/v3/*.js`, pages auto-served | hapi plugin per feature: `src/server/routes/<feature>/index.js` (routes) + `controller.js` (handlers) + `index.njk`, registered in `src/server/plugins/router.js` |
| Copy written into the template | Copy in `src/server/locales/en.json` and `cy.json`, read with `t(locale, "...")` or the page's `i18n.t('...')` (see `certificatesOfCompliance/common/locale-strings.js`) |
| Macros global, no imports | Every macro imported: `{% from "govuk/components/radios/macro.njk" import govukRadios %}` |
| `req.session.data`, auto-stored form fields | `request.payload` for POSTs, `request.yar` for session; nothing auto-stored |
| No sign-in | Each handler checks `request.yar.get('user')` and calls `redirectToSignIn` |
| Forms post plainly | `{{ appCsrfField(CSRFToken) }}` in every form |
| `res.redirect('/' + version + '/path')` | `h.redirect(localeUrl(getForwardedPrefix(request) + path, locale))` |
| Rows from `app/lib/data/`, decisions in `app/lib/state/` | Data from the backends through `src/services/` and feature services (`*.service.js`); locally from MSW mocks in `src/mocks/` — one canonical record set, stateless |
| `_unchecked` checkbox sentinel | Not present; don't port the filter |
| `numComma` and other prototype filters | Only the filters in `src/config/nunjucks/filters/`; flag any the page needs that don't exist |
| DWP Frontend components | Not installed live. Flag every one; propose the GOV.UK or MoJ equivalent |
| govuk-frontend 6.5.1 | The version in the live `package.json` (6.3.0 at time of writing) — check params against it |
| Prototype layouts, Defra chrome macros | `layouts/page.njk`; shared components in `src/server/common/components/` (status-tag, submission-status-tag, pagination, sorting-column-header, heading, organisation-link…) |

## Step 2: inventory the prototype feature

For each page in scope, record: URL, template, route handler, the data it reads
(loader + fields), session keys it reads or writes, every action (link,
button, form POST and where it goes), error and empty states, and the
user-facing copy. Use the build guide where it already says this.

## Step 3: map and check

For each page, find its home in the live service:

- **Existing live page?** Name the route folder and what changes in it. Prefer
  extending what is there to adding a new page.
- **Reuse before new.** A shared component in `src/server/common/components/`
  or a helper in `certificatesOfCompliance/common/` beats new code.
- **Data.** For every field the page shows, say which backend
  (waste-obligations, waste-organisations, Account API) and which existing
  service returns it. If none does, it's a **backend gap**: list the field and
  the assumed API shape — the draft mocks it, and engineers confirm the contract.
- **Actions.** A prototype decision in `app/lib/state/` becomes a backend call
  (see `certificatesOfCompliance/actions/`). Name the existing service or flag
  the gap.

Then check the pages against the Design System:

1. **Macro params**: for each govuk-frontend macro, compare the params used
   with `node_modules/govuk-frontend/dist/govuk/components/<name>/macro-options.json`
   in the **live** repo. Anything not in that file doesn't exist in the live
   version. For differences between versions, read the govuk-frontend release
   notes: https://github.com/alphagov/govuk-frontend/releases
2. **Usage**: for each component used, read its guidance page at
   `https://design-system.service.gov.uk/components/<name>/` (index:
   https://design-system.service.gov.uk/components/). Check it is used as the
   guidance says: when to use, structure, accessibility notes.
3. **Raw HTML or custom CSS** that copies a component: name the component it
   should be.
4. **MoJ components**: check against the MoJ version in the live
   `package.json` (`app/docs/shared/reference/MOJ_FRONTEND.md` lists them).

Record each finding as: page, what, the Design System reference link, and what
the draft does about it. Report deviations; don't silently correct the
prototype — the user decides whether the prototype changes too.

## Step 4: draft the code in a throwaway clone

Work only in the scratchpad:

```bash
FE=/Users/alexcolbeck/Github/waste-packaging-regulators-fe
DRAFT=<scratchpad>/live-handover/<feature>
git clone --quiet --no-hardlinks "$FE" "$DRAFT"
URL=$(git -C "$FE" remote get-url origin)
git -C "$DRAFT" fetch --quiet "$URL" main && git -C "$DRAFT" checkout --quiet -b handover/<feature> FETCH_HEAD
```

If the fetch fails, build on the local checkout and say which commit and how far
behind main it is. Install with `npm ci` in the clone (never reuse the live
repo's `node_modules` — the lockfile may have moved).

Write the draft in their conventions, following the nearest existing feature as
the pattern (`certificatesOfCompliance/accept/` is the smallest full example):

- `index.js`, `controller.js`, `index.njk`, any `*.service.js`
- locale keys in `en.json` with the prototype copy verbatim; matching keys in
  `cy.json` set to `"[Welsh translation needed]"`
- router registration in `src/server/plugins/router.js`
- mock data in `src/mocks/<api>/` only for backend gaps, through the
  `dataHandler` wrapper, with the org identity in `identities.js`
- a `controller.test.js` beside the controller that declares its own data with
  the scenario factory (`test-helpers/msw/scenario.js`), never the default
  fixtures; extend the page object if the feature has one
- comments describe current behaviour only; domain language in domain code

Never copy `.env`, certs, or anything from the live repo's untracked files into
the patch.

Prove it in the clone, and report the real output:

```bash
npm test && npm run lint && npm run format:check
```

Fix what the draft broke. If something fails for a reason outside the draft,
say so and leave it. Then commit in the clone and export the patch:

```bash
git -C "$DRAFT" add -A && git -C "$DRAFT" commit --quiet -m "Draft: <feature> from the prototype"
git -C "$DRAFT" format-patch -1 --stdout > <out>/<feature>.patch
```

## Step 5: write the handover

Copy `app/docs/_template.html` to
`app/docs/<topic>/requirements/<feature>-live-service-handover.html`. Keep it a
TL;DR. Sections:

1. **What this is**: the feature, link to the prototype pages and the build
   guide, the live commit the draft is built on, and that the code is a draft to
   review.
2. **Page mapping**: a table — prototype page (link) → live route/folder →
   new or changed → components reused.
3. **Data and backend gaps**: each field or action with no existing backend
   source, and the API shape the draft assumed.
4. **Design System check**: each finding with its reference link and what the
   draft did.
5. **Draft code**: files added or changed, test/lint/format results, how to
   apply (`git apply --3way <feature>.patch` from the live repo root), and what
   is left for engineers (Welsh, confirmed API contracts, anything skipped).

Follow the docs house style (CLAUDE-AGENTS.md "Notes and thinking library"):
inline source links, grey table heads, no callout boxes.

Put the patch and a copy of the handover in
`~/Downloads/<YYYY-MM-DD>-<feature>-live-service/` so the user can send both to
the engineers, and give the user both paths and the docs URL.

Run the `content-designer` agent on the handover prose.

## Report back

In chat: the docs URL, the Downloads folder path, the test/lint results, the
count of backend gaps and Design System findings, and anything not checked.
