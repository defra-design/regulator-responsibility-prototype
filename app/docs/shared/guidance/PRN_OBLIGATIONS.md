# PRN and PERN obligations under pEPR: guidance

<!-- date: 2026-10-21 -->

<!-- description: What packaging recovery notes (PRNs and PERNs) are, how recycling obligations are calculated, and how obligation status is tracked. -->

This document covers Packaging Recovery Notes (PRNs) and Packaging Export Recovery Notes (PERNs) within the Extended Producer Responsibility (EPR) scheme for packaging. Use this when building PRN obligation tracking features, dashboards, or compliance views in the prototype.

## What are PRNs and PERNs?

**PRNs** (Packaging Waste Recycling Notes) and **PERNs** (Packaging Waste Export Recycling Notes) are evidence certificates proving that packaging waste has been recycled or recovered. They were introduced under the 1997 Producer Responsibility Obligations (Packaging Waste) Regulations and are retained as the compliance mechanism under the 2024 EPR regulations.

- One PRN or PERN = one tonne of packaging waste recycled or recovered
- PRNs are issued by accredited **reprocessors** (domestic recycling)
- PERNs are issued by accredited **exporters** (waste exported for recycling)
- Revenue from PRN/PERN sales funds recycling infrastructure (collection, sorting, reprocessing)
- Total PRN market revenue was approximately £140 million in 2021
- PRN prices fluctuate based on supply/demand, government targets, commodity values, and recycling rates

Under EPR, PRNs and PERNs are tracked through the **Report Packaging Data (RPD)** service, not the old NPWD (National Packaging Waste Database).

## Who must obtain PRNs?

Only **large producers** must acquire PRNs/PERNs under EPR.

### Large producer thresholds (both must be met)

- Annual turnover of **£2 million or more**
- Supplied or imported **more than 50 tonnes** of packaging in the previous calendar year

### Small producers

- Turnover £1–2 million AND supply over 25 tonnes, OR
- Turnover over £1 million AND supply 25–50 tonnes
- Must register and report data but are **not required** to purchase PRNs/PERNs or pay waste disposal fees

### Key shift from old system

Previously the **entire supply chain** was obligated (fillers, sellers, packers, importers each bore a share). Under EPR, the obligation is **consolidated onto a single party** — most commonly the **brand owner** or **importer**.

## How recycling obligations are calculated

Obligations are calculated as a **percentage of the packaging waste reported**, per material. Defined in **Schedule 5** of the Producer Responsibility Obligations (Packaging and Packaging Waste) Regulations 2024.

Key rules:
- Obligations are **per-material** — excess PRNs for one material cannot substitute for a shortfall in another
- Obligations are expressed in **weight (tonnes)**, rounded to the nearest tonne
- Example: paper packaging obligations require paper PRNs/PERNs equivalent to 75% of total weight (2025 target)

## Material categories and recycling targets

Six material types require separate PRN/PERN purchases:

| Material | 2025 target | 2026 target | 2027 target |
|---|---|---|---|
| Paper / Card | 75% | 77% | 79% |
| Glass | 74% | 76% | 78% |
| Aluminium | 61% | 62% | 63% |
| Steel | 80% | 81% | 82% |
| Plastic | 55% | 57% | 59% |
| Wood | 45% | 46% | 47% |

- Glass is further subdivided into **Remelt** and **Aggregate** categories
- Targets escalate year-on-year across all materials
- Steel has the highest target (80% in 2025), wood the lowest (45%)

## Compliance schemes and PRN obligations

### What compliance schemes can do on a producer's behalf

- Register producers on the Report Packaging Data service
- Pay registration fees
- Report packaging data
- Obtain PRNs and PERNs

### What compliance schemes cannot do

- Pay **waste disposal fees** (from October 2025 onward)
- Pay **scheme administration charges**

Producers remain directly liable for waste disposal fees regardless of whether they use a compliance scheme.

## Key dates and deadlines

| Date | Event |
|---|---|
| 2024 calendar year | Baseline year for packaging weight data |
| Up to 7 April 2025 | Turnover assessment period |
| 1 April 2025 | Small producer data submission deadline |
| October 2025 | Waste disposal fees invoiced (for 2024 packaging placements) |
| 1 April 2026 | Nation data submission deadline (2025 calendar year data) |
| **31 January** (annually) | Deadline for meeting each year's recycling obligations |

### Annual cycle

- Reporting year runs **1 January – 31 December**
- PRN/PERN obligation deadline: **31 January following the reporting year** (e.g., 2025 obligations due by 31 January 2026)
- **December exception**: packaging waste received in December can be assigned to either the current or following year's obligations

### Reporting frequency

- Large producers: every **6 months**
- Small producers: **annually** (by 1 April)

## Waste disposal fees

Waste disposal fees are a **new EPR mechanism**, separate from PRN/PERN obligations. They apply to:
- **Household packaging** (where consumers are end-users)
- **Commonly binned packaging**
- **Glass household drinks containers**

