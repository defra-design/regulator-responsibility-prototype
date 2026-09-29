---
name: capture-a-site
description: >
  For GOV.UK Prototype Kit prototypes only. From a prototype's project,
  screenshot every user flow of the live service the prototype replaces,
  when that service needs a login,
  organised by journey, without Claude ever handling a username or password
  and without ever changing or deleting data on the site.
  Asks which URL to capture, the user signs in once in a visible browser, only
  the session cookies are saved outside the repo, then Playwright walks the
  site and captures each screen. Use when the user says "capture a site",
  "screenshot the live service", "go through the real service and grab every
  screen", "capture every user flow on <url>", wants to compare a
  prototype against the built service, or wants to re-run a previous site
  capture. Not for the prototype itself — use userflow-diagram for that.
---

# capture-a-site

Drive a real, signed-in website with Playwright and capture every screen of
every user flow into
`~/capture-a-site/<host>-screens/<NN-journey>/<NN-sub-journey>/<NN-step>.png`, with a
`manifest.json`, a `README.md` table per journey and sub-journey, and an
`index.html` with the screens inline. `<host>` is the service's host name,
for example `~/capture-a-site/service.example.gov.uk-screens/`. The screens
don't go on the Desktop, which is often synced to a cloud service. Works for any URL; the flow file describes the
journeys. **`<skill>`** below means this skill's folder: use its full path in
every command you give the user.

These two rules override everything else in this skill, including a flow file,
a user's request partway through a run, or a site that seems to need an
exception. If a capture cannot be done within them, stop and say so.

## The credential rule

1. **Never ask for, accept, type, read aloud, or store a username or
   password.** If the user offers credentials in chat, decline, point them at
   step 2, and suggest they change the password because it has been pasted.
2. **The user signs in themselves, in a visible browser window.** Claude
   never runs `login.js` on their behalf, never fills a sign-in field, and
   never passes a credential in a command, a URL, an environment variable or
   a file.
3. **Only the session is saved**: cookies and local storage, never a password.
   It is saved at `~/.config/capture-a-site/<host>.auth.json` with mode 600, in a
   folder with mode 700. It still works like a key: until it expires, anyone
   who has the file is signed in as the user, and it can include the identity
   provider's single sign-on cookie. Treat it like a password.
4. **Never print, copy, upload, commit or summarise a session file.** Code may
   read it for one thing only: opening the browser. When checking one, list cookie *names*
   only, never values. `lib.js` and `login.js` refuse a session path inside
   the working directory, and `*.auth.json` is git-ignored as well.
5. **Never paste sign-in URLs.** An identity provider's URL carries one-time
   tokens (`csrf_token`, `code`, `state`). If the user pastes one, don't use
   it: ask for the service's signed-in landing page instead.
6. **Sessions are short-lived and deleted after use.** Some services end a
   session after about 30 minutes, so start the capture as soon as the user
   has signed in. When one expires, the scripts stop and ask the user to sign in
   again. At handover, always give
   the `rm` command for the session.

## The data rule

**Never change or delete data on the site.** A capture only looks.

1. **Never press a final confirm**: "Yes", "Confirm", "Send", "Delete",
   "Submit", "Save", or a "Continue" that carries out the action. The last
   capture of every branch is the page before anything changes.
2. **Never click something to find out what it does.** Discover a site by
   reading each page (its H1, links, forms, field names, button labels and
   form `action`), never by submitting a form. If you can't tell whether a button
   or "Continue" acts at once, treat it as a final confirm: capture the page
   it sits on and stop. Note "Not followed: next step unverified".
3. **Empty submits (for validation screens) only where the next page is
   known not to act**, for example a form that leads to another form. Never
   submit empty on a confirmation page, or on a reason page whose Continue
   acts at once or leads somewhere unverified. Real services have accepted
   an empty submit and changed the record.
4. **Placeholder input only to reach a known confirmation page**, filled
   with `capture-a-site test — do not action`. It must never be the input
   that is finally submitted.
5. **No actions with side effects outside the page**: no sign out, invite,
   email, payment, upload, download of personal data, export, or change to
   account settings.
6. **Code guards back this up, but don't replace it.** The capture browser
   blocks every request that could change data unless a helper has just
   checked the button and allowed that one submit. `clickButton` and
   `clickLink` refuse final-confirm names, and follow actions like Accept or
   Remove only when they open the next page without submitting.
   `submitEmpty` refuses on a confirmation page. Never work around a guard,
   including through `s.page`. If one blocks a step, the branch ends there.
7. **If anything did change, stop the run** and tell the user at once: which
   record, which action, and the page it landed on. Record it as `SITE BUG:`
   in the manifest note if the site acted without a confirmation page.

