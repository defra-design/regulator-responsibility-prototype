# Regulator responsibility prototype
This repository builds on [defra-design/cpr-prototype](https://github.com/defra-design/cpr-prototype) to explore solutions that support the four UK regulator agencies in receiving, reviewing and assessing producer and compliance scheme registration and packaging data.

## Prototype
- https://regulator-responsibility-app-359d82a07820.herokuapp.com/
- Password: regulator

## User groups include:
- Information management staff
- Data analysts
- Compliance officers

## Related prototypes:
- Producers https://github.com/defra-design/producer-responsibility-prototype
- Regulators https://github.com/defra-design/regulator-responsibility-prototype
- Pack UK (Scheme admin) https://github.com/defra-design/admin-responsibility-prototype

## Architecture Overview

This prototype uses a **versioned architecture** with shared components for maintainability:

```
app/
├── config.json              # Version metadata (single source of truth)
├── routes.js                # Main routes & automatic page discovery
├── routes/                  # Version-specific routes
│   ├── baseline/index.js
│   └── v1/index.js
├── views/                   # Version-specific templates
│   ├── baseline/
│   ├── v1/
│   └── layouts/             # Version layouts (baseline.njk, v1.njk, etc)
├── lib/                     # Shared reusable code
│   └── registration-filtering.js
├── data/                    # Centralized data
│   ├── submissions.json
│   └── data-loader.js
└── utils/                   # Helper utilities
    └── date-utils.js
```

**Key concepts:**
- **Shared code** (`lib/`, `data/`, `utils/`) is reused across all versions
- **Version-specific code** (`routes/{version}/`, `views/{version}/`) is unique to each version
- **Version metadata** in `config.json` controls what appears on the index page
- The prototype automatically selects the correct layout using `{% extends "layouts/" + version + ".html" %}`

## Creating New Versions

### Automated Method (Recommended)

Use the automation script to create a new version:

```bash
node scripts/create-version.js
```

The script will:
- Copy views, routes, layout, and SCSS from a source version
- Create version configuration in `config.json`
- Update `routes.js` and `application.scss`
- Guide you through the process

For detailed instructions, see **[docs/CREATING_NEW_VERSION.md](docs/CREATING_NEW_VERSION.md)**

### Manual Method

If you need to create a version manually, follow the step-by-step guide in [docs/CREATING_NEW_VERSION.md](docs/CREATING_NEW_VERSION.md)

## Documentation

- **[Creating New Versions](docs/CREATING_NEW_VERSION.md)** - Complete guide to version creation
- **[Screenshots](docs/SCREENSHOT.md)** - How to capture screenshots of your prototype
