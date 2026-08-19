// ============================================
// BRANDING — folder-level chrome switching
// ============================================
//
// Maps a URL prefix to a brand. The Prototype Kit auto-routes /a/b/c to the view
// a/b/c, so for almost every page a URL prefix IS a view folder.
//
// TO BRAND A FOLDER: add one line to BRANDED_PATHS below. To unbrand: delete it.
// Longest prefix wins, so a subtree can opt back out with `null`.
//
//   ['/v3',            'defra-internal'],   // the whole version
//   ['/v3/main',       null],               // ...except this subtree
//   ['/v3/allocation', 'defra-internal'],   // or just one folder
//
// A brand name must be handled in layouts/main.njk, which renders that brand's
// header, the service navigation next to it, and its footer. `bodyClasses`
// carries the typeface token and also restyles the service navigation.

// Known brands. Guards against a typo in BRANDED_PATHS half-branding a folder —
// body class applied, but no matching branch in the layout.
const BRANDS = {
  'defra-internal': { bodyClasses: 'defra-internal' }
}

const BRANDED_PATHS = [
  // v3 is the active version and the one the Defra chrome is being designed
  // for. v0, v1 and v2 stay on GDS chrome: they are finished work and a record
  // of what was built at the time, so rebranding them would rewrite it.
  ['/v3', 'defra-internal'],

  // ...except the deliberate GDS comparison page. It exists to show the same
  // page in standard GOV.UK chrome next to the Defra one, so branding it would
  // delete the comparison. Its sibling regulator-index-defra is covered by /v3.
  ['/v3/branding/regulator-index-gds', null]
]

/**
 * Resolve the brand for a URL path, longest matching prefix wins.
 * @param {string} urlPath e.g. "/v3/allocation/certificates"
 * @returns {string|null} brand name, or null for standard GDS chrome
 */
function resolveBrand (urlPath) {
  let match = null

  for (const [prefix, brand] of BRANDED_PATHS) {
    // '/' is the everything-prefix — length 1, so any other entry outranks it
    // and can carve a version or folder back out.
    const hit = prefix === '/' || urlPath === prefix || urlPath.startsWith(prefix + '/')
    if (hit && (!match || prefix.length > match[0].length)) {
      match = [prefix, brand]
    }
  }

  const brand = match ? match[1] : null
  return Object.prototype.hasOwnProperty.call(BRANDS, brand) ? brand : null
}

/**
 * Express middleware exposing `brand` and `brandClasses` to every template.
 */
function brandingMiddleware (req, res, next) {
  const brand = resolveBrand(req.path)
  res.locals.brand = brand
  res.locals.brandClasses = brand ? BRANDS[brand].bodyClasses : ''
  next()
}

module.exports = { brandingMiddleware, resolveBrand, BRANDS }
