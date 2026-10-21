# Screenshot capture tool

<!-- description: How to capture screenshots of every page in a prototype version, or only the pages that have changed. -->

A tool for automatically capturing screenshots of all pages in a GOV.UK Prototype Kit version folder. Useful for documenting prototypes, creating visual change logs, and quality assurance.

This tool uses Playwright for reliable browser automation and screenshot capture.

## Features

- 📸 **Capture all pages** - Screenshot every page in a version folder
- 🔍 **Smart change detection** - Only capture pages that have changed (git-based)
- 📁 **Organised output** - Screenshots saved to your Desktop in dated folders
- 🚀 **Easy to use** - Simple command-line interface with npm scripts
- ⚡ **Fast** - Parallel processing and efficient page discovery

## Prerequisites

- Node.js installed
- The prototype server running (see Usage below)
- Git repository (for change detection mode)

## Installation

The tool uses Playwright, which is installed as a dev dependency:

```bash
npm install
```

This will install Playwright automatically. On first run, Playwright will download browser binaries if needed. You can also install them manually:

```bash
npx playwright install chromium
```

## Usage

### Start the prototype server

**Important:** The prototype server must be running before capturing screenshots.

```bash
npm run dev
```

The server will start at `http://localhost:3000` (default).

### Capture screenshots

#### Option 1: Using npm scripts (recommended)

**Syntax:**
```bash
npm run screenshot -- [version] [mode]
```

**Examples:**
```bash
# Capture all pages in v1
npm run screenshot -- v1 all

# Capture only changed pages in v1
npm run screenshot -- v1 changed

# Capture all pages in baseline version
npm run screenshot -- baseline all

# Capture only changed pages in baseline
npm run screenshot -- baseline changed

# Defaults to v1 and 'all' mode if not specified
npm run screenshot
```

#### Option 2: Using the script directly

**Capture all pages in a specific version:**
```bash
node scripts/screenshot.js [version] [mode]
```

**Examples:**
```bash
# Capture all pages in v1
node scripts/screenshot.js v1 all

# Capture only changed pages in v1
node scripts/screenshot.js v1 changed

# Capture all pages in baseline version
node scripts/screenshot.js baseline all

# Defaults to v1 and 'all' mode if not specified
node scripts/screenshot.js
```

## Modes

### `all` mode
Captures screenshots of **every page** in the specified version folder, regardless of whether it has changed.

**Use when:**
- Creating a complete visual documentation of a version
- Generating screenshots for the first time
- Creating a full visual reference

### `changed` mode
Only captures screenshots of pages that have been modified, based on git status.

**Use when:**
- You've made changes and want to document only what's new
- Creating a visual changelog
- Quick updates after making edits

**How it works:**
- Checks `git diff` for modified files
- Checks `git ls-files --others` for new/untracked files
- Includes pages if:
  - The page file itself has changed
  - Related files have changed (includes, layouts, routes, data files)

## Output

Screenshots are saved to your Desktop in a folder named:
```
prototype-screenshots-{version}-{date}
```

For example:
```
~/Desktop/prototype-screenshots-v1-2024-12-25/
```

Each screenshot is named after the page path:
- `regulator-index.png` (root level page)
- `manage-account-manage-account.png` (section/page)
- `manage-registration-org-registration-details.png`

## Configuration

You can configure the tool by setting environment variables:

### `PROTOTYPE_URL`
Change the server URL if your prototype runs on a different port or host:

```bash
PROTOTYPE_URL=http://localhost:4000 node scripts/screenshot.js v1 all
```

Default: `http://localhost:3000`

### Screenshot Settings

You can modify these in `scripts/screenshot.js`:

- **Viewport size**: Default is 1280x720 pixels
- **Screenshot delay**: Default is 1000ms (1 second) wait after page load
- **Full page**: Screenshots capture the entire page (scrollable content)

## Troubleshooting

### "Server is not running"
**Problem:** The script can't connect to the prototype server.

**Solution:**
1. Make sure the server is running: `npm run dev`
2. Check the server URL matches (default is `http://localhost:3000`)
3. If using a different port, set `PROTOTYPE_URL` environment variable

### "No pages found"
**Problem:** The version folder doesn't exist or has no pages.

**Solution:**
1. Check the version folder exists in `app/views/`
2. Ensure the version name matches exactly (e.g., `v1`, `baseline`)
3. Verify there are `.njk` or `.html` files in the version folder

### "Could not check git status"
**Problem:** Change detection mode can't access git.

**Solution:**
1. Make sure you're in a git repository
2. The tool will still work, but change detection won't function
3. Use `all` mode instead if git isn't available

### Pages fail to capture
**Problem:** Some pages show errors in the output.

**Common causes:**
- Pages that require query parameters (e.g., `?ref=123`) may fail
- Pages that require authentication or session data
- Pages with JavaScript errors
- Pages that redirect

**Solution:**
- Check the page URL manually in your browser
- Review the error message in the console output
- Some pages may need special handling (see Advanced Usage)

### Screenshots are blank or incomplete
**Problem:** Screenshots don't show content properly.

**Solution:**
1. Increase the `SCREENSHOT_DELAY` in the script (default 1000ms)
2. Check if the page has slow-loading content
3. Verify the page renders correctly in a browser

## Advanced usage

### Custom viewport sizes

Edit `scripts/screenshot.js` to change viewport dimensions:

```javascript
const VIEWPORT_WIDTH = 1920;  // Desktop
const VIEWPORT_HEIGHT = 1080;
```

### Handling pages with query parameters

Some pages require query parameters. You can extend the script to handle these:

```javascript
// In getPageList function, add special cases:
if (pageName === 'org-registration-details') {
  pages.push({
    url: `/${versionPath}/${item}/${pageName}?ref=EXAMPLE123`,
    name: `${item}/${pageName}`,
    filePath: path.join(itemPath, file)
  });
}
```

### Batch processing multiple versions

Create a simple script to capture all versions:

```bash
#!/bin/bash
for version in v1 baseline; do
  node scripts/screenshot.js $version all
done
```

## Tips

- **Run in background**: Start the server in one terminal, run screenshots in another
- **Organise by date**: Screenshots are automatically organised by date
- **Review before committing**: Use `changed` mode to see what's different
- **Full page capture**: Screenshots include all scrollable content automatically

## File structure

```
scripts/
  ├── screenshot.js    # Main screenshot tool
  └── README.md        # This file
```

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the console output for error messages
3. Verify your prototype server is running correctly
4. Check that all dependencies are installed

---

**Note:** This tool is designed for the GOV.UK Prototype Kit and follows the version folder structure used in this prototype.

