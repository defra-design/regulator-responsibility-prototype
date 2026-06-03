# User journey definitions

Machine-readable journey definitions for automated screenshot capture. Each journey describes a sequence of browser interactions that simulate a real user flow through the prototype.

## Format specification

Each journey is defined under an H2 heading: `## Journey: <title>`

Metadata block (YAML-style key: value lines immediately after the heading):
- `id` — Unique identifier (used for CLI filtering and output directory name)
- `role` — User role: `caseworker` or `team-lead`
- `team` — Team key: `enrolment`, `compliance-schemes`, or `direct-producers`
- `description` — Brief description of what the journey demonstrates

Steps table columns:
| Column | Description |
|--------|-------------|
| `#` | Step number |
| `action` | One of: `goto`, `select`, `click`, `fill`, `screenshot`, `wait`, `submit` |
| `target` | URL path (for `goto`), CSS selector or label text (for `select`, `click`, `fill`) |
| `data` | Value to fill or select (for `fill`, `select`), or empty |
| `screenshot` | Filename for screenshot (without extension), or empty to skip capture |
| `wait` | Milliseconds to wait after action, or empty for default (500ms) |

### Action reference

| Action | Description | Target | Data |
|--------|-------------|--------|------|
| `goto` | Navigate to URL | URL path (e.g., `/v2/role-select`) | — |
| `select` | Click a radio button or checkbox | Label text or `[value="x"]` selector | — |
| `click` | Click an element | Button text, link text, or CSS selector | — |
| `fill` | Type into an input field | Input name, label text, or CSS selector | Text to type |
| `screenshot` | Capture current page (no interaction) | — | — |
| `wait` | Pause execution | — | — |
| `submit` | Submit the current form | Form selector (optional, defaults to first form) | — |

### Role select preamble

Most journeys start with these steps to establish session state:

| # | action | target | data | screenshot | wait |
|---|--------|--------|------|------------|------|
| 1 | goto | /v2/role-select | | | |
| 2 | select | `[value="TEAM"]` | | | |
| 3 | select | `[value="ROLE"]` | | | |
| 4 | click | Continue | | | |

---

## Journey: Caseworker queue processing

- id: caseworker-queue-processing
- role: caseworker
- team: enrolment
- description: Caseworker logs in, views their work queue on the dashboard, and navigates to an organisation to review tasks.

| # | action | target | data | screenshot | wait |
|---|--------|--------|------|------------|------|
| 1 | goto | /v2/role-select | | | |
| 2 | select | `[value="enrolment"]` | | | |
| 3 | select | `[value="caseworker"]` | | 01-role-select | |
| 4 | click | Continue | | | |
| 5 | screenshot | | | 02-dashboard | 1000 |
| 6 | click | Self-assign | | | |
| 7 | screenshot | | | 03-dashboard-after-assign | 1000 |
| 8 | click | `a[href*="organisation?orgId="]` | | | |
| 9 | screenshot | | | 04-organisation-view | 1000 |

---

## Journey: Caseworker organisation investigation

- id: caseworker-org-investigation
- role: caseworker
- team: compliance-schemes
- description: Compliance schemes caseworker opens an organisation page to review registration and approved person tasks, checking submission details.

| # | action | target | data | screenshot | wait |
|---|--------|--------|------|------------|------|
| 1 | goto | /v2/role-select | | | |
| 2 | select | `[value="compliance-schemes"]` | | | |
| 3 | select | `[value="caseworker"]` | | 01-role-select | |
| 4 | click | Continue | | | |
| 5 | screenshot | | | 02-dashboard | 1000 |
| 6 | click | Self-assign | | | |
| 7 | screenshot | | | 03-dashboard-after-assign | 1000 |
| 8 | click | `a[href*="organisation?orgId="]` | | | |
| 9 | screenshot | | | 04-organisation-view | 1000 |

---

## Journey: Caseworker approve with undo

- id: caseworker-approve-undo
- role: caseworker
- team: enrolment
- description: Caseworker self-assigns a task, navigates to organisation, approves a registration, sees the success banner with undo option, then undoes the approval.

| # | action | target | data | screenshot | wait |
|---|--------|--------|------|------------|------|
| 1 | goto | /v2/role-select | | | |
| 2 | select | `[value="enrolment"]` | | | |
| 3 | select | `[value="caseworker"]` | | | |
| 4 | click | Continue | | | |
| 5 | screenshot | | | 01-dashboard | 1000 |
| 6 | click | Self-assign | | | |
| 7 | click | `a[href*="organisation?orgId="]` | | | |
| 8 | screenshot | | | 02-organisation-before | 1000 |
| 9 | click | `a[href*="/approve?"]` | | | |
| 10 | screenshot | | | 03-approved-banner | 1000 |
| 11 | click | Undo | | | |
| 12 | screenshot | | | 04-undo-banner | 1000 |

---

## Journey: Team lead work distribution

- id: team-lead-distribution
- role: team-lead
- team: enrolment
- description: Team lead logs in, views the management overview with workload stats, and uses auto-distribute to allocate unassigned tasks to caseworkers.

| # | action | target | data | screenshot | wait |
|---|--------|--------|------|------------|------|
| 1 | goto | /v2/role-select | | | |
| 2 | select | `[value="enrolment"]` | | | |
| 3 | select | `[value="team-lead"]` | | 01-role-select | |
| 4 | click | Continue | | | |
| 5 | screenshot | | | 02-management-overview | 1000 |
| 6 | click | Distribute tasks | | | |
| 7 | screenshot | | | 03-distribute-review | 1000 |
| 8 | click | Confirm distribution | | | |
| 9 | screenshot | | | 04-distribution-confirmed | 1000 |
