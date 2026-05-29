// ============================================
// WORKSPACE GUI — routes (multi-workspace)
// ============================================
// Dev-only screens to manage iterations against each workspace's source of
// truth: dashboard, PR-style review, hunk-level push/pull, new-iteration
// scaffold. Workspaces are registered in app/lib/iterations.js.
//
// All logic lives in the lib; these routes fetch data and render Nunjucks
// views (no HTML built in routes — house rule).

const govukPrototypeKit = require('govuk-prototype-kit')
const router = govukPrototypeKit.requests.setupRouter()
const iterations = require('../lib/iterations')

function devOnly (req, res, next) {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).render('error', { error: 'Not found', message: 'The Workspace is a local development tool.' })
  }
  next()
}

function takeApplyResult (req) {
  const r = req.session.data['workspace-apply-result']
  if (r) delete req.session.data['workspace-apply-result']
  return r
}

function cleanList (val) {
  if (!val) return []
  if (!Array.isArray(val)) val = [val]
  return val.filter(function (v) { return v && v !== '_unchecked' })
}

function groupHunks (hunkTokens) {
  const byFile = {}
  hunkTokens.forEach(function (tok) {
    const sep = tok.lastIndexOf('::')
    if (sep === -1) return
    const rel = tok.slice(0, sep)
    if (!byFile[rel]) byFile[rel] = []
    byFile[rel].push(tok.slice(sep + 2))
  })
  return byFile
}

function notFound (res, message) {
  return res.status(404).render('error', { error: 'Not found', message: message })
}

// Dashboard — every workspace, its source summary, capabilities + iterations.
// Iterations are flagged by readiness (has changes vs in sync) and sorted
// changed-first so the dashboard can group/hide the in-sync ones.
router.get('/workspace', devOnly, function (req, res) {
  let inSyncCount = 0
  const workspaces = iterations.listWorkspaces().map(function (ws) {
    const capabilities = iterations.listCapabilities(ws).map(function (cap) {
      const its = cap.iterations.map(function (it) {
        const hasChanges = (it.summary.differs + it.summary.new) > 0
        if (!hasChanges) inSyncCount++
        return Object.assign({}, it, { hasChanges: hasChanges })
      }).sort(function (a, b) { return (b.hasChanges ? 1 : 0) - (a.hasChanges ? 1 : 0) })
      return Object.assign({}, cap, { iterations: its })
    })
    return {
      id: ws.id,
      label: ws.label,
      source: iterations.sourceSummary(ws),
      capabilities: capabilities
    }
  })
  res.render('workspace/dashboard', { workspaces: workspaces, inSyncCount: inSyncCount })
})

// New iteration — form.
router.get('/workspace/new', devOnly, function (req, res) {
  const ws = iterations.getWorkspace(req.query.ws)
  if (!ws) return notFound(res, 'Unknown workspace.')
  res.render('workspace/new', {
    ws: ws,
    capabilities: iterations.listCapabilities(ws),
    sourcePages: iterations.listSourcePages(ws),
    prefillCapability: req.query.capability || '',
    error: takeApplyResult(req)
  })
})

// New iteration — create.
router.post('/workspace/new', devOnly, function (req, res) {
  const ws = iterations.getWorkspace(req.body.ws)
  if (!ws) return notFound(res, 'Unknown workspace.')
  const capability = (req.body['capability-existing'] === '__new__'
    ? req.body['capability-new']
    : req.body['capability-existing'] || req.body['capability-new'] || '').trim()
  const iteration = (req.body.iteration || '').trim()
  const pages = cleanList(req.body.pages)
  try {
    const result = iterations.scaffoldIteration(ws, capability, iteration, pages)
    req.session.data['workspace-apply-result'] = { ok: true, created: true, root: result.root, copied: result.copied }
    res.redirect('/workspace/review/' + ws.id + '/' + encodeURIComponent(result.capability) + '/' + encodeURIComponent(result.iteration))
  } catch (err) {
    req.session.data['workspace-apply-result'] = { ok: false, message: err.message }
    res.redirect('/workspace/new?ws=' + ws.id + '&capability=' + encodeURIComponent(capability))
  }
})

// Review — shared renderer for flat and nested iterations.
const ATTR_RANK = { feature: 0, conflict: 1, 'main-moved-on': 2, unattributed: 3 }

