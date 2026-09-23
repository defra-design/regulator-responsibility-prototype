#!/usr/bin/env node
/*
 * capture.js — run a flow file against the live service using the saved session.
 *
 *   node .claude/skills/live-service-screens/capture.js flows/rwd-dev9-regulators.js
 *   node .claude/skills/live-service-screens/capture.js flows/rwd-dev9-regulators.js --only 03-applications,05-packaging-data-submissions
 *   node .claude/skills/live-service-screens/capture.js flows/rwd-dev9-regulators.js --fresh   # wipe the output folder first
 *
 * A flow file exports { flows: { '<folder>': { label, run: async (s) => {...} } } }.
 * `s` is the session from lib.js (go, shot, clearFilters, applyFilter, clickRow, ...).
 * Output goes to LIVE_OUT_DIR (default ~/Desktop/<host>-screens) with a manifest.json;
 * run build-index.js afterwards.
 */
const fs = require('fs')
const path = require('path')
const { open, OUT, MANIFEST, loadManifest } = require('./lib')

const args = process.argv.slice(2)
const flowFile = args.find(function (a) { return !a.startsWith('--') })
if (!flowFile) { console.error('Usage: node capture.js <flow-file> [--only a,b] [--fresh]'); process.exit(1) }
const only = (function () { const i = args.indexOf('--only'); return i > -1 ? args[i + 1].split(',') : null })()
const fresh = args.includes('--fresh')
const spec = require(path.resolve(flowFile))

;(async () => {
  if (fresh && fs.existsSync(OUT)) fs.rmSync(OUT, { recursive: true, force: true })
  fs.mkdirSync(OUT, { recursive: true })
  if (only) { // drop earlier captures for the folders being re-run so numbering restarts
    const keep = loadManifest().filter(function (m) { return !only.includes(m.flow) })
    fs.writeFileSync(MANIFEST, JSON.stringify(keep, null, 1))
    for (const f of only) fs.rmSync(path.join(OUT, f), { recursive: true, force: true })
  }
  const s = await open() // validates the session first, so a missing/expired one fails before anything is written
  if (spec.before) await spec.before({ OUT: OUT })
  const failed = []
  for (const key of Object.keys(spec.flows)) {
    if (only && !only.includes(key)) continue
    console.log('\n' + key + ' — ' + spec.flows[key].label)
    try { await spec.flows[key].run(s, key) } catch (e) { failed.push(key + ': ' + e.message.split('\n')[0]); console.error('  ✗ ' + e.message.split('\n')[0]) }
  }
  await s.close()
  console.log('\n' + loadManifest().length + ' screens in ' + OUT)
  if (failed.length) { console.log('Flows with errors:'); failed.forEach(function (f) { console.log('  ✗ ' + f) }); process.exitCode = 2 }
})().catch(function (e) { console.error(e.message); process.exit(1) })
