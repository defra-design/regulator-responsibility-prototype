// ============================================
// ITERATIONS — feature-folder change detection (read-only)
// ============================================
// Pure logic, no HTML. Powers the change flags on the milestone cards
// (app/views/index.njk via app/routes.js).
//
// Each v3 CoC feature folder (dashboard, allocation, notifications, …) is a
// variant of the canonical `main/` folder. This module compares a feature
// folder's pages against `main/` and reports how many are new (only in the
// feature) and how many are changed (in both, but differ). Whitespace,
// comments and include-path folder differences are normalised out so only
// real content changes count.

const fs = require('fs')
const path = require('path')

const VIEWS_V3 = path.join(__dirname, '..', 'views', 'v3')
const SEP = path.sep

// The CoC area and its source of truth. Feature folders are sibling sub-folders
// of `main/` under this area.
const COC = { area: 'certificates-of-compliance', source: 'main' }

function areaDir (ws) { return path.join(VIEWS_V3, ws.area) }
function sourceDir (ws) { return ws.source ? path.join(areaDir(ws), ws.source) : areaDir(ws) }

// ---- Filesystem helpers ---------------------------------------------------

function exists (p) { try { fs.accessSync(p); return true } catch (e) { return false } }

// archive/ holds redundant, unused explorations and snapshots/ holds static
// captures — neither is live work, so both are excluded from the change tags
// (a folder named either, at any depth, is skipped entirely).
const SKIP_DIRS = new Set(['snapshots', 'archive'])

// Recursively list .njk files under `root`, relative to root. Skips snapshots/
// and archive/.
function listNjk (root, rel, out) {
  rel = rel || ''
  out = out || []
  let entries
  try { entries = fs.readdirSync(path.join(root, rel), { withFileTypes: true }) } catch (e) { return out }
  for (const e of entries) {
    const relPath = rel ? path.join(rel, e.name) : e.name
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue
      listNjk(root, relPath, out)
    } else if (e.isFile() && e.name.endsWith('.njk')) {
      out.push(relPath)
    }
  }
  return out
}

// ---- Include-path canonicalisation ----------------------------------------
// A self-contained feature folder keeps its own copy of the includes it touches,
// so a shared page references …/<area>/<folder>/includes/… while the source
// references …/<area>/main/…. That folder-only difference is not a real change.
// `makeCanon` folds the source folder and the feature's own folder(s) to a
// neutral token so such lines compare equal.

const PATH_TOKEN = '§' // § — unlikely to occur in a real path

function pathFolders (ws, root) {
  const folders = []
  if (ws.source) folders.push(ws.source)
  folders.push(root)
  if (root.indexOf('/') !== -1) folders.push(root.split('/')[0])
  return folders
}

function areaToken (ws, folder) { return ws.area + '/' + folder + '/' }

function makeCanon (ws, root) {
  const folders = pathFolders(ws, root)
  return function (line) {
    let out = line
    for (const f of folders) out = out.split(areaToken(ws, f)).join(ws.area + '/' + PATH_TOKEN + '/')
    return out
  }
}

// ---- Diff -----------------------------------------------------------------

function normalizeText (text, canon) {
  let lines = text
    .replace(/\{#[\s\S]*?#\}/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(function (l) { return l.trim() })
  if (canon) lines = lines.map(canon)
  return lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+/, '')
    .replace(/\n+$/, '')
}

// Compare a feature folder (root relative to area) against the source of truth.
// Each page is classified identical / differs / new.
function diffFolder (ws, root) {
  const iterDir = path.join(areaDir(ws), root)
  const srcDir = sourceDir(ws)
  const canon = makeCanon(ws, root)
  const files = listNjk(iterDir)
  const result = []
  for (const rel of files) {
    const iterPath = path.join(iterDir, rel)
    const srcPath = path.join(srcDir, rel)
    if (!exists(srcPath)) { result.push({ rel: rel, status: 'new' }); continue }
    if (normalizeText(fs.readFileSync(iterPath, 'utf8'), canon) === normalizeText(fs.readFileSync(srcPath, 'utf8'), canon)) {
      result.push({ rel: rel, status: 'identical' })
    } else {
      result.push({ rel: rel, status: 'differs' })
    }
  }
  return result
}

// Partials live under an includes/ folder; everything else is a page.
function isPartial (rel) { return rel.split('/').indexOf('includes') !== -1 }

// A feature-shaped breakdown of a folder's delta vs main: new vs changed pages
// (partials are tracked separately and not shown on the card). `total` is the
// number of pages compared — 0 means the folder is missing or empty.
// `newPageFiles` / `changedPageFiles` carry the page names (relative path minus
// the .njk extension) for the "Files added or changed" reveal on each card —
// prepared here, in Node, because Nunjucks has no map/slice array filters.
function classifyDelta (fileStatuses) {
  const d = { newPages: 0, newPartials: 0, changedPages: 0, changedPartials: 0, inSync: 0, total: 0, newPageFiles: [], changedPageFiles: [] }
  for (const f of fileStatuses) {
    if (isPartial(f.rel)) {
      if (f.status === 'new') d.newPartials++
      else if (f.status === 'differs') d.changedPartials++
      continue
    }
    d.total++
    const name = f.rel.replace(/\.njk$/, '')
    if (f.status === 'new') { d.newPages++; d.newPageFiles.push(name) }
    else if (f.status === 'differs') { d.changedPages++; d.changedPageFiles.push(name) }
    else d.inSync++
  }
  d.newPageFiles.sort()
  d.changedPageFiles.sort()
  return d
}

// Public: the change delta for a CoC feature folder vs `main/`.
function featureDelta (folder) {
  return classifyDelta(diffFolder(COC, folder))
}

module.exports = {
  featureDelta
}
