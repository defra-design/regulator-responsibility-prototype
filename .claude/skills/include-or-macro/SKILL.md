---
name: include-or-macro
description: >
  For GOV.UK Prototype Kit prototypes only. Decide whether a new or existing
  piece of Nunjucks should be an {% include %} or a macro, confirm the call
  with the user, then build it. Applies the govuk-frontend convention (macro +
  template pair taking one params object) and the project's own rules, and
  checks the traps that only bite on the macro side — imported macros lose the
  caller's context, so the Prototype Kit's global macros stop resolving.
  Use when creating a reusable fragment, when the user says "should this be an
  include or a macro", "make this reusable", "extract this into a component",
  "convert this include to a macro", or when a fragment is about to be rendered
  more than once on one page.
---

# Include or macro

Both are reusable. That is not the question. The question is **how the data
gets in**, and the answer follows from one property:

> An include takes its data from the variables already on the page. A macro
> takes it as arguments.
> A macro imported with `{% from %}` cannot see the calling template's context
> at all.

Work through the steps in order. Do not skip step 3. The user decides whether
to accept the recommendation, and sometimes the answer is "neither".

## First-time setup: connect the skill to the project

Run these checks at the start of every use, from the project root (the
folder with `package.json`).

1. **It is a GOV.UK Prototype Kit.** `package.json` lists
   `govuk-prototype-kit` in `dependencies`, and there is an `app/views/`
   folder. If not, stop: the rule in step 4 and the trap it guards against
   are how the kit makes GOV.UK Frontend macros available, so they do not
   apply elsewhere.
2. **Git is set up.** `git status` works in the project. Step 5 compares
   pages before and after and commits the change; without git, say so and
   ask how the user wants the before copies kept.
3. **The prototype is running** for step 5. Only open pages on the user's
   own prototype on this computer, never a live service. Load
   `http://localhost:3000` (or the local address the user gives). If nothing
   answers, ask the user to run `npm run dev`.

This skill adds no packages. The only files it changes are the fragment, its
callers and its styles, after the user agrees in step 3.

---

## 1. Read the fragment and answer four questions

Answer these from the code, not from intuition.

| # | Question | Where to look |
|---|---|---|
| 1 | **Is it rendered more than once on any single page?** | grep the include path across `app/views/`; count call sites *per page*, not in total |
| 2 | **How does its data arrive today?** | a run of `{% set %}` lines before the call, or one object already in scope? |
| 3 | **Does it need variables every page already has, such as the signed-in user?** | the layout and routes, or a GOV.UK Frontend macro every page can use<!-- repo-only --> — here `version`, `journeyBase`, `currentUser`, and the MoJ Frontend macros<!-- /repo-only --> |
| 4 | **Is it a page section or a component?** | a section is "the middle of *this* page"; a component is a thing with a name |

## 2. Apply the rule

**Macro** if any of these is true:

- **It renders more than once on a page.** This decides on its own, and it is
  the one that causes silent bugs: with includes, the second caller's
  `{% set %}` block overwrites the first's, so the second render shows the
  first's data. No error — just wrong numbers. Reordering the page changes the
  output.
- Its inputs are a list of loose variables documented in a comment. That
  comment is an argument list written the long way round.
- You want to render it on its own — in a preview page, or a test.
- It is a *component*: something with a name that a page uses, rather than a
  slice of one page.

**Include** if all of these are true:

- It runs **once** per page.
- It reads **one well-known object** already in scope (`application`,
  `applicant`), not a set of loose variables. Passing thirty fields as params
  is worse than reading the page's variables.
- It is a **page section**, not a named thing.
- Or it needs `{% extends %}` / `{% block %}`, which macros cannot do.

**Neither** — the answer that gets missed. If the fragment is nothing but
`{% set %}` lines followed by one include, it is not a component and does not
need a file. Those lines are the argument list. Delete the file and pass them
as params at the call site.

## 3. Confirm with the user before building

Ask one `AskUserQuestion`, with the recommendation first and labelled
`(Recommended)`. State the finding that decides it — the call-site count, or
the loose-variable list — so the user is choosing on evidence, not on a
preference. Where the answer is "neither", say which file disappears.

