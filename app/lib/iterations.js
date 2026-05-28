// ============================================
// ITERATIONS — core logic for the Workspace GUI
// ============================================
// Pure logic, no HTML. Shared by app/routes/workspace.js (and any future
// CLI). Models the "main as source of truth, iterations as deltas" workflow:
//
//   v3/certificates-of-compliance/
//     main/                 ← source of truth
//     <capability>/         ← a theme of exploration
//       <iteration>/        ← one exploration (or the capability folder
//                             itself, while still flat / pre-migration)
//
// This module compares an iteration's files against main and classifies
// each as identical / differs / new, with a line-level diff for the
// "differs" case. Direction (promote vs refresh) is chosen by the user at
// apply time — content alone can't tell ahead from behind.

const fs = require('fs')
const path = require('path')

const COC_DIR = path.join(__dirname, '..', 'views', 'v3', 'certificates-of-compliance')
const MAIN = 'main'
// Folders under COC_DIR that are not explorable capabilities.
const NOT_CAPABILITY = new Set([MAIN])
// Sub-folders inside a capability/iteration that aren't part of the diff set.
const SKIP_DIRS = new Set(['snapshots', 'archive'])

// ---- Filesystem helpers ---------------------------------------------------

function isDir (p) {
  try { return fs.statSync(p).isDirectory() } catch (e) { return false }
}

function exists (p) {
  try { fs.accessSync(p); return true } catch (e) { return false }
}

// Recursively list .njk files under `root`, returning paths relative to root.
// Skips snapshots/ and archive/ subtrees.
function listNjk (root, rel = '', out = []) {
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

// ---- Listing --------------------------------------------------------------

// Each capability is a top-level folder under COC_DIR (except main). Its
// iterations are: (a) named sub-folders carrying a `.iteration.json` marker
// (thin iterations created via the scaffold), and (b) the capability folder
// itself if it still holds top-level pages (the pre-migration flat folders
// like allocation/). Each iteration carries a drift summary vs main.
function listCapabilities () {
  let entries
  try { entries = fs.readdirSync(COC_DIR, { withFileTypes: true }) } catch (e) { return [] }
  const caps = []
  for (const e of entries) {
    if (!e.isDirectory() || NOT_CAPABILITY.has(e.name)) continue
    const capDir = path.join(COC_DIR, e.name)
    const iterations = []

    // (a) marker iteration sub-folders
    let subs = []
    try { subs = fs.readdirSync(capDir, { withFileTypes: true }) } catch (x) {}
    for (const sub of subs) {
      if (sub.isDirectory() && exists(path.join(capDir, sub.name, '.iteration.json'))) {
        const root = e.name + '/' + sub.name
        iterations.push({ name: sub.name, capability: e.name, root: root, flat: false, summary: summarise(diffIteration(e.name, root)) })
      }
    }

    // (b) the flat folder itself, if it has top-level .njk pages
    const hasTopPages = subs.some(function (f) { return f.isFile() && f.name.endsWith('.njk') })
    if (hasTopPages) {
      iterations.push({ name: '(folder root)', capability: e.name, root: e.name, flat: true, summary: summarise(diffIteration(e.name, e.name)) })
    }

    if (iterations.length) caps.push({ name: e.name, iterations: iterations })
  }
  return caps.sort((a, b) => a.name < b.name ? -1 : 1)
}

// List main's pages (excluding includes/) — used to seed a new iteration.
function listMainPages () {
  return listNjk(path.join(COC_DIR, MAIN))
    .filter(function (f) { return f.indexOf('includes' + path.sep) !== 0 })
    .sort()
}

// Create a new thin iteration folder under a capability, optionally seeding
// it by copying chosen main pages (which keep their include-from-main lines,
// so the iteration starts in sync with main). Writes a .iteration.json marker.
function scaffoldIteration (capability, iteration, pages) {
  const nameRe = /^[a-z0-9][a-z0-9-]*$/
  if (!nameRe.test(capability)) throw new Error('Capability must be lowercase letters, numbers and hyphens.')
  if (!nameRe.test(iteration)) throw new Error('Iteration must be lowercase letters, numbers and hyphens.')
  if (capability === MAIN) throw new Error('Cannot use "main" as a capability.')
  const root = path.join(COC_DIR, capability, iteration)
  if (fs.existsSync(root)) throw new Error('That iteration already exists.')
  fs.mkdirSync(root, { recursive: true })
  fs.writeFileSync(
    path.join(root, '.iteration.json'),
    JSON.stringify({ capability: capability, iteration: iteration, created: new Date().toISOString().slice(0, 10) }, null, 2) + '\n'
  )
  const copied = []
  ;(pages || []).forEach(function (rel) {
    let src
    try { src = resolveSafe(MAIN, rel) } catch (e) { return }
    if (!exists(src)) return
    const dst = path.join(root, rel)
    fs.mkdirSync(path.dirname(dst), { recursive: true })
    fs.copyFileSync(src, dst)
    copied.push(rel)
  })
  return { capability: capability, iteration: iteration, root: capability + '/' + iteration, copied: copied }
}

function mainSummary () {
  const pages = listNjk(path.join(COC_DIR, MAIN)).filter(f => !f.startsWith('includes' + path.sep))
  return { pageCount: pages.length }
}

// ---- Diff -----------------------------------------------------------------

// Normalise away non-functional differences so the diff surfaces real
// content/code changes, not noise between copies:
//   - strip njk comments {# ... #} and HTML comments <!-- ... --> (these
//     don't affect rendered output, and folders often carry a customised
//     header comment that would otherwise read as a change)
//   - normalise line endings
//   - trim leading + trailing whitespace on every line (drops indentation
//     drift, which doesn't affect rendered output)
//   - collapse runs of blank lines, and trim leading/trailing blank lines
function normalizeText (text) {
  return text
    .replace(/\{#[\s\S]*?#\}/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(function (l) { return l.trim() })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+/, '')
    .replace(/\n+$/, '')
}

// Minimal LCS line diff. Returns side-by-side rows:
//   { type: 'context'|'del'|'add', left: string|null, right: string|null }
// left  = main (source of truth), right = iteration (yours).
function lineDiff (mainText, iterText) {
  const a = mainText.split('\n')
  const b = iterText.split('\n')
  const n = a.length
  const m = b.length
  // LCS table
  const lcs = Array.from({ length: n + 1 }, () => new Int32Array(m + 1))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])
    }
  }
  const rows = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      rows.push({ type: 'context', left: a[i], right: b[j] }); i++; j++
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      rows.push({ type: 'del', left: a[i], right: null }); i++
    } else {
      rows.push({ type: 'add', left: null, right: b[j] }); j++
    }
  }
  while (i < n) { rows.push({ type: 'del', left: a[i], right: null }); i++ }
  while (j < m) { rows.push({ type: 'add', left: null, right: b[j] }); j++ }
  return rows
}

