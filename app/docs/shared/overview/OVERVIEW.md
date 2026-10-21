# Prototype structure: developer guide

<!-- description: How the prototype is structured, and where to add pages, routes, data and styles. For developers. -->

This document explains the structure of this GOV.UK prototype and where to add different types of code.

## Quick reference

| I want to... | Where to put it |
|-------------|----------------|
| Add a new prototype version | Run `node scripts/create-version.js` |
| Add a page to a version | `app/views/{version}/my-page.njk` |
| Add a route for a version | `app/routes/{version}/index.js` |
| Add reusable filtering/logic | `app/lib/` |
| Add prototype data | `app/data/` |
| Add version-specific styles | `app/assets/sass/_{version}.scss` |
| Add a custom Nunjucks filter | `app/filters.js` |
| Update version metadata | `app/config.json` |

## Folder structure

```
regulator-responsibility-prototype/
│
├── app/
│   ├── config.json              # Version metadata & app config
│   │
│   ├── routes.js                # Main routes file
│   │   ├── Index page route (/)
│   │   ├── Documentation routes (/docs)
│   │   ├── Automatic page discovery
│   │   └── Version detection middleware
│   │
│   ├── routes/                  # Version-specific routes
│   │   ├── baseline/
│   │   │   └── index.js         # Baseline routes
│   │   └── v1/
│   │       └── index.js         # V1 routes
│   │
│   ├── views/                   # Templates (Nunjucks)
│   │   ├── index.njk            # Homepage listing versions
│   │   ├── layouts/             # Version layouts
│   │   │   ├── main.njk         # Base layout
│   │   │   ├── baseline.njk     # Baseline layout
│   │   │   └── v1.njk           # V1 layout
│   │   ├── baseline/            # Baseline pages
│   │   └── v1/                  # V1 pages
│   │       ├── includes/        # Reusable partials
│   │       ├── manage-account/
│   │       └── manage-registration/
│   │
│   ├── lib/                     # Shared reusable code
│   │   └── registration-filtering.js  # Filtering logic
│   │
│   ├── data/                    # Centralized data
│   │   ├── submissions.json     # Sample data
│   │   └── data-loader.js       # Data loading utilities
│   │
│   ├── utils/                   # Helper utilities
│   │   └── date-utils.js        # Date utilities
│   │
│   ├── assets/
│   │   ├── javascripts/
│   │   │   └── application.js
│   │   └── sass/
│   │       ├── application.scss      # Main SCSS (imports versions)
│   │       ├── _v0.scss              # Baseline-specific styles
│   │       └── _v1.scss              # V1-specific styles
│   │
│   └── filters.js               # Custom Nunjucks filters
│
├── docs/                        # Documentation
│   ├── OVERVIEW.md          # This file
│   ├── CREATING_NEW_VERSION.md  # Version creation guide
│   └── SCREENSHOT.md            # Screenshot guide
│
├── scripts/                     # Automation scripts
│   ├── create-version.js        # Version creation automation
│   └── screenshot.js            # Screenshot automation
│
└── README.md                    # Project overview

```

## Core concepts

### 1. Version-based architecture

This prototype uses a **version-based architecture** where each version has its own:
- Routes (`app/routes/{version}/index.js`)
- Views (`app/views/{version}/`)
- Layout (`app/views/layouts/{version}.njk`)
- Styles (`app/assets/sass/_{version}.scss`)

This allows you to:
- Test different designs side-by-side
- Document release iterations
- Make changes to one version without affecting others

### 2. Shared code

Code that's reused across versions lives in:
- **`app/lib/`** - Shared business logic (filtering, calculations, etc.)
- **`app/data/`** - Centralized data and data loading
- **`app/utils/`** - Helper utilities (dates, formatting, etc.)

**Benefits:**
- Fix a bug once, it's fixed everywhere
- No code duplication
- Easy to maintain and test

### 3. Single source of truth

**`app/config.json`** is the single source of truth for version metadata:

