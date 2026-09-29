#!/usr/bin/env node
/*
 * capture.js — run a flow file against a live service using the saved session.
 *
 *   node capture.js <flow-file>
 *   node capture.js <flow-file> --only 03-applications,05-reports
 *   node capture.js <flow-file> --fresh   # wipe the output folder first
 *
 * A flow file exports { title, intro, start, before?, flows } where
 *   start  is the service URL the session was created for (LIVE_SERVICE_URL overrides it),
 *   flows  is { '<folder>': { label, run: async (s, folder) => {...} } }.
 * `s` is the session from lib.js (go, shot, nav, clearFilters, applyFilter, clickRow, ...).
 * Output goes to LIVE_OUT_DIR (default ~/capture-a-site/<host>-screens) with a manifest.json;
 * run build-index.js afterwards.
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const { open, settings, loadManifest, projectRoot, assertOutsideRepo } = require('./lib')
// Written into every screens folder a capture makes; --fresh only wipes a folder that has it
const MARKER = '.capture-a-site'

const args = process.argv.slice(2)
const onlyAt = args.indexOf('--only')
const flowFile = args.find(function (a, i) { return !a.startsWith('--') && (onlyAt < 0 || i !== onlyAt + 1) })
if (!flowFile) { console.error('Usage: node capture.js <flow-file> [--only a,b] [--fresh]'); process.exit(1) }
if (onlyAt > -1 && (!args[onlyAt + 1] || args[onlyAt + 1].startsWith('--'))) { console.error('--only needs a comma-separated list of journey folders'); process.exit(1) }
const only = onlyAt > -1 ? args[onlyAt + 1].split(',') : null
const fresh = args.includes('--fresh')
const spec = require(path.resolve(flowFile))
// --only may name this flow file's journeys and nothing else, so it can never delete another folder
if (only) {
  const bad = only.filter(function (f) { return !/^[\w-]+$/.test(f) || !Object.prototype.hasOwnProperty.call(spec.flows, f) })
  if (bad.length) { console.error('--only names journeys this flow file does not have: ' + bad.join(', ')); process.exit(1) }
}
// --fresh wipes a folder, so only one that is a capture's own screens folder
function safeToWipe (dir) {
  const d = path.resolve(dir)
  if (!fs.existsSync(path.join(d, MARKER))) return false
  return [os.homedir(), process.cwd(), projectRoot(), '/'].every(function (keep) {
    const rel = path.relative(d, path.resolve(keep))
    return rel.startsWith('..') || path.isAbsolute(rel) // `keep` is not d or inside it
  })
}

;(async () => {
  const { OUT, ORIGIN } = settings(spec.start)
  // Screens can show real people's details: never inside the project, where they could be committed
  try { assertOutsideRepo(OUT, 'a screens folder') } catch (e) { console.error(e.message); process.exit(1) }
  const MANIFEST = path.join(OUT, 'manifest.json')
  const s = await open({ start: spec.start }) // validates the session BEFORE anything is deleted, so an expired one leaves earlier captures intact
  if (fresh && fs.existsSync(OUT)) {
    if (!safeToWipe(OUT)) { await s.close(); console.error('Refusing --fresh on ' + OUT + ': it has no ' + MARKER + ' file, so it may not be a capture\'s screens folder. Delete it yourself if it is.'); process.exit(1) }
    fs.rmSync(OUT, { recursive: true, force: true })
  }
  fs.mkdirSync(OUT, { recursive: true, mode: 0o700 })
  fs.chmodSync(OUT, 0o700) // screens can show real people's details: owner-only, even if the folder already existed
  fs.writeFileSync(path.join(OUT, MARKER), 'Screens folder made by capture-a-site. --fresh only wipes folders with this file.\n')
  if (only) { // drop earlier captures for the folders being re-run so numbering restarts
    const keep = loadManifest(OUT).filter(function (m) { return !only.includes(m.flow.split('/')[0]) })
    fs.writeFileSync(MANIFEST, JSON.stringify(keep, null, 1))
    for (const f of only) fs.rmSync(path.join(OUT, f), { recursive: true, force: true })
  }
  if (spec.before && (!only || only.includes(Object.keys(spec.flows)[0]))) await spec.before({ OUT: OUT, ORIGIN: ORIGIN })
  const failed = []
  for (const key of Object.keys(spec.flows)) {
    if (only && !only.includes(key)) continue
    console.log('\n' + key + ' — ' + spec.flows[key].label)
    try { await spec.flows[key].run(s, key) } catch (e) { failed.push(key + ': ' + e.message.split('\n')[0]); console.error('  ✗ ' + e.message.split('\n')[0]) }
  }
  await s.close()
  console.log('\n' + loadManifest(OUT).length + ' screens in ' + OUT)
  if (failed.length) { console.log('Flows with errors:'); failed.forEach(function (f) { console.log('  ✗ ' + f) }); process.exitCode = 2 }
})().catch(function (e) { console.error(e.message); process.exit(1) })
