#!/usr/bin/env node

/**
 * Version Creation Script for GOV.UK Prototype Kit
 * 
 * Automates the creation of a new version folder by duplicating an existing version
 * and updating all necessary paths, routes, and configuration files.
 * 
 * Usage:
 *   node scripts/create-version.js <version> <displayName> [description] [sourceVersion]
 * 
 * Examples:
 *   node scripts/create-version.js v2 "Release 18" "New features and improvements"
 *   node scripts/create-version.js v3 "Release 19" "Bug fixes" v2
 * 
 * Parameters:
 *   version        - Version folder name (e.g., "v2", "v3")
 *   displayName    - Display name for the version (e.g., "Release 18")
 *   description    - Optional description of changes (default: "New version")
 *   sourceVersion  - Source version to copy from (default: "v1")
 */

const fs = require('fs');
const path = require('path');

// Get command line arguments
const args = process.argv.slice(2);

// Show help if no arguments or --help flag
if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
  console.log(`
Usage: node scripts/create-version.js <version> <displayName> [description] [sourceVersion]

Arguments:
  version        Version folder name (e.g., "v2", "v3")
  displayName    Display name for the version (e.g., "Release 18")
  description    Optional description of changes (default: "New version")
  sourceVersion  Optional source version to copy from (default: "v1")
                 Specify this as the 4th argument to copy from a different version

Examples:
  # Basic usage (create v2 from v1 with description)
  node scripts/create-version.js v2 "Release 18" "Description of changes"
  
  # Create v2 from v1 (default source)
  node scripts/create-version.js v2 "Release 18" "New features and improvements"
  
  # Create v3 from v2 (specify source version as 4th argument)
  node scripts/create-version.js v3 "Release 19" "Bug fixes" v2
  
  # Create v4 from v3
  node scripts/create-version.js v4 "Release 20" "Latest updates" v3
  
  # Minimal usage (uses defaults: description="New version", sourceVersion="v1")
  node scripts/create-version.js v2 "Release 18"
`);
  process.exit(0);
}

// Parse arguments
const version = args[0];
const displayName = args[1] || version;
const description = args[2] || 'New version';
// Source version: Specify as 4th argument (e.g., "v2" to copy from v2 instead of default v1)
// If not provided, defaults to "v1"
const sourceVersion = args[3] || 'v1';

// Validate version name format
if (!/^[a-z0-9]+$/i.test(version)) {
  console.error('❌ Error: Version name must contain only letters and numbers (e.g., "v2", "v3")');
  process.exit(1);
}

// Get the app directory (parent of scripts directory)
const appDir = path.join(__dirname, '..', 'app');
const viewsDir = path.join(appDir, 'views');
const routesDir = path.join(appDir, 'routes');
const sassDir = path.join(appDir, 'assets', 'sass');
const layoutsDir = path.join(viewsDir, 'layouts');
const routesJsPath = path.join(appDir, 'routes.js');
const docsDir = path.join(appDir, 'docs');
const changelogPath = path.join(docsDir, 'CHANGELOG.md');

// Validation
function validateInputs() {
  const errors = [];

  // Check if version already exists
  const viewsVersionPath = path.join(viewsDir, version);
  const routesVersionPath = path.join(routesDir, version);
  if (fs.existsSync(viewsVersionPath)) {
    errors.push(`Views folder already exists: ${viewsVersionPath}`);
  }
  if (fs.existsSync(routesVersionPath)) {
    errors.push(`Routes folder already exists: ${routesVersionPath}`);
  }

  // Check if source version exists
  const sourceViewsPath = path.join(viewsDir, sourceVersion);
  const sourceRoutesPath = path.join(routesDir, sourceVersion);
  if (!fs.existsSync(sourceViewsPath)) {
    errors.push(`Source views folder not found: ${sourceViewsPath}`);
  }
  if (!fs.existsSync(sourceRoutesPath)) {
    errors.push(`Source routes folder not found: ${sourceRoutesPath}`);
  }

  // Check if source SCSS exists
  const sourceScssPath = path.join(sassDir, `_${sourceVersion}.scss`);
  if (!fs.existsSync(sourceScssPath)) {
    errors.push(`Source SCSS file not found: ${sourceScssPath}`);
  }

  // Check if source layout file exists
  const sourceLayoutPath = path.join(layoutsDir, `${sourceVersion}.njk`);
  if (!fs.existsSync(sourceLayoutPath)) {
    errors.push(`Source layout file not found: ${sourceLayoutPath}`);
  }

  // Check if routes.js exists
  if (!fs.existsSync(routesJsPath)) {
    errors.push(`routes.js not found: ${routesJsPath}`);
  }

  if (errors.length > 0) {
    console.error('❌ Validation errors:');
    errors.forEach(error => console.error(`   - ${error}`));
    process.exit(1);
  }
}

