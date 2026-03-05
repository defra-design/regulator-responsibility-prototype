# Regulator case management prototype

## Goal of the prototype

Explore how a case management system could improve the way regulators work in the pEPR service.

Regulators currently rely on grey IT tools to track their work, prioritise tasks, and verify compliance data. This prototype explores how this functionality would work if it was in the digital service.

This is a working prototype built in the GOV.UK Prototype Kit. It is not a committed delivery plan. We built it to test ideas with users and gather feedback.

## Users

**Caseworkers** review submissions and make decisions (approve, reject, query) every day. They are the primary user.

**Team leads** manage a team of caseworkers, distribute work, and monitor workload. Their needs are important but secondary.

The prototype covers three regulator teams:

- Compliance Schemes
- Direct Producers
- Enrolment

## The problem

The RPD system does not give regulators the tools they need to manage their work effectively. To fill the gaps, teams have built their own workarounds:

- **Tracking spreadsheets** to know who is doing what, what stage each task is at, and what to work on next
- **Manual compliance checks** where staff manually copy data from RPD and check it against verified company data from sources like Companies House

These workarounds are time-consuming, error-prone, and inconsistent across teams.

## What the prototype explores

### 1. A single place to see all your work

A dashboard that shows every task allocated to you, sorted by age. The longest-waiting submission appears first. You can see what needs attention without checking a spreadsheet.

### 2. An organisation-level view

Selecting an organisation shows all pending items for that organisation in one place — registrations, packaging data, mid-year changes, and approved persons — grouped by type. Staff can approve, reject, or query tasks directly from this view without switching between pages.

### 3. Personal workqueues and task ownership

Each caseworker sees only their allocated tasks. Unallocated work appears separately. Staff can take on unallocated tasks when they have capacity, or return tasks to the pool if they cannot complete them.

### 4. Team-filtered views

Staff only see work relevant to their team. A Compliance Schemes caseworker does not see Enrolment tasks. This keeps the view focused and relevant.

### 5. Companies House validation (exploratory)

We are testing whether automatically cross-referencing submitted person names and roles against the Companies House officer register saves time and increases confidence. When you review an approved or delegated person, the system checks that person's name and role and shows the result inline:

- **Match** — green "Verified" tag
- **Partial match** — side-by-side comparison for the regulator to review
- **No match** — warning with the full officer list for manual checking

The regulator always makes the final decision. The system helps the decision-making but does not replace it.

### 6. Team lead management (exploratory)

Team leads can see workload across their team, allocate tasks to individuals, distribute unallocated work automatically and evenly, and set maximum caps to prevent overload. This feature is exploratory — the primary focus is on caseworker efficiency, and how team leads manage allocation is a key area we want to validate with users.

## Gaps

There is further work to be done in understanding existing workflows. The majority occurs off the RPD digital service using grey IT. This includes:

- Compliance 
- Auditing
- Enforcement
- Identifying fraud/producers who should be on the scheme

## What we want to learn

- Does a priority-sorted task list match how regulators think about their work?
- Does the organisation view help staff make better decisions by seeing tasks in context?
- Does automated Companies House validation save meaningful time and increase confidence?
- Is the workqueue model (personal tasks + unallocated pool) the right way to manage ownership?
- What other compliance tasks could be brought into the service?

## What this does not cover

This prototype does not include real authentication, live data connections, reporting dashboards, batch actions, notifications, or audit logging. It is a design tool for testing ideas, not production software.
