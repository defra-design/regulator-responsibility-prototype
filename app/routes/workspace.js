// ============================================
// WORKSPACE GUI — routes
// ============================================
// A dev-only screen for managing iterations against main (the source of
// truth): a dashboard, a PR-style review, and hunk-level push/pull.
//
// All logic lives in app/lib/iterations.js; these routes only fetch data
// and render Nunjucks views (no HTML built in routes — house rule).

const govukPrototypeKit = require('govuk-prototype-kit')
const router = govukPrototypeKit.requests.setupRouter()
const iterations = require('../lib/iterations')

// Dev-tooling only — never expose on a hosted/production build.
function devOnly (req, res, next) {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).render('error', {
      error: 'Not found',
      message: 'The Workspace is a local development tool.'
    })
  }
  next()
}

// Read + clear the one-time apply-result banner from session.
function takeApplyResult (req) {
  const r = req.session.data['workspace-apply-result']
  if (r) delete req.session.data['workspace-apply-result']
  return r
}

// Normalise a checkbox group to a clean array (strips Prototype Kit's
// `_unchecked` sentinel — see CLAUDE.md).
function cleanList (val) {
  if (!val) return []
  if (!Array.isArray(val)) val = [val]
  return val.filter(function (v) { return v && v !== '_unchecked' })
}

// Group selected hunk tokens ("<rel>::<index>") by file → { rel: [idx, ...] }.
function groupHunks (hunkTokens) {
  const byFile = {}
  hunkTokens.forEach(function (tok) {
    const sep = tok.lastIndexOf('::')
    if (sep === -1) return
    const rel = tok.slice(0, sep)
    const idx = tok.slice(sep + 2)
    if (!byFile[rel]) byFile[rel] = []
    byFile[rel].push(idx)
  })
  return byFile
}

// Dashboard — main + every capability with its iterations and drift summary.
router.get('/workspace', devOnly, function (req, res) {
  res.render('workspace/dashboard', {
    main: iterations.mainSummary(),
    capabilities: iterations.listCapabilities()
  })
})

// Review — PR-style before/after for one iteration's files vs main.
// Differing files carry their hunk segments for line-level selection.
router.get('/workspace/review/:capability', devOnly, function (req, res) {
  const capability = req.params.capability
  const statuses = iterations.diffIteration(capability)
  if (statuses.length === 0) {
    return res.status(404).render('error', {
      error: 'Iteration not found',
      message: 'No capability folder named "' + capability + '" was found.'
    })
  }

  const files = statuses.map(function (f) {
    if (f.status === 'differs') {
      return Object.assign({}, f, { segments: iterations.fileHunks(capability, f.rel) })
    }
    return f
  })

  res.render('workspace/review', {
    capability: capability,
    files: files,
    summary: iterations.summarise(statuses),
    applyResult: takeApplyResult(req)
  })
})

// Apply selected hunks (and whole new files) in a direction. Two-step:
// confirm interstitial first, then perform the writes when `confirm` is set.
// Dev-only; writes to the source of truth, so confirmation is deliberate.
router.post('/workspace/apply', devOnly, function (req, res) {
  const capability = req.body.capability
  const direction = req.body.direction === 'pull' ? 'pull' : 'push'
  const hunkTokens = cleanList(req.body.hunk)
  const newFiles = cleanList(req.body.file)
  const byFile = groupHunks(hunkTokens)
  const hunkCount = hunkTokens.length
  const fileWithHunks = Object.keys(byFile)

  if (!capability || (hunkCount === 0 && newFiles.length === 0)) {
    req.session.data['workspace-apply-result'] = { ok: false, message: 'Nothing was selected to apply.' }
    return res.redirect('/workspace/review/' + encodeURIComponent(capability || ''))
  }

  // Step 1: not confirmed — show what's about to happen.
  if (!req.body.confirm) {
    return res.render('workspace/confirm', {
      capability: capability,
      direction: direction,
      hunkTokens: hunkTokens,
      newFiles: newFiles,
      filesSummary: fileWithHunks.map(function (rel) { return { rel: rel, hunks: byFile[rel].length } }),
      hunkCount: hunkCount
    })
  }

  // Step 2: confirmed — perform per-file hunk merges, then new-file copies.
  const results = []
  fileWithHunks.forEach(function (rel) {
    results.push(iterations.applyHunks(capability, rel, direction, byFile[rel]))
  })
  newFiles.forEach(function (rel) {
    results.push(iterations.applyFiles(capability, [rel], direction)[0])
  })

  const applied = results.filter(function (r) { return r && r.ok })
  const failed = results.filter(function (r) { return r && !r.ok })
  req.session.data['workspace-apply-result'] = {
    ok: failed.length === 0,
    direction: direction,
    applied: applied.map(function (r) { return r.rel }),
    failed: failed
  }
  res.redirect('/workspace/review/' + encodeURIComponent(capability))
})

module.exports = router
