---
name: record-a-change
description: >
  For GOV.UK Prototype Kit prototypes only. Record a finished design change
  so a business analyst can keep requirements in step with the prototype
  without clicking through it: a short "why", the pages it touched, and
  cropped before and after screenshots, served by the prototype at /changes.
  Offer it once a piece of work is complete and it changed what someone sees
  or does, as a choice, never for every small edit. The before shot is taken
  from git after the work is done, so nothing has to be captured up front.
  Use when the user says "record this change", "write a change record",
  "capture before and after", "add this to /changes", or when you finish a
  piece of work that changed a journey, a page or its content.
---

# Record a change

A business analyst has to keep requirements in step with a prototype that
changes every day. They should be able to open the latest change, see what
changed and why, and update the requirement, without clicking through the
prototype or needing access to the code. A change record does that job, and
the prototype itself serves it at `/changes/<slug>`.
<!-- repo-only -->
Here there are no pull requests and no feature branches
(`feedback-commit-to-main-no-branches`): the record is the PR body. Milestone
cards show their last 3 changes; `/changes` holds the full list.
<!-- /repo-only -->

`<skill>` below means this skill's folder<!-- repo-only --> — `.claude/skills/record-a-change` in this repo; `npm run capture-change --` runs `capture.js`<!-- /repo-only -->.

## When to offer a record

Offer **once, when a piece of work is finished**, as a choice. Don't offer
during the work, and never for each small edit.

Offer when the finished work changed what someone sees or does, such as:

- a page added or removed
- a journey that now goes a different way
- fields, columns, tabs or actions added, removed or renamed
- wording changed across several pages
- a rule or behaviour changed: what shows, who sees it, what happens next

Don't offer for: spacing or styling tweaks, a round of feedback on work
that's still in progress, documents, data fixes, or changes with no visible
effect. If you are unsure, offer: the user decides.

Ask with `AskUserQuestion`, naming the change and the pages it touched:
"Record this change? [one line on what changed], on [pages]". Options:
**Record it**, **Not this time**. If the user says no, don't ask again for
the same work.

The user can also ask for a record at any time.

## First-time setup: connect the skill to the project

Run these checks when the user chooses to record, from the project root
(the folder with `package.json`).

1. **It is a GOV.UK Prototype Kit.** `package.json` lists
   `govuk-prototype-kit` in `dependencies`. If not, stop: the record is
   served as kit pages.
2. **Git is set up**, with the work committed. The before shot comes from an
   earlier commit.
3. **Playwright is installed.** Check with
   `node -e "require.resolve('playwright')"`. If it fails, ask before
   installing, then run
   `npm install --save-dev playwright@1 && npx playwright install chromium`.
   Say that the last step downloads a browser.
4. **The prototype is running** on this computer. Load
   `http://localhost:3000` (or the local address the user gives, passed as
   `PROTOTYPE_URL`). If nothing answers, ask the user to run `npm run dev`.
5. **The first record only:** say the skill will add `app/data/changes/`
   (records), `app/assets/images/changes/` (screenshots) and
   `app/views/changes/` (the pages at `/changes`), and ask before creating
   them.
<!-- repo-only -->
   Here these already exist, and `/changes` is served by routes in
   `app/routes.js`, not by `app/views/changes/`.
<!-- /repo-only -->

Only capture from the user's own prototype. A change that shows only after a
form is sent still gets a picture. Send the form in a new, empty browser
session, never in the user's own (step 2).

## 1. Pin down the change

- **Where it starts:** the last commit before the work began. Show the
  recent commits (`git log --oneline -15`) and confirm the starting commit
  with the user. Every file under `app/` that changed since then is part of
  the before.
- **Uncommitted work:** ask the user to commit or stash it, or ask before
  doing it for them. The before shot puts old files back for a moment, and
  refuses if any of them have uncommitted changes.
- **The pages, and what to crop to.** Pick each page that shows the change,
  and the part of it that changed. Decide the crop before capturing:
  - `--section="Your details"`: a heading and everything under it, down to
    the next rule or heading. Right for most GOV.UK pages.
  - `--selector=<css>`: the first matching element. Playwright selectors can
    match text, for example
    `--selector='.govuk-summary-list:has(.govuk-summary-list__key:text-is("Email"))'`.
    Aim at text that is the same before and after, so one selector fits both.
  - A page that needs a record or tab: put it in the address, for example
    `/apply/check?id=1#contact`.
