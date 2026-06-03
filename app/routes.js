// ============================================
// MAIN ROUTES FILE - GOV.UK PROTOTYPE KIT
// ============================================
//
// This file handles:
// 1. Dynamic page discovery and listing for the index page
// 2. Automatic version detection from URL paths
// 3. Separation of stable and experimental pages
// 4. Routing to version-specific route handlers
//
// For guidance on creating routes see:
// https://prototype-kit.service.gov.uk/docs/create-routes
//

const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter();
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');
const { featureDelta } = require('./lib/iterations');

// Sanitise rendered markdown HTML to prevent XSS
function sanitiseHtml (html) {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^>]*>.*?<\/iframe>/gi, '')
    .replace(/<object\b[^>]*>.*?<\/object>/gi, '')
    .replace(/<embed\b[^>]*>/gi, '')
    .replace(/\bon\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/\bon\w+\s*=\s*\S+/gi, '')
    .replace(/javascript\s*:/gi, 'nojavascript:')
    .replace(/vbscript\s*:/gi, 'novbscript:')
    .replace(/data\s*:\s*text\/html/gi, 'nodata:text/html')
}

// Configure marked to add id attributes to headings for anchor links
const renderer = new marked.Renderer();
renderer.heading = function ({ tokens, depth }) {
  const text = this.parser.parseInline(tokens);
  const raw = tokens.map(t => t.raw || t.text || '').join('');
  const slug = raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
  return `<h${depth} id="${slug}">${text}</h${depth}>`;
};
marked.use({ renderer });

const { getVersionDate } = require('./utils/date-utils');
const { findSnapshotBundles } = require('./utils/find-snapshot-bundles');
const config = require('./config.json');
const journeys = require('./data/journeys.json');

// ============================================
// HELPER FUNCTIONS - PAGE IDENTIFICATION
// ============================================

/**
 * Checks if a filename represents an experimental page
 * 
 * Experimental pages are identified by the `_experiment` suffix in their filename.
 * This allows the system to separate stable (production-ready) pages from
 * experimental (work-in-progress) pages for display in tabs on the index page.
 * 
 * @param {string} filename - The filename to check (e.g., "manage-registration_experiment.njk")
 * @returns {boolean} - True if the filename contains the `_experiment` suffix
 * 
 * @example
 * isExperimental("manage-registration_experiment.njk") // returns true
 * isExperimental("manage-registration.njk") // returns false
 */
function isExperimental(filename) {
  const upperFilename = filename.toUpperCase();
  // Check for _EXPERIMENT suffix before file extension
  return upperFilename.includes('_EXPERIMENT');
}

/**
 * Removes experimental suffixes from a page name for clean display
 * 
 * This function cleans up page names by removing the `_experiment` marker so they
 * display nicely in the UI. For example:
 * - "manage-registration_experiment" becomes "Manage Registration"
 * 
 * It also formats the name by capitalizing each word (Title Case).
 * 
 * @param {string} pageName - The page name to clean (without file extension)
 * @returns {string} - The cleaned and formatted page name
 * 
 * @example
 * cleanPageName("manage-registration_experiment") // returns "Manage Registration"
 * cleanPageName("my-test-page") // returns "My Test Page"
 */
