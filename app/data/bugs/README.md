# Bugs

Bugs raised from reviewing production against the prototype. One JSON file per
bug, shown at `/bugs` (newest first) and `/bugs/<slug>`. The prototype is the
reference for every fix.

| Field | Notes |
|---|---|
| `slug` | Matches the filename. |
| `title` | What is wrong, in a few words. |
| `area` | The part of the service, e.g. "Certificates of compliance". |
| `page` | The page it is on. |
| `raised` | `YYYY-MM-DD`. |
| `summary` | One or two sentences: what is wrong and what it should do. |
| `issue` | Markdown. What production does now, quoting its wording. |
| `production` | `{ url, image, alt }`: where it is wrong and a cropped screenshot. |
| `prototype` | `{ url, image, alt }`: the same place in the prototype, the reference for the fix. |
| `fix` | Markdown. Exactly what to change, quoting the new wording, then any rules as bullets. |

Screenshots go in `app/assets/images/bugs/<slug>/` as `production.png` and
`prototype.png`, cropped to the same area so they line up side by side.
