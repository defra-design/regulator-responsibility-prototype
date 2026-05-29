// ============================================
// ITERATIONS — core logic for the Workspace GUI (multi-workspace)
// ============================================
// Pure logic, no HTML. Shared by app/routes/workspace.js.
//
// A "workspace" is a top-level v3 area that opts into the iteration model via
// the WORKSPACES registry below. Each workspace has a source-of-truth folder:
//   - certificates-of-compliance → source is the `main/` sub-folder; its
//     capabilities are sibling sub-folders (allocation, dashboard, …).
//   - org-single-view (flat area) → source is the area root itself; iterations
//     live in capability sub-folders created via the scaffold.
//
// The model: source-of-truth + thin iterations that hold only deltas. This
// module compares an iteration's files against the source and classifies each
// as identical / differs / new, with line-level (hunk) diff + apply.

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { execFileSync } = require('child_process')

const VIEWS_V3 = path.join(__dirname, '..', 'views', 'v3')
const REPO_ROOT = path.join(__dirname, '..', '..')
const SEP = path.sep

// ---- Workspace registry ---------------------------------------------------
// Add an area here to bring it under the Workspace. `source` is the
// source-of-truth folder relative to the area ('' = the area root itself).
// `sourceLabel` is the friendly display name for that source of truth.
const WORKSPACES = [
  { id: 'coc', label: 'Certificates of compliance', area: 'certificates-of-compliance', source: 'main', sourceLabel: 'main' },
  { id: 'org-single-view', label: 'Org single view', area: 'org-single-view', source: '', sourceLabel: 'main' }
]

function listWorkspaces () {
  return WORKSPACES.filter(function (ws) { return isDir(areaDir(ws)) })
}
function getWorkspace (id) {
  return WORKSPACES.find(function (ws) { return ws.id === id })
}
function areaDir (ws) { return path.join(VIEWS_V3, ws.area) }
function sourceDir (ws) { return ws.source ? path.join(areaDir(ws), ws.source) : areaDir(ws) }
function nonCapabilityNames (ws) {
  const s = new Set(['includes', 'snapshots', 'archive'])
  if (ws.source) s.add(ws.source)
  return s
}

// ---- Filesystem helpers ---------------------------------------------------

function isDir (p) { try { return fs.statSync(p).isDirectory() } catch (e) { return false } }
function exists (p) { try { fs.accessSync(p); return true } catch (e) { return false } }

const SKIP_DIRS = new Set(['snapshots', 'archive'])

// Recursively list .njk files under `root`, relative to root. Skips snapshots/
// and archive/. When `topOnly`, only the immediate folder (no sub-folders).
function listNjk (root, rel, out, topOnly) {
  rel = rel || ''
  out = out || []
  let entries
  try { entries = fs.readdirSync(path.join(root, rel), { withFileTypes: true }) } catch (e) { return out }
  for (const e of entries) {
    const relPath = rel ? path.join(rel, e.name) : e.name
    if (e.isDirectory()) {
      if (topOnly || SKIP_DIRS.has(e.name)) continue
      listNjk(root, relPath, out)
    } else if (e.isFile() && e.name.endsWith('.njk')) {
      out.push(relPath)
    }
  }
  return out
}

// Resolve a relative .njk path within an absolute base, refusing traversal.
function resolveSafe (base, rel) {
  if (!/^[\w][\w./-]*\.njk$/.test(rel) || rel.indexOf('..') !== -1) throw new Error('Invalid file path: ' + rel)
  const target = path.join(base, rel)
  if (target !== base && target.indexOf(base + SEP) !== 0) throw new Error('Path escapes folder: ' + rel)
  return target
}

// ---- Listing --------------------------------------------------------------

function listCapabilities (ws) {
  const dir = areaDir(ws)
  const skip = nonCapabilityNames(ws)
  let entries = []
  try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch (e) { return [] }
  const caps = []
  for (const e of entries) {
    if (!e.isDirectory() || skip.has(e.name)) continue
    const capDir = path.join(dir, e.name)
    const iterations = []
    let subs = []
    try { subs = fs.readdirSync(capDir, { withFileTypes: true }) } catch (x) {}
    for (const sub of subs) {
      if (sub.isDirectory() && exists(path.join(capDir, sub.name, '.iteration.json'))) {
        const root = e.name + '/' + sub.name
        const files = diffIteration(ws, root)
        iterations.push({ name: sub.name, capability: e.name, root: root, flat: false, summary: summarise(files), delta: classifyDelta(files) })
      }
    }
    const hasTopPages = subs.some(function (f) { return f.isFile() && f.name.endsWith('.njk') })
    if (hasTopPages) {
      const files = diffIteration(ws, e.name)
      iterations.push({ name: '(folder root)', capability: e.name, root: e.name, flat: true, summary: summarise(files), delta: classifyDelta(files) })
    }
    if (iterations.length) caps.push({ name: e.name, iterations: iterations })
  }
  return caps.sort(function (a, b) { return a.name < b.name ? -1 : 1 })
}

