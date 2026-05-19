// Auto-detect page variants in a folder.
// Given a folder and a base name like "certificates", returns:
//   iterations — dated snapshots, from two sources merged together:
//                  • "<base>--YYYY-MM-DD.html" siblings
//                    (per-page snapshots from scripts/snapshot-page.js)
//                  • "<folder>/snapshots/<YYYY-MM-DD>/<base>.html"
//                    (folder snapshots from scripts/snapshot-folder.js)
//                Folder snapshots also surface for pages in sub-folders:
//                the scan walks up the directory tree looking for a
//                "snapshots/" sibling, so a single bundle at the feature
//                root can cover pages nested under e.g. caseworker/,
//                team-lead/. The slug is prefixed with "../" per level so
//                the existing variantsBasePath + variantSlug URL still
//                resolves to the bundle's true location.
//   layouts    — alternative live designs "<base>--<slug>.njk"
//                (share the layout + includes of the active page)

var fs = require('fs')
var path = require('path')

function humaniseSlug (slug) {
  return slug.replace(/-/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase() })
}

// For a single snapshot bundle, find every captured page whose URL path
// matches the live page being viewed. Reads _manifest.json — when there is
// no manifest, falls back to the legacy "<baseName>.html" exact match so
// older snapshot bundles still surface.
function matchSnapshotsForPage (bundleAbs, dateName, baseName, urlBasePath) {
  var manifest = null
  try {
    manifest = JSON.parse(fs.readFileSync(path.join(bundleAbs, '_manifest.json'), 'utf8'))
  } catch (e) { /* legacy bundle, no manifest */ }

  var matches = []
  if (manifest && Array.isArray(manifest.pages) && urlBasePath) {
    var labelMap = {}
    ;(manifest.entryPages || []).forEach(function (e) { labelMap[e.saveAs] = e.label })
    manifest.pages.forEach(function (page) {
      var pagePath = (page.url || '').split('?')[0]
      if (pagePath !== urlBasePath) return
      if (!fs.existsSync(path.join(bundleAbs, page.saveAs))) return
      var slug = page.saveAs.replace(/\.html$/, '')
      var label = labelMap[page.saveAs] || slug
      matches.push({
        date: dateName,
        fileName: 'snapshots/' + dateName + '/' + page.saveAs,
        variantSlug: 'snapshots/' + dateName + '/' + slug,
        label: dateName + ' — ' + label
      })
    })
  }

  // Legacy fallback: bundles without a manifest, or pages not listed in the
  // manifest, still surface via exact <baseName>.html match.
  if (matches.length === 0) {
    var fileAbs = path.join(bundleAbs, baseName + '.html')
    if (fs.existsSync(fileAbs)) {
      matches.push({
        date: dateName,
        fileName: 'snapshots/' + dateName + '/' + baseName + '.html',
        variantSlug: 'snapshots/' + dateName + '/' + baseName,
        label: dateName + ' (folder snapshot)'
      })
    }
  }

  return matches
}

function findVariants (folderAbsPath, baseName, urlBasePath) {
  var files
  try {
    files = fs.readdirSync(folderAbsPath)
  } catch (e) {
    return { iterations: [], layouts: [] }
  }

  var escapedBase = baseName.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')
  var iterationRe = new RegExp('^' + escapedBase + '--(\\d{4}-\\d{2}-\\d{2})\\.html$')
  var layoutRe = new RegExp('^' + escapedBase + '--(.+)\\.njk$')
  var iterations = []
  var layouts = []

  files.forEach(function (file) {
    var mi = file.match(iterationRe)
    if (mi) {
      var date = mi[1]
      iterations.push({
        date: date,
        fileName: file,
        variantSlug: baseName + '--' + date,
        label: date
      })
      return
    }
    var ml = file.match(layoutRe)
    if (ml && !/^\d{4}-\d{2}-\d{2}$/.test(ml[1])) {
      var slug = ml[1]
      layouts.push({
        slug: slug,
        fileName: file,
        variantSlug: baseName + '--' + slug,
        label: humaniseSlug(slug)
      })
    }
  })

  // Folder snapshots — produced by scripts/snapshot-folder.js — live in
  // <folder>/snapshots/<YYYY-MM-DD>/. Each bundle's _manifest.json maps
  // captured URLs to saveAs filenames. We surface every saveAs whose URL
  // path matches the current page, so multi-state pages (e.g. the four
  // certificate-details captures) all appear under "Page iterations".
  //
  // Walk up the directory tree so a bundle at the feature root (where
  // .snapshot.json lives) is visible to pages nested in sub-folders
  // (e.g. caseworker/, team-lead/). Stop at the views/ boundary so we
  // don't leak between v3 features or escape into the project root.
  var current = folderAbsPath
  var depth = 0
  var safety = 10
  while (safety-- > 0) {
    var snapshotsDir = path.join(current, 'snapshots')
    if (fs.existsSync(snapshotsDir)) {
      var dateDirs
      try {
        dateDirs = fs.readdirSync(snapshotsDir)
      } catch (e) {
        dateDirs = []
      }
      var slugPrefix = ''
      for (var i = 0; i < depth; i++) { slugPrefix += '../' }
      dateDirs.forEach(function (dateName) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateName)) return
        var bundleAbs = path.join(snapshotsDir, dateName)
        var matches = matchSnapshotsForPage(bundleAbs, dateName, baseName, urlBasePath)
        matches.forEach(function (m) {
          if (slugPrefix) {
            m.variantSlug = slugPrefix + m.variantSlug
            m.fileName = slugPrefix + m.fileName
          }
          iterations.push(m)
        })
      })
    }
    if (path.basename(current) === 'views') break
    var parent = path.dirname(current)
    if (parent === current) break
    current = parent
    depth++
  }

  iterations.sort(function (a, b) {
    return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0)
  })
  layouts.sort(function (a, b) {
    return a.slug < b.slug ? -1 : (a.slug > b.slug ? 1 : 0)
  })

  return { iterations: iterations, layouts: layouts }
}

module.exports = { findVariants: findVariants }
