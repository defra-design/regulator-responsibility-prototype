# Creating a New Version Folder

The version creation tool automates the process of creating a new version of your prototype by duplicating an existing version and updating all necessary configuration files.

## TLDR - Quick Start with Automation Script

**Want to create a new version quickly?** Use the automation script:

```bash
node scripts/create-version.js v2 "Release 18" "Description of changes" v1
```

**What it does:**
- ✅ Copies all views and routes from the source version (default: `v1`)
- ✅ Creates a new SCSS file with the correct version class
- ✅ Creates a new layout file for the version
- ✅ Updates all necessary files (`routes.js`, router paths, version constants)
- ✅ Adds the new version to the index page automatically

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
1. Test the new version by visiting: `http://localhost:3000/v2/regulator-index`
2. Verify all pages load correctly
3. Check that styles are applied
4. Test filtering and pagination functionality

That's it! The script handles everything automatically. See the [Manual Steps](#manual-steps) section below if you prefer to do it manually or need to understand what the script does.


This guide explains how to create a new version folder for the prototype, ensuring all paths, logic, and functionality work correctly in the new version.

## Overview

Version folders allow you to maintain multiple iterations of the prototype simultaneously. Each version has its own:
- Views (templates and includes)
- Routes (handling logic)
- Styles (SCSS files)
- Independent functionality

The most recent version appears at the top of the index page with stable/experimental tabs, while previous versions are shown in an accordion.

## Prerequisites

Before creating a new version, ensure you have:
- Node.js installed
- The prototype kit running successfully
- A source version to copy from (typically `v1`)
- Understanding of what changes you want to make in the new version

## Manual Steps

### 1. Duplicate Views Folder

Copy the entire views folder from your source version:

```bash
cp -r app/views/v1 app/views/v2
```

Replace `v1` with your source version and `v2` with your new version name.

### 2. Duplicate Routes Folder

Copy the entire routes folder from your source version:

```bash
cp -r app/routes/v1 app/routes/v2
```

### 3. Create New SCSS File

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
     @import "baseline.scss";
     @import "v1.scss";
     @import "v2.scss";  // Add this line
     ```

### 4. Create Layout File

Each version needs its own layout file in `app/views/layouts/`:

1. Copy the source version's layout file:
   ```bash
   cp app/views/layouts/v1.njk app/views/layouts/v2.njk
   ```

2. No content changes needed - the layout file uses the `version` variable dynamically, so it will work automatically with the new version.

**Note:** Views reference layouts using `{% extends "layouts/" + version + ".html" %}`, which means each version must have a corresponding layout file (e.g., `v1.njk` for v1, `v2.njk` for v2).

### 5. Update `app/routes.js`

You need to make three updates to `app/routes.js`:

#### a. Add Version to `versions` Array

Add your new version at the **top** of the `versions` array (most recent first):

```javascript
const versions = [
  {
    name: 'Release 18',  // Your display name
    path: 'v2',          // Your version folder name
    date: getVersionDate('v2', __dirname),
    description: 'Your description here',
    startPage: 'v2/regulator-index'
  },
  {
    name: 'Release 17',
    path: 'v1',
    // ... existing versions
  }
];
```

#### b. Add Version to `validVersions` Array

Add your version to the `validVersions` array:

```javascript
const validVersions = ['baseline', 'v1', 'v2', 'v3', 'v4', 'v5'];
```

#### c. Add Route Handler

Add a require statement at the bottom of the file:

```javascript
require("./routes/baseline.js");
require("./routes/v1");
require("./routes/v2");  // Add this line
```

### 6. Update Router Base Path

In your new routes file (`app/routes/v2/index.js`), update the router setup:

```javascript
// Change this:
const router = govukPrototypeKit.requests.setupRouter("/v1");

// To this:
const router = govukPrototypeKit.requests.setupRouter("/v2");
```

### 7. Update Version Constant

In the same file (`app/routes/v2/index.js`), update the version constant:

```javascript
// Change this:
const version = "v1";

// To this:
const version = "v2";
```

## What Gets Copied

When you duplicate the folders, the following structure is copied:

**Views folder (`app/views/v2/`):**
- All `.njk` template files
- `includes/` folder with all partial templates
- All subdirectories (e.g., `manage-registration/`, `manage-account/`)

**Layout file (`app/views/layouts/v2.njk`):**
- Version-specific layout file (copied from source version)

**Routes folder (`app/routes/v2/`):**
- `index.js` - Main route handler
- `registration-filtering.js` - Filtering logic (already uses dynamic paths)
- `registration-submissions-data.js` - Data file

## What Needs Manual Updates

After copying, you must manually update:

1. **`app/routes/v2/index.js`**:
   - Router base path: `setupRouter("/v2")`
   - Version constant: `const version = "v2"`

2. **`app/assets/sass/_v2.scss`**:
   - Class selector: `.v2 {` (instead of `.v1 {`)

3. **`app/assets/sass/application.scss`**:
   - Add import: `@import "v2.scss";`

4. **`app/views/layouts/v2.njk`**:
   - Copy from source version layout file
   - No content changes needed (uses `version` variable dynamically)

5. **`app/routes.js`**:
   - Add version to `versions` array
   - Add version to `validVersions` array
   - Add `require("./routes/v2")`

**Note:** The `registration-filtering.js` file already uses dynamic paths, so no changes are needed there.

## Testing Checklist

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

### Version Not Appearing on Index Page

- Check that you added the version to the `versions` array in `app/routes.js`
- Verify the version folder exists in `app/views/`
- Check the `path` property matches the folder name exactly

### Routes Not Working

- Verify the router base path matches the version name: `setupRouter("/v2")`
- Check that you added `require("./routes/v2")` in `app/routes.js`
- Ensure the version is in the `validVersions` array

### Styles Not Loading

- Verify the SCSS file exists: `app/assets/sass/_v2.scss`
- Check the import is added to `application.scss`
- Verify the class selector matches the version (e.g., `.v2 {`)
- Check that the layout file uses the version class on the body

### 404 Errors

- Verify all file paths use the `{{ version }}` variable, not hardcoded paths
- Check that includes use: `{% include version ~ "/includes/..." %}`
- Ensure template paths in routes use the version variable

### Date Not Updating

- The date is automatically detected from folder modification times
- If showing old date, try modifying a file in the version folder
- Check that `getVersionDate()` is called correctly in `app/routes.js`

## Related Files

- `app/routes.js` - Main routing and version configuration
- `app/utils/date-utils.js` - Automatic date detection
- `app/views/index.njk` - Index page template
- `scripts/create-version.js` - Automation script

