---
name: brief
description: >
  Start a larger piece of work in this prototype with a brief: context and
  goal, evidence and user needs, scenarios, the approach the user chooses,
  every piece of wording (verbatim from the user or an existing page, never
  written by Claude), and a plan with its proof. The brief is agreed before
  any build, then drives the build, the checks and the commit. Use when the
  user says "/brief", "start a brief", "plan this", or asks for a new page or
  journey, a changed rule or data, or a change across several pages.
---

# Brief

One Markdown file per piece of work: `briefs/<YYYY-MM-DD>-<slug>.md`, copied from `briefs/_template.md`. The stages are in CLAUDE.md, "How we work: stages". This skill runs them.

## Steps 1–5: write the brief with the user

Ask, don't guess. Use 1–3 short questions per round, with options where you can.

1. **Context and goal.** Ask what problem this solves, for whom, and what done looks like. Find the user need IDs in the user needs log and the evidence (research, requirements under `app/docs/`, regulations in `app/docs/shared/guidance/`, memory). Link each one. Mark anything without a source **Assumption**.
2. **Scenarios.** List what it must handle, including empty, error and permission states. Read the code, the area's README or VERSION.md and any ready-for-build scenarios catalogue first. Give each a source.
3. **Approach.** Find the existing macro, include or pattern first. Offer 2–3 options with a recommendation and let the user choose. Ask whether it is reused across journeys or kept isolated.
4. **Content.** List every slot of wording the change adds, changes or removes. Fill each from an existing file, quoted character for character with its `file:line`, or ask the user for it. Anything still missing is a `[Placeholder]`. Never write or reword it yourself. Run `content-designer` on the brief and put its consistency findings in the brief for the user to decide.
5. **Plan.** List the pages and files that change, what must not change, and the proof (which snapshot pages should change, which pages to open).

Show the brief and ask the user to agree it. When they do, set `status: agreed`. Do not build before that.

## Step 6: build

Set `status: building`. Change only what the plan lists, using the wording from the Content table exactly. If you need to touch something else or the approach no longer works, stop, ask, and update the brief first.

## Step 7: verify

Before saying it is done:
- `npm test` passes. If a test fails, fix the code. Change a test only when the user agrees it is wrong.
- `npm run snapshot capture <before>` (from the starting commit) and `capture <after>`, then `compare`: only the planned pages changed.
- `node scripts/check-copy.js` passes against the brief.
- Walk each scenario in the running prototype.
- Open the changed pages and give the user a table of their URLs.

Record the results in the brief's Verification section, including any failure, and show the output.

## Step 8: close

Set `status: done` in the same commit as the work, add a `Brief: briefs/<file>.md` trailer, and offer `record-a-change` once.
