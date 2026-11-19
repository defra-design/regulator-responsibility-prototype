---
title: Generated registration and packaging data files
status: done
started: 2026-11-19
area: shared data (app/data, app/lib, scripts); v4 file download links; v3 compare data POC; v3 submission files viewer
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Generated registration and packaging data files

## 1. Context and goal

- **Problem and trigger:** The prototype has 9 example submission files (`app/assets/submission-files/README.md`). Every producer's download link serves the same example file for its type (`app/routes/v4/cdp-migration.js:1694-1695`), so no producer has its own registration or packaging data, there is nothing to compare across years, and compliance checks have nothing to find. Trigger (user, 19 Nov 2026): create a workflow that makes registration and packaging data files for every producer, so data comparison and compliance checks can be shown working in future.
- **Who:** Regulator caseworkers who check registration and packaging data submissions (direct registrants and schemes teams), in v4 registration and packaging data and the v3 compare data POC. No new page; existing pages get real per-producer data.
- **User needs:** INV-04 (see what a producer submitted for previous years), INV-01 (select and compare specific data sets), MON-01 (be shown irregularities in submitted data). The data supports them; this brief does not meet them on its own.
- **Evidence:**
  - Example files and their GOV.UK source: `app/assets/submission-files/README.md`.
  - What regulators check: `/docs/caseworking/compliance-checks/regulator-checklist-direct-registrants` (large: 29 registration checks, 30 POM H1 checks, POM H2) and `/docs/caseworking/compliance-checks/checklist-cross-analysis` (small: 13 checks).
  - Variance figures in the evidence: EA small checklist q11 "more that 20% difference" (checklist-cross-analysis); EA Power BI audit risk scoring, weight change >50% and household drop >25% (`/docs/caseworking/archive/spreadsheet-landscape-analysis`). The user asked for examples over 25% (19 Nov 2026).
  - Submission timing and file make-up: gov.uk dates recorded in `/docs/caseworking/reference/pepr-submission-timeline`.
  - Related open briefs that would use this data: `2026-11-16-compare-previous-submissions.md`, `2026-11-16-compliance-checks.md`, `2026-11-19-historical-data.md`.
- **Outcomes:** A designer can open any producer and get that producer's own registration and packaging data for each year, with at least one deviation a compliance check or year-on-year comparison would find.
- **Done looks like:** For every producer in `app/data/submissions.json` (483 distinct orgIds: large producers, small producers, compliance schemes, counted on producer type labels, top-level records), one command produces a registration file and packaging data file(s) for each relevant year from 2024, in the columns of the example files, including re-submissions. A check script proves every producer has files for every year, every file matches the example headers and codes, and every producer has at least one planted deviation, some over 25% year on year.
- **In scope:**
  - A repeatable generator ("workflow") for registration (organisation details) and packaging data files.
  - Large producers, small producers and compliance schemes. A compliance scheme has one file with many members inside.
  - Each relevant year from 2024.
  - Re-submissions.
  - Small and large deviations per producer, taken from the regulators' checks. Previous years stay fairly similar; some vary by more than 25%.
  - Integration with the existing data models, so it is simple and scalable.
  - v4 registration and packaging data file download links give that producer's own file (user, 19 Nov 2026).
  - The v3 compare data POC reads the new data, so every producer can be compared, not only the 78 in `data-comparison-poc.json` (user, 19 Nov 2026).
  - The v3 submission files viewer can open a producer's files (user, 19 Nov 2026).
  - Previous submissions rows for every producer, with past years and re-submissions, shown in the existing lists (user, 19 Nov 2026).
- **Out of scope:**
  - New pages, and new check or auto-flag displays: they belong to the compare previous submissions and compliance checks briefs. This brief changes the data existing pages read.
  - Brand and partner files: not asked for. **Assumption.**
  - Changing statuses, decisions or allocation of existing submissions: the generator adds data, it does not change casework state. **Assumption.**
