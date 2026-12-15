---
name: audit-error-and-empty-states
description: >
  For GOV.UK Prototype Kit prototypes only. Audit every error state, empty
  state and "who can act on this" message in one feature of the prototype,
  with a viewport screenshot of each state outlined in pink, as one doc page
  in the Notes and thinking library. It lists the states from the words
  files, templates and routes, reaches each one in the running prototype in a
  fresh browser session, and lists the ones the mock data never shows. It
  describes what the prototype shows today; it never proposes wording. Use
  when the user says "/audit-error-and-empty-states", "error and empty states
  audit", "audit the error states", "capture every error state", "what empty
  states does X have", or when ready-for-build needs the error and empty
  states captured for a feature.
---

# Audit error and empty states

Engineers and testers need every error and empty state of a feature before
build, each with a picture of where it shows. This skill makes that page.

The template is the v4 CSoC audit:
`app/docs/certificates-of-compliance/audits/v4-csoc-error-and-empty-states.html`,
served at `/docs/certificates-of-compliance/audits/v4-csoc-error-and-empty-states`.
Copy its structure and markup. Do not change its layout: the user set every
rule below on 9 Dec 2026.

`<skill>` below means `.claude/skills/audit-error-and-empty-states`.

## 1. Ask first

Ask, in one message, only what you cannot find:

- Which feature, and which version folder (`app/views/v4/...`)?
- Which personas see it (for v4: all users, and anything under `explorations/`)?

The page goes in the feature's topic folder:
`app/docs/<topic>/audits/<slug>-error-and-empty-states.html`. Use an existing
topic folder; never make a new one.

## 2. List the states

Read the feature's words files (`*.content.md`), templates, includes, routes
and `app/lib/` helpers. List every:

- **Error state**: error summaries, inline errors, warning text after a
  failed or out-of-date action. Group them by area, as the template does
  (for example forms and decisions, list actions, a multi-page flow).
- **Who can act** message: what a user sees on a case they cannot act on.
- **Empty state**: text in place of a table or list, and "No data" or
  "Not applicable" in a cell or summary list row.

Note for each: the page, what the user does to reach it, and the file the
words come from. Skip success banners and the browser's own form checks.

## 3. Write the states file

Write `<skill>/states/<slug>.js`, one `add(id, run)` per state. Copy the
shape of `<skill>/states/v4-csoc.js`:

```js
module.exports = (h, add) => {
  const { go, cont, errorLocs, emptyIn } = h
  add('accept-no-choice', async (p) => {
    await go(p, '/v4/.../accept-certificate?orgId=100036'); await cont(p).click()
    return { hl: errorLocs(p), text: h.errorText(p) }
  })
}
```

- `run(page, context)` does what a user would do, then returns
  `{ hl: [locators to outline], text: locator holding the words }`.
- Helpers: `go`, `cont`, `textIn`, `errorLocs`, `errorText`, `emptyIn`, `ROOT`.
- For an out-of-date page, change the same cases in a second tab
  (`context.newPage()`) or with `context.request.post`, then act in the first.
- Only the browser session may change. Never edit a data file to reach a state.

## 4. Capture

With the prototype running (`npm run dev`):

```bash
node <skill>/capture.js <skill>/states/<slug>.js app/assets/images/docs/<slug>-error-and-empty-states [id,id,...]
```

It opens a fresh 1280×900 session for each state. It outlines the state in pink
(`5px solid #d53880`, offset 6px), scrolls it to the middle of the window,
and saves `<id>.png`. An error state outlines both the error summary and the
inline error by the field (`errorLocs`). When the inline error is below the
window, it adds a second window-height shot under the first, starting where the
first ends, so nothing shows twice. A grey band marks page that was left out.
It then saves a second shot, `<id>--sr.png`, in which every visually hidden
text and aria-label shows in place, white on pink: what a screen reader also
reads out. A state that fails gets one more go in a fresh session.
`_results.json` keeps each state's address and words. Delete that file
before you commit.

Fix a state that still fails and run it again by id. A state you cannot reach
with the mock data goes in "In the code, not reached", with the reason.

Read every screenshot. Every outlined part must be in view: for an error, the
summary and the message by the field. Then run
`pngquant --force --ext .png --quality 70-95` on the new images.

## 5. Write the page

Copy the template page, keep its head, chrome and side navigation, and
replace the content. The rules:

- H1, the "Copy to Mural" button, then straight into the first table. There is no Summary, "What stands out",
  "In production, not in v4" or "How this was made" section.
- Sections in this order: Error states (one sub-table per area), Allocation,
  Empty states, In the code, not reached. Leave out a section with no rows,
  and its side navigation link.
- Each table sits in `<div class="moj-scrollable-pane" role="region" tabindex="0">`
  with a caption like `Forms and decisions: 7 error states`, class
  `govuk-table__caption govuk-table__caption--s govuk-!-margin-bottom-4`, so
  section headings stay bigger than table captions.
- Columns: **Page** (the page's name in plain words, never its address),
  **When it happens** (one short sentence, for example "Assign with nothing
  ticked."), **Screenshot**. No "What it says" or "Shown as" column. Add a
  column only if the user asks for it (the template's Forms table has "CDP
  production").
- Put a feature flag the state needs at the end of When it happens.
- Screenshot header: `govuk-table__header govuk-!-width-one-half`. Cell:

  ```html
  <a class="govuk-link" href="/public/images/docs/<dir>/<id>.png"><img src="/public/images/docs/<dir>/<id>.png" width="640" alt="<Page> showing <the words>, outlined"></a>
  ```

  Take the words for the alt text from `_results.json`. The keyline comes from
  `_docs.scss` (`.app-doc main .govuk-table__cell img`). Never style a doc
  on its own.
- "In the code, not reached" has no screenshots, so it keeps the words:
  What it says, Where, Why it was not reached, Words from (file name in
  `<code>`).
- Placeholder wording in the prototype (`[Placeholder text]`, `[Error message]`)
  shows in the screenshot as it is. Never fill it in or suggest wording.

- Add the "Copy to Mural" button: `node <skill>/add-mural-button.js <page>`.
  It puts the button under the H1 and inlines the shared export client. When
  `--sr.png` shots exist, it also adds a "Show screen reader text" checkbox
  that swaps every screenshot for its `--sr` twin (a row with no twin keeps
  its plain shot). Each
  table becomes its caption, then cards of 4 a row: the row's words above its
  screenshot. Run it again after any change to the page.

## 6. List it and check it

- Add the page to the feature's `evidence` list in `app/docs/_assessments.json`.
  It is not a new child.
- Add its slug to the topic's card in `app/routes.js` (the `docs` or `groups`
  list for that topic).
- Load the page and check that no image is broken. Open it for the user.
- Commit the page, its images, the states file and the two list changes
  together, in one command.

## Re-running an audit

The prototype changes, so re-run with the existing states file. Update any
locator or address that has moved, capture again into the same folder, and
update only the rows whose state changed. A state that no longer exists:
delete its row and image.
