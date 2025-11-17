//
// For guidance on how to create routes see:
// https://prototype-kit.service.gov.uk/docs/create-routes
//

const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter();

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
require("./routes/v1.js");

// Add your routes here
