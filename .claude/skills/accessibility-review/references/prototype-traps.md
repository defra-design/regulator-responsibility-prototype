# Accessibility traps in this codebase

Where this prototype tends to fail, as opposed to generic WCAG advice. Each
trap names the criterion and the fix. Verify each against the current code
before reporting it — these are the places to look, not a list of known
defects.

---

## Scrollable table containers are not keyboard reachable

**2.1.1 Keyboard.** Every table inside a tab panel is wrapped in
`<div class="v3-table-scroll">` (a CLAUDE.md hard rule, so it scrolls in its
own container rather than pushing the page sideways). A `div` that scrolls is
reachable with a mouse and a trackpad but **not** with a keyboard — a keyboard
user cannot see the columns that are scrolled off.

Fix: make the scroll container focusable and label it.

```njk
<div class="v3-table-scroll" role="region" aria-label="[Table name]" tabindex="0">
```

`tabindex="0"` is what makes it scrollable by keyboard; `role="region"` plus a
label is what stops it being an unexplained tab stop. Browsers increasingly do
this automatically, but not all, and not reliably.

## Sortable table headers without `aria-sort`

**4.1.2 Name, Role, Value.** MoJ sortable tables are used widely; `aria-sort`
currently appears only in the `exploration/` folder. Without it, a screen
reader cannot tell which column is sorted or in which direction. The MoJ module
sets it when it initialises — so the real check is whether the module attached
at all.

Remember the related CLAUDE.md rule: **two MoJ modules cannot share one
`data-module` attribute**. When `moj-sortable-table` and `moj-multi-select` are
on the same element, both silently fail to attach — and a sortable table that
never initialised has no `aria-sort`, no keyboard-operable headers and no
announced sort. It looks fine and is inaccessible. Check the rendered DOM, not
the template.

Working reference:
`app/views/v3/certificates-of-compliance/allocation/includes/submissions-tabs--allocation.njk`.
The `allocation/assign.njk` pattern is broken — never copy it.

## Icon-only buttons with no accessible name

**1.1.1 Non-text Content, 4.1.2 Name, Role, Value.** CLAUDE.md specifies
icon-only search buttons (magnifying glass SVG, flush against the input). An
SVG with no text is a button with no name.

Fix: a visually hidden label inside the button, and `aria-hidden="true"` +
`focusable="false"` on the SVG so it is not announced twice.

```njk
<button type="submit" class="app-search__button">
  <svg aria-hidden="true" focusable="false" ...></svg>
  <span class="govuk-visually-hidden">[Button label]</span>
</button>
```

Same trap for any other icon-only control. The hidden text is user-facing copy:
propose the wording, do not invent it.

## Repeated link text in tables

**2.4.4 Link Purpose.** "View", "Change", "Accept" down an action column are
identical when a screen-reader user lists the links. Every one needs
`visuallyHiddenText` naming its row — CLAUDE.md already requires this on
summary-list change links; it applies to tables too.

Related: MoJ sortable tables sort on cell text, so a link cell needs
`data-sort-value` — see the existing note on sortable link cells.

## Raw `<table>` markup

**1.3.1 Info and Relationships.** 70+ files in `v3/` use raw `<table>` rather
than `govukTable`. Raw markup is allowed where a macro cannot do the job (HTML
in cells), but it is where `<caption>` and `scope` go missing. Check each one
for:

- a `<caption>` (`govuk-visually-hidden` if it should not show — CLAUDE.md
  requires a caption on every table),
- `scope="col"` on column headers and `scope="row"` on row headers,
- `<thead>` / `<tbody>`,
- no layout-only tables.

## Custom colours and contrast

**1.4.3 Contrast, 1.4.11 Non-text Contrast, 1.4.1 Use of Colour.** Stock GOV.UK
colours pass. The risks are in `_v{n}.scss` and in chart palettes: custom tag
colours, row highlights, chart segments and lines, and the `.status--good` /
`--warn` / `--bad` pairings used in docs artefacts. Measure them; don't judge
them. And check the information is not in the colour alone.

## Inline `style` attributes

Around a dozen `v3/` templates carry inline styles (mostly column widths).
Fixed `px` widths and fixed heights are what break **1.4.4 Resize Text**,
**1.4.10 Reflow** and **1.4.12 Text Spacing**. Prefer `govuk-!-width-*` on
header cells — CLAUDE.md already says so.

## Tabs

The hard rule is that **every** tab panel renders into the DOM, with
`govuk-tabs__panel--hidden` on the inactive ones, so static captures and JS-off
users get the whole page. Two consequences to check:

- The hidden panels must be genuinely hidden from assistive technology when JS
  is running (the GOV.UK class handles this — confirm it in the DOM), or focus
  order walks through invisible content (**2.4.3 Focus Order**).
- Tabs built manually — which CLAUDE.md requires when a label contains HTML,
  because `govukTabs` does not support it — must reproduce the ARIA the macro
  would have generated: `role="tablist"`, `role="tab"`, `aria-selected`,
  `aria-controls`, `role="tabpanel"`, and arrow-key navigation. Hand-built tabs
  with none of this are a **4.1.2** failure.

## Status changes with no live region

**4.1.3 Status Messages.** `aria-live` appears in only a handful of allocation
files. Anywhere a count, filter result, selection total or saved state updates
without a page load or a focus move, a screen-reader user is told nothing.

```njk
<p class="govuk-body" aria-live="polite">[Count] selected</p>
```

Use `polite`. Reserve `assertive` for genuine errors.

## Error handling half-done

**3.3.1 Error Identification, 3.3.3 Error Suggestion.** The rule is
`govukErrorSummary` at the top **and** inline `errorMessage` on each field —
never one without the other. Beyond the markup:

- The summary must **receive focus** when the page loads with errors.
- Its links must move focus to the named field.
- The `pageTitle` should be prefixed "Error: ".
- The message must say how to fix the problem.

Because most accessibility failures live in the error state, a review that
never submitted a bad form has not reviewed the form.

## Dense multi-field pages

Not a finding in itself. This is an internal tool for power users and
deliberately does not follow one-thing-per-page (CLAUDE.md). The finding is
when grouping is conveyed only by spacing: **1.3.1** needs fieldsets, legends
and headings so the structure exists programmatically, not just visually.

## Session-dependent pages

A page reached mid-journey may render empty or redirect when opened cold, and
an axe run against the wrong page reports a clean result. Pass the whole
journey to `scripts/a11y-check.js` in one command — it keeps a single browser
context so session state carries across the pages the way it does for a user.

## Per-role markup

Pages branching on `currentUser` render different controls per role. An audit
of one role is an audit of one role. Use `persona-journey-tracer` to enumerate
the branches, test each, and say in the report which were covered.
