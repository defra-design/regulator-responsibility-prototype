# Manual checks

The two thirds axe cannot find. This is GDS's own
[basic accessibility check](https://www.gov.uk/government/publications/doing-a-basic-accessibility-check-if-you-cant-do-a-detailed-one)
and the manual half of the
[GDS monitoring method](https://www.gov.uk/guidance/accessibility-monitoring-how-we-test),
written for prototypes.

Do these against the running prototype (`npm run dev`), on the **real states** — a
populated list, an empty list, and a submitted form showing its errors. Most
accessibility failures live in the error state, which axe will never reach by
itself.

---

## 1. Keyboard only

Put the mouse down. Tab from the very top of the page.

- [ ] The **first** tab stop is the skip link, and activating it moves focus to
      the main content.
- [ ] Every link, button, input, tab, sortable header and checkbox is reachable.
- [ ] **Focus is always visible** — the GOV.UK yellow. If focus disappears,
      something is either `outline: none` or off-screen.
- [ ] Tab order matches the visual order. Left to right, top to bottom.
- [ ] Nothing traps focus. You can always tab onwards or out.
- [ ] `Enter` activates links and buttons; `Space` activates buttons,
      checkboxes and radios; arrow keys move within a radio group and a tab list.
- [ ] Nothing changes context just from receiving focus (3.2.1).
- [ ] A **scrollable table container is reachable** — if a region scrolls, a
      keyboard user must be able to focus it and scroll it (see
      prototype-traps).
- [ ] Focus is never hidden behind sticky chrome when you tab down the page
      (2.4.11, new in WCAG 2.2).

## 2. Zoom and reflow

- [ ] **200% zoom** (`Cmd`/`Ctrl` and `+`) — everything still usable, nothing
      overlapping or cut off.
- [ ] **400% zoom** — content reflows to a single column. No information and no
      controls are lost.
- [ ] **320px wide** — no horizontal scrolling of the *page*. Run
      `node <skill>/a11y-check.js <url> --width=320` and also look at it.
      A wide table may scroll inside its own container; the page may not.
- [ ] **Text size only** to 200% (browser font setting, not page zoom) — nothing
      clipped by a fixed height.

## 3. Focus management

The check that matters most on a service with many actions, and the one axe
cannot do at all.

- [ ] Submitting a form with errors **moves focus to the error summary**, and
      the summary's links jump to the field they name.
- [ ] After an action that reloads the page (approve, cancel, assign), focus
      lands somewhere meaningful — the success banner or the heading — not
      silently at the top of the document.
- [ ] A change that does **not** move focus is announced instead: a live region
      for "3 selected", a filter count, a saved state (4.1.3).
- [ ] Opening and closing anything overlay-like returns focus to the control
      that opened it.

## 4. Structure and semantics

Read the rendered HTML, not the template.

- [ ] Exactly one `<h1>`, and it says what the page is.
- [ ] Heading levels descend without skipping. Headings are real headings, not
      bold paragraphs.
- [ ] `{% block pageTitle %}` is set, describes the page, and is prefixed
      "Error: " when the page is showing errors.
- [ ] Every table has a `<caption>` (visually hidden is fine) and `scope` on its
      header cells.
- [ ] Radio and checkbox groups sit in a fieldset with a legend.
- [ ] Lists are `<ul>`/`<ol>`.
- [ ] Landmarks present: header, `<main id="main-content">`, footer. Repeated
      navigation regions have distinguishing `aria-label`s.

## 5. Content read out of context

- [ ] **Link text alone says where it goes.** "View", "Change", "Accept"
      repeated down a table needs `visuallyHiddenText` naming the row.
- [ ] **Labels say what to enter**, and clicking the label focuses the field.
- [ ] **Error messages say how to fix it**, not just that something is wrong.
- [ ] **Alt text carries what the image carries.** Decorative images are `alt=""`.
- [ ] Nothing relies on shape, size or position to be understood.

## 6. Colour

- [ ] **Colour is never the only signal.** Squint, or view in greyscale: can you
      still tell the statuses apart? GOV.UK tags carry text, so they pass —
      custom dots, bars, row highlights and chart segments may not.
- [ ] **Contrast is measured, never judged.** axe reports the computed ratio;
      for anything it cannot reach, use the browser's colour picker or the
      Colour Contrast Analyser. 4.5:1 normal text, 3:1 large text, 3:1 for
      focus indicators, borders, icons and chart lines.
- [ ] Custom colours in the prototype's Sass and any chart palette get
      checked explicitly — stock GOV.UK colours already pass.

## 7. Where it stops

Three things this skill cannot do, and every report says so:

- **No screen-reader run.** VoiceOver (`Cmd` + `F5` on macOS) with the rotor is
  the nearest a sighted reviewer gets; it is not the same as a real NVDA or
  JAWS user, and it is not evidence of conformance.
- **No testing with disabled users.** GDS treats this as the real test.
- **No assistive-technology matrix.** Screen magnifier, speech input and switch
  access are untested.

State these as untested, not as passed.
