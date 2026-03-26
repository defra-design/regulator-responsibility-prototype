# Scenarios and states

A cross-cutting reference for all the states, conditions, and scenarios the CoC review tool handles. Use this alongside the flow wireframes to understand when each element appears.

## State matrix

Every certificate exists in a combination of submission status, review status, and obligation status. This table shows all valid combinations and where they appear in the tool.

| Submission status | Review status | Obligation | Tab | What the regulator sees |
|---|---|---|---|---|
| Not submitted | — | Met or Not met | Not submitted | Monitoring view — contact info, PRN progress, no actions |
| Late | — | Met or Not met | Not submitted | Same as above but with orange "Late" tag (post-deadline) |
| Submitted | Pending | Met | Submitted | Green "Met" tag, accept/cancel buttons |
| Submitted | Pending | Not met | Submitted | Red "Not met · X%" tag, accept/cancel buttons |
| Submitted | Accepted | Met | Completed | Green "Accepted" outcome, cancel still available pre-deadline |
| Submitted | Accepted | Not met | Completed | Green "Accepted" but red "Not met" obligation — enforcement may follow |
| Submitted | Cancelled | Met or Not met | Completed | Red "Cancelled" outcome, cancellation reason card, email link |
| Submitted (resubmission) | Pending | Met or Not met | Submitted | Purple "Resubmission" tag + previous cancellation card |

## Tag colour reference

| Tag | Colour | CSS class | Used for |
|---|---|---|---|
| Complete | Green | `govuk-tag--green` | Task status — accepted certificates |
| Submitted | Green | `govuk-tag--green` | Submission status — certificate submitted |
| Met | Green | `govuk-tag--green` | Obligation status met |
| 100% | Green | `govuk-tag--green` | Obligations met percentage |
| 75–99% | Yellow | `govuk-tag--yellow` | Obligations nearly met |
| 1–74% | Orange | `govuk-tag--orange` | Significant obligation shortfall |
| Late | Orange | `govuk-tag--orange` | Post-deadline, not submitted |
| 0% | Red | `govuk-tag--red` | No PRNs/PERNs acquired |
| Not met | Red | `govuk-tag--red` | Obligation status not met |
| Not met · X% | Red | `govuk-tag--red` | Obligation status with percentage |
| Cancelled | Red | `govuk-tag--red` | Review outcome cancelled |
| Awaiting review | Grey | `govuk-tag--grey` | Task status — pending review |
| Not submitted | Grey | `govuk-tag--grey` | Submission status — not yet submitted |
| Resubmission | Purple | `govuk-tag--purple` | Resubmitted after cancellation |

## Conditional elements by screen

### Certificate list

| Element | Condition |
|---|---|
| Notification banner (deadline) | `deadlinePassed = true` |
| Resubmission tag (purple) | `resubmission = true` AND `reviewStatus = Pending` |
| "Late" status tag | `submissionStatus = Late` (post-deadline) |
| Export list (CSV) button | Table has data (any tab) |
| Search clear link | Search term is active |

### Certificate details

| Element | Condition |
|---|---|
| Success banner (green) | One-time, immediately after accepting |
| Cancellation banner (red) | One-time, immediately after cancelling |
| Cancellation reason card | `reviewStatus = Cancelled` AND `cancelReason` exists |
| Previous cancellation card | `resubmission = true` AND `previousCancellation` exists AND `reviewStatus = Pending` |
| Declaration section | Not shown in monitoring state (not yet submitted) |
| Task status row | Only shown for Pending (`Awaiting review`, grey) and Accepted (`Complete`, green) — hidden for monitoring and cancelled states |
| Declaration signed by field | Only shown for submitted certificates |
| Actioned by / Action date | Only shown after accept or cancel action |
| Accept button | `reviewStatus = Pending` AND not monitoring |
| Cancel submission button | (`reviewStatus = Pending` OR `reviewStatus = Accepted`) AND not monitoring AND `deadlinePassed = false` |
| Email preview link | `reviewStatus = Cancelled` |

### Cancel form

| Element | Condition |
|---|---|
| Cancel submission button (warning) | Always shown on this page |
| Entire page | Only accessible pre-deadline |

## Organisation type language

The tool switches language based on the organisation type:

| Organisation type | Document name | Example heading |
|---|---|---|
| Direct producer | "Certificate" / "certificate" | "Certificate of compliance 2026" |
| Compliance scheme | "Statement" / "statement" | "Statement of compliance 2026" |

This affects: page captions, confirmation headings, email subjects, button text ("Accept certificate" vs "Accept statement"), cancel form legend, and email body text.

## Obligation calculation

Obligation status is calculated from material data:

| Scenario | Obligation status | Obligation % | How calculated |
|---|---|---|---|
| All materials: acquired >= obligation | Met | 100% | Every material individually met |
| Any material: acquired < obligation | Not met | 0–99% | Sum of min(acquired, obligation) / total obligation |
| Edge case: aggregate looks >=100% but one material not met | Not met | Capped at 99% | Prevents misleading 100% when individual materials fail |

### Material data per certificate

Each certificate has up to 6 materials:

| Material | Data fields |
|---|---|
| Aluminium | Obligation tonnes, Acquired tonnes |
| Glass | Obligation tonnes, Acquired tonnes |
| Paper/Card | Obligation tonnes, Acquired tonnes |
| Plastic | Obligation tonnes, Acquired tonnes |
| Steel | Obligation tonnes, Acquired tonnes |
| Wood | Obligation tonnes, Acquired tonnes |

Not all organisations have all materials. The table only shows materials relevant to each organisation.

## Timeline and deadlines

| Date | Event | Tool impact |
|---|---|---|
| During compliance year | Organisations acquire PRNs/PERNs | "Not submitted" tab shows obligation % progress |
| 31 January (Y+1) | Submission deadline | "Not submitted" becomes "Late", notification banner appears |
| Post-deadline | Regulators review submissions | "Submitted" tab is the primary workspace |
| Post-deadline | Cancel button hidden | Cannot cancel submissions after deadline |
| Post-review | Completed submissions | "Completed" tab shows accepted/cancelled outcomes |

## Data export (CSV)

Each tab exports different columns matching its table view:

| Tab | CSV columns | Filename |
|---|---|---|
| Submitted | Organisation name, Organisation ID, Type, Obligation, Submission date | awaiting-review-coc-2026.csv |
| Not submitted | Organisation name, Organisation ID, Type, Status, Obligations met (%) | not-submitted-coc-2026.csv |
| Completed | Organisation name, Organisation ID, Type, Obligation, Outcome, Submission date | completed-coc-2026.csv |

Exports respect the active search filter and tab-specific sort order.
