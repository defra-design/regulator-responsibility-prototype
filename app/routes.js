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

// Topics in display order. Folders not listed here (Archive, screenshots) are
// ignored by the index. Add a topic here to surface it.
const DOCS_TOPICS = [
  // First, so the CDP move & improve group (which sits where its first
  // member does) leads the index.
  {
    slug: 'cdp-across-journeys',
    title: 'Across the journeys',
    description: 'Comparisons and thinking that span every CDP journey rather than sitting inside one of them.'
  },
  {
    slug: 'certificates-of-compliance',
    title: 'Certificates of compliance',
    description: 'Requirements, design options, audits, research and reference for the certificates of compliance work (v3).'
  },
  {
    slug: 'caseworking',
    title: 'Caseworking',
    description: 'Overview, data audits, research and reference for the caseworking prototype.'
  },
  {
    slug: 'registration',
    title: 'Registration',
    description: 'Design options and thinking for the registration journeys.'
  },
  {
    slug: 'packaging-data',
    title: 'Packaging data',
    description: 'Audits and thinking for the packaging data submission journeys.'
  },
  {
    slug: 'approved-persons',
    title: 'Approved and delegated people',
    description: 'Audits and thinking for the applications for approved and delegated people.'
  },
  {
    slug: 'manage-account',
    title: 'Manage your account',
    description: 'Audits and thinking for the regulator account and team member journeys.'
  },
  {
    slug: 'organisation-details',
    title: 'Organisation details',
    description: 'Audits and thinking for the organisation details submissions journey.'
  },
  {
    slug: 'manage-organisation',
    title: 'Manage organisation and their approved person',
    description: 'Audits and thinking for the manage organisation and approved person journey.'
  },
  {
    slug: 'design-patterns',
    title: 'Design patterns',
    description: 'The pattern library — experimental design patterns for circular economy regulator caseworking services, and the Defra internal branding components they are built from.'
  },
  {
    slug: 'shared',
    title: 'Shared',
    description: 'Cross-cutting guidance, frontend references and prototype-wide documentation.'
  }
];

// Topics that read as one item in the index navigation. Several folders on
// disk, one entry in the nav, and each folder becomes a section inside it in
// the order given here. Presentation only: every member keeps its own folder
// and its own /docs/<topic>/<type>/<file> URLs, so nothing that links to a doc
// has to change. A member listed here stops appearing as a top-level item.
const DOCS_TOPIC_GROUPS = [
  {
    slug: 'cdp-migration',
    title: 'CDP move & improve',
    description: 'Audits and design thinking for the regulator journeys as they move to CDP — registration, packaging data, approved and delegated people, manage your account, organisation details, and manage organisation and their approved person.',
    members: ['cdp-across-journeys', 'registration', 'packaging-data', 'approved-persons', 'manage-account', 'organisation-details', 'manage-organisation', 'cdp-certificates-of-compliance'],
    // Split by the option a doc is about: 2.1 (v4, since 16 Oct 2026) is
    // listed by filename; everything else is option 2.0 (v3/cdp-migration).
    streams: [
      {
        title: 'Option 2.1',
        // Its sections sit straight under the group, with no stream heading
        hideHeading: true,
        docs: [
          'cdp-option-2-1-requirements-log',
          'regulator-index-layout-design-options',
          'manage-people-design-options',
          'rpd-regulators-pain-points',
          'cdp-option-2-1-registration-side-by-side',
          'cdp-option-2-1-packaging-data-side-by-side',
          'cdp-option-2-1-approved-people-side-by-side',
          'resubmissions-display',
          'allocation',
          'admin-user-allocation-sitemap',
          'basic-user-allocation-sitemap',
          'v4-csoc-allocation-scenarios-and-gaps',
          'v4-csoc-allocation-build-readiness',
          'v4-allocation-lists-scenarios-and-gaps',
          'v4-allocation-lists-build-readiness',
          'COC_TRACKER_TEMPLATE'
        ],
        // Docs about one journey that live in cdp-across-journeys, filed
        // under that journey's section without moving them (their URLs stay).
        sectionOf: {
          'regulator-index-layout-design-options': 'Homepage',
          'cdp-option-2-1-registration-side-by-side': 'Registration',
          'cdp-option-2-1-packaging-data-side-by-side': 'Packaging data',
          'cdp-option-2-1-approved-people-side-by-side': 'Approved and delegated people',
          'manage-people-design-options': 'Approved and delegated people'
        }
      }
    ],
    streamFallback: 'Option 2.0',
    // Option 2.0 is superseded by 2.1, so its docs sit in a closed details.
    archiveFallback: true
  }
];