- **A slug:** short, lowercase words joined by hyphens, saying what changed,
  for example `contact-step-before-declaration`.

## 2. Capture before and after

```bash
node <skill>/capture.js <slug> before <page> "<label>" --section="<heading>" --from=<starting commit>
node <skill>/capture.js <slug> after  <page> "<label>" --section="<heading>"
```

Use the same `<label>` and crop for both: the label names the files, so the
pair lines up. `--from` writes the old contents of the files changed since that
commit, waits for the prototype to serve the old page, captures it, and
writes the current contents back. It never stages anything in git, and it
only puts back a file that is still exactly as it left it, so an edit made
meanwhile is kept. Anyone looking at the prototype sees the old version for
those few seconds. If the prototype doesn't serve the old page within 90
seconds, it puts the files back and stops. If the run is stopped part way,
it prints where a recovery note is: run the command in it, unless the files
have been edited since.

Use an equals sign in flags (`--from=<commit>`): the script refuses anything
else, so a typo can't quietly take the wrong shot.

If the user asked for a record before starting work, you can capture the
before then, without `--from`.

A new page has no before: capture only the after.

**Picture every change.** The reader must see each change for themselves, side
by side, to be confident in it.

- One pair for each change the record lists, or for each group of changes
  that one crop shows. A table of old and new wording can stay, but it does
  not replace the pictures. Pictures also find mistakes in the table.
- **A change that shows only after a form is sent**, such as an error
  message, a check page or a banner: `capture.js` cannot send forms, so write
  a short Playwright script. Give each shot a new browser context: it has its
  own session, so the user's session does not change. Send the form, then
  crop. Run the before against a copy of the prototype at the starting commit
  (`git worktree add --detach <folder> <commit>`, link `node_modules`, start
  it on another port). Run the after against a copy at the latest commit, so
  uncommitted work is not in the pictures. Remove both copies after.
- **A browser tab title** is not on the page. Show the page's real
  `document.title` as text in a plain strip, and say so in the label.
- **Visually hidden text**, such as a table caption: make it visible for the
  shot, with a dashed outline, and say so in the label.
- **Keep crops narrow.** A wide crop is scaled down, and its text gets too
  small. Take small parts, such as error summaries, inset text and banners,
  in a browser about 700px wide.

**Look at every image** (Read it) before writing the record. A crop that
missed, or a page that loaded empty, is plain in the picture and invisible
in the tool's output.
<!-- repo-only -->
**A file download changed?** Capture what's in it as well:
`npm run capture-csv-preview -- <slug> "<csv-url>" "<label>" [--rows=6]`.
It writes `csv--<label>.png`; add each to `samples` in the record, with `alt`
text naming every column.
<!-- /repo-only -->

## 3. Write the record

Write `app/data/changes/<slug>.json`:

```json
{
  "slug": "contact-step-before-declaration",
  "title": "Ask for contact details before the declaration",
  "type": "change",
  "categories": ["content", "logic"],
  "date": "2026-01-31",
  "why": "One plain sentence saying why.\n\n**What changed**\n\n- One change per bullet",
  "pages": [{ "label": "Contact details", "url": "/apply/contact" }],
  "beforeAfter": [{
    "label": "Contact page",
    "before": "changes/contact-step-before-declaration/before--contact-page.png",
    "after": "changes/contact-step-before-declaration/after--contact-page.png"
  }]
}
```

- **`title`**: a short action starting with a verb, for example "Move
  cancelled applications to their own table".
- **`type`**: `bug` (a defect in data or logic), `fix` (a smaller correction
  or tidy-up), `change` (an adjustment to an existing design) or `new` (new
  functionality).
