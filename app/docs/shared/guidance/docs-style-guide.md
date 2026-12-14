# Docs style guide: status pills

<!-- date: 2026-11-19 -->

<!-- description: When a doc uses a status pill, which label, which colour, and which section it belongs in. One set for every assessment, audit and refinement doc, and the /assessments pages. -->

One set of pills for every doc that rates something: assessments and their child pages (findings registers, side by sides, scenarios and gaps, requirements, accessibility), audits and refinement packs. The `/assessments` pages use the same set. Agreed with the user on 19 November 2026.

## When to use a pill

- **Use a pill for a status:** whether something is met, needs a decision, or is done.
- **Don't use a pill for anything else.** Severity, evidence strength, release scope, names and categories are plain text in their own column.
- **One pill per item.** The text carries the meaning; the colour only supports it.
- **Copies of the service's own statuses** (Pending, Accepted, Granted) keep the service's GOV.UK tag. They are not ratings.
- **Use these labels exactly,** in sentence case. A new status goes in this guide first, then on a page.

## Colours

| Colour | Class | Means |
|---|---|---|
| <strong class="status status--good">Green</strong> | `status status--good` | Met or done |
| <strong class="status status--bad">Red</strong> | `status status--bad` | Not met, or blocks build |
| <strong class="status status--warn">Orange</strong> | `status status--warn` | Needs a decision or a change |
| <strong class="status status--neutral">Grey</strong> | `status status--neutral` | Not now, or not checked |
| <strong class="status status--info">Blue</strong> | `status status--info` | Decided |

## Labels

| Pill | Use for | Section |
|---|---|---|
| <strong class="status status--good">Met</strong> | A requirement, need or scenario the prototype meets | Good to know |
| <strong class="status status--bad">Not met</strong> | Something the prototype doesn't do, and nobody has decided to leave out | To resolve, or Not blocking when its severity is medium or low |
| <strong class="status status--warn">Partial</strong> | A requirement met in some places and not others | To resolve |
| <strong class="status status--warn">Needs changing</strong> | The prototype does it, but loses something | To resolve |
| <strong class="status status--warn">Open question</strong> | A team decision is needed | To resolve, or Not blocking when its severity is medium or low |
| <strong class="status status--warn">Left out on purpose: confirm</strong> | Decided, but it leaves needs unmet: confirm it still stands | To resolve |
| <strong class="status status--neutral">Design exploration</strong> | A gap the team will explore as a design option | Not blocking |
| <strong class="status status--neutral">Future release</strong> | Comes after the first release, or later work not yet placed (user, 19 Nov 2026: Later and Future release "do the same") | Not blocking |
| <strong class="status status--neutral">No example data</strong> | The prototype has no record to show the case | Not blocking |
| <strong class="status status--neutral">Removed</strong> | No longer applies: the feature was removed | Good to know |
| <strong class="status status--neutral">Not applicable</strong> | A requirement struck out of the agreed set, so it is not checked (user, 14 Dec 2026) | Good to know |
| <strong class="status status--info">Changed on purpose</strong> | Different from today by a team decision | Good to know |
| <strong class="status status--info">Resolved</strong> | A finding the team has decided, with the decision | Good to know |

Severity (High, Medium, Low) is text in a Severity column. Only a high-severity scenario gap blocks build.

## Sections

Every assessment page lists its items in three sections, in this order:

1. **To resolve:** blocks build.
2. **Not blocking:** needs a decision, but not before build.
3. **Good to know:** met, decided or removed. The `/assessments` pages show these as a count, and the child page holds the list.

## Child pages: one table pattern

Every page that feeds `/assessments` has the same shape. Start a new one from `app/docs/_assessment-template.html`. The generators for side by sides and scenarios output the same shape.

1. **Count strip:** one pill per status present, with its count.
2. **To resolve**, then **Not blocking**, then **Good to know.** Each is a table: ID | Item | Status | Decide. Leave out the Decide column when no item has one, and leave out a section with nothing in it.
3. **Supporting detail:** everything else, as sections below.

Give each row `id="<the item's ID>"`, so `/assessments` links straight to it. A list of items is a table, never bullets.

## Roll-up pills on /assessments

These pills sum up a whole page or feature. They never go on an item.

| Pill | Means |
|---|---|
| <strong class="status status--good">Ready for build</strong> | The feature, one of its sections or one assessment: nothing to resolve, and no change since it was assessed. The feature is ready when both sections are (user, 20 Nov 2026: "Change Clear to Ready for build") |
| <strong class="status status--bad">Not ready</strong> | Anything is left to resolve, re-check or assess |
| <strong class="status status--bad">3 to resolve</strong> | The number of blocking items |
| <strong class="status status--warn">Re-check</strong> | The prototype changed after it was assessed |
| <strong class="status status--neutral">Not assessed</strong> | The check has never been run |
| <strong class="status status--bad">File missing</strong> | The registry lists a doc that isn't there |
