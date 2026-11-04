# Creating a new version folder

<!-- description: How to create a new prototype version folder with the version script, and what to update by hand. -->

The version creation tool automates the process of creating a new version of your prototype by duplicating an existing version and updating all necessary configuration files.

## TLDR - Quick start with automation script

**Want to create a new version quickly?** Use the automation script:

```bash
node scripts/create-version.js v2 "Release 18" "Description of changes" v1
```

**What it does:**
- ✅ Copies all views from the source version (default: `v1`)
- ✅ Copies routes folder (uses shared filtering library)
- ✅ Creates a new SCSS file with the correct version class
- ✅ Creates a new layout file for the version
- ✅ Adds version configuration to `config.json`
- ✅ Updates all necessary files (`routes.js`, router paths, version constants)
- ✅ Adds the new version to the index page automatically
- ✅ Uses centralized data from `app/data/submissions.json`
- ✅ Uses shared filtering logic from `app/lib/registration-filtering.js`

**Parameters:**
1. **Version name** (required): The folder name, e.g., `v2`, `v3`
2. **Display name** (required): How it appears on the index page, e.g., `"Release 18"`
3. **Description** (optional): What changed in this version, e.g., `"New features and improvements"`
4. **Source version** (optional): Version to copy from - default: `v1`

**Examples:**
```bash
# Create v2 from v1
node scripts/create-version.js v2 "Release 18" "New features and improvements"

# Create v3 from v2
node scripts/create-version.js v3 "Release 19" "Bug fixes" v2
```

**After running the script:**
1. Review the changes in `app/routes.js` and `app/config.json`
2. Note: The new version uses shared filtering logic from `app/lib/registration-filtering.js`
3. Note: Data is loaded from centralized `app/data/submissions.json`
4. Test the new version by visiting: `http://localhost:3000/v2/regulator-index`
5. Verify all pages load correctly
6. Check that styles are applied
7. Test filtering and pagination functionality

That's it! The script handles everything automatically. See the [Manual Steps](#manual-steps) section below if you prefer to do it manually or need to understand what the script does.


This guide explains how to create a new version folder for the prototype, ensuring all paths, logic, and functionality work correctly in the new version.

## Overview

Version folders allow you to maintain multiple iterations of the prototype simultaneously. Each version has its own:
- Views (templates and includes)
- Routes (minimal, version-specific)
- Styles (SCSS files)
- Layout file
- Configuration in `config.json`

**Shared across versions:**
- Filtering logic (`app/lib/registration-filtering.js`)
- Data (`app/data/submissions.json`)
- Utilities (`app/utils/`)

The most recent version appears at the top of the index page with stable/experimental tabs, while previous versions are shown in an accordion.

**Note:** The architecture has been refactored to use shared modules. New versions no longer duplicate filtering logic or data - they use centralized modules instead. This means bug fixes and improvements apply to all versions automatically.

## Prerequisites

Before creating a new version, ensure you have:
- Node.js installed
- The prototype kit running successfully
- A source version to copy from (typically `v1`)
- Understanding of what changes you want to make in the new version

## Manual steps

### 1. Duplicate views folder

Copy the entire views folder from your source version:

```bash
cp -r app/views/v1 app/views/v2
```

Replace `v1` with your source version and `v2` with your new version name.

### 2. Duplicate routes folder

Copy the entire routes folder from your source version:

```bash
cp -r app/routes/v1 app/routes/v2
```

**Important:** The copied routes folder will reference shared modules:
- `app/lib/registration-filtering.js` - Shared filtering logic
- `app/data/data-loader.js` - Centralized data loading

You don't need to copy or modify any filtering logic or data files.

### 3. Create new SCSS file

Create a new SCSS file for your version:

1. Copy the source version's SCSS file:
   ```bash
   cp app/assets/sass/_v1.scss app/assets/sass/_v2.scss
   ```

2. Update the class selector in the new SCSS file:
   - Open `app/assets/sass/_v2.scss`
   - Change `.v1 {` to `.v2 {` (or your version name)

3. Import the new SCSS file in `app/assets/sass/application.scss`:
   - Add `@import "v2.scss";` after the existing imports
   - Example:
     ```scss
     @import "v0.scss";
     @import "v1.scss";
     @import "v2.scss";  // Add this line
     ```

### 4. Create layout file

Each version needs its own layout file in `app/views/layouts/`:

1. Copy the source version's layout file:
   ```bash
   cp app/views/layouts/v1.njk app/views/layouts/v2.njk
   ```

2. No content changes needed - the layout file uses the `version` variable dynamically, so it will work automatically with the new version.

**Note:** Views reference layouts using `{% extends "layouts/" + version + ".html" %}`, which means each version must have a corresponding layout file (e.g., `v1.njk` for v1, `v2.njk` for v2).

### 5. Add version configuration

Add your version configuration to `app/config.json`:

```json
{
  "versions": {
    "v2": {
      "displayName": "Release 18",
      "description": "Description of changes",
      "order": 1
    }
  }
}
```

**Fields:**
- `displayName`: How the version appears on the index page
- `description`: Explains what changed in this version
- `order`: Controls display order (lower = more recent, appears first)

**Note:** This `config.json` is the **single source of truth** for version metadata. The index page automatically loads versions from here - no need to manually update `app/routes.js`.

**Features like filtering and pagination** are determined by what code exists in the version folder, not by configuration flags. If a version has filtering routes and uses the shared filtering library, filtering is available.

### 6. Update `app/routes.js`

You need to make three updates to `app/routes.js`:

