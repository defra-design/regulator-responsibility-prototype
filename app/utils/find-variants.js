// Auto-detect page variants in a folder.
// Given a folder and a base name like "certificates", returns:
//   iterations — dated snapshots, from two sources merged together:
//                  • "<base>--YYYY-MM-DD.html" siblings
//                    (per-page snapshots from scripts/snapshot-page.js)
//                  • "<folder>/snapshots/<YYYY-MM-DD>/<base>.html"
//                    (folder snapshots from scripts/snapshot-folder.js)
//   layouts    — alternative live designs "<base>--<slug>.njk"
//                (share the layout + includes of the active page)

var fs = require('fs')
var path = require('path')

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
  // <folder>/snapshots/<YYYY-MM-DD>/<basename>.html. Surface them
  // alongside per-page snapshots so the modal lists every dated capture
  // of this page in one place.
  var snapshotsDir = path.join(folderAbsPath, 'snapshots')
  if (fs.existsSync(snapshotsDir)) {
    var dateDirs
    try {
      dateDirs = fs.readdirSync(snapshotsDir)
    } catch (e) {
      dateDirs = []
    }
    dateDirs.forEach(function (dateName) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateName)) return
      var fileAbs = path.join(snapshotsDir, dateName, baseName + '.html')
      if (!fs.existsSync(fileAbs)) return
      iterations.push({
        date: dateName,
        fileName: 'snapshots/' + dateName + '/' + baseName + '.html',
        variantSlug: 'snapshots/' + dateName + '/' + baseName,
        label: dateName + ' (folder snapshot)'
      })
    })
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
