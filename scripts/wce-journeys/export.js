#!/usr/bin/env node
/*
 * export.js — build user-journey files for the WCE service mapping tool from
 * the prototype's own flow models.
 *
 * The mapping tool (wce-service-map-<date>.html) imports a JSON file of the
 * shape { format: "wce-user-journeys", version: 1, journeys: [...] }. Each
 * journey has a name, a service team, an optional initiative and a list of
 * steps; each step points at a touchpoint in the service map (WCE-nn), and
 * carries an optional description and an optional screenshot as a data URL.
 * Journeys are merged by id on import, so ids here are deterministic (derived
 * from the slug): re-exporting a journey replaces it rather than adding a
 * duplicate.
 *
 * Input: scripts/wce-journeys/journeys.json — one entry per journey, naming
 * the flow model, view and scenario its screens come from, and the touchpoint
 * and description of every step. A step with "screen": "<flow step id>" gets
 * that screen's screenshot, a step with "image": "<repo path to a PNG>" gets
 * that file (scaled to the capture width), and a step with neither is
 * narrative only. A journey that covers several outcomes (granted, queried,
 * refused) takes each outcome's screens from its own scenario: a step names
 * the "scenario" (and "group") its screen comes from, and the "outcome" it
 * belongs to. A journey's "actor" names who does its steps ("Sarah,
 * caseworker"); a step that someone else does names its own. A journey that
 * picks up where another leaves off names that journey's slug in "follows".
 * The tool ignores all three; the prototype's page draws them.
 *
 * Screens are captured with the userflow-diagram skill's capture-flow.js at
 * 1x, then cropped to "maxHeight" CSS px so the file stays small: the tool
 * shows images 250px high and the shared file has a 50MB ceiling.
 *
 * Usage:
 *   node scripts/wce-journeys/export.js [--only <slug>[,<slug>]] [--out <dir>]
 *                                        [--keep-images]
 *
 * Requires the dev server (npm run dev) for prototype views. Writes one file
 * per journey plus a bundle, wce-user-journeys-<date>.json, holding all of
 * them.
 */
const path = require('path')
const fs = require('fs')
const os = require('os')
const crypto = require('crypto')
const { spawnSync } = require('child_process')

const ROOT = path.resolve(__dirname, '..', '..')
const SKILL = path.join(ROOT, '.claude', 'skills', 'userflow-diagram')
const MANIFEST = path.join(__dirname, 'journeys.json')
const TOUCHPOINTS = path.join(ROOT, 'app', 'data', 'wce-touchpoints.json')
const PUBLISHED = path.join(ROOT, 'app', 'data', 'wce-user-journeys.json') // served by the prototype at /user-journeys
const FILE_FORMAT = 'wce-user-journeys'
const FILE_VERSION = 1
const MAX_FILE_BYTES = 50 * 1024 * 1024
const MAX_WIDTH = 1280 // the capture viewport; fixed screenshots are scaled to it
const IMAGE_DATA_URL = /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+\/=]+$/
// Fixed namespace so the same slug always yields the same id
const NAMESPACE = '6f1c2a3e-9b7d-4c48-8e21-5a0d3f7b9c11'

const argv = process.argv.slice(2)
function flag (name, dflt) {
  const i = argv.indexOf(name)
  if (i === -1) return dflt
  return argv[i + 1]
}
const only = flag('--only', '') ? flag('--only', '').split(',') : null
const outDir = path.resolve(flag('--out', path.join(ROOT, 'exports', 'wce-journeys')))
const keepImages = argv.includes('--keep-images')

// RFC 4122 v5 (SHA-1) uuid, so ids are stable across runs
function uuidv5 (name) {
  const ns = Buffer.from(NAMESPACE.replace(/-/g, ''), 'hex')
  const hash = crypto.createHash('sha1').update(Buffer.concat([ns, Buffer.from(name, 'utf8')])).digest()
  hash[6] = (hash[6] & 0x0f) | 0x50
  hash[8] = (hash[8] & 0x3f) | 0x80
  const hex = hash.subarray(0, 16).toString('hex')
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
}