- **Constraints:**
  - File columns and codes follow the example files and the GOV.UK file specification. Nothing a real upload could not hold.
  - Never renumber `orgId`. Every `refNumber` is unique per submission; scheme size submissions are `<base>-L` / `<base>-S`.
  - Registration is one submission with three parts: organisation details, first packaging data, fee. Large: H1 with registration (1 October), H2 standalone (1 April). Small: one annual file (1 April). A scheme registers twice, once for large and once for small members.
  - Re-submissions: registration follows a Granted or Refused original with Pending, Queried, Accepted, Rejected. Each submission is its own row.
  - A scheme member submits nothing itself; it appears only inside its scheme's file.
  - v3 rows come from `app/lib/data/`; v3 and v4 share data. `npm test` and `npm run snapshot` before and after.
  - Deterministic output (seeded), as `scripts/generate-data-comparison-poc.js` does, so re-runs do not churn the repo.
- **Data:**
  - Producers: `app/data/submissions.json`, 538 top-level records; 483 distinct producer orgIds (organisations.json: 430 large, 29 small, 24 schemes).
  - Existing history: `app/data/previous-submissions.json`, 261 rows for 102 organisations, 2023 and 2024 periods, each naming a `packagingDataFile` that does not exist on disk.
  - Existing comparison data: `app/data/data-comparison-poc.json`, 78 producers, generated; read only by `app/lib/data-comparison-engine.js`.
  - Existing re-submissions: 7 records with `resubmissions`, 5 marked `isResubmission`.
  - Scheme members: not in `submissions.json`. Members come from the public register CSV (`app/assets/Public_Register_Producers_23_March_2026.csv`, "Name of compliance scheme" column), capped at about 20 to 40 per scheme file (user, 19 Nov 2026).
  - File loader: `app/lib/submission-files.js`.
- **Decisions already made:**
  - Files hold kilograms, as the GOV.UK example files do. Pages and comparisons show tonnes (user, 19 Nov 2026; tonnes on pages from 15 Jun 2026).
  - History rows are added for every producer, not only the 102 that have them today (user, 19 Nov 2026).
  - Year-on-year flag ±20%, red at ±50%, 10 tonne floor, configurable (data comparison POC, Jun 2026).
  - "From 2024" means registration year 2024 onward. The 2024 registration carries 2023 packaging data, in the older file format (user, 19 Nov 2026).
  - Files are built on request from one seeded generator, not stored in the repo (user, 19 Nov 2026).
  - The generator replaces v4's made-up history. `previous-submissions.json` stays as it is for the older v2 and v3 pages (user, 19 Nov 2026).
  - The 2023 and 2024 file shapes follow the GOV.UK file specification, read during the build and shown to the user before generating (user, 19 Nov 2026).
- **Assumptions:**
  - "Workflow" means a script run with one command, not a manual process.
  - Deviations are planted across the bands (under 20%, 20–25%, over 25%, over 50%) so they show whichever threshold a later design picks.

**Clarity:** (round 1, 19 Nov 2026)

