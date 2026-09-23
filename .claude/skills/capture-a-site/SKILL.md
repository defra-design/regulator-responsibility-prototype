---
name: capture-a-site
description: >
  Screenshot every user flow of a live website or service that needs a login,
  organised by journey, without Claude ever handling a username or password.
  Asks which URL to capture, the user signs in once in a visible browser, only
  the session cookies are saved outside the repo, then Playwright walks the
  site and captures each screen. Use when the user says "capture a site",
  "screenshot the live service", "go through the real service and grab every
  screen", "capture every user flow on <url>", wants to compare a
  prototype against the built service, or wants to re-run a previous site
  capture. Not for the local prototype — use confluence-snapshot or
  screenshot-page for that.
---

# capture-a-site

Drive a real, signed-in website with Playwright and capture every screen of
every user flow into
`~/Desktop/<site>-screens/<NN-journey>/<NN-sub-journey>/<NN-step>.png`, with a
`manifest.json`, a `README.md` table per journey and sub-journey, and an
`index.html` with the screens inline. `<site>` is the first part of the host
name, for example `~/Desktop/rwd-dev9-screens/` for
`rwd-dev9.azure.defra.cloud`. Works for any URL; the flow file describes the
journeys.

## The credential rule

**Never ask for, accept, type, or store a username or password.** If the user
offers credentials in chat, decline and point them at step 2 (and suggest
rotating the password if it has already been pasted). Everything works from a
saved *session* (cookies and tokens) that the user creates themselves and that
lives outside the repo at `~/.config/capture-a-site/<host>.auth.json`
(mode 600). Sessions expire; when one does, the scripts stop with the
instruction to sign in again. `*.auth.json` is git-ignored as a belt-and-braces
measure.

## Workflow

### 1. Ask which URL to capture — every time
**Always ask, on every invocation, even if a URL was mentioned earlier in the
conversation or a session already exists:** "Which URL do you want to
capture?" One question, nothing else, then wait. The user may want a different
site from last time. Use the page they would land on after signing in, for
example a home or dashboard page. Once answered, look in `flows/` for a flow
file whose `start` matches that host and say whether one exists.

### 1b. Ask whether to change data — every time
Once the URL is answered, ask one more question with `AskUserQuestion`, on
every invocation and never carried over from an earlier run:

> Do you want the capture to stop before any action that changes data, or to
> run through and press the final confirm?

- **Stop before changing data (Recommended)** — every branch ends on its
  confirmation page; nothing on the site changes. This is the default.
- **Run through and change data** — the final confirms are pressed, so records
  change and the site may email real people (reason text often goes straight
  into an email). Only on a test environment the user may change, ideally with
  records they own.

If they choose to change data, confirm which environment it is and, where the
flow picks "the first row", whether any record is off limits. Then run with
`--change-data`. Without that flag nothing is ever pressed, whatever the flow
file says.

### 2. The user signs in (they run this, not you)
Tell the user to run, in the Claude Code prompt, with the URL from step 1:
```
! npm run site-login -- https://<host>/<landing-page>
```
A browser opens at that URL; they sign in there. The script finishes when the
site returns to its own host off a sign-in path, or when they press Enter in
the terminal, then saves the session and prints where. It also records the URL
in `~/.config/capture-a-site/last.json`, which the capture scripts fall back to.
Do not run the login yourself unless the user asks you to; the password goes
into the browser window either way, never into a tool call.

