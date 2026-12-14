// Stops a script that writes app/data/certificates.json, organisations.json
// or submissions.json in the old shape. The files are stored in the
// production shape now (brief briefs/2026-12-13-production-data-shape.md),
// and writing the old shape over them would undo that.
//
// To change the data: read today's records through
// app/lib/data/current-shape.js, change them, then write them back in the
// production shape with convertAll() from scripts/production-shape/convert.js.

const view = require('../../app/lib/data/current-shape.js')

module.exports = function stopIfProductionShape (script) {
  const stored = view.raw.certificates
  if (!stored._productionShape) return
  console.error(script + ' writes the data files in the old shape, so it has stopped. See scripts/production-shape/guard.js.')
  process.exit(1)
}
