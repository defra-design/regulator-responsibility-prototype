# DWP Frontend component reference

<!-- date: 2026-10-21 -->

<!-- description: The DWP Frontend components available to the prototype, and when to use them alongside GOV.UK and MoJ components. -->

This prototype uses `@dwp/dwp-frontend` v3.4.0 alongside GOV.UK Frontend v5.13.0 and MoJ Frontend v8. DWP Frontend extends the GOV.UK Design System with components and patterns tailored to **DWP services — particularly internal staff-facing tools** that sit outside the GOV.UK citizen-facing brand (e.g. Universal Credit agent interfaces).

**Design System site:** <https://design-system.dwp.gov.uk/>

## Version note

The project uses **DWP Frontend 5.1.1** with GOV.UK Frontend 6.6.0 and Prototype Kit 14 (upgraded 23 November 2026). DWP Frontend 5.0.0 renamed `.dwp-header-navigation__menu-button` to `.dwp-header__menu-button`, the navigation option `actionItem` (or `action`) to `endAction`, and the modifier `.dwp-header-navigation__item--action` to `--end-action`. None of these was in use here when we upgraded.

## How DWP fits alongside GOV.UK and MoJ

DWP's own guidance: *"DWP services should always start with standard patterns and components from the GOV.UK Design System and the DWP Design System."* It extends rather than replaces GOV.UK.

When picking a component, the order is:

1. **GOV.UK Frontend** — the default for citizen-facing patterns and standard form/page furniture
2. **MoJ Frontend** — for internal staff-facing patterns where MoJ has a richer component (sortable tables, filters, sub-navigation, identity bars, multi-select, button menus) — see `MOJ_FRONTEND.md`
3. **DWP Frontend** — for the specific gaps DWP has filled: internal-service header/footer (no GOV.UK crest), side navigation, horizontal navigation, timeline, quick reference, key details bar, language toggles, and Universal Credit "section card" / "action card" layouts

If both MoJ and DWP offer a component for the same purpose (e.g. timelines, side navigation), choose the one closest to the existing patterns in this prototype. MoJ has been the default for this project so far — only reach for DWP when MoJ doesn't fit or when DWP's variant matches a researched pattern the team wants to mirror.

DWP also publishes patterns and guidance that aren't shipped as code — see [patterns and research](#patterns-and-research-not-shipped-as-code) below.

## Available components

Components live in `node_modules/@dwp/dwp-frontend/components/`. The plugin auto-registers every macro globally — no `{% from %}` import needed.

### Core service components

| Macro | Class prefix | Description | Has JS? |
|-------|--------------|-------------|---------|
| `dwpHeader` | `dwp-header` | Internal-service header (no GOV.UK crest or brand) | No |
| `dwpFooter` | `dwp-footer` | Internal-service footer | No |
| `dwpHorizontalNavigation` | `dwp-horizontal-navigation` | Secondary navigation as horizontal links across the top of a page | No |
| `dwpSideNavigation` | `dwp-side-navigation` | Vertical navigation menu down the side of a page | No |
| `dwpTimeline` | `dwp-timeline` | Chronological event/activity timeline (date, title, byline, description) | No |
| `dwpQuickReference` | `dwp-quick-reference` | Compact info display for at-a-glance reference data | No |
| `dwpKeyDetailsBar` | `dwp-key-details-bar` | Persistent bar showing key entity details (retired component — see DWP guidance before using) | No |
| `dwpLanguageToggle` | `dwp-language-toggle` | Language switch UI (English ⇄ Welsh) | Yes |

### Universal Credit components

Specific to DWP's UC agent/claimant interfaces. Useful as **reference patterns** for any internal service that lists tasks/actions or summarises sections.

| Macro | Class prefix | Description |
|-------|--------------|-------------|
| `ucSectionCard` / `ucSectionCards` | `uc-section-card` | Card summarising a section of a user's record |
| `ucActionCard` / `ucActionCards` | `uc-action-card` | Card listing actions an agent or claimant can take |
| `ucClaimantNavigation` | `uc-claimant-navigation` | Sub-navigation tailored to a claimant view |
| `ucAgentHeader` *(3.x only)* | `uc-agent-header` | Header for the agent-facing UC interface |
| `ucClaimantHeader` *(3.x only)* | `uc-claimant-header` | Header for the claimant-facing UC interface |

