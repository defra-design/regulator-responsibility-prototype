# Scenario documentation — edit guide

Scenario pages and per-page context cards help stakeholders understand what a v3 prototype journey covers. This guide explains how to edit the content without touching any code.

Inspired by the GDS post on [interactive design documentation for GOV.UK One Login](https://gds.blog.gov.uk/2025/04/01/creating-interactive-design-documentation-for-gov-uk-one-login/).

## What shows up where

Two surfaces are populated from the JSON:

1. **Scenario page** (interstitial, one per feature) — shown before a user enters a CoC journey. URL: `/v3/certificates-of-compliance/{feature}/scenario`.
2. **Context for this page card** — small card that appears above every page inside a journey.

A **"Hide scenario notes"** link in the phase banner at the top of every v3 page toggles both surfaces off (and back on). Default is on. Use "Hide" during usability testing with real users so the documentation overlay doesn't leak into the session.

## Where the files live

One JSON file per CoC feature folder. Each file is named `scenarios.json` and sits alongside the feature's `.njk` templates.

| Feature | File |
|---|---|
| main | `app/views/v3/certificates-of-compliance/main/scenarios.json` |
| allocation | `app/views/v3/certificates-of-compliance/allocation/scenarios.json` |
| dashboard | `app/views/v3/certificates-of-compliance/dashboard/scenarios.json` |
| notifications | `app/views/v3/certificates-of-compliance/notifications/scenarios.json` |
| historical-certificates | `app/views/v3/certificates-of-compliance/historical-certificates/scenarios.json` |

New files are created automatically the first time the server boots after a feature folder is added.

## File structure

Each file has two top-level sections: `journey` (shown on the scenario page) and `pages` (shown on per-page cards, keyed by filename without `.njk`).

```json
{
  "journey": {
    "title": "Reviewing certificates of compliance",
    "scenarios": [
      {
        "name": "Regulator reviews and accepts a certificate",
        "description": "A compliance officer opens an incoming CoC, reviews it and accepts it."
      }
    ],
    "userNeed": "Compliance officers need to review, accept or cancel certificates so they can confirm whether a producer met its obligations.",
    "inScope": [
      "Accept and cancel individual certificates",
      "Email notifications to producers"
    ],
    "outOfScope": [
      "Automated email triggers",
      "Public register integration"
    ],
    "additionalConsiderations": [
      "Reject and cancel are the same action — terminology still being validated."
    ],
    "continueHref": "/v3/certificates-of-compliance/main/certificates"
  },
  "pages": {
    "certificates": {
      "title": "Certificates list",
      "purpose": "The regulator sees incoming certificates of compliance grouped by status.",
      "requirements": [
        "Group certificates by status",
        "Allow filtering by compliance year"
      ]
    }
  }
}
```

## Field reference

### `journey` (shown on the scenario page)

| Field | Type | Shown as | Notes |
|---|---|---|---|
| `title` | string | `<h1>` on the scenario page | Keep short |
| `scenarios` | array of `{ name, description }` | "Scenarios covered" list | 2–4 recommended |
| `userNeed` | string | "User need" paragraph | Write as a plain statement, e.g. "Compliance officers need to…" — not as a user story ("As a compliance officer, I need to…") |
| `inScope` | array of strings | "What this covers" bullet list | — |
| `outOfScope` | array of strings | "What this does not cover" bullet list | — |
| `additionalConsiderations` | array of strings | "Additional considerations" bullet list | Use for open questions, constraints, TBC items |
| `continueHref` | string | The Continue button's link | Usually the first page of the journey |

Empty fields are hidden — you don't have to populate everything.

### `pages[*]` (shown on the per-page card)

Each key is the filename without `.njk`. E.g. `certificate-details.njk` → `"certificate-details"`.

| Field | Type | Shown as | Notes |
|---|---|---|---|
| `title` | string | `<h2>` on the card | The page name as you'd describe it |
| `purpose` | string | One-paragraph description | What the user is doing on this page |
| `requirements` | array of strings | "Requirements this page meets" bullet list | What needs must this page satisfy? |

If all three fields are empty, the card doesn't render — so blank stubs are invisible.

## Common tasks

### Update the copy on an existing scenario

1. Open the feature's `scenarios.json`.
2. Edit the relevant field(s).
3. Save.
4. Refresh the browser. No server restart needed — the JSON is re-read on every request.

### Add a context card to a new page

When someone creates a new `.njk` file in a feature folder, the scaffolder (which runs on server boot) adds a blank `pages` entry automatically. To fill it in:

1. Restart the server (or run `node scripts/scaffold-scenarios.js` manually).
2. Open the feature's `scenarios.json`.
3. Find the page key (filename without `.njk`) and fill in `title`, `purpose`, and `requirements`.
4. Save and refresh.

### Add documentation for a brand-new feature folder

1. Create the new folder under `app/views/v3/certificates-of-compliance/`.
2. Restart the server — the scaffolder creates a stub `scenarios.json`.
3. Fill in `journey.title`, `journey.continueHref`, and any scenarios you want to describe.

### Turn the overlay off for user testing

Click **"Hide scenario notes"** in the phase banner at the top of any v3 page. The setting persists for your session. Click **"Show scenario notes"** to bring it back.

## Orphan handling

If you delete a `.njk` file but leave its entry in `scenarios.json`, the scaffolder adds `"_status": "page-removed"` to that entry on the next server boot. The per-page card won't render for removed pages. Review and prune these entries manually when you're sure the content isn't coming back.

## Common mistakes

- **Trailing comma in JSON** — causes a parse error. The server logs a warning and the feature's scenarios disappear until you fix the syntax. Use an editor that shows JSON errors as you type.
- **Wrong page key** — the key must match the filename without `.njk`. `certificate-details.njk` → `"certificate-details"`, not `"certificate details"` or `"certificate_details"`.
- **Editing copy but not seeing it** — confirm you're editing the right feature's file. Each feature has its own `scenarios.json`.
- **Forgetting to set `continueHref`** — the Continue button on the scenario page won't work. Point it at the first page of the journey.
