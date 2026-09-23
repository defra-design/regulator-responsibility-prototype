#!/usr/bin/env node
/*
 * capture.js — run a flow file against a live service using the saved session.
 *
 *   node .claude/skills/capture-a-site/capture.js <flow-file>
 *   node .claude/skills/capture-a-site/capture.js <flow-file> --only 03-applications,05-packaging-data-submissions
 *   node .claude/skills/capture-a-site/capture.js <flow-file> --fresh   # wipe the output folder first
 *   node .claude/skills/capture-a-site/capture.js <flow-file> --change-data   # press the final confirms (changes data on the site)
 *
 * A flow file exports { title, intro, start, before?, flows } where
 *   start  is the service URL the session was created for (LIVE_SERVICE_URL overrides it),
 *   flows  is { '<folder>': { label, run: async (s, folder) => {...} } }.
 * `s` is the session from lib.js (go, shot, nav, clearFilters, applyFilter, clickRow, commit, ...).
 * Without --change-data, s.commit() stops before every final confirm and nothing on the site changes.
 * Output goes to LIVE_OUT_DIR (default ~/Desktop/<host>-screens) with a manifest.json;
 * run build-index.js afterwards.
 */
const fs = require('fs')
const path = require('path')
const { open, settings, loadManifest } = require('./lib')

const args = process.argv.slice(2)
const flowFile = args.find(function (a) { return !a.startsWith('--') })
if (!flowFile) { console.error('Usage: node capture.js <flow-file> [--only a,b] [--fresh] [--change-data]'); process.exit(1) }
const only = (function () { const i = args.indexOf('--only'); return i > -1 ? args[i + 1].split(',') : null })()
const fresh = args.includes('--fresh')
const changeData = args.includes('--change-data')
const spec = require(path.resolve(flowFile))

;(async () => {
  const { OUT, ORIGIN } = settings(spec.start)
  const MANIFEST = path.join(OUT, 'manifest.json')
  if (fresh && fs.existsSync(OUT)) fs.rmSync(OUT, { recursive: true, force: true })
  fs.mkdirSync(OUT, { recursive: true })
  if (only) { // drop earlier captures for the folders being re-run so numbering restarts
    const keep = loadManifest(OUT).filter(function (m) { return !only.includes(m.flow.split('/')[0]) })
    fs.writeFileSync(MANIFEST, JSON.stringify(keep, null, 1))
    for (const f of only) fs.rmSync(path.join(OUT, f), { recursive: true, force: true })
  }
  console.log(changeData ? '⚠ CHANGE-DATA MODE: final confirms WILL be pressed and records on the site will change.' : 'Stop mode: every branch stops before its final confirm; nothing on the site changes.')
  const s = await open({ start: spec.start, changeData: changeData }) // validates the session first, so a missing/expired one fails before anything is written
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
