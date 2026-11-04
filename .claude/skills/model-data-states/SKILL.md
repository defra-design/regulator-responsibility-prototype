---
name: model-data-states
description: >
  For GOV.UK Prototype Kit prototypes only. Model every state a prototype
  record can be in: its statuses, the actions that move it between them, and
  the rules that must always hold. Trace each one to a source: legislation,
  guidance, the team's own docs or a team decision. Then check the
  prototype's data against the model. It reports which rules the data breaks
  and which scenarios have a working example to open, then fills the gaps.
  Output is a JSON model, an adapter of checks and a page the prototype
  serves. Use when the user wants to "model the states", "map every status",
  "what states can X be in", "make the data realistic", "cover every
  scenario", "generate data for every case", "check the data is consistent",
  "which record shows X", or before building a feature whose behaviour
  depends on status combinations.
---

# model-data-states

Make the prototype's data a deliberate set of scenarios, not an accident. Do
this before research or a demo, so every detail of how the prototype behaves
has a record that shows it and a source that says why it is right.

It's for GOV.UK Prototype Kit prototypes only, because it reads the kit's
data and routes and builds its page as a kit view.

`<skill>` below means this skill's folder<!-- repo-only --> — `.claude/skills/model-data-states` in this repo; `npm run data-states --` runs `data-states.js`<!-- /repo-only -->.

## How it fits together

**You write a model and an adapter. A script does the rest.**

```bash
node <skill>/data-states.js <model.json>           # check and report
node <skill>/data-states.js <model.json> --build   # ...and rebuild the page
```

| | |
|---|---|
| **Model** | `app/data/states/<area>.model.json`: states, transitions, rules, scenarios, questions, and where each came from |
| **Adapter** | `app/data/states/<area>.adapter.js`: the views of the data, one check per rule, one matcher per scenario |
| **Runner** | `<skill>/data-states.js`: the checking and the page, the same for every area |
| **Page** | `app/views/states/<area>.html`, served at `/states/<area>`: **built, never edited by hand** |

<!-- repo-only -->
In this repo models and pages live in the docs library instead:
`app/docs/<topic>/reference/<area>-states.model.json` and `.html`, served at
`/docs/<topic>/reference/<area>-states`, with adapters in
`scripts/data-states/<area>.js`. `model-data-states.config.json` gives the
page the docs chrome. The worked example is CSoC:
`app/docs/certificates-of-compliance/reference/csoc-states.model.json` and
`scripts/data-states/csoc.js`. Place a new doc in `DOCS_SECTIONS` in `app/routes.js`; if the
feature already has a states doc, update it rather than adding another.
<!-- /repo-only -->

The model says where its adapter and page are (`adapter`, `output`, both
relative to the project). The runner stops if a rule or scenario in the model
has no function in the adapter, or the other way round, so the two cannot
drift apart.

Read the worked example before starting a new area:
`<skill>/examples/licence-applications.model.json` and
`<skill>/examples/licence-applications.adapter.js`, which check
`<skill>/examples/licence-applications.json`.

## First-time setup

Run these checks the first time, from the project root (the folder with
`package.json`).

1. **It is a GOV.UK Prototype Kit.** `package.json` lists
   `govuk-prototype-kit` in `dependencies`. If not, stop.
2. **Node 18 or later.** Check with `node --version`.
3. **The prototype is running**, to view the page. Load
   `http://localhost:3000` (or the local address the user gives). If nothing
   answers, ask the user to run `npm run dev`.
4. **The first model only:** say the skill will add `app/data/states/` (models
   and adapters) and `app/views/states/` (pages), and ask before creating
   them.
5. **Optional settings** go in `model-data-states.config.json` in the project
   root. All are optional:

   ```json
   {
     "tag": "State model",
     "backHref": "/",
     "backLabel": "Prototype",
     "bodyClass": "",
     "chrome": "",
     "contents": "list"
   }
   ```

   `tag` is the phase banner text (empty for none). `backHref` is the back
   link (null for none). `chrome` is HTML to put where a header would go.
   `contents` is either `list` or `moj-side-navigation`, which needs MoJ
   Frontend.
6. **The adapter and `chrome` are trusted.** The runner runs the adapter as
   JavaScript, and puts `chrome` into the page as it is, where the kit renders
   it as Nunjucks. Read any model, adapter or settings file you did not write
   before running it. The runner only writes inside the project, and only
   replaces a page it built itself.

## Non-negotiable rules

1. **Every state, transition, rule, scenario and question has a source.**
   Each one is `grounded` (a source and the exact section), `team-decision`
   (a decision the team recorded or the user gives), or `inferred` with a
   note saying what was assumed. Nothing is left untagged.
