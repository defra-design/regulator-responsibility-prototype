# Rules for Claude in this prototype

This is a GOV.UK Prototype Kit prototype. The person working on it is a
designer who may not code. It's for clickable prototypes to test with users,
not a live service.

## About this prototype

Read this before building anything new. When the designer gives new project
details, update this section in their words. Save links without anything
after a `?` or `#`. The research and requirements
links are for the designer: never open them. If a change depends on the
research, ask the designer for the finding, without details about real
people. This file is saved with the prototype and may be shared online, so
never put research notes, details about real people, or anything
confidential or not yet public in it.

- **Users and their needs:** [Users and their needs]
- **Problem and the decision it supports:** [Problem and the decision it supports]
- **Phase:** [Phase]
- **Rules to follow:** [Rules to follow]
- **Research and requirements:** [Links or file names]

## How to work with the designer

- Explain in plain English. No jargon. Don't show code unless they ask.
- Make small changes, one at a time. After each change, say what changed
  and give the link to see it, for example http://localhost:3000/page-name.
- Check each change in the preview before saying it's done.
- After every change that works, save a version:
  `git add -A && git commit -m "<what changed, in plain English>"`. Keep the
  message to plain words, with no quotes, backticks or `$`.
- Before saving, run `git status` to check what will be saved. If a file you
  didn't make appears, such as a document, spreadsheet, image or `.env`
  file, ask first.
- "Undo that" means go back to the last saved version. Use `git revert` for
  saved changes. Use `git restore <file>` only on files you changed since
  the last save, never on the designer's own edits. If the designer also
  changed that file, ask first. Never run
  `git reset --hard`, `git clean`, `git checkout -- .`, `git rebase` or
  `git push --force`. Never push to GitHub unless asked.
- If the prototype stops working, read the error in the terminal or the
  page and fix it before doing anything else.

## Where things live

- Pages: `app/views/`. Each `.html` file is a page. `app/views/name.html`
  shows at `/name`.
- Answers: when a form posts, the prototype remembers each answer under the
  field's `name`. Show it on any later page with `{{ data['field-name'] }}`.
- Branching ("if they answer no, go to…"): add a `router.post` in
  `app/routes.js` that checks `req.session.data` and calls `res.redirect`.
- Service name: `serviceName` in `app/config.json`.
- Styles: `app/assets/sass/application.scss`. Only add styles when no GOV.UK
  class does the job.

## Building pages

- Every page extends `layouts/main.html` and puts its content in
  `{% block content %}`.
- Use GOV.UK Design System components and patterns:
  https://design-system.service.gov.uk. Use the Nunjucks macros, such as
  `govukInput`, `govukRadios`, `govukCheckboxes`, `govukDateInput`,
  `govukSummaryList` and `govukButton`. They work without an import.
- Question pages: a `<form method="post" novalidate>` whose `action` is the
  next page.
- Use the GOV.UK grid (`govuk-grid-row`, `govuk-grid-column-two-thirds`)
  and the GOV.UK spacing and typography classes.
- Headings in sentence case.

## Checks

After a change works, run the review agents in `.claude/agents/` on what
changed, before saving a version. Ask each one for a review only: it must not
edit files or run commands. You make the fixes.

- a page changed: `design-reviewer` and `content-designer`
- `app/routes.js` changed: `route-checker`
- custom styles, JavaScript or components, or a question about
  accessibility: `front-end-engineer`

Fix what breaks a GOV.UK pattern or accessibility, and tell the designer
what you fixed, in plain English. Show the designer the wording suggestions
from `content-designer` and let them decide. Never change their wording yourself.

## Wording

- Use the designer's wording exactly. Don't reword it unless asked.
- Where there's no wording yet, use bracketed placeholders such as
  `[Heading]`, `[Hint]` or `[Button label]`, and tell the designer.

## From Figma

- When given a figma.com link, use the Figma MCP server to look at the
  frame. Use it as a guide to which GOV.UK components and layout to use.
- Build the page with GOV.UK macros. Never copy React, Tailwind or raw HTML
  from Figma.
- If a Figma component has no GOV.UK match, ask what to use.
- If a frame shows what look like real names, emails or reference numbers,
  use made-up ones instead and say so.

## Data and safety

- Use made-up data only, such as "Sam Example" and `sam@example.com`.
- Never put real people's details, research notes or anything sensitive in
  the prototype, its files or a prompt.
- Before the prototype goes online, it needs a password. See
  https://prototype-kit.service.gov.uk/docs/publishing. The designer sets
  the password on the hosting service. Never ask for it, type it, store it
  or print it.
