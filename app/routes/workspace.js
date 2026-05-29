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
      return Object.assign({}, f, {
        segments: iterations.fileSegments(ws, root, f.rel),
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

// Apply selected hunks (+ whole new files) in a direction. Two-step confirm.
router.post('/workspace/apply', devOnly, function (req, res) {
  const ws = iterations.getWorkspace(req.body.ws)
  if (!ws) return notFound(res, 'Unknown workspace.')
  const root = req.body.root
  const direction = req.body.direction === 'pull' ? 'pull' : 'push'
  const hunkTokens = cleanList(req.body.hunk)
  const newFiles = cleanList(req.body.file)
  const byFile = groupHunks(hunkTokens)
  const fileWithHunks = Object.keys(byFile)
  const backUrl = '/workspace/review/' + ws.id + '/' + root.split('/').map(encodeURIComponent).join('/')

  if (!root || (hunkTokens.length === 0 && newFiles.length === 0)) {
    req.session.data['workspace-apply-result'] = { ok: false, message: 'Nothing was selected to apply.' }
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
  const stale = fileWithHunks.filter(function (rel) {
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
      direction: direction,
      hunkTokens: hunkTokens,
      newFiles: newFiles,
      filehashTokens: cleanList(req.body.filehash),
      filesSummary: fileWithHunks.map(function (rel) { return { rel: rel, hunks: byFile[rel].length } }),
      hunkCount: hunkTokens.length
    })
  }

  const results = []
  fileWithHunks.forEach(function (rel) { results.push(iterations.applyHunks(ws, root, rel, direction, byFile[rel])) })
  newFiles.forEach(function (rel) { results.push(iterations.applyFiles(ws, root, [rel], direction)[0]) })
  const applied = results.filter(function (r) { return r && r.ok })
  const failed = results.filter(function (r) { return r && !r.ok })
  req.session.data['workspace-apply-result'] = {
    ok: failed.length === 0,
    direction: direction,
    applied: applied.map(function (r) { return r.rel }),
    failed: failed
  }
  res.redirect(backUrl)
})

module.exports = router