## When to look for DWP components

| Pattern you're building | Check this DWP component (compare with MoJ first) |
|------------------------|---------------------------------------------------|
| Internal service header without GOV.UK crest | `dwpHeader` |
| Internal service footer (no GOV.UK branding) | `dwpFooter` |
| Vertical sidebar navigation | `dwpSideNavigation` *(vs `mojSideNavigation`)* |
| Horizontal secondary nav links | `dwpHorizontalNavigation` *(vs `mojSubNavigation`)* |
| Activity / event timeline | `dwpTimeline` *(vs `mojTimeline`)* |
| Quick-glance reference info block | `dwpQuickReference` |
| Card summarising a section of a record | `ucSectionCard` / `ucSectionCards` |
| Card grouping actions on an entity | `ucActionCard` / `ucActionCards` |
| English / Welsh toggle | `dwpLanguageToggle` (plus the *Toggle to Welsh* pattern) |

## Patterns and research (not shipped as code)

The DWP site publishes patterns and research write-ups that don't ship as components but are useful as approved ways of working. Reference them when designing flows — link to the canonical page rather than copying content into this repo.

**Patterns:**

| Pattern | URL slug | Use when |
|---------|----------|----------|
| Add another thing | `/patterns/add-another-thing` | A form needs repeatable groups (consider MoJ `add-another` first) |
| Choose alternative contact formats | `/patterns/alternative-formats` | Letting users pick how they're contacted |
| Contact a service | `/patterns/contact-a-service` | Displaying service contact info |
| Find an address | `/patterns/find-an-address` | Address lookup and selection |
| Make a declaration | `/patterns/make-a-declaration` | A user confirms or attests to something |
| Manage a session timeout | `/patterns/manage-a-session-timeout` | Handling idle sessions in internal services |
| Toggle to Welsh | `/patterns/toggle-to-welsh` | Bilingual service requirements |

**Templates:**

| Template | URL slug |
|----------|----------|
| Cookies page | `/templates/cookies-page` |
| Internal service page | `/templates/internal-service-page` |

**Guidance:**

| Guidance | URL slug |
|----------|----------|
| GOV.UK rebrand | `/guidance/govuk-update` |
| Crown update | `/guidance/crown-update` |
| Footers | `/guidance/external-service-footer` |
| Hint text | `/guidance/hint-text` |
| Prototyping internal services (removing GOV.UK branding) | `/guidance/remove-govuk-branding` |

**Research write-ups** (background reading — not prescriptive):

| Topic | URL slug |
|-------|----------|
| Designing data interfaces | `/research/data-interfaces` |
| File upload | `/research/file-upload` |
| Filters | `/research/filters` |
| Internal systems | `/research/internal-systems` |

## How to research a component

To check a specific component's API and usage:

1. Read `node_modules/@dwp/dwp-frontend/components/{component-name}/{component-name}.yaml` for the full param list (the canonical reference)
2. Read `node_modules/@dwp/dwp-frontend/components/{component-name}/template.njk` for the rendered HTML
3. Read `node_modules/@dwp/dwp-frontend/components/{component-name}/macro.njk` for the macro signature
4. Cross-check at <https://design-system.dwp.gov.uk/components/{component-name}> for guidance, accessibility notes, and example HTML

## Setup notes

- **Plugin auto-loading:** DWP Frontend ships a `govuk-prototype-kit.config.json`, so installing the npm package is the complete wiring — macros, SCSS, and JS are picked up by the GOV.UK Prototype Kit automatically. No manual `@import` or `<script>` tag is needed
- **Macros are globally available** — no `{% from "..." %}` import required in templates
- **JS:** the only DWP component with JavaScript is `dwpLanguageToggle`; its script is auto-bundled via the plugin config
- **Custom styles:** the existing project SCSS already targets `.moj-*` classes inside version stylesheets. If you start using DWP components heavily, mirror that pattern with `.dwp-*` overrides scoped to the relevant version (e.g. `.v3 { .dwp-side-navigation { ... } }`)
