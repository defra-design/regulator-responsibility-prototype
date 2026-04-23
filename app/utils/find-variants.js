// Auto-detect dated page variants in a folder.
// Given a folder and a base name like "certificates", returns an array of
// dated siblings named "<base>--YYYY-MM-DD.njk", sorted newest first.

var fs = require('fs')
var path = require('path')

function findVariants (folderAbsPath, baseName) {
  var files
  try {
    files = fs.readdirSync(folderAbsPath)
  } catch (e) {
    return []
  }

  var re = new RegExp('^' + baseName.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&') + '--(\\d{4}-\\d{2}-\\d{2})\\.njk$')
  var variants = []

  files.forEach(function (file) {
    var m = file.match(re)
    if (m) {
      variants.push({
        date: m[1],
        fileName: file,
        variantSlug: baseName + '--' + m[1]
      })
    }
  })

  variants.sort(function (a, b) {
    return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0)
  })

  return variants
}

module.exports = { findVariants: findVariants }
