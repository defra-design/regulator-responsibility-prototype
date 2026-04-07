# MVP CoC review tool — wireframes

Low-fidelity wireframes for the certificate and statement of compliance review tool. Designed to help stakeholders understand what the tool does, what data appears on each screen, and what scenarios regulators need to handle.

## What this tool does

Regulator staff use this tool to review, accept, or cancel certificates and statements of compliance submitted by producers and compliance schemes. It also lets them monitor organisations that have not yet submitted and export data for offline use.

## User groups

- **Information management staff** — review and action submissions
- **Compliance officers** — monitor obligation status and chase late submissions
- **Data analysts** — export lists for reporting

## User flows

| Flow | Description | Document |
|---|---|---|
| Review and accept | Review a submitted certificate and accept it | [FLOW-review-accept.md](FLOW-review-accept.md) |
| Review and cancel | Cancel a submission and notify the organisation | [FLOW-review-cancel.md](FLOW-review-cancel.md) |
| Monitor not submitted | Track organisations that haven't submitted yet | [FLOW-monitor.md](FLOW-monitor.md) |
| Post-deadline: accept | Accept remaining submissions after deadline (cancel hidden) | [FLOW-post-deadline.md](FLOW-post-deadline.md) |
| Post-deadline: enforcement | Export non-submissions and share with enforcement team | [FLOW-enforcement.md](FLOW-enforcement.md) |

## Scenarios and states

All state combinations, tag colours, and conditional logic are documented in [SCENARIOS.md](SCENARIOS.md).

## Comms exploration

Email templates exploring automated and targeted communications sent to producers and compliance schemes during the compliance cycle. These are GOV.UK Notify-style emails triggered by system events or regulator action.

| Email | Trigger | Template |
|---|---|---|
| PRN purchase reminder | Bulk — time-based, sent at intervals before deadline | [email-reminder-prn-purchase](../email-reminder-prn-purchase) |
| Obligation met, not submitted | Auto — system detects obligations met but no CoC submitted | [email-obligation-met-not-submitted](../email-obligation-met-not-submitted) |
| PRNs purchased but not accepted | Targeted — PRNs/PERNs acquired but not yet accepted by user | [email-prns-not-accepted](../email-prns-not-accepted) |
| Nearly met obligations near deadline | Targeted — close to meeting obligations, deadline approaching | [email-nearly-met-deadline](../email-nearly-met-deadline) |

Existing action-triggered emails:

| Email | Trigger | Template |
|---|---|---|
| Submission cancelled | Regulator cancels a submission | [email-cancelled](../email-cancelled) |
| Submission accepted | Regulator accepts a submission | [email-accepted](../email-accepted) |

## Notation

Throughout these wireframes:

- `[TAG: text (colour)]` — a GOV.UK status tag
- `[IF condition]` — content only shown when the condition is true
- `[BUTTON: text]` — a clickable action button
- `[LINK: text]` — a hyperlink
- Fields marked **Dynamic** change based on the organisation's data
- "Certificate" is used for producers; "Statement" is used for compliance schemes — the tool switches language automatically