// Source pages available to seed a new iteration (pages, not partials).
function listSourcePages (ws) {
  const dir = sourceDir(ws)
  if (ws.source) {
    return listNjk(dir).filter(function (f) { return f.indexOf('includes' + SEP) !== 0 }).sort()
  }
  // Source is the area root — only its top-level pages (capability sub-folders excluded).
  return listNjk(dir, '', [], true).sort()
}

function sourceSummary (ws) {
  return { pageCount: listSourcePages(ws).length, label: ws.sourceLabel || ws.source || ws.area }
}

// ---- Include-path canonicalisation ----------------------------------------
// Self-contained capabilities keep their own copy of the includes they touch,
// so a shared page references …/<area>/<capability>/includes/… while the
// source references …/<area>/main/…. That folder-only difference is not a real
// change. `makeCanon` folds the source folder and the iteration's own folder(s)
// to a neutral token so such lines compare equal; `rewritePaths` does the
// inverse at apply time, so a file always references the folder it lives in.

const PATH_TOKEN = '§' // § — unlikely to occur in a real path

function pathFolders (ws, root) {
  const folders = []
  if (ws.source) folders.push(ws.source)
  folders.push(root)
  if (root.indexOf('/') !== -1) folders.push(root.split('/')[0])
  return folders
}

// A capability is self-contained under its own folder: it references both its
// own includes (`v3/<area>/<cap>/includes/…`) and its own routes
// (`/<area>/<cap>/…`). The shared token in both is `<area>/<folder>/`, so we
// fold that — for the source folder and this iteration's folder only — to a
// neutral token. Other folders (e.g. a genuine cross-link to a different
// capability) are left intact, so they still read as real differences.
function areaToken (ws, folder) { return ws.area + '/' + folder + '/' }

function makeCanon (ws, root) {
  const folders = pathFolders(ws, root)
  return function (line) {
    let out = line
    for (const f of folders) out = out.split(areaToken(ws, f)).join(ws.area + '/' + PATH_TOKEN + '/')
    return out
  }
}

// Rewrite this iteration's / the source's folder token to `targetFolder`. Only
// ever applied to the *foreign* side being merged in (never the target's own
// content), so a folder reference always matches the folder it now lives in
// without disturbing the target or genuine cross-folder links.
function rewritePaths (line, ws, root, targetFolder) {
  if (!targetFolder) return line
  let out = line
  for (const f of pathFolders(ws, root)) {
    if (f === targetFolder) continue
    out = out.split(areaToken(ws, f)).join(areaToken(ws, targetFolder))
  }
  return out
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

function normLine (l) { return l.trim() }

// Compare an iteration (root relative to area) against the workspace source.
function diffIteration (ws, root) {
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
  return result.sort(function (a, b) {
    const order = { differs: 0, new: 1, identical: 2 }
    if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status]
    return a.rel < b.rel ? -1 : 1
  })
}

