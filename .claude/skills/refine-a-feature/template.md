# [Feature]: refinement pack

<!-- description: Refinement and three amigos pack for [feature]: problem, stories, example map, unhappy paths and open questions. -->

| | |
|---|---|
| Status | Prepared / Refined — [date] |
| Session | [date, time, length] |
| Perspectives needed | Business: [name or role] · Development: [name or role] · Test: [name or role] · Also: [design / content / data / policy / security, only if the stories need them] |
| Source | [prototype URL or folder, ticket, brief or doc this was built from] |

Tags: `grounded` = a source shows it · `team-stated` = someone said it, with date · `inferred` = follows from a source · `assumption` = not yet evidenced.

**Words used here.** [Each working word once, e.g. *Holder*: the person a case is assigned to. Where the requirement IDs live.]

## 1. Problem and context

- **Problem:** [one or two sentences] — [tag, link]
- **Who has it:** [every actor, including caseworkers, admins and support staff]
- **User needs:** [IDs and wording, verbatim from the needs log] — [link]
- **When / Because:** [what triggers the need · what constrains the user]
- **How we'll know it worked:** [metric or observable change] — [tag]
- **Constraints:** [legislation, policy, platform] — [link to the clause]
- **Before and after in the journey:** [what comes before this · what comes after · offline touchpoints such as letters and emails]

## 2. Where it sits (story map slice)

| Journey step | In this slice | Later |
|---|---|---|
| [step] | [story IDs] | [deferred stories] |

## 3. Stories

### S1. [Short title]

**As a** [actor] **I need** [narrative] **so that** [goal]

Meets: [need IDs] · Evidence: [link] · Depends on: [other stories, teams, systems]

**Example map**

| Rule | Examples (named, concrete) | Questions |
|---|---|---|
| R1. [rule] — [tag, source] | "The one where [concrete case]" → [outcome] | Q[n] |
| R2. [rule] | "The one where …" → **?** (outcome unknown, see Q[n]) | Q[n] |

**Unhappy paths**

| Input or condition | Valid | Missing or default | Invalid | What the user sees |
|---|---|---|---|---|
| [field, state or permission] | [example] | [example] | [example] | [verbatim wording with file:line, or `[Error message]`] |

Also covered: [empty state · no permission · already actioned by someone else · stale data · large volumes · service unavailable] — only the ones that apply.

**Non-functional**

- Accessibility: [the specific high-risk barrier for this component and the criterion that prevents it]
- Security and privacy: [personal data, who can see it, retention]
- Performance and operations: [volumes, monitoring, who responds]

**Checks before the session**

| INVEST | Result | Why |
|---|---|---|
| Independent / Negotiable / Valuable / Estimable / Small / Testable | Pass / Query / Fail | [one line each] |

Split proposal: [source of variation → first story keeps one, the rest deferred] or "None needed".

<!-- Repeat ### S2, S3 … -->

## 4. Questions for the session

Ask each perspective only what the sources could not answer.

**Prototype issues found while preparing.** [Bugs found in the prototype, for the tester. Not decisions for the session. Drop this line if none.]

| # | Question | For | Story | Answer |
|---|---|---|---|---|
| Q1 | [question] | Business / Development / Test / [other] | S1 | — |

## 5. Assumptions

| # | Assumption | Riskiest? | How we'll check |
|---|---|---|---|
| A1 | [statement] | Yes / No | [research, policy, data] |

## 6. Running the session

- One story at a time, about 25 minutes each. Overrunning means split it or send it back.
- Walk the map: confirm or correct each rule, add examples, park any question nobody can answer as a question and move on.
- The business perspective decides whether an edge case is in scope.
- For each story ask: "How will I know that this story has been accomplished?" Then thumb vote on readiness.

<!-- Sections 7 and 8 are added after the session. -->

## 7. Outcomes

**Decisions**

| # | Decision | Made by | Story |
|---|---|---|---|
| D1 | [decision] | [role] | S1 |

**Readiness**

| Story | Judgement | Why | Blocked by |
|---|---|---|---|
| S1 | Ready / Ready with questions / Not ready | [one line] | [external dependency only, or —] |

## 8. Ticket blocks

### S1. [Short title]

**As a** [actor] **I need** [narrative] **so that** [goal]

Meets: [need IDs]

**Acceptance criteria**

```gherkin
Scenario: [the one where …]
  Given [one starting condition]
  When [one event]
  Then [one observable outcome]
```

Technical notes: [implementation detail kept out of the criteria]

Open questions: [Q IDs still open, with owner]
