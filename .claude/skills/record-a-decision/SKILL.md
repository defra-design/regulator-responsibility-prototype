---
name: record-a-decision
description: >
  Write a decision record for Confluence: a short, plain-words page that
  stores a key decision that fundamentally changes what the team is doing,
  with what was decided, why, what changes for users, its knock-on impact,
  its risks and open questions. Output is Markdown plus an HTML preview in
  ~/Downloads, ready to copy into Confluence. Use when the user says
  "/record-a-decision", "decision record", "record this decision", "write up
  the decision", or pastes a decision from the product manager or the team.
---

# Record a decision

A decision record stores one decision that fundamentally changes what we are
doing: a rule, a requirement that is replaced, a scope change. It is for
people who were not in the room. It must be short, human readable and non
technical, verb and outcome focused, and give a clear rationale: what
changed, why, the impact and the risk.

It is not a change record. A change record (`record-a-change`) shows how the
prototype's screens changed. A decision record says why the team's direction
changed. One decision can lead to several change records; link the change
record from the decision record.

## Format

Copy `template.md` (beside this file). `example.md` is a finished record the
team agreed: match its length, tone and shape. The sections, in this order:

| Section | What goes in it |
|---|---|
| Title (H1) | The decision as a verb-led sentence about what users can or must do now. It becomes the Confluence page title. |
| Decision | Two or three sentences: what is now true. Then, if the user gives them, the decision maker's own words as a quote, verbatim. |
| Rationale | Bullets: who set it and the trigger, the evidence quoted with its source, the outcome it protects. |
| What changes for users | Verb-led bullets: who does what differently now. |
| Impact | Intro line "Knock-on changes based on the decision", then a Change and Action table. One row per knock-on change to the service, verb-led. Leave Action empty for the team. |
| Risk | Risk and Follow-up table. What could go wrong, and for whom. Leave Follow-up empty unless the user names one. |
| Open questions | Open question and Answer table. What is still undecided and what it depends on. Leave Answer empty. |
| See the change in the prototype | "The prototype asks for its password first." Then full links to the hosted prototype: the change record first, then each page that shows the change, with the persona in the link text. |

Leave out: status, date and "decided by" lines, "What we did not do",
before and after screenshots, file paths, code, technical safeguards, and
requirement IDs we made up ourselves. Only cite IDs from agreed requirements
or the user needs log.

## Steps

1. **Read what the project already knows.** The brief in `briefs/`, the
   change record in `app/data/changes/<slug>.json`, the requirements log,
   memory files about the area, and the pages the change touched. Each line
   in the record needs a source. Don't guess who decided: if the sources
   disagree or are silent, ask.
2. **Ask for the decision maker's words** if the user has not pasted them.
   They go in the Decision quote verbatim, typos and all.
3. **Draft the record** in `~/Downloads/decision-records/<YYYY-MM-DD>-<slug>/decision-record.md`,
   dated the day the decision was made. Plain words, short sentences, one
   idea each. Name roles, never people.
4. **Build the Impact table from what actually changed.** Read the commits,
   brief and change record for the work, and list each knock-on change as a
   task: "Hide…", "Store…", "Let…". Keep it to what the team must build or
   agree.
5. **Check every prototype link.** Open each page on the local prototype
   (`http://localhost:3000` plus the path) and check it shows the state the
   link text names. Then write the link with the hosted address
   (`https://regulator-responsibility-app-359d82a07820.herokuapp.com`).
6. **Render the preview** from the project root:
   `node .claude/skills/record-a-decision/render.js <decision-record.md>`.
   It writes `decision-record.html` beside the Markdown and warns about
   anything that will not paste cleanly into Confluence: front matter, HTML
   comments, indented tables, cells holding only "-", and links that are not
   full web addresses. Fix every warning. If the shell cannot write to
   Downloads, run it with `-` as the second argument and save the output
   with the Write tool. Then `open` the HTML.
7. **Walk the user through it, section by section.** Apply their wording
   verbatim, character for character, and mirror each change into the HTML
   (re-run step 6). Tell them to copy from the HTML preview in the browser
   and paste into Confluence. Copy from the preview, not the .md: a list
   inside a table cell only survives that way.

## Rules for the content

- **Wording the user gives goes in verbatim.** Never tidy it.
- **A list inside a table cell** is written as inline HTML in the Markdown:
  `Options are:<ul><li>First</li><li>Second</li></ul>`. Markdown tables
  cannot hold lists.
- **When a decision is reversed**, write a new record and say in its
  Rationale which decision it replaces. Never edit the old record's Decision.
- **One record per decision.** Before writing, check `~/Downloads/decision-records/`
  for a record of the same decision and update it instead.