function renderReview (req, res, ws, root) {
  const statuses = iterations.diffIteration(ws, root)
  if (statuses.length === 0 && root === ws.id) {
    return notFound(res, 'No folder "' + root + '" was found.')
  }
  const baseline = iterations.readBaseline(ws, root)
  const baseSha = baseline ? baseline.baseSha : null
  const attrCounts = { feature: 0, 'main-moved-on': 0, conflict: 0, unattributed: 0 }
  const files = statuses.map(function (f) {
    if (f.status === 'differs') {
      const attribution = iterations.attributeFile(ws, root, f.rel, baseSha)
      attrCounts[attribution]++
      const segments = iterations.fileSegments(ws, root, f.rel)
      if (baseSha) {
        const hattr = iterations.hunkAttributions(ws, root, f.rel, baseSha)
        segments.forEach(function (seg) { if (seg.kind === 'hunk') seg.attribution = hattr[seg.index] })
      }
      return Object.assign({}, f, {
        segments: segments,
        hash: iterations.fileHash(ws, root, f.rel),
        mtimes: iterations.fileMtimes(ws, root, f.rel),
        attribution: attribution
      })
    }
    return f
  })
  // Keep status order (differs, new, identical); within differs, order by
  // attribution so your-changes / conflicts / main-moved-on cluster.
  const STATUS_RANK = { differs: 0, new: 1, identical: 2 }
  files.sort(function (a, b) {
    if (STATUS_RANK[a.status] !== STATUS_RANK[b.status]) return STATUS_RANK[a.status] - STATUS_RANK[b.status]
    if (a.status === 'differs' && a.attribution !== b.attribution) return ATTR_RANK[a.attribution] - ATTR_RANK[b.attribution]
    return a.rel < b.rel ? -1 : 1
  })
  res.render('workspace/review', {
    ws: ws,
    root: root,
    files: files,
    summary: iterations.summarise(statuses),
    baseline: baseline,
    baselineStale: baseline ? baseline.baseSha !== iterations.headSha() : false,
    baselineShort: baseline ? baseline.baseSha.slice(0, 7) : null,
    baselineBehind: baseline ? iterations.commitsSince(baseline.baseSha) : null,
    mainDirty: iterations.sourceDirty(ws),
    attrCounts: attrCounts,
    applyResult: takeApplyResult(req)
  })
}

router.get('/workspace/review/:ws/:capability/:iteration', devOnly, function (req, res) {
  const ws = iterations.getWorkspace(req.params.ws)
  if (!ws) return notFound(res, 'Unknown workspace.')
  renderReview(req, res, ws, req.params.capability + '/' + req.params.iteration)
})
router.get('/workspace/review/:ws/:capability', devOnly, function (req, res) {
  const ws = iterations.getWorkspace(req.params.ws)
  if (!ws) return notFound(res, 'Unknown workspace.')
  renderReview(req, res, ws, req.params.capability)
})

// Set / re-stamp a capability's baseline to the current main commit.
router.post('/workspace/baseline', devOnly, function (req, res) {
  const ws = iterations.getWorkspace(req.body.ws)
  if (!ws) return notFound(res, 'Unknown workspace.')
  const root = req.body.root
  const backUrl = '/workspace/review/' + ws.id + '/' + root.split('/').map(encodeURIComponent).join('/')
  if (iterations.sourceDirty(ws)) {
    req.session.data['workspace-apply-result'] = { ok: false, message: (ws.source || 'The source') + ' has uncommitted changes. Commit it first so the baseline records a real commit — otherwise attribution stays inaccurate.' }
    return res.redirect(backUrl)
  }
  try {
    const data = iterations.writeBaseline(ws, root)
    req.session.data['workspace-apply-result'] = { ok: true, baselineSet: true, baseDate: data.baseDate }
  } catch (err) {
    req.session.data['workspace-apply-result'] = { ok: false, message: 'Could not set the baseline: ' + err.message }
  }
  res.redirect(backUrl)
})