// Old doc filename -> new filename, for docs whose file was renamed.
const DOCS_RENAMED = {
  'defra-internal-components': 'defra-internal-components-build-guide',
  'cdp-option-2-journeys': 'regulator-journeys',
  'submission-history-resubmissions': 'resubmissions-display'
};

// member slug -> group slug, built once from the list above.
const DOCS_TOPIC_GROUP_OF = {};
DOCS_TOPIC_GROUPS.forEach(function (group) {
  group.members.forEach(function (slug) { DOCS_TOPIC_GROUP_OF[slug] = group.slug; });
});

// Type sub-folders in display order. Unknown types fall to the end, and
// 'archive' (retired docs) always sorts last of all.
const DOCS_TYPE_LABELS = {
  overview: 'Overview',
  patterns: 'Patterns',
  product: 'Product',
  'problem-statements': 'Problem statements',
  requirements: 'Requirements',
  'design-options': 'Design options',
  implementation: 'Implementation',
  audits: 'Audits',
  research: 'Research',
  'compliance-checks': 'Compliance checks',
  reference: 'Reference',
  guidance: 'Guidance',
  archive: 'Archive'
};

// Work areas, in display order. Where a topic appears here the index groups its
// docs by the area of work they belong to rather than by the type sub-folder
// they happen to sit in — someone arrives asking "what do we have on compliance
// checks", not "what design options do we have". Docs are listed by base
// filename and render in the order given. Anything the map does not claim falls
// into a trailing group, so a new doc is never invisible; archived docs are
// pulled out separately and shown in a details at the foot of the page.
const DOCS_AREAS = {
  caseworking: [
    {
      title: 'Single producer view',
      docs: [
        'registration-details-design-options'
      ]
    },
    {
      title: 'How the teams work today',
      docs: [
        'CW_REGULATOR_TEAMS',
        'direct-registration-journey-map'
      ]
    },
    {
      title: 'Capability mapping by team',
      docs: [
        'direct-registrants-workflow'
      ]
    },
    {
      title: 'Product direction',
      docs: [
        'problem-statement-supporting-regulators'
      ]
    },
    {
      title: 'User needs and data',
      docs: [
        'regulator-user-needs',
        'CW_GREY_IT_FEATURE_GAPS',
        'CW_DATA_SETS'
      ]
    }
  ]
};

// Streams of work, in display order. Where a topic appears here the index puts
// each stream under its own heading, with the usual type tables beneath it, so
// the split between streams is the first thing you see. Docs are listed by base
// filename; anything not claimed falls into a trailing stream.
const DOCS_STREAMS = {
  'certificates-of-compliance': [
    {
      title: 'MVP',
      // Listed first in the stream, ahead of the type tables
      sections: [
        { title: 'Audits', docs: ['csoc-states', 'csoc-scenarios-and-gaps', 'csoc-scenarios'] }
      ],
      docs: [
        'ITERATION_1_REQUIREMENTS',
        'csoc-list-sorting',
        'csoc-scenarios',
        'current-year-history',
        'cancelled-submissions',
        'csoc-states',
        'csoc-scenarios-and-gaps',
        'cancelled-submission-logic',
        'mvp-screen-sitemap',
        'reporting-design-options',
        'atos_ur_doc',
        'COC_OVERVIEW'
      ]
    }
  ]
};

