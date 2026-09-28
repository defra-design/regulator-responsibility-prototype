#!/usr/bin/env node
/*
 * refresh-flow.js — re-capture a userflow's screens against the LIVE prototype,
 * report whether any page's UI changed since the diagram was last built, and
 * rebuild the diagram when it did.
 *
 * How change is detected: build-flow-diagram.js embeds a per-page content
 * fingerprint (id + signature + dimensions) into the built .html. This script
 * re-captures the flow, then compares the fresh signatures against that
 * embedded baseline. Signatures come from capture-flow.js with dynamic dates
 * and times masked, so a page only reads as "changed" when its real content or
 * layout moved — not because a cancellation is stamped with today's date.
 *
 * Usage:
 *   node refresh-flow.js <flow>            re-capture, rebuild only if changed
 *   node refresh-flow.js <flow> --check    report only, never write (exit 1 if changed)
 *   node refresh-flow.js <flow> --force    always rebuild
 *   node refresh-flow.js --all [--check]   every flow under the "out" setting's folder
 *
 * <flow> is a .flow.json path, a built .html path, or a flow slug.
 * Requires the dev server running (npm run dev).
 */
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execFileSync } = require('child_process')

const SKILL = __dirname
const project = require('./project')
const repoRoot = project.root
const CAPTURE = path.join(SKILL, 'capture-flow.js')
const BUILD = path.join(SKILL, 'build-flow-diagram.js')

const args = process.argv.slice(2)
const check = args.includes('--check')
const force = args.includes('--force')
const all = args.includes('--all')
const refs = args.filter(function (a) { return a.charAt(0) !== '-' })

function findFlowManifests () {
  const out = []
  ;(function walk (dir) {
    let entries
    try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch (e) { return }
    for (const e of entries) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name.charAt(0) !== '.') walk(p) }
      else if (e.name.endsWith('.flow.json')) out.push(p)
    }
  })(project.flowsDir())
  return out
}

function resolveManifest (ref) {
  if (ref.endsWith('.flow.json')) return path.resolve(ref)
  if (ref.endsWith('.html')) {
    const m = path.resolve(ref).replace(/\.html$/, '.flow.json')
    if (fs.existsSync(m)) return m
    throw new Error('no .flow.json beside ' + ref)
  }
  const hit = findFlowManifests().find(function (p) { return path.basename(p) === ref + '.flow.json' })
  if (hit) return hit
  throw new Error('no flow found for "' + ref + '"')
}

let manifests
if (all) manifests = findFlowManifests()
else if (refs.length) manifests = refs.map(resolveManifest)
else {
  console.error('Usage: node refresh-flow.js <flow.json|.html|slug|--all> [--check] [--force]')
  process.exit(1)
}

// Pull the fingerprint the diagram was last built with out of the .html.
function readBaseline (htmlPath) {
  if (!fs.existsSync(htmlPath)) return null
  const html = fs.readFileSync(htmlPath, 'utf8')
  const m = html.match(/<script type="application\/json" id="flow-fingerprint">([\s\S]*?)<\/script>/)
  if (!m) return null
  try { return JSON.parse(m[1].replace(/\\u003c/g, '<')) } catch (e) { return null }
}

function fingerprintOf (capture) {
  const scenarios = capture.views
    ? capture.views.reduce(function (a, v) { return a.concat(v.scenarios) }, [])
    : capture.scenarios
  return scenarios.reduce(function (acc, sc, si) {
    (sc.steps || []).forEach(function (st, i) {
      acc.push({ s: si + 1, i: i + 1, id: st.id, sig: st.contentSig || null, h: st.pageH || null, w: st.pageW || null })
    })
    return acc
  }, [])
}

function keyOf (f) { return f.s + '-' + f.i + '-' + f.id }

function compare (baseline, fresh) {
  const baseMap = {}
  ;(baseline || []).forEach(function (f) { baseMap[keyOf(f)] = f })
  const seen = {}
  const rows = fresh.map(function (f) {
    seen[keyOf(f)] = true
    const b = baseMap[keyOf(f)]
    let status
    if (!baseline) status = 'nobase'
    else if (!b) status = 'NEW'
    else if (b.sig !== f.sig) status = 'CHANGED'
    else if (b.h !== f.h || b.w !== f.w) status = 'resized'
    else status = 'same'
    return { key: keyOf(f), status: status, from: b, to: f }
  })
  ;(baseline || []).forEach(function (f) {
    if (!seen[keyOf(f)]) rows.push({ key: keyOf(f), status: 'GONE', from: f, to: null })
  })
  return rows
}

let anyChanged = false
for (const manifestPath of manifests) {
  const flow = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  const htmlPath = manifestPath.replace(/\.flow\.json$/, '.html')
  console.log('\n=== ' + (flow.title || path.basename(manifestPath)) + ' ===')

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flowrefresh-'))
  try {
    // Re-capture against the live prototype. capture exits 2 on warnings —
    // those are worth surfacing (a broken selector often means the UI moved),
    // but the flow-capture.json is still written, so keep going.
    try {
      execFileSync('node', [CAPTURE, manifestPath, tmp], { cwd: repoRoot, stdio: 'inherit' })
    } catch (e) {
      if (e.status !== 2) { console.error('  capture failed — is the dev server running?'); process.exitCode = 1; continue }
    }

    const capturePath = path.join(tmp, 'flow-capture.json')
    if (!fs.existsSync(capturePath)) { console.error('  no capture produced — skipping'); process.exitCode = 1; continue }
    const freshFp = fingerprintOf(JSON.parse(fs.readFileSync(capturePath, 'utf8')))
    const baseline = readBaseline(htmlPath)
    const rows = compare(baseline, freshFp)
    const changed = rows.filter(function (r) { return r.status === 'CHANGED' || r.status === 'NEW' || r.status === 'GONE' })
    const resized = rows.filter(function (r) { return r.status === 'resized' })

    if (!baseline) console.log('  No embedded baseline (older build) — treating as a full refresh.')
    rows.forEach(function (r) {
      if (r.status === 'same' || r.status === 'nobase') return
      const detail = r.status === 'resized' ? ' (' + (r.from && r.from.h) + ' → ' + (r.to && r.to.h) + ' px tall)' : ''
      console.log('  ' + r.status.padEnd(8) + ' ' + r.key + detail)
    })
    console.log('  ' + rows.filter(function (r) { return r.status === 'same' }).length + ' unchanged, ' +
      changed.length + ' changed, ' + resized.length + ' resized only')

    if (check) {
      if (changed.length) anyChanged = true
      console.log('  --check: ' + (changed.length
        ? changed.length + ' page(s) changed — run without --check to update the screenshots.'
        : 'screenshots are up to date.'))
    } else if (force || !baseline || changed.length) {
      execFileSync('node', [BUILD, capturePath, htmlPath], { cwd: repoRoot, stdio: 'inherit' })
      console.log('  Updated ' + path.relative(repoRoot, htmlPath))
      anyChanged = anyChanged || !!changed.length
    } else {
      console.log('  Up to date — screenshots unchanged, diagram left as is.')
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

if (check && anyChanged) process.exitCode = 1
