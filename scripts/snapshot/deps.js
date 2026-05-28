/*
 * Nunjucks dependency tracer.
 *
 * Problem: a changed .njk rarely maps 1:1 to a page. Shared includes
 * (e.g. includes/submissions-tabs.njk) feed many pages; a layout
 * (layouts/v3.njk) feeds every page of its version. So when a file
 * changes we must find every *page* that renders it, directly or
 * transitively, and snapshot those.
 *
 * Approach: scan every template under app/views, parse its
 * {% extends %} / {% include %} / {% import %} / {% from %} references,
 * resolve them to files on disk, and build a reverse graph
 *   (dependency file) -> (files that depend on it).
 * affectedFiles(changedFile) walks that graph upward and returns the
 * changed file plus every transitive dependent.
 *
 * Reference resolution handles the version-templated forms this project
 * uses, e.g.
 *   {% extends "layouts/" + version + ".njk" %}
 *   {% include version ~ "/includes/footer.njk" %}
 *   {% from "../" ~ version ~ "/includes/changelog-modal.njk" import ... %}
 * by substituting `version` with the file's own version (its first path
 * segment under app/views, or the filename for layouts/<v>.njk) and
 * concatenating the string literals.
 */

const fs = require('fs')
const path = require('path')

const REPO_ROOT = path.resolve(__dirname, '..', '..')
const VIEWS_ROOT = path.join(REPO_ROOT, 'app', 'views')

const TEMPLATE_TAG_RE = /\{%-?\s*(extends|include|import|from)\s+([\s\S]*?)\s*%\}/g

// Derive the `version` value a template renders under.
//   app/views/v3/foo/bar.njk        -> "v3"
//   app/views/layouts/v3.njk        -> "v3"
//   app/views/layouts/main.html     -> null (shared base, no version)
function versionForFile (file) {
  const rel = path.relative(VIEWS_ROOT, file).replace(/\\/g, '/')
  const parts = rel.split('/')
  if (parts[0] === 'layouts') {
    const stem = parts[1] ? parts[1].replace(/\.(njk|html)$/, '') : ''
    return /^(baseline|v\d+|m\d+)$/.test(stem) ? stem : null
  }
  return parts[0] || null
}

// Pull the leading reference expression out of a tag body, dropping any
// trailing `import x`, `as x`, or `with ...` clause.
function referenceExpression (body) {
  let expr = body
  const importIdx = expr.search(/\bimport\b/)
  if (importIdx !== -1) expr = expr.slice(0, importIdx)
  const asIdx = expr.search(/\bas\b/)
  if (asIdx !== -1) expr = expr.slice(0, asIdx)
  return expr.trim()
}

// Resolve a reference expression to an absolute file path, or null.
function resolveReference (expr, fromFile, version) {
  let e = expr
  if (version) {
    e = e.replace(/\bversion\b/g, '"' + version + '"')
  }
  // Concatenate every quoted string literal in order.
  const literals = e.match(/"[^"]*"|'[^']*'/g)
  if (!literals || literals.length === 0) return null
  let rel = literals.map(function (l) { return l.slice(1, -1) }).join('')
  if (!rel) return null

  const candidates = []
  if (rel.charAt(0) === '.') {
    candidates.push(path.resolve(path.dirname(fromFile), rel))
  }
  candidates.push(path.resolve(VIEWS_ROOT, rel))
  candidates.push(path.resolve(path.dirname(fromFile), rel))

  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c
  }
  return null
}

function collectTemplates (dir, out) {
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch (e) {
    return out
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'snapshots' || entry.name === 'node_modules') continue
      collectTemplates(full, out)
    } else if (/\.(njk|html)$/.test(entry.name)) {
      // Ignore dated snapshot captures, which are rendered HTML not sources.
      if (/--\d{4}-\d{2}-\d{2}\.html$/.test(entry.name)) continue
      out.push(full)
    }
  }
  return out
}

let _graph = null

// Build (and cache) the reverse dependency graph for one process run.
function buildGraph () {
  if (_graph) return _graph
  const files = collectTemplates(VIEWS_ROOT, [])
  const reverse = {} // dependency file -> Set(dependent files)

  for (const file of files) {
    let content
    try {
      content = fs.readFileSync(file, 'utf8')
    } catch (e) {
      continue
    }
    const version = versionForFile(file)
    let m
    TEMPLATE_TAG_RE.lastIndex = 0
    while ((m = TEMPLATE_TAG_RE.exec(content)) !== null) {
      const expr = referenceExpression(m[2])
      const dep = resolveReference(expr, file, version)
      if (!dep) continue
      if (!reverse[dep]) reverse[dep] = new Set()
      reverse[dep].add(file)
    }
  }

  _graph = { files: files, reverse: reverse }
  return _graph
}

// Every template that would re-render if `changedFile` changed: the file
// itself plus all transitive dependents.
function affectedFiles (changedFile) {
  const abs = path.resolve(changedFile)
  const graph = buildGraph()
  const seen = new Set([abs])
  const queue = [abs]
  while (queue.length) {
    const cur = queue.shift()
    const dependents = graph.reverse[cur]
    if (!dependents) continue
    for (const dep of dependents) {
      if (!seen.has(dep)) {
        seen.add(dep)
        queue.push(dep)
      }
    }
  }
  return [...seen]
}

module.exports = {
  affectedFiles: affectedFiles,
  buildGraph: buildGraph,
  versionForFile: versionForFile,
  resolveReference: resolveReference
}
