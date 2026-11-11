---
name: brief
description: >
  Plan a larger piece of work in this prototype before building it: goal,
  evidence, scenarios, approach, exact wording and checks. Use when the user
  says "/brief", "start a brief", "plan this", or asks for a new page or
  journey, a changed rule or data, or a change across several pages.
---

# Brief

One Markdown file per piece of work: `briefs/<YYYY-MM-DD>-<slug>.md`, copied from `briefs/_template.md`. The stages are in CLAUDE.md, "How we work: stages". This skill runs them.

## Steps 1–5: write the brief with the user

Ask, don't guess. Use 1–3 short questions per round, with options where you can.

1. **Context and goal.** Ask what problem this solves, for whom, and what done looks like. Find the user need IDs in the user needs log and the evidence: research, requirements under `app/docs/`, regulations in `app/docs/shared/guidance/`, or team decisions the user confirms. Name each source by file or date. Mark anything without a source **Assumption**.
2. **Scenarios.** Run the `business-analyst` agent with the goal, the area and the team decisions you know from memory. It reads the code, the area's README or VERSION.md, any scenarios catalogue and states model for the area, and returns scenarios with sources, gotchas and questions, led by what can change while a regulator holds the case. Put its scenarios in the Scenarios table (keep every source and Assumption mark), its gotchas and questions under the table, and show the user its Complexity line. Ask the user the questions before Approach. A brief is not agreed while a question is open, unless the user marks it deferred.
3. **Approach.** Find the existing macro, include or pattern first. Offer 2–3 options with a recommendation and let the user choose. Ask whether it is reused across journeys or kept isolated. For a one-page wording change, write "Not needed" and the reason, then continue.
4. **Content.** List every line of wording the change adds, changes or removes: headings, labels, hints, buttons, errors and table headers. Fill each from an existing file, quoted character for character with its `file:line`, or ask the user for it. Anything still missing is a `[Placeholder]`. Never write or reword it yourself. Run `content-designer` on the brief and put its consistency findings in the brief for the user to decide.
5. **Plan.** List the pages and files that change, what must not change, and how you will check it (which pages should change in the snapshot comparison, which pages to open).

Before you ask for agreement, every row in Scenarios, Content and Plan is filled in or marked Placeholder or Assumption. Show the brief and ask the user to agree it. When they do, set `status: agreed`. Do not build before that.

## Step 6: build

Before changing anything, capture a snapshot of the prototype as it is: `npm run snapshot capture before-<slug>`. A snapshot is the saved HTML of every v3 and v4 page.

Set `status: building`. Change only what the plan lists, using the wording in section 4 (Content) exactly. If you need to touch something else or the approach no longer works, stop, ask, and update the brief first.

## Step 7: verify

Before saying it is done:
- `npm test` passes. If a test fails, fix the code. Change a test only when the user agrees it is wrong.
- Capture the finished work with `npm run snapshot capture after-<slug>`, then run `npm run snapshot compare before-<slug> after-<slug>`: only the planned pages changed.
- `node scripts/check-copy.js` passes, so each wording in the brief's Content section matches the prototype exactly.
- Walk each scenario in the running prototype.
- Open the changed pages and give the user a table of their URLs.

Record the results in the brief's Verification section, including any failure, and show the output.

## Step 8: close

Set `status: done` in the same commit as the work, add a line `Brief: briefs/<file>.md` at the end of the commit message, and offer a change record (the `record-a-change` skill) once.