// Compare one iteration's files against main. Returns per-file status objects.
// status: 'differs' | 'identical' | 'new'  (new = iteration-only, no main twin)
function diffIteration (capability, iterationRoot) {
  const root = iterationRoot || capability
  const iterDir = path.join(COC_DIR, root)
  const mainDir = path.join(COC_DIR, MAIN)
  const files = listNjk(iterDir)
  const result = []
  for (const rel of files) {
    const iterPath = path.join(iterDir, rel)
    const mainPath = path.join(mainDir, rel)
    if (!exists(mainPath)) {
      result.push({ rel: rel, status: 'new' })
      continue
    }
    const iterText = fs.readFileSync(iterPath, 'utf8')
    const mainText = fs.readFileSync(mainPath, 'utf8')
    // Compare normalised text so formatting-only drift counts as identical.
    if (normalizeText(iterText) === normalizeText(mainText)) {
      result.push({ rel: rel, status: 'identical' })
    } else {
      result.push({ rel: rel, status: 'differs', mainPath: 'main/' + rel, iterPath: root + '/' + rel })
    }
  }
  return result.sort((a, b) => {
    const order = { differs: 0, new: 1, identical: 2 }
    if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status]
    return a.rel < b.rel ? -1 : 1
  })
}

// Build the line diff for a single differing file (loaded on the review page).
function fileDiff (capability, rel, iterationRoot) {
  const root = iterationRoot || capability
  const mainPath = path.join(COC_DIR, MAIN, rel)
  const iterPath = path.join(COC_DIR, root, rel)
  const mainText = exists(mainPath) ? fs.readFileSync(mainPath, 'utf8') : ''
  const iterText = exists(iterPath) ? fs.readFileSync(iterPath, 'utf8') : ''
  // Diff the normalised text so the review shows real content changes,
  // not indentation/blank-line noise.
  return lineDiff(normalizeText(mainText), normalizeText(iterText))
}

// ---- Apply (push / pull) --------------------------------------------------

// Resolve a relative file path within a folder under COC_DIR, refusing
// anything that escapes the folder (path traversal) or isn't a .njk file.
function resolveSafe (folder, rel) {
  if (!/^[\w][\w./-]*\.njk$/.test(rel) || rel.indexOf('..') !== -1) {
    throw new Error('Invalid file path: ' + rel)
  }
  const base = path.join(COC_DIR, folder)
  const target = path.join(base, rel)
  if (target !== base && target.indexOf(base + path.sep) !== 0) {
    throw new Error('Path escapes folder: ' + rel)
  }
  return target
}

// Copy ticked files between an iteration and main.
//   direction 'push'  → write iteration files INTO main (promote)
//   direction 'pull'  → write main files INTO the iteration (refresh)
// Creates parent directories as needed. Returns a per-file result list.
function applyFiles (capability, relPaths, direction, iterationRoot) {
  const root = iterationRoot || capability
  const results = []
  for (const rel of relPaths) {
    try {
      const mainPath = resolveSafe(MAIN, rel)
      const iterPath = resolveSafe(root, rel)
      const src = direction === 'push' ? iterPath : mainPath
      const dst = direction === 'push' ? mainPath : iterPath
      if (!exists(src)) {
        results.push({ rel: rel, ok: false, reason: direction === 'pull' ? 'no version in main to pull' : 'source missing' })
        continue
      }
      fs.mkdirSync(path.dirname(dst), { recursive: true })
      fs.copyFileSync(src, dst)
      results.push({ rel: rel, ok: true })
    } catch (err) {
      results.push({ rel: rel, ok: false, reason: err.message })
    }
  }
  return results
}