### Base fee rates (£ per tonne)

| Material | Rate (£/tonne) |
|---|---|
| Fibre-based composite | £461 |
| Plastic | £423 |
| Wood | £280 |
| Aluminium | £266 |
| Steel | £259 |
| Other materials | £259 |
| Paper and card | £196 |
| Glass | £192 |

- These are **base rates** — future modulated fees will adjust based on recyclability assessments
- Easier-to-recycle packaging attracts lower fees
- Waste disposal fees **cannot be paid by compliance schemes** — producers pay directly

## PRN obligations within the wider EPR scheme

PRNs/PERNs sit alongside (not in place of) the waste disposal fee system. The two mechanisms serve different purposes:

| Mechanism | Purpose |
|---|---|
| **PRNs/PERNs** | Demonstrate that recycling has physically occurred (compliance evidence) |
| **Waste disposal fees** | Fund collection and disposal of household packaging waste (financial contribution) |

Together they represent the full producer responsibility burden under EPR.

### Data flow

Producers report packaging weights and types through RPD → this determines:
1. **Recycling obligation** (which PRNs must cover, per material)
2. **Waste disposal fee liability** (based on household packaging weight and material)

## Obligation status tracking

For prototype purposes, a producer's PRN obligation status per material can be:

| Status | Description |
|---|---|
| **Met** | PRNs/PERNs obtained >= obligation tonnage for all materials |
| **Not met** | Any material has PRNs obtained below obligation tonnage |
| **Not yet due** | Reporting year still in progress |
| **Overdue** | Past 31 January deadline, obligation not met |
| **Exempt** | Small producer or below thresholds |

### Obligation calculation example

If a large producer placed **100 tonnes of plastic packaging** on market in 2025:
- 2025 plastic recycling target = 55%
- Obligation = 100 × 0.55 = **55 tonnes** of plastic PRNs/PERNs required
- Deadline: **31 January 2026**

## Transition from old to new system

| Feature | Old (1997 Regulations) | New (EPR 2024) |
|---|---|---|
| Who is obligated | Entire supply chain | Primarily brand owners and importers |
| Basis of obligation | Functional role in supply chain | Packaging weight reported |
| PRN purchasing | Distributed across supply chain | Concentrated on large producers |
| Data reporting | Simpler/less granular | Detailed by material, class, type, nation |
| Fee mechanism | PRNs only | PRNs + waste disposal fees |
| System used | NPWD | Report Packaging Data (RPD) |

## Proposed reforms to PRN/PERN system

A Defra consultation (March–May 2022) proposed five reform areas:

1. **Reporting requirements on PRN/PERN sales** — improving transparency
2. **Revenue reporting** — reprocessors must disclose how PRN sale proceeds are spent
3. **Trading timeframes** — addressing speculative trading and late-year market squeezes
4. **Technical competence testing** — formal competence requirements for scheme operators and reprocessors
5. **Deposit Return Scheme (DRS) interface** — avoiding double-counting with incoming DRS for drinks containers
6. **Compliance fee** (additional proposal) — financial penalty for producers failing to meet PRN/PERN obligations

## Regulatory oversight

Four environmental regulators oversee EPR compliance:

| Regulator | Nation |
|---|---|
| Environment Agency (EA) | England |
| Natural Resources Wales (NRW) | Wales |
| Scottish Environment Protection Agency (SEPA) | Scotland |
| Northern Ireland Environment Agency (NIEA) | Northern Ireland |

Organisations must notify their regulator within **28 days** if they stop being obligated producers.

## Packaging data categories

Producers report:
- **Packaging activity** — how packaging was supplied (brand owner, packer/filler, importer, etc.)
- **Packaging type** — household or non-household
- **Packaging class** — primary (direct product contact), secondary (protective/display), tertiary (transport), shipment (fulfilment/e-commerce)
- **Material** and **weight**
- **Nation data** — where packaging is supplied to end-users (required for waste disposal fee calculation)

## Sources

- [GOV.UK — EPR: who is affected and what to do](https://www.gov.uk/guidance/extended-producer-responsibility-for-packaging-who-is-affected-and-what-to-do)
- [GOV.UK — EPR: recycling obligations and waste disposal fees](https://www.gov.uk/guidance/extended-producer-responsibility-for-packaging-recycling-obligations-and-waste-disposal-fees)
- [Defra consultation — reforms to PRN and PERN systems](https://consult.defra.gov.uk/packaging-extended-producer-responsibility/reforms-to-the-prn-and-pern-systems/)
- [Valpak — PRNs and EPR: what producers need to know](https://www.valpak.co.uk/packaging-waste-recovery-notes-prns-and-extended-producer-responsibility-epr-what-producers-need-to-know/)
- [FlameUK — What is a PRN?](https://flameuk.co.uk/blog/what-is-a-prn-packaging-waste-regulations/)