// LCS line diff over whitespace-normalised equality, keeping RAW lines.
// `canon` (optional) folds include-path folder differences so they don't read
// as changes.
function hunkDiff (srcRaw, iterRaw, canon) {
  const a = srcRaw.replace(/\r\n/g, '\n').split('\n')
  const b = iterRaw.replace(/\r\n/g, '\n').split('\n')
  const n = a.length
  const m = b.length
  const key = canon ? function (l) { return canon(normLine(l)) } : normLine
  const na = a.map(key)
  const nb = b.map(key)
  const lcs = Array.from({ length: n + 1 }, function () { return new Int32Array(m + 1) })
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

// Display-ready segments for the review screen: context runs longer than 6
// lines are pre-collapsed (lead/tail + hidden count) so the template needs no
// array slicing; hunks carry a removed/added summary for labels + aria.
function fileSegments (ws, root, rel) {
  const segments = hunkDiff(srcText(ws, rel), iterText(ws, root, rel), makeCanon(ws, root)).segments
  return segments.map(function (seg) {
    if (seg.kind === 'context') {
      const pairs = seg.mainLines.map(function (l, i) { return { l: l, r: seg.iterLines[i] } })
      if (pairs.length > 6) {
        return { kind: 'context', collapsed: true, lead: pairs.slice(0, 3), hidden: pairs.length - 6, tail: pairs.slice(-3) }
      }
      return { kind: 'context', collapsed: false, lines: pairs }
    }
    return {
      kind: 'hunk',
      index: seg.index,
      mainLines: seg.mainLines,
      iterLines: seg.iterLines,
      removed: seg.mainLines.length,
      added: seg.iterLines.length,
      summary: summariseHunk(seg.mainLines, seg.iterLines)
    }
  })
}

// A short, human label for what a hunk touches, so "Change 1/2/3" carries
// meaning. Pattern-matches the changed lines (both sides) for common GOV.UK /
// Nunjucks constructs; falls back to a snippet of the changed text content.
function summariseHunk (mainLines, iterLines) {
  const all = mainLines.concat(iterLines).map(function (l) { return l.trim() }).filter(Boolean)
  if (!all.length) return null
  const joined = all.join(' ')
  if (/<h[1-6][\s>]|govuk-heading|isPageHeading|fieldset__legend|govuk-label--[lm]/.test(joined)) return 'heading'
  if (/govukButton|<button|type=["']submit|govuk-button\b/.test(joined)) return 'button'
  if (/href=|https?:\/\/|res\.redirect|url\(/.test(joined)) return 'link or URL'
  if (/govukTag|govuk-tag/.test(joined)) return 'tag'
  if (/govukTable|<t[hdr][\s>]|govuk-table/.test(joined)) return 'table'
  if (/govukSummaryList|summary-list/.test(joined)) return 'summary list'
  if (/<li[\s>]|govuk-list|<[uo]l[\s>]/.test(joined)) return 'list'
  if (/govuk-hint|"hint"|'hint'/.test(joined)) return 'hint text'
  if (/\{%\s*(if|for|set|else|elif|endif|endfor|include|extends|block)/.test(joined)) return 'template logic'
  if (/\bclass=/.test(joined)) return 'styling'
  const text = joined
    .replace(/\{[{%][\s\S]*?[%}]\}/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (text) {
    const snippet = text.length > 40 ? text.slice(0, 40).replace(/\s\S*$/, '') + '…' : text
    return 'text: “' + snippet + '”'
  }
  return null
}

function srcText (ws, rel) { const p = path.join(sourceDir(ws), rel); return exists(p) ? fs.readFileSync(p, 'utf8') : '' }
function iterText (ws, root, rel) { const p = path.join(areaDir(ws), root, rel); return exists(p) ? fs.readFileSync(p, 'utf8') : '' }

// A hash of both sides of a file — embedded in the review form and re-checked
// at apply time, so we never write against a file that changed since review.
function fileHash (ws, root, rel) {
  return crypto.createHash('sha1').update(srcText(ws, rel) + ' ' + iterText(ws, root, rel)).digest('hex').slice(0, 12)
}

// Which side was edited more recently — a hint so the user doesn't push stale
// work or overwrite newer work. Returns { source, iteration, newer }.
function fileMtimes (ws, root, rel) {
  function mtime (p) { try { return fs.statSync(p).mtimeMs } catch (e) { return 0 } }
  const s = mtime(path.join(sourceDir(ws), rel))
  const i = mtime(path.join(areaDir(ws), root, rel))
  return {
    source: s ? new Date(s).toISOString().slice(0, 10) : null,
    iteration: i ? new Date(i).toISOString().slice(0, 10) : null,
    newer: s === i ? 'same' : (s > i ? 'source' : 'iteration')
  }
}

// ---- Baseline & attribution -----------------------------------------------
// A capability records the main commit it last synced with (`baseSha`). With
// that common ancestor we can attribute each difference: did the feature change
// this, or has main moved on since? Baselines live in a `.capability.json`
// marker at the iteration root (separate from the `.iteration.json` scaffold
// marker, which only flags nested iterations).

function git (args) {
  return execFileSync('git', args, { cwd: REPO_ROOT, maxBuffer: 8 * 1024 * 1024 }).toString()
}

function headSha () {
  try { return git(['rev-parse', 'HEAD']).trim() } catch (e) { return null }
}

// How many commits the source has advanced since the baseline commit (0 = the
// baseline is current; null if it can't be worked out, e.g. an unknown sha).
function commitsSince (baseSha) {
  if (!baseSha) return null
  try { return parseInt(git(['rev-list', '--count', baseSha + '..HEAD']).trim(), 10) } catch (e) { return null }
}

// Does the workspace source folder have uncommitted changes? Attribution reads
// "main now" from the working tree but "main at baseline" from a commit, so an
// uncommitted source makes attribution unreliable and re-baselining a no-op for
// those files. We block re-baselining until the source is committed.
function sourceDirty (ws) {
  try {
    const rel = path.relative(REPO_ROOT, sourceDir(ws)).split(SEP).join('/')
    return git(['status', '--porcelain', '--', rel]).trim().length > 0
  } catch (e) { return false }
}

function baselinePath (ws, root) { return path.join(areaDir(ws), root, '.capability.json') }

function readBaseline (ws, root) {
  try { return JSON.parse(fs.readFileSync(baselinePath(ws, root), 'utf8')) } catch (e) { return null }
}

function writeBaseline (ws, root) {
  const data = { workspace: ws.id, root: root, baseSha: headSha(), baseDate: new Date().toISOString().slice(0, 10) }
  fs.writeFileSync(baselinePath(ws, root), JSON.stringify(data, null, 2) + '\n')
  return data
}

// The source's committed version of `rel` at the baseline commit (null if the
// file didn't exist then).
function baseText (ws, rel, baseSha) {
  const abs = path.join(sourceDir(ws), rel)
  const repoRel = path.relative(REPO_ROOT, abs).split(SEP).join('/')
  try { return git(['show', baseSha + ':' + repoRel]) } catch (e) { return null }
}

// Attribute a differing file against the baseline: 'feature' (only the
// capability changed it), 'main-moved-on' (only the source changed it),
// 'conflict' (both), or 'unattributed' (no baseline / file is newer than it).
// Folder noise is ignored, same as the diff.
function attributeFile (ws, root, rel, baseSha) {
  if (!baseSha) return 'unattributed'
  const base = baseText(ws, rel, baseSha)
  if (base == null) return 'unattributed'
  const canon = makeCanon(ws, root)
  const baseN = normalizeText(base, canon)
  const mainChanged = normalizeText(srcText(ws, rel), canon) !== baseN
  const capChanged = normalizeText(iterText(ws, root, rel), canon) !== baseN
  if (capChanged && mainChanged) return 'conflict'
  if (mainChanged) return 'main-moved-on'
  return 'feature'
}

// Per-hunk attribution against the baseline blob, keyed by hunk index. For each
// hunk (a region where main and the iteration differ) we ask whether the main
// side is new since the baseline, the iteration side is new, both ('conflict'),
// or neither. Uses a contiguous-block match against the baseline text —
// pragmatic rather than a full 3-way merge, but enough to flag real clashes so
// a file-level 'feature' can still surface the one hunk where main moved on.
function hunkAttributions (ws, root, rel, baseSha) {
  const out = {}
  if (!baseSha) return out
  const base = baseText(ws, rel, baseSha)
  if (base == null) return out
  const canon = makeCanon(ws, root)
  // Normalise the baseline the SAME way hunkDiff keys lines (trim + canon) — not
  // the way attributeFile does (normalizeText also strips comments / collapses
  // blanks). Hunk attribution must line up with the hunks actually shown and
  // applied, so it intentionally tracks hunkDiff, not the file-level summary.
  const key = function (l) { return canon(normLine(l)) }
  const baseN = base.replace(/\r\n/g, '\n').split('\n').map(key).join('\n')
  const segs = hunkDiff(srcText(ws, rel), iterText(ws, root, rel), canon).segments
  for (const seg of segs) {
    if (seg.kind !== 'hunk') continue
    const mainBlock = seg.mainLines.map(key).join('\n')
    const iterBlock = seg.iterLines.map(key).join('\n')
    const mainNew = mainBlock !== '' && baseN.indexOf(mainBlock) === -1
    const iterNew = iterBlock !== '' && baseN.indexOf(iterBlock) === -1
    out[seg.index] = (mainNew && iterNew) ? 'conflict' : (mainNew ? 'main-moved-on' : 'feature')
  }
  return out
}

// ---- Apply ----------------------------------------------------------------

// push: selected hunks adopt the iteration's version → written into source
// pull: selected hunks adopt source's version → written into the iteration
function applyHunks (ws, root, rel, direction, selectedIndices) {
  try {
    const srcPath = resolveSafe(sourceDir(ws), rel)
    const iterPath = resolveSafe(path.join(areaDir(ws), root), rel)
    if (!exists(srcPath) || !exists(iterPath)) return { rel: rel, ok: false, reason: 'file missing on one side' }
    const diff = hunkDiff(fs.readFileSync(srcPath, 'utf8'), fs.readFileSync(iterPath, 'utf8'), makeCanon(ws, root))
    const sel = new Set((selectedIndices || []).map(Number))
    const targetFolder = direction === 'push' ? (ws.source || '') : root
    const out = []
    for (const seg of diff.segments) {
      if (seg.kind === 'context') {
        // Context keeps the target side's own lines verbatim — never rewritten.
        out.push.apply(out, direction === 'push' ? seg.mainLines : seg.iterLines)
      } else {
        const useMain = direction === 'push' ? !sel.has(seg.index) : sel.has(seg.index)
        const lines = useMain ? seg.mainLines : seg.iterLines
        // The adopted side is "foreign" (merged from the other folder): push
        // adopts iterLines, pull adopts mainLines. Only foreign lines get their
        // folder token rewritten to match where the file now lives.
        const foreign = direction === 'push' ? !useMain : useMain
        out.push.apply(out, foreign ? lines.map(function (l) { return rewritePaths(l, ws, root, targetFolder) }) : lines)
      }
    }
    fs.writeFileSync(direction === 'push' ? srcPath : iterPath, out.join('\n'))
    return { rel: rel, ok: true, hunks: sel.size }
  } catch (err) {
    return { rel: rel, ok: false, reason: err.message }
  }
}

// Apply both directions to one file from a single diff snapshot. Push hunks
// adopt the iteration's version into the source; pull hunks adopt the source's
// version into the iteration. Push writes the source file, pull writes the
// iteration file — two independent targets — so a file can take some hunks
// from the source while sending others back in the same pass. The diff is read
// once up front, so applying both sides never shifts hunk indices mid-write.
function applyFileMixed (ws, root, rel, pullIndices, pushIndices) {
  try {
    const srcPath = resolveSafe(sourceDir(ws), rel)
    const iterPath = resolveSafe(path.join(areaDir(ws), root), rel)
    if (!exists(srcPath) || !exists(iterPath)) return { rel: rel, ok: false, reason: 'file missing on one side' }
    const diff = hunkDiff(fs.readFileSync(srcPath, 'utf8'), fs.readFileSync(iterPath, 'utf8'), makeCanon(ws, root))
    const pushSel = new Set((pushIndices || []).map(Number))
    const pullSel = new Set((pullIndices || []).map(Number))
    // A hunk can't go both ways — that would swap the two files' content for it.
    // The route already rejects this, but guard here so the function is safe in
    // isolation.
    for (const i of pullSel) { if (pushSel.has(i)) return { rel: rel, ok: false, reason: 'hunk ' + i + ' was set to both directions' } }

    // New source content: pushed hunks adopt the iteration's lines (foreign →
    // folder token rewritten to the source); everything else keeps the source's.
    if (pushSel.size) {
      const out = []
      for (const seg of diff.segments) {
        if (seg.kind === 'context') out.push.apply(out, seg.mainLines)
        else if (pushSel.has(seg.index)) out.push.apply(out, seg.iterLines.map(function (l) { return rewritePaths(l, ws, root, ws.source || '') }))
        else out.push.apply(out, seg.mainLines)
      }
      fs.writeFileSync(srcPath, out.join('\n'))
    }
    // New iteration content: pulled hunks adopt the source's lines (foreign →
    // folder token rewritten to the iteration); everything else keeps yours.
    if (pullSel.size) {
      const out = []
      for (const seg of diff.segments) {
        if (seg.kind === 'context') out.push.apply(out, seg.iterLines)
        else if (pullSel.has(seg.index)) out.push.apply(out, seg.mainLines.map(function (l) { return rewritePaths(l, ws, root, root) }))
        else out.push.apply(out, seg.iterLines)
      }
      fs.writeFileSync(iterPath, out.join('\n'))
    }
    return { rel: rel, ok: true, pulled: pullSel.size, pushed: pushSel.size }
  } catch (err) {
    return { rel: rel, ok: false, reason: err.message }
  }
}

// Whole-file copy (used for new files: push adds them to the source).
function applyFiles (ws, root, relPaths, direction) {
  const results = []
  for (const rel of relPaths) {
    try {
      const srcPath = resolveSafe(sourceDir(ws), rel)
      const iterPath = resolveSafe(path.join(areaDir(ws), root), rel)
      const from = direction === 'push' ? iterPath : srcPath
      const to = direction === 'push' ? srcPath : iterPath
      if (!exists(from)) { results.push({ rel: rel, ok: false, reason: direction === 'pull' ? 'no version in source to pull' : 'source missing' }); continue }
      const targetFolder = direction === 'push' ? (ws.source || '') : root
      const content = fs.readFileSync(from, 'utf8')
        .split('\n')
        .map(function (l) { return rewritePaths(l, ws, root, targetFolder) })
        .join('\n')
      fs.mkdirSync(path.dirname(to), { recursive: true })
      fs.writeFileSync(to, content)
      results.push({ rel: rel, ok: true })
    } catch (err) {
      results.push({ rel: rel, ok: false, reason: err.message })
    }
  }
  return results
}

// ---- Scaffold -------------------------------------------------------------

function scaffoldIteration (ws, capability, iteration, pages) {
  const nameRe = /^[a-z0-9][a-z0-9-]*$/
  if (!nameRe.test(capability)) throw new Error('Capability must be lowercase letters, numbers and hyphens.')
  if (!nameRe.test(iteration)) throw new Error('Iteration must be lowercase letters, numbers and hyphens.')
  if (ws.source && capability === ws.source) throw new Error('Cannot use "' + ws.source + '" as a capability.')
  const root = path.join(areaDir(ws), capability, iteration)
  if (fs.existsSync(root)) throw new Error('That iteration already exists.')
  fs.mkdirSync(root, { recursive: true })
  fs.writeFileSync(
    path.join(root, '.iteration.json'),
    JSON.stringify({ workspace: ws.id, capability: capability, iteration: iteration, created: new Date().toISOString().slice(0, 10) }, null, 2) + '\n'
  )
  const copied = []
  ;(pages || []).forEach(function (rel) {
    let src
    try { src = resolveSafe(sourceDir(ws), rel) } catch (e) { return }
    if (!exists(src)) return
    const dst = path.join(root, rel)
    fs.mkdirSync(path.dirname(dst), { recursive: true })
    fs.copyFileSync(src, dst)
    copied.push(rel)
  })
  writeBaseline(ws, capability + '/' + iteration)
  return { capability: capability, iteration: iteration, root: capability + '/' + iteration, copied: copied }
}

function summarise (fileStatuses) {
  const s = { differs: 0, identical: 0, new: 0, total: fileStatuses.length }
  for (const f of fileStatuses) s[f.status]++
  return s
}

// Partials live under an includes/ folder; everything else is a page.
function isPartial (rel) { return rel.split('/').indexOf('includes') !== -1 }

// A feature-shaped breakdown of a delta: new vs changed, pages vs partials.
function classifyDelta (fileStatuses) {
  const d = { newPages: 0, newPartials: 0, changedPages: 0, changedPartials: 0, inSync: 0, total: fileStatuses.length }
  for (const f of fileStatuses) {
    const partial = isPartial(f.rel)
    if (f.status === 'new') partial ? d.newPartials++ : d.newPages++
    else if (f.status === 'differs') partial ? d.changedPartials++ : d.changedPages++
    else d.inSync++
  }
  return d
}

module.exports = {
  listWorkspaces,
  getWorkspace,
  listCapabilities,
  listSourcePages,
  scaffoldIteration,
  sourceSummary,
  diffIteration,
  fileSegments,
  fileHash,
  fileMtimes,
  hunkDiff,
  makeCanon,
  rewritePaths,
  headSha,
  commitsSince,
  sourceDirty,
  readBaseline,
  writeBaseline,
  attributeFile,
  hunkAttributions,
  applyHunks,
  applyFileMixed,
  applyFiles,
  summarise,
  classifyDelta
}
