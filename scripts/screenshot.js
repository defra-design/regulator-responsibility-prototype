#!/usr/bin/env node

/**
 * Screenshot capture script for GOV.UK Prototype Kit
 * 
 * Captures screenshots of all pages in a version folder.
 * Can capture all pages or only pages with changes (git-based).
 * Uses Playwright for reliable browser automation.
 * 
 * Usage:
 *   node scripts/screenshot.js [version] [mode]
 * 
 * Examples:
 *   node scripts/screenshot.js v1 all        # Capture all pages in v1
 *   node scripts/screenshot.js v1 changed    # Capture only changed pages in v1
 *   node scripts/screenshot.js v1            # Defaults to 'all' mode
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const os = require('os');

// Configuration
const SERVER_URL = process.env.PROTOTYPE_URL || 'http://localhost:3000';
const VIEWPORT_WIDTH = 1280;
const VIEWPORT_HEIGHT = 720;
const DEVICE_SCALE_FACTOR = 2; // 2x for retina/high-DPI screenshots

// Get command line arguments
const version = process.argv[2] || 'v1';
const mode = process.argv[3] || 'all';

// Get desktop path
const desktopPath = path.join(os.homedir(), 'Desktop');
const screenshotDir = path.join(desktopPath, `prototype-screenshots-${version}-${new Date().toISOString().split('T')[0]}`);

/**
 * Get all pages in a version folder
 */
function getPageList(versionPath) {
  const pages = [];
  const viewsPath = path.join(__dirname, '..', 'app', 'views', versionPath);
  
  if (!fs.existsSync(viewsPath)) {
    console.error(`Version folder not found: ${viewsPath}`);
    return pages;
  }
  
  try {
    const items = fs.readdirSync(viewsPath);
    
    items.forEach(item => {
      const itemPath = path.join(viewsPath, item);
      const stats = fs.statSync(itemPath);
      
      if (item === 'includes' || item === 'layouts') {
        return;
      }
      
      if (stats.isFile() && (item.endsWith('.njk') || item.endsWith('.html'))) {
        const pageName = item.replace('.njk', '').replace('.html', '');
        pages.push({
          url: `/${versionPath}/${pageName}`,
          name: pageName,
          filePath: itemPath
        });
      } else if (stats.isDirectory()) {
        try {
          const sectionFiles = fs.readdirSync(itemPath);
          sectionFiles.forEach(file => {
            if (file.endsWith('.njk') || file.endsWith('.html')) {
              const pageName = file.replace('.njk', '').replace('.html', '');
              pages.push({
                url: `/${versionPath}/${item}/${pageName}`,
                name: `${item}/${pageName}`,
                filePath: path.join(itemPath, file)
              });
            }
          });
        } catch (err) {
          // Skip if can't read
        }
      }
    });
  } catch (err) {
    console.error(`Error scanning ${versionPath}:`, err.message);
  }
  
  return pages;
}

/**
 * Get list of changed files from git
 */
function getChangedFiles() {
  try {
    const output = execSync('git diff --name-only HEAD', { encoding: 'utf8', cwd: path.join(__dirname, '..') });
    const changedFiles = output.trim().split('\n').filter(file => file);
    const untrackedOutput = execSync('git ls-files --others --exclude-standard', { encoding: 'utf8', cwd: path.join(__dirname, '..') });
    const untrackedFiles = untrackedOutput.trim().split('\n').filter(file => file);
    return [...changedFiles, ...untrackedFiles];
  } catch (err) {
    return [];
  }
}

/**
 * Filter pages to only include those with changes
 */
function filterChangedPages(pages, changedFiles) {
  if (changedFiles.length === 0) {
    return [];
  }
  
  return pages.filter(page => {
    const relativePath = path.relative(path.join(__dirname, '..'), page.filePath);
    if (changedFiles.includes(relativePath)) {
      return true;
    }
    
    const viewsPath = path.join(__dirname, '..', 'app', 'views');
    const relativeViewsPath = path.relative(viewsPath, page.filePath);
    
    if (relativeViewsPath.startsWith(version)) {
      const includeChanged = changedFiles.some(file => 
        file.includes(`app/views/${version}/includes`) || 
        file.includes(`app/routes/${version}`) ||
        file.includes(`app/data`)
      );
      if (includeChanged) {
        return true;
      }
    }
    
    return false;
  });
}