Do not build until they answer.

## 4. Build it

Follow **govuk-frontend's own structure**, which is what the Design System and
MoJ Frontend both use. Verify it for yourself:
`node_modules/govuk-frontend/dist/govuk/components/table/macro.njk` is exactly
this and nothing else.

```
app/views/macros/<component>/
  macro.njk       {% macro name(params) %}{%- include "./template.njk" -%}{% endmacro %}
  template.njk    reads params.*, nothing else
```

Rules for the template:

- Read **only** `params.*`. If it reaches for a bare variable, that is a param
  you have not declared yet.
- Head it with a comment listing the params, marking the optional ones.
- Put the macro in the folder of the design it belongs to. With one design,
  that is `app/views/macros/<component>/`. If each design version has its own
  folder, for example `v1` and `v2`, put the macro inside that folder. Keep
  the top-level folder for anything every version shares.<!-- repo-only --> Here: `app/views/v3/macros/<component>/`; `app/views/macros/` only for something genuinely cross-version, as the Defra chrome is.<!-- /repo-only -->
- Carry every piece of copy across **verbatim**, character for character. This
  is a refactor; content changes need the user's permission.

### The trap: imported macros lose the caller's context

This is the one thing that breaks on the way over from an include, and it
breaks at runtime with a 500, not at build time:

```
Error: Unable to call `govukTable`, which is undefined or falsey
```

The Prototype Kit makes `govukTable`, `govukButton` and the rest global
**through the render context**. A macro imported with `{% from %}` renders *without* that
context. So import every component macro the template uses, explicitly:

```njk
{% from "govuk/components/table/macro.njk" import govukTable %}
```

Filters are fine — the kit's filters (`app/filters.js`) are registered on the
environment, not the context, so they still resolve.

A macro also loses anything the layout or routes give every page, and any data
object the include read straight from the page. Pass each one the template
needs as a param.<!-- repo-only --> Here: `version`, `journeyBase`, `currentUser`.<!-- /repo-only -->

## 5. Prove nothing changed

A conversion is a refactor. The rendered HTML must be identical.

1. **Before you edit**, save every affected page into a temporary folder
   outside the project. Delete the copies once the diff is clean.
   ```bash
   curl -s "http://localhost:3000<url>" > before-N.html
   ```
   Find them by searching for the include path. Also check for callers that
   other files include.
2. Convert.
3. Diff whitespace-normalised, because macros change whitespace handling and
   that difference is not a visual one:
   ```bash
   norm() { tr -s ' \t\n' ' ' < "$1" | sed 's/> </></g'; }
   diff <(norm before-N.html) <(norm after-N.html)
   ```
4. Every page must come out identical. A diff you cannot explain is a bug.
5. If the fragment has behaviour — a chart, a highlight, a toggle — exercise it
   in a browser as well. Identical HTML does not prove the JavaScript still
   binds.

No change record is needed: a refactor with no visual change does not get one,
and step 5 is what proves it had none. Commit in one feature-scoped commit,
saying in the body what decided macro over include.

## 6. Tidy up

- Delete the includes you replaced, and any caller file that turned out to be
  nothing but `{% set %}` lines.
- `grep` the old include path across `app/views` and `app/routes` — a file that
  is dead today still breaks whoever revives it.
- **Check where the styles live.** A macro can be imported from anywhere, but
  SCSS written inside a scope class (`.journey-a { ... }`) does not follow it
  — the markup renders on a page outside that scope and comes out unstyled.
  Lift the component's rules into their own unscoped partial and `@import` it
  from `application.scss`. Dropping the scope ancestor lowers each selector by
  one class of specificity, so grep the scoped file first for rules that
  compete for the same properties.<!-- repo-only --> `_report-chart.scss` is the worked example: the macros sit under `v3/`, the styles stay unscoped.<!-- /repo-only -->
- **Do not let the component borrow a scoped utility class.** A wrapper class
  defined inside a scope has no rules off that page, so an overflow wrapper
  stops scrolling and the table pushes the page sideways. Give the component
  its own class in its own partial.<!-- repo-only --> The report ring's `.v3-table-scroll` was this bug.<!-- /repo-only -->
