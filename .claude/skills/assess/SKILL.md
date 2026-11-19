---
name: assess
description: >
  Run a feature's whole assessment, in order, until /assessments/<feature> is
  ready for build. It works out what is missing or changed, runs only those
  skills (refine-a-feature, model-data-states, ready-for-build,
  accessibility-review), then takes the user through what is left to
  resolve, one item at a time. Each of those skills still runs on its own;
  this one only orders them. Use when the user says "/assess", "run an
  assessment", "assess <feature>", "get <feature> ready for build", "get
  everything passing on /assessments/<feature>", or "what does <feature>
  need before build".
---

# Assess

An orchestrator for this repo only (not packaged). The model, rules and
pills are in CLAUDE-AGENTS.md "Feature assessments" and the docs style guide
(`app/docs/shared/guidance/docs-style-guide.md`). It writes nothing itself:
each step updates the feature's existing child of its type, never a new doc.

## 1. Where it is up to

Find the feature in `app/docs/_assessments.json` (no entry: add one first,
with the narrowest `paths`). Then read its state:

```bash
node -e "const f=require('./app/utils/find-assessments').findAssessments().find(f=>f.slug==='<feature>'); console.log(JSON.stringify({ready:f.ready,thing:[f.thing.status,f.thing.missing],way:[f.way.status,f.way.missing]})); f.rows.forEach(r=>console.log(r.priority,r.kind,r.key||'',r.item?r.item.id+' '+r.item.pill.label:'',r.changes?r.changes.length+' changes':''))"
```

Tell the user, in one table: each lens, what is missing, what says "Changed
since" (with its commits), and how many items are to resolve.

## 2. Run what is missing or changed, in this order

Each later step uses what the one before found. Skip a step whose child
exists and has not changed since it was assessed.

| Order | Step | Skill | Why here |
|---|---|---|---|
| 1 | Doing the right thing: findings register | `refine-a-feature` step 2 | Gaps against requirements, needs and the live service decide which scenarios matter |
| 2 | States, only where status rules matter | `model-data-states` | Scenarios then test real states, not guesses |
| 3 | Scenarios and gaps | `ready-for-build` (scenarios catalogue, `"layout": "assessment"`) | Seeded from the register's findings and the states model |
| 4 | Accessibility | `accessibility-review` | Last, on pages the steps above may have changed |

- **Changed since:** read the commits first. If none touches what the child
  says, say so with the evidence, and re-confirm it (set `assessed`). If any
  does, re-run that step on the changed pages only.
- **Steps 3 and 4 can run in parallel** as background agents: they write
  different files. Each agent writes only its child doc (and catalogue),
  never the registry and never a commit. You add the child to the registry
  and commit, staging and committing in one command.
- **Fixes in the prototype** (an accessibility fix, a scenario bug) follow
  CLAUDE.md: no wording change without the user's permission, and a larger fix
  needs a brief.
- After each run, set that child's `assessed` to today and
  `git rev-parse --short HEAD`.

## 3. Work through what is left

Reload `/assessments/<feature>`. Take the To resolve items one at a time,
in the table's order, with the triage picker (AskUserQuestion): agree a fix
now, challenge or void it, keep it an open question, or move it to a future
release. Write each answer into the child it came from, verbatim with the
date, then rebuild the child. A fix that changes the prototype goes back
through step 2 for the pages it touches.

Stop when the page says **Ready for build**, or when only items the user has
chosen to keep open are left. Report the page's state and its URL.