/**
 * Main function
 */
async function main() {
  console.log(`\n📸 Screenshot Capture Tool`);
  console.log(`Version: ${version}`);
  console.log(`Mode: ${mode}`);
  console.log(`Server: ${SERVER_URL}\n`);
  
  // Get all pages
  console.log('📋 Discovering pages...');
  const allPages = getPageList(version);
  console.log(`Found ${allPages.length} pages\n`);
  
  if (allPages.length === 0) {
    console.error('No pages found. Exiting.');
    process.exit(1);
  }
  
  // Filter pages based on mode
  let pagesToCapture = allPages;
  if (mode === 'changed') {
    console.log('🔍 Checking for changed files...');
    const changedFiles = getChangedFiles();
    console.log(`Found ${changedFiles.length} changed files\n`);
    
    pagesToCapture = filterChangedPages(allPages, changedFiles);
    
    if (pagesToCapture.length === 0) {
      console.log('✅ No pages with changes found. Nothing to capture.');
      process.exit(0);
    }
    
    console.log(`📝 Found ${pagesToCapture.length} pages with changes:\n`);
    pagesToCapture.forEach(page => {
      console.log(`  - ${page.url}`);
    });
    console.log('');
  } else {
    console.log(`📝 Will capture all ${pagesToCapture.length} pages:\n`);
    pagesToCapture.forEach(page => {
      console.log(`  - ${page.url}`);
    });
    console.log('');
  }
  
  // Create output directory
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }
  console.log(`📁 Screenshots will be saved to: ${screenshotDir}\n`);
  
  // Launch browser
  console.log('🌐 Launching browser...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT },
    deviceScaleFactor: DEVICE_SCALE_FACTOR
  });
  console.log('✅ Browser ready (retina resolution enabled)\n');
  
  // Capture screenshots
  console.log('📸 Starting screenshot capture...\n');
  let successCount = 0;
  let failCount = 0;
  
  for (let i = 0; i < pagesToCapture.length; i++) {
    const pageInfo = pagesToCapture[i];
    const fileName = pageInfo.name.replace(/\//g, '-') + '.png';
    const outputPath = path.join(screenshotDir, fileName);
    
    console.log(`[${i + 1}/${pagesToCapture.length}] ${pageInfo.url}`);
    
    const page = await context.newPage();
    
    try {
      console.log(`    Navigating...`);
      await page.goto(`${SERVER_URL}${pageInfo.url}`, {
        waitUntil: 'load',
        timeout: 15000
      });
      
      // Wait a moment for any dynamic content
      await page.waitForTimeout(1000);
      
      console.log(`    Taking screenshot...`);
      await page.screenshot({
        path: outputPath,
        fullPage: true
      });
      
      console.log(`    ✅ Saved: ${fileName}\n`);
      successCount++;
    } catch (err) {
      console.error(`    ❌ Error: ${err.message}\n`);
      failCount++;
    } finally {
      await page.close();
    }
    
    // Small delay between screenshots
    if (i < pagesToCapture.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }
  
  await browser.close();
  
  // Summary
  console.log('\n' + '='.repeat(50));
  console.log('📊 Summary');
  console.log('='.repeat(50));
  console.log(`Total pages: ${pagesToCapture.length}`);
  console.log(`✅ Successful: ${successCount}`);
  console.log(`❌ Failed: ${failCount}`);
  console.log(`📁 Output directory: ${screenshotDir}`);
  console.log('='.repeat(50) + '\n');
  
  if (failCount > 0) {
    process.exit(1);
  }
}

main().catch(err => {
  console.error('\n❌ Fatal error:', err);
  process.exit(1);
});