function pngSize (buf) { return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) } }
function kb (n) { return (n / 1024).toFixed(0) + ' KB' }

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'))
const catalogue = JSON.parse(fs.readFileSync(TOUCHPOINTS, 'utf8'))
const touchpointById = {}
catalogue.touchpoints.forEach(function (t) { touchpointById[t.id] = t })
const defaults = Object.assign({ team: 'Not assigned', initiative: null, maxHeight: 1400, imageFormat: 'png', imageQuality: 0.8 }, manifest.defaults || {})
if (flag('--format', null)) defaults.imageFormat = flag('--format', null)

const flowCache = {}
function loadFlow (rel) {
  if (!flowCache[rel]) flowCache[rel] = JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))
  return flowCache[rel]
}
function findScenario (flow, viewId, name, group) {
  const views = flow.views || [{ id: null, scenarios: flow.scenarios }]
  const view = views.find(function (v) { return v.id === viewId || (!viewId && !v.id) })
  if (!view) throw new Error('no view "' + viewId + '" in flow')
  const hits = view.scenarios.filter(function (s) { return s.name === name && (!group || s.group === group) })
  if (hits.length === 0) throw new Error('no scenario "' + name + '" in view "' + viewId + '"')
  if (hits.length > 1) throw new Error('scenario "' + name + '" appears ' + hits.length + ' times in view "' + viewId + '" — add "group" to the journey')
  return hits[0]
}

// Capture one scenario with the userflow skill, return { stepId: pngPath }
function capture (scenario, workDir) {
  const flowFile = path.join(workDir, 'flow.json')
  const capDir = path.join(workDir, 'capture')
  fs.mkdirSync(capDir, { recursive: true })
  fs.writeFileSync(flowFile, JSON.stringify({ title: scenario.name, scenarios: [scenario] }, null, 2))
  const res = spawnSync(process.execPath, [path.join(SKILL, 'capture-flow.js'), flowFile, capDir], {
    cwd: ROOT, env: Object.assign({}, process.env, { CAPTURE_SCALE: '1' }), encoding: 'utf8'
  })
  process.stdout.write(res.stdout.split('\n').filter(Boolean).map(function (l) { return '    ' + l }).join('\n') + '\n')
  if (res.status !== 0 && res.status !== 2) throw new Error('capture failed:\n' + res.stderr)
  if (res.status === 2) console.warn('    ! captured with warnings (see above)')
  const captured = JSON.parse(fs.readFileSync(path.join(capDir, 'flow-capture.json'), 'utf8'))
  const byId = {}
  captured.scenarios[0].steps.forEach(function (s) {
    if (s.image) byId[s.id] = { file: path.join(capDir, s.image), step: s }
  })
  return byId
}

