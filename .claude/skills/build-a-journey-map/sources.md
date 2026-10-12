# Grounding index

What each source can legitimately support, and what it cannot. Verify the
section exists before citing it — a citation that doesn't resolve is worse than
no citation.

## Tier 1 — primary research (the only valid grounding for pain points)

| Doc | Path | What it grounds |
|---|---|---|
| Regulator user needs | `/docs/caseworking/research/regulator-user-needs` | The central user needs log, grouped by activity, with stable IDs (`MON` monitoring and auto-flagging, `CWM` casework management, `INV` active investigation and comparison, `ENG` engagement and contact, `AUD` audit inspection, `NFR` cross-cutting and non-functional; two-digit numbers such as `CWM-04`). Each need carries its pain point. Cite the ID on opportunities. |
| Grey IT feature gaps | `/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS` | Numbered gaps between RPD and what regulators built themselves — workflow/case management (1), historical data (4), re-submission audit trail (5), Companies House + FAME (7), investigation tooling (9). Cite by number and title. |
| Regulator teams research | `/docs/caseworking/reference/CW_REGULATOR_TEAMS` | Per-team set-up, size, remit and unique pain points. The starting point for any new team map — read this team's section first. |
| Atos user research | `/docs/certificates-of-compliance/research/atos_ur_doc` | NPWD/obligations process, certificates and statements, monitoring and contacting producers. Also has a 'Research gaps' section — the only doc that records its own limitations. |
| Data comparison evidence base | `/docs/caseworking/research/data-comparison-compliance-evidence-base` | Year-on-year and resubmission comparison need, impact and effort. |

## Tier 2 — guidance and regulations (grounds facts, deadlines, obligations)

Good for frontstage actions and stage timings. Never a source for a pain point.

| Doc | Path |
|---|---|
| GOV.UK guidance | `/docs/shared/guidance/gov-guidance` |
| pEPR guidance | `/docs/shared/guidance/PEPR_GUIDANCE` |
| EPR regulations | `/docs/shared/guidance/epr-regs` |
| PRN obligations | `/docs/shared/guidance/PRN_OBLIGATIONS` |
| pEPR submission timeline | `/docs/shared/reference/pepr-submission-timeline` |
| Spreadsheet landscape analysis | `/docs/caseworking/compliance-checks/spreadsheet-landscape-analysis` — 28 real regulator spreadsheets, 74 checks; grounds what teams actually check |
| Regulator checklists | `/docs/caseworking/compliance-checks/regulator-checklist-direct-registrants` — real EA working checklists |

## Tier 3 — product and analysis (opportunities only)

**Never cite these for a pain point.** They are opinion layers built on tier 1 —
citing them for a pain launders an inference into an apparent finding.

| Doc | Path |
|---|---|
| Compliance checking opportunities | `/docs/caseworking/product/compliance-checking-opportunities` |
| Capability build approach | `/docs/caseworking/product/capability-build-approach` |
| Direct registrants kickoff | `/docs/caseworking/product/direct-registrants-kickoff` |
| Problem statements | `/docs/caseworking/archive/problem-statement-*` |

## Existing maps

Eight live at `/docs/caseworking/flows/`. Read the closest before starting.

**All eight are generated from `_models.json`. Never edit the HTML.**

```bash
node scripts/generate-journey-maps.js \
  app/docs/caseworking/flows/_models.json \
  app/docs/caseworking/flows/
```

- **direct-registration** — 11 stages, 3 phase bands, cross-cutting bands, 76
  items. The richest map. Carries no evidence framing at all: no rating, no
  scope line, no gaps. Every framing block is optional for this reason.
- **audit**, **civil-sanctions**, **compliance**, **data-risk-profiling**,
  **enrolments**, **it-support**, **schemes** — 5–6 stages each, evidence rating
  + gap lane + gaps section, all rated **Evidence: partial**. No phase bands:
  each covers a single process.

All eight share `app/assets/javascripts/journey-map.js` (header pinning, Copy to
Mural). `reference-markup.html` in the skill folder is an annotated read of the
emitted markup — for understanding only, never to hand-build from.

### `_models.json` shape

An array, one entry per team:

```jsonc
{
  "key": "audit",              // -> <key>-journey-map.html
  "name": "Audit team",        // -> title, Backstage sub-label
  "evidenceLevel": "partial",  // metadata; the tag comes from model.evidenceLevel
  "stages": 6, "gaps": 8,      // metadata counts only — the generator ignores them
  "model": { … }
}
```

`model` holds `team`, `frontstageActor`, `stages[]`,
`crossCutting{painPoints,opportunities}`, `gaps[]`, `sources[{label,path}]`,
plus the optional framing fields (see SKILL.md — `evidenceLevel`, `scope`,
`evidenceSummary`, `companionMap`, `phases`, `emptyText`, `backstageActor`,
`title`, `metaDescription`, `artifactDate`).

Each stage has `name`, `timing`, `summary`, and `frontstage` / `backstage` /
`painPoints` / `opportunities` / `gaps` arrays.

An item is `{text, source, sourceLabel, sourceSection, provenance, userNeedIds}`:

| Field | Renders as |
|---|---|
| `source` + `sourceLabel` + `sourceSection` | the `jm-src` link — `<label> — '<section>'` |
| `sourceSectionQuoted: false` | drops the quotes around the section — only for the two odd tails on the DR map (`— introduction`, and `— 'Recycling obligation' lane` where the quotes sit inside). Don't use it for new items; quote the section. |
| `provenance: "inferred"` | yellow **Inferred** tag |
| `provenance: "claude"` | purple **Identified by Claude** tag |
| `provenance: "grounded"` | nothing — the source link is the provenance |
| `userNeedIds: ["MON-04", …]` | grey user-need tags |

Live counts bear out the grounding rules: every `painPoints` item is `grounded`
(58 of 58 — never `inferred`), every `gaps` item is `claude`, and `inferred` only
appears on frontstage, backstage and opportunities. **Keep it that way.**

Optional `phases: [{label, span}]` on `model` turns on phase bands; spans must
total the stage count or the generator throws.

## Domain facts worth having straight

The pEPR cycle spans three years — get this wrong and the stage timings are wrong:

- **Y−1 (data year)** — producer collects and reports packaging data.
  H1 due 1 Oct (Y−1); H2 due ~1 Apr (Y).
- **Y (compliance year)** — obligations calculated from full Y−1 data, only
  after both H1 and H2 are accepted (~May). Producer acquires PRNs/PERNs.
- **Y+1 (certification)** — CoC due 31 Jan certifying whether Y obligations were
  met (Reg 41(2)).

Large producers register by 1 Oct and report twice a year; small producers
register and report once by 1 April, with no H2 and no certificate.

Scheme **members** do nothing in-system — the scheme **operator** does it all.
Only **direct producers** manage their own data. A map of a team that deals with
direct registrants has a producer frontstage; a schemes map does not.