function cleanPageName(pageName) {
  // Remove experimental suffix (case-insensitive, with optional separator)
  // Handles "name_experiment" and "name-experiment" patterns
  const cleaned = pageName.replace(/[-_]?experiment/i, '');
  return cleaned
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// ============================================
// PAGE DISCOVERY FUNCTION
// ============================================

/**
 * Scans a version directory and builds a structured list of all pages
 * 
 * This function automatically discovers all pages in a version folder by:
 * 1. Scanning the directory structure
 * 2. Identifying stable vs experimental pages
 * 3. Organizing pages into root-level and section-based groups
 * 4. Building URLs and display names for each page
 * 
 * The returned structure separates pages into stable and experimental arrays,
 * which allows the index page to display them in separate tabs.
 * 
 * Directory Structure Example:
 *   views/v1/
 *     ├── page.njk                    → root stable page
 *     ├── page_experiment.njk         → root experimental page
 *     └── manage-registration/
 *         ├── manage-registration.njk → section stable page
 *         └── manage-registration_experiment.njk → section experimental page
 * 
 * @param {string} versionPath - The version folder path (e.g., "v1", "baseline")
 * @returns {Object} - Structured page list with the following format:
 *   {
 *     root: {
 *       stable: [{ url: "v1/page", name: "Page" }, ...],
 *       experimental: [{ url: "v1/page_experiment", name: "Page" }, ...]
 *     },
 *     sections: {
 *       "Manage Registration": {
 *         stable: [{ url: "v1/manage-registration/page", name: "Page" }, ...],
 *         experimental: [{ url: "v1/manage-registration/page_experiment", name: "Page" }, ...]
 *       },
 *       ...
 *     }
 *   }
 * 
 * @example
 * const pages = getPageList("v1");
 * // Returns structured object with all discovered pages
 */
function getPageList(versionPath) {
  // Initialize the pages structure with separate arrays for stable and experimental pages
  const pages = {
    root: {
      stable: [],
      experimental: []
    },
    sections: {}
  };
  
  try {
    // Build the full path to the version's views directory
    // e.g., /path/to/app/views/v1
    const fullPath = path.join(__dirname, 'views', versionPath);
    
    // Get all items (files and folders) in the version directory
    const items = fs.readdirSync(fullPath);
    
    // Process each item in the directory
    items.forEach(item => {
      const itemPath = path.join(fullPath, item);
      const stats = fs.statSync(itemPath);
      
      // Skip special folders that aren't pages
      // - includes: Contains reusable template components
      // - layouts: Contains base page layouts
      // - archive: Contains retired experiment/variant files
      if (item === 'includes' || item === 'layouts' || item === 'archive') {
        return;
      }
      
      // Handle root-level page files (files directly in the version folder)
      if (stats.isFile() && (item.endsWith('.njk') || item.endsWith('.html'))) {
        // Extract page name by removing file extension
        const pageName = item.replace('.njk', '').replace('.html', '');
        // Check if this is an experimental page
        const isExp = isExperimental(item);
        // Clean the name for display (remove experimental suffix, format nicely)
        const displayName = cleanPageName(pageName);
        
        // Create page object with URL and display name
        const pageObj = {
          url: `${versionPath}/${pageName}`,
          name: displayName
        };
        
        // Add to appropriate array (stable or experimental)
        if (isExp) {
          pages.root.experimental.push(pageObj);
        } else {
          pages.root.stable.push(pageObj);
        }
      } 
      // Handle section directories (folders containing multiple pages)
      else if (stats.isDirectory()) {
        // Initialize section structure with separate arrays for stable/experimental
        const sectionPages = {
          stable: [],
          experimental: []
        };
        const sectionPath = path.join(itemPath);
        
        try {
          // Get all files in the section directory
          const sectionFiles = fs.readdirSync(sectionPath);
          
          // Process each file in the section
          sectionFiles.forEach(file => {
            // Only process template files
            if (file.endsWith('.njk') || file.endsWith('.html')) {
              // Extract page name and determine if experimental
              const pageName = file.replace('.njk', '').replace('.html', '');
              const isExp = isExperimental(file);
              const displayName = cleanPageName(pageName);
              
              // Create page object with full path including section name
              const pageObj = {
                url: `${versionPath}/${item}/${pageName}`,
                name: displayName
              };
              
              // Add to appropriate array
              if (isExp) {
                sectionPages.experimental.push(pageObj);
              } else {
                sectionPages.stable.push(pageObj);
              }
            }
          });
          
          // Only add section to the list if it contains at least one page
          // (avoids empty sections cluttering the index page)
          if (sectionPages.stable.length > 0 || sectionPages.experimental.length > 0) {
            // Format section name nicely (e.g., "manage-registration" → "Manage Registration")
            const sectionName = item
              .split('-')
              .map(word => word.charAt(0).toUpperCase() + word.slice(1))
              .join(' ');
            
            // Add section to the pages structure
            pages.sections[sectionName] = sectionPages;
          }
        } catch (err) {
          // If we can't read a section directory, skip it silently
          // (prevents errors from breaking the entire page listing)
        }
      }
    });
  } catch (err) {
    // Log errors but don't crash - return empty structure if version folder doesn't exist
    console.error(`Error scanning ${versionPath}:`, err.message);
  }
  
  return pages;
}

// ============================================
// INDEX PAGE ROUTE
// ============================================

/**
 * Main index page route handler
 * 
 * This route handles the root path ("/") and displays:
 * 1. The most recent version (currentVersion) with stable/experimental tabs
 * 2. Previous versions in an accordion component
 * 
 * The route automatically discovers all pages in each version folder and
 * organizes them for display. The current version shows pages in tabs
 * (stable vs experimental), while previous versions show all pages together
 * in an accordion.
 * 
 * Route: GET /
 * Template: views/index.njk
 */
router.get('/', function (req, res) {
  // ============================================
  // STEP 1: Load version metadata from config.json
  // ============================================
  // Versions are loaded from config.json (single source of truth) and enhanced
  // with route-specific data (date, startPage). They're sorted by order field
  // (lowest order number = most recent, appears first).
  //
  // Config.json provides:
  //   - displayName: Display name (e.g., "Release 17")
  //   - description: What changed in this version
  //   - order: Sort order (lower = more recent)
  //
  // This route adds:
  //   - path: Folder name (from config key)
  //   - date: Last update date (automatically detected from folder modification time)
  //   - startPage: Entry point URL for this version
  const versions = Object.entries(config.versions || {})
    .map(([path, versionConfig]) => {
      return {
        name: versionConfig.displayName,
        path: path,
        date: getVersionDate(path, __dirname),
        description: versionConfig.description,
        startPage: `${path}/regulator-index`,
        order: versionConfig.order || 999 // Default to high number if not specified
      };
    })
    // Sort by order (ascending - lowest number = most recent = first)
    .sort((a, b) => a.order - b.order);
  
  // ============================================
  // STEP 2: Scan each version folder and discover pages
  // ============================================
  // For each version, automatically scan its views folder and build a list
  // of all pages, separating stable from experimental pages
  const versionsWithPages = versions.map(version => {
    return {
      ...version,
      pages: getPageList(version.path)
    };
  });
  
  // ============================================
  // STEP 3: Separate versions into three groups
  // ============================================
  // - cocVersion: v3 (Certificates of Compliance)
  // - caseworkingVersion: v2 (Caseworking experiment)
  // - previousVersions: everything else (v1, baseline)
  const cocVersion = versionsWithPages.find(v => v.path === 'v3');
  const caseworkingVersion = versionsWithPages.find(v => v.path === 'v2');
  const previousVersions = versionsWithPages.filter(v => v.path !== 'v3' && v.path !== 'v2');
  const currentVersion = cocVersion;
  
  // ============================================
  // STEP 4: Build accordion items for previous versions
  // ============================================
  // Each previous version gets its own accordion item containing:
  // - A link to the version's start page
  // - A list of all pages in that version (root + sections)
  // - Version metadata (date, description)
  const accordionItems = previousVersions.map(version => {
    // Build HTML for the page list
    let pagesHtml = '<p class="govuk-body"><a href="' + version.startPage + '" class="govuk-link govuk-!-font-weight-bold">Go to ' + version.name + ' start page</a></p>';
    pagesHtml += '<h3 class="govuk-heading-s govuk-!-margin-top-4">Pages in this version:</h3>';
    pagesHtml += '<ul class="govuk-list govuk-list--bullet">';
    
    // Add root-level pages (pages directly in the version folder)
    // For previous versions, we combine stable and experimental pages
    // (they don't need separate tabs)
    const allRootPages = [
      ...(version.pages.root.stable || []),
      ...(version.pages.root.experimental || [])
    ];
    // Fallback: Handle old data structure where root might be an array
    const rootPages = Array.isArray(version.pages.root) ? version.pages.root : allRootPages;
    rootPages.forEach(page => {
      pagesHtml += '<li><a href="' + page.url + '" class="govuk-link">' + page.name + '</a></li>';
    });
    
    // Add section pages (pages in subdirectories)
    // Each section is displayed as a nested list
    Object.entries(version.pages.sections).forEach(([sectionName, sectionPages]) => {
      pagesHtml += '<li>' + sectionName + ':<ul class="govuk-list govuk-list--bullet">';
      
      // Handle both new structure (object with stable/experimental) and old structure (array)
      // This ensures backward compatibility with older versions
      let allSectionPages = [];
      if (Array.isArray(sectionPages)) {
        allSectionPages = sectionPages;
      } else {
        allSectionPages = [
          ...(sectionPages.stable || []),
          ...(sectionPages.experimental || [])
        ];
      }
      
      // Add each page in the section as a nested list item
      allSectionPages.forEach(page => {
        pagesHtml += '<li><a href="' + page.url + '" class="govuk-link">' + page.name + '</a></li>';
      });
      pagesHtml += '</ul></li>';
    });
    
    pagesHtml += '</ul>';
    
    // Build the accordion item structure
    // This matches the GOV.UK Accordion component format
    const item = {
      heading: {
        text: version.name
      },
      content: {
        html: pagesHtml
      }
    };
    
    // Add summary information (date and description) if available
    // The summary appears below the accordion heading when expanded
    let summaryParts = [];
    if (version.date) {
      summaryParts.push('<span class="govuk-body-s">Last updated: ' + version.date + '</span>');
    }
    if (version.description) {
      summaryParts.push(version.description);
    }
    
    if (summaryParts.length > 0) {
      item.summary = {
        html: summaryParts.join('<br>')
      };
    }
    
    return item;
  });
  
  // ============================================
  // STEP 5: Parse experiment files for descriptions (from caseworking v2)
  // ============================================
  const experiments = [];
  if (caseworkingVersion) {
    const experimentPages = [
      ...(caseworkingVersion.pages.root.experimental || []),
    ];
    // Also gather section experiments
    Object.values(caseworkingVersion.pages.sections || {}).forEach(function (sectionPages) {
      if (sectionPages.experimental) {
        sectionPages.experimental.forEach(function (p) { experimentPages.push(p); });
      }
    });

    experimentPages.forEach(function (page) {
      // Try to read the file and extract comment block
      var experiment = { url: page.url, name: page.name, description: '', rationale: '', tradeoffs: [] };
      try {
        var filePath = path.join(__dirname, 'views', page.url + '.njk');
        var content = fs.readFileSync(filePath, 'utf8');
        var commentMatch = content.match(/\{#([\s\S]*?)#\}/);
        if (commentMatch) {
          var block = commentMatch[1];
          // Extract variant name
          var variantMatch = block.match(/Design variant:\s*(.+)/);
          if (variantMatch) experiment.name = variantMatch[1].trim();
          // Extract rationale
          var rationaleMatch = block.match(/Exploration rationale:\s*([\s\S]*?)(?=Trade-offs:|$)/);
          if (rationaleMatch) experiment.rationale = rationaleMatch[1].trim();
          // Extract trade-offs
          var tradeoffMatches = block.match(/[+-]\s+.+/g);
          if (tradeoffMatches) experiment.tradeoffs = tradeoffMatches.map(function (t) { return t.trim(); });
        }
      } catch (err) {
        // File not readable — use defaults
      }
      experiments.push(experiment);
    });
  }

  // ============================================
  // STEP 6: Scan archive folders for retired pages (from caseworking v2)
  // ============================================
  const archivedPages = [];
  if (caseworkingVersion) {
    const archivePath = path.join(__dirname, 'views', caseworkingVersion.path, 'archive');
    try {
      const archiveFiles = fs.readdirSync(archivePath);
      archiveFiles.forEach(function (file) {
        if (file.endsWith('.njk') || file.endsWith('.html')) {
          const pageName = file.replace('.njk', '').replace('.html', '');
          var archived = { url: currentVersion.path + '/archive/' + pageName, name: cleanPageName(pageName) };
          // Try to extract description from comment block
          try {
            var content = fs.readFileSync(path.join(archivePath, file), 'utf8');
            var commentMatch = content.match(/\{#([\s\S]*?)#\}/);
            if (commentMatch) {
              var variantMatch = commentMatch[1].match(/Design variant:\s*(.+)/);
              if (variantMatch) archived.name = variantMatch[1].trim();
            }
          } catch (err) {
            // File not readable — use defaults
          }
          archivedPages.push(archived);
        }
      });
    } catch (err) {
      // No archive folder — that's fine
    }
  }

  // ============================================
  // STEP 7: Render the index template
  // ============================================
  var activeTab = req.query.tab || 'coc';

  // Change flags for the milestone cards: how each CoC feature folder differs
  // from the canonical main/ folder (new pages vs changed pages).
  var cocChanges = {};
  ['dashboard', 'auto-accept', 'historical-certificates', 'notifications', 'allocation'].forEach(function (folder) {
    try { cocChanges[folder] = featureDelta(folder); } catch (e) { cocChanges[folder] = null; }
  });

  res.render('index', {
    activeTab: activeTab,
    currentVersion: currentVersion,
    cocVersion: cocVersion,
    caseworkingVersion: caseworkingVersion,
    accordionItems: accordionItems,
    hasPreviousVersions: previousVersions.length > 0,
    journeys: journeys,
    experiments: experiments,
    archivedPages: archivedPages,
    cocChanges: cocChanges
  });
});

// ============================================
// VERSION DETECTION MIDDLEWARE
// ============================================

/**
 * Middleware to automatically detect version from URL path
 * 
 * This middleware runs before all routes and extracts the version identifier
 * from the URL path. It makes the version available to all templates via
 * res.locals.version, which allows templates to:
 * - Include version-specific partials
 * - Build version-aware URLs
 * - Display version information
 * 
 * How it works:
 * - URL: /v1/manage-registration/page → version = "v1"
 * - URL: /baseline/page → version = "baseline"
 * - URL: /page → version = undefined (no version in path)
 * 
 * The detected version is stored in res.locals.version, making it available
 * in all Nunjucks templates as {{ version }}.
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
router.use(function (req, res, next) {
  // Split the URL path into parts and remove empty strings
  // Example: "/v1/manage-registration/page" → ["v1", "manage-registration", "page"]
  const pathParts = req.path.split('/').filter(part => part);
  
  // Check if the first path segment is a version identifier
  if (pathParts.length > 0) {
    const possibleVersion = pathParts[0];
    
    // List of valid version folder names
    // Add new versions here when creating new version folders
    const validVersions = ['baseline', 'v1', 'v2', 'v3', 'v4', 'v5'];
    
    // If the first path segment matches a valid version, store it
    if (validVersions.includes(possibleVersion)) {
      res.locals.version = possibleVersion;
    }
  }
  
  // Continue to the next middleware/route handler
  next();
});

// ============================================
// DOCUMENTATION ROUTES
// ============================================

/**
 * Documentation folders — group related docs under a single card on the index page.
 *
 * Each folder has:
 *   slug: URL path segment (used in /docs/folder/:slug)
 *   title: Display name on the index page
 *   description: Short summary shown on the folder card
 *   prefix: Filename prefix to auto-match (e.g., 'COC_' matches all COC_*.md files)
 *   files: (optional) Additional filenames to include that don't match the prefix
 */
const docFolders = [
  {
    slug: 'certificates-of-compliance',
    title: 'Certificates of compliance',
    description: 'Research findings, requirements, prototyping brief, process maps, and regulatory reference for the CoC feature.',
    prefix: 'COC_'
  },
  {
    slug: 'caseworking',
    title: 'Caseworking',
    description: 'Research, data audits, user journeys, roadmap, and feature gap analysis for the caseworking prototype.',
    prefix: 'CW_',
    archiveFiles: ['CW_ROADMAP', 'CW_RESEARCH_PLAN', 'CW_PROTOTYPE-OVERVIEW', 'CW_USER-JOURNEYS']
  },
  {
    slug: 'requirements',
    title: 'Requirements',
    description: 'High-level requirements breakdowns of prototype pages, journeys, and milestones — for handing designs to business analysts and engineers to scope and build.',
    prefix: 'REQ_'
  }
];

/**
 * Resolve folder file lists dynamically by scanning docs/ for prefix matches.
 * Runs once at startup and on each request (to pick up new files without restart).
 */
function resolveFolderFiles(docsDir) {
  const allFiles = fs.readdirSync(docsDir).filter(f => f.endsWith('.md'));
  docFolders.forEach(folder => {
    const matched = allFiles
      .filter(f => folder.prefix && f.startsWith(folder.prefix))
      .map(f => f.replace('.md', ''));
    const extra = (folder.files || []).filter(f => !matched.includes(f));
    folder._resolvedFiles = [...matched, ...extra];
  });
}

// Build the set of foldered files for exclusion from the ungrouped list
function getFolderedFiles() {
  const set = new Set();
  docFolders.forEach(folder => {
    (folder._resolvedFiles || []).forEach(f => set.add(f));
  });
  return set;
}

/**
 * Helper: extract metadata from a markdown file
 */
function extractDocMeta(filePath, filename) {
  const content = fs.readFileSync(filePath, 'utf8');
  const titleMatch = content.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1] : filename.replace(/_/g, ' ').replace(/-/g, ' ');
  const descriptionMatch = content.match(/^#\s+.+$\n\n(.+?)(?:\n\n|$)/m);
  const description = descriptionMatch ? descriptionMatch[1].substring(0, 200) : null;
  const stats = fs.statSync(filePath);
  return { filename, title, description, lastModified: stats.mtime };
}

/**
 * Route to display documentation index page
 *
 * Shows doc folders first, then ungrouped files below.
 *
 * Route: GET /docs
 */
router.get('/docs', function (req, res) {
  try {
    const docsDir = path.join(__dirname, 'docs');
    const files = fs.readdirSync(docsDir);

    // Resolve folder file lists from prefixes (picks up new files each request)
    resolveFolderFiles(docsDir);
    const folderedFiles = getFolderedFiles();

    // Build folder cards with doc count and most recent modified date
    const folders = docFolders.map(folder => {
      let docCount = 0;
      let latestModified = new Date(0);
      folder._resolvedFiles.forEach(f => {
        const filePath = path.join(docsDir, f + '.md');
        if (fs.existsSync(filePath)) {
          docCount++;
          const stats = fs.statSync(filePath);
          if (stats.mtime > latestModified) latestModified = stats.mtime;
        }
      });
      return {
        slug: folder.slug,
        title: folder.title,
        description: folder.description,
        docCount: docCount,
        lastModified: latestModified
      };
    });

    // Filter for ungrouped markdown files
    const docs = files
      .filter(file => file.endsWith('.md'))
      .filter(file => !folderedFiles.has(file.replace('.md', '')))
      .map(file => {
        const filename = file.replace('.md', '');
        const filePath = path.join(docsDir, file);
        return extractDocMeta(filePath, filename);
      })
      .sort((a, b) => b.lastModified - a.lastModified);

    res.render('docs-index', {
      folders: folders,
      docs: docs
    });
  } catch (err) {
    console.error('Error loading documentation index:', err);
    res.status(500).render('error', {
      error: 'Error loading documentation',
      message: err.message
    });
  }
});

/**
 * Route to display a documentation folder listing
 *
 * Shows all docs belonging to a folder, with back link to /docs.
 *
 * Route: GET /docs/folder/:slug
 */
router.get('/docs/folder/:slug', function (req, res) {
  try {
    const folder = docFolders.find(f => f.slug === req.params.slug);
    if (!folder) {
      return res.status(404).render('error', {
        error: 'Folder not found',
        message: 'The documentation folder could not be found.'
      });
    }

    const docsDir = path.join(__dirname, 'docs');
    resolveFolderFiles(docsDir);
    const archiveSet = new Set(folder.archiveFiles || []);
    const allDocs = folder._resolvedFiles
      .filter(f => fs.existsSync(path.join(docsDir, f + '.md')))
      .map(f => {
        const filePath = path.join(docsDir, f + '.md');
        const meta = extractDocMeta(filePath, f);
        meta.href = f.includes('/') ? '/docs/folder/' + folder.slug + '/' + f.split('/').pop() : '/docs/' + f;
        return meta;
      })
      .sort((a, b) => b.lastModified - a.lastModified);

    const docs = allDocs.filter(d => !archiveSet.has(d.filename));
    const archiveDocs = allDocs.filter(d => archiveSet.has(d.filename));

    res.render('docs-folder', {
      folder: folder,
      docs: docs,
      archiveDocs: archiveDocs
    });
  } catch (err) {
    console.error('Error loading documentation folder:', err);
    res.status(500).render('error', {
      error: 'Error loading documentation',
      message: err.message
    });
  }
});

/**
 * Route to display a doc from within a folder's subfolder
 *
 * Handles files that live in subdirectories (e.g., coc_docs/atos_ur_doc.md)
 * and renders them with a back link to the folder listing.
 *
 * Route: GET /docs/folder/:slug/:filename
 */
router.get('/docs/folder/:slug/:filename', function (req, res) {
  try {
    const folder = docFolders.find(f => f.slug === req.params.slug);
    const filename = req.params.filename;

    if (!folder || !/^[a-zA-Z0-9_-]+$/.test(filename)) {
      return res.status(400).send('Invalid request');
    }

    // Find the matching file in the folder's file list (check subfolder paths)
    resolveFolderFiles(path.join(__dirname, 'docs'));
    const matchingFile = folder._resolvedFiles.find(f => {
      const basename = f.includes('/') ? f.split('/').pop() : f;
      return basename === filename;
    });

    if (!matchingFile) {
      return res.status(404).render('error', {
        error: 'Documentation not found',
        message: 'The documentation file could not be found in this folder.'
      });
    }

    const docsDir = path.join(__dirname, 'docs');
    const docsPath = path.join(docsDir, matchingFile + '.md');

    if (!fs.existsSync(docsPath)) {
      return res.status(404).render('error', {
        error: 'Documentation not found',
        message: 'The documentation file could not be found.'
      });
    }

    const markdown = fs.readFileSync(docsPath, 'utf8');
    const html = sanitiseHtml(marked.parse(markdown));
    const titleMatch = markdown.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1] : filename.replace(/_/g, ' ').replace(/-/g, ' ');

    res.render('docs', {
      title: title,
      content: html,
      backLink: '/docs/folder/' + folder.slug,
      backLinkText: folder.title
    });
  } catch (err) {
    console.error('Error rendering documentation:', err);
    res.status(500).render('error', {
      error: 'Error loading documentation',
      message: err.message
    });
  }
});

/**
 * Route to display markdown documentation files as HTML
 * 
 * This route allows viewing markdown files from the docs/ folder
 * as formatted HTML pages with GOV.UK styling.
 * 
 * Route: GET /docs/:filename
 * Example: /docs/CREATING_NEW_VERSION
 */
router.get('/docs/:filename', function (req, res) {
  try {
    const filename = req.params.filename;
    
    // Security: Only allow alphanumeric, hyphens, and underscores
    if (!/^[a-zA-Z0-9_-]+$/.test(filename)) {
      return res.status(400).send('Invalid filename');
    }
    
    // Construct file path
    const docsPath = path.join(__dirname, 'docs', `${filename}.md`);
    
    // Check if file exists
    if (!fs.existsSync(docsPath)) {
      return res.status(404).render('error', {
        error: 'Documentation not found',
        message: `The documentation file "${filename}.md" could not be found.`
      });
    }
    
    // Read markdown file
    const markdown = fs.readFileSync(docsPath, 'utf8');
    
    // Convert markdown to HTML
    const html = sanitiseHtml(marked.parse(markdown));
    
    // Extract title from first H1 or use filename
    const titleMatch = markdown.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1] : filename.replace(/_/g, ' ').replace(/-/g, ' ');
    
    // Render template
    res.render('docs', {
      title: title,
      content: html
    });
  } catch (err) {
    console.error('Error rendering documentation:', err);
    res.status(500).render('error', {
      error: 'Error loading documentation',
      message: err.message
    });
  }
});

/**
 * Snapshot bundle index
 *
 * Lists every folder-snapshot bundle in the repo (one entry per
 * feature × date) and links to each bundle's index.html — the
 * stakeholder-facing journey hub written by scripts/snapshot-folder.js.
 *
 * Route: GET /snapshots
 * Template: views/snapshots.njk
 */
router.get('/snapshots', function (req, res) {
  res.render('snapshots', { bundles: findSnapshotBundles() });
});

// ============================================
// HTML WORKING ARTIFACTS
// ============================================
//
// Plans, flow maps, design comparisons, audits, reports and research —
// produced as self-contained HTML files in the top-level artifacts/ folder
// and served here so they're viewable in a browser. The dynamic index reads
// each file's <title> and meta tags; individual files are served statically.
//
// See CLAUDE-AGENTS.md "HTML working artifacts" for the convention.

const artifactsDir = path.join(__dirname, '..', 'artifacts');

/**
 * Extract listing metadata from an artifact's head tags.
 */
function extractArtifactMeta (filePath, filename) {
  const content = fs.readFileSync(filePath, 'utf8');
  const titleMatch = content.match(/<title>([\s\S]*?)<\/title>/i);
  const descMatch = content.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i);
  const typeMatch = content.match(/<meta\s+name=["']artifact-type["']\s+content=["']([^"']*)["']/i);
  const dateMatch = content.match(/<meta\s+name=["']artifact-date["']\s+content=["']([^"']*)["']/i);
  const stats = fs.statSync(filePath);
  return {
    filename: filename,
    title: titleMatch ? titleMatch[1].trim() : filename,
    description: descMatch ? descMatch[1] : null,
    type: typeMatch ? typeMatch[1] : null,
    date: dateMatch ? dateMatch[1] : null,
    lastModified: stats.mtime
  };
}

/**
 * Artifacts index — lists every .html artifact (excluding _-prefixed files
 * like the template), newest first by artifact-date then file mtime.
 *
 * Route: GET /artifacts
 */
router.get(['/artifacts', '/artifacts/'], function (req, res) {
  let artifacts = [];
  try {
    artifacts = fs.readdirSync(artifactsDir)
      .filter(f => f.endsWith('.html') && !f.startsWith('_'))
      .map(f => extractArtifactMeta(path.join(artifactsDir, f), f))
      .sort((a, b) => {
        if (a.date && b.date && a.date !== b.date) return a.date < b.date ? 1 : -1;
        return b.lastModified - a.lastModified;
      });
  } catch (err) {
    // artifacts/ folder doesn't exist yet — render the empty state.
  }
  res.render('artifacts-index', { artifacts: artifacts });
});

/**
 * Serve an individual artifact file (e.g. /artifacts/plan-x.html).
 *
 * Artifacts are self-contained HTML with inline CSS, so sending the raw file
 * is sufficient — no static asset pipeline needed. Filename is validated to
 * prevent path traversal.
 *
 * Route: GET /artifacts/:filename
 */
router.get('/artifacts/:filename', function (req, res) {
  const filename = req.params.filename;
  if (!/^[a-zA-Z0-9_-]+\.html$/.test(filename)) {
    return res.status(400).send('Invalid filename');
  }
  const filePath = path.join(artifactsDir, filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).render('error', {
      error: 'Artifact not found',
      message: 'The artifact "' + filename + '" could not be found.'
    });
  }
  res.type('html').send(fs.readFileSync(filePath, 'utf8'));
});

// ============================================
// VERSION-SPECIFIC ROUTE HANDLERS
// ============================================

/**
 * Load version-specific route handlers
 * 
 * Each version folder can have its own routes file that handles
 * version-specific logic, such as:
 * - Form submissions
 * - Data filtering
 * - Dynamic page rendering
 * - API endpoints
 * 
 * These route files are loaded here so they can use the version
 * information set by the middleware above.
 */
require("./routes/baseline");
require("./routes/v1");
require("./routes/v2");
require("./routes/v3");
