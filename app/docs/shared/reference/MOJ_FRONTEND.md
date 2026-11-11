# MoJ Frontend component reference

<!-- date: 2026-10-21 -->

<!-- description: The MoJ Frontend components available to the prototype, and why they suit internal caseworking tools better than GOV.UK components. -->

This prototype uses `@ministryofjustice/frontend` v8 alongside GOV.UK Frontend v5. MoJ Frontend provides components designed for **internal staff-facing caseworking tools** — not citizen-facing services.

## Why MoJ over GDS

The users of this prototype are information management staff, data analysts, and compliance officers who work in the system all day. Their needs differ from citizens completing one-off transactions:

- **Efficiency over simplicity** — staff need dense information displays, sortable tables, filters, and batch actions
- **Navigation complexity** — internal tools have dashboards, multiple sections, and context switching between cases
- **Power-user patterns** — multi-select, button menus, and rich filtering that would overwhelm citizens are expected by internal users

**Default bias: prefer MoJ components over GDS equivalents for this project** where the MoJ component better matches internal tool patterns.

## Overlapping components

When MoJ and GDS both offer a component for the same purpose, consider both options:

| Purpose | GDS | MoJ | When to use MoJ |
|---------|-----|-----|-----------------|
| Pagination | `govukPagination` | `mojPagination` | When showing result counts or items-per-page controls |
| Task list | `govukTaskList` | `mojTaskList` | When tasks need richer status indicators |
| Tags/badges | `govukTag` | `mojBadge` / `mojTag` | When you need more visual variants |
| Navigation tabs | `govukTabs` | `mojSubNavigation` | When tabs need to work as real navigation with URLs |
| Search | Custom input+button | `mojSearch` | Always — cleaner markup, consistent pattern |
| Primary nav | Custom header links | `mojPrimaryNavigation` | For service-level navigation bars |
| Banner/alerts | `govukNotificationBanner` | `mojBanner` / `mojAlert` | When you need dismissible or auto-closing banners |

## Available components

Components live in `node_modules/@ministryofjustice/frontend/moj/components/`:

| Component | Class prefix | Description | Has JS? |
|-----------|-------------|-------------|---------|
| action-bar | `moj-action-bar` | Group of actions (buttons/links) in a toolbar | No |
| add-another | `moj-add-another` | Repeatable form groups (add/remove pattern) | Yes |
| alert | `moj-alert` | Alert messages | No |
| badge | `moj-badge` | Status badges | No |
| banner | `moj-banner` | Service banners | Yes |
| button-menu | `moj-button-menu` | Dropdown button menus | Yes |
| cookie-banner | `moj-cookie-banner` | Cookie consent banner | Yes |
| currency-input | `moj-currency-input` | Currency-prefixed input field | No |
| date-picker | `moj-date-picker` | Date picker (GOV.UK guidance prefers three text inputs) | Yes |
| filter | `moj-filter` | Filter panel for search/list pages | Yes |
| filter-toggle-button | `moj-filter-toggle-button` | Toggle to show/hide filter panel on mobile | Yes |
| identity-bar | `moj-identity-bar` | Identity bar showing entity context | No |
| interruption-card | `moj-interruption-card` | Full-width interruption/warning card | No |
| messages | `moj-messages` | Message thread display | No |
| multi-file-upload | `moj-multi-file-upload` | Multiple file upload with progress | Yes |
| multi-select | `moj-multi-select` | Multi-select with checkboxes | Yes |
| notification-badge | `moj-notification-badge` | Notification count badge | No |
| organisation-switcher | `moj-organisation-switcher` | Switch between organisations | No |
| page-header-actions | `moj-page-header-actions` | Page header with action buttons | No |
| pagination | `moj-pagination` | Results pagination | No |
| password-reveal | `moj-password-reveal` | Password input with show/hide toggle | Yes |
| primary-navigation | `moj-primary-navigation` | Primary service navigation | No |
| progress-bar | `moj-progress-bar` | Visual progress indicator | No |
| rich-text-editor | `moj-rich-text-editor` | Rich text editor | Yes |
| search | `moj-search` | Search input with button | No |
| search-toggle | `moj-search-toggle` | Toggle to show/hide search on mobile | Yes |
| side-navigation | `moj-side-navigation` | Sidebar navigation | No |
| sortable-table | `moj-sortable-table` | Table with sortable columns | Yes |
| sub-navigation | `moj-sub-navigation` | Secondary navigation tabs | No |
| tag | `moj-tag` | Extended tag component | No |
| task-list | `moj-task-list` | Task list with statuses | No |
| ticket-panel | `moj-ticket-panel` | Ticket/card panel | No |
| timeline | `moj-timeline` | Chronological timeline of events | No |

## When to look for MoJ components

| Pattern you're building | Check this MoJ component |
|------------------------|--------------------------|
| Action buttons/links grouped together | `mojActionBar` |
| Timeline or activity log | `mojTimeline` |
| Filter sidebar with checkboxes/inputs | `mojFilter` |
| Tables users need to sort | `mojSortableTable` |
| Sub-navigation or tab-like links | `mojSubNavigation` |
| Page heading with action buttons | `mojPageHeaderActions` |
| Identity/context bar showing org details | `mojIdentityBar` |
| Status badges beyond govukTag | `mojBadge` |
| Banner/alert patterns | `mojBanner` / `mojAlert` |
| Message thread UI | `mojMessages` |
| Repeating form groups with add/remove | `mojAddAnother` |
| Search input patterns | `mojSearch` |
| Sidebar navigation | `mojSideNavigation` |
| Progress indicators | `mojProgressBar` |
| Card/ticket layouts | `mojTicketPanel` |
| Button with dropdown options | `mojButtonMenu` |
| Notification count indicators | `mojNotificationBadge` |

## How to research a component

To check a specific component's API and usage:

1. Read `node_modules/@ministryofjustice/frontend/moj/components/{component-name}/README.md` for docs and macro arguments
2. Read `node_modules/@ministryofjustice/frontend/moj/components/{component-name}/template.njk` to see HTML output
3. Read `node_modules/@ministryofjustice/frontend/moj/components/{component-name}/macro.njk` for macro call syntax
4. Check for `.mjs` or `.js` files — these need importing for interactive behaviour

## Setup requirements

- **Nunjucks filters**: Components like `mojTimeline` need MoJ filters registered. Import from `@ministryofjustice/frontend/moj/filters/all.js` and add to the Nunjucks environment
- **JavaScript**: Components with JS files need their scripts included for interactive behaviour (sortable-table, add-another, multi-file-upload, etc.)
- **SCSS**: Import all with `@import "node_modules/@ministryofjustice/frontend/moj/all"` or individual component SCSS files
