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

## Scenarios and states

All state combinations, tag colours, and conditional logic are documented in [SCENARIOS.md](SCENARIOS.md).

## Notation

Throughout these wireframes:

- `[TAG: text (colour)]` — a GOV.UK status tag
- `[IF condition]` — content only shown when the condition is true
- `[BUTTON: text]` — a clickable action button
- `[LINK: text]` — a hyperlink
- Fields marked **Dynamic** change based on the organisation's data
- "Certificate" is used for producers; "Statement" is used for compliance schemes — the tool switches language automatically
