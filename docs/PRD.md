# Product requirements document

> **This is a design concept to explore how a case management dashboard could improve regulator workflows.** We're sharing it to gather feedback on the approach, validate user needs, and inform prioritisation. It does not represent a committed delivery roadmap.

## Regulator case management dashboard

**Prototype for the packaging Extended Producer Responsibility (pEPR) programme**

---

## The problem

The RPD system does not have the features regulators need to do their jobs effectively. As a result, they have created their own unofficial tools and workarounds. The two main categories are:

- **Case management tools** — teams create their own tracking spreadsheets to track who is doing what, the status of each task, and what to work on first
- **Compliance tools** — teams manually verify company data against Companies House and review packaging and registration data to check compliance, all outside the RPD system

---

## The opportunity

Regulators need to:

- **See what to work on next** — a prioritised, personally relevant task list so they can start working immediately
- **Make confident decisions faster** — compliance data and external validation in context, without switching tools
- **Coordinate as a team** — clear ownership of tasks, balanced workloads, and visibility of who is doing what

A case management dashboard built into RPD gives regulators a single place to do all of this. This design concept explores how that dashboard could work for the pEPR scheme.

**Relationship to RPD:** This is the evolution of RPD, not a separate tool. These features would be built into the existing RPD system so regulators work in one place.

---

## Users

| Role | What they do |
|------|-------------|
| **Caseworker** | Reviews submissions and approves or rejects decisions day to day |
| **Team Lead** | Manages a team of caseworkers, distributes work, monitors workload |

The primary user is the caseworker. The prototype optimises for caseworkers first. Team lead features are important but secondary.

**This prototype focuses on 3 teams (this will increase over time):**

- **Compliance Schemes** — handles compliance scheme registrations and packaging data
- **Direct Producers** — handles direct producer registrations and packaging data
- **Enrolment** — handles approved person applications and organisational detail changes

---

## What the prototype demonstrates

### 1. Case management and compliance information in one place

Caseworkers can view all their work in a single page, automatically sorted oldest first (the longest-waiting submission appears at the top). Each submission type has a 28-day review period. The task list shows the number of days remaining for each submission so caseworkers can see at a glance what needs attention.

**Note:** The SLA model is an area for further research. The 28-day review period is a starting assumption — the actual model may evolve based on submission windows, volume patterns, and policy requirements.

**Why this matters:** Staff no longer need to check spreadsheets or copy and paste information from RPD. They can open their dashboard and begin working through their allocations in priority order.

### 2. Personal workqueue

Each caseworker sees only the tasks allocated to them, with unallocated work shown separately below. They can pick up unallocated tasks when they have capacity.

Caseworkers can also unassign tasks back to the unallocated pool if they cannot complete them — for example, if they are going on leave or need a colleague with different expertise to review the case.

**Why this matters:** Clear ownership means no duplication of effort and no tasks sitting untouched because everyone assumed someone else was handling them. The ability to unassign prevents tasks from getting stuck with someone who is unavailable.

### 3. Team-filtered views

Caseworkers only see work relevant to their team. A Compliance Schemes caseworker sees compliance scheme registrations and packaging data. An Enrolment caseworker sees approved person applications and organisational changes.

**Why this matters:** Staff are not overwhelmed by work outside their area. They see a focused, relevant view of their domain.

### 4. Organisation view

Selecting an organisation name shows every pending task for that organisation in one place, grouped by type. Caseworkers can take actions (approve, reject, query) directly from this view without returning to the main task list. Search lets staff find an organisation by name, ID, or reference number.

**Why this matters:** When reviewing a task, regulators often need to understand the full picture. This view lets staff see everything pending for an organisation and action tasks in context, without switching between screens or systems.

### 5. Roles and permissions

The organisation page includes a "Roles and permissions" section showing all people associated with the organisation, grouped by type in tabs: Approved person, Delegated persons, Admin users, and Basic users.