// Recursively copy directory
function copyDirectory(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// Update file content by replacing strings
function updateFileContent(filePath, replacements) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;

  for (const [search, replace] of Object.entries(replacements)) {
    if (content.includes(search)) {
      content = content.replace(new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), replace);
      modified = true;
    }
  }

  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    return true;
  }
  return false;
}

// Main execution
function main() {
  console.log(`\n🚀 Creating new version: ${version}`);
  console.log(`   Display name: ${displayName}`);
  console.log(`   Description: ${description}`);
  console.log(`   Source version: ${sourceVersion} (copying from app/views/${sourceVersion} and app/routes/${sourceVersion})\n`);

  // Validate inputs
  validateInputs();

  const createdFiles = [];
  const modifiedFiles = [];

  try {
    // 1. Copy views folder
    console.log('📁 Copying views folder...');
    const sourceViewsPath = path.join(viewsDir, sourceVersion);
    const destViewsPath = path.join(viewsDir, version);
    copyDirectory(sourceViewsPath, destViewsPath);
    createdFiles.push(`app/views/${version}/`);

    // 2. Copy routes folder
    console.log('📁 Copying routes folder...');
    const sourceRoutesPath = path.join(routesDir, sourceVersion);
    const destRoutesPath = path.join(routesDir, version);
    copyDirectory(sourceRoutesPath, destRoutesPath);
    createdFiles.push(`app/routes/${version}/`);

    // 3. Create SCSS file
    console.log('🎨 Creating SCSS file...');
    const sourceScssPath = path.join(sassDir, `_${sourceVersion}.scss`);
    const destScssPath = path.join(sassDir, `_${version}.scss`);
    let scssContent = fs.readFileSync(sourceScssPath, 'utf8');
    
    // Replace class selector (e.g., .v1 { to .v2 {)
    scssContent = scssContent.replace(
      new RegExp(`\\.${sourceVersion}\\s*\\{`, 'g'),
      `.${version} {`
    );
    
    fs.writeFileSync(destScssPath, scssContent, 'utf8');
    createdFiles.push(`app/assets/sass/_${version}.scss`);

    // 4. Copy layout file
    console.log('📄 Creating layout file...');
    const sourceLayoutPath = path.join(layoutsDir, `${sourceVersion}.njk`);
    const destLayoutPath = path.join(layoutsDir, `${version}.njk`);
    fs.copyFileSync(sourceLayoutPath, destLayoutPath);
    createdFiles.push(`app/views/layouts/${version}.njk`);

    // 5. Add version configuration to config.json
    console.log('⚙️  Adding version configuration...');
    const configPath = path.join(appDir, 'config.json');
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    
    if (!config.versions) {
      config.versions = {};
    }
    
    // Calculate order: Find the lowest order number and subtract 1 to make this the newest
    // This ensures new versions appear first on the index page
    const existingOrders = Object.values(config.versions).map(v => v.order || 999);
    const lowestOrder = Math.min(...existingOrders);
    const newOrder = lowestOrder > 1 ? lowestOrder - 1 : 1;
    
    config.versions[version] = {
      displayName: displayName,
      description: description,
      order: newOrder
    };
    
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
    modifiedFiles.push('app/config.json');

    // 7. Update all route files to replace version references
    console.log('🔧 Updating route files...');
    const routeFiles = fs.readdirSync(destRoutesPath);
    let updatedRouteFiles = [];
    
    for (const file of routeFiles) {
      if (file.endsWith('.js')) {
        const routeFilePath = path.join(destRoutesPath, file);
        const routeUpdate = updateFileContent(routeFilePath, {
          // Update setupRouter path
          [`setupRouter("/${sourceVersion}")`]: `setupRouter("/${version}")`,
          // Update hardcoded version constants
          [`const version = "${sourceVersion}"`]: `const version = "${version}"`,
          [`const version = '${sourceVersion}'`]: `const version = '${version}'`,
          // Update template paths in render calls
          [`'${sourceVersion}/`]: `'${version}/`,
          [`"${sourceVersion}/`]: `"${version}/`,
          // Update URL paths in redirects and routes
          [`/${sourceVersion}/`]: `/${version}/`,
          // Update comment references (specific patterns only)
          [`// ${sourceVersion.toUpperCase()}`]: `// ${version.toUpperCase()}`,
          [`* ${sourceVersion.toUpperCase()}`]: `* ${version.toUpperCase()}`,
          [`# ${sourceVersion.toUpperCase()}`]: `# ${version.toUpperCase()}`,
          // Update loadSubmissions version parameter
          [`loadSubmissions(${sourceVersion})`]: `loadSubmissions(${version})`,
          [`loadSubmissions("${sourceVersion}")`]: `loadSubmissions("${version}")`,
          [`loadSubmissions('${sourceVersion}')`]: `loadSubmissions('${version}')`
        });
        if (routeUpdate) {
          updatedRouteFiles.push(file);
        }
      }
    }
    
    if (updatedRouteFiles.length > 0) {
      updatedRouteFiles.forEach(file => {
        modifiedFiles.push(`app/routes/${version}/${file}`);
      });
      console.log(`   ✓ Updated ${updatedRouteFiles.length} route file(s): ${updatedRouteFiles.join(', ')}`);
    }

    // 8. Update application.scss to import new SCSS
    console.log('🔧 Updating application.scss...');
    const applicationScssPath = path.join(sassDir, 'application.scss');
    let scssAppContent = fs.readFileSync(applicationScssPath, 'utf8');
    
    // Check if import already exists
    const importPattern = new RegExp(`@import\\s+"${version}\\.scss";`, 'g');
    if (!importPattern.test(scssAppContent)) {
      // Find the last @import statement and add after it
      const lastImportMatch = scssAppContent.match(/@import\s+"[^"]+";/g);
      if (lastImportMatch) {
        const lastImport = lastImportMatch[lastImportMatch.length - 1];
        const insertIndex = scssAppContent.indexOf(lastImport) + lastImport.length;
        scssAppContent = scssAppContent.slice(0, insertIndex) + 
                        `\n@import "${version}.scss";` + 
                        scssAppContent.slice(insertIndex);
        fs.writeFileSync(applicationScssPath, scssAppContent, 'utf8');
        modifiedFiles.push('app/assets/sass/application.scss');
      }
    }

    // 10. Update routes.js
    console.log('🔧 Updating routes.js...');
    let routesJsContent = fs.readFileSync(routesJsPath, 'utf8');

    // Note: Version metadata is now loaded from config.json automatically in routes.js
    // The index route reads from config.versions, so no manual array updates needed

    // Add to validVersions array
    const validVersionsPattern = /const validVersions = \[([^\]]+)\]/;
    const validVersionsMatch = routesJsContent.match(validVersionsPattern);
    if (validVersionsMatch) {
      const currentVersions = validVersionsMatch[1];
      if (!currentVersions.includes(`'${version}'`)) {
        const newValidVersions = currentVersions.trim() + `, '${version}'`;
        routesJsContent = routesJsContent.replace(
          validVersionsPattern,
          `const validVersions = [${newValidVersions}]`
        );
      }
    }

    // Add require statement
    const requirePattern = /require\(["']\.\/routes\/([^"']+)["']\);/g;
    const lastRequireMatch = [...routesJsContent.matchAll(requirePattern)].pop();
    if (lastRequireMatch) {
      const insertIndex = lastRequireMatch.index + lastRequireMatch[0].length;
      routesJsContent = routesJsContent.slice(0, insertIndex) + 
                       `\nrequire("./routes/${version}");` + 
                       routesJsContent.slice(insertIndex);
    }

    fs.writeFileSync(routesJsPath, routesJsContent, 'utf8');
    modifiedFiles.push('app/routes.js');

    // 11. Create VERSION.md in the new views folder
    console.log('📝 Creating VERSION.md...');
    const today = new Date();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    const dateStr = `${today.getDate()} ${monthNames[today.getMonth()]} ${today.getFullYear()}`;
    const monthYear = `${monthNames[today.getMonth()]} ${today.getFullYear()}`;

    const versionMd = `# ${displayName} (${version})

${description}

## What this version explores

- *Add key features and ideas being explored*

## Key pages

| Page | Path | Purpose |
|---|---|---|
| *Page name* | /${version}/*page* | *Purpose* |

## Route files

- \`app/routes/${version}/index.js\` — Router setup

## Data dependencies

- *List data files used by this version*

## Design variants

- *List any design variant files (--variant-name suffix)*

## Change log

| Date | Change |
|---|---|
| ${dateStr} | Initial version created from ${sourceVersion} |
`;

    const versionMdPath = path.join(viewsDir, version, 'VERSION.md');
    fs.writeFileSync(versionMdPath, versionMd, 'utf8');
    createdFiles.push(`app/views/${version}/VERSION.md`);

    // 12. Append entry to CHANGELOG.md
    console.log('📝 Updating CHANGELOG.md...');
    const changelogEntry = `\n## ${version} — ${displayName}\n\n**Created:** ${monthYear} | **Source:** ${sourceVersion}\n\n- *Add key features as they are built*\n\n---\n`;

    if (fs.existsSync(changelogPath)) {
      let changelogContent = fs.readFileSync(changelogPath, 'utf8');
      // Insert new entry after the intro paragraph (after first ---)
      const firstDivider = changelogContent.indexOf('\n---\n');
      if (firstDivider !== -1) {
        changelogContent = changelogContent.slice(0, firstDivider + 5) +
                          changelogEntry +
                          changelogContent.slice(firstDivider + 5);
      } else {
        changelogContent += changelogEntry;
      }
      fs.writeFileSync(changelogPath, changelogContent, 'utf8');
    } else {
      const newChangelog = `# Version changelog\n\nHigh-level record of what each prototype version explores. Updated when versions are created or significant features are added.\n\n---\n${changelogEntry}`;
      fs.writeFileSync(changelogPath, newChangelog, 'utf8');
    }
    modifiedFiles.push('app/docs/CHANGELOG.md');

    // Success message
    console.log('\n✅ Version created successfully!\n');
    console.log('Created files:');
    createdFiles.forEach(file => console.log(`   ✓ ${file}`));
    console.log('\nModified files:');
    modifiedFiles.forEach(file => console.log(`   ✓ ${file}`));
    console.log('\n📝 Next steps:');
    console.log(`   1. Review the changes in app/routes.js and app/config.json`);
    console.log(`   2. The new version uses shared filtering logic from app/lib/registration-filtering.js`);
    console.log(`   3. Data is loaded from app/data/submissions.json (centralized)`);
    console.log(`   4. Test the new version by visiting: http://localhost:3000/${version}/regulator-index`);
    console.log(`   5. Verify all pages load correctly`);
    console.log(`   6. Check that styles are applied (verify SCSS is working)`);
    console.log(`   7. Test filtering and pagination functionality\n`);

  } catch (error) {
    console.error('\n❌ Error creating version:');
    console.error(error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run the script
main();

