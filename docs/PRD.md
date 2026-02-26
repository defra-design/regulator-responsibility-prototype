# Product requirements document

## Regulator case management dashboard

**Prototype for the Extended Producer Responsibility (pEPR) programme**

---

## The problem

Regulators currently manage producer registrations, packaging data submissions, approved persons, and organisational changes through disconnected, flat lists with no sense of priority or ownership. This makes it difficult to:

- Know what work is most urgent
- See the full picture for a single organisation
- Distribute work fairly across a team
- Track what has and hasn't been actioned

Staff waste time switching between screens, manually tracking deadlines, and coordinating work through emails or spreadsheets.

---

## The opportunity

A case management dashboard gives regulators a single place to see everything they need to do, in priority order, with clear ownership and simple actions. This design concept explores how such a system could:

- **Save time** by surfacing the most urgent work first
- **Increase compliance** by ensuring nothing falls through the cracks
- **Improve team coordination** by making workload visible and distributable
- **Reduce errors** by providing full organisational context before decisions

---

## Users

| Role | What they do |
|------|-------------|
| **Caseworker** | Reviews submissions and makes grant/refuse/query decisions day-to-day |
| **Team Lead** | Manages a team of caseworkers, distributes work, monitors workload |

These users sit across three operational teams:

- **Compliance Schemes** — handles compliance scheme registrations and packaging data
- **Direct Producers** — handles direct producer registrations and packaging data
- **Enrolment** — handles approved person applications and organisational detail changes

---

## What the prototype demonstrates

### 1. Priority-sorted dashboard

Caseworkers see all their pending work on a single page, automatically sorted by urgency. Each task shows how long it has been waiting and whether it is overdue, approaching its deadline, or on track.

**Why this matters:** Staff no longer need to manually check dates or remember which tasks are most urgent. The system tells them.

### 2. Personal workqueue

Each caseworker sees only the tasks allocated to them, with unallocated work shown separately below. They can pick up unallocated tasks when they have capacity.

**Why this matters:** Clear ownership means no duplication of effort and no tasks sitting untouched because everyone assumed someone else was handling them.

### 3. Team-filtered views

Caseworkers only see work relevant to their team. A Compliance Schemes caseworker sees compliance scheme registrations and packaging data. An Enrolment caseworker sees approved person applications and organisational changes.

**Why this matters:** Staff aren't overwhelmed by work outside their area. They see a focused, relevant view of their domain.

### 4. Organisation view

Clicking an organisation name shows every pending task for that organisation in one place, grouped by type. Search lets staff find an organisation by name, ID, or reference number.

**Why this matters:** When reviewing a task, regulators often need to understand the full picture. This view prevents the need to search across multiple systems to see what else is pending for the same organisation.

### 5. Task actions with confirmation

Caseworkers can approve, reject, or query any task from its detail page. Each action has a confirmation step. Rejections and queries require a written reason. A success message confirms the action was taken.

**Why this matters:** Structured decision-making with confirmation steps reduces mistakes. Written reasons create an audit trail.

### 6. Team lead management view

Team leads see workload across their whole team: how many tasks each person has, what's unallocated, and where the pressure points are. They can:

- **Allocate individual tasks** to specific team members
- **Auto-distribute** all unallocated tasks evenly, with a preview before confirming
- **Set a maximum cap** per person to prevent overload
- **View cross-team requests** when another team needs help

**Why this matters:** Managers can balance workload proactively rather than reactively, and have visibility of their team's capacity at all times.

### 7. Cross-team collaboration

Caseworkers can search outside their team's domain when they have spare capacity. Team leads can send and receive allocation requests across teams.

**Why this matters:** Work doesn't get stuck in one team when another team has availability. The system supports flexible resourcing without losing accountability.

---

## Key scenarios

### A caseworker processes their daily queue

1. Signs in and sees their personal dashboard filtered to their team
2. Scans the summary: 3 overdue tasks, 2 approaching deadline, 5 on track
3. Opens the most urgent task — a registration that's been waiting 45 days
4. Reviews the submission details, checks the Companies House link
5. Clicks "Approve", confirms on the next page
6. Sees a success banner, task disappears from the queue
7. Moves to the next task

### A caseworker investigates an organisation

1. Searches for "Greenfield Packaging" from the dashboard
2. Opens the organisation view showing 4 pending tasks
3. Reviews each task in context — a late registration, overdue packaging data, and two approved person requests
4. Actions each task, returning to the organisation view between each one
5. Once all tasks are done, returns to the dashboard

### A team lead distributes new work

1. Opens the management view and sees 12 unallocated tasks
2. Clicks "Distribute all" — the system proposes an even split across 4 team members
3. Reviews the preview: notices one person is already at capacity
4. Adjusts the cap, redistributes, and confirms
5. All tasks now appear in the relevant caseworkers' personal queues

### A team lead handles a cross-team request

1. Sees a notification that the Compliance Schemes team has requested help with 3 approved person tasks
2. Reviews the request and accepts it
3. The tasks appear in their team's unallocated pool for distribution

---

## Urgency model

The dashboard uses a simple colour-coded system so staff can immediately see what needs attention:

| Colour | Meaning | When it applies |
|--------|---------|-----------------|
| **Red** | Overdue | Past the deadline or SLA |
| **Amber** | Approaching | Within 75% of the deadline or SLA |
| **Blue** | On track | Plenty of time remaining |

Two calculation methods are used depending on the task type:

- **Registrations and packaging data** have fixed regulatory deadlines (1 April and 1 October each year)
- **Approved persons and organisational changes** have a 28-day service level agreement from the date of submission

---

## Summary of features

| Feature | Caseworker | Team Lead |
|---------|-----------|-----------|
| Priority-sorted task list | Yes | Yes |
| Personal workqueue (my tasks) | Yes | -- |
| Team-filtered view | Yes (own team) | Yes (all teams) |
| Search by organisation | Yes | Yes |
| Organisation view (all tasks for one org) | Yes | Yes |
| Approve / reject / query tasks | Yes | Yes |
| Self-assign unallocated tasks | Yes | -- |
| Unassign tasks back to pool | Yes | -- |
| Allocate tasks to team members | -- | Yes |
| Auto-distribute unallocated work | -- | Yes |
| Set maximum allocation cap | -- | Yes |
| Cross-team search | Yes (toggle) | Yes (always) |
| Cross-team allocation requests | -- | Yes |
| Workload overview | -- | Yes |

---

## What this prototype does not cover

This is a design concept to explore the value of a case management approach. It does not include:

- Real user authentication or login
- Live data connections to pEPR systems
- Reporting or analytics dashboards
- Batch actions (selecting and actioning multiple tasks at once)
- Notifications or email alerts
- Audit logging
- Service manager or administrator roles

---

## Next steps

This prototype is ready for:

1. **Stakeholder review** — to validate the approach and gather feedback on the concept
2. **User research** — to test with real regulators and understand whether the design meets their needs
3. **Prioritisation** — to decide which features should move into production development first
