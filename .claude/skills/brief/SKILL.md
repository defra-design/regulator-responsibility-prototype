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

## Step 1: context and goal

Every later stage builds on this one, and a gap here turns into a guess later. Take the time. You are a thinking partner helping the user sharpen the idea, not an interviewer reading out a form.

**1a. Read before you ask.** Before the first question, read what the project already knows about the area:
- the version's `VERSION.md`, and the folder's `README.md` if it has one
- briefs in `briefs/` for the same area, open or done
- memory files about the area and its team decisions
- the user needs log (`/docs/caseworking/research/regulator-user-needs`), and the area's research, requirements and guidance under `app/docs/` (regulations are in `app/docs/shared/guidance/`)
- the pages, routes and data the change is likely to touch, and any scenarios catalogue or states model for the area

Tell the user in a few lines what you already know, each with its source, and what you could not find. Never ask something the files already answer.

**1b. Start open.** Ask one plain question as text, not as options: what do they want to change, and what prompted it? Let them explain it in their own words.

**1c. Follow the thread.** Build each question on the last answer. Ask 1–3 questions a round. Offer 2–4 options where you can, and make them concrete readings of what the user said, not categories. When the user wants to explain something, ask in plain text instead.
- Challenge vague words: better how, which users, quicker than what.
- Make it concrete: ask them to walk through what the user does today, step by step, and what they would do differently with this.
- Surface assumptions: say what you are assuming and ask if it is right.
- Find the edges: what it must not do, and what is tempting to fix but belongs elsewhere.
- Ask what is already decided, by whom and when.

**1d. Fill section 1 as you go.** Keep these fields as a checklist in the background. Weave the gaps into the conversation; don't read them out in order.

| Field | What it needs |
|---|---|
| Problem and trigger | What is wrong or missing today, and what prompted this now |
| Who | Persona, team, role and nation |
| User needs | Current IDs from the user needs log |
| Evidence | Research, requirement, regulation or team decision, named by file or date |
| Outcomes | What changes for the user that someone could observe. Not the pages we build |
| Done looks like | One or two sentences someone could check |
| In scope and out of scope | Explicit lists, with a reason for each thing left out |
| Constraints | Regulations and deadlines, the version (v3 or v4), frozen areas, the live service, what must keep working |
| Data | Which records, fields and statuses; where the data comes from (`app/lib/data/`, `app/data/`); which states the mock data must show; how many rows |
| Decisions already made | What, who and when |
| Assumptions | Anything without a source, marked **Assumption** |

**1e. Clarity gate.** After each round, score five dimensions from 0 (unclear) to 1 (clear) and show the scorecard:

| Dimension | Minimum | Clear means |
|---|---|---|
| Goal and outcomes | 0.8 | The problem, trigger and outcomes are specific and observable |
| Users and evidence | 0.7 | Who it is for is named, and each claim has a source or is marked Assumption |
| Scope | 0.7 | In scope and out of scope are explicit lists |
| Data and rules | 0.7 | The records, fields, statuses and domain rules involved are named |
| Done | 0.7 | Someone could check that it is done |

```
Goal and outcomes   0.6 / 0.8  ↑ trigger unclear
Users and evidence  0.8 / 0.7  ✓
Scope               0.5 / 0.7  ↑ is the download in scope?
Data and rules      0.7 / 0.7  ✓
Done                0.4 / 0.7  ↑ no checkable outcome yet
```

Score from what the user said and what the sources show, never from what you could guess. When every dimension is at its minimum, ask whether to move on to scenarios or keep exploring. After 5 rounds with gaps left, ask whether to keep going or move on with the gaps marked **Assumption**. Write the final scorecard into section 1.

Avoid: going through the checklist in order whatever the user says; stock questions such as "what are your success criteria?"; accepting a vague answer; asking about the build approach (step 3) or wording (step 4) here.

## Steps 2–5: write the rest of the brief with the user

Ask, don't guess. Use 1–3 short questions per round, with options where you can.

2. **Scenarios.** Run the `business-analyst` agent with section 1, the area and the team decisions you know from memory. It reads the code, the area's README or VERSION.md, any scenarios catalogue and states model for the area, and returns scenarios with sources, gotchas and questions, led by what can change while a regulator holds the case. If it returns only clarifying questions, ask the user them (AskUserQuestion, its likely answers as options), add the answers to section 1, and run it again with them. Put its scenarios in the Scenarios table (keep every source and Assumption mark), its gotchas and questions under the table, and show the user its Complexity line. Ask the user the questions before Approach. A brief is not agreed while a question is open, unless the user marks it deferred.
3. **Approach.** Run the `feature-breakdown` agent with sections 1 and 2 and the area. It breaks the work into features and building blocks, marks each Reuse as is, Extend existing or New with its source, and ranks them in dependency order. If it returns only clarifying questions, ask the user them (AskUserQuestion, its likely answers as options), add the answers to section 1, and run it again. Put its "For the brief, section 3" lines against the matching fields in section 3, its user journey diagram and Stack rank table below them, and show the user its "Build first" lines and the diagram. Ask its questions for the team, and fix anything it says the brief no longer matches in the code, before the options. Then find the existing macro, include or pattern first. Offer 2–3 options with a recommendation and let the user choose. Ask whether it is reused across journeys or kept isolated. For a one-page wording change, skip the agent, write "Not needed" and the reason, then continue.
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
- If the feature is on `/assessments`, open `/assessments/<feature>` and tell the user which children now say "Changed since" and need a re-check. Don't re-assess as part of the brief unless its plan says so.

Record the results in the brief's Verification section, including any failure, and show the output.

## Step 8: close

Set `status: done` in the same commit as the work, add a line `Brief: briefs/<file>.md` at the end of the commit message, and offer a change record (the `record-a-change` skill) once.