2. **The prototype is never the source.** Code shows what the prototype does,
   not what is correct. Something you found only in the code becomes an open
   question, never a state.
3. **Check the data the pages show, not just the JSON.** Routes often derive
   or rewrite statuses on the way to the page (session data, calculated
   fields, demo settings). Each layer is a **view** in the adapter, and every
   rule says which views it runs on. Get a view by calling the route's own
   function, never by copying its logic.
4. **An open question blocks its scenarios.** When a source leaves a state
   undecided, record a question, mark the scenario `blockedBy`, and do not
   invent data for it. When the user answers, keep the question on the page
   with its `answer` and `decided` date.
5. **A failing rule is not yours to fix.** Report it. Don't change the data or
   the rule to make it pass. A failing rule is either bad data or a real
   detail the team hasn't settled, and the user decides which.
6. **The model's wording is page copy.** Use sentence case and plain English.
   Do not change prototype copy to match the model.

## Steps

### 1. Agree the area and its sources

Ask which record type and data file. Then find candidate sources yourself:
start with `sources.md`, then search the project's docs for the area's terms.
Offer them with **AskUserQuestion**, as a multi-select. For example:

- legislation, for statuses, deadlines and what a record must contain
- GOV.UK guidance for the service
- the team's own docs: requirements, business rules, research
- decisions the team has recorded

Use only the sources the user picks. Open each one and find the exact section
before citing it. A citation that doesn't resolve is worse than none.

<!-- repo-only -->
Here, start with `app/docs/shared/guidance/` (the regulations and guidance)
and the topic's own `app/docs/<topic>/` docs. Team decisions are in CLAUDE.md
and memory.
<!-- /repo-only -->

### 2. Read how the prototype holds the record

Find the data file, the fields that hold state, and every place a route
changes them: search `app/routes.js` (and any route files it loads) for the
status field names, `session.data` and `router.post`. Count the records in
each combination of states (a short `node -e`). This tells you which views
the adapter needs and which transitions really exist.

### 3. Write the model

Copy the example's shape. For each part:

- **Dimensions**: one per field that holds state (for example application
  status, payment status, applicant type). Name every value and say what it
  means.
- **Transitions**: from, to, trigger, who does it, where it happens in the
  prototype (route and session key), and an optional `when`: a condition on
  the starting state, such as "after the deadline".
- **Rules**: one testable statement each, with `severity` (`error` for a
  contradiction the page would show, `warn` for a detail to confirm) and the
  views it runs on.
- **Scenarios** (`cases`): the combinations worth seeing: each state for each
  type of record, edge values, history shapes (returned twice, approved then
  withdrawn), and anything a source allows that the data may never show.
- **Questions** (`openQuestions`): everything the sources leave undecided,
  plus anything the code does that no source mentions.
- `exampleUrl`: the page that shows one record, with `{id}` where the record
  id goes.

### 4. Write the adapter

Export `views(ctx)` (`ctx.root` is the project folder), one function per rule
(returns `null` or a short message saying what is wrong) and one per scenario
(returns true or false), plus `id(record)` and `label(record)`. Keep each one
to a few lines. Use the prototype's own helpers rather than rewriting them. If
a route function you need isn't exported, ask before adding it to
`module.exports`. That is the only change to route files this skill makes.

### 5. Run it and read the result with the user

```bash
node <skill>/data-states.js app/data/states/<area>.model.json --build
```

Show the user the failing rules, the warnings and the gaps. For each failing
rule, ask whether the data or the rule is wrong. Don't decide for them.

### 6. Fill the gaps

For each scenario with no example, and each failing rule where the user says
the data is wrong, add or fix records in the data file:

- give each new record the exact field values the scenario needs, and
  realistic made-up details (names, references, dates) in the same style as
  the records around it
- add records; only change existing ones when the user asked for a fix
- never use a real person's name, email or reference

<!-- repo-only -->
Here, hand this to the **mock-data-builder** agent with the scenario or rule
id, its statement and its sources, then run **data-auditor** for structural
checks.
<!-- /repo-only -->

Then run step 5 again. Repeat until the rules pass and every unblocked
scenario has an example.

### 7. Finish

- Open the page (`/states/<area>` by default) and print a table of the
  scenarios with their example URLs.
- Offer to commit the model, adapter, page and any data changes together,
  following the project's own rules for commits.

## Keeping it true

Run the check again whenever the area's data or routes change. It exits 1
when an `error` rule fails, so it works as a check before a demo. When a
source changes, update the model and rebuild. Never edit the page.