- **`categories`** (optional): any of `visual`, `logic`, `content`, `data`.
- **`date`**: today, as `YYYY-MM-DD`.
<!-- repo-only -->
- Here also: `milestones` (ids from `app/data/milestones.json` whose paths
  hold the changed files), `needs` (user need IDs from
  `/docs/caseworking/research/regulator-user-needs`, only where the change
  meets one, never invented) and optional `requirements`
  (`[{ "label": "<ticket ID> — <title>", "url": "…" }]`, only when a ticket is
  already in hand; never chase one). Canonical example:
  `admin-user-in-workload-and-assign.json`. Full field list:
  `app/data/changes/README.md`.
- Here, set `"wide": true` when a record has before and after pictures. Each
  pair then sits side by side in one grey card, each picture about 490px
  wide. Example with a pair for every change:
  `v4-csoc-allocation-wording.json`.
<!-- /repo-only -->

**The `why` is what matters.** A business analyst can see the screenshots;
they can't see your reasoning. Write it like a weeknote: what changed, why,
and where. Write in ASD-STE100 Simplified Technical English.

- **Why:** open with one or two plain sentences saying what was wrong or
  what was needed. It stands alone as the summary on `/changes`, so don't
  start with a bullet or bold text.
- **What changed:** then `**What changed**`, with one bullet per change.
- **Where:** the `pages` list. Don't repeat it in the why.
- **About 100 words.** Go longer only when the change needs it. Add a
  second bold section only for placeholder copy, or for what did not change
  where a reader could think it did.
- **Simplified Technical English:** no more than 20 words in a sentence. One
  idea in each sentence. Active voice, present tense. Simple, common words.
  One term for one thing, and the same term the page uses.
- **Give the numbers:** "The total said 60 and the list showed 65" beats
  "the totals didn't match".
- **No code words:** no function names or file paths. Say "the assign list",
  not the name of the code behind it.
- **Flag placeholder copy** such as `[Heading]`, so nobody writes a
  requirement around it.
- **Leave out:** the problem said twice, how you checked your work, designs
  replaced before anyone saw them, who sees what (unless that is the
  change), long field lists, and tidy-ups nobody sees.

Example:

```
The search boxes did not look like the MoJ search component.

**What changed**

- Each search box uses the MoJ search component, with an icon button.
- Search results do not change.
- The Find a licence search page does not change. It is a question page with a Continue button.
```

## 4. Check for an older record of the same thing

Look through `app/data/changes/` for a record about the same pages or the
same behaviour. If the new change makes an older record wrong, don't edit or
delete it silently. Ask with `AskUserQuestion`:

- **Update:** reword the old record to describe how things are now. If its
  after screenshot no longer matches, capture it again with the same label.
- **Merge:** fold its point into the new record, then delete the old record
  and its screenshot folder.
- **Remove:** delete it, when the new record covers everything.
- **Leave:** the two are separate changes.
<!-- repo-only -->
If the change belongs to a change theme (`app/data/change-themes/*.json`),
update the theme's stage too, so it narrates how things are now.
<!-- /repo-only -->

## 5. Publish it

```bash
node <skill>/build-pages.js
```

This writes a page for each record at `app/views/changes/<slug>.html` and the
list at `app/views/changes/index.html`, which the kit serves at
`/changes/<slug>` and `/changes`. It only replaces pages it made, so a page
written by hand is never overwritten. Then open `/changes/<slug>` and check
it reads well, with both screenshots showing.
<!-- repo-only -->
**Here, skip `build-pages.js`:** routes serve `/changes` from the records.
Instead:

- Every commit in the piece of work carries a `Change: <slug>` trailer: that
  is what groups them on the milestone cards. If the work is already
  committed without one, the record still shows on `/changes`.
- Run `npm run changelog` and commit `app/data/changelog.json`. `.git` is not
  on the hosted site, so the changelog must be committed.
- `CLAUDE.md` is tracked as `claude.md`: stage `claude.md`, or nothing is
  staged on this Mac.
- If you renamed or moved a folder, add its old path to that milestone's
  `historicalPaths` in `app/data/milestones.json`.
<!-- /repo-only -->

Offer to commit the record, its screenshots and its pages together.

## Check it's done

- `/changes/<slug>` opens, with the opening sentence, the bullets and every
  screenshot.
- Every change the record lists has a before and after picture.
- `/changes` lists it at the top, with its opening sentence as the summary.
- `git status` shows nothing left over.