```json
{
  "versions": {
    "v1": {
      "displayName": "Release 17",
      "description": "Changes to manage registration pages",
      "order": 1
    }
  }
}
```

- The index page automatically loads versions from this config
- The automation script adds new versions here
- Lower `order` = more recent (appears first)

### 4. Automatic page discovery

The index page (`/`) automatically discovers all pages in each version:
- Scans `app/views/{version}/` folders
- Separates stable pages from experimental pages (`_experiment` suffix)
- Groups pages by section (e.g., `manage-registration/`)
- Displays them in tabs (Stable / Experimental)

**No manual updates needed** - just add a `.njk` file to a version folder!

## Data flow

```mermaid
graph LR
    User[User Browser]
    Routes[app/routes.js]
    VersionRoute[app/routes/v1/index.js]
    FilterLib[app/lib/registration-filtering.js]
    DataLoader[app/data/data-loader.js]
    Data[app/data/submissions.json]
    Template[app/views/v1/page.njk]
    
    User -->|GET /v1/page| Routes
    Routes -->|version detected| VersionRoute
    VersionRoute -->|loads data| DataLoader
    DataLoader -->|reads| Data
    VersionRoute -->|filters/sorts| FilterLib
    VersionRoute -->|renders with data| Template
    Template -->|HTML| User
```

## Adding code

### Adding a new page

**Steps:**

1. Create the view file:
   ```
   app/views/v1/my-new-page.njk
   ```

2. Add any routing logic (optional):
   ```javascript
   // In app/routes/v1/index.js
   router.get('/v1/my-new-page', function (req, res) {
     res.render('v1/my-new-page')
   })
   ```

3. The page automatically appears on the index page!

**For experimental pages:**
- Add `_experiment` suffix: `my-new-page_experiment.njk`
- It will appear in the "Experimental" tab

### Adding version-specific logic

Add routes in the version's route file:

```javascript
// app/routes/v1/index.js
const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v1");

router.get('/v1/my-page', function (req, res) {
  // Your logic here
  const data = { /* ... */ }
  res.render('v1/my-page', data)
})

router.post('/v1/my-form', function (req, res) {
  const formData = req.session.data
  // Process form
  res.redirect('/v1/success')
})
```

### Adding shared logic

Create a module in `app/lib/`:

```javascript
// app/lib/my-calculations.js

function calculateTotal(items) {
  return items.reduce((sum, item) => sum + item.price, 0)
}

module.exports = {
  calculateTotal
}
```

Use it in your routes:

```javascript
// app/routes/v1/index.js
const { calculateTotal } = require('../../lib/my-calculations')

router.get('/v1/basket', function (req, res) {
  const items = req.session.data.items || []
  const total = calculateTotal(items)
  res.render('v1/basket', { items, total })
})
```

### Adding data

**For shared data:**

1. Add to `app/data/`:
   ```json
   // app/data/organisations.json
   [
     { "id": "ORG001", "name": "Acme Corp" },
     { "id": "ORG002", "name": "Example Ltd" }
   ]
   ```

2. Load it in your routes:
   ```javascript
   const organisations = require('../../data/organisations.json')
   ```

**For version-specific data:**

Create `app/data/submissions-v1.json` - the data loader will automatically use it for v1.

### Adding styles

**Version-specific styles:**

Edit the version's SCSS file:
```scss
// app/assets/sass/_v1.scss
.v1 {
  .my-component {
    background: #f0f0f0;
  }
}
```

**Global styles:**

Edit `app/assets/sass/application.scss`

### Adding custom filters

Create Nunjucks filters in `app/filters.js`:

```javascript
const govukPrototypeKit = require('govuk-prototype-kit')
const addFilter = govukPrototypeKit.views.addFilter

addFilter('formatCurrency', function(value) {
  return '£' + parseFloat(value).toFixed(2)
})
```

Use in templates:
```nunjucks
{{ amount | formatCurrency }}
```

