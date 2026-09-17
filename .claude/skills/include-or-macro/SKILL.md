---
name: include-or-macro
description: >
  Decide whether a new or existing piece of Nunjucks should be an {% include %}
  or a macro, confirm the call with the user, then build it. Applies the
  govuk-frontend convention (macro + template pair taking one params object) and
  the project's own rules, and checks the traps that only bite on the macro
  side — imported macros lose the caller's context, so the Prototype Kit's
  global macros stop resolving.
  Use when creating a reusable fragment, when the user says "should this be an
  include or a macro", "make this reusable", "extract this into a component",
  "convert this include to a macro", or when a fragment is about to be rendered
  more than once on one page.
---

# Include or macro

Both are reusable. That is not the question. The question is **how the data
gets in**, and the answer follows from one property:

> An include takes its data from ambient scope. A macro takes it as arguments.
> A macro imported with `{% from %}` cannot see the calling template's context
> at all.

Work through the steps in order. Do not skip step 3 — the recommendation is
the user's to accept, and the answer is sometimes "neither".

---

## 1. Read the fragment and answer four questions

Answer these from the code, not from intuition.

| # | Question | Where to look |
|---|---|---|
| 1 | **Is it rendered more than once on any single page?** | grep the include path across `app/views/`; count call sites *per page*, not in total |
| 2 | **How does its data arrive today?** | a run of `{% set %}` lines before the call, or one object already in scope? |
| 3 | **Does it need the caller's scope for anything else?** | `version`, `journeyBase`, `currentUser`, a govuk/MoJ global macro |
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
- It reads **one well-known object** already in scope (`report`, `submission`),
  not a set of loose variables. Passing thirty fields as params is worse than
  ambient scope.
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
MoJ Frontend both use, and what `heading` / `status-tag` /
`sorting-column-header` use in `waste-packaging-regulators-fe`. Verify it for
yourself: `node_modules/govuk-frontend/dist/govuk/components/table/macro.njk`
is exactly this and nothing else.

```
app/views/v3/macros/<component>/
  macro.njk       {% macro name(params) %}{%- include "./template.njk" -%}{% endmacro %}
  template.njk    reads params.*, nothing else
```

Rules for the template:

- Read **only** `params.*`. If it reaches for a bare variable, that is a param
  you have not declared yet.
- Head it with a comment listing the params, marking the optional ones.
- Put macros inside the version folder (`app/views/v3/macros/<component>/`) so
  the design can differ per version. Use `app/views/macros/` only where
  something genuinely cross-version uses it — the Defra chrome does.
- Carry every piece of copy across **verbatim**, character for character. This
  is a refactor; content changes need explicit permission.

### The trap: imported macros lose the caller's context

This is the one thing that breaks on the way over from an include, and it
breaks at runtime with a 500, not at build time:

```
Error: Unable to call `govukTable`, which is undefined or falsey
```

The Prototype Kit makes `govukTable`, `govukButton` and the rest global **via
the render context**. A macro imported with `{% from %}` renders *without* that
context. So import every component macro the template uses, explicitly:

```njk
{% from "govuk/components/table/macro.njk" import govukTable %}
```

Filters are fine — `numComma` and the rest are registered on the environment,
not the context, so they still resolve.

Also lost, and each one becomes a param if the template needs it:
`version`, `journeyBase`, `currentUser`, and any view-model object the include
used to read straight out of scope.

## 5. Prove nothing changed

A conversion is a refactor. The rendered HTML must be identical.

1. **Before you edit**, snapshot every affected page:
   ```bash
   curl -s "http://localhost:3000<url>" > before-N.html
   ```
   Find them all by grepping the include path — and check for callers that are
   themselves included elsewhere.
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
and step 3 is what proves it had none. Commit in one feature-scoped commit,
saying in the body what decided macro over include.

## 6. Tidy up

- Delete the includes you replaced, and any caller file that turned out to be
  nothing but `{% set %}` lines.
- `grep` the old include path across `app/views` and `app/routes` — a file that
  is dead today still breaks whoever revives it.
- **Check where the styles live.** A macro can be imported from anywhere, a
  version folder included, but SCSS inside a version scope (`.v3 { ... }` in
  `_v3.scss`) does not follow it — the markup renders on a v1 page and comes
  out unstyled. Lift the component's rules into their own unscoped partial and
  `@import` it from `application.scss`. Dropping the `.v3` ancestor lowers each
  selector by one class of specificity, so grep the version file first for
  rules that compete for the same properties. `_report-chart.scss` is the
  worked example: the macros sit under `v3/`, the styles stay unscoped.
- **Do not let the component borrow a version-scoped utility.** The report ring
  wrapped its table in `.v3-table-scroll`, which is defined inside `.v3`; off
  that page the wrapper had no overflow rule and the table pushed the page
  sideways. Give the component its own class in its own partial.
