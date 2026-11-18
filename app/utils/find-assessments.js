// Feature assessments: where each feature is up to before it goes to build.
//
// One registry (app/docs/_assessments.json) lists each feature, its prototype
// paths and its child assessment docs. Statuses and the verdict are worked out
// on each request, never typed into a doc. Served at /assessments
// (app/routes.js). Brief: briefs/2026-11-18-feature-assessments.md.
//
// Rules (user, 18 Nov 2026): a lens with no child is not assessed; built the
// right way needs scenarios and accessibility; only high-severity scenario
// gaps block; any change to the feature's paths since a child's assessed
// commit means a re-check; Ready for build only when both lenses are clear.

const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const ROOT = path.join(__dirname, '..', '..')
const REGISTRY = path.join(ROOT, 'app', 'docs', '_assessments.json')

// Same groups as scripts/build-side-by-side.js TO_RESOLVE, and the pair flags
// that are not met or deferred.
const TO_RESOLVE = ['gap', 'change', 'question', 'dropped']
const OPEN_FLAGS = ['missing', 'change', 'question', 'explore']
const WAY_REQUIRED = ['scenarios', 'accessibility']

function href (file) {
  if (file.indexOf('briefs/') === 0) return '/docs/' + file.replace(/\.md$/, '')
  return file.replace(/^app\//, '/').replace(/\.(html|md)$/, '')
}

function titleOf (text, file) {
  const t = /<title>([\s\S]*?)<\/title>/i.exec(text) ||
    /^title:\s*(.+)$/m.exec(text) ||
    /^#\s+(.+)$/m.exec(text)
  return t ? t[1].trim() : path.basename(file).replace(/\.(html|md)$/, '')
}

// Open items in one child. null when the child has no count (states).
function openCount (child, docText, dataText) {
  if (child.type === 'scenarios') {
    return JSON.parse(dataText).scenarios.filter(function (s) {
      return s.result === 'gap' && s.gap && s.gap.severity === 'high'
    }).length
  }
  if (child.type === 'register') {
    const model = JSON.parse(dataText)
    if (model.findings) {
      return model.findings.filter(function (f) { return !f.resolution && TO_RESOLVE.indexOf(f.group) !== -1 }).length
    }
    let n = 0
    ;(model.sections || []).forEach(function (s) {
      (s.pairs || []).forEach(function (p) {
        (p.flags || []).forEach(function (f) { if (OPEN_FLAGS.indexOf(f.type) !== -1) n++ })
      })
    })
    return n
  }
  if (child.type === 'states') return null
  // Hand-written children carry their count, written by the run that assessed them.
  const m = /<meta\s+name=["']assessment-open["']\s+content=["'](\d+)["']/i.exec(docText)
  return m ? Number(m[1]) : 0
}

function childStatus (child, deps) {
  const docText = deps.read(child.doc)
  const dataText = child.data ? deps.read(child.data) : ''
  const out = {
    type: child.type,
    title: docText === null ? path.basename(child.doc) : titleOf(docText, child.doc),
    href: href(child.doc) + (child.hash ? '#' + child.hash : ''),
    assessed: child.assessed ? child.assessed.date : null
  }
  if (docText === null || dataText === null) return Object.assign(out, { status: 'missing', open: 0, changed: null })
  out.open = openCount(child, docText, dataText) || 0
  out.changed = child.assessed ? deps.changed(child.assessed.sha) : null
  out.status = out.open > 0 ? 'open' : out.changed === true ? 'recheck' : 'clear'
  return out
}

function lensStatus (children, required) {
  const missingType = required.some(function (t) { return !children.some(function (c) { return c.type === t }) })
  if (!children.length || missingType || children.some(function (c) { return c.status === 'missing' })) {
    return { status: 'not-assessed', open: 0 }
  }
  const open = children.reduce(function (n, c) { return n + c.open }, 0)
  if (open > 0) return { status: 'open', open: open }
  if (children.some(function (c) { return c.changed === true })) return { status: 'recheck', open: 0 }
  return { status: 'clear', open: 0 }
}

// Pure: deps.read(file) -> text or null; deps.changed(sha, paths) -> true, false or null (can't tell).
function assess (registry, deps) {
  return registry.features.map(function (f) {
    const scoped = {
      read: deps.read,
      changed: function (sha) { return deps.changed(sha, f.paths) }
    }
    const thing = f.children.filter(function (c) { return c.lens === 'thing' }).map(function (c) { return childStatus(c, scoped) })
    const way = f.children.filter(function (c) { return c.lens === 'way' }).map(function (c) { return childStatus(c, scoped) })
    const thingLens = Object.assign(lensStatus(thing, []), { children: thing })
    const wayLens = Object.assign(lensStatus(way, WAY_REQUIRED), { children: way })
    return {
      slug: f.slug,
      title: f.title,
      thing: thingLens,
      way: wayLens,
      ready: thingLens.status === 'clear' && wayLens.status === 'clear',
      evidence: (f.evidence || []).map(function (file) {
        const text = deps.read(file)
        return { title: text === null ? path.basename(file) : titleOf(text, file), href: href(file), missing: text === null }
      })
    }
  })
}

function readFile (file) {
  try { return fs.readFileSync(path.join(ROOT, file), 'utf8') } catch (e) { return null }
}

// Any commit to the paths since sha. null without git (Heroku) or an unknown sha.
function gitChanged (sha, paths) {
  try {
    return execFileSync('git', ['rev-list', '-1', sha + '..HEAD', '--'].concat(paths),
      { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() !== ''
  } catch (e) { return null }
}

function findAssessments () {
  return assess(JSON.parse(fs.readFileSync(REGISTRY, 'utf8')), { read: readFile, changed: gitChanged })
}

module.exports = { assess, findAssessments, REGISTRY }