```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓ (round 2: years, history source and storage decided)
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

From the `business-analyst` agent, 19 Nov 2026. **Complexity: High.** Three producer types (plus scheme `-L`/`-S` twins), two packaging file specifications, four re-submission statuses and three consumers. Most of the risk is not the CSV columns: three existing history sources and three reference formats must agree, and the comparison data is built on different rules from the files (units, periods, years).

### 2a. Structure the data must cover

| # | Scenario | Expected | Source |
|---|---|---|---|
| ST1 | Large producer, one data year | Registration file (`organisation_size` L) plus packaging H1 and H2 files. H1 travels with the registration (1 October); H2 stands alone (1 April). | `regulator-checklist-direct-registrants.html` overview; `pepr-submission-timeline.html:277` |
| ST2 | Small producer | Registration file (size S, turnover 1.0–1.99 as a number in £m, tonnage 25–50) plus one annual packaging file `YYYY-P0`, due 1 April. No H1 or H2. | `sample-registration-small-producer.csv`; `example-2025-small-producer.csv`; `app/lib/v4/submission-history.js:91-95` |
| ST3 | Compliance scheme, one file, many members | One packaging file per period. Rows carry each member's own `organisation_id` (**Assumption**: the 2025 scheme example repeats one id, so check the GOV.UK specification). 20–40 members from the public register. Members never appear as their own submissions. | Section 1 Data; team decision (members never submit) |
| ST4 | Scheme registers twice | The `-L` and `-S` submissions each get their own registration file and packaging file, holding only members of that size. The ref suffix and `organisation_size` agree. | Team decision; `submissions.json:97` |
| ST5 | Registration year Y uses Y−1 data | Registration Y carries H1 of Y−1 (large) or annual Y−1 data (small). A 2026 registration is `R25EP…`. | `CLAUDE-REFERENCE.md` Domain rules; `submission-history.js:49-51` |
| ST6 | Two packaging file specifications | 2024 data may need the older specification; the only older example, `example-2023-2024.csv`, holds only `2023-P3` rows. 2025 data uses `H1`/`H2`/`P0`. Same header in both. | `example-2023-2024.csv`; `example-2025-*.csv` |
| ST7 | Registration re-submission | Only after a Granted or Refused original. Its own file, dated later, status Pending, Queried, Accepted or Rejected, ref `<original>-R1`. The original file is untouched. Never "Updated". | `CLAUDE.md` domain rules; `app/lib/data/registrations.js:70,100` |
| ST8 | v4 packaging query and re-submission | A Queried original answered by a re-submission file; chains of 2–3 where the newest supersedes. The query reason and the file's change agree. | `app/lib/v4/packaging-submissions.js:29-52` |
| ST9 | Producer changes size between years | L one year, S the next (or the reverse). The file shape changes that year. A comparison does not treat a missing H1 or H2 as zero. | User, 19 Nov 2026 (variety of scenarios); `data-comparison-engine.js:23-26` |
| ST10 | New registrant, no history | Files only from its first registration. No earlier files or history rows. Year on year offers nothing, not a zero-based difference. | `data-comparison-engine.js:311-323` |
| ST11 | Cancelled original | Files up to cancellation, none after. Cancelled is registration only. Earlier packaging rows stay. | `CLAUDE-REFERENCE.md` Domain rules; `packaging-submissions.js:14-16` |
| ST12 | Holding company with subsidiaries | Registration: one `HCY` row with blank `subsidiary_id`, `SUB` rows with ids, `GR` registration type. Packaging rows per `subsidiary_id`. | Checklist REG General information q9, q11, q12 |
| ST13 | Scheme members join or leave between years | The member list differs between years. Leavers have `leaver_code` and `leaver_date`; joiners a `joiner_date`. | Checklist REG Packaging functions q4; `spreadsheet-landscape-analysis.html` |
| ST14 | A year never submitted | No file. The UI shows "Not submitted" or "No data", never a zero file. | Team decision ("Not submitted" = no final submission) |
| ST15 | Years window | Registration year 2024 (2023 data) to the latest registration each producer has in `submissions.json`. v4 history shows fewer years than the 5 it makes up today. | User, 19 Nov 2026 |

### 2b. Deviations to plant

Small = under 20%, or one explainable field. Large = over 25%, or a rule broken outright. Checks are quoted from `regulator-checklist-direct-registrants.html`; "Small q" is its small producer section. Only what a real upload could hold: the live service already validates format.

| # | Check (verbatim, with reference) | Fields | Size |
|---|---|---|---|
| D1 | "Is the turnover figure over £2 million and in a numbers only format, to two decimal places? i.e. 2.00, not £2 million or 2000000.000" (REG Thresholds q2). A valid figure under 2 on a size L row. | `turnover`, `organisation_size` | Large |
| D2 | "Is the tonnage over 50 tonnes? If not, consider whether their seller data has been included. Check if seller function has been selected." (REG Thresholds q3) | `total_tonnage`, `packaging_activity_se` | Large |
| D3 | "Threshold check is total turnover above 1 million but below 2 million? And/Or Tonnage above 25T but below 50T?" (Small q7). A small producer over 50 tonnes or over 2. | `turnover`, `total_tonnage`, `organisation_size` | Large |
| D4 | "If reporting as a group have they all applied for the same size i.e all SP?" (Small q8) | `organisation_size`, `subsidiary_id` | Large |
| D5 | "If reporting as a holding company, are there subsidiaries listed in the general information file?" (REG General information q9; also q11, q12) | `organisation_sub_type_code`, `subsidiary_id`, `registration_type_code` | Large |
| D6 | "Does the company name reported in the csv file match what is listed on companies house?" (REG General information q1). Small: spacing and capitals. Large: a different name. | `organisation_name` | Both |
| D7 | "Does the registered office address match what is listed on companies house?" (q2); "Does postcode for the registered office address match?" (Small q3) | `registered_addr_postcode`, `registered_addr_line1` | Both |
| D8 | "Is the registered office address or principal place of business an English address?" (q3) | `home_nation_code`, `registered_addr_country` | Large |
| D9 | "Has a company's house number been reported and do the details match what is on companies house?" (q4); SIC code (q5); organisation type (q6) | `companies_house_number`, `main_activity_sic`, `organisation_type_code` | Large |
| D10 | "Have they provided a UK audit address?" (q8). **Assumption**: the upload accepts a non-UK country code. | `audit_addr_country` | Large |
| D11 | "Is the person submitting the data an Approved/Delegated person? Also check that the approved person/Delegated person they have listed in the org details file matches what is listed on RPD/Power BI" (Approved/Delegated person check q1). Compared with `persons` in `submissions.json`. | `approved_person_*`, `delegated_person_*` | Both |
| D12 | "If the producer has reported any household data have they ticked yes to the liable for disposal cost flag" (REG Packaging functions q3); "No small producer is liable for disposal costs" (Small q9) | `liable_for_disposal_costs_flag`, `packaging_type` | Large |
| D13 | "Has the producer selected online market place as an activity?" (q13). Declared, with no matching data. | `packaging_activity_om` | Small |
| D14 | "Has the producer included any joiner leaver codes?… If a sub is leaving, check the data file to make sure the sub has been taken off it" (Packaging functions q4) | `leaver_code`, `leaver_date`, `subsidiary_id` | Large |
| D15 | "Compare tonnage threshold reported in registration file against the Packaging reported in PoM file… If more that 20% difference with value in reg file query with the producer. Also if it's exactly the same you would need to query this." (Small q11). Within 20%, 20–25%, over 25%, and exactly equal. | `total_tonnage` against the sum of `packaging_material_weight` | Both |
| D16 | "Have tonnages been entered against all of the activities specified in the org details CSV?" (POM H1 Activities q1) | `packaging_activity`, `packaging_activity_*` | Large |
| D17 | "Does the highest weight correspond to the main activity noted in the general information?" (POM H1 Activities q2) | `packaging_activity`, `packaging_material_weight` | Large |
| D18 | "If the company has reported data under service provider, have they also included the tonnages in the reuseable primary/reusable non primary section" (Activities q3) | `packaging_activity`, `packaging_type` | Large |
| D19 | "Has the company reported any secondary or tertiary packaging? (it's unusual for a company not to handle any tertiary packaging)" (Activities q4); one material or one activity only (Packaging data q6) | `packaging_class`, `packaging_material` | Small |
| D20 | "Has the company reported any reusable packaging?…" (Activities q5) | `packaging_type`, `packaging_class` | Large |
| D21 | "They need to either do a RAM rating for all HH packaging or none at all" (Packaging data q1). Some rows rated, some blank. | `ram_rag_rating`, `packaging_type` | Large |
| D22 | "…below is a list of unlikely RAM reporting… Plastic (flex): GREEN, Wood: GREEN, Wood: AMBER, Other: GREEN, Other: AMBER." (Packaging data q2) | `ram_rag_rating`, `packaging_material` | Large |
| D23 | "If the producer has submitted data using the other subtype 'free text option'. Are all of these appropriate material types…?" (Packaging data q3). Material OT with subtype "HDPE". | `packaging_material`, `packaging_material_subtype` | Small |
| D24 | "Has the company declared any non-household primary or shipment packaging?" (Packaging data q2); self-managed consumer waste (Self-managed waste q3) | `packaging_type`, `packaging_class` | Small |
| D25 | "If the producer has reported any HH or NHH drinks containers have they included both number of units & weights?" (General data checks q1, q2) | `packaging_material_units`, `packaging_material_weight` | Large |
| D26 | "Check for decimal place errors OR rounding issues… It is uncommon to see data reported from one year to the next double or triple in volume, it's far more likely that that the operator has incorrectly entered their packaging handled data in kg." (General data checks q3). All-round weights, ×2, ×3, ×1000. | `packaging_material_weight` | Large |
| D27 | "Check that the same values haven't been entered per material type, packaging type or HH & NHH." (Review your packaging obligations q1, q2) | `packaging_material_weight` | Small |
| D28 | "Is the data submitted for Jan-Jun submission different to the data submitted for July-December? Compare last years submission to this years query if exactly the same or if significantly different" (POM H1 Packaging data q4) | `submission_period`, `packaging_material_weight` | Both |
| D29 | Year on year by material and in total: under 20%, 20–25%, over 25%, over 50%, a household drop over 25%, a material removed, a material added. | `packaging_material_weight` by material and type | All bands. `data-comparison-poc.json` thresholds; EA Power BI risk scoring in `spreadsheet-landscape-analysis.html` |
| D30 | The 10 tonne floor: a 40% move on 8 tonnes is not flagged; 100% on 20 tonnes is. | as D29 | Small |
| D31 | "If this is a resubmission of data compare what was previously submitted against the changes, have the changes been explianed and justified? Particularly important if amending HH to NHH" (POM H2 Packaging data q5) | `packaging_type`, `packaging_material_weight` | Large |
| D32 | "If the producer is a holding company or head organisation. Have all the subsidiaries… submitted data?" (POM H1 Packaging data q4) | `organisation_id`, `subsidiary_id` | Large |
| D33 | Scheme members: a duplicate member, a member in two schemes, a member removed with no reason, a member count that differs from registration. | `organisation_id`, `subsidiary_id`, `leaver_code` | Large. `spreadsheet-landscape-analysis.html`; `packaging-submissions.js:41` |

Not plantable in a file: payment and fee, brand and partner files (out of scope), audit history, website plausibility, and "Org ID matches enrolment" (needs a wrong orgId).

### 2c. The three consumers

| # | Scenario | Expected | Source |
|---|---|---|---|
| C1 | v4 already makes history for every producer | v4 does not read `previous-submissions.json`. It seeds 5 previous years per organisation as the page loads (`app/lib/v4/submission-history.js:16,74-82,142-150`). One source per year: generated rows replace the seeding, or the years double. | `submission-history.js`; `v4/VERSION.md`; user, 19 Nov 2026 |
| C2 | Real rows win | Generated years agree with the real current rows. Files hang off the real `refNumber`; no second current submission is invented. | `briefs/2026-11-12-organisation-view.md` S25 |
| C3 | `a21-previous-submissions` off | No history rows. Download links still give the producer's own file. | `v4/VERSION.md` |
| C4 | Tree rows (`?resubmissions=tree`) | Older years do not enter `withPreviousSubmissions`; they belong to the Submission history page. | `app/routes/v4/cdp-migration.js:248-277` |
| C5 | A record with no generated file | The link does not 404. The 49 non-producer rows (Companies House Company, Sole Trader) keep today's example file. **Assumption.** | `cdp-migration.js:1694-1695` |
| C6 | File name shown and file downloaded | The generated file name equals the name the page shows (`packagingFileName`). | `cdp-migration.js:955-991` |
| C7 | Existing re-submissions | The 5 `isResubmission` rows and 7 `resubmissions` arrays keep their refs and statuses, and each gets a file. | `submissions.json` |
| C8 | v4 packaging seeded cases | The 11 cases keep refs and statuses. Each re-submission file shows the stated change. | `packaging-submissions.js:29-52` |
| C9 | The 102 organisations in `previous-submissions.json` | Some keys (the `0000xx` range, including 000114) are not among the 483 producers. Not checked key by key. | `previous-submissions.json` |
| C10 | Existing history rows | They name files that do not exist and hold some statuses the domain rules do not allow. Left as they are: v4 stops needing them and v2 and v3 keep reading them. | `previous-submissions.json:6518-6571` |
| C11 | Hero 123456 and 000114 | Their planted findings stay as they are: the engine test and a change record depend on them. | `scripts/generate-data-comparison-poc.js:202-231`; `tests/lib/data-comparison-engine.test.js:26-43`; `app/data/changes/v4-organisation-view.json` |
| C12 | Engine input | The engine's maths does not change. Today's data is tonnes, turnover in £, 2021–2025; files are kilograms, turnover in £m, 2024 onward. One conversion layer. | `app/lib/data-comparison-engine.js:31-39,243,744` |
| C13 | Small producers in the engine | The engine prefers H2 and assumes halves. A small producer's annual file still resolves. Today's comparison data gives small producers H1 and H2, against ST2. | `data-comparison-engine.js:90-102,327-332` |
| C14 | Compare data button | Every producer gains it on the pages that show it today for 78 (v3 allocation lists and details, producer view, v4 organisation view). | `data-comparison-engine.js:86-88` |
| C15 | Comparison download links | Each side links to that producer's file for that period, not the two sample files. | `data-comparison-engine.js:751-771` |
| C16 | Submission files viewer | Its index stays the published example files. A producer's file opens by lookup, not by adding thousands of registry entries. | `app/lib/submission-files.js:34-117`; `app/routes/v3/submission-files.js:28-35` |
| C17 | v3 CDP migration Option 2 | Unchanged: it keeps the example files. | `CLAUDE.md` (v3 and v4 independent) |
| C18 | Unknown ref or orgId | The viewer falls back to its list. A download does not return a 500. | `app/routes/v3/submission-files.js` |

**Gotchas:**

- **Three reference formats.** Current rows `R25EP` + 10 digits; v4 seeded history `R<Y−1>EP` + a hash; existing history rows `R24EP` + orgId + 4 digits; comparison data `P21EP…`. Files are keyed by the real `refNumber`, with `-R1`, `-L` and `-S` suffixes untouched.
- **Member and direct producer overlap.** A public register member can share an orgId with a direct producer in `submissions.json`. Check for overlap before generating; a member never also submits.
- **Units.** Packaging weights: kilograms in files, tonnes on pages. Registration `total_tonnage` is tonnes. Registration `turnover` is a number in £m; the comparison data holds £. Convert in one place.
- **Small producer scale.** A small producer totals 25–50 tonnes, so a material-level change is often under the 10 tonne floor. Plant small producer deviations at total level.
- **Two count bases.** 483 is distinct producer orgIds on top-level records; 538 is top-level records; nested scheme size submissions are extra. The check script states its basis.
- **Hero and extras sit outside the 483.** 000114 is a Companies House Company; 552103 comes from `compliance-checking.json`. Keep both.
- **Nation.** D8 changes the file only. Never write it back to `submissions.json`; the regulator's pool does not move.
- **Y−1 labels.** Existing history pairs "Registration 2024" with January to June 2024 packaging, against the Y−1 rule.
- **Size.** Covering every producer made the comparison data about 10 MB before (`scripts/generate-data-comparison-poc.js:123-126`). Files are built on request, so nothing is stored.
- **Tests and snapshots.** `tests/lib/data-comparison-engine.test.js` pins 000114's years and findings. The snapshot will change on compare results, v4 details pages and every page that gains a Compare data button.
- **Assessments.** `v4-submission-history` in `app/docs/_assessments.json` goes stale if the seeding is replaced.
- **Determinism.** Today's comparison figures are seeded by list position. Seeding by orgId changes every existing figure. The hero and 000114 stay hand-set.

**Questions for the team:**

- Q1. Which file specification for 2023 and 2024 data? Answered: check GOV.UK during the build, follow it, show the user first (user, 19 Nov 2026).
- Q2. Does "from 2024" mean data year or registration year? Answered: registration year 2024 (user, 19 Nov 2026).
- Q3. One history source or two? Answered: the generator replaces v4's made-up history (user, 19 Nov 2026).
- Q4. Commit the files or build them on request? Answered: build on request (user, 19 Nov 2026).
- Q5. The EA Grey IT spreadsheets for this process have no tab summary in the project: Packaging Data Accuracy Checks, Member Added or Removed Checker, Packaging Data RESUBMISSIONS Calculator, Schemes Data Checks Cribsheet. With a summary, scheme and re-submission deviations (D22, D31, D33) could use the regulators' own thresholds. Deferred (user, 19 Nov 2026).

## 3. Approach

- **Existing component or pattern to reuse:**
  - Seeded, deterministic generation: `scripts/generate-data-comparison-poc.js` (mulberry32, hash of a string).
  - Downloads built when asked for: the CSoC report (`app/lib/coc-report.js`).
  - CSV parsing and the in-browser table: `app/lib/submission-files.js` and the `dataTable` macro.
  - Headers and codes: read from the example files in `app/assets/submission-files/`, not retyped.
- **Reuse across journeys or keep isolated:** Reused. One module, `app/lib/generated-submissions.js`, read by v4 history and downloads, the compare data engine and the files viewer.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Build on request. One seeded module works out a producer's years, submissions, re-submissions, deviations and file rows from `submissions.json` when asked. A route turns the rows into a CSV. Nothing stored. | Yes | Yes (user, 19 Nov 2026) |
| B | A script writes about 3,000 CSV files into the repo. | No: repo size and churn | |
| C | A script writes one JSON data set for all producers; CSVs are rendered from it. | No: about 10 MB or more | |

How option A works:

1. **Seed.** Each producer's figures come from a hash of its `orgId`, so they never change between runs and do not depend on list order.
2. **Base year.** The producer's material mix is scaled from the example file for its type and size.
3. **Years.** Each earlier year drifts a little from the next. Deviations from section 2b are then planted from one table in the module: every producer gets at least one, spread across the bands.
4. **Scenarios.** Section 2a cases (size change, new registrant, cancelled, holding company, member churn) are assigned by the same hash, so a share of producers gets each.
5. **Real rows win.** The current submission and existing re-submissions keep their refs and statuses.
6. **Hand-set producers.** 123456, 000114 and 552103 keep their figures from `data-comparison-poc.json`; their files are made from those figures.
7. **One conversion.** Kilograms to tonnes, and turnover in £m to £, happen in one function the engine calls.

## 4. Content

Not needed: no wording is added, changed or removed. Generated rows use the existing columns, status words and period labels. Files hold only codes, numbers and names from existing data. The generator writes no free text (no notes, no query reasons); the 11 seeded packaging query reasons in `app/lib/v4/packaging-submissions.js` stay as they are.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| None | | | |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | |

**Content designer check:** Not needed: no wording in this change.

## 5. Plan

- **Pages and files that change:**
  - New `app/lib/generated-submissions.js`: the generator (model per producer, deviation table, CSV rows).
  - New `tests/lib/generated-submissions.test.js`: the proof (below).
  - `app/lib/v4/submission-history.js`: past years come from the generator, not its own seeding.
  - `app/routes/v4/cdp-migration.js`: a GET route that serves a producer's CSV by ref; the registration and packaging download links (lines 1694-1695, 2019, 2737) point at it. Non-producer rows keep the example file.
  - `app/lib/data-comparison-engine.js`: reads the generator through the one conversion function for every producer but the three hand-set ones; each comparison side links to that producer's file.
  - `app/lib/submission-files.js` and `app/routes/v3/submission-files.js`: open a producer's file by ref. The index is unchanged.
  - `app/assets/submission-files/README.md` and `app/views/v4/VERSION.md`: say where generated files come from.
  - Pages that show different data: v4 registration and packaging details (download link, history), v4 Submission history, v3 and v4 pages with the Compare data button, compare results.
- **Must not change:**
  - `app/data/submissions.json`, `organisations.json`, `previous-submissions.json`: no rows added or edited, no `orgId` or `refNumber` changed.
  - Statuses, decisions and allocation of existing submissions.
  - The example files and the viewer's index.
  - The compare thresholds, tag words and the engine's maths.
  - Findings for 123456, 000114 and 552103.
  - v3 CDP migration Option 2 and the v3 CoC folders.
  - Any wording.
- **How we check it:**
  - `npm test` passes, including the new test, which proves, on the stated count basis: every producer has a registration file and packaging file(s) for each year from registration 2024 to its latest; file headers equal the example files' headers; every code is one the example files or GOV.UK specification allow; every `refNumber` is unique; no scheme member is also a direct producer; every producer has at least one planted deviation; each band (under 20%, 20–25%, over 25%, over 50%) has producers; two runs give the same output.
  - Pages expected to change in the snapshot compare: v4 registration details, v4 packaging data details, v4 Submission history, v4 organisation view, v3 allocation lists and details and producer view (Compare data button), compare results. Nothing else.
  - Pages to open: one large producer, one small producer and one scheme in v4 registration and packaging data details; each one's downloaded files; Submission history for each; a comparison for a producer outside today's 78; the comparison for 123456 and 000114.
  - Scenarios to walk: ST1–ST15, C1–C18, and one producer per deviation group (registration thresholds, Companies House matches, activities, RAM, year on year, re-submission, scheme members).
  - `/assessments`: `v4-submission-history` will say "Changed since". Not re-assessed in this brief.

## 6. Verification

- **Decided during the build (user, 19 Nov 2026):** 2023 files use `2023-P1` (January to June) and `2023-P3` (July to December). P3 is from `example-2023-2024.csv`; P1 is an **Assumption**, as GOV.UK no longer lists 2023 codes. 2024 uses `2024-P1`, `2024-P4` and `2024-P0`, from GOV.UK "Report packaging data: create your reporting file" (read 19 Nov 2026). Small producers start at the 2025 registration (2024 data): **Assumption**, not confirmed on GOV.UK.
- **Other assumptions in the files:** leaver code `01` and the `DD/MM/YYYY` joiner and leaver dates (the GOV.UK organisation details page returned 404). Self-managed waste rows (`CW`, `OW`) and nation of sale are not generated.
- **Deviations planted:** D1, D2, D3, D6 (small), D7 (small), D9, D11, D12, D13, D14, D15, D16, D19, D21, D22, D23, D25, D26, D27, D28, D29 (every band, household drop, material removed, material added), D31, D32, D33. **Not planted:** D4, D5, D8, D10, D17, D18, D20, D24, and the large variants of D6 and D7. D30 (the 10 tonne floor) shows on small producers without planting.
- **Scenarios covered by the data:** ST1–ST10 and ST12–ST15. ST11 (cancelled) follows the existing rows: a cancelled row gets no file of its own. C5: a record that is not a producer gets the example file.
- **Left as it is:** `data-comparison-poc.json` still holds 78 producers; the engine now reads only its thresholds and the three hand-set producers (123456, 000114, 552103). `scripts/generate-data-comparison-poc.js` is unchanged.
- `npm test`: 245 tests pass (16 new in `tests/lib/generated-submissions.test.js`), 17 of 17 data checks, all journey checks.
- Copy check: `node scripts/check-copy.js` passes. No wording changed.
- Snapshot compare (`before-generated-submission-files` against `after-generated-submission-files`): 1,155 pages, 47 changed, 0 status changed. Changed: v4 registration details (11) and v4 packaging data details (11), download link only; v3 caseworking registration details (15) and packaging submission details (9), which gain the existing Compare data button; the compare data find page (1). 18 compare data pages not reached and 18 new, as references changed. As expected. The snapshot does not turn on `a21-previous-submissions`, so Submission history was checked by hand.
- Scenarios walked in the running prototype: a large producer's file (2023-P1, 2023-P3, 2024-P1, 2024-P4, 2025-H1); a small producer's `2025-P0` file; a scheme file with 22 members, large and small rows; a scheme's `-S` registration file; an unknown organisation (redirects to the example file); the viewer for a packaging and a registration file; v4 registration and packaging Submission history with the flag on (each row has its own file, a re-submitted year has two); a comparison for a producer outside the old 78 (100032), and for 123456 and 000114.
- `/assessments`: `v4-submission-history` will say "Changed since". Not re-assessed.
- Commit: this one.
