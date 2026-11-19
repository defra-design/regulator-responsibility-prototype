// Feature assessments: where each feature is up to before it goes to build.
//
// One registry (app/docs/_assessments.json) lists each feature, its prototype
// paths and its child assessment docs. Statuses and the verdict are worked out on each request, never typed into a doc. Served at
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

// Same groups as scripts/build-side-by-side.js TO_RESOLVE (block) and Later
// (listed, never blocks); pair flags split the same way.
const TO_RESOLVE = ['gap', 'change', 'question', 'dropped']
const LATER = ['later']
const OPEN_FLAGS = ['missing', 'change', 'question']
const LATER_FLAGS = ['explore', 'future']
const WAY_REQUIRED = ['scenarios', 'accessibility']
// Pills, label and tag colour, copied from the child pages so both say the same:
// scripts/build-side-by-side.js FLAG and GROUP, build-scenarios-doc.js SEVERITY and RESULTS.
const FLAG = { meets: ['Meets', 'green'], missing: ['Missing', 'red'], change: ['Needs changing', 'orange'], explore: ['Design exploration', 'blue'], question: ['Open question', 'purple'], future: ['Future release', 'grey'] }
const FINDING = { gap: FLAG.missing, change: FLAG.change, question: FLAG.question, dropped: ['Left out on purpose: confirm', 'grey'] }
const SEVERITY = { high: ['High', 'red'], medium: ['Medium', 'orange'], low: ['Low', 'grey'] }
const pill = function (p) { return { label: p[0], colour: p[1] } }
// What to run when a feature has no child of a type.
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
      return { id: s.id, title: s.situation, detail: s.gap.gap, decide: s.gap.question || s.gap.suggestedFix, pill: pill(SEVERITY[s.gap.severity] || SEVERITY.low), blocking: s.gap.severity === 'high', anchor: s.id }
    })
  }
  if (child.type === 'register') {
    const model = JSON.parse(dataText)
    if (model.findings) {
      return model.findings.filter(function (f) { return !f.resolution && TO_RESOLVE.concat(LATER).indexOf(f.group) !== -1 }).map(function (f) {
        const blocking = TO_RESOLVE.indexOf(f.group) !== -1
        return { id: f.id, title: f.title, detail: f.detail, decide: f.decide, pill: pill(blocking ? FINDING[f.group] : ['Later', 'grey']), blocking: blocking, anchor: String(f.id).toLowerCase() }
      })
    }
    const out = []
    ;(model.sections || []).forEach(function (s) {
      (s.pairs || []).forEach(function (p) {
        (p.flags || []).filter(function (f) { return OPEN_FLAGS.concat(LATER_FLAGS).indexOf(f.type) !== -1 }).forEach(function (f) {
          out.push({ id: p.id, title: s.title + ': ' + p.title, detail: f.text, pill: pill(FLAG[f.type]), blocking: OPEN_FLAGS.indexOf(f.type) !== -1, anchor: s.id + '--' + p.id })
        })
      })
    })
    return out
  }
  if (child.type === 'states') return []
  return (child.items || []).map(function (i) {
    return Object.assign({ blocking: true }, i, { pill: i.pill ? { label: i.pill.label, colour: i.pill.colour } : { label: 'Not met', colour: 'red' } })
  })
}

// What passes, as a count under the child's own pill, so the parent never
// repeats the child's list. Hand-written children give theirs in `passes`.
function passesOf (child, dataText) {
  if (child.type === 'scenarios') {
    return { label: 'Works', colour: 'green', count: JSON.parse(dataText).scenarios.filter(function (s) { return s.result === 'pass' }).length }
  }
  if (child.type === 'register') {
    const model = JSON.parse(dataText)
    let n = 0
    if (model.findings) n = model.findings.filter(function (f) { return f.group === 'meets' }).length
    else (model.sections || []).forEach(function (s) { (s.pairs || []).forEach(function (p) { (p.flags || []).forEach(function (f) { if (f.type === 'meets') n++ }) }) })
    return { label: 'Meets', colour: 'green', count: n }
  }
  return child.passes ? { label: child.passes.label, colour: child.passes.colour, count: child.passes.count } : null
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
    items: [],
    passes: null
  }
  if (docText === null || dataText === null) return Object.assign(out, { status: 'missing', open: 0, changed: null, changes: null })
  out.items = itemsOf(child, dataText).map(function (i) {
    return Object.assign(i, { href: out.href + '#' + (i.anchor || out.hash), source: out.title })
  })
  out.passes = passesOf(child, dataText)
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
    const missingOf = function (lens, children) {
      return MISSING.filter(function (m) {
        return m.lens === lens && !children.some(function (c) { return lens === 'thing' || c.type === m.type })
      }).map(function (m) { return m.key })
    }
    const thingLens = Object.assign(lensStatus(thing, []), { children: thing, missing: missingOf('thing', thing) })
    const wayLens = Object.assign(lensStatus(way, WAY_REQUIRED), { children: way, missing: missingOf('way', way) })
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
