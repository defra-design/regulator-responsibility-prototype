// Find all folder-snapshot bundles in the repo.
// Walks app/views/** for "snapshots/<YYYY-MM-DD>/index.html" — the
// stakeholder hub written by scripts/snapshot-folder.js. For each
// bundle, reads sibling _manifest.json (if present) to pick up the
// human-readable name and description.
//
// Returns one entry per (feature folder × date), sorted newest first.
//   {
//     name,           // from manifest.name (or folder slug fallback)
//     description,    // from manifest.description (may be empty)
//     date,           // 'YYYY-MM-DD'
//     url,            // e.g. '/v3/.../main/snapshots/2026-04-28/index'
//     pageCount,      // number of .html files in the bundle (excl. index)
//     featureFolder   // relative path from app/views, e.g. 'v3/.../mvp'
//   }

const fs = require('fs')
const path = require('path')

const VIEWS_DIR = path.join(__dirname, '..', 'views')
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function walkForSnapshots (dir, results) {
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch (e) {
    return
  }

  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const abs = path.join(dir, entry.name)

    if (entry.name === 'snapshots') {
      collectDateBundles(abs, results)
      continue
    }
    if (entry.name === 'node_modules') continue
    walkForSnapshots(abs, results)
  }
}

function collectDateBundles (snapshotsDir, results) {
  let dateDirs
  try {
    dateDirs = fs.readdirSync(snapshotsDir, { withFileTypes: true })
  } catch (e) {
    return
  }

  const featureAbs = path.dirname(snapshotsDir)
  const featureFolder = path.relative(VIEWS_DIR, featureAbs).split(path.sep).join('/')

  for (const d of dateDirs) {
    if (!d.isDirectory() || !DATE_RE.test(d.name)) continue

    const bundleAbs = path.join(snapshotsDir, d.name)
    const indexAbs = path.join(bundleAbs, 'index.html')
    if (!fs.existsSync(indexAbs)) continue

    const manifest = readManifest(path.join(bundleAbs, '_manifest.json'))
    const pageCount = countHtmlPages(bundleAbs)

    results.push({
      name: manifest.name || featureFolder.split('/').pop(),
      description: manifest.description || '',
      date: d.name,
      url: '/' + featureFolder + '/snapshots/' + d.name + '/index',
      pageCount: pageCount,
      featureFolder: featureFolder
    })
  }
}

function readManifest (manifestAbs) {
  try {
    return JSON.parse(fs.readFileSync(manifestAbs, 'utf8'))
  } catch (e) {
    return {}
  }
}

function countHtmlPages (bundleAbs) {
  try {
    return fs.readdirSync(bundleAbs)
      .filter(f => f.endsWith('.html') && f !== 'index.html')
      .length
  } catch (e) {
    return 0
  }
}

function findSnapshotBundles () {
  const results = []
  walkForSnapshots(VIEWS_DIR, results)

  results.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1
    return a.featureFolder < b.featureFolder ? -1 : 1
  })

  return results
}

module.exports = { findSnapshotBundles }
