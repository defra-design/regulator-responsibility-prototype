# WCE user journeys

Builds the user-journey file that the Waste and Circular Economy service mapping
tool (`wce-service-map-<date>.html`, kept by Jackie Brownlee) imports, from the
prototype's own flow models. Nothing is hand-captured: each journey names a
scenario in a `.flow.json` and the exporter drives the prototype, or copies the
committed live-service screenshots, with the userflow-diagram skill's capture
script.

```
node scripts/wce-journeys/export.js                  # every journey in journeys.json
node scripts/wce-journeys/export.js --only rpd-review-a-registration
node scripts/wce-journeys/export.js --out ~/Downloads/wce-journeys --format png
```

Output: `exports/wce-journeys/<slug>.json` (one journey each) and
`exports/wce-journeys/wce-user-journeys-<date>.json` (all of them). Send the
bundle to Jackie; the tool merges journeys by id, and ids are derived from the
slug, so a re-export replaces a journey rather than adding a second copy.

## Files

- `journeys.json` — the manifest. Per journey: `slug`, `name`, `view` and
  `scenario` (and `group` when the scenario name repeats) in the flow model, and
  the `steps`. A step with `screen` takes that flow step's screenshot; a step
  with `image` takes a PNG kept in the project, scaled to 1280px wide (used
  for the live sign-in screen, which the flow models never captured); a step
  with neither is narrative only. A journey covers every outcome of its
  process (granted, queried, refused): the shared steps come first, then each
  outcome's steps in turn. A step whose screen belongs to another scenario
  names that `scenario` (and `group`), and `outcome` labels which outcome the
  step belongs to; the prototype's page shows the label as a tag, the tool
  ignores it. `offSystem: true` marks work done outside the
  service (the workload tracker, checklists, Companies House, email); the
  prototype's page tags those steps, the tool ignores the flag. `actor` on a
  journey names who does its steps ("Sarah, caseworker"); a step someone else
  does (the system, the producer) names its own, and the prototype's page draws
  a Who band from them. `follows` names the slug of the journey this one picks
  up from (the review journeys follow the team leader's allocation journey);
  the page links the two. The tool ignores both. `source` names
  the research the step comes from and is not exported.
- `app/data/wce-touchpoints.json` — the tool's touchpoint catalogue (id, name, step, stage)
  and its service team and initiative lists, extracted from the HTML. Every
  step's `touchpointId` must be in it, or the tool drops the step silently.
  Re-extract when Jackie shares a new version of the tool.
- `export.js` — the exporter. It also writes the bundle to `app/data/wce-user-journeys.json`, which the prototype lists and serves for download at `/user-journeys`.

## Limits

The tool refuses a file over 50MB and the main journey file is already about
40MB, so images are 1x, cropped to `maxHeight` CSS px and JPEG by default.
The 8 regulator journeys come to about 5.5MB.
