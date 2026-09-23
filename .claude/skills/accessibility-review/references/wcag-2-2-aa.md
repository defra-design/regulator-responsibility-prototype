# WCAG 2.2 — every level A and AA criterion

The legal standard for this service. Level AAA is out of scope and is never
reported as a failure.

**How to read the "Check with" column:** `axe` means the automated pass is
reliable for it; `manual` means only a person can decide; `code` means read the
template. Most criteria need more than one.

Source: [Guide to WCAG](https://alphagov.github.io/guide-to-wcag/) ·
[Understanding WCAG 2.2](https://www.gov.uk/service-manual/helping-people-to-use-your-service/understanding-wcag)

---

## 1. Perceivable

| # | Criterion | Lvl | In this prototype | Check with |
|---|---|---|---|---|
| 1.1.1 | Non-text Content | A | Every image, icon and chart carries its information in text. The icon-only search button needs an accessible name. Decorative images get `alt=""`. SVG charts need a text alternative or an adjacent table. | axe + code |
| 1.2.1 | Audio-only and Video-only | A | No media in this prototype. Mark N/A. | — |
| 1.2.2 | Captions (Prerecorded) | A | N/A | — |
| 1.2.3 | Audio Description or Media Alternative | A | N/A | — |
| 1.2.4 | Captions (Live) | AA | N/A | — |
| 1.2.5 | Audio Description (Prerecorded) | AA | N/A | — |
| 1.3.1 | Info and Relationships | A | The big one here. Table headers with `scope`, `<caption>` on every table, fieldset + legend around radio/checkbox groups, real heading levels, lists as lists. Visual grouping that exists only as spacing fails this. | axe + code |
| 1.3.2 | Meaningful Sequence | A | DOM order matches reading order. Watch anything positioned with custom SCSS, and hidden tab panels. | manual |
| 1.3.3 | Sensory Characteristics | A | No instruction relies on shape, size or position — "the button on the right", "the green tag". | code |
| 1.3.4 | Orientation | AA | Nothing locked to landscape. Stock GOV.UK is fine. | manual |
| 1.3.5 | Identify Input Purpose | AA | `autocomplete` on inputs collecting the user's own details (name, email, tel). CLAUDE.md already requires this. | code |
| 1.4.1 | Use of Colour | A | Status must never be colour alone. GOV.UK tags carry text, so they pass — but check any custom dot, bar, chart segment or row highlight in `_v3.scss`. | manual + code |
| 1.4.2 | Audio Control | A | N/A | — |
| 1.4.3 | Contrast (Minimum) | AA | 4.5:1 for normal text, 3:1 for large. Custom tag and chart colours are where this breaks — stock GOV.UK colours pass. | axe |
| 1.4.4 | Resize Text | AA | Usable at 200% text size. Anything sized in `px` that should be `rem` fails. | manual |
| 1.4.5 | Images of Text | AA | No text baked into images. Screenshots inside `/docs` artefacts are exempt as they are the subject. | code |
| 1.4.10 | Reflow | AA | 320px wide with no horizontal scrolling of the page. Wide tables must scroll *inside* their own container — see `.v3-table-scroll` in prototype-traps. | manual (`--width=320`) |
| 1.4.11 | Non-text Contrast | AA | 3:1 for focus indicators, input borders, chart lines, icons. Custom focus styles and chart palettes are the risk. | axe + manual |
| 1.4.12 | Text Spacing | AA | No clipping when line height and letter spacing are increased. Fixed-height containers break this. | manual |
| 1.4.13 | Content on Hover or Focus | AA | Anything appearing on hover must be dismissible, hoverable and persistent. Applies to custom tooltips, not to `govukDetails`. | manual |

## 2. Operable

| # | Criterion | Lvl | In this prototype | Check with |
|---|---|---|---|---|
| 2.1.1 | Keyboard | A | Everything operable by keyboard: sortable table headers, tabs, multi-select, and any scroll container (a scrollable region needs to be focusable). | manual |
| 2.1.2 | No Keyboard Trap | A | Focus can always move on. Watch custom overlays and dialogs. | manual |
| 2.1.4 | Character Key Shortcuts | A | No single-character shortcuts. N/A unless one is added. | code |
| 2.2.1 | Timing Adjustable | A | No time limits. N/A. | — |
| 2.2.2 | Pause, Stop, Hide | A | Nothing auto-updates or animates. Check any live-updating counter. | manual |
| 2.3.1 | Three Flashes | A | N/A | — |
| 2.4.1 | Bypass Blocks | A | Skip link present and working — confirm it in the version layout, not just in the Design System. | manual |
| 2.4.2 | Page Titled | A | Every page sets `{% block pageTitle %}`, describing the page, not the service. Error states should prefix "Error: ". | code |
| 2.4.3 | Focus Order | A | Tab order follows visual order. Hidden tab panels must not put focus in an invisible panel. | manual |
| 2.4.4 | Link Purpose (In Context) | A | "View", "Change" and "Continue" repeated down a table all need `visuallyHiddenText` naming the row. | code |
| 2.4.5 | Multiple Ways | AA | More than one route to a page — navigation plus search, or a linked index. Applies to the service, not each page. | manual |
| 2.4.6 | Headings and Labels | AA | Headings and labels describe what follows. Sentence case per CLAUDE.md. | code |
| 2.4.7 | Focus Visible | AA | The GOV.UK yellow focus indicator, never suppressed. Grep for `outline: none` / `outline: 0`. | manual + code |
| 2.4.11 | Focus Not Obscured (Minimum) | AA **new in 2.2** | A focused element is not hidden behind sticky headers or footers. The Defra chrome and the docs contents rail are the candidates. | manual |
| 2.5.1 | Pointer Gestures | A | No multi-point or path-based gesture required. | manual |
| 2.5.2 | Pointer Cancellation | A | Actions fire on release, not press. Stock components pass. | code |
| 2.5.3 | Label in Name | A | A control's accessible name contains its visible text. Breaks when an `aria-label` replaces a visible label with different words. | axe + code |
| 2.5.4 | Motion Actuation | A | N/A | — |
| 2.5.7 | Dragging Movements | AA **new in 2.2** | Anything draggable has a single-pointer alternative. N/A unless drag-to-reorder is added. | manual |
| 2.5.8 | Target Size (Minimum) | AA **new in 2.2** | Targets at least 24×24 CSS px, or adequately spaced. Small icon buttons and tightly packed table links are the risk. | manual |

## 3. Understandable

| # | Criterion | Lvl | In this prototype | Check with |
|---|---|---|---|---|
| 3.1.1 | Language of Page | A | `<html lang="en">`. | axe |
| 3.1.2 | Language of Parts | AA | Welsh content needs `lang="cy"` — the v3 layout supports `mainLang`. | code |
| 3.2.1 | On Focus | A | Focusing something does not change context. | manual |
| 3.2.2 | On Input | A | No auto-submit on change. Check filters and any `onchange` handler. | code |
| 3.2.3 | Consistent Navigation | AA | Navigation in the same order on every page. Feature folders drifting apart is the risk — `cross-folder-consistency-checker` covers this ground. | manual |
| 3.2.4 | Consistent Identification | AA | The same action is called the same thing everywhere. | manual |
| 3.2.6 | Consistent Help | A **new in 2.2** | Help/contact, where offered, sits in the same place on every page. | manual |
| 3.3.1 | Error Identification | A | Errors described in text. `govukErrorSummary` at the top **and** inline `errorMessage` on the field — never one without the other. | code |
| 3.3.2 | Labels or Instructions | A | Every input has a visible label or legend. Placeholder text is not a label. | axe + code |
| 3.3.3 | Error Suggestion | AA | The message says how to fix it — "Enter a date in the format 31 1 2026", not "Invalid date". | code |
| 3.3.4 | Error Prevention (Legal, Financial, Data) | AA | Irreversible actions (accept, cancel a certificate, bulk assign) are reversible, checked, or confirmed. | manual |
| 3.3.7 | Redundant Entry | A **new in 2.2** | Don't ask twice for the same information in one process — auto-populate or offer it. | manual |
| 3.3.8 | Accessible Authentication (Minimum) | AA **new in 2.2** | No cognitive test (puzzle, memorised code) to log in. N/A to this prototype. | — |

## 4. Robust

| # | Criterion | Lvl | In this prototype | Check with |
|---|---|---|---|---|
| 4.1.1 | Parsing | A | Obsolete in WCAG 2.2 — no longer reported as a failure. Malformed markup still surfaces under other criteria. | — |
| 4.1.2 | Name, Role, Value | A | Every control exposes a name, a role and its state. Custom controls and icon-only buttons are the risk; sortable headers need `aria-sort`. | axe + code |
| 4.1.3 | Status Messages | AA | A change announced without moving focus — "3 selected", "Filter applied", a success banner — needs a live region. | code |
