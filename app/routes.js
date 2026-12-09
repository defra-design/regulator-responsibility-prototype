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
require('./lib/session-store-reaper');
// A screen wall card runs on a throwaway session, never saved (app/lib/screen-wall.js)
router.use(require('./lib/screen-wall').sandbox);
require('./lib/screen-wall').routes(router);
// /content/v4/… shows the words files a v4 page uses (app/lib/content-view.js)
router.use(require('./lib/content-view').middleware);
// Which version a request is for, so t() can read v4's words files
router.use(require('./lib/page-content').middleware);
// Edit the words on a v4 page itself, on this computer only (app/lib/words-edit.js)
router.use(require('./lib/words-edit').middleware);
require('./lib/words-edit').routes(router);
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');
const docsEditor = require('./lib/docs-editor');
const docsChrome = require('./lib/docs-chrome');
const flowRecorder = require('./lib/flow-recorder');
const { brandingMiddleware } = require('./lib/branding');
const { docsNavigationMiddleware } = require('./lib/navigation');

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

const docsMarkdown = require('./lib/docs-markdown');
const { getVersionDate } = require('./utils/date-utils');
const {
  findChanges,
  findChangesByMilestone,
  findChangeBySlug,
  getMilestones,
  getThemes,
  findThemeBySlug
} = require('./utils/find-changes');
const { findBugs, findBugBySlug } = require('./utils/find-bugs');
const { findBuildGuides } = require('./utils/find-build-guides');
const { findAssessments, assessmentChildren } = require('./utils/find-assessments');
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
 * @param {string} versionPath - The version folder path (e.g., "v1", "v0")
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
// REDIRECTS — save the session before sending one
// ============================================
// Express 5 (Prototype Kit 14) leaves req.body undefined when a request has
// no body; Express 4 gave {}. Many handlers read req.body on a GET, for
// example `req.query.orgId || req.body.orgId`, so give every request one.
router.use(function (req, res, next) {
  if (req.body === undefined) req.body = {}
  next()
});

// express-session writes the 302 headers before the file store finishes
// saving, so the browser can follow the redirect and read the old session.
// A decision posted a moment ago then shows stale on the next page, and that
// page's own save writes the stale copy back over it. Saving first closes the
// race for every POST-then-redirect in the prototype.
router.use(function (req, res, next) {
  var redirect = res.redirect
  res.redirect = function () {
    var args = arguments
    if (!req.session || typeof req.session.save !== 'function') return redirect.apply(res, args)
    req.session.save(function () { redirect.apply(res, args) })
  }
  next()
});

// ============================================
// BRANDING — resolve which chrome this URL gets
// ============================================
// Mounted here, above every route in this file, because the index route below
// is a route: mounted lower down it would run for /docs and /changes but not
// for the homepage, which is exactly how the homepage came to be the one page
// of the shell still in GDS chrome. `version` decides which layout, `brand`
// decides which header/footer inside it. Configured in lib/branding.js.
router.use(brandingMiddleware);