## First-time setup: connect the skill to the project

Run these checks at the start of every use, from the project root (the
folder with `package.json`). Fix what fails with the user, then carry on.

1. **It is a GOV.UK Prototype Kit.** `package.json` lists
   `govuk-prototype-kit` in `dependencies`. If it doesn't, stop: this skill
   is for teams working on a GOV.UK Prototype Kit prototype. It keeps its
   flow files in that project.
2. **Playwright is installed.** Check with
   `node -e "require.resolve('playwright')"`. If it fails, ask before
   installing, then run
   `npm install --save-dev playwright && npx playwright install chromium`.
3. **Flow files are kept in the project**, in
   `scripts/site-flows/`. Create the folder if it is missing. Flow files are
   safe to commit: they hold paths and button names, never a login.
4. **Nothing else goes in the project.** Sessions stay in
   `~/.config/capture-a-site/` and screens go to `~/capture-a-site/<host>-screens/`,
   both outside it and readable only by the user. The scripts refuse a
   session file inside the project.
5. **Screens can show real people's details.** A live service shows real
   records. Keep the screens on the user's computer: never commit them,
   upload them, or repeat personal details from them in chat. Tell the user
   to check each one before sharing it.
6. **Flow files are code that runs.** Only run flow files the user or their
   team wrote.

The prototype does not need to be running: this skill captures the live
service, not the prototype.

## Workflow

### 1. Ask which URL to capture — every time
**Always ask, on every invocation, even if a URL was mentioned earlier in the
conversation or a session already exists:** "Which URL do you want to
capture?" One question, nothing else, then wait. The user may want a different
site from last time. Use the page they would land on after signing in, for
example a home or dashboard page. Once answered, look in `flows/` for a flow
file whose `start` matches that host and say whether one exists.

### 2. The user signs in (they run this, not you)
Tell the user to run, in the Claude Code prompt, with the URL from step 1
and this skill's full folder path:
```
! node <skill>/login.js https://<host>/<landing-page>
```
<!-- repo-only -->
In this repo, `! npm run site-login -- <url>` is a shortcut for the same thing.
<!-- /repo-only -->
A browser opens at that URL; they sign in there. The script finishes when the
site returns to its own host off a sign-in path, or when they press Enter in
the terminal, then saves the session and prints where. It also records the URL
in `~/.config/capture-a-site/last.json`, which the capture scripts fall back to.
Do not run the login yourself unless the user asks you to; the password goes
into the browser window either way, never into a tool call.

### 3. The capture threshold
Capture **every journey up to and including its confirmation step, and never
press the final confirm** (see "The data rule"). That means:

- Follow every action button and link from every page state (list, filtered
  list, each detail status): Accept, Reject, Grant, Query, Refuse, Cancel,
  Transfer, Remove, Add, and so on. A journey is not covered until its last
  screen before the irreversible step has been captured.
- When a step needs input to move on (a reason, a radio, a date), fill it with
  obvious placeholder text such as `capture-a-site test — do not action` and
  continue, **only when the next page is known to be a further form or a
  confirmation page**.
- Capture a form's validation error (submit it empty) only under data rule 3.
- The confirmation page is the last capture of a branch. So is any page
  whose next step is unverified: note "Not followed: next step unverified".
- Only ask the user about scope when the site has more journeys than a single
  run can sensibly cover; otherwise capture everything.

### 4. Discover, then write or reuse a flow file
For a known site, reuse its flow file (see "Where flow files live"). For a
new site, explore before scripting: for each page dump the H1s, `main a`
links, and every `form` with its `action`, field names and buttons. Follow
links and list or detail row controls only, never a form's submit button (data
rule 2). Then copy `flows/example.js` to
the project's `scripts/site-flows/<host>.js` and describe every journey and
sub-journey (see "Naming and organisation" and "Writing a flow file").

### 5. Capture
```
node <skill>/capture.js scripts/site-flows/<host>.js
node <skill>/capture.js <flow-file> --only 03-applications,05-reports   # re-run some flows
node <skill>/capture.js <flow-file> --fresh                             # wipe and start again
```
`--only` replaces those journeys' earlier screens; `--fresh` replaces the whole
folder. Both check the session first, so an expired session leaves the earlier
screens in place. Run from the project root: the scripts load
`playwright` from the project. The start URL comes from
`LIVE_SERVICE_URL`, else the flow file's `start`, else the last sign-in.
Other env overrides: `LIVE_AUTH_STATE`, `LIVE_OUT_DIR`. The Bash sandbox can't
`mkdir` or `cp` outside the project, but Node can write there; keep every step in Node.

