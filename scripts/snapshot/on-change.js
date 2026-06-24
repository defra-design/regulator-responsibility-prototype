#!/usr/bin/env node
/*
 * Auto-snapshot orchestrator.
 *
 *   node scripts/snapshot/on-change.js <changed-file> [<changed-file> ...]
 *
 * Both triggers (the Claude PostToolUse hook and the git post-commit hook)
 * call this with the files that changed. It:
 *   1. expands each changed file to the pages that render it (deps.js),
 *   2. intersects with the registry to get real page URLs (registry.js),
 *   3. renders those URLs and keeps only the ones whose output actually
 *      changed (capture.js),
 *   4. re-snapshots the affected manifest folders (snapshot-folder.js) and
 *      any standalone pages (snapshot-page.js), once per day (overwrite).
 *
 * It never throws into the caller: a missing dev server, a render error, or
 * a snapshot failure is logged and skipped, so it can't break an edit or a
 * commit. Overlapping runs coalesce through a lock + pending queue.
 */

const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const deps = require('./deps')
const { loadRegistry, REPO_ROOT } = require('./registry')

const LOCK_PATH = path.join(__dirname, '.on-change.lock')
const PENDING_PATH = path.join(__dirname, '.on-change.pending')
const LOCK_STALE_MS = 120000

function today () {
  return new Date().toISOString().slice(0, 10)
}

let _logStream = null
function log (registry, line) {
  const stamp = new Date().toISOString()
  const msg = '[' + stamp + '] ' + line
  process.stdout.write(msg + '\n')
  try {
    if (!_logStream) {
      const logFile = path.join(REPO_ROOT, (registry.config.logFile || 'scripts/snapshot/snapshot.log'))
      _logStream = fs.createWriteStream(logFile, { flags: 'a' })
    }
    _logStream.write(msg + '\n')
  } catch (e) { /* logging is best-effort */ }
}

// ---- Lock + pending queue (coalesce bursts of edits) ------------------

function readPending () {
  try {
    return fs.readFileSync(PENDING_PATH, 'utf8').split('\n').filter(Boolean)
  } catch (e) {
    return []
  }
}

function appendPending (files) {
  fs.appendFileSync(PENDING_PATH, files.join('\n') + '\n')
}

function clearPending () {
  try { fs.unlinkSync(PENDING_PATH) } catch (e) {}
}

function acquireLock () {
  try {
    fs.writeFileSync(LOCK_PATH, String(process.pid), { flag: 'wx' })
    return true
  } catch (e) {
    // Steal a stale lock from a crashed run.
    try {
      const age = Date.now() - fs.statSync(LOCK_PATH).mtimeMs
      if (age > LOCK_STALE_MS) {
        fs.writeFileSync(LOCK_PATH, String(process.pid))
        return true
      }
    } catch (e2) {}
    return false
  }
}

function releaseLock () {
  try { fs.unlinkSync(LOCK_PATH) } catch (e) {}
}

// ---- Core ------------------------------------------------------------

// Map a batch of changed files to the page URLs that need re-checking.
function affectedUrls (registry, changedFiles) {
  const urls = new Set()
  for (const cf of changedFiles) {
    const abs = path.resolve(cf)
    for (const f of deps.affectedFiles(abs)) {
      const us = registry.fileToUrls[f]
      if (us) us.forEach(function (u) { urls.add(u) })
    }
  }
  return urls
}

function runSnapshotFolder (registry, folderDir, date) {
  const rel = path.relative(REPO_ROOT, folderDir)
  log(registry, '  snapshot:folder ' + rel + ' (' + date + ')')
  execFileSync('node', [
    path.join('scripts', 'snapshot-folder.js'), folderDir, date, '--force'
  ], {
    cwd: REPO_ROOT,
    env: Object.assign({}, process.env, { PROTOTYPE_URL: registry.config.serverUrl }),
    stdio: 'pipe'
  })
}

function runSnapshotPage (registry, url, date) {
  log(registry, '  snapshot:page ' + url + ' (' + date + ')')
  execFileSync('node', [
    path.join('scripts', 'snapshot-page.js'), url, date
  ], {
    cwd: REPO_ROOT,
    env: Object.assign({}, process.env, { PROTOTYPE_URL: registry.config.serverUrl }),
    stdio: 'pipe'
  })
}

function delay (ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms) })
}

// A .scss edit doesn't change rendered HTML, so the per-page diff can't see it.
// Instead we watch the *compiled* stylesheet. The Prototype Kit recompiles SCSS
// asynchronously, so poll until the compiled CSS differs from the last frozen
// one (a real visual change) or we give up (a cosmetic edit with no effect).
async function pollCssChange (capture, serverUrl) {
  const prev = capture.loadCache().__css__
  const attempts = 6
  let body = null
  for (let i = 0; i < attempts; i++) {
    body = await capture.fetchCss(serverUrl)
    if (body && capture.cssHash(body) !== prev) return { changed: true, body: body }
    if (i < attempts - 1) await delay(800)
  }
  return { changed: false, body: body }
}

