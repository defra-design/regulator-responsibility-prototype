# Phase 24: Accept and cancel actions - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-24
**Phase:** 24-accept-and-cancel-actions
**Areas discussed:** Action triggers, Cancel flow, Resubmission handling, Notification display

---

## Action triggers

| Option | Description | Selected |
|--------|-------------|----------|
| Buttons on detail page | Green 'Accept' primary button + red 'Cancel submission' warning button below certificate summary, only when Pending | ✓ |
| Action links in summary list | Add 'Change' style action links to review status row | |
| You decide | Claude picks based on GOV.UK patterns | |

**User's choice:** Buttons on detail page (Recommended)

| Option | Description | Selected |
|--------|-------------|----------|
| Success banner on detail page | Redirect back to detail page with green notification banner | ✓ |
| Success banner on list page | Redirect to list page (completed tab) with banner | |
| Separate confirmation page | Dedicated 'What happens next' page | |

**User's choice:** Success banner on detail page (Recommended)

---

## Cancel flow

| Option | Description | Selected |
|--------|-------------|----------|
| Same flow for all cancellations | One cancel page regardless of prior status | ✓ |
| Different flows | Cancel-before lighter, cancel-after requires more justification | |
| You decide | Claude picks based on requirements | |

**User's choice:** Same flow for all cancellations (Recommended)

| Option | Description | Selected |
|--------|-------------|----------|
| Keep exploration reasons (5 options) | Packaging data resubmitted, Incorrect signer, Obligation changed, Duplicate, Other | |
| Simplify to fewer options | Data issue, Incorrect signer, Other | ✓ |
| You decide | Claude picks | |

**User's choice:** Simplify to fewer options

---

## Resubmission handling

| Option | Description | Selected |
|--------|-------------|----------|
| Same flow, status resets to Pending | No special distinction for resubmissions | |
| Visual indicator for resubmissions | Show 'Resubmitted' tag/badge so regulators know it's not first submission | ✓ |
| You decide | Claude picks | |

**User's choice:** Visual indicator for resubmissions

---

## Notification display

| Option | Description | Selected |
|--------|-------------|----------|
| Warning text on cancel page | govukWarningText before confirm button | ✓ |
| Inset text on cancel page | govukInsetText, less prominent | |
| Confirmation page after cancel | Show notification sent info on separate page | |

**User's choice:** Warning text on cancel page (Recommended)

---

## Claude's Discretion

- Session override data structure for resubmission tracking
- Button placement and styling on detail page
- Visual indicator design for resubmissions (tag text, colour)
- Whether to show action timestamp in detail summary list

## Deferred Ideas

None