// ---- Hunk-level diff + apply ----------------------------------------------

function normLine (l) { return l.trim() }

// Diff raw main vs raw iteration using whitespace-insensitive line equality
// (so indentation drift never forms a hunk). Returns ordered segments that
// carry the RAW lines for both sides — essential for apply, so that lines
// you don't touch keep their original formatting and comments.
//   segment: { kind:'context', mainLines, iterLines }
//          | { kind:'hunk', index, mainLines, iterLines }
function hunkDiff (mainRaw, iterRaw) {
  const a = mainRaw.replace(/\r\n/g, '\n').split('\n')
  const b = iterRaw.replace(/\r\n/g, '\n').split('\n')
  const n = a.length
  const m = b.length
  const na = a.map(normLine)
  const nb = b.map(normLine)
  const lcs = Array.from({ length: n + 1 }, () => new Int32Array(m + 1))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = na[i] === nb[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])
    }
  }
  const ops = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (na[i] === nb[j]) { ops.push({ t: 'eq', l: a[i], r: b[j] }); i++; j++ } else if (lcs[i + 1][j] >= lcs[i][j + 1]) { ops.push({ t: 'del', l: a[i] }); i++ } else { ops.push({ t: 'add', r: b[j] }); j++ }
  }
  while (i < n) { ops.push({ t: 'del', l: a[i] }); i++ }
  while (j < m) { ops.push({ t: 'add', r: b[j] }); j++ }

  const segments = []
  let hunkIndex = 0
  let k = 0
  while (k < ops.length) {
    if (ops[k].t === 'eq') {
      const mainLines = []
      const iterLines = []
      while (k < ops.length && ops[k].t === 'eq') { mainLines.push(ops[k].l); iterLines.push(ops[k].r); k++ }
      segments.push({ kind: 'context', mainLines: mainLines, iterLines: iterLines })
    } else {
      const mainLines = []
      const iterLines = []
      while (k < ops.length && ops[k].t !== 'eq') {
        if (ops[k].t === 'del') mainLines.push(ops[k].l); else iterLines.push(ops[k].r)
        k++
      }
      segments.push({ kind: 'hunk', index: hunkIndex++, mainLines: mainLines, iterLines: iterLines })
    }
  }
  return { segments: segments, hunkCount: hunkIndex }
}

// Apply selected hunks of one file in a direction, rewriting the RAW target
// file. Unselected hunks and context keep the target's own raw lines.
//   push: selected hunks adopt the iteration's version → written into main
//   pull: selected hunks adopt main's version → written into the iteration
function applyHunks (capability, rel, direction, selectedIndices, iterationRoot) {
  const root = iterationRoot || capability
  const mainPath = resolveSafe(MAIN, rel)
  const iterPath = resolveSafe(root, rel)
  if (!exists(mainPath) || !exists(iterPath)) return { rel: rel, ok: false, reason: 'file missing on one side' }
  const diff = hunkDiff(fs.readFileSync(mainPath, 'utf8'), fs.readFileSync(iterPath, 'utf8'))
  const sel = new Set((selectedIndices || []).map(Number))
  const out = []
  for (const seg of diff.segments) {
    if (seg.kind === 'context') {
      // keep the target file's own raw lines for unchanged regions
      out.push.apply(out, direction === 'push' ? seg.mainLines : seg.iterLines)
    } else {
      const useMain = direction === 'push' ? !sel.has(seg.index) : sel.has(seg.index)
      out.push.apply(out, useMain ? seg.mainLines : seg.iterLines)
    }
  }
  fs.writeFileSync(direction === 'push' ? mainPath : iterPath, out.join('\n'))
  return { rel: rel, ok: true, hunks: sel.size }
}

// Segments (context/hunk) for one differing file, for the review screen.
function fileHunks (capability, rel, iterationRoot) {
  const root = iterationRoot || capability
  const mainPath = path.join(COC_DIR, MAIN, rel)
  const iterPath = path.join(COC_DIR, root, rel)
  const mainText = exists(mainPath) ? fs.readFileSync(mainPath, 'utf8') : ''
  const iterText = exists(iterPath) ? fs.readFileSync(iterPath, 'utf8') : ''
  return hunkDiff(mainText, iterText).segments
}

function summarise (fileStatuses) {
  const s = { differs: 0, identical: 0, new: 0, total: fileStatuses.length }
  for (const f of fileStatuses) s[f.status]++
  return s
}

module.exports = {
  COC_DIR,
  MAIN,
  listCapabilities,
  listMainPages,
  scaffoldIteration,
  mainSummary,
  diffIteration,
  fileDiff,
  summarise,
  lineDiff,
  applyFiles,
  hunkDiff,
  fileHunks,
  applyHunks
}
