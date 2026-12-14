#!/usr/bin/env node

/**
 * Route discovery script for GOV.UK Prototype Kit
 *
 * Analyses route files in app/routes/{version}/ to extract:
 * - Route methods and paths
 * - Redirect targets
 * - Session keys used
 * - Query parameters
 *
 * Outputs a route graph and suggests journey skeletons.
 *
 * Usage:
 *   node scripts/discover-routes.js [version]
 *
 * Examples:
 *   node scripts/discover-routes.js v2
 *   node scripts/discover-routes.js        # Defaults to v2
 */

const fs = require('fs')
const path = require('path')

const version = process.argv[2] || 'v2'
const routesDir = path.join(__dirname, '..', 'app', 'routes', version)
const dataDir = path.join(__dirname, '..', 'app', 'data')

// ── Route extraction ──────────────────────────────────

function discoverRoutes () {
  if (!fs.existsSync(routesDir)) {
    console.error(`Route directory not found: ${routesDir}`)
    process.exit(1)
  }

  const files = fs.readdirSync(routesDir).filter(f => f.endsWith('.js'))
  const routes = []
  const redirects = []
  const sessionKeys = new Set()

  for (const file of files) {
    const filePath = path.join(routesDir, file)
    const content = fs.readFileSync(filePath, 'utf8')

    // Extract route definitions: router.get/post/use('path', ...)
    const routePattern = /router\.(get|post)\s*\(\s*['"`]([^'"`]+)['"`]/g
    let match
    while ((match = routePattern.exec(content)) !== null) {
      routes.push({
        method: match[1].toUpperCase(),
        path: `/${version}${match[2]}`,
        file: file,
        line: content.substring(0, match.index).split('\n').length
      })
    }

    // Extract redirects: res.redirect('path')
    const redirectPattern = /res\.redirect\s*\(\s*['"`]([^'"`]+)['"`]/g
    while ((match = redirectPattern.exec(content)) !== null) {
      // Find which route this redirect belongs to
      const beforeRedirect = content.substring(0, match.index)
      const routeMatches = [...beforeRedirect.matchAll(/router\.(get|post)\s*\(\s*['"`]([^'"`]+)['"`]/g)]
      const parentRoute = routeMatches.length > 0 ? routeMatches[routeMatches.length - 1] : null

      redirects.push({
        from: parentRoute ? `${parentRoute[1].toUpperCase()} /${version}${parentRoute[2]}` : 'unknown',
        to: match[1],
        file: file
      })
    }

    // Extract session keys: req.session.data['key'] or req.session.data["key"]
    const sessionPattern = /req\.session\.data\[['"`]([^'"`]+)['"`]\]/g
    while ((match = sessionPattern.exec(content)) !== null) {
      sessionKeys.add(match[1])
    }
  }

  return { routes, redirects, sessionKeys: [...sessionKeys].sort() }
}

// ── Data extraction ───────────────────────────────────

function discoverData () {
  const submissionsPath = path.join(dataDir, 'submissions.json')
  if (!fs.existsSync(submissionsPath)) {
    return { orgIds: [], refNumbers: [] }
  }

  const file = JSON.parse(fs.readFileSync(submissionsPath, 'utf8'))
  // Stored in the production shape: { _productionShape, submissions }.
  const submissions = Array.isArray(file) ? file : file.submissions || []
  const orgIds = [...new Set(submissions.map(s => s.orgId).filter(Boolean))]
  const refNumbers = [...new Set(submissions.map(s => s.refNumber).filter(Boolean))]

  // Group by type for journey suggestions
  const byType = {}
  for (const s of submissions) {
    const typeKey = (s.type || []).join(',') || 'unknown'
    if (!byType[typeKey]) byType[typeKey] = []
    if (byType[typeKey].length < 3) {
      byType[typeKey].push({ orgId: s.orgId, orgName: s.orgName, refNumber: s.refNumber })
    }
  }

  return { orgIds: orgIds.slice(0, 20), refNumbers: refNumbers.slice(0, 20), byType }
}

// ── Journey suggestions ───────────────────────────────

function suggestJourneys (routes, redirects) {
  const suggestions = []

  // Check for role-select entry point
  const hasRoleSelect = routes.some(r => r.path.includes('role-select'))
  const hasDashboard = routes.some(r => r.path.includes('dashboard'))
  const hasManagement = routes.some(r => r.path.includes('management') && !r.path.includes('/'))
  const hasApprove = routes.some(r => r.path.includes('approve'))
  const hasReject = routes.some(r => r.path.includes('reject'))
  const hasQuery = routes.some(r => r.path.includes('query'))
  const hasAllocate = routes.some(r => r.path.includes('allocate'))
  const hasDistribute = routes.some(r => r.path.includes('distribute'))

  if (hasRoleSelect && hasDashboard) {
    suggestions.push({
      name: 'Caseworker dashboard',
      steps: [
        'goto /v2/role-select',
        'select team radio',
        'select caseworker radio',
        'click Continue',
        'screenshot dashboard'
      ]
    })
  }

  if (hasRoleSelect && hasManagement) {
    suggestions.push({
      name: 'Team lead overview',
      steps: [
        'goto /v2/role-select',
        'select team radio',
        'select team-lead radio',
        'click Continue',
        'screenshot management overview'
      ]
    })
  }

  if (hasApprove) {
    suggestions.push({
      name: 'Approve flow',
      steps: [
        '(role select preamble)',
        'navigate to organisation',
        'click approve link',
        'screenshot approval banner'
      ]
    })
  }

  if (hasReject) {
    suggestions.push({
      name: 'Reject flow',
      steps: [
        '(role select preamble)',
        'navigate to organisation',
        'click reject link',
        'screenshot reject reason page',
        'fill rejection reason',
        'submit form',
        'screenshot rejection banner'
      ]
    })
  }

  if (hasQuery) {
    suggestions.push({
      name: 'Query flow',
      steps: [
        '(role select preamble)',
        'navigate to organisation',
        'click query link',
        'screenshot query page',
        'fill query message',
        'submit form',
        'screenshot query banner'
      ]
    })
  }

  if (hasDistribute) {
    suggestions.push({
      name: 'Auto-distribute flow',
      steps: [
        '(team lead role select)',
        'screenshot management overview',
        'click distribute',
        'screenshot review page',
        'click confirm',
        'screenshot success banner'
      ]
    })
  }

  if (hasAllocate) {
    suggestions.push({
      name: 'Manual allocation',
      steps: [
        '(team lead role select)',
        'click allocate on a task',
        'screenshot allocation page',
        'select team member',
        'submit form',
        'screenshot success banner'
      ]
    })
  }

  return suggestions
}

// ── Output ────────────────────────────────────────────

function main () {
  console.log(`\nRoute discovery for ${version}`)
  console.log('='.repeat(50))

  const { routes, redirects, sessionKeys } = discoverRoutes()

  console.log(`\nDiscovered ${routes.length} routes across ${new Set(routes.map(r => r.file)).size} files:\n`)

  // Group by file
  const byFile = {}
  for (const r of routes) {
    if (!byFile[r.file]) byFile[r.file] = []
    byFile[r.file].push(r)
  }

  for (const [file, fileRoutes] of Object.entries(byFile)) {
    console.log(`  ${file}:`)
    for (const r of fileRoutes) {
      console.log(`    ${r.method.padEnd(5)} ${r.path}`)
    }
    console.log()
  }

  console.log(`\nRedirect chains (${redirects.length} total):\n`)
  for (const r of redirects) {
    console.log(`  ${r.from} → ${r.to}`)
  }

  console.log(`\nSession keys used (${sessionKeys.length}):\n`)
  for (const key of sessionKeys) {
    console.log(`  ${key}`)
  }

  // Data discovery
  const data = discoverData()
  console.log(`\nSample orgIds (${data.orgIds.length} shown):`)
  for (const id of data.orgIds.slice(0, 10)) {
    console.log(`  ${id}`)
  }

  console.log(`\nSample refNumbers (${data.refNumbers.length} shown):`)
  for (const ref of data.refNumbers.slice(0, 10)) {
    console.log(`  ${ref}`)
  }

  if (data.byType) {
    console.log('\nSubmissions by type:')
    for (const [type, samples] of Object.entries(data.byType)) {
      console.log(`  ${type}:`)
      for (const s of samples) {
        console.log(`    ${s.orgId} - ${s.orgName} (${s.refNumber})`)
      }
    }
  }

  // Journey suggestions
  const suggestions = suggestJourneys(routes, redirects)
  console.log(`\nSuggested journeys (${suggestions.length}):\n`)
  for (const s of suggestions) {
    console.log(`  ${s.name}:`)
    for (const step of s.steps) {
      console.log(`    - ${step}`)
    }
    console.log()
  }
}

main()