#### a. Add Version to `validVersions` Array

**Note:** Version metadata is now loaded automatically from `config.json` - no need to manually add to a versions array!

You only need to add to `validVersions` array:

Add your version to the `validVersions` array:

```javascript
const validVersions = ['v0', 'v1', 'v2', 'v3', 'v4', 'v5'];
```

#### b. Add Route Handler

Add a require statement at the bottom of the file:

```javascript
require("./routes/v0.js");
require("./routes/v1");
require("./routes/v2");  // Add this line
```

### 7. Update router base path

In your new routes file (`app/routes/v2/index.js`), update the router setup:

```javascript
// Change this:
const router = govukPrototypeKit.requests.setupRouter("/v1");

// To this:
const router = govukPrototypeKit.requests.setupRouter("/v2");
```

### 8. Update version constant

In the same file (`app/routes/v2/index.js`), update the version constant:

```javascript
// Change this:
const version = "v1";

// To this:
const version = "v2";
```

## What gets copied

When you duplicate the folders, the following structure is copied:

**Views folder (`app/views/v2/`):**
- All `.njk` template files
- `includes/` folder with all partial templates
- All subdirectories (e.g., `manage-registration/`, `manage-account/`)

**Layout file (`app/views/layouts/v2.njk`):**
- Version-specific layout file (copied from source version)

**Routes folder (`app/routes/v2/`):**
- `index.js` - Main route handler (references shared modules)
- `registration-filtering.js` - Compatibility wrapper (re-exports shared library)

**Shared modules (not copied):**
- `app/lib/registration-filtering.js` - Shared filtering logic
- `app/data/submissions.json` - Centralized data
- `app/data/data-loader.js` - Data loading utility

## What needs manual updates

After copying, you must manually update:

1. **`app/routes/v2/index.js`**:
   - Router base path: `setupRouter("/v2")`
   - Version constant: `const version = "v2"`
   - Already references shared modules (no changes needed to imports)

2. **`app/assets/sass/_v2.scss`**:
   - Class selector: `.v2 {` (instead of `.v1 {`)

3. **`app/assets/sass/application.scss`**:
   - Add import: `@import "v2.scss";`

4. **`app/views/layouts/v2.njk`**:
   - Copy from source version layout file
   - No content changes needed (uses `version` variable dynamically)

5. **`app/config.json`**:
   - Add version configuration with display name, description, and settings

6. **`app/routes.js`**:
   - Add version to `validVersions` array
   - Add `require("./routes/v2")`
   - Version metadata is loaded automatically from `config.json`

**Note:** You do NOT need to modify:
- Filtering logic (uses shared `app/lib/registration-filtering.js`)
- Data files (uses centralized `app/data/submissions.json`)
- The `registration-filtering.js` wrapper (already re-exports shared library)

## Testing checklist

After creating your new version, verify:

- [ ] New version appears on the index page
- [ ] Can navigate to the start page (`/v2/regulator-index`)
- [ ] All pages in the new version load correctly
- [ ] Filtering works on manage-registration pages
- [ ] Pagination works correctly
- [ ] Links between pages work
- [ ] Styles are applied correctly (check SCSS is loading)
- [ ] Date detection shows correct last modified date
- [ ] Stable and experimental tabs work (if applicable)
- [ ] Forms submit and redirect correctly

## Troubleshooting

### Version not appearing on index page

- Check that you added the version to the `versions` array in `app/routes.js`
- Verify the version folder exists in `app/views/`
- Check the `path` property matches the folder name exactly

### Routes not working

- Verify the router base path matches the version name: `setupRouter("/v2")`
- Check that you added `require("./routes/v2")` in `app/routes.js`
- Ensure the version is in the `validVersions` array

### Styles not loading

- Verify the SCSS file exists: `app/assets/sass/_v2.scss`
- Check the import is added to `application.scss`
- Verify the class selector matches the version (e.g., `.v2 {`)
- Check that the layout file uses the version class on the body

### 404 Errors

- Verify all file paths use the `{{ version }}` variable, not hardcoded paths
- Check that includes use: `{% include version ~ "/includes/..." %}`
- Ensure template paths in routes use the version variable

### Date not updating

- The date is automatically detected from folder modification times
- If showing old date, try modifying a file in the version folder
- Check that `getVersionDate()` is called correctly in `app/routes.js`

## Related files

**Version-specific:**
- `app/config.json` - **Single source of truth** for version metadata
- `app/routes.js` - Main routing (loads versions from config.json)
- `app/views/layouts/{version}.njk` - Version layout files
- `app/assets/sass/_{version}.scss` - Version styles

**Shared across versions:**
- `app/lib/registration-filtering.js` - Shared filtering logic
- `app/data/submissions.json` - Centralized data
- `app/data/data-loader.js` - Data loading utility
- `app/utils/date-utils.js` - Automatic date detection

**Automation:**
- `scripts/create-version.js` - Version creation script
- `app/views/index.njk` - Index page template

## Benefits of shared architecture

The new shared module architecture provides:

1. **No Code Duplication:** All versions use the same filtering logic
2. **Single Source of Truth:** 
   - Version metadata in `config.json` (not duplicated in routes.js)
   - Bug fixes apply to all versions automatically
3. **Easier Maintenance:** Update one place instead of multiple files
4. **Faster Version Creation:** Script creates minimal version-specific code
5. **Consistent Behavior:** All versions filter and paginate the same way
6. **Flexible Data:** Can override data per version if needed (create `submissions-v2.json`)
7. **Automatic Index Updates:** New versions appear on index page when added to config.json