## Creating a new version

### Automated (Recommended)

```bash
node scripts/create-version.js
```

Follow the prompts. The script creates all necessary files and folders.

### What gets created

When you create a new version (e.g., `v2`), you get:

```
app/
├── config.json                  # Version metadata added
├── routes/
│   └── v2/
│       └── index.js            # Routes
├── views/
│   ├── layouts/
│   │   └── v2.njk              # Layout
│   └── v2/                     # Views folder
│       └── (copied from source version)
└── assets/sass/
    └── _v2.scss                # Styles
```

Plus:
- Version added to `routes.js`
- SCSS imported in `application.scss`
- Version appears on index page automatically

For detailed instructions, see [CREATING_NEW_VERSION.md](/docs/shared/reference/CREATING_NEW_VERSION)

## Common patterns

### Pattern: filtering and pagination

Use the shared filtering library:

```javascript
const {
  getRegistrationFilterValues,
  filterRegistrationSubmissions,
  sortRegistrationSubmissions,
  buildPagination,
  handleManageRegistrationGet
} = require('../../lib/registration-filtering')

// Use the main handler (does everything)
handleManageRegistrationGet(
  req, res,
  'v1/manage-registration/manage-registration',
  '/v1/manage-registration/manage-registration',
  allSubmissions,
  getStatusUrls
)
```

### Pattern: form branching

```javascript
router.post('/v1/question', function (req, res) {
  const answer = req.session.data['myQuestion']
  
  if (answer === 'yes') {
    res.redirect('/v1/yes-path')
  } else {
    res.redirect('/v1/no-path')
  }
})
```

### Pattern: check your answers

```javascript
router.get('/v1/check-answers', function (req, res) {
  const data = req.session.data
  res.render('v1/check-answers', {
    name: data.name,
    email: data.email,
    // ... all form data
  })
})
```

## Best practices

### Do ✅

- **Use the automation script** to create versions
- **Put reusable code in `lib/`** - avoid duplication
- **Document complex logic** with comments
- **Use descriptive names** for routes and pages
- **Test your changes** before committing
- **Keep version folders clean** - no test files or experiments in production versions

### Don't ❌

- **Don't duplicate code** - use shared libraries instead
- **Don't hardcode data** - use `app/data/` files
- **Don't edit `app/routes.js`** for version-specific logic
- **Don't forget to update config.json** when adding versions manually
- **Don't mix stable and experimental** - use `_experiment` suffix

## Troubleshooting

### Page doesn't appear on index

- Check the file is in `app/views/{version}/`
- Check the file extension is `.njk` (not `.html`)
- Check the version is listed in `app/config.json`

### Route not working

- Check the route path matches the URL
- Check the route is in the correct version file
- Check the version is loaded in `app/routes.js`
- Check for typos in the path

### Styles not applying

- Check the SCSS file exists: `app/assets/sass/_{version}.scss`
- Check it's imported in `application.scss`
- Check you're using the version class (`.v1`, `.baseline`, etc.)
- Try clearing your browser cache

### Data not loading

- Check the file path is correct
- Check the JSON is valid
- Check you're using `require()` with the right relative path
- For version-specific data, name it `{name}-{version}.json`

## Further reading

- [Creating New Versions](/docs/shared/reference/CREATING_NEW_VERSION) - Complete version creation guide
- [GOV.UK Prototype Kit Docs](https://prototype-kit.service.gov.uk/docs) - Official documentation
- [Nunjucks Templating](https://mozilla.github.io/nunjucks/) - Template syntax reference

## Questions?

If you're unsure where to add something:

1. Is it reusable across versions? → Put it in `app/lib/` or `app/utils/`
2. Is it data? → Put it in `app/data/`
3. Is it specific to one version? → Put it in `app/routes/{version}/` or `app/views/{version}/`
4. Is it a style? → Put it in `app/assets/sass/_{version}.scss`

When in doubt, follow the patterns you see in existing code!
