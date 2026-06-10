#!/usr/bin/env node

/**
 * Isolation check for the live v3/main tier.
 *
 * Enforces the contract that v3/main is a self-contained source of truth:
 *  1. No template under app/views/v3/main/ may include/import/extend a
 *     path that resolves OUTSIDE v3/main/ (allowed exceptions: the
 *     dedicated layout layouts/v3-main.njk, the base layouts/main.html,
 *     and govuk/moj component macros from node_modules).
 *  2. No route under app/routes/v3/main/ may res.render() a path outside
 *     v3/main/.
 *  3. Nothing in the exploration tiers (app/views/v3 outside /main, and
 *     app/routes/v3 outside /main) may reference v3/main — promotion
 *     copies, it does not link back.
 *
 * Exit code 1 if any violation is found, so it can gate commits/CI.
 *
 * Usage:
 *   node scripts/check-main.js
 *   npm run check:main
 */

const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const VIEWS_MAIN = path.join(ROOT, 'app', 'views', 'v3', 'main')
const ROUTES_MAIN = path.join(ROOT, 'app', 'routes', 'v3', 'main')
const VIEWS_V3 = path.join(ROOT, 'app', 'views', 'v3')
const ROUTES_V3 = path.join(ROOT, 'app', 'routes', 'v3')

const violations = []

// ── helpers ───────────────────────────────────────────

function walk (dir, ext, filterFn) {
  const out = []
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...walk(full, ext, filterFn))
    } else if (entry.name.endsWith(ext) && (!filterFn || filterFn(full))) {
      out.push(full)
    }
  }
  return out
}

function rel (p) {
  return path.relative(ROOT, p)
}

// A reference target is "outside main" unless it stays within v3/main,
// or is an allowed shared chrome / component import.
function isAllowedFromMain (target) {
  const t = target.trim()
  if (!t) return true
  // Allowed shared chrome.
  if (t === 'layouts/v3-main.njk') return true
  if (t === 'layouts/main.html') return true
  // govuk/moj component macros (resolved from node_modules, not version dirs).
  if (t.startsWith('govuk/') || t.startsWith('govuk-prototype-kit/') || t.startsWith('moj/')) return true
  // Stays within the live tier.
  if (t.startsWith('v3/main/')) return true
  // Relative includes that don't climb out of the file's own main subtree
  // are validated separately (resolved against the file dir).
  return false
}

// ── check 1 + 2: nothing in main escapes main ─────────

const NJK_REF = /\{%\s*(?:include|import|from|extends)\s+["']([^"']+)["']/g
const RENDER_REF = /res\.render\(\s*["']([^"']+)["']/g

function checkMainTemplates () {
  for (const file of walk(VIEWS_MAIN, '.njk')) {
    const src = fs.readFileSync(file, 'utf8')
    let m
    while ((m = NJK_REF.exec(src)) !== null) {
      const target = m[1]
      // Resolve relative targets against the file's directory.
      if (target.startsWith('.')) {
        const resolved = path.resolve(path.dirname(file), target)
        if (!resolved.startsWith(VIEWS_MAIN + path.sep)) {
          violations.push(`${rel(file)} → "${target}" resolves outside v3/main/`)
        }
        continue
      }
      if (!isAllowedFromMain(target)) {
        violations.push(`${rel(file)} → references "${target}" (outside v3/main/)`)
      }
    }
    // Catch dynamic `version ~ "/..."` includes — these always point at the
    // shared v3 tree, never allowed in main.
    if (/\bversion\s*~/.test(src)) {
      violations.push(`${rel(file)} → uses dynamic \`version ~ "..."\` include (points outside v3/main/)`)
    }
  }
}

function checkMainRoutes () {
  for (const file of walk(ROUTES_MAIN, '.js')) {
    const src = fs.readFileSync(file, 'utf8')
    let m
    while ((m = RENDER_REF.exec(src)) !== null) {
      const target = m[1]
      if (!target.startsWith('v3/main/')) {
        violations.push(`${rel(file)} → res.render("${target}") is not under v3/main/`)
      }
    }
  }
}

// ── check 3: nothing outside main references main ─────

function checkNoInboundRefs () {
  const viewFiles = walk(VIEWS_V3, '.njk', f => !f.startsWith(VIEWS_MAIN + path.sep))
  const routeFiles = walk(ROUTES_V3, '.js', f => !f.startsWith(ROUTES_MAIN + path.sep))
  for (const file of [...viewFiles, ...routeFiles]) {
    const src = fs.readFileSync(file, 'utf8')
    const lines = src.split('\n')
    lines.forEach((line, i) => {
      if (line.includes('v3/main')) {
        violations.push(`${rel(file)}:${i + 1} → references v3/main (exploration must not link to live)`)
      }
    })
  }
}

// ── run ───────────────────────────────────────────────

checkMainTemplates()
checkMainRoutes()
checkNoInboundRefs()

if (violations.length === 0) {
  console.log('✓ v3/main isolation check passed — the live tier is self-contained.')
  process.exit(0)
}

console.error(`✗ v3/main isolation check found ${violations.length} issue(s):\n`)
for (const v of violations) {
  console.error('  • ' + v)
}
console.error('\nFix: copy the referenced template/include into the feature\'s own')
console.error('v3/main/<feature>/ folder, or repoint the reference within v3/main/.')
process.exit(1)
