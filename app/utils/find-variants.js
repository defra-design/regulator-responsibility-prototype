// Auto-detect page variants in a folder.
// Given a folder and a base name like "certificates", returns variants named
// "<base>--<suffix>.njk". A suffix of YYYY-MM-DD is classified as a dated
// "iteration"; any other suffix is classified as a "layout" variant.
//
// Returns { iterations, layouts } where:
//   iterations — dated snapshots, sorted newest first
//   layouts    — alternative layouts/variants, sorted alphabetically

var fs = require('fs')

function humaniseSlug (slug) {
  return slug.replace(/-/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase() })
}

function findVariants (folderAbsPath, baseName) {
  var files
  try {
    files = fs.readdirSync(folderAbsPath)
  } catch (e) {
    return { iterations: [], layouts: [] }
  }

  var re = new RegExp('^' + baseName.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&') + '--(.+)\\.njk$')
  var iterations = []
  var layouts = []

  files.forEach(function (file) {
    var m = file.match(re)
    if (!m) { return }
    var suffix = m[1]
    var variantSlug = baseName + '--' + suffix
    if (/^\d{4}-\d{2}-\d{2}$/.test(suffix)) {
      iterations.push({
        date: suffix,
        fileName: file,
        variantSlug: variantSlug,
        label: suffix
      })
    } else {
      layouts.push({
        slug: suffix,
        fileName: file,
        variantSlug: variantSlug,
        label: humaniseSlug(suffix)
      })
    }
  })

  iterations.sort(function (a, b) {
    return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0)
  })
  layouts.sort(function (a, b) {
    return a.slug < b.slug ? -1 : (a.slug > b.slug ? 1 : 0)
  })

  return { iterations: iterations, layouts: layouts }
}

module.exports = { findVariants: findVariants }
