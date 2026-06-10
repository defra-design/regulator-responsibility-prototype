#!/usr/bin/env node

/**
 * Promote a v3 feature into the live v3/main source-of-truth tier.
 *
 * Copies a feature's consolidated working folder into v3/main/<feature>/
 * as a self-contained snapshot, rewrites the mechanical bits (layout +
 * in-feature include/render paths), and flags anything that still reaches
 * outside the live tier so you can resolve it by hand.
 *
 * It deliberately does NOT auto-port route logic or auto-inline shared
 * includes — those need a human eye. It scaffolds and warns instead.
 *
 * Usage:
 *   node scripts/promote-to-main.js <feature> [--from <source-folder>] [--force]
 *
 * Examples:
 *   # complex feature: promote its consolidated working folder
 *   node scripts/promote-to-main.js certificates-of-compliance --from working
 *
 *   # flat feature: the feature folder itself is the working version
 *   node scripts/promote-to-main.js org-single-view --from .
 *
 *   --force  overwrite an existing v3/main/<feature>/ (default: refuse)
 */

const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')

// ── args ──────────────────────────────────────────────

const argv = process.argv.slice(2)
const feature = argv.find(a => !a.startsWith('--'))
const fromIdx = argv.indexOf('--from')
const source = fromIdx !== -1 ? argv[fromIdx + 1] : 'working'
const force = argv.includes('--force')

if (!feature) {
  console.error('Usage: node scripts/promote-to-main.js <feature> [--from <source-folder>] [--force]')
  process.exit(1)
}

const srcViews = source === '.'
  ? path.join(ROOT, 'app', 'views', 'v3', feature)
  : path.join(ROOT, 'app', 'views', 'v3', feature, source)
const destViews = path.join(ROOT, 'app', 'views', 'v3', 'main', feature)
const destRoute = path.join(ROOT, 'app', 'routes', 'v3', 'main', feature + '.js')

if (!fs.existsSync(srcViews)) {
  console.error(`Source views folder not found: ${path.relative(ROOT, srcViews)}`)
  process.exit(1)
}
if (fs.existsSync(destViews) && !force) {
  console.error(`Destination already exists: ${path.relative(ROOT, destViews)}`)
  console.error('Re-run with --force to overwrite (this discards manual edits in the live copy).')
  process.exit(1)
}

// ── copy views ────────────────────────────────────────

// When source is the feature root, skip exploration sub-folders and the
// working folder itself — only the flat feature pages/includes belong.
const SKIP_DIRS = new Set(['working', 'snapshots'])

function copyDir (src, dest, isRoot) {
  fs.mkdirSync(dest, { recursive: true })
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (isRoot && entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue
    const s = path.join(src, entry.name)
    const d = path.join(dest, entry.name)
    if (entry.isDirectory()) {
      // At the feature root, only copy the includes/ subtree; other
      // directories are sibling explorations, not part of this feature.
      if (isRoot && source === '.' && entry.name !== 'includes') continue
      copyDir(s, d, false)
    } else {
      fs.copyFileSync(s, d)
    }
  }
}

copyDir(srcViews, destViews, true)

// ── rewrite copied templates ──────────────────────────

const srcPathFragment = source === '.'
  ? `v3/${feature}/`
  : `v3/${feature}/${source}/`
const destPathFragment = `v3/main/${feature}/`

const warnings = []
const njkFiles = []

function collectNjk (dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) collectNjk(full)
    else if (entry.name.endsWith('.njk')) njkFiles.push(full)
  }
}
collectNjk(destViews)

for (const file of njkFiles) {
  let src = fs.readFileSync(file, 'utf8')
  const relFile = path.relative(ROOT, file)

  // Repoint the dedicated layout.
  src = src.replace(/layouts\/v3\.njk/g, 'layouts/v3-main.njk')

  // Repoint in-feature absolute include/render paths into the live tree.
  src = src.split(srcPathFragment).join(destPathFragment)

  fs.writeFileSync(file, src)

  // Flag anything that still escapes the live tier — needs manual work.
  if (/\bversion\s*~/.test(src)) {
    warnings.push(`${relFile}: uses \`version ~ "..."\` — copy that shared include into v3/main/${feature}/includes/ and repoint it.`)
  }
  const sharedRefs = src.match(/\{%\s*(?:include|import|from|extends)\s+["'](v3\/(?!main\/)[^"']+)["']/g)
  if (sharedRefs) {
    for (const ref of sharedRefs) {
      warnings.push(`${relFile}: references ${ref.replace(/\{%\s*\w+\s+/, '').trim()} — copy it into the live tree and repoint.`)
    }
  }
}

// ── scaffold the route module ─────────────────────────

let routeCreated = false
if (!fs.existsSync(destRoute)) {
  const srcRoute = path.join(ROOT, 'app', 'routes', 'v3', feature + '.js')
  const srcRouteHint = fs.existsSync(srcRoute)
    ? path.relative(ROOT, srcRoute)
    : '(no matching feature route file found — locate the source routes manually)'

  const fnName = 'registerLive' + feature
    .split(/[^a-z0-9]/i)
    .map(s => s.charAt(0).toUpperCase() + s.slice(1))
    .join('') + 'Routes'

  const stub = `// ============================================
// LIVE ROUTES — ${feature}
// ============================================
// Self-contained route module for the live tier, mounted at /v3/main.
// Port the needed handlers from the feature's working routes:
//   ${srcRouteHint}
//
// Rules:
// - Only res.render('v3/main/${feature}/<page>').
// - Use live URL paths under /v3/main (this router is mounted there).
// - Shared lib/, data/, utils/ may be required; do NOT reference
//   exploration views/includes under v3/${feature}.
// ============================================

function ${fnName} (router) {
  // TODO: port handlers from the working route module above.
  // router.get('/${feature}/<page>', function (req, res) {
  //   res.render('v3/main/${feature}/<page>', { /* data */ })
  // })
}

module.exports = { ${fnName} }
`
  fs.writeFileSync(destRoute, stub)
  routeCreated = true
}

// ── report ────────────────────────────────────────────

console.log(`✓ Copied ${path.relative(ROOT, srcViews)} → ${path.relative(ROOT, destViews)}`)
console.log(`  Rewrote layout + in-feature paths in ${njkFiles.length} template(s).`)
if (routeCreated) {
  console.log(`✓ Scaffolded route stub: ${path.relative(ROOT, destRoute)}`)
} else {
  console.log(`• Route file already exists, left untouched: ${path.relative(ROOT, destRoute)}`)
}

if (warnings.length) {
  console.log(`\n⚠ ${warnings.length} reference(s) still reach outside the live tier — resolve by hand:`)
  for (const w of warnings) console.log('  • ' + w)
}

console.log('\nNext steps:')
console.log(`  1. Port the route handlers into ${path.relative(ROOT, destRoute)}.`)
console.log(`  2. Register it in app/routes/v3/main/index.js:`)
console.log(`       const { registerLive... } = require('./${feature}'); registerLive...(router)`)
console.log(`  3. Add the feature to liveFeatures in app/routes/v3/main/index.js.`)
console.log(`  4. Resolve any warnings above (copy shared includes into the live tree).`)
console.log(`  5. Run: npm run check:main`)
console.log(`  6. Smoke-test /v3/main/${feature}/...`)