// The lists the documentation variant's chrome renders. Immediately after the
// brand is resolved, because that is what it reads. The service's own lists are
// built in app/routes/v3/index.js instead — they need a signed-in user, which
// does not exist this early. See lib/navigation.js.
router.use(docsNavigationMiddleware);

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
  // - previousVersions: everything else (v1, v0)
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
  let accordionItems = previousVersions.map(version => {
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

  // ------------------------------------------------------------------
  // Retired explorations, folded into the Previous versions accordion.
  // Ordered above the version items: Closed loop recycling, Error pages,
  // then Release 17, Baseline.
  // ------------------------------------------------------------------
  const retiredItems = [
    {
      heading: { text: 'Closed loop recycling' },
      content: {
        html:
          '<h3 class="govuk-heading-s govuk-!-margin-bottom-2">Closed loop registration details</h3>' +
          '<p class="govuk-body govuk-!-margin-bottom-4">Example organisation registration with closed loop packaging waste line item in the payment details section.</p>' +
          '<p class="govuk-body"><a href="/v1/manage-registration/coc/org-registration-details?ref=R25EP1234567891-L" class="govuk-link">View registration details</a></p>'
      }
    },
    {
      heading: { text: 'Error pages' },
      content: {
        html:
          '<p class="govuk-body govuk-!-margin-bottom-4">Standard error pages for the service, following GDS patterns. Email addresses and dates are placeholders to be confirmed.</p>' +
          '<ul class="govuk-list govuk-list--spaced govuk-!-margin-bottom-0">' +
          '<li><a href="/v3/error-pages/page-not-found" class="govuk-link">Page not found (404)</a></li>' +
          '<li><a href="/v3/error-pages/service-unavailable" class="govuk-link">Service unavailable (503)</a></li>' +
          '<li><a href="/v3/error-pages/service-problem" class="govuk-link">There is a problem with the service (500)</a></li>' +
          '<li><a href="/v3/error-pages/access-denied" class="govuk-link">Access denied (403)</a></li>' +
          '</ul>'
      }
    }
  ];
  accordionItems = retiredItems.concat(accordionItems);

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
  // A bare visit to the homepage opens on CDP migration, the first item in
  // the sub-navigation.
  var isBareVisit = !req.query.tab;
  var activeTab = req.query.tab || 'caseworking';
  // The All tab was split into Design system and Previous versions, and
  // Design system then folded into Experiments — keep older links pointing at
  // something rather than an empty page.
  if (activeTab === 'all') {
    activeTab = 'coc';
  }
  var wasDesignSystemTab = activeTab === 'design-system';
  if (wasDesignSystemTab) {
    activeTab = 'caseworking';
  }
  var caseworkingSection = wasDesignSystemTab ? 'experiments' : (req.query.section || (isBareVisit ? 'cdp-migration' : 'experiments'));
  // The compliance-checks, allocation and caseworking sections were merged
  // into one Experiments section — keep older links working.
  if (['compliance-checklists', 'allocation', 'caseworking'].indexOf(caseworkingSection) !== -1) {
    caseworkingSection = 'experiments';
  }
  // Direct registrants was renamed Registration, and Registration then became
  // CDP migration when the section grew past the one journey — it now holds
  // every workflow being brought into the end-to-end journey.
  if (['direct-registrants', 'registration'].indexOf(caseworkingSection) !== -1) {
    caseworkingSection = 'cdp-migration';
  }

  // The last 3 changes per milestone, so each card can show what moved
  // recently without the template filtering the full list once per card.
  var changesByMilestone = findChangesByMilestone(3);

  res.render('index', {
    // Only the homepage calls itself the prototype — the notes library and the
    // change log share this chrome and keep the plain capability name.
    chromeServiceName: 'pEPR: Regulator capability prototype',
    activeTab: activeTab,
    caseworkingSection: caseworkingSection,
    currentVersion: currentVersion,
    cocVersion: cocVersion,
    caseworkingVersion: caseworkingVersion,
    accordionItems: accordionItems,
    hasPreviousVersions: previousVersions.length > 0,
    journeys: journeys,
    experiments: experiments,
    archivedPages: archivedPages,
    changesByMilestone: changesByMilestone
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
 * - URL: /v0/page → version = "v0"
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
    const validVersions = ['v0', 'v1', 'v2', 'v3', 'v4', 'v5'];
    
    // If the first path segment matches a valid version, store it
    if (validVersions.includes(possibleVersion)) {
      res.locals.version = possibleVersion;
    }
  }
  
  // Continue to the next middleware/route handler
  next();
});

// ============================================
// FLOW RECORDER (local only) — inject the recorder control into prototype pages
// ============================================
//
// On localhost, wrap res.send to append the recorder control + script to HTML
// responses, so "Record flow" is available on every prototype page. Skips /docs
// (the doc editor owns those), the kit admin, and the recorder's own endpoints.
// Never mounts on Heroku (!process.env.DYNO).
router.use(function (req, res, next) {
  if (process.env.DYNO) return next();
  const p = req.path;
  if (p.indexOf('/docs') === 0 || p.indexOf('/manage-prototype') === 0 || p.indexOf('/flow-recorder') === 0) {
    return next();
  }
  const origSend = res.send;
  res.send = function (body) {
    // Detect HTML from the body itself: res.render doesn't set Content-Type
    // until inside res.send, so the header isn't reliable here. A </body> tag
    // is a safe HTML signal; JSON/text responses never contain one.
    if (typeof body === 'string' && body.indexOf('</body>') !== -1) {
      const rec = (req.session.data && req.session.data['flow-recording']) || {};
      body = flowRecorder.injectRecorder(body, { active: !!rec.active, count: (rec.events || []).length });
    }
    return origSend.call(this, body);
  };
  next();
});

// Flow recorder endpoints (local only). The client beacons one event per page;
// state accumulates in the kit session under 'flow-recording'. Stop writes the
// manifest into app/docs/<topic>/flows/<slug>.flow.json for the capture+build
// pipeline. All read `req.body.payload` (JSON) for parity with the doc editor.
function frParse (req) {
  try { return JSON.parse(req.body.payload || '{}'); } catch (e) { return null; }
}

router.post('/flow-recorder/start', function (req, res) {
  if (process.env.DYNO) return res.status(403).json({ error: 'Disabled in this environment' });
  const p = frParse(req);
  if (!p) return res.status(400).json({ error: 'Invalid payload' });
  const events = [];
  if (p.url) events.push({ t: 'visit', url: p.url, label: p.label || '' });
  req.session.data['flow-recording'] = { active: true, events: events };
  return res.json({ ok: true });
});

router.post('/flow-recorder/event', function (req, res) {
  if (process.env.DYNO) return res.status(403).json({ error: 'Disabled in this environment' });
  const rec = req.session.data['flow-recording'];
  if (!rec || !rec.active) return res.json({ ok: false });
  const ev = frParse(req);
  if (ev && (ev.t === 'visit' || ev.t === 'click')) rec.events.push(ev);
  return res.json({ ok: true, count: rec.events.length });
});

router.post('/flow-recorder/cancel', function (req, res) {
  if (process.env.DYNO) return res.status(403).json({ error: 'Disabled in this environment' });
  req.session.data['flow-recording'] = { active: false, events: [] };
  return res.json({ ok: true });
});

router.post('/flow-recorder/stop', function (req, res) {
  if (process.env.DYNO) return res.status(403).json({ error: 'Disabled in this environment' });
  const rec = req.session.data['flow-recording'];
  if (!rec || !rec.events.length) return res.status(400).json({ error: 'Nothing recorded' });
  const meta = frParse(req) || {};
  if (!meta.title || !SAFE_DOC_SEGMENT.test(meta.slug || '') || !flowRecorder.isValidTopic(meta.topic)) {
    return res.status(400).json({ error: 'Need a title, a valid slug and a known topic' });
  }
  const d = new Date();
  meta.date = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const manifest = flowRecorder.buildManifest(rec, meta);
  const dir = path.join(__dirname, 'docs', meta.topic, 'flows');
  fs.mkdirSync(dir, { recursive: true });
  const rel = path.join('app', 'docs', meta.topic, 'flows', meta.slug + '.flow.json');
  fs.writeFileSync(path.join(dir, meta.slug + '.flow.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  req.session.data['flow-recording'] = { active: false, events: [] };
  return res.json({
    ok: true,
    path: rel,
    commands: [
      'node .claude/skills/userflow-diagram/capture-flow.js ' + rel + ' /tmp/flow-' + meta.slug,
      'node .claude/skills/userflow-diagram/build-flow-diagram.js /tmp/flow-' + meta.slug + '/flow-capture.json'
    ]
  });
});

// ============================================
// DOCUMENTATION ROUTES (unified docs + artefacts)
// ============================================
//
// Human-facing deliverables live under app/docs/<topic>/<type>/ as either
// markdown (.md, rendered via marked) or self-contained HTML (.html, served
// raw). The /docs index groups them topic -> type. Legacy /artifacts and flat
// /docs/<file> URLs redirect into the tree. See CLAUDE-AGENTS.md.

const docsDir = path.join(__dirname, 'docs');
const SAFE_DOC_SEGMENT = /^[a-zA-Z0-9_-]+$/;

// Every folder under app/docs that the index scans, and the section its docs
// list under. Folders keep their own /docs/<topic>/<type>/<file> URLs; the
// section is presentation only. A folder not named here is not listed.
const DOCS_FOLDERS = {
  shared: 'users-and-rules',
  'cdp-across-journeys': 'cdp-migration',
  registration: 'cdp-migration',
  'packaging-data': 'cdp-migration',
  'approved-persons': 'cdp-migration',
  'manage-account': 'cdp-migration',
  'organisation-details': 'cdp-migration',
  'manage-organisation': 'cdp-migration',
  'certificates-of-compliance': 'certificates-of-compliance',
  caseworking: 'caseworking',
  'design-patterns': 'design-patterns'
};

// The index sections, in display order. This is the ONE place that decides
// where a doc is listed: `key` docs show first, newest first; `docs`
// claims docs whose folder belongs to another section; every other doc in a
// folder falls to its folder's section (above), after the key docs, newest first.
// Listed by base filename, which is unique across app/docs.
const DOCS_SECTIONS = [
  {
    slug: 'users-and-rules',
    title: 'Users, rules and how teams work',
    description: 'User needs, pain points, the regulations and guidance, and how the regulator teams work today.',
    key: ['regulator-user-needs', 'rpd-regulators-pain-points', 'epr-regs', 'CW_REGULATOR_TEAMS', 'regulator-process-map'],
    docs: ['regulator-user-needs', 'rpd-regulators-pain-points', 'CW_REGULATOR_TEAMS', 'direct-registration-journey-map']
  },
  // The CDP move & improve workflow groups, each its own section (user, 9 Dec 2026).
  // Every doc is a key doc, so the card lists them all. Across journeys keeps the
  // old slug, so /docs#cdp-migration and the CDP folders still land on it.
  {
    slug: 'cdp-migration',
    title: 'Across journeys',
    description: 'Audits and design thinking for the regulator journeys as they move to CDP — registration, packaging data, approved and delegated people, manage your account, organisation details, and manage organisation and their approved person.',
    key: ['cdp-option-2-1-requirements-log', 'live-regulator-service-requirements', 'live-service-v4-gap-analysis', 'error-states', 'regulator-journeys', 'case-status-changes', 'regulator-index-layout-design-options', 'list-filters', 'wide-tables-design-options', 'outcome-tabs-analysis', 'resubmissions-display', 'case-management-alignment']
  },
  {
    slug: 'cdp-registration',
    title: 'Registration',
    key: ['cdp-option-2-1-registration-side-by-side']
  },
  {
    slug: 'cdp-packaging-data',
    title: 'Packaging data',
    key: ['cdp-option-2-1-packaging-data-side-by-side']
  },
  {
    slug: 'cdp-approved-people',
    title: 'Approved and delegated people',
    key: ['cdp-option-2-1-approved-people-side-by-side', 'manage-people-design-options', 'approved-people-process-map', 'cdp-user-flows-new-approved-people-applications', 'approved-people-sitemap']
  },
  {
    slug: 'allocation',
    title: 'Allocation',
    description: 'System-wide allocation: the roles, requirements, shared components and audits that apply to every process. Notes on one process\'s allocation journey stay with that process.',
    // Every allocation doc lives here, grouped by the pages it lands on (user, 9 Dec 2026).
    // The readiness doc moved to the archive (18 Nov 2026): verdicts live at /assessments.
    key: [],
    docs: ['allocation-roles-and-requirements', 'v4-allocation-refinement', 'allocation-prototype-gaps-registration-packaging-approved-people',
      'allocation-prototype-gaps-csoc', 'allocation-user-flows-csoc', 'allocation-sitemap-csoc', 'allocation-design-options-admin-user-panel', 'csoc-user-flows-assign-to-me-from-details'],
    // The region filter options live in the one list filters doc (user, 30 Nov 2026); listed here as a part.
    groups: [
      { title: 'Across journeys', docs: ['allocation-roles-and-requirements', 'v4-allocation-refinement', 'allocation-prototype-gaps-registration-packaging-approved-people'] },
      { title: 'Certificates of compliance', docs: ['allocation-prototype-gaps-csoc', 'allocation-user-flows-csoc', 'allocation-sitemap-csoc', 'allocation-design-options-admin-user-panel', 'csoc-user-flows-assign-to-me-from-details'] },
      { title: 'Region filter', docs: [{ doc: 'list-filters', hash: 'region' }] }
    ]
  },
  {
    slug: 'certificates-of-compliance',
    title: 'Certificates of compliance',
    description: 'Requirements, design options, audits, research and reference for the certificates of compliance work (v3).',
    // No key docs: the card opens on the first group, and "Show all" reveals
    // the rest.
    key: [],
    // current-service-certificates-requirements: from the CDP CSoC card (user, 9 Dec 2026).
    docs: ['case-notes-timeline-design-options', 'current-service-certificates-requirements'],
    // Optional sub-sections, each a heading and its docs, in this order. `prefix` tags the doc's title wherever this card lists it.
    // A { doc, hash } entry lists one part of a doc that spans milestones.
    // Docs no group names are listed after the groups, with no heading.
    groups: [
      { title: 'Milestone 1', prefix: 'M1', docs: ['COC_OVERVIEW', 'ITERATION_1_REQUIREMENTS', 'csoc-states', 'csoc-scenarios', 'csoc-scenarios-and-gaps', 'mvp-screen-sitemap', 'current-year-history', 'atos_ur_doc', 'COC_TRACKER_TEMPLATE'] },
      { title: 'Milestone 2 - One allocation role', prefix: 'M2', docs: ['csoc-prototype-gaps-v4', 'v4-csoc-accessibility', 'v4-csoc-error-and-empty-states', 'cancelled-submissions-design-options', 'csoc-admin-list-refinement'] },
      { title: 'Milestone 3 - Lead and caseworker roles', prefix: 'M3', docs: ['case-notes-timeline-design-options'] }
    ]
  },
  {
    slug: 'caseworking',
    title: 'Caseworking',
    description: 'Overview, data audits, research and reference for the caseworking prototype.',
    key: ['problem-statement-supporting-regulators', 'regulator-checklist-direct-registrants', 'registration-details-design-options']
  },
  {
    slug: 'design-patterns',
    title: 'Design system and prototype how-to',
    description: 'Frontend references and guides to prototyping here.',
    key: ['ai-prototyping-getting-started', 'docs-style-guide'],
    docs: ['ai-prototyping-getting-started', 'ai-prototyping-playbook', 'docs-style-guide', 'DWP_FRONTEND', 'MOJ_FRONTEND']
  },
  {
    // Added at the user's request (2 Dec 2026). A decision record claims its place here by name.
    slug: 'decision-records',
    title: 'Decision records',
    description: 'Decisions the team has made about the prototype and how we work, and why.',
    // The markdown-driven decision was removed as no longer true (user, 9 Dec 2026); the card hides until a record is added.
    key: [],
    docs: []
  }
];

// Old ?topic= slugs (the folder-per-topic index) -> the section that now holds them.
const DOCS_TOPIC_ALIASES = Object.assign({ 'case-notes': 'caseworking', 'compliance-checks': 'caseworking' }, DOCS_FOLDERS);

// Old doc filename -> new filename, for docs whose file was renamed or merged
// into another. Never remove an entry.
const DOCS_RENAMED = {
  'defra-internal-components': 'defra-internal-components-build-guide',
  'cdp-option-2-journeys': 'regulator-journeys',
  'submission-history-resubmissions': 'resubmissions-display',
  // Merged into another doc on 4 Nov 2026
  'registration-list-filters': 'list-filters#option-2-0',
  'regulator-checklist-small-direct-registrants': 'regulator-checklist-direct-registrants#small-direct-registrants',
  'csoc-list-sorting': 'ITERATION_1_REQUIREMENTS#list-sorting',
  'direct-registrants-workflow': 'problem-statement-supporting-regulators#direct-registrants-capability-map',
  'admin-user-allocation-sitemap': 'allocation-sitemap-csoc#admin-user',
  'basic-user-allocation-sitemap': 'allocation-sitemap-csoc#basic-user',
  // Renamed to match their titles on 10 Nov 2026
  'allocation': 'allocation-user-flows-csoc',
  'allocation-sitemap': 'allocation-sitemap-csoc',
  'v4-csoc-allocation-build-readiness': 'allocation-build-readiness-csoc',
  'v4-csoc-allocation-scenarios-and-gaps': 'allocation-prototype-gaps-csoc',
  'v4-allocation-lists-build-readiness': 'allocation-build-readiness-registration-packaging-approved-people',
  'v4-allocation-lists-scenarios-and-gaps': 'allocation-prototype-gaps-registration-packaging-approved-people',
  'allocation-panel-design-options': 'allocation-design-options-admin-user-panel',
  // Replaced by the user flows for the three CDP approved people pages on 8 Dec 2026
  'approved-people-user-flows': 'cdp-user-flows-new-approved-people-applications'
};

// doc filename -> section slug, for docs a section claims by name.
const DOCS_SECTION_OF = {};
DOCS_SECTIONS.forEach(function (s) {
  s.key.concat(s.docs || []).forEach(function (name) { DOCS_SECTION_OF[name] = s.slug; });
});

function docSectionSlug (topicSlug, file) {
  return DOCS_SECTION_OF[file] || DOCS_FOLDERS[topicSlug];
}

function humaniseSlug (slug) {
  return slug.replace(/[-_]/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
}

/**
 * Every doc file on disk under the scanned folders, without reading them:
 * { topic, type, base, file, href }. Partials (_*.html) are skipped.
 */
function listDocFiles () {
  const out = [];
  Object.keys(DOCS_FOLDERS).forEach(function (topicSlug) {
    const topicPath = path.join(docsDir, topicSlug);
    if (!fs.existsSync(topicPath)) return;
    fs.readdirSync(topicPath).forEach(function (typeSlug) {
      const typePath = path.join(topicPath, typeSlug);
      if (!SAFE_DOC_SEGMENT.test(typeSlug) || !fs.statSync(typePath).isDirectory()) return;
      fs.readdirSync(typePath).forEach(function (f) {
        if (!/\.(md|html)$/.test(f) || f.startsWith('_')) return;
        const base = f.replace(/\.(md|html)$/, '');
        out.push({ topic: topicSlug, type: typeSlug, base: base, file: f, href: '/docs/' + topicSlug + '/' + typeSlug + '/' + base });
      });
    });
  });
  return out;
}

/**
 * Build a listing entry for one doc file (.md or .html).
 */
function buildDocEntry (topicSlug, typeSlug, file) {
  const fullPath = path.join(docsDir, topicSlug, typeSlug, file);
  const isHtml = file.endsWith('.html');
  const base = file.replace(/\.(md|html)$/, '');
  const content = fs.readFileSync(fullPath, 'utf8');
  let title;
  let description = null;
  let date = null;
  if (isHtml) {
    const t = content.match(/<title>([\s\S]*?)<\/title>/i);
    title = t ? t[1].trim() : humaniseSlug(base);
    // Match to the same quote the attribute opened with. The old [^"']* class ended
    // the capture at the first apostrophe, so any description containing one — "the
    // Environment Agency's checklists" — was cut off mid-sentence on the card.
    const d = content.match(/<meta\s+name=["']description["']\s+content=(["'])([\s\S]*?)\1/i);
    description = d ? d[2] : null;
    // The doc's own date, not the file's: mtime resets on every clone and deploy.
    const when = content.match(/<meta\s+name=["']artifact-date["']\s+content=["'](\d{4}-\d{2}-\d{2})["']/i);
    date = when ? when[1] : null;
  } else {
    const t = content.match(/^#\s+(.+)$/m);
    title = t ? t[1] : humaniseSlug(base);
    // A markdown doc has no <meta description>, so the card fell back to the first
    // paragraph — which renders raw (`**Type:** ...`) or is missing when the doc
    // opens on a blockquote. An HTML comment lets a doc state its own card summary
    // without putting meta-copy on the page.
    const explicit = content.match(/<!--\s*description:\s*([\s\S]*?)-->/i);
    if (explicit) {
      description = explicit[1].trim();
    } else {
      const d = content.match(/^#\s+.+$\n+([^\n>].*?)(?:\n\n|$)/m);
      description = d ? d[1].substring(0, 200) : null;
    }
    const when = content.match(/<!--\s*date:\s*(\d{4}-\d{2}-\d{2})\s*-->/i);
    date = when ? when[1] : null;
  }
  return {
    filename: base,
    title: title,
    description: description,
    format: isHtml ? 'html' : 'md',
    // The type folder the doc sits in, shown as its tag on /docs
    type: typeSlug,
    href: '/docs/' + topicSlug + '/' + typeSlug + '/' + base,
    date: date,
    archived: typeSlug === 'archive',
    section: docSectionSlug(topicSlug, base)
  };
}

/**
 * Breadcrumbs for one doc: where the docs index lists it. Costs no scan.
 * A build guide is listed under Build guides, so that is where its trail starts.
 */
function docBreadcrumbs (topicSlug, typeSlug, file) {
  if (typeSlug === 'requirements' && /-build-guide$/.test(file)) {
    return [{ text: 'Build guides', href: '/build-guides' }];
  }
  const crumbs = [{ text: 'Notes and thinking', href: '/docs' }];
  if (typeSlug === 'archive') return crumbs.concat({ text: 'Archive', href: '/docs#archive' });
  const section = DOCS_SECTIONS.find(function (s) { return s.slug === docSectionSlug(topicSlug, file); });
  if (section) crumbs.push({ text: section.title, href: '/docs#' + section.slug });
  return crumbs;
}

/**
 * A section's docs split into its groups, keeping the section's order within
 * each group, then any { doc, hash } parts in the order given. Docs no group
 * names follow as a last group with no title; empty groups drop.
 */
function groupDocs (groups, docs, byName) {
  const named = {};
  groups.forEach(function (g, i) { g.docs.forEach(function (n) { if (typeof n === 'string') named[n] = i; }); });
  const parts = function (g) {
    return g.docs.filter(function (n) { return typeof n !== 'string'; }).map(function (n) {
      const d = byName(n.doc);
      return d && Object.assign({}, d, { href: d.href + '#' + n.hash, title: (g.prefix ? '[' + g.prefix + '] ' : '') + d.title });
    }).filter(Boolean);
  };
  return groups.map(function (g, i) {
    return { title: g.title, docs: docs.filter(function (d) { return named[d.filename] === i; }).concat(parts(g)) };
  }).concat([{ title: null, docs: docs.filter(function (d) { return named[d.filename] === undefined; }) }])
    .filter(function (g) { return g.docs.length; });
}

/**
 * "[M1] Title" for a doc a prefixed group names; other docs unchanged.
 */
function prefixTitles (groups, docs) {
  const prefixOf = {};
  (groups || []).forEach(function (g) {
    if (g.prefix) g.docs.forEach(function (n) { if (typeof n === 'string') prefixOf[n] = g.prefix; });
  });
  return docs.map(function (d) {
    return prefixOf[d.filename] ? Object.assign({}, d, { title: '[' + prefixOf[d.filename] + '] ' + d.title }) : d;
  });
}

/**
 * Everything the docs index shows: each section's docs (key docs, then the
 * rest, each newest first) and the archive. Runs on each request so new files appear
 * without a restart.
 */
function buildDocsIndex (type) {
  const all = listDocFiles().map(function (f) { return buildDocEntry(f.topic, f.type, f.file); });
  const unfiltered = all.filter(function (d) {
    // Build guides are listed at /build-guides; the patterns page is in the docs nav
    return !d.archived && !/-build-guide$/.test(d.filename) && d.href !== '/docs/design-patterns/patterns/patterns';
  });
  // The type filter's quick links (user, 9 Dec 2026): counts come from every doc,
  // so each link says what it will show. An unknown ?type= shows everything.
  const counts = {};
  unfiltered.forEach(function (d) { counts[d.type] = (counts[d.type] || 0) + 1; });
  const chosenType = counts[type] ? type : null;
  const live = chosenType ? unfiltered.filter(function (d) { return d.type === chosenType; }) : unfiltered;
  const newestFirst = function (a, b) { return (b.date || '').localeCompare(a.date || '') || a.title.localeCompare(b.title); };
  const byName = function (name) { return live.find(function (d) { return d.filename === name; }); };
  return {
    sections: DOCS_SECTIONS.map(function (s) {
      // One list per card, newest first (user, 13 Nov 2026): the card shows as
      // many as it has key docs, and "Show all" carries on down the same list.
      const keyFound = s.key.map(byName).filter(Boolean);
      const docs = prefixTitles(s.groups, keyFound.concat(
        live.filter(function (d) { return d.section === s.slug && s.key.indexOf(d.filename) === -1; })).sort(newestFirst));
      const keyDocs = docs.slice(0, keyFound.length);
      const moreDocs = docs.slice(keyFound.length);
      return {
        slug: s.slug,
        title: s.title,
        description: s.description,
        docs: docs,
        keyDocs: keyDocs,
        // What "Show all" opens: the docs not already on the card
        moreDocs: moreDocs,
        groups: s.groups ? groupDocs(s.groups, moreDocs, byName) : null
      };
    }).filter(function (s) { return s.docs.length; }),
    // The archive and briefs have no type, so a chosen type hides them.
    archive: chosenType ? [] : all.filter(function (d) { return d.archived; }).sort(newestFirst),
    briefGroups: chosenType ? [] : listBriefs(),
    recentDocs: recentlyUpdatedDocs(live),
    docTypes: Object.keys(counts).sort().map(function (t) { return { type: t, count: counts[t] }; }),
    docCount: unfiltered.length,
    chosenType: chosenType
  };
}

/**
 * The 10 docs most recently changed in git, newest first (user, 17 Nov 2026).
 * Git, not mtime, because mtime resets on every clone and deploy.
 * shortcut: only the last 150 commits to app/docs are read, and uncommitted
 * edits do not count; without git (a deploy with no .git) the list is empty.
 */
function recentlyUpdatedDocs (live) {
  let log;
  try {
    log = require('child_process').execFileSync('git', ['log', '-n', '150', '--format=@%cs', '--name-only', '--', 'app/docs'],
      { cwd: path.join(__dirname, '..'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch (e) { return []; }
  const byPath = {};
  live.forEach(function (d) { byPath['app' + d.href.replace(/^\/docs/, '/docs')] = d; });
  const seen = {};
  const out = [];
  let day = null;
  log.split('\n').forEach(function (line) {
    if (out.length >= 10 || !line) return;
    if (line[0] === '@') { day = line.slice(1); return; }
    const key = line.replace(/\.(md|html)$/, '');
    const d = byPath[key];
    if (!d || seen[key]) return;
    seen[key] = true;
    out.push(Object.assign({}, d, {
      updated: new Date(day + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    }));
  });
  return out;
}

// briefs/*.md grouped for the /docs card. A saved-for-later brief is a draft, so draft = not started.
const briefsDir = path.join(__dirname, '..', 'briefs');
const BRIEF_GROUPS = [
  { title: 'Not started', statuses: ['draft'] },
  { title: 'In progress', statuses: ['agreed', 'building'] },
  { title: 'Complete', statuses: ['done'] }
];
function listBriefs () {
  if (!fs.existsSync(briefsDir)) return [];
  const briefs = fs.readdirSync(briefsDir).filter(function (f) { return f.endsWith('.md') && f[0] !== '_'; }).map(function (f) {
    const md = fs.readFileSync(path.join(briefsDir, f), 'utf8');
    const field = function (k) { return (new RegExp('^' + k + ':\\s*(.+)$', 'm').exec(md) || [])[1] || ''; };
    return { href: '/docs/briefs/' + f.replace(/\.md$/, ''), title: field('title') || f, status: field('status').trim() || 'draft', started: field('started') };
  }).sort(function (a, b) { return b.started.localeCompare(a.started); });
  return BRIEF_GROUPS.map(function (g) {
    return { title: g.title, docs: briefs.filter(function (b) { return g.statuses.indexOf(b.status) !== -1; }) };
  }).filter(function (g) { return g.docs.length; });
}

/**
 * Find a doc anywhere on disk by its base filename (for legacy redirects).
 * Filenames are unique across app/docs.
 */
function findDocByFilename (filename) {
  return listDocFiles().find(function (d) { return d.base === filename; }) || null;
}

/**
 * Where a renamed or merged doc now lives, with the section it was merged
 * into: DOCS_RENAMED values may carry a #fragment. Returns an href or null.
 */
function findRenamedDoc (filename) {
  const to = DOCS_RENAMED[filename];
  if (!to) return null;
  const hit = findDocByFilename(to.split('#')[0]);
  return hit ? hit.href + (to.indexOf('#') === -1 ? '' : '#' + to.split('#')[1]) : null;
}

/**
 * Documentation index: one tab per DOCS_SECTIONS entry, then the archive.
 *
 * Route: GET /docs
 */
router.get('/docs', function (req, res) {
  try {
    // ?topic= is the old way in: send it to that section's tab, which the tabs
    // component opens from the URL fragment.
    const q = req.query.topic;
    if (q) {
      const slug = DOCS_SECTIONS.some(function (s) { return s.slug === q; }) ? q : DOCS_TOPIC_ALIASES[q];
      return res.redirect('/docs' + (slug ? '#' + slug : ''));
    }
    res.render('tools/docs/index', Object.assign(buildDocsIndex(req.query.type), { assessmentChildren: assessmentChildren() }));
  } catch (err) {
    console.error('Error loading documentation index:', err);
    res.status(500).render('error', { error: 'Error loading documentation', message: err.message });
  }
});

/**
 * Serve a single doc: app/docs/<topic>/<type>/<file>.
 * Markdown is rendered via marked; HTML artefacts are sent raw.
 *
 * Route: GET /docs/:topic/:type/:file
 */
router.get('/docs/:topic/:type/:file', function (req, res) {
  const topic = req.params.topic;
  const type = req.params.type;
  const file = req.params.file;
  if (![topic, type, file].every(function (s) { return SAFE_DOC_SEGMENT.test(s); })) {
    return res.status(400).send('Invalid request');
  }
  const dir = path.join(docsDir, topic, type);
  const htmlPath = path.join(dir, file + '.html');
  const mdPath = path.join(dir, file + '.md');

  if (fs.existsSync(htmlPath)) {
    let html = fs.readFileSync(htmlPath, 'utf8');
    // Local-only in-browser editor (never on Heroku, never on generated docs).
    if (!process.env.DYNO) {
      const rel = path.join(topic, type, file + '.html');
      if (docsEditor.isEditableDoc(html, rel)) {
        html = docsEditor.injectEditable(html, { topic: topic, type: type, file: file });
      }
    }
    // Shown in place of the doc's own back link — see lib/docs-chrome.js
    res.locals.docBreadcrumbs = docBreadcrumbs(topic, type, file);
    // The shared Defra chrome. AFTER the editor, so the editor only ever scans
    // and numbers the artefact's own elements — chrome injected first would
    // shift every index and break a save. See lib/docs-chrome.js.
    return docsChrome.inject(res, html, function (err, chromed) {
      if (err) return res.type('html').send(html);
      return res.type('html').send(chromed);
    });
  }
  if (fs.existsSync(mdPath)) {
    const markdown = fs.readFileSync(mdPath, 'utf8');
    const doc = docsMarkdown.render(markdown);
    const html = sanitiseHtml(doc.html);
    const titleMatch = markdown.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1] : humaniseSlug(file);
    return res.render('tools/docs/page', {
      title: title,
      content: html,
      // A rail only on a doc long enough to need one (_template.html's rule).
      contents: doc.contents.length >= 4 ? doc.contents : null,
      breadcrumbs: docBreadcrumbs(topic, type, file),
      backLink: '/docs',
      backLinkText: 'notes and thinking'
    });
  }
  // Archiving a doc moves it between type folders, so an older link points at a
  // path that no longer exists. Fall through to the topic's archive folder
  // before giving up.
  if (type !== 'archive') {
    const archiveDir = path.join(docsDir, topic, 'archive');
    if (fs.existsSync(path.join(archiveDir, file + '.html')) ||
        fs.existsSync(path.join(archiveDir, file + '.md'))) {
      return res.redirect(301, '/docs/' + topic + '/archive/' + file);
    }
  }

  // Moving a doc to another topic breaks the same way. Filenames are unique
  // across the tree, so look the file up wherever it landed before giving up.
  const moved = findDocByFilename(file);
  if (moved) return res.redirect(301, moved.href);

  // Renaming a doc's file breaks older links too. Never remove an entry.
  const renamed = findRenamedDoc(file);
  if (renamed) return res.redirect(301, renamed);

  return res.status(404).render('error', {
    error: 'Page not found',
    message: 'This page could not be found.'
  });
});

/**
 * Save in-browser doc edits back to the source .html file. LOCAL ONLY.
 *
 * Body: urlencoded `payload` = JSON { topic, type, file, sig, edits:[{index,next}] }.
 * `sig` is the editable-element count captured when the page was served; if the
 * file's structure has changed since, we reject and ask the client to reload.
 *
 * Route: POST /docs-editor/save
 */
router.post('/docs-editor/save', function (req, res) {
  if (process.env.DYNO) {
    return res.status(403).json({ error: 'Editing is disabled in this environment' });
  }
  let payload;
  try {
    payload = JSON.parse(req.body.payload || '{}');
  } catch (e) {
    return res.status(400).json({ error: 'Invalid payload' });
  }
  const topic = payload.topic;
  const type = payload.type;
  const file = payload.file;
  if (![topic, type, file].every(function (s) { return typeof s === 'string' && SAFE_DOC_SEGMENT.test(s); })) {
    return res.status(400).json({ error: 'Invalid file path' });
  }
  const rel = path.join(topic, type, file + '.html');
  const full = path.join(docsDir, rel);
  if (full.indexOf(docsDir + path.sep) !== 0 || !fs.existsSync(full)) {
    return res.status(404).json({ error: 'Document not found' });
  }
  const html = fs.readFileSync(full, 'utf8');
  if (!docsEditor.isEditableDoc(html, rel)) {
    return res.status(403).json({ error: 'This document is generated and cannot be edited here' });
  }
  const current = docsEditor.scanEditable(html).length;
  if (payload.sig !== current) {
    return res.status(409).json({ error: 'The document has changed on disk — reload the page and try again' });
  }
  const result = docsEditor.applyEdits(html, payload.edits);
  fs.writeFileSync(full, result.html, 'utf8');
  return res.json({ ok: true, applied: result.applied });
});

/**
 * One brief from briefs/, rendered like a markdown doc.
 *
 * Route: GET /docs/briefs/:file
 */
router.get('/docs/briefs/:file', function (req, res, next) {
  const file = req.params.file;
  const mdPath = path.join(briefsDir, file + '.md');
  if (!SAFE_DOC_SEGMENT.test(file) || file[0] === '_' || !fs.existsSync(mdPath)) return next();
  const markdown = fs.readFileSync(mdPath, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
  const titleMatch = markdown.match(/^#\s+(.+)$/m);
  return res.render('tools/docs/page', {
    title: titleMatch ? titleMatch[1] : humaniseSlug(file),
    content: sanitiseHtml(docsMarkdown.render(markdown).html),
    backLink: '/docs#briefs',
    backLinkText: 'notes and thinking'
  });
});

/**
 * Legacy redirect - old flat /docs/<file> URLs resolve to the new tree path.
 *
 * Route: GET /docs/:filename
 */
router.get('/docs/:filename', function (req, res) {
  const filename = req.params.filename;
  if (!SAFE_DOC_SEGMENT.test(filename)) {
    return res.status(400).send('Invalid filename');
  }
  const hit = findDocByFilename(filename);
  const target = hit ? hit.href : findRenamedDoc(filename);
  if (target) {
    return res.redirect(301, target);
  }
  return res.status(404).render('error', {
    error: 'Page not found',
    message: 'The page "' + filename + '" could not be found.'
  });
});

// ============================================
// CHANGE LOG
// ============================================

/**
 * Bugs raised from reviewing production against the prototype. One page per
 * bug: what is wrong, production and the prototype side by side, the fix.
 *
 * Routes: GET /bugs, GET /bugs/:slug
 * Templates: views/tools/bugs/index.njk, views/tools/bugs/bug.njk
 */
router.get('/bugs', function (req, res) {
  res.render('tools/bugs/index', { bugs: findBugs() });
});

router.get('/bugs/:slug', function (req, res, next) {
  var bug = findBugBySlug(req.params.slug);
  if (!bug) return next();
  res.render('tools/bugs/bug', { bug: bug });
});

/**
 * Build guides: what to build for each feature, for developers. Each is a
 * docs-library HTML file named <feature>-build-guide.html.
 *
 * Route: GET /build-guides
 * Template: views/tools/build-guides/index.njk
 */
router.get('/build-guides', function (req, res) {
  res.render('tools/build-guides/index', { guides: findBuildGuides() });
});

/**
 * Skills: the project's Claude skills, by theme (hand-kept).
 *
 * Route: GET /skills
 * Template: views/tools/skills/index.njk
 */
router.get('/skills', function (req, res) {
  res.render('tools/skills/index');
});

/**
 * Feature assessments: where each feature is up to before it goes to build.
 * Worked out on each request from app/docs/_assessments.json and git.
 *
 * Route: GET /assessments, GET /assessments/:feature
 * Templates: views/tools/assessments/index.njk, views/tools/assessments/feature.njk
 */
router.get('/assessments', function (req, res) {
  res.render('tools/assessments/index', { features: findAssessments() });
});

router.get('/assessments/:feature', function (req, res, next) {
  const feature = findAssessments().find(function (f) { return f.slug === req.params.feature; });
  if (!feature) return next();
  res.render('tools/assessments/feature', { feature: feature });
});

/**
 * What has changed, newest first.
 *
 * Built by app/utils/find-changes.js from two sources: curated change
 * records in app/data/changes/, and commit metadata generated into
 * app/data/changelog.json by scripts/generate-changelog.js.
 *
 * Route: GET /changes  (optionally ?milestone=<id>)
 * Template: views/tools/changes/index.njk
 */
router.get('/changes', function (req, res) {
  var milestones = getMilestones();
  var selectedId = req.query.milestone || null;
  var selected = milestones.find(function (m) { return m.id === selectedId; }) || null;

  // Only changes with a curated record are listed. A bare commit (refactor,
  // chore, data fix) has no record to open, so it stays in git rather than
  // adding noise here.
  var changes = findChanges().filter(function (change) {
    return change.hasRecord;
  });
  if (selected) {
    changes = changes.filter(function (change) {
      return change.milestoneIds.indexOf(selected.id) !== -1;
    });
  }

  // Titles for the milestone labels shown against each row.
  var milestoneTitles = {};
  milestones.forEach(function (m) { milestoneTitles[m.id] = m.title; });

  // The filter, grouped the way the homepage groups its cards, so a milestone
  // reads under the section that explains it ("Option 2" under CDP migration).
  // A milestone with no records has nothing to filter to, so it is left out —
  // unless it is the one in the URL.
  var recordCounts = {};
  findChanges().forEach(function (change) {
    if (!change.hasRecord) return;
    change.milestoneIds.forEach(function (id) { recordCounts[id] = (recordCounts[id] || 0) + 1; });
  });
  var MILESTONE_GROUPS = [
    { key: 'cdp-migration', title: 'CDP migration' },
    { key: 'coc', title: 'Certificates of compliance' },
    { key: 'experiments', title: 'Experiments' }
  ];
  var groupKeyFor = function (m) {
    if (m.tab === 'coc') return 'coc';
    if (m.section === 'cdp-migration') return 'cdp-migration';
    return 'experiments';
  };
  // Within a group, the homepage's card order. A milestone with no card there
  // goes last.
  var indexSource = fs.readFileSync(path.join(__dirname, 'views', 'index.njk'), 'utf8');
  var cardPosition = function (m) {
    var at = indexSource.indexOf(m.title);
    return at === -1 ? Infinity : at;
  };
  var milestoneGroups = MILESTONE_GROUPS.map(function (group) {
    return {
      title: group.title,
      milestones: milestones
        .filter(function (m) { return groupKeyFor(m) === group.key; })
        .filter(function (m) { return recordCounts[m.id] || (selected && selected.id === m.id); })
        .sort(function (a, b) { return cardPosition(a) - cardPosition(b); })
    };
  }).filter(function (group) { return group.milestones.length; });

  // Themes bundle related records into one impact view. Shown only on the
  // unfiltered list — they span milestones, so they don't belong under a
  // single milestone filter.
  var themes = selected ? [] : getThemes();

  res.render('tools/changes/index', {
    changes: changes,
    themes: themes,
    milestones: milestones,
    milestoneGroups: milestoneGroups,
    milestoneTitles: milestoneTitles,
    selectedMilestone: selected
  });
});

/**
 * A theme — the full impact of one behaviour, bundled across every record and
 * surface it touched. The route that answers "where does all of X land?".
 *
 * Two path segments, so it never collides with /changes/:slug.
 *
 * Route: GET /changes/theme/:slug
 * Template: views/tools/changes/theme.njk
 */
router.get('/changes/theme/:slug', function (req, res, next) {
  var theme = findThemeBySlug(req.params.slug);
  if (!theme) return next();

  var milestoneTitles = {};
  getMilestones().forEach(function (m) { milestoneTitles[m.id] = m.title; });

  res.render('tools/changes/theme', {
    theme: theme,
    milestoneTitles: milestoneTitles
  });
});

/**
 * A single change record — what changed, why, and before/after.
 *
 * Only changes with a curated record have a slug, so this 404s for a bare
 * commit. The listing only links rows that have one.
 *
 * Route: GET /changes/:slug
 * Template: views/tools/changes/change.njk
 */
// Change records that became build guides. The record is deleted; its address
// still works.
var CHANGES_MOVED_TO_BUILD_GUIDES = {
  'current-year-decision-history': '/docs/certificates-of-compliance/requirements/current-year-build-guide'
};

router.get('/changes/:slug', function (req, res, next) {
  if (CHANGES_MOVED_TO_BUILD_GUIDES[req.params.slug]) return res.redirect(301, CHANGES_MOVED_TO_BUILD_GUIDES[req.params.slug]);
  var change = findChangeBySlug(req.params.slug);
  // Only a curated record has a page. A bare commit — including one whose
  // record has since been removed or merged into another — 404s rather than
  // resolving to an empty page.
  if (!change || !change.hasRecord) return next();

  var milestoneTitles = {};
  getMilestones().forEach(function (m) { milestoneTitles[m.id] = m.title; });

  res.render('tools/changes/change', {
    change: change,
    milestoneTitles: milestoneTitles
  });
});

// ============================================
// LEGACY ARTEFACT REDIRECTS
// ============================================
//
// HTML artefacts now live under app/docs/<topic>/<type>/ alongside markdown
// docs (see DOCUMENTATION ROUTES above). These redirects keep old /artifacts
// links working by resolving them into the unified /docs tree.

router.get(['/artifacts', '/artifacts/'], function (req, res) {
  res.redirect(301, '/docs');
});

router.get('/artifacts/:filename', function (req, res) {
  const base = req.params.filename.replace(/\.html$/, '');
  const hit = SAFE_DOC_SEGMENT.test(base) ? findDocByFilename(base) : null;
  res.redirect(301, hit ? hit.href : '/docs');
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
// A producer's generated registration or packaging data file, built on request
// (lib/generated-submissions.js). The last path segment is the name the file
// saves as. A record with no generated file gets the published example file.
router.get('/generated-submission-files/:kind/:orgId/:key/:name', function (req, res) {
  const generated = require('./lib/generated-submissions');
  const file = generated.fileByKey(req.params.kind, req.params.orgId, req.params.key, req.params.name);
  if (!file) {
    return res.redirect('/public/submission-files/' + (req.params.kind === 'registration'
      ? 'organisation-details/sample-registration.csv'
      : 'packaging-data/example-2025-large-producer.csv'));
  }
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="' + String(file.name).replace(/[^\w.\-]/g, '_') + '"');
  res.send(generated.toCsv(file));
});

require("./routes/v0");
require("./routes/v1");
require("./routes/v2");
require("./routes/v3");
require("./routes/v3/main");
require("./routes/v4");
