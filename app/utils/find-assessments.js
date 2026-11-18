// Feature assessments: where each feature is up to before it goes to build.
//
// One registry (app/docs/_assessments.json) lists each feature, its prototype
// paths and its child assessment docs. Statuses, the verdict and the To do
// list are worked out on each request, never typed into a doc. Served at
// /assessments (app/routes.js). Brief: briefs/2026-11-18-feature-assessments.md.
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
// What to run when a feature has no child of a type, in To do order.
const MISSING = [
  { lens: 'thing', type: 'register', key: 'register' },
  { lens: 'way', type: 'scenarios', key: 'scenarios' },
  { lens: 'way', type: 'accessibility', key: 'accessibility' }
]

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

// Every open item in one child, each { id, title, detail, decide, severity,
// blocking, anchor }. Generated children are read from their JSON; hand-written
// ones list theirs in the registry (`items`), written by the run that assessed them.
function itemsOf (child, dataText) {
  if (child.type === 'scenarios') {
    return JSON.parse(dataText).scenarios.filter(function (s) { return s.result === 'gap' && s.gap }).map(function (s) {
      return { id: s.id, title: s.situation, detail: s.gap.gap, decide: s.gap.question || s.gap.suggestedFix, severity: s.gap.severity, blocking: s.gap.severity === 'high', anchor: s.id }
    })
  }
  if (child.type === 'register') {
    const model = JSON.parse(dataText)
    if (model.findings) {
      return model.findings.filter(function (f) { return !f.resolution && TO_RESOLVE.indexOf(f.group) !== -1 }).map(function (f) {
        return { id: f.id, title: f.title, detail: f.detail, decide: f.decide, blocking: true, anchor: String(f.id).toLowerCase() }
      })
    }
    const out = []
    ;(model.sections || []).forEach(function (s) {
      (s.pairs || []).forEach(function (p) {
        (p.flags || []).filter(function (f) { return OPEN_FLAGS.indexOf(f.type) !== -1 }).forEach(function (f) {
          out.push({ id: p.id, title: s.title + ': ' + p.title, detail: f.text, blocking: true, anchor: s.id + '--' + p.id })
        })
      })
    })
    return out
  }
  if (child.type === 'states') return []
  return (child.items || []).map(function (i) { return Object.assign({ blocking: true }, i) })
}

function childStatus (child, deps) {
  const docText = deps.read(child.doc)
  const dataText = child.data ? deps.read(child.data) : ''
  const out = {
    type: child.type,
    title: docText === null ? path.basename(child.doc) : titleOf(docText, child.doc),
    href: href(child.doc),
    hash: child.hash || '',
    assessed: child.assessed ? child.assessed.date : null,
    items: []
  }
  if (docText === null || dataText === null) return Object.assign(out, { status: 'missing', open: 0, changed: null, changes: null })
  out.items = itemsOf(child, dataText).map(function (i) {
    return Object.assign(i, { href: out.href + '#' + (i.anchor || out.hash), source: out.title })
  })
  out.open = out.items.filter(function (i) { return i.blocking }).length
  out.changes = child.assessed ? deps.log(child.assessed.sha) : null
  out.changed = out.changes === null ? null : out.changes.length > 0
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

// The feature's work list, in the order to do it: what blocks (Resolve), what
// the prototype changed under (Re-check), what was never run (Assess).
function toDo (all) {
  const items = all.filter(function (c) { return c.status !== 'missing' })
  const todo = []
  items.forEach(function (c) {
    c.items.filter(function (i) { return i.blocking }).forEach(function (i) { todo.push(Object.assign({ kind: 'resolve' }, i)) })
  })
  items.filter(function (c) { return c.changed === true }).forEach(function (c) {
    todo.push({ kind: 'recheck', type: c.type, title: c.title, href: c.href + (c.hash ? '#' + c.hash : ''), assessed: c.assessed, changes: c.changes })
  })
  all.filter(function (c) { return c.status === 'missing' }).forEach(function (c) {
    todo.push({ kind: 'missing', title: c.title, href: c.href })
  })
  MISSING.forEach(function (m) {
    if (!all.some(function (c) { return c.lens === m.lens && (m.lens === 'thing' || c.type === m.type) })) todo.push({ kind: 'assess', key: m.key })
  })
  return todo
}

// Pure: deps.read(file) -> text or null; deps.log(sha, paths) -> [{ sha, date, subject }]
// of commits to paths since sha, or null when it can't tell (no git, unknown sha).
function assess (registry, deps) {
  return registry.features.map(function (f) {
    const scoped = {
      read: deps.read,
      log: function (sha) { return deps.log(sha, f.paths) }
    }
    const lensOf = function (lens) {
      return f.children.filter(function (c) { return c.lens === lens }).map(function (c) {
        return Object.assign(childStatus(c, scoped), { lens: lens })
      })
    }
    const thing = lensOf('thing')
    const way = lensOf('way')
    const thingLens = Object.assign(lensStatus(thing, []), { children: thing })
    const wayLens = Object.assign(lensStatus(way, WAY_REQUIRED), { children: way })
    const all = thing.concat(way)
    return {
      slug: f.slug,
      title: f.title,
      thing: thingLens,
      way: wayLens,
      ready: thingLens.status === 'clear' && wayLens.status === 'clear',
      todo: toDo(all),
      notBlocking: all.reduce(function (list, c) {
        return list.concat(c.items.filter(function (i) { return !i.blocking }))
      }, []),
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

// Commits to the paths since sha, newest first. null without git (Heroku) or an unknown sha.
function gitLog (sha, paths) {
  try {
    const out = execFileSync('git', ['log', '--format=%h%x09%cs%x09%s', sha + '..HEAD', '--'].concat(paths),
      { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    return out ? out.split('\n').map(function (line) {
      const p = line.split('\t')
      return { sha: p[0], date: p[1], subject: p.slice(2).join('\t') }
    }) : []
  } catch (e) { return null }
}

function findAssessments () {
  return assess(JSON.parse(fs.readFileSync(REGISTRY, 'utf8')), { read: readFile, log: gitLog })
}

module.exports = { assess, findAssessments, REGISTRY }