### 3. The capture threshold
Capture **every journey up to and including its confirmation step**. In stop
mode (the default) **never press the final confirm**. In change-data mode the
final confirm is pressed, and only ever through `s.commit()` (see "Writing a
flow file"), which does nothing without `--change-data`. That means:

- Follow every action button and link from every page state (list, filtered
  list, each detail status): Accept, Reject, Grant, Query, Refuse, Cancel,
  Transfer, Remove, Add, and so on. A journey is not covered until its last
  screen before the irreversible step has been captured.
- When a step needs input to move on (a reason, a radio, a date), fill it with
  obvious placeholder text such as `capture-a-site test — do not action` and
  continue, so the next step and the confirmation page are reached. Placeholder
  input is fine because the final confirm is never pressed.
- Capture each form's validation error too (submit it empty) **only when the
  form is known to validate**. Some real services accept an empty submit and
  act on it (see "Known behaviour"); on those, fill the field instead.
- In stop mode the confirmation page is the last capture of a branch. Do not
  click "Yes", "Confirm", "Accept", "Save" or similar on it. In change-data
  mode, press it with `s.commit()` and capture the page that follows. If a button's effect cannot be
  predicted (no confirmation page has been seen for it), click it once, and if
  a confirmation page appears capture it; if the action happens immediately,
  record that in the manifest note as a `SITE BUG:` and in the handover. A
  button already known to act at once (no confirmation page) is itself the
  final confirm: wrap it in `s.commit()`.
- Only ask the user about scope when the site has more journeys than a single
  run can sensibly cover; otherwise capture everything.

### 4. Discover, then write or reuse a flow file
For a known site, reuse its flow file (see "Where flow files live"). For a
new site, explore before scripting: for each page dump the H1s, `main a`
links, and every `form` with its field names and buttons, and click through
once in a throwaway script in the scratchpad. Then copy `flows/example.js` to
the project's `scripts/site-flows/<host>.js` and describe every journey and
sub-journey (see "Naming and organisation" and "Writing a flow file").

### 5. Capture
```
node .claude/skills/capture-a-site/capture.js scripts/site-flows/<host>.js
node .claude/skills/capture-a-site/capture.js <flow-file> --only 03-applications,05-packaging   # re-run some flows
node .claude/skills/capture-a-site/capture.js <flow-file> --fresh                               # wipe and start again
node .claude/skills/capture-a-site/capture.js <flow-file> --change-data                         # only if chosen in step 1b
```
Run from the repo root so `playwright` resolves. The start URL comes from
`LIVE_SERVICE_URL`, else the flow file's `start`, else the last sign-in.
Other env overrides: `LIVE_AUTH_STATE`, `LIVE_OUT_DIR`. The Bash sandbox can't
`mkdir` or `cp` on the Desktop, but Node can write there; keep every step in Node.

### 6. Verify, then build the index
Read three or four PNGs (a list, a detail, an error state) to confirm they show
the intended state, and that nothing is blank below the header. Then:
```
node .claude/skills/capture-a-site/build-index.js <flow-file>
```

### 7. Hand over
Give the folder path, the screen count per flow, what was deliberately not
captured and why, and anything that changed on the site. In stop mode that
should be nothing. In change-data mode, list every `DATA CHANGED:` capture
from the manifest: the record, the action and the page it landed on. Suggest deleting the session when done:
`rm ~/.config/capture-a-site/<host>.auth.json`.

## Naming and organisation

Three levels, all numbered so they sort in reading order:

```
03-applications/                     journey  = one item on the home page / main nav
  01-browse/                         sub-journey = one thing the user can do in it
    01-list.png
    02-list-page-2.png
    03-list-filtered-delegated-person.png
  02-view/
    01-detail-approved-person.png
    02-detail-delegated-person.png
  03-accept/
    01-confirm.png                   last screen before the irreversible step
  04-reject/
    01-reason.png
    02-reason-error.png              empty submit validation
    03-confirm.png                   reached with placeholder text; not submitted
  05-transfer/
    01-choose-regulator.png
    02-choose-regulator-error.png
    03-confirm.png
```

- **Journey** (`NN-journey`): one per top-level thing the site offers, in the
  order the site lists them. `00-sign-in` and `01-home` come first.
- **Sub-journey** (`NN-verb`): one per distinct thing the user can do inside a
  journey, named by the site's own verb: `browse` (list, filters, paging,
  search), `view` (detail page per status), then one per action (`accept`,
  `reject`, `grant`, `query`, `refuse`, `cancel`, `transfer`, `remove`, `add`,
  `invite`, `export`). Every action button on every page state gets its own
  sub-journey folder, even if it is one screen.
- **Step** (`NN-step`): the screen's role, not its H1: `list`,
  `list-filtered-<value>`, `detail-<status>`, `reason`, `reason-error`,
  `choose-<thing>`, `date`, `confirm`, `success` (only if it happened without
  a confirm, which is a `SITE BUG:`).
- Pass the folder to `shot()` as `'03-applications/04-reject'`. Give each
  sub-journey a label in the flow file (`subs: { '04-reject': 'Reject an
  application' }`) so the index reads well; the label defaults to the folder
  name humanised.
- Notes on each capture say how it was reached: "Not submitted", "Empty submit
  validation", "Reached with placeholder reason; not submitted", or
  `SITE BUG: …`.

## Writing a flow file

A flow file exports `{ title, intro, start, before?, flows }`. `start` is the
signed-in landing URL. Each flow (journey) is
`{ label, subs?: { '<NN-sub>': 'Label' }, run: async (s, journeyFolder) => {} }`
where `s` is the session from `lib.js`:

| helper | does |
|---|---|
| `go(path)` | navigate (path or full URL), wait for network idle |
| `shot('NN-journey/NN-sub', name, note?)` | full-page PNG, numbered within that sub-journey folder, recorded in the manifest |
| `nav(fn)` | run a click that navigates and wait for the **new** page (a bare `waitForLoadState` resolves against the old one and gives blank screenshots) |
| `clickLink(name)` / `clickButton(name)` | by accessible name, via `nav` |
| `clickRow(selector?)` | click the first row control on a list (rows may be submit buttons styled as links; detail pages may be session-scoped so direct URLs fail) |
| `clearFilters(listUrl)` / `applyFilter(listUrl, [names])` | GOV.UK-style filters; some services POST them and they **stick in the session**, so every filter run clears first |
| `submitEmpty()` | submit the visible form with nothing filled in. **Only on forms known to validate** |
| `commit(folder, name, fn, note)` | the final confirm of a branch. Stop mode: not pressed, logged, returns `false`. Change-data mode: runs `fn` via `nav`, captures the result with a `DATA CHANGED:` note, returns `true`. **The only way a flow file may press a final confirm** |
| `changeData` | `true` when the run was started with `--change-data` |
| `dismissCookies()` | reject analytics and hide the banner |
| `page` | the raw Playwright page for anything else |

Prefer `getByRole` for buttons. Select checkboxes with
`input[type=checkbox][name=...]` because a hidden `false` input may share the
name. Put a short note on every capture that is an action page ("Not
submitted") or a validation state ("Empty submit validation"); prefix site
defects with `SITE BUG:` so the index highlights them.

## Where flow files live

The skill folder is generic and shareable; it holds only `flows/example.js`,
a template. Site-specific flow files belong to the project that captures that
site, for example `scripts/site-flows/<host>.js`, and each one carries what is
known about its site in its header comment: sign-in quirks, filters that stick
in the session, forms that do not validate, known bugs. When asked to capture
a site, look there first for a flow file whose `start` matches the host.

Sessions and the last-used URL live in `~/.config/capture-a-site/`, never in
a repo. `npm run site-login` is a convenience alias; the script can also be run
directly with `node .claude/skills/capture-a-site/login.js <url>`.
