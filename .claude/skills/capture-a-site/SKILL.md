---
name: capture-a-site
description: >
  Screenshot every user flow of a live website or service that needs a login,
  organised by journey, without Claude ever handling a username or password.
  Asks which URL to capture, the user signs in once in a visible browser, only
  the session cookies are saved outside the repo, then Playwright walks the
  site and captures each screen. Use when the user says "capture a site",
  "screenshot the live service", "go through dev9 / the real service and grab
  every screen", "capture every user flow on <url>", wants to compare the
  prototype against the built service, or wants to re-run a previous site
  capture. Not for the local prototype — use confluence-snapshot or
  screenshot-page for that.
---

# capture-a-site

Drive a real, signed-in website with Playwright and capture every screen of
every user flow into `~/Desktop/<host>-screens/<flow>/<NN>-<name>.png`, with a
`manifest.json`, a `README.md` table per flow and an `index.html` with the
screens inline. Works for any URL; the flow file describes the journeys.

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
Capture **every journey up to and including its confirmation step, and never
press the final confirm**. That means:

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
- The confirmation page is the last capture of a branch. Do not click "Yes",
  "Confirm", "Accept", "Save" or similar on it. If a button's effect cannot be
  predicted (no confirmation page has been seen for it), click it once, and if
  a confirmation page appears capture it; if the action happens immediately,
  record that in the manifest note as a `SITE BUG:` and in the handover.
- Only ask the user about scope when the site has more journeys than a single
  run can sensibly cover; otherwise capture everything.

### 4. Discover, then write or reuse a flow file
For a new site, explore before scripting: for each page dump the H1s, `main a`
links, and every `form` with its field names and buttons, and click through
once in a throwaway script in the scratchpad. Then write
`flows/<host>.js` (see "Writing a flow file"). For a known site, reuse its
flow file.

### 5. Capture
```
node .claude/skills/capture-a-site/capture.js .claude/skills/capture-a-site/flows/<host>.js
node .claude/skills/capture-a-site/capture.js <flow-file> --only 03-applications,05-packaging   # re-run some flows
node .claude/skills/capture-a-site/capture.js <flow-file> --fresh                               # wipe and start again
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
captured and why, and anything that changed on the site (it should be
nothing). Suggest deleting the session when done:
`rm ~/.config/capture-a-site/<host>.auth.json`.

## Writing a flow file

A flow file exports `{ title, intro, start, before?, flows }`. `start` is the
signed-in landing URL. Each flow is `{ label, run: async (s, folder) => {} }`
where `s` is the session from `lib.js`:

| helper | does |
|---|---|
| `go(path)` | navigate (path or full URL), wait for network idle |
| `shot(folder, name, note?)` | full-page PNG, numbered in order, recorded in the manifest |
| `nav(fn)` | run a click that navigates and wait for the **new** page (a bare `waitForLoadState` resolves against the old one and gives blank screenshots) |
| `clickLink(name)` / `clickButton(name)` | by accessible name, via `nav` |
| `clickRow(selector?)` | click the first row control on a list (rows may be submit buttons styled as links; detail pages may be session-scoped so direct URLs fail) |
| `clearFilters(listUrl)` / `applyFilter(listUrl, [names])` | GOV.UK-style filters; some services POST them and they **stick in the session**, so every filter run clears first |
| `submitEmpty()` | submit the visible form with nothing filled in. **Only on forms known to validate** |
| `dismissCookies()` | reject analytics and hide the banner |
| `page` | the raw Playwright page for anything else |

Prefer `getByRole` for buttons. Select checkboxes with
`input[type=checkbox][name=...]` because a hidden `false` input may share the
name. Put a short note on every capture that is an action page ("Not
submitted") or a validation state ("Empty submit validation"); prefix site
defects with `SITE BUG:` so the index highlights them.

## Known behaviour: pEPR Regulators' Service (rwd-dev9, Sep 2026)

Flow file: `flows/rwd-dev9-regulators.js`.

- Azure B2C sign-in fields are `#email`, `#password`, `#next`. `networkidle`
  resolves before the redirect; wait for the URL to return to the service host.
- Six journeys from home: manage account, applications for approved and
  delegated people, registration submissions, packaging data submissions,
  organisation details submissions, organisations search.
- **Registration "Query registration" has no server-side validation**: an
  empty submit is accepted and sets the record to Queried. This happened once
  on 23 Sep 2026 to ZAAFAN FOR TRADING LIMITED. "Refuse registration" and
  "Cancel registration" also accept an empty reason and advance to a further
  step. The flow file captures those pages but never submits them.
- The Accept button on an application POSTs straight from the detail page
  (`journeyType=Accept`). Not yet followed; the threshold above says to follow
  it once and capture the confirmation page if there is one.
- Gaps still to close in `flows/rwd-dev9-regulators.js` so it meets the
  threshold: applications Accept and the confirmation after a filled reject
  reason and a filled transfer; registration query / refuse / cancel with a
  placeholder reason through to their confirmation pages; packaging and
  organisation-details reject with a filled reason through to confirmation;
  add-team-member with a placeholder email through to the check page.
- An empty organisation search returns the generic "Something has gone wrong"
  page rather than a validation message.
