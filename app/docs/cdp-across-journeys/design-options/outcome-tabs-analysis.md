# Splitting Completed by outcome: analysis

<!-- date: 2026-11-13 -->

<!-- description: Why the certificates Cancelled tab should not change the tab pattern, and why chasing re-submissions is the same job on every list. -->

## TL;DR

- <span class="app-doc-mark app-doc-mark--good" aria-hidden="true">✓</span><span class="govuk-visually-hidden">Positive:</span> Keep one tab pattern on every list: tabs by who holds the work, with all decided work in Completed.
- <span class="app-doc-mark app-doc-mark--bad" aria-hidden="true">✗</span><span class="govuk-visually-hidden">Negative:</span> Don't change the pattern for certificates alone.
- <span class="app-doc-mark app-doc-mark--good" aria-hidden="true">✓</span><span class="govuk-visually-hidden">Positive:</span> Chasing a cancelled certificate is the same job as chasing a refused or rejected registration or packaging submission: see what was turned down, then see whether the producer came back. Meet that need the same way on every list.

## The option

On the certificates list, behind a flag ([change record](/changes/v4-cancelled-tab-design-option)):

- Completed splits into Accepted and Cancelled.
- The Cancelled tab shows when and why each certificate was cancelled, who cancelled it, and the re-submission status.
- Assigned to me and Assigned to team merge into one Assigned tab, so the tabs still fit on one line.

## Today's pattern

All four lists (registration, packaging data, approved people and certificates) have the same tabs.

| Tab | Holds |
|---|---|
| Unassigned | Open work nobody holds |
| Assigned to me | Open work I hold |
| Assigned to team | Open work someone else holds |
| Completed | Decided work, each row tagged with its status |

- <span class="app-doc-mark app-doc-mark--good" aria-hidden="true">✓</span><span class="govuk-visually-hidden">Positive:</span> Someone moving between lists finds the same tabs on each.
- <span class="app-doc-mark app-doc-mark--good" aria-hidden="true">✓</span><span class="govuk-visually-hidden">Positive:</span> Allocation is built on these tabs.

## Issues

### Certificates

- <span class="app-doc-mark app-doc-mark--good" aria-hidden="true">✓</span><span class="govuk-visually-hidden">Positive:</span> It splits cleanly, because there are only two outcomes: Accepted and Cancelled.
- <span class="app-doc-mark app-doc-mark--bad" aria-hidden="true">✗</span><span class="govuk-visually-hidden">Negative:</span> But certificates would become the only list with different tabs.
- <span class="app-doc-mark app-doc-mark--bad" aria-hidden="true">✗</span><span class="govuk-visually-hidden">Negative:</span> It only fits because the Assigned tabs merge, which is a second change that comes with the first.

### Registration