async function main () {
  const { chromium } = require(path.join(ROOT, 'node_modules', 'playwright'))
  const browser = await chromium.launch({ headless: true })
  const cropPage = await browser.newPage()
  // Crop a PNG to maxH CSS px and re-encode as png or jpeg; returns a data URL
  async function crop (buf, maxH, format, quality) {
    const size = pngSize(buf)
    if (size.h <= maxH && size.w <= MAX_WIDTH && format === 'png') return { url: 'data:image/png;base64,' + buf.toString('base64'), w: size.w, h: size.h, bytes: buf.length }
    // A fixed screenshot may be a 2x capture: scale it to the capture width first
    const scale = Math.min(1, MAX_WIDTH / size.w)
    const w = Math.round(size.w * scale)
    const h = Math.min(Math.round(size.h * scale), maxH)
    const out = await cropPage.evaluate(async function (a) {
      const img = new Image()
      img.src = a.uri
      await img.decode()
      const c = document.createElement('canvas')
      c.width = a.w
      c.height = a.h
      const ctx = c.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      if (a.format === 'jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height) }
      ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, Math.round(img.width * a.scale), Math.round(img.height * a.scale))
      return c.toDataURL('image/' + a.format, a.quality)
    }, { uri: 'data:image/png;base64,' + buf.toString('base64'), w: w, h: h, scale: scale, format: format, quality: quality })
    return { url: out, w: w, h: h, bytes: Buffer.byteLength(out.split(',')[1], 'base64') }
  }

  fs.mkdirSync(outDir, { recursive: true })
  const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'wce-journeys-'))
  const exported = []
  const problems = []
  const notes = []

  for (const j of manifest.journeys) {
    if (only && only.indexOf(j.slug) === -1) continue
    console.log('Journey: ' + j.name)
    const flow = loadFlow(j.flow || manifest.flow)
    // Screens come from the journey's scenario unless a step names its own;
    // each scenario is captured once, the first time a step needs it
    const captured = {}
    function scenarioFor (s) {
      const name = s.scenario || j.scenario
      const group = s.scenario ? s.group : j.group
      const key = name + '\u0000' + (group || '')
      if (!captured[key]) {
        const scenario = findScenario(flow, j.view, name, group)
        captured[key] = { scenario: scenario, shots: capture(scenario, path.join(workRoot, j.slug, String(Object.keys(captured).length))) }
      }
      return captured[key]
    }
    const maxH = j.maxHeight || defaults.maxHeight
    const format = (j.imageFormat || defaults.imageFormat) === 'jpeg' ? 'jpeg' : 'png'
    const quality = j.imageQuality || defaults.imageQuality

    const steps = []
    for (let i = 0; i < j.steps.length; i++) {
      const s = j.steps[i]
      const where = j.slug + ' step ' + (i + 1)
      if (!touchpointById[s.touchpointId]) problems.push(where + ': touchpoint ' + s.touchpointId + ' is not in the service map')
      let image = null
      if (s.image) {
        // A screenshot captured elsewhere, kept inside the project
        const file = path.resolve(ROOT, s.image)
        if (path.relative(ROOT, file).startsWith('..')) throw new Error(where + ': image ' + s.image + ' is outside the project')
        const img = await crop(fs.readFileSync(file), maxH, format, quality)
        image = { url: img.url, alt: s.alt || path.basename(s.image, path.extname(s.image)) }
        console.log('    ' + path.basename(s.image) + ': ' + img.w + 'x' + img.h + ', ' + kb(img.bytes))
      } else if (s.screen) {
        const source = scenarioFor(s)
        const shot = source.shots[s.screen]
        const flowStep = source.scenario.steps.find(function (fs_) { return fs_.id === s.screen })
        if (!shot) {
          // A flow step marked "missing" is a screen nobody has captured yet
          ;(flowStep && flowStep.missing ? notes : problems).push(where + ': screen "' + s.screen + '" has no screenshot' + (flowStep && flowStep.missing ? ' (flow says: ' + flowStep.missing + ')' : ''))
        } else {
          const cap = Math.min(maxH, (flowStep && flowStep.maxHeight) || Infinity)
          const img = await crop(fs.readFileSync(shot.file), cap, format, quality)
          image = { url: img.url, alt: s.alt || (flowStep && flowStep.label) || 'Screenshot' }
          console.log('    ' + s.screen + ': ' + img.w + 'x' + img.h + ', ' + kb(img.bytes))
          if (keepImages) fs.writeFileSync(path.join(outDir, j.slug + '--' + (i + 1) + '-' + s.screen + '.' + (format === 'jpeg' ? 'jpg' : 'png')), Buffer.from(img.url.split(',')[1], 'base64'))
        }
      }
      const step = { id: uuidv5(j.slug + '/' + i), touchpointId: s.touchpointId, description: s.description == null ? null : s.description, image: image }
      // Not part of the tool's format: its importer drops unknown fields. The
      // prototype's own page uses them to mark steps done outside the service
      // and to label which outcome of the journey a step belongs to.
      if (s.offSystem) step.offSystem = true
      if (s.outcome) step.outcome = s.outcome
      if (s.actor || j.actor) step.actor = s.actor || j.actor
      steps.push(step)
    }
    const journey = { id: uuidv5(j.slug), name: j.name, team: j.team || defaults.team, initiative: j.initiative === undefined ? defaults.initiative : j.initiative, steps: steps }
    if (j.follows) {
      if (!manifest.journeys.some(function (o) { return o.slug === j.follows })) problems.push(j.slug + ': follows "' + j.follows + '", which is not a journey in the manifest')
      journey.follows = uuidv5(j.follows)
    }
    if (catalogue.serviceTeams.indexOf(journey.team) === -1) problems.push(j.slug + ': team "' + journey.team + '" is not one of the tool\'s service teams')
    if (journey.initiative != null && catalogue.serviceInitiatives.indexOf(journey.initiative) === -1) problems.push(j.slug + ': initiative "' + journey.initiative + '" is not one of the tool\'s service initiatives')
    exported.push({ slug: j.slug, journey: journey })
  }
  await browser.close()
  if (!keepImages) fs.rmSync(workRoot, { recursive: true, force: true })

  // Validate the way the tool's own importer does
  for (const e of exported) {
    const seen = {}
    e.journey.steps.forEach(function (s, i) {
      if (seen[s.id]) problems.push(e.slug + ': step ' + (i + 1) + ' repeats an id')
      seen[s.id] = true
      if (s.image && !IMAGE_DATA_URL.test(s.image.url)) problems.push(e.slug + ': step ' + (i + 1) + ' image is not a data URL the tool accepts')
    })
    if (e.journey.steps.length === 0) problems.push(e.slug + ': has no steps')
  }

  function serialise (journeys) {
    return JSON.stringify({ format: FILE_FORMAT, version: FILE_VERSION, exportedAt: new Date().toISOString(), journeys: journeys }, null, 2) + '\n'
  }
  const rows = []
  for (const e of exported) {
    const text = serialise([e.journey])
    const file = path.join(outDir, e.slug + '.json')
    fs.writeFileSync(file, text)
    rows.push({ journey: e.journey.name, steps: e.journey.steps.length, images: e.journey.steps.filter(function (s) { return s.image }).length, size: kb(Buffer.byteLength(text)), file: path.relative(process.cwd(), file) })
  }
  const bundleText = serialise(exported.map(function (e) { return e.journey }))
  const bundle = path.join(outDir, 'wce-user-journeys-' + new Date().toISOString().slice(0, 10) + '.json')
  fs.writeFileSync(bundle, bundleText)
  const bundleBytes = Buffer.byteLength(bundleText)
  // The prototype lists the journeys and serves this copy for download, so a
  // partial run (--only) must not replace journeys it did not rebuild.
  let published = exported.map(function (e) { return e.journey })
  if (only && fs.existsSync(PUBLISHED)) {
    const current = JSON.parse(fs.readFileSync(PUBLISHED, 'utf8')).journeys || []
    const rebuilt = {}
    published.forEach(function (j) { rebuilt[j.id] = j })
    published = current.map(function (j) { return rebuilt[j.id] || j })
      .concat(published.filter(function (j) { return !current.some(function (c) { return c.id === j.id }) }))
  }
  fs.writeFileSync(PUBLISHED, serialise(published))

  console.log('')
  console.table(rows)
  console.log('Bundle: ' + path.relative(process.cwd(), bundle) + ' (' + kb(bundleBytes) + ', ' + exported.length + ' journeys)')
  if (bundleBytes > MAX_FILE_BYTES) problems.push('bundle is over the tool\'s 50MB file limit')
  if (notes.length) {
    console.log('\nSteps without a screenshot:')
    notes.forEach(function (n) { console.log('  - ' + n) })
  }
  if (problems.length) {
    console.log('\nProblems:')
    problems.forEach(function (p) { console.log('  ! ' + p) })
    process.exitCode = 2
  }
}

main().catch(function (e) { console.error(e); process.exit(1) })