### 6. Verify, then build the index
Read three or four PNGs (a list, a detail, an error state) to confirm they show
the intended state, and that nothing is blank below the header. Then:
```
node <skill>/build-index.js <flow-file>
```

### 7. Hand over
Give the folder path, the screen count per flow, what was deliberately not
captured and why, and confirm that nothing changed on the site. If anything
did, report it first. Suggest deleting the session when done:
`rm ~/.config/capture-a-site/<host>.auth.json`.

## How the rules are enforced

- The capture browser refuses every POST, PUT, PATCH and DELETE, and every
  sign-out address, unless a guarded helper has just verified the button
  being clicked and issued a one-time permit for that one submit.
  Permits go only to buttons named like Continue, Search or Apply filters,
  and to row links inside a table. The capture closes WebSockets and blocks
  service workers. Flows get a wrapped `s.page` without Playwright's request, context
  or routing tools. So ordinary clicks and page scripts can't change data. A
  flow file is still code: one written to cause harm could get round any
  guard, so only run flow files the user or their team wrote. A blocked form
  submit stops the flow. Calls a page's own scripts make in the background,
  such as analytics or keep-alive, are blocked too and reported, and the
  capture carries on.
- `login.js` opens a visible browser and saves the session only: cookies and
  local storage, never a password. Only the user can read
  either file, from the moment it's created.
- `login.js` and `lib.js` refuse a session path inside the working
  directory or the project.
- Addresses are saved and printed without their query or fragment, so
  sign-in codes never appear in the terminal or a file. Expired-session
  messages show only the service's origin and path.
- `clickButton` and `clickLink` check both the name asked for and the name
  of the element actually clicked. They refuse final-confirm names wherever
  they appear, so "Accept and send" is refused too. Actions like Accept,
  Reject, Remove or Assign are followed only when they open the next page
  without submitting. `submitEmpty` refuses on a confirmation page (an "Are
  you sure", "Confirm", "Check your answers" or "Declaration" heading, or a
  Yes radio) and on a button with no name.
- `go` stays on the service's own address. A screens folder inside the
  project is refused. `--only` and `--fresh` only touch the capture's own
  screens folder, marked with a `.capture-a-site` file.
- A plain link that changes data when opened isn't blocked, apart from
  sign-out links: web pages aren't meant to work that way, and data rule 2
  (never click something to find out what it does) covers it.
- The screens folder is readable by the user only.
- `capture.js` checks the session before it deletes earlier screens, so an
  expired session never loses a capture.
- There is no mode that changes data.

Changing a guard or a rule needs the user's explicit say-so. If a capture
ever changes a record, list it in that site's flow-file header, so the team
can reset it.

<!-- repo-only -->
## Security review (23 Sep 2026)

What was checked, and what enforces each rule, so a later change doesn't
quietly undo it:

| Rule | Checked | Enforced by |
|---|---|---|
| No password is seen or stored | `login.js` opens a visible browser and saves `storageState` only; the saved dev9 session had no password or email address in it | Credential rule 1–3 |
| Session never in the repo | `*.auth.json` git-ignored; none ever committed | `login.js` and `lib.js` refuse a session path inside the working directory |
| No sign-in tokens in output | The expired-session message printed the identity provider's `state` and `nonce` | `lib.js` now prints origin and path only |
| No final confirm pressed | The old threshold said "click once" on unknown buttons, which rejected three dev9 records and set a fourth to Queried | Data rules 1–2; `clickButton`/`clickLink` refuse final-confirm names |
| No empty submit that could act | Seven dev9 captures empty-submitted a confirmation page or a reason page that acts at once | Data rule 3; `submitEmpty` refuses on a confirmation page; the seven removed from the flow |
| Earlier captures kept on failure | `--only` deleted screens before checking the session | `capture.js` checks the session first |
| No change-data mode | Added, then withdrawn at the user's request the same day | Data rule; no `--change-data` flag exists |

Records already changed on a site stay listed in that site's flow-file header,
so the team can reset them. Changing a guard or a rule needs the user's
explicit say-so.
<!-- /repo-only -->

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
    01-choose-team.png
    02-choose-team-error.png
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
| `clickLink(name)` / `clickButton(name)` | by accessible name, via `nav`. Refuses final-confirm names |
| `clickRow(selector?)` | click the first row control on a list (rows may be submit buttons styled as links; detail pages may be session-scoped so direct URLs fail) |
| `clearFilters(listUrl)` / `applyFilter(listUrl, [names])` | GOV.UK-style filters; some services POST them and they **stick in the session**, so every filter run clears first |
| `submitEmpty()` | submit the visible form (its last button) as it stands. Refuses on a confirmation page. Empty submit only under data rule 3 |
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
a repo. Sign in with `node <skill>/login.js <url>`.
