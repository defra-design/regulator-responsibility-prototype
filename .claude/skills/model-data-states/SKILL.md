---
name: model-data-states
description: >
  Model every state a prototype record can be in — its statuses, the actions
  that move it between them, and the rules that must always hold — grounded in
  regulations, repo docs and team decisions, then check the prototype's data
  against it. Reports which rules the data breaks and which scenarios have a
  working example to open, and fills the gaps through mock-data-builder.
  Output is a committed JSON model, an adapter of checks, and a generated page
  in the docs library (/docs/<topic>/reference/<area>-states). Use when the user
  wants to "model the states", "map every status", "what states can X be in",
  "make the data realistic", "cover every scenario", "generate data for every
  case", "check the data is consistent", "which org shows X", or before building
  a feature whose behaviour depends on status combinations. To add a single
  record, use mock-data-builder directly; for structural JSON problems, use
  data-auditor.
---

# model-data-states

Make the prototype's data a deliberate set of cases, not an accident. Do this
before research or a demo, so every nuance in how the prototype behaves has a
record that shows it and a source that says why it is right.

## How it fits together

**You write a model and an adapter. A script does the rest.**

```bash
npm run data-states -- <model.json>           # check and report
npm run data-states -- <model.json> --build   # ...and regenerate the page
```

| | |
|---|---|
| **Model** | `app/docs/<topic>/reference/<area>-states.model.json`: states, transitions, rules, cases, open questions, and where each came from |
| **Adapter** | `scripts/data-states/<area>.js`: the views of the data, one check per rule, one matcher per case |
| **Runner** | `scripts/data-states.js`: the only copy of the checking and the HTML |
| **Output** | `app/docs/<topic>/reference/<area>-states.html`: **generated, never hand-edited** |

The runner fails if a rule or case in the model has no function in the
adapter, or the other way round, so the two cannot drift apart.

Read the CSoC model and adapter before starting a new area. They are the worked
example: `app/docs/certificates-of-compliance/reference/csoc-states.model.json`
and `scripts/data-states/csoc.js`.

## Non-negotiable rules

1. **Every state, transition, rule, case and open question carries
   provenance.** Each one is `grounded` (a source and the exact section),
   `team-decision` (CLAUDE.md or a recorded decision), or `inferred` with a
   note saying what was assumed. Nothing is left untagged.
2. **The prototype is never the source.** Code shows what the prototype does,
   not what is correct. Something you found only
   in the code becomes an open question (the CSoC model's "Late" status, Q3),
   never a state.
3. **Check the data the pages show, not just the JSON.** Routes derive and
   rewrite statuses on the way to the page (session overrides, demo spins,
   cascades). Each derived layer is a **view** in the adapter, and every rule
   says which views it runs on. Get a view by calling the route's own function
   or driving its real POST handler (see `afterPost` in the CSoC adapter),
   never by copying its logic.
4. **An open question blocks its cases.** When a source leaves a state
   undecided, record a question, mark the dependent case `blockedBy`, and do
   not invent data for it.
5. **Warnings are not fixes.** When a rule fails, report it. Don't change the
   data or the rule to make it pass. A failing rule is either bad data or a
   real nuance the team hasn't settled, and the user decides which.
6. **Follow the content rules in CLAUDE.md.** The model's wording is doc copy,
   so sentence case, plain English and no selling apply. Don't change
   prototype copy to match the model.

## Steps

### 1. Agree the area and its sources

Ask which record type and folder. Then find candidate sources yourself:
start with `sources.md`, then grep `app/docs/` and `app/docs/shared/guidance/`
for the area's terms. Offer them with **AskUserQuestion**, as a multi-select:

- the regulations (`epr-regs.md`), for statuses, deadlines and content rules
- repo docs: overview, requirements, business rules, audits
- team decisions in CLAUDE.md and memory
- GOV.UK guidance

Use only the sources the user picks. Open each one and find the exact section
before citing it. A citation that doesn't resolve is worse than none.

### 2. Read how the prototype holds the record

Find the data file, the fields that carry state, and every place a route
changes them: grep the area's route file for status field names,
`session.data`, overrides and `router.post`. Record the counts per state
combination (a short `node -e`). These tell you which views the adapter needs
and which transitions really exist.

### 3. Write the model

Copy the CSoC model's shape. For each part:

- **Dimensions**: one per field that carries state (e.g. submission status,
  review status, derived obligation status, organisation type). Name every
  value and say what it means.
- **Transitions**: from, to, trigger, who does it, and where it happens in the
  prototype (route and session key).
- **Rules**: one testable statement each, with `severity` (`error` for a
  contradiction the page would show, `warn` for a nuance to confirm) and the
  views it runs on.
- **Cases**: the scenarios worth seeing, in combination: each state per
  organisation type, edge values (short on one material, short on all), history
  shapes (cancelled twice, accepted then cancelled), and anything a source
  makes possible that the data may never show.
- **Open questions**: everything the sources leave undecided, plus anything
  the code does that no source mentions.

### 4. Write the adapter

One function per rule (returns `null` or a short message) and one per case
(returns true or false), plus `views()` and `label()`. Keep each one to a few
lines. Use the area's own helpers (e.g. `getObligationStatus`) rather than
reimplementing them. If a route function isn't exported, add it to
`module.exports` with a one-line comment saying why. That's the only change
to route files this skill makes.

### 5. Run it and read the result with the user

```bash
npm run data-states -- app/docs/<topic>/reference/<area>-states.model.json --build
```

Show the user the failing rules, the warnings and the gaps. For each failing
rule, ask whether the data or the rule is wrong. Don't decide for them.

### 6. Fill the gaps

For each case with no example, and each failing rule where the user says the
data is wrong, spawn **mock-data-builder** with:

- the case or rule id, its statement and its sources
- the exact field values the record needs
- a reminder to add records, never to change existing ones unless the user
  asked for a fix

Then rerun step 5. Repeat until the rules pass and every unblocked case has an
example. After the data changes, spawn **data-auditor** for structural checks.

### 7. Finish

- Open the generated page at `/docs/<topic>/reference/<area>-states`
  (check the dev server port first) and print a table of the scenarios with
  their example URLs.
- New docs in `caseworking` need an area in `DOCS_AREAS` in `app/routes.js`.
- Commit the model, adapter, generated page and any data in one commit at the
  end. If the data changed what someone sees, offer `record-a-change`.

## Keeping it true

Rerun the check whenever the area's data or routes change. It exits 1 when an
`error` rule fails, so it works as a pre-demo check. When a source changes,
update the model and rebuild. Never edit the HTML.
