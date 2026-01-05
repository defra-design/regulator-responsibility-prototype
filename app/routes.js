//
// For guidance on how to create routes see:
// https://prototype-kit.service.gov.uk/docs/create-routes
//

const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter();
const fs = require('fs');
const path = require('path');

// Helper function to check if a filename has experimental suffix (case-insensitive)
// Supports both [EXPERIMENT] and _experiment patterns
function isExperimental(filename) {
  const upperFilename = filename.toUpperCase();
  // Check for [EXPERIMENT] or _EXPERIMENT suffix before file extension
  return upperFilename.includes('[EXPERIMENT]') || upperFilename.includes('_EXPERIMENT');
}

// Helper function to remove experimental suffix from page name for display and URL
function cleanPageName(pageName) {
  // Remove experimental suffix (case-insensitive, with optional separator)
  // Handles "name[EXPERIMENT]", "name-[EXPERIMENT]", "name_experiment", and "name-experiment" patterns
  const cleaned = pageName.replace(/[-_]?\[experiment\]/i, '').replace(/[-_]?experiment/i, '');
  return cleaned
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// Function to scan directories and find all pages
function getPageList(versionPath) {
  const pages = {
    root: {
      stable: [],
      experimental: []
    },
    sections: {}
  };
  
  try {
    const fullPath = path.join(__dirname, 'views', versionPath);
    
    // Get all items in the version directory
    const items = fs.readdirSync(fullPath);
    
    items.forEach(item => {
      const itemPath = path.join(fullPath, item);
      const stats = fs.statSync(itemPath);
      
      // Skip includes and layouts folders
      if (item === 'includes' || item === 'layouts') {
        return;
      }
      
      if (stats.isFile() && (item.endsWith('.njk') || item.endsWith('.html'))) {
        // Root level page
        const pageName = item.replace('.njk', '').replace('.html', '');
        const isExp = isExperimental(item);
        const displayName = cleanPageName(pageName);
        
        const pageObj = {
          url: `${versionPath}/${pageName}`,
          name: displayName
        };
        
        if (isExp) {
          pages.root.experimental.push(pageObj);
        } else {
          pages.root.stable.push(pageObj);
        }
      } else if (stats.isDirectory()) {
        // Section with pages
        const sectionPages = {
          stable: [],
          experimental: []
        };
        const sectionPath = path.join(itemPath);
        
        try {
          const sectionFiles = fs.readdirSync(sectionPath);
          
          sectionFiles.forEach(file => {
            if (file.endsWith('.njk') || file.endsWith('.html')) {
              const pageName = file.replace('.njk', '').replace('.html', '');
              const isExp = isExperimental(file);
              const displayName = cleanPageName(pageName);
              
              const pageObj = {
                url: `${versionPath}/${item}/${pageName}`,
                name: displayName
              };
              
              if (isExp) {
                sectionPages.experimental.push(pageObj);
              } else {
                sectionPages.stable.push(pageObj);
              }
            }
          });
          
          // Only add section if it has at least one page
          if (sectionPages.stable.length > 0 || sectionPages.experimental.length > 0) {
            const sectionName = item
              .split('-')
              .map(word => word.charAt(0).toUpperCase() + word.slice(1))
              .join(' ');
            
            pages.sections[sectionName] = sectionPages;
          }
        } catch (err) {
          // Skip if can't read directory
        }
      }
    });
  } catch (err) {
    console.error(`Error scanning ${versionPath}:`, err.message);
  }
  
  return pages;
}

// Route for index page with automatic page listing
router.get('/', function (req, res) {
  // Define your versions with descriptions (most recent first)
  const versions = [
    {
      name: 'Release 17',
      path: 'v1',
      date: '12/25',
      description: 'Changes to the Manage Registration submissions pages, previously agreed by Atos.',
      startPage: 'v1/regulator-index'
    },
    {
      name: 'Baseline',
      path: 'baseline',
      date: '11/25',
      description: 'This version documents the as-is process for regulators. This will form a baseline to iterate on based on user/business needs.',
      startPage: 'baseline/regulator-index'
    }
  ];
  
  // Scan each version and get pages
  const versionsWithPages = versions.map(version => {
    return {
      ...version,
      pages: getPageList(version.path)
    };
  });
  
  // Separate first version from the rest for accordion
  const currentVersion = versionsWithPages[0];
  const previousVersions = versionsWithPages.slice(1);
  
  // Build accordion items for previous versions
  const accordionItems = previousVersions.map(version => {
    // Build page list HTML
    let pagesHtml = '<p class="govuk-body"><a href="' + version.startPage + '" class="govuk-link govuk-!-font-weight-bold">Go to ' + version.name + ' start page</a></p>';
    pagesHtml += '<h3 class="govuk-heading-s govuk-!-margin-top-4">Pages in this version:</h3>';
    pagesHtml += '<ul class="govuk-list govuk-list--bullet">';
    
    // Add root pages (combine stable and experimental for previous versions)
    const allRootPages = [
      ...(version.pages.root.stable || []),
      ...(version.pages.root.experimental || [])
    ];
    // Fallback for old structure (if root is an array instead of object)
    const rootPages = Array.isArray(version.pages.root) ? version.pages.root : allRootPages;
    rootPages.forEach(page => {
      pagesHtml += '<li><a href="' + page.url + '" class="govuk-link">' + page.name + '</a></li>';
    });
    
    // Add section pages (combine stable and experimental for previous versions)
    Object.entries(version.pages.sections).forEach(([sectionName, sectionPages]) => {
      pagesHtml += '<li>' + sectionName + ':<ul class="govuk-list govuk-list--bullet">';
      
      // Handle both new structure (object with stable/experimental) and old structure (array)
      let allSectionPages = [];
      if (Array.isArray(sectionPages)) {
        allSectionPages = sectionPages;
      } else {
        allSectionPages = [
          ...(sectionPages.stable || []),
          ...(sectionPages.experimental || [])
        ];
      }
      
      allSectionPages.forEach(page => {
        pagesHtml += '<li><a href="' + page.url + '" class="govuk-link">' + page.name + '</a></li>';
      });
      pagesHtml += '</ul></li>';
    });
    
    pagesHtml += '</ul>';
    
    // Build accordion item
    const item = {
      heading: {
        text: version.name
      },
      content: {
        html: pagesHtml
      }
    };
    
    // Build summary with date and description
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
  
  res.render('index', {
    currentVersion: currentVersion,
    accordionItems: accordionItems,
    hasPreviousVersions: previousVersions.length > 0
  });
});

// Middleware to automatically detect version from URL path
router.use(function (req, res, next) {
  // Extract version from the URL path (e.g., /baseline/page or /v1/page)
  const pathParts = req.path.split('/').filter(part => part);
  
  if (pathParts.length > 0) {
    const possibleVersion = pathParts[0];
    
    // List of valid version folders
    const validVersions = ['baseline', 'v1', 'v2', 'v3', 'v4', 'v5'];
    
    if (validVersions.includes(possibleVersion)) {
      res.locals.version = possibleVersion;
    }
  }
  
  next();
});

require("./routes/baseline.js");
require("./routes/v1");