async function processBatch (registry, changedFiles) {
  const capture = require('./capture')
  const serverUrl = registry.config.serverUrl
  const date = today()

  const pageByUrl = {}
  for (const p of registry.pages) { pageByUrl[p.url] = p }

  const changedFolders = {} // folderDir -> true
  const changedStandalone = [] // [{ url, hash }]
  const hashesToCommit = []

  // --- NJK path: pages whose rendered HTML actually changed ---
  const urls = affectedUrls(registry, changedFiles)
  let results = []
  if (urls.size) {
    results = await capture.checkUrls([...urls], serverUrl)
    if (results.length && results.every(function (r) { return r.status === 0 })) {
      log(registry, 'Dev server unreachable at ' + serverUrl + ' — skipping (run `npm run dev`).')
      return
    }
    for (const r of results) {
      if (!r.changed) continue
      const page = pageByUrl[r.url]
      if (!page) continue
      if (page.folder) changedFolders[page.folder] = true
      else changedStandalone.push({ url: r.url, hash: r.hash })
      hashesToCommit.push({ url: r.url, hash: r.hash })
    }
  }

  // --- SCSS path: a real compiled-CSS change re-snapshots the reference folder(s) ---
  // A CSS change is global, but re-snapshotting every folder churns hundreds of
  // (byte-identical) HTML files into git on every styling tweak. Instead we refresh
  // only the folders listed in config.cssReferenceFolders, so a visual change is
  // still recorded in a canonical place without the all-folders blast. If that
  // config is missing or matches nothing, fall back to all folders so visual
  // capture is never silently lost.
  let cssBody = null
  const scssChanged = changedFiles.some(function (f) { return f.endsWith('.scss') })
  if (scssChanged && registry.config.captureCss) {
    const probe = await pollCssChange(capture, serverUrl)
    cssBody = probe.body
    if (probe.changed) {
      const refAbs = (registry.config.cssReferenceFolders || [])
        .map(function (r) { return path.resolve(REPO_ROOT, r) })
      const matched = registry.manifestFolders.filter(function (mf) {
        return refAbs.indexOf(path.resolve(mf.dir)) !== -1
      })
      const targets = matched.length ? matched : registry.manifestFolders
      log(registry, 'Compiled CSS changed — re-snapshotting ' + targets.length + ' reference folder(s).')
      for (const mf of targets) changedFolders[mf.dir] = true
    }
  }

  if (Object.keys(changedFolders).length === 0 && changedStandalone.length === 0) {
    log(registry, 'Checked ' + results.length + ' page(s)' + (scssChanged ? ' + CSS' : '') + '; nothing changed — no snapshot needed.')
    return
  }

  // Capture affected manifest folders (each writes/overwrites today's bundle).
  const capturedFolders = []
  for (const folderDir of Object.keys(changedFolders)) {
    try {
      runSnapshotFolder(registry, folderDir, date)
      capturedFolders.push(folderDir)
    } catch (err) {
      log(registry, '  FAILED folder ' + path.relative(REPO_ROOT, folderDir) + ': ' + firstLine(err))
    }
  }

  // Capture standalone (autoDiscover) pages.
  for (const s of changedStandalone) {
    try {
      runSnapshotPage(registry, s.url, date)
    } catch (err) {
      log(registry, '  FAILED page ' + s.url + ': ' + firstLine(err))
    }
  }

  // Freeze CSS into every captured bundle so the snapshot keeps its look even
  // after future CSS edits. Content-addressed, so identical CSS is stored once.
  if (registry.config.captureCss && capturedFolders.length) {
    if (!cssBody) cssBody = await capture.fetchCss(serverUrl)
    if (cssBody) {
      const frozen = capture.writeFrozenCss(cssBody, date)
      let relinked = 0
      for (const folderDir of capturedFolders) {
        relinked += capture.relinkBundleCss(path.join(folderDir, 'snapshots', date), frozen.href)
      }
      const cache = capture.loadCache()
      cache.__css__ = frozen.hash
      capture.saveCache(cache)
      log(registry, '  froze CSS ' + frozen.href + ' across ' + relinked + ' page(s)')
    }
  }

  capture.commitHashes(hashesToCommit)
  log(registry, 'Done — ' + capturedFolders.length + ' folder bundle(s), ' + changedStandalone.length + ' page(s).')
}

function firstLine (err) {
  const m = (err && (err.stderr ? err.stderr.toString() : err.message)) || String(err)
  return m.split('\n').filter(Boolean).slice(-1)[0] || m
}

// ---- Entry -----------------------------------------------------------

async function main () {
  const args = process.argv.slice(2).filter(Boolean)
  if (args.length === 0) {
    process.exit(0)
  }

  const registry = loadRegistry()

  // Coalesce: if another run holds the lock, queue our files and bow out.
  if (!acquireLock()) {
    appendPending(args.map(function (f) { return path.resolve(f) }))
    process.exit(0)
  }

  try {
    let batch = args.map(function (f) { return path.resolve(f) })
    // Drain the pending queue until empty so bursts collapse into one pass.
    let guard = 50
    while (batch.length && guard-- > 0) {
      await processBatch(registry, batch)
      const pending = readPending()
      clearPending()
      batch = pending
    }
  } catch (err) {
    log(registry, 'Unexpected error: ' + (err && err.message))
  } finally {
    releaseLock()
    if (_logStream) _logStream.end()
  }
}

main()
