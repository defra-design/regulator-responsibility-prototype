/*
 * Page registry for auto-snapshot.
 *
 * The set of pages eligible for an automatic snapshot is the union of every
 * .snapshot.json manifest found under the watched roots. Manifests already
 * encode the URL *with the query that renders the page's fullest state*
 * (e.g. certificate-details?orgId=100061), so we reuse them rather than
 * guessing query params.
 *
 * Each manifest also defines a "feature folder" (the directory it lives in).
 * That folder is the unit captured by scripts/snapshot-folder.js, which
 * handles multi-state pages, tab panels and link rewiring. So the registry's
 * job is to map:
 *    template file  ->  the URLs that render it  ->  the manifest folder.
 *
 * autoDiscover (off by default) additionally treats every standalone page
 * template under the watched roots as a bare-URL page, for breadth across a
 * whole version. Pages that need a query to render meaningfully should live
 * in a manifest instead — see README.md.
 */

const fs = require('fs')
const path = require('path')

const REPO_ROOT = path.resolve(__dirname, '..', '..')
const VIEWS_ROOT = path.join(REPO_ROOT, 'app', 'views')

function loadConfig () {
  const configPath = path.join(__dirname, 'watch.config.json')
  return JSON.parse(fs.readFileSync(configPath, 'utf8'))
}

// Recursively collect files matching a predicate, skipping excluded dir names.
function walk (dir, excludeDirs, predicate, out) {
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch (e) {
    return out
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (excludeDirs.indexOf(entry.name) !== -1) continue
      walk(full, excludeDirs, predicate, out)
    } else if (predicate(full, entry.name)) {
      out.push(full)
    }
  }
  return out
}

// URL path (no query) -> live template file on disk.
//   /v3/.../certificate-details  ->  app/views/v3/.../certificate-details.njk
function urlToFile (url) {
  const pathOnly = url.split('?')[0].replace(/^\/+/, '')
  return path.join(VIEWS_ROOT, pathOnly + '.njk')
}

// Live template file -> bare URL (used for autoDiscover only).
//   app/views/v3/.../index.njk  ->  /v3/.../index
function fileToUrl (file) {
  const rel = path.relative(VIEWS_ROOT, file).replace(/\\/g, '/').replace(/\.njk$/, '')
  return '/' + rel
}

function addPage (state, page) {
  state.pages.push(page)
  const key = page.file
  if (!state.fileToUrls[key]) state.fileToUrls[key] = []
  if (state.fileToUrls[key].indexOf(page.url) === -1) {
    state.fileToUrls[key].push(page.url)
  }
}

function loadRegistry () {
  const config = loadConfig()
  const excludeDirs = config.excludeDirs || []

  const state = {
    config: config,
    manifestFolders: [], // [{ dir, manifest }]
    pages: [],           // [{ url, file, folder, saveAs, source }]
    fileToUrls: {},      // abs file -> [url, ...]
    coveredUrlPaths: {}  // url path (no query) -> true, for autoDiscover dedup
  }

  for (const root of config.watchedRoots) {
    const rootAbs = path.join(REPO_ROOT, root)

    // 1. Manifest-driven pages (precise queries, multi-state).
    const manifests = walk(rootAbs, excludeDirs, function (full, name) {
      return name === '.snapshot.json'
    }, [])

    for (const manifestPath of manifests) {
      let manifest
      try {
        manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
      } catch (e) {
        continue
      }
      const folderDir = path.dirname(manifestPath)
      state.manifestFolders.push({ dir: folderDir, manifest: manifest })

      for (const p of (manifest.pages || [])) {
        if (!p.url) continue
        const file = urlToFile(p.url)
        state.coveredUrlPaths[p.url.split('?')[0]] = true
        addPage(state, {
          url: p.url,
          file: file,
          folder: folderDir,
          saveAs: p.saveAs || null,
          source: 'manifest'
        })
      }
    }
  }

  // 2. Optional breadth: standalone page templates not already in a manifest.
  if (config.autoDiscover) {
    for (const root of config.watchedRoots) {
      const rootAbs = path.join(REPO_ROOT, root)
      const templates = walk(rootAbs, excludeDirs, function (full, name) {
        if (!name.endsWith('.njk')) return false
        if (name.charAt(0) === '_') return false       // partial convention
        if (name.indexOf('--') !== -1) return false     // design variant, may not be routable
        return true
      }, [])

      for (const file of templates) {
        const url = fileToUrl(file)
        if (state.coveredUrlPaths[url]) continue
        state.coveredUrlPaths[url] = true
        addPage(state, {
          url: url,
          file: file,
          folder: null,
          saveAs: null,
          source: 'discovered'
        })
      }
    }
  }

  return state
}

module.exports = {
  loadRegistry: loadRegistry,
  loadConfig: loadConfig,
  urlToFile: urlToFile,
  fileToUrl: fileToUrl,
  REPO_ROOT: REPO_ROOT,
  VIEWS_ROOT: VIEWS_ROOT
}
