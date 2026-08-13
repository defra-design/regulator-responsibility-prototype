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
//   ['/v3',            'internal-defra'],   // the whole version
//   ['/v3/main',       null],               // ...except this subtree
//   ['/v3/allocation', 'internal-defra'],   // or just one folder
//
// A brand name must be handled in layouts/main.njk, which calls that brand's
// header and footer macros. `bodyClasses` carries the typeface token.

// Known brands. Guards against a typo in BRANDED_PATHS half-branding a folder —
// body class applied, but no matching branch in the layout.
const BRANDS = {
  'internal-defra': { bodyClasses: 'app-brand-defra' }
}

const BRANDED_PATHS = [
  // Note: /v3/branding also holds regulator-index-gds, the deliberate GDS
  // comparison page — so brand the Defra page itself, not the folder.
  ['/v3/branding/regulator-index-defra', 'internal-defra'],
  ['/v3/caseworking/compliance-checking', 'internal-defra']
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
