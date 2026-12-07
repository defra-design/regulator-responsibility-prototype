---
name: record-a-decision
description: >
  For GOV.UK Prototype Kit prototypes only. Write a decision record for
  Confluence: a short, plain English page about one important decision that
  changes what the team is doing. It covers what was decided, why, what
  changes for users, the knock-on changes, the risks and open questions.
  Output is Markdown plus an HTML preview in ~/Downloads, ready to copy into
  Confluence. Use when the user says "/record-a-decision", "decision record",
  "record this decision", "write up the decision", or pastes a decision from
  the product manager or the team.
---

# Record a decision

A decision record stores one decision that fundamentally changes what we are
doing: a rule, a requirement that is replaced, a scope change. It is for
people who were not in the room. It must be short, human-readable and
non-technical. It must focus on verbs and outcomes. It must give a clear
rationale: what changed, why, the knock-on changes and the risk.

It is not a change record. A change record (`record-a-change`) shows how the
prototype's screens changed. A decision record says why the team's direction
changed. One decision can lead to several change records; link the change
record from the decision record.

`<skill>` below means this skill's folder.

## First-time setup

Run these checks from the project root (the folder with `package.json`).

1. **It is a GOV.UK Prototype Kit.** `package.json` lists
   `govuk-prototype-kit` in `dependencies`. If not, stop: the record links to
   the prototype's pages.
2. **marked is installed.** Check with `node -e "require.resolve('marked')"`.
   If it fails, ask before installing, then run
   `npm install --save-dev marked@15`.
3. **The prototype is running** on this computer, so you can check each link.
   Load `http://localhost:3000`, or the local address the user gives. If
   nothing answers, ask the user to run `npm run dev`.
4. **The hosted address.** Links in the record point to where the team can
   open the prototype. Read `hostedPrototype` from
   `.claude/record-a-decision.json` in the project. If there is no such file,
   ask the user for the address, for example
   `https://my-prototype.example.com`, and save it there:
   `{ "hostedPrototype": "https://my-prototype.example.com" }`. Save only
   the scheme and host: drop any `user:password@`, path, query and fragment.
   Never ask for or save the prototype's password. If the
   prototype is not hosted, leave out the last section of the record.

## Format

Copy `<skill>/template.md`. `<skill>/example.md` shows a finished record:
match its length, tone and shape.
<!-- repo-only -->
Here, `team-example.md` is the first record the team agreed. Prefer its tone
and level of detail over `example.md`.
<!-- /repo-only -->

The sections, in this order:

| Section | What goes in it |
|---|---|
| Title (H1) | The decision as a verb-led sentence about what users can or must do now. It becomes the Confluence page title. |
| Decision | Two or three sentences: what is now true. Then, if the user gives them, the decision maker's own words as a quote, exactly as written. |
| Rationale | Bullets: who set it and the trigger, the evidence quoted with its source, the outcome it protects. |
| What changes for users | Verb-led bullets: who does what differently now. |
| Impact | Intro line "Knock-on changes based on the decision", then a Change and Action table. One row per knock-on change to the service, verb-led. Leave Action empty for the team to fill in. |
| Risk | Risk and Follow-up table. What could go wrong, and for whom. Leave Follow-up empty unless the user names one. |
| Open questions | Open question and Answer table. What is still undecided and what it depends on. Leave Answer empty. |
| See the change in the prototype | "The prototype asks for its password first." Then links to the hosted prototype: the change record first, if there is one, then each page that shows the change. Put the user type in the link text, for example (applicant). |

Leave out: status, date and "decided by" lines, "What we did not do",
before and after screenshots, file paths, code, technical safeguards, and
requirement IDs the team made up for its own use. Only cite IDs from agreed
requirements or a user needs log.

## Steps

1. **Read what the project already knows.** The plan for the work, its
   change record, the requirements, research, and the pages the change
   touched.
<!-- repo-only -->
   Here: the brief in `briefs/`, the change record in
   `app/data/changes/<slug>.json`, the requirements log, and memory files
   about the area.
<!-- /repo-only -->
   Each line in the record needs a source. Don't guess who decided: if the
   sources disagree or say nothing, ask.
2. **Ask for the decision maker's words** if the user has not pasted them.
   They go in the Decision quote exactly as written, typos and all. Leave out
   signatures and contact details.
3. **Draft the record** in
   `~/Downloads/decision-records/<YYYY-MM-DD>-<slug>/decision-record.md`.
   The folder name carries the date the decision was made: do not add a
   date line to the record. Plain words, short sentences, one
   idea each. Name roles, never people.
4. **Build the Impact table from what actually changed.** Read the commits,
   the plan and the change record for the work. List each knock-on change as
   a task: "Hide…", "Store…", "Let…". Keep it to what the team must build or
   agree.
5. **Check every prototype link.** Open each page on the local prototype and
   check it shows the state the link text names. Then write the link with
   the `hostedPrototype` address in place of the local one.
6. **Render the preview** from the project root:
   `node <skill>/render.js <decision-record.md>`.
   It writes `decision-record.html` beside the Markdown. It also warns about
   anything that will not paste cleanly into Confluence: front matter, HTML
   comments, indented tables, cells holding only "-", and links that are not
   full web addresses. Fix every warning. If the shell cannot write to
   Downloads, run it with `-` as the second argument and save the output
   with the Write tool. Then `open` the HTML.
7. **Go through it with the user, section by section.** Use their wording
   exactly as they give it, and render the preview again after each change.
   Tell them to copy from the HTML preview in the browser and paste into
   Confluence. Copy from the preview, not the .md: a list inside a table
   cell only survives that way.

## Rules for the content

- **Use the user's wording exactly as they give it.** Never tidy it.
- **A list inside a table cell** is written as inline HTML in the Markdown:
  `Options are:<ul><li>First</li><li>Second</li></ul>`. Markdown tables
  cannot hold lists.
- **When a decision is reversed**, write a new record and say in its
  Rationale which decision it replaces. Never edit the old record's Decision.
- **One record per decision.** Before writing, check
  `~/Downloads/decision-records/` for a record of the same decision and
  update it instead.