**Self-managed person types:** Delegated persons, admin users, and basic users are all self-managed by the producer organisation. Regulators can view these people but have no add or remove actions — changes come through as submissions from the producer.

**Approved person management:** Approved persons are also added by the producer (arriving as pending submissions for regulator review), so there is no "Add" button. However, regulators can remove an approved person — but only when the organisation has more than one. If the organisation has a single approved person, the "Remove" button is disabled, because every organisation must retain at least one approved person.

| Person type | Add | Remove | Rationale |
|-------------|-----|--------|-----------|
| Approved person | No (self-managed, arrives as submission) | Yes, if more than one exists | Organisation must always have at least one |
| Delegated person | No (self-managed) | No (self-managed) | Producer manages their own delegated persons |
| Admin user | No (self-managed) | No (self-managed) | Producer manages their own admin users |
| Basic user | No (self-managed) | No (self-managed) | Producer manages their own basic users |

**Why this matters:** This reflects the real-world responsibility model — producers manage their own account users, while regulators only intervene on approved persons where compliance oversight is needed.

### 6. Task actions

Caseworkers can approve, reject, or query any task from its detail page:

- **Approvals** are a single action — the caseworker selects "Approve" and sees a success banner with an "Undo" link, allowing them to reverse the decision immediately if needed
- **Rejections and queries** have a confirmation step where the caseworker writes a reason before submitting

**Why this matters:** Approvals are fast (one click) because they are the most common action. Rejections and queries require a written reason, creating an audit trail and ensuring the applicant understands the decision.

### 7. Companies House validation

When reviewing an approved or delegated person, the system automatically cross-references the submitted person name and role against the Companies House officer register. The result appears inline on the organisation page:

- **Match** — a green "Verified" tag next to the person's name, with expandable details showing the matched officer record
- **Partial match** — a yellow "Partial match" tag with a side-by-side comparison of submitted data and Companies House data, for example where the name matches but the role differs. A table of all current officers is also shown
- **No match** — a red "No match" tag with a warning banner and the full officer list so the regulator can check manually
- **Company status warning** — if the company is dissolved or inactive on Companies House, a separate warning appears in the organisation summary regardless of person match status
- **Unavailable** — if the Companies House API cannot be reached, an informational message appears and the regulator can still approve or reject normally

The regulator always makes the final decision. Validation supports the decision but does not replace it.

**Why this matters:** Caseworkers currently cross-reference Companies House manually for every approved person review. Automating this check saves time, reduces errors, and increases confidence in compliance decisions.

### 8. Team lead management view

Team leads see workload across their whole team: how many tasks each person has, what is unallocated, and where the pressure points are. They can:

- **Allocate individual tasks** to specific team members
- **Auto-distribute** all unallocated tasks evenly, with a preview before confirming
- **Set a maximum cap** per person to prevent overload

**Why this matters:** Managers can balance workload proactively rather than reactively, and have visibility of their team's capacity at all times.

---

## Companies House validation model

When a regulator opens an organisation page that has approved or delegated person tasks, the system automatically:

1. Looks up the organisation's company registration number against Companies House
2. Fetches the list of current officers for that company
3. Compares each submitted person's name and role against the officer list
4. Produces a match result for each person: match (green), partial match (amber), or no match (red)

| Validation state | What the regulator sees |
|-----------------|------------------------|
| **Match** | Green "Verified" tag + expandable details showing matched officer |
| **Partial match** | Yellow tag + side-by-side comparison + full officer table |
| **No match** | Red tag + warning banner + full officer table |
| **Company dissolved** | Warning text in organisation summary |
| **API unavailable** | Informational inset text, review continues normally |

Validation only runs for approved person and delegated person tasks. Other person types (Admin, Basic) are not checked.

---

## Example scenarios

### A caseworker processes their daily queue

1. Signs in and sees their personal dashboard filtered to their team
2. Scans the task list — tasks are sorted oldest first, each showing days remaining in the 28-day review period
3. Opens the top task — a registration with 3 days remaining
4. Reviews the submission details
5. Selects "Approve" and sees a success banner with an "Undo" link
6. Task disappears from the queue, moves to the next task