// Topics that cut across the folders. Each is its own item in the index
// navigation, holding the docs named here wherever their files live: the files
// stay in their folders and keep their URLs, and only the index moves them.
// Listed by base filename; `after` is the topic it follows in the navigation.
const DOCS_CROSS_TOPICS = [
  {
    // CSoC allocation docs, folded into CDP move & improve (see DOCS_TOPIC_GROUPS)
    slug: 'cdp-certificates-of-compliance',
    title: 'Certificates of compliance',
    after: 'cdp-across-journeys',
    docs: [
      'allocation',
      'admin-user-allocation-sitemap',
      'basic-user-allocation-sitemap',
      'v4-csoc-allocation-scenarios-and-gaps',
      'v4-csoc-allocation-build-readiness',
      'COC_TRACKER_TEMPLATE'
    ]
  },
  {
    slug: 'allocation',
    title: 'Allocation',
    description: 'System-wide allocation: the roles, requirements, shared components and audits that apply to every process. Notes on one process\'s allocation journey stay with that process.',
    after: 'certificates-of-compliance',
    docs: [
      'allocation-roles-and-requirements',
      'allocation-panel-design-options'
    ]
  },
  {
    slug: 'case-notes',
    title: 'Case notes',
    after: 'allocation',
    docs: [
      'case-notes-timeline-design-options'
    ]
  },
  {
    slug: 'compliance-checks',
    title: 'Compliance checks',
    after: 'caseworking',
    docs: [
      'regulator-checklist-direct-registrants',
      'regulator-checklist-small-direct-registrants',
      'checklist-cross-analysis'
    ]
  }
];

// doc filename -> cross topic, built once from the list above.
const DOCS_CROSS_TOPIC_OF = {};
DOCS_CROSS_TOPICS.forEach(function (cross) {
  cross.docs.forEach(function (name) { DOCS_CROSS_TOPIC_OF[name] = cross; });
});

/**
 * Split a topic's type groups by stream, using DOCS_STREAMS. Each stream keeps
 * the type tables, in type order, holding only its own docs. Archived docs are
 * left out — they are listed separately. Returns null for a topic with no
 * stream map.
 */
function groupTopicByStream (topicSlug, types) {
  const map = DOCS_STREAMS[topicSlug];
  if (!map) return null;
  const streamOf = {};
  map.forEach(function (stream) {
    stream.docs.forEach(function (name) { streamOf[name] = stream.title; });
  });
  const fallback = 'Not yet placed in a stream';
  const titles = map.map(function (s) { return s.title; }).concat(fallback);
  const live = [];
  types.forEach(function (t) {
    if (t.slug !== 'archive') t.docs.forEach(function (d) { live.push(d); });
  });
  return titles.map(function (title) {
    const stream = map.find(function (s) { return s.title === title; });
    // A stream's own sections claim their docs before the type tables do
    const sections = ((stream && stream.sections) || []).map(function (section) {
      return {
        slug: null,
        title: section.title,
        docs: section.docs
          .map(function (name) { return live.find(function (d) { return d.filename === name; }); })
          .filter(Boolean)
      };
    });
    const inSection = {};
    sections.forEach(function (s) { s.docs.forEach(function (d) { inSection[d.filename] = true; }); });
    const streamTypes = types
      .filter(function (t) { return t.slug !== 'archive'; })
      .map(function (t) {
        return {
          slug: t.slug,
          title: t.title,
          docs: t.docs.filter(function (d) {
            return !inSection[d.filename] && (streamOf[d.filename] || fallback) === title;
          })
        };
      });
    // A section titled like a type table joins that table, its docs first
    const merged = sections.filter(function (s) {
      const type = streamTypes.find(function (t) { return t.title === s.title; });
      if (type) type.docs = s.docs.concat(type.docs);
      return !type;
    });
    return { title: title, types: merged.concat(streamTypes).filter(function (t) { return t.docs.length; }) };
  }).filter(function (s) { return s.types.length; });
}

/**
 * The section of a stream a doc sits in, if the stream lists it in one.
 */
function docStreamSection (stream, file) {
  const section = ((stream && stream.sections) || []).find(function (s) { return s.docs.indexOf(file) !== -1; });
  return section ? section.title : null;
}

