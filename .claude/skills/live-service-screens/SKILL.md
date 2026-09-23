---
name: live-service-screens
description: >
  Capture screens from a LIVE, authenticated service (the real pEPR Regulators'
  Service dev environments such as rwd-dev9) organised by user flow, without
  Claude ever handling a username or password. The user signs in once in a
  visible browser; only the session cookies are saved, outside the repo. Use
  when the user wants to "screenshot the live service", "capture every user
  flow on dev9", "go through the real service and grab the screens", compare
  the prototype against the built service, or re-run a previous live capture.
  Not for the local prototype — use confluence-snapshot or screenshot-page for that.
---

# live-service-screens

Drive a real, signed-in service with Playwright and capture every screen of
every user flow into `~/Desktop/<host>-screens/<flow>/<NN>-<name>.png`, with a
`manifest.json`, a `README.md` table per flow and an `index.html` with the
screens inline.

## The credential rule

**Never ask for, accept, type, or store a username or password.** If the user
offers credentials in chat, say no and point them at step 1. Everything below
works from a saved *session* (cookies and tokens) that the user creates
themselves and that lives outside the repo at
`~/.config/live-service-screens/<host>.auth.json` (mode 600). Sessions expire;
when one does, the scripts stop with the instruction to re-run step 1.
`*.auth.json` is git-ignored as a belt-and-braces measure.

## Workflow

### 1. The user signs in (they run this, not you)
Tell the user to run, in the Claude Code prompt:
```
! npm run live-login
```
(or `! npm run live-login -- https://<other-env>/regulators/home`). A browser
opens; they sign in; the script waits for the redirect back to the service
host, saves the session and closes. It prints where the session was saved.
Do not run it yourself unless the user asks you to. The password is typed into
the browser window either way, never into a tool call, but it is the user's
choice.

### 2. Confirm scope (one short question at most)
Which environment, which flows, and how far into actions to go. The default
and strongly recommended rule: **stop at the confirmation step, never submit
an action**. The regulators' service has forms with no server-side validation
(see "Known behaviour"), so an "empty submit to capture the error" can change
a record. Only use `submitEmpty()` on forms the flow file already marks as
validating.

### 3. Capture
```
node .claude/skills/live-service-screens/capture.js .claude/skills/live-service-screens/flows/rwd-dev9-regulators.js
node .claude/skills/live-service-screens/capture.js <flow-file> --only 03-applications,05-packaging-data-submissions   # re-run some flows
node .claude/skills/live-service-screens/capture.js <flow-file> --fresh                                              # wipe and start again
```
Run from the repo root so `playwright` resolves. Env overrides: `LIVE_SERVICE_URL`,
`LIVE_AUTH_STATE`, `LIVE_OUT_DIR`. The Bash sandbox can't `mkdir` or `cp` on the
Desktop, but Node can write there; keep every step in Node.

### 4. Verify, then build the index
Read three or four PNGs (a list, a detail, an error state) to confirm they show
the intended state. Then:
```
node .claude/skills/live-service-screens/build-index.js <flow-file>
```

### 5. Hand over
Give the folder path, the screen count per flow, what was deliberately not
captured and why, and anything that changed on the environment (it should be
nothing). Suggest the user delete the session file when they are done:
`rm ~/.config/live-service-screens/<host>.auth.json`.

## Writing or extending a flow file

A flow file exports `{ title, intro, before?, flows }`. Each flow is
`{ label, run: async (s, folder) => {} }` where `s` is the session from
`lib.js`:

| helper | does |
|---|---|
| `go(path)` | navigate (path or full URL), wait for network idle |
| `shot(folder, name, note?)` | full-page PNG, numbered in order, recorded in the manifest |
| `clearFilters(listUrl)` / `applyFilter(listUrl, [names])` | list filters are POSTed and **stick in the session** on this service, so every filter run clears first |
| `clickRow(selector?)` | click the first row control (rows are `<button type=submit>` styled as links; detail pages are session-scoped, so direct URLs 500) |
| `clickLink(name)` / `clickButton(name)` | by accessible name, then wait |
| `submitEmpty()` | submit the visible form with nothing filled in. **Only on forms known to validate** |
| `dismissCookies()` | reject analytics and hide the banner |
| `page` | the raw Playwright page for anything else |

Discover a new journey before scripting it: dump headings, links and forms per
page (`main a`, `form` with field names) and click through once by hand in a
throwaway script. Prefer `getByRole` for buttons. Select checkboxes with
`input[type=checkbox][name=...]` because a hidden `false` input shares the name.

## Known behaviour of the regulators' service (rwd-dev9, Sep 2026)

- Azure B2C sign-in fields are `#email`, `#password`, `#next`. `networkidle`
  resolves before the redirect; wait for the URL to return to the service host.
- Six journeys from home: manage account, applications for approved and
  delegated people, registration submissions, packaging data submissions,
  organisation details submissions, organisations search. All documented in
  `flows/rwd-dev9-regulators.js`.
- **Registration "Query registration" has no server-side validation**: an
  empty submit is accepted and sets the record to Queried. This happened once
  on 23 Sep 2026 to ZAAFAN FOR TRADING LIMITED. "Refuse registration" and
  "Cancel registration" also accept an empty reason and advance to a further
  step. The flow file captures those pages but never submits them.
- The Accept button on an application POSTs straight from the detail page;
  there is no known safe way to find out whether a confirmation step follows.
  Not captured.
- An empty organisation search returns the generic "Something has gone wrong"
  page rather than a validation message.
