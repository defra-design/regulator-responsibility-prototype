---
name: refine-a-feature
description: >
  For GOV.UK Prototype Kit prototypes only. Get a prototype ready for a
  refinement or three amigos session. Checks the prototype covers the main
  areas the team will need to talk about (users and needs, journey, rules,
  states, data, content, accessibility, security, operations, success),
  links to where the prototype shows each one, and lists what is still open
  as questions for the right person. After the session, records what was
  decided and what the prototype needs to change. It does not write user
  stories, acceptance criteria or estimates: that is the team's job. Use
  when the user says "/refine-a-feature", "prep for refinement", "three
  amigos", "3 amigos", "is this ready for refinement", "what's missing
  before refinement", or pastes notes from a refinement session.
---

# refine-a-feature

Make sure a refinement session starts with a prototype that covers the main
areas, and a short list of open questions.

The team does the refining. This skill gives them a prototype to point at
and the questions worth their time. It does not write their stories,
acceptance criteria or estimates. If asked for them, say they belong to the
team, and offer the questions that would help the team write them.

The sources behind each check are in `references/refinement-practice.md`.

The output is one short Markdown document, the pack, built from
`template.md`. Do not add sections.

## Rules

- Never write or change wording that users see. Quote it exactly, with
  `file:line`, or use `[Placeholder]`.
- Never answer a question for the team. If no source settles it, it is a
  question.
- Tag every claim with the tags in the pack's key: grounded, team-stated
  (with the date) or assumption.
- A prototype is not evidence that users need something. It is what is
  being refined.
- A decision with legal effect stays with a person. If the feature
  automates a grant, refusal, acceptance, rejection or cancellation, raise
  it as a question.

## Ask first

In one message:

1. What to check: a prototype page, journey or folder, and which version.
2. Before or after the session? If after, ask for the notes and go to
   "After the session".
3. Who will be in the room: business, development, test, and anyone else.
   "Don't know" is fine.

## Before the session

### 1. Read what exists

Read the pages, routes, data, README and VERSION.md for the area. Then the
evidence: user needs, research, legislation, earlier decisions, and any
scenarios already tested.
<!-- repo-only -->

| Evidence | Where it is here |
|---|---|
| User needs (cite IDs like `CWM-04`) | `app/docs/caseworking/research/_user-needs.json`, `/docs/caseworking/research/regulator-user-needs` |
| Pain points | `app/docs/cdp-across-journeys/research/rpd-regulators-pain-points.html` |
| Regulations and guidance | `app/docs/shared/guidance/` |
| Domain rules | CLAUDE.md, and CLAUDE-REFERENCE.md "Domain rules" |
| Tested scenarios | `app/docs/*/audits/_*-scenarios.json`, `*scenarios-and-gaps*.html`, `*prototype-gaps*.html` |
| Requirements and decisions | `app/docs/*/requirements/`, memory, `briefs/`, `app/data/changes/` |
<!-- /repo-only -->

Before you state anything about the prototype:

- Read the code for each section, role and branch. Say where a rule holds
  and where it does not.
- If a requirement and the code disagree, it is a question. Quote both.
- Open each record in the running prototype, in a new browser session so
  you see the starting data, before you link to it.
- Say what the prototype cannot show. For example, data kept in one browser
  session cannot show what happens when two people act at once.

### 2. Check coverage

Go through each area. Mark it Covered, Partly, Gap or Not relevant. Covered
means the prototype shows it and you have checked it: link to the page. For
Partly or Gap, write the question that would close it and who can answer
it. For Not relevant, give the reason.

| Area | What to check | Source |
|---|---|---|
| Users and needs | Who uses it, which needs it meets, the evidence | Service Standard point 1; Service Manual, learning about user needs |
| Journey | What comes before and after, including letters, emails and other systems | Service Standard points 2 and 3 |
| Rules | What the prototype does, and the law, policy or decision behind each rule | Service Standard point 2 |
| States | Every status, plus empty, error, no permission, already done by someone else, out of date | GOV.UK Pay blog on BDD; Service Manual, quality assurance |
| Data | What it reads and changes, and where that data comes from in the live service | DDaT business analyst role |
| Content | Wording exists for each state, and who owns it | Service Standard point 4 |
| Accessibility | The parts most likely to cause a barrier | Inside GOV.UK blog on accessibility acceptance criteria; Service Standard point 5 |
| Security and privacy | Who can see and do what, and what is recorded | Service Standard point 9 |
| Operations | Volumes, peaks, what happens when something fails | Service Standard point 14 |
| Success | How we will know it worked | Service Standard point 10 |

Keep it in proportion. A small feature may have only three relevant areas.

### 3. List the rules

One line per rule, with its source and a link to the page that shows it.
The team confirms or changes each one. It is not a specification.

### 4. Write the questions

Group the questions by who can answer: business, development, test, or
others such as design, content, policy, data or security. In each group,
put questions that could block the work first. Ask only what the sources
could not answer.

If the prototype has a bug, list it under "Prototype issues" for the
tester. Do not fix it.

### 5. Check your work

Give the pack to a new agent, with `references/refinement-practice.md`.
Tell it to only read. Ask it to check every claim, link and `file:line`
against the code, and to find missed states, rules and questions. Check its
biggest claims yourself, add what holds up, and tell the user what you
rejected.

Then run the `content-designer` agent on the pack. Tell it to skip quoted
wording and quoted user needs. Apply the changes you agree with to the pack
only.

### 6. Save and report

Ask where to save it. If the user has no preference, use
`refinement/<YYYY-MM-DD>-<slug>.md`.
<!-- repo-only -->
Here, use `app/docs/<topic>/requirements/<feature>-refinement.md`, served at
`/docs/<topic>/requirements/<feature>-refinement`. Keep the
`<!-- description: -->` line. If the area already has a pack, update it.
<!-- /repo-only -->

Tell the user where the pack is, how many of the ten areas are Covered, the
gaps, and the three questions that most need answers. If a gap should be
fixed in the prototype before the session, offer a brief: a short plan for
the change, made with the `brief` skill.

## After the session

1. Read the pack and the notes. Ask about anything you cannot place.
2. Record each decision with who made it and the date, tagged team-stated.
   Record each answer against its question. Leave unanswered questions
   open.
3. Update the coverage and rules to match.
4. List what the prototype needs to change, one line each.
5. Offer one brief that covers those changes.

The team's stories and acceptance criteria live in their own tools. Link to
them if the user gives you the links.