function humaniseSlug (slug) {
  return slug.replace(/[-_]/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
}

/**
 * Sort rank for a type sub-folder: listed types keep their declared order,
 * unknown types fall to the end, archive sits below everything.
 */
function docsTypeRank (slug, typeOrder) {
  if (slug === 'archive') return 999;
  const i = typeOrder.indexOf(slug);
  return i === -1 ? 99 : i;
}

/**
 * Build a listing entry for one doc file (.md or .html).
 */
function buildDocEntry (topicSlug, typeSlug, file) {
  const fullPath = path.join(docsDir, topicSlug, typeSlug, file);
  const isHtml = file.endsWith('.html');
  const base = file.replace(/\.(md|html)$/, '');
  const content = fs.readFileSync(fullPath, 'utf8');
  const stats = fs.statSync(fullPath);
  let title;
  let description = null;
  if (isHtml) {
    const t = content.match(/<title>([\s\S]*?)<\/title>/i);
    title = t ? t[1].trim() : humaniseSlug(base);
    // Match to the same quote the attribute opened with. The old [^"']* class ended
    // the capture at the first apostrophe, so any description containing one — "the
    // Environment Agency's checklists" — was cut off mid-sentence on the card.
    const d = content.match(/<meta\s+name=["']description["']\s+content=(["'])([\s\S]*?)\1/i);
    description = d ? d[2] : null;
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
  }
  return {
    filename: base,
    title: title,
    description: description,
    format: isHtml ? 'html' : 'md',
    href: '/docs/' + topicSlug + '/' + typeSlug + '/' + base,
    lastModified: stats.mtime
  };
}

/**
 * Regroup a topic's docs by work area, using the DOCS_AREAS map. Archived docs
 * are excluded — they are listed separately. Returns null for a topic with no
 * area map, so it keeps the by-type grouping.
 */
function groupTopicByArea (topicSlug, types) {
  const map = DOCS_AREAS[topicSlug];
  if (!map) return null;
  const live = [];
  types.forEach(function (t) {
    if (t.slug === 'archive') return;
    t.docs.forEach(function (d) { live.push(d); });
  });
  const claimed = {};
  const areas = map.map(function (area) {
    const docs = area.docs
      .map(function (name) {
        return live.find(function (d) { return d.filename === name; });
      })
      .filter(Boolean);
    docs.forEach(function (d) { claimed[d.filename] = true; });
    return { title: area.title, docs: docs };
  }).filter(function (a) { return a.docs.length; });
  const unplaced = live.filter(function (d) { return !claimed[d.filename]; });
  if (unplaced.length) {
    areas.push({ title: 'Not yet placed in a work area', docs: unplaced });
  }
  return areas;
}

/**
 * The id a section of the docs index carries, so a breadcrumb can link to it.
 */