### A caseworker reviews an approved person with Companies House validation

1. Opens an organisation with a pending approved person task
2. Sees a green "Verified" tag next to the person's name — Companies House confirms they are a current officer
3. Expands the match details to see the matched officer record and role
4. Confident in the match, selects "Approve" and confirms
5. Alternatively, sees a yellow "Partial match" — the name matches but the role differs
6. Reviews the side-by-side comparison and checks the officer table
7. Decides to query the applicant for clarification, writes a reason, and submits

### A caseworker investigates an organisation

1. Searches for "Greenfield Packaging" from the dashboard
2. Opens the organisation view showing 4 pending tasks
3. Reviews each task in context — a late registration, overdue packaging data, and two approved person requests
4. Actions each task, returning to the organisation view between each one
5. Once all tasks are done, returns to the dashboard

### A team lead distributes new work

1. Opens the management view and sees 12 unallocated tasks
2. Selects "Distribute all" — the system proposes an even split across 4 team members
3. Reviews the preview: notices one person is already at capacity
4. Adjusts the cap, redistributes, and confirms
5. All tasks now appear in the relevant caseworkers' personal queues

---


## Summary of features

| Feature | Caseworker | Team Lead | Phase |
|---------|-----------|-----------|-------|
| Priority-sorted task list | Yes | Yes | MVP |
| Personal workqueue (my tasks) | Yes | No | MVP |
| Team-filtered view | Yes (own team) | Yes (all teams) | MVP |
| Search by organisation | Yes | Yes | MVP |
| Organisation view (all tasks for one org) | Yes | Yes | MVP |
| Approve / reject / query tasks | Yes | Yes | MVP |
| Self-assign unallocated tasks | Yes | No | MVP |
| Unassign tasks back to pool | Yes | No | MVP |
| Companies House person validation | Yes | Yes | MVP |
| Company status warning (dissolved/inactive) | Yes | Yes | MVP |
| Allocate tasks to team members | No | Yes | Next |
| Auto-distribute unallocated work | No | Yes | Next |
| Set maximum allocation cap | No | Yes | Next |
| Workload overview | No | Yes | Next |
| Cross-team search | Yes (toggle) | Yes (always) | Later |
| Cross-team allocation requests | No | Yes | Later |

---

## Success metrics

These are the long-term outcomes this work aims to influence. They are not measurable in a prototype but define what success looks like if this concept moves to production.

| Journey | Metric | Target |
|---------|--------|--------|
| Daily queue | Time from sign-in to first task action | Reduce |
| Daily queue | Tasks processed per session | Increase |
| Task review | Time to complete a single review | Reduce vs. current RPD + spreadsheet |
| Task review | Decisions reversed or queried after action | Reduce |
| Companies House checks | Time spent on approved person checks | Significantly reduce |
| Companies House checks | Confidence in decision (self-reported) | Increase |
| Work allocation | Time to distribute daily incoming work | Reduce |
| Self-assign | Unallocated tasks remaining at end of day | Reduce |
| Overall | Number of external tools used alongside RPD | Reduce to zero |

---

## What this prototype does not cover

This is a design concept to explore the value of a case management approach. It does not include:

- Real user authentication or sign in
- Live data connections to pEPR systems
- Reporting or analytics dashboards
- Batch actions (selecting and actioning multiple tasks at once)
- Notifications or email alerts
- Audit logging
- Service manager or administrator roles
- Companies House validation for person removal requests (removal does not need external verification)
- Automatic rejection when data does not match (the regulator always makes the final decision)

---

## Next steps

This prototype is ready for:

1. **Policy and delivery team review** — to validate the approach and gather feedback on the concept
2. **User research** — to test with real regulators and understand whether the design meets their needs
3. **Prioritisation** — to decide which features should move into production development first