- <span class="app-doc-mark app-doc-mark--bad" aria-hidden="true">✗</span><span class="govuk-visually-hidden">Negative:</span> **Too many tabs.** Originals end Granted, Refused or Cancelled. Re-submissions end Accepted or Rejected. That makes 5 to 7 tabs ([status changes](/docs/cdp-across-journeys/flows/case-status-changes#registration)).
- <span class="app-doc-mark app-doc-mark--bad" aria-hidden="true">✗</span><span class="govuk-visually-hidden">Negative:</span> **Two vocabularies.** Either both sets of words sit side by side in the tabs, or re-submissions are filed under the original's outcome.
- <span class="app-doc-mark app-doc-mark--bad" aria-hidden="true">✗</span><span class="govuk-visually-hidden">Negative:</span> **Queried has no tab.** It is open work, not an outcome, so it stays in the assigned tabs. People may look for it among the outcome tabs.
- <span class="app-doc-mark app-doc-mark--bad" aria-hidden="true">✗</span><span class="govuk-visually-hidden">Negative:</span> **Tabs read as the producer's current state, but they show one submission's outcome.** A rejected re-submission leaves the granted original as the current record. So a registered producer would appear under Refused or Rejected.
- <span class="app-doc-mark app-doc-mark--bad" aria-hidden="true">✗</span><span class="govuk-visually-hidden">Negative:</span> **One producer's submissions spread across several tabs.**

### Packaging data

- <span class="app-doc-mark app-doc-mark--bad" aria-hidden="true">✗</span><span class="govuk-visually-hidden">Negative:</span> **No Cancelled outcome.** Packaging data is accepted, queried or rejected, never cancelled. A Cancelled tab would have nothing in it.
- <span class="app-doc-mark app-doc-mark--bad" aria-hidden="true">✗</span><span class="govuk-visually-hidden">Negative:</span> **Little to split.** Nearly all decided work is Accepted: 327 of 345 rows in the prototype's data.
- <span class="app-doc-mark app-doc-mark--bad" aria-hidden="true">✗</span><span class="govuk-visually-hidden">Negative:</span> **Queried means two things.** A query still waiting is open work. A query answered by a re-submission is done.

### Approved people

- <span class="app-doc-mark app-doc-mark--good" aria-hidden="true">✓</span><span class="govuk-visually-hidden">Positive:</span> Only Accepted and Rejected, so it would split cleanly.
- <span class="app-doc-mark app-doc-mark--bad" aria-hidden="true">✗</span><span class="govuk-visually-hidden">Negative:</span> It would then differ from registration and packaging data.

## Chasing is the same on every list

| List | Decision | What the regulator waits for |
|---|---|---|
| Certificates | Cancelled | A new submission |
| Registration | Refused original, or rejected re-submission | A re-submission |
| Packaging data | Rejected, with a re-submission required | A re-submission |
| Packaging data | Queried | A re-submission that answers the query |

The question is the same each time: what did we turn down, and has the producer come back? A Cancelled tab answers it on one list only.

Registration already answers it inside Completed, with a Re-submission status column.

## Approach

- <span class="app-doc-mark app-doc-mark--good" aria-hidden="true">✓</span><span class="govuk-visually-hidden">Positive:</span> Keep tabs by who holds the work on every list.
- <span class="app-doc-mark app-doc-mark--good" aria-hidden="true">✓</span><span class="govuk-visually-hidden">Positive:</span> Show what was decided, and whether the producer came back, inside Completed, the same way on every list. Start from registration's Re-submission status column.
- <span class="app-doc-mark app-doc-mark--good" aria-hidden="true">✓</span><span class="govuk-visually-hidden">Positive:</span> Take finding work by status, such as all rejected or all queried, to the [list filters design options](/docs/cdp-across-journeys/design-options/list-filters).
- <span class="app-doc-mark app-doc-mark--good" aria-hidden="true">✓</span><span class="govuk-visually-hidden">Positive:</span> Judge the merged Assigned tab on its own merits, separately from this.
- <span class="app-doc-mark app-doc-mark--bad" aria-hidden="true">✗</span><span class="govuk-visually-hidden">Negative:</span> Don't take the certificates Cancelled tab forward as its own pattern.

## Open questions

- Does the cancelled certificate view need anything Completed can't show, such as who cancelled it and why?
- Should the list show whether a rejected packaging submission needs a re-submission, or only its details page?
- Has research confirmed the need for a view of cancelled certificates? Today it is an assumption (brief `2026-11-09-v4-csoc-cancelled-submissions`).

## Sources

- [Change record: Cancelled tab as a design option](/changes/v4-cancelled-tab-design-option)
- [Status changes by case type](/docs/cdp-across-journeys/flows/case-status-changes)
- [How we display re-submissions](/docs/cdp-across-journeys/design-options/resubmissions-display)
- [Compact list filters](/docs/cdp-across-journeys/design-options/list-filters)
- [RPD regulator pain points](/docs/cdp-across-journeys/research/rpd-regulators-pain-points): #9 asks for a Queried filter, not a tab.
- Team view, 13 Nov 2026: chasing a cancellation is the same principle as chasing a rejected submission.
- Prototype data, 13 Nov 2026: Environment Agency packaging data, Completed tab.