function docsAnchor (title) {
  return 'section-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/**
 * Breadcrumbs for one doc: where the docs index lists it. Mirrors the index's
 * grouping (topic group, work area or type sub-folder) without scanning the
 * tree, so it costs nothing per request. A build guide is listed under Build
 * guides, so that is where its trail starts.
 */
function docBreadcrumbs (topicSlug, typeSlug, file) {
  if (typeSlug === 'requirements' && /-build-guide$/.test(file)) {
    return [{ text: 'Build guides', href: '/build-guides' }];
  }
  const topic = DOCS_TOPICS.find(function (t) { return t.slug === topicSlug; });
  if (!topic) return [{ text: 'Notes and thinking', href: '/docs' }];

  // A doc a cross topic claims is listed there, under its type table.
  const cross = typeSlug !== 'archive' && DOCS_CROSS_TOPIC_OF[file];
  if (cross && DOCS_TOPIC_GROUP_OF[cross.slug]) {
    const crossGroup = DOCS_TOPIC_GROUPS.find(function (g) { return g.slug === DOCS_TOPIC_GROUP_OF[cross.slug]; });
    return [
      { text: 'Notes and thinking', href: '/docs' },
      { text: crossGroup.title, href: '/docs?topic=' + crossGroup.slug },
      { text: cross.title, href: '/docs?topic=' + crossGroup.slug }
    ];
  }
  if (cross) {
    const typeTitle = DOCS_TYPE_LABELS[typeSlug] || humaniseSlug(typeSlug);
    return [
      { text: 'Notes and thinking', href: '/docs' },
      { text: cross.title, href: '/docs?topic=' + cross.slug },
      { text: typeTitle, href: '/docs?topic=' + cross.slug + '#' + docsAnchor(cross.slug + ' ' + typeTitle) }
    ];
  }

  const group = DOCS_TOPIC_GROUPS.find(function (g) { return g.slug === DOCS_TOPIC_GROUP_OF[topicSlug]; });
  const tab = group || topic;
  const tabHref = '/docs?topic=' + tab.slug;

  let section;
  if (typeSlug === 'archive') {
    section = null;
  } else if (group) {
    section = topic.title;
  } else if (DOCS_AREAS[topicSlug]) {
    const area = DOCS_AREAS[topicSlug].find(function (a) { return a.docs.indexOf(file) !== -1; });
    section = area ? area.title : 'Not yet placed in a work area';
  } else {
    section = DOCS_TYPE_LABELS[typeSlug] || humaniseSlug(typeSlug);
  }

  const crumbs = [
    { text: 'Notes and thinking', href: '/docs' },
    { text: tab.title, href: tabHref }
  ];
  if (section && DOCS_STREAMS[topicSlug]) {
    const stream = DOCS_STREAMS[topicSlug].find(function (s) { return s.docs.indexOf(file) !== -1; });
    const streamTitle = stream ? stream.title : 'Not yet placed in a stream';
    crumbs.push({ text: streamTitle, href: tabHref + '#' + docsAnchor(tab.slug + ' ' + streamTitle) });
    const within = docStreamSection(stream, file) || section;
    crumbs.push({ text: within, href: tabHref + '#' + docsAnchor(tab.slug + ' ' + streamTitle + ' ' + within) });
    return crumbs;
  }
  if (section) crumbs.push({ text: section, href: tabHref + '#' + docsAnchor(tab.slug + ' ' + section) });
  else crumbs.push({ text: 'Archive', href: tabHref });
  return crumbs;
}

/**
 * Scan app/docs/<topic>/<type>/ and build the topic -> type -> docs tree.
 * Runs on each request so new files appear without a restart.
 */
function buildDocsTree () {
  const typeOrder = Object.keys(DOCS_TYPE_LABELS);
  // Docs claimed by a cross topic, keyed by its slug then type slug. They are
  // taken out of their folder's topic as the tree is scanned, so no topic
  // lists a doc twice.
  const pulled = {};
  function pull (typeSlug, docs) {
    return docs.filter(function (doc) {
      const cross = DOCS_CROSS_TOPIC_OF[doc.filename];
      if (!cross) return true;
      pulled[cross.slug] = pulled[cross.slug] || {};
      pulled[cross.slug][typeSlug] = pulled[cross.slug][typeSlug] || [];
      pulled[cross.slug][typeSlug].push(doc);
      return false;
    });
  }
  const built = DOCS_TOPICS.map(function (topic) {
    const topicPath = path.join(docsDir, topic.slug);
    let types = [];
    if (fs.existsSync(topicPath)) {
      types = fs.readdirSync(topicPath)
        .filter(function (t) {
          return SAFE_DOC_SEGMENT.test(t) && fs.statSync(path.join(topicPath, t)).isDirectory();
        })
        .map(function (typeSlug) {
          const typePath = path.join(topicPath, typeSlug);
          const docs = fs.readdirSync(typePath)
            .filter(function (f) { return (f.endsWith('.md') || f.endsWith('.html')) && !f.startsWith('_'); })
            // Build guides are listed at /build-guides, not among the notes
            .filter(function (f) { return !/-build-guide\.html$/.test(f); })
            // The patterns page is in the docs navigation, not among the notes
            .filter(function (f) { return !(topic.slug === 'design-patterns' && typeSlug === 'patterns' && f === 'patterns.html'); })
            .map(function (f) { return buildDocEntry(topic.slug, typeSlug, f); })
            .sort(function (a, b) { return b.lastModified - a.lastModified; });
          return { slug: typeSlug, title: DOCS_TYPE_LABELS[typeSlug] || humaniseSlug(typeSlug), docs: typeSlug === 'archive' ? docs : pull(typeSlug, docs) };
        })
        .filter(function (t) { return t.docs.length; })
        .sort(function (a, b) {
          return docsTypeRank(a.slug, typeOrder) - docsTypeRank(b.slug, typeOrder);
        });
    }
    const docCount = types.reduce(function (n, t) { return n + t.docs.length; }, 0);
    const archived = types.find(function (t) { return t.slug === 'archive'; });
    return {
      slug: topic.slug,
      title: topic.title,
      description: topic.description,
      types: types,
      areas: groupTopicByArea(topic.slug, types),
      streams: groupTopicByStream(topic.slug, types),
      archive: archived ? archived.docs : [],
      docCount: docCount
    };
  }).filter(function (t) { return t.docCount; });

  // Each cross topic becomes one item, its docs in type tables in type order,
  // placed after the topic it names.
  DOCS_CROSS_TOPICS.forEach(function (cross) {
    const byType = pulled[cross.slug] || {};
    const types = Object.keys(byType)
      .map(function (typeSlug) {
        return { slug: typeSlug, title: DOCS_TYPE_LABELS[typeSlug] || humaniseSlug(typeSlug), docs: byType[typeSlug] };
      })
      .sort(function (a, b) { return docsTypeRank(a.slug, typeOrder) - docsTypeRank(b.slug, typeOrder); });
    const docCount = types.reduce(function (n, t) { return n + t.docs.length; }, 0);
    if (!docCount) return;
    const item = {
      slug: cross.slug,
      title: cross.title,
      description: cross.description,
      types: types,
      areas: null,
      streams: null,
      archive: [],
      docCount: docCount
    };
    const at = built.findIndex(function (t) { return t.slug === cross.after; });
    built.splice(at === -1 ? built.length : at + 1, 0, item);
  });

  return foldTopicGroups(built);
}

/**
 * Fold the members of a topic group into one synthetic topic, so several
 * folders read as a single item in the index navigation. The group takes the
 * position of its first member, each member becomes one section inside it, and
 * members with no docs are left out. Members keep their own folders and URLs —
 * this only changes how the index lists them.
 */
function foldTopicGroups (topics) {
  const out = [];
  const done = {};
  topics.forEach(function (topic) {
    const groupSlug = DOCS_TOPIC_GROUP_OF[topic.slug];
    if (!groupSlug) {
      out.push(topic);
      return;
    }
    if (done[groupSlug]) return;
    done[groupSlug] = true;

    const group = DOCS_TOPIC_GROUPS.find(function (g) { return g.slug === groupSlug; });
    const members = group.members
      .map(function (slug) {
        return topics.find(function (t) { return t.slug === slug; });
      })
      .filter(Boolean);

    // One section per member, its type sub-folders flattened into a single
    // list so the section reads as "everything we have on registration".
    const areas = members.map(function (member) {
      const docs = [];
      member.types.forEach(function (type) {
        if (type.slug === 'archive') return;
        type.docs.forEach(function (doc) { docs.push(doc); });
      });
      return { title: member.title, docs: docs };
    }).filter(function (area) { return area.docs.length; });

    const archive = [];
    members.forEach(function (member) {
      member.archive.forEach(function (doc) { archive.push(doc); });
    });

    out.push({
      slug: group.slug,
      title: group.title,
      description: group.description,
      types: [],
      areas: areas,
      streams: group.streams ? groupAreasByStream(group, areas) : null,
      archive: archive,
      docCount: members.reduce(function (n, member) { return n + member.docCount; }, 0)
    });
  });
  return out;
}

/**
 * Split a group's member sections by stream: each stream heading holds the
 * member sections again, with only its own docs. Docs no stream lists go to
 * the group's fallback stream.
 */
function groupAreasByStream (group, areas) {
  const streamOf = {};
  group.streams.forEach(function (stream) {
    stream.docs.forEach(function (name) { streamOf[name] = stream.title; });
  });
  const titles = group.streams.map(function (s) { return s.title; }).concat(group.streamFallback);
  return titles.map(function (title) {
    const sectionOf = (group.streams.find(function (s) { return s.title === title; }) || {}).sectionOf || {};
    const inStream = function (d) { return (streamOf[d.filename] || group.streamFallback) === title; };
    const allDocs = [];
    areas.forEach(function (area) {
      area.docs.filter(inStream).forEach(function (d) { allDocs.push({ doc: d, section: sectionOf[d.filename] || area.title }); });
    });
    return {
      title: title,
      hideHeading: !!(group.streams.find(function (s) { return s.title === title; }) || {}).hideHeading,
      archived: !!group.archiveFallback && title === group.streamFallback,
      // A sectionOf title that is not a member folder becomes a section of its own, listed first.
      types: Object.values(sectionOf).filter(function (t, i, all) {
        return all.indexOf(t) === i && !areas.some(function (a) { return a.title === t; });
      }).concat(areas.map(function (area) { return area.title; })).map(function (sectionTitle) {
        return {
          title: sectionTitle,
          docs: allDocs.filter(function (x) { return x.section === sectionTitle; }).map(function (x) { return x.doc; })
        };
      }).filter(function (t) { return t.docs.length; })
    };
  }).filter(function (s) { return s.types.length; });
}

/**
 * Find a doc anywhere in the tree by its base filename (for legacy redirects).
 */
function findDocByFilename (filename) {
  const tree = buildDocsTree();
  // A grouped topic keeps its docs in areas, not types, and archived docs sit
  // apart from both, so search all three.
  for (let i = 0; i < tree.length; i++) {
    const lists = tree[i].types.concat(tree[i].areas || []).map(function (t) { return t.docs; });
    lists.push(tree[i].archive || []);
    for (let j = 0; j < lists.length; j++) {
      const hit = lists[j].find(function (d) { return d.filename === filename; });
      if (hit) return hit;
    }
  }
  return null;
}

/**
 * Documentation index - topics, each with type sub-groups listing both
 * markdown docs and HTML artefacts.
 *
 * Route: GET /docs
 */
router.get('/docs', function (req, res) {
  try {
    const topics = buildDocsTree();
    const active = topics.find(function (t) { return t.slug === req.query.topic; });
    res.render('docs-index', { topics: topics, activeTopic: active ? active.slug : null, docsAnchor: docsAnchor });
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
    const html = sanitiseHtml(marked.parse(markdown));
    const titleMatch = markdown.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1] : humaniseSlug(file);
    return res.render('docs', {
      title: title,
      content: html,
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
  // A build guide is not in the docs tree, so look for it among the guides too.
  const renamed = DOCS_RENAMED[file] && (findDocByFilename(DOCS_RENAMED[file]) ||
    findBuildGuides().find(function (g) { return g.href.endsWith('/' + DOCS_RENAMED[file]); }));
  if (renamed) return res.redirect(301, renamed.href);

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
  if (hit) {
    return res.redirect(301, hit.href);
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
 * Templates: views/bugs.njk, views/bug.njk
 */
router.get('/bugs', function (req, res) {
  res.render('bugs', { bugs: findBugs() });
});

router.get('/bugs/:slug', function (req, res, next) {
  var bug = findBugBySlug(req.params.slug);
  if (!bug) return next();
  res.render('bug', { bug: bug });
});

/**
 * Build guides: what to build for each feature, for developers. Each is a
 * docs-library HTML file named <feature>-build-guide.html.
 *
 * Route: GET /build-guides
 * Template: views/build-guides.njk
 */
router.get('/build-guides', function (req, res) {
  res.render('build-guides', { guides: findBuildGuides() });
});

/**
 * What has changed, newest first.
 *
 * Built by app/utils/find-changes.js from two sources: curated change
 * records in app/data/changes/, and commit metadata generated into
 * app/data/changelog.json by scripts/generate-changelog.js.
 *
 * Route: GET /changes  (optionally ?milestone=<id>)
 * Template: views/changes.njk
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

  res.render('changes', {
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
 * Template: views/change-theme.njk
 */
router.get('/changes/theme/:slug', function (req, res, next) {
  var theme = findThemeBySlug(req.params.slug);
  if (!theme) return next();

  var milestoneTitles = {};
  getMilestones().forEach(function (m) { milestoneTitles[m.id] = m.title; });

  res.render('change-theme', {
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
 * Template: views/change.njk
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

  res.render('change', {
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
require("./routes/v0");
require("./routes/v1");
require("./routes/v2");
require("./routes/v3");
require("./routes/v3/main");
require("./routes/v4");
