# Regulator responsibility prototype

This repository builds on [defra-design/cpr-prototype](https://github.com/defra-design/cpr-prototype) to explore solutions that support the four UK regulator agencies in receiving, reviewing and assessing producer and compliance scheme registration and packaging data.

## Prototype

- https://regulator-responsibility-app-359d82a07820.herokuapp.com/
- Password: regulator

## User groups

- Information management staff
- Data analysts
- Compliance officers

## Related prototypes

- Producers https://github.com/defra-design/producer-responsibility-prototype
- Regulators https://github.com/defra-design/regulator-responsibility-prototype
- Pack UK (Scheme admin) https://github.com/defra-design/admin-responsibility-prototype

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) v22 or later (`.nvmrc` says 22)
- npm (comes with Node.js)
- [Claude Code](https://docs.anthropic.com/en/docs/claude-code) CLI (optional, for AI-assisted development)

### Running locally

```bash
npm install
npm run dev
```

The prototype will be available at `http://localhost:3000`.

## Architecture overview

This prototype uses a **versioned architecture** with shared components:

```
app/
├── config.json              # Version metadata (single source of truth)
├── routes.js                # Main routes & automatic page discovery
├── routes/                  # Version-specific routes
│   ├── baseline/
│   ├── v1/
│   └── v2/
├── views/                   # Version-specific templates
│   ├── baseline/
│   ├── v1/
│   ├── v2/
│   └── layouts/             # Version layouts (baseline.njk, v1.njk, etc.)
├── lib/                     # Shared reusable code
├── data/                    # Centralised data (submissions.json, etc.)
│   └── data-loader.js       # Data loading with version-specific overrides
├── utils/                   # Helper utilities
└── assets/sass/             # SCSS with version-specific files
```

**Key concepts:**
- **Shared code** (`lib/`, `data/`, `utils/`) is reused across all versions
- **Version-specific code** (`routes/{version}/`, `views/{version}/`) is unique to each version
- **Version metadata** in `config.json` controls what appears on the index page
- Pages in `app/views/` are automatically served as GET routes — you only need route files for POST handlers and branching
- Templates use `{% extends "layouts/" + version + ".njk" %}` to select the correct layout

## Working with Claude Code

This project is set up for AI-assisted development with [Claude Code](https://docs.anthropic.com/en/docs/claude-code). If your team uses Claude Code, the configuration in this repo will give it full context on project conventions, GOV.UK design patterns, and coding standards.

### What's configured

| File / directory | Purpose |
|---|---|
| `CLAUDE.md` | Project rules and coding conventions. Loaded automatically every session. Covers GOV.UK design principles, Nunjucks patterns, Express route rules, SCSS conventions, and component usage. |
| `.claude/agents/` | Custom quality review agents that audit your work (see below). |
| `.claude/settings.local.json` | Local Claude Code settings for this project. |

### Quality agents

Three custom agents live in `.claude/agents/` and are available during any Claude Code session. They run automatically after relevant changes, or you can invoke them directly:

| Agent | Checks | When it runs |
|---|---|---|
| **design-reviewer** | GOV.UK Design System compliance, accessibility, correct macro usage, sentence case, template structure | After creating or modifying `.njk` template files |
| **data-auditor** | Required fields, unique IDs, date/time formats, status colours, person records, compliance scheme nesting | After modifying JSON data files or adding submissions |
| **route-checker** | POST/redirect/GET pattern, no HTML in routes, session flag lifecycle, cleanup routes, data access fallbacks | After adding or modifying Express route files |

**Invoking manually:**

```
Use the design-reviewer agent to review app/views/v2/dashboard.njk
Use the data-auditor agent to audit submissions.json
Use the route-checker agent to check app/routes/v2/
```

### CLAUDE.md summary

The `CLAUDE.md` file is the single source of truth for project conventions. It covers:

- **GOV.UK design principles** — one thing per page, question as heading, progressive disclosure, accessible by default
- **Nunjucks patterns** — template structure, macro usage, array building with `.push()`, data references
- **Express route rules** — POST/redirect/GET, no HTML in routes, session management, cleanup flows
- **SCSS conventions** — GOV.UK utility classes first, version-scoped custom styles
- **Component quick reference** — every GOV.UK macro with common usage
- **Screenshot analysis workflow** — how to derive prototype flows from design screenshots

New team members using Claude Code don't need to memorise these rules — Claude reads `CLAUDE.md` automatically and follows the conventions.

## Creating new versions

### Automated method (recommended)

```bash
node scripts/create-version.js
```

The script will:
- Copy views, routes, layout, and SCSS from a source version
- Create version configuration in `config.json`
- Update `routes.js` and `application.scss`
- Guide you through the process

For detailed instructions, see **[docs/CREATING_NEW_VERSION.md](docs/CREATING_NEW_VERSION.md)**.

### Manual method

Follow the step-by-step guide in [docs/CREATING_NEW_VERSION.md](docs/CREATING_NEW_VERSION.md).

## Documentation

- **[Creating new versions](docs/CREATING_NEW_VERSION.md)** — complete guide to version creation
- **[Screenshots](docs/SCREENSHOT.md)** — how to capture screenshots of your prototype
- **[Data audit](docs/DATA_AUDIT.md)** — data structure documentation