// Apply a mixed batch in one pass. Each hunk carries its own direction — pull
// (take main's version) or push (send mine to main) — so you can merge both
// ways across files in a single confirm. Two-step confirm.
//
// Inputs: `pull`/`push` = lists of "rel::hunkIndex" tokens; `push-file` = whole
// new files to add to main. The legacy quick-action forms still post a single
// `direction` + `hunk`/`file`, which we fold into the per-hunk lists here.
router.post('/workspace/apply', devOnly, function (req, res) {
  const ws = iterations.getWorkspace(req.body.ws)
  if (!ws) return notFound(res, 'Unknown workspace.')
  const root = req.body.root
  const backUrl = '/workspace/review/' + ws.id + '/' + root.split('/').map(encodeURIComponent).join('/')

  let pullTokens = cleanList(req.body.pull)
  let pushTokens = cleanList(req.body.push)
  let pushFiles = cleanList(req.body['push-file'])

  // Fold a legacy single-direction submit (the quick-action forms) into the
  // per-hunk lists so the rest of the handler has one code path. Whole new
  // files only flow one way (the source has no version to pull), so a legacy
  // pull of a `file` is dropped — only push-files are carried.
  const legacyDir = req.body.direction === 'pull' ? 'pull' : (req.body.direction === 'push' ? 'push' : null)
  if (legacyDir) {
    const legacyHunks = cleanList(req.body.hunk)
    if (legacyDir === 'pull') { pullTokens = pullTokens.concat(legacyHunks) } else { pushTokens = pushTokens.concat(legacyHunks); pushFiles = pushFiles.concat(cleanList(req.body.file)) }
  }

  const pullByFile = groupHunks(pullTokens)
  const pushByFile = groupHunks(pushTokens)

  if (!root || (pullTokens.length + pushTokens.length + pushFiles.length) === 0) {
    req.session.data['workspace-apply-result'] = { ok: false, message: 'Nothing was selected to apply.' }
    return res.redirect(backUrl)
  }

  // Server-side mutual exclusivity: a hunk can't go both ways at once. The UI
  // enforces this client-side, but guard here too so a tampered or JS-off
  // submit can't apply one hunk as both a pull and a push (which would swap the
  // two files' content for that hunk).
  const bothWays = []
  Object.keys(pullByFile).forEach(function (rel) {
    if (!pushByFile[rel]) return
    pullByFile[rel].forEach(function (idx) { if (pushByFile[rel].indexOf(idx) !== -1) bothWays.push(rel + '::' + idx) })
  })
  if (bothWays.length) {
    req.session.data['workspace-apply-result'] = { ok: false, message: 'Some changes were set to both take from ' + (ws.source || 'main') + ' and send to it: ' + bothWays.join(', ') + '. Pick one direction per change.' }
    return res.redirect(backUrl)
  }

  // Stale-state guard: each file's hash was embedded at review time. If a
  // file changed since (another tab, git, an edit), abort rather than write
  // against a diff the user never saw — the submitted hunk indices would map
  // to the wrong blocks.
  const submittedHashes = {}
  cleanList(req.body.filehash).forEach(function (tok) {
    const sep = tok.lastIndexOf('::')
    if (sep !== -1) submittedHashes[tok.slice(0, sep)] = tok.slice(sep + 2)
  })
  const touchedRels = Object.keys(pullByFile).concat(Object.keys(pushByFile))
  const stale = touchedRels.filter(function (rel) {
    return submittedHashes[rel] && submittedHashes[rel] !== iterations.fileHash(ws, root, rel)
  })
  if (stale.length) {
    req.session.data['workspace-apply-result'] = { ok: false, message: 'These files changed since you opened this review, so nothing was applied: ' + stale.join(', ') + '. Reload and review again.' }
    return res.redirect(backUrl)
  }

  if (!req.body.confirm) {
    return res.render('workspace/confirm', {
      ws: ws,
      root: root,
      pull: Object.keys(pullByFile).map(function (rel) { return { rel: rel, hunks: pullByFile[rel].length } }),
      push: Object.keys(pushByFile).map(function (rel) { return { rel: rel, hunks: pushByFile[rel].length } }),
      pushFiles: pushFiles,
      pullTokens: pullTokens,
      pushTokens: pushTokens,
      filehashTokens: cleanList(req.body.filehash)
    })
  }

  // One write per file, covering both directions from a single diff snapshot —
  // so a file can take some hunks from the source and send others back at once.
  const results = []
  const hunkRels = Object.keys(pullByFile).concat(Object.keys(pushByFile)).filter(function (rel, i, a) { return a.indexOf(rel) === i })
  hunkRels.forEach(function (rel) {
    const r = iterations.applyFileMixed(ws, root, rel, pullByFile[rel] || [], pushByFile[rel] || [])
    results.push(Object.assign({ direction: r.pulled && r.pushed ? 'both' : (r.pushed ? 'push' : 'pull') }, r))
  })
  pushFiles.forEach(function (rel) { results.push(Object.assign({ direction: 'push' }, iterations.applyFiles(ws, root, [rel], 'push')[0])) })
  const applied = results.filter(function (r) { return r && r.ok })
  const failed = results.filter(function (r) { return r && !r.ok })
  const anyPull = applied.some(function (r) { return r.direction === 'pull' || r.direction === 'both' })
  const anyPush = applied.some(function (r) { return r.direction === 'push' || r.direction === 'both' })

  // Auto-advance the baseline if this apply fully reconciled the feature with a
  // clean source — the common ancestor moves forward without an extra click.
  // Only fires when nothing differs any more (the feature is byte-identical to
  // the source apart from new files / folder noise), so it never discards a
  // feature's own changes.
  let autoBaselined = false
  const reBl = iterations.readBaseline(ws, root)
  if (failed.length === 0 && reBl && reBl.baseSha !== iterations.headSha() && !iterations.sourceDirty(ws) &&
      iterations.summarise(iterations.diffIteration(ws, root)).differs === 0) {
    try { iterations.writeBaseline(ws, root); autoBaselined = true } catch (e) {}
  }

  req.session.data['workspace-apply-result'] = {
    ok: failed.length === 0,
    direction: anyPull && anyPush ? 'both' : (anyPush ? 'push' : 'pull'),
    applied: applied.map(function (r) { return r.rel }),
    failed: failed,
    autoBaselined: autoBaselined
  }
  res.redirect(backUrl)
})

module.exports = router
