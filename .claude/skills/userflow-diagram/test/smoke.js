#!/usr/bin/env node
/*
 * smoke.js — prove the skill works in a brand-new GOV.UK Prototype Kit with
 * no settings file. Run by the skills repo's scripts/test-in-new-kit.js,
 * which creates the kit, starts it and installs this plugin, then sets:
 *
 *   KIT_DIR         the new kit (Playwright installed, prototype running)
 *   SKILL_DIR       this skill as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * Adds a four-page journey (test/pages) to the kit, captures and builds a
 * diagram with the installed scripts, then checks the served page in a
 * browser: page styles, Copy to Mural (blank IDs, area, attached arrows)
 * and Download as PNG. Then records the same journey with record-flow.js
 * by clicking through it, and captures the recorded flow. Exits non-zero on
 * the first failure.
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const { execFileSync } = require('child_process')
const { createRequire } = require('module')

const KIT = process.env.KIT_DIR
const SKILL = process.env.SKILL_DIR
const URL = process.env.PROTOTYPE_URL
if (!KIT || !SKILL || !URL) { console.error('Set KIT_DIR, SKILL_DIR and PROTOTYPE_URL'); process.exit(1) }
// Only ever run inside a kit made by the skills repo's test runner: this test
// copies pages over the kit's own.
if (!fs.existsSync(path.join(KIT, '.skills-new-kit'))) { console.error('KIT_DIR is not a kit made by scripts/test-in-new-kit.js: refusing to change it'); process.exit(1) }

// What a Copy to FigJam click put on the clipboard, decoded with the skill's
// own figjam-client.js
async function figjamCopy (page, selector, clientPath) {
  await page.evaluate(function () { window.__fj = null })
  await page.click(selector)
  await page.waitForFunction(function () { return window.__fj }, null, { timeout: 60000 })
  const html = await page.evaluate(function () { return window.__fj })
  const fj = require(clientPath)
  const k = fj.kiwi
  const a = k.readArchive(k.fromB64(html.split('<!--(figma)')[1].split('(/figma)-->')[0]))
  const S = k.decodeSchema(await k.inflate(a.chunks[0]))
  const m = k.decode(S, 'Message', await k.inflate(a.chunks[1]))
  const meta = JSON.parse(Buffer.from(html.split('<!--(figmeta)')[1].split('(/figmeta)-->')[0], 'base64').toString())
  const ids = new Set(m.nodeChanges.map(function (n) { return n.guid.sessionID + ':' + n.guid.localID }))
  const key = function (g) { return g.sessionID + ':' + g.localID }
  const connectors = m.nodeChanges.filter(function (n) { return n.type === 'CONNECTOR' })
  return {
    blank: meta.fileKey === '' && m.pasteFileKey === '',
    pictures: m.nodeChanges.filter(function (n) { return (n.fillPaints || []).some(function (p) { return p.image && m.blobs[p.image.dataBlob] }) }).length,
    connectors: connectors.length,
    attached: connectors.every(function (c) { return ids.has(key(c.connectorStart.endpointNodeID)) && ids.has(key(c.connectorEnd.endpointNodeID)) }),
    textNamed: m.nodeChanges.filter(function (n) { return n.type === 'TEXT' }).every(function (n) { return n.name === n.textData.characters.slice(0, 200) && !n.derivedTextData })
  }
}

function check (ok, what) {
  console.log((ok ? '  ✓ ' : '  ✗ ') + what)
  if (!ok) process.exit(1)
}

;(async function () {
  check(!fs.existsSync(path.join(KIT, 'userflow-diagram.config.json')), 'no settings file (defaults only)')

  const pages = path.join(__dirname, 'pages')
  fs.readdirSync(pages).forEach(function (f) { fs.copyFileSync(path.join(pages, f), path.join(KIT, 'app', 'views', f)) })

  const flowsDir = path.join(KIT, 'app', 'assets', 'flows')
  fs.mkdirSync(flowsDir, { recursive: true })
  fs.writeFileSync(path.join(flowsDir, 'smoke-test.flow.json'), JSON.stringify({
    title: 'Smoke test',
    slug: 'smoke-test',
    date: '2026-01-01',
    scenarios: [{
      group: 'Apply',
      name: 'Applicant sends their application',
      steps: [
        { id: 'start', url: '/start', label: 'Start page', next: [{ click: 'text=Start now', label: 'Start now' }] },
        { id: 'name', url: '/name', label: 'Your name', setup: [{ fill: ['#full-name', 'Test name'] }], next: [{ click: 'main button:text-is("Continue")', label: 'Continue' }] },
        { id: 'check', url: '/check-answers', label: 'Check your answers', next: [{ click: 'text=Accept and send', label: 'Accept and send' }] },
        { id: 'confirmation', url: '/confirmation', label: 'Application complete' }
      ]
    }]
  }, null, 2))

  // A capture clicks and submits, so it must refuse an address that isn't local
  let refusedRemote = false
  try {
    execFileSync('node', [path.join(SKILL, 'capture-flow.js'), path.join(flowsDir, 'smoke-test.flow.json'), os.tmpdir()], {
      cwd: KIT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { PROTOTYPE_URL: 'https://www.example.com' })
    })
  } catch (e) { refusedRemote = /Refusing to capture/.test(String(e.stderr)) }
  check(refusedRemote, 'refuses to capture an address that is not on this computer')

  // A step can't take the capture to another site: a full address is refused,
  // and "@other.example" (which glued onto the base would change the host)
  // stays a path on the prototype
  const offsite = path.join(os.tmpdir(), 'userflow-offsite-' + process.pid + '.flow.json')
  fs.writeFileSync(offsite, JSON.stringify({ title: 'Offsite', slug: 'offsite', scenarios: [
    { name: 'full', steps: [{ id: 'a', url: 'https://www.example.com/', label: 'a' }] },
    { name: 'at', steps: [{ id: 'b', url: '@www.example.com/', label: 'b' }] }
  ] }))
  let out = ''
  try { out = execFileSync('node', [path.join(SKILL, 'capture-flow.js'), offsite, fs.mkdtempSync(path.join(os.tmpdir(), 'offsite-'))], { cwd: KIT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { out = String(e.stdout) + String(e.stderr) }
  fs.rmSync(offsite)
  check(/refused to leave the prototype for https:\/\/www\.example\.com/.test(out), 'refuses a step address on another site')
  check(/HTTP 404 for @www\.example\.com/.test(out) && !/step "b" FAILED: refused/.test(out), 'an "@other-site" step address stays on the prototype')

  const shots = fs.mkdtempSync(path.join(os.tmpdir(), 'userflow-smoke-'))
  const run = function (script, args) {
    return execFileSync('node', [path.join(SKILL, script)].concat(args), { cwd: KIT, encoding: 'utf8', env: process.env })
  }
  run('capture-flow.js', [path.join(flowsDir, 'smoke-test.flow.json'), shots])
  check(fs.existsSync(path.join(shots, 'flow-capture.json')), 'captured 4 screens by clicking through the kit')
  const built = run('build-flow-diagram.js', [path.join(shots, 'flow-capture.json')])
  check(/\/public\/flows\/smoke-test\.html/.test(built) && fs.existsSync(path.join(flowsDir, 'smoke-test.html')),
    'built app/assets/flows/smoke-test.html, served at /public/flows/smoke-test.html')
  const builtHtml = fs.readFileSync(path.join(flowsDir, 'smoke-test.html'), 'utf8')
  check(!/data:image\/png/.test(builtHtml) && (builtHtml.match(/href="\/public\/images\/docs\/smoke-test\/[0-9a-f]{16}\.png"/g) || []).length === 4,
    'screenshots are files in app/assets/images/docs/smoke-test, not inlined')

  const { chromium } = createRequire(path.join(KIT, 'package.json'))('playwright')
  const browser = await chromium.launch()
  const page = await browser.newPage({ acceptDownloads: true })
  const errors = []; const failed = []
  page.on('pageerror', function (e) { errors.push(e.message) })
  page.on('response', function (r) { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()) })
  await page.addInitScript(function () {
    navigator.clipboard.write = async function (items) { window.__clip = await items[0].getType('text/html').then(function (b) { return b.text() }) }
    // Copy to FigJam writes through the copy event
    var setData = DataTransfer.prototype.setData
    DataTransfer.prototype.setData = function (type, value) { if (type === 'text/html' && value.indexOf('(figma)') !== -1) window.__fj = value; return setData.call(this, type, value) }
  })
  const res = await page.goto(URL + '/public/flows/smoke-test.html', { waitUntil: 'networkidle' })
  check(res.status() === 200, 'the kit serves the diagram')
  check(failed.length === 0, 'every stylesheet, font and image loads' + (failed.length ? ': ' + failed.join(', ') : ''))
  check(await page.isVisible('.govuk-service-navigation__service-name'), 'service name shows in the service navigation')

  await page.click('[data-copy-mural]')
  await page.waitForFunction(function () { return window.__clip }, null, { timeout: 60000 })
  const mural = await page.evaluate(function () {
    const j = JSON.parse(decodeURIComponent(escape(atob(window.__clip.match(/mly:\/\/([^"]+)/)[1]))))
    const ids = new Set(j.widgets.map(function (w) { return w.id }))
    const arrows = j.widgets.filter(function (w) { return /arrow$/.test(w.type) })
    return {
      blank: j.muralId === '' && j.canvasLink === '' && j.widgets.every(function (w) { return w.owner === '' }),
      area: j.widgets[0].type === 'murally.widget.ClusterWidget' && j.widgets.slice(1).every(function (w) { return w.properties.parentId === j.widgets[0].id }),
      photos: j.widgets.filter(function (w) { return /PhotoWidget$/.test(w.type) && /^data:image\//.test(w.properties.photoURL) }).length,
      arrows: arrows.length,
      attached: arrows.every(function (a) { return ids.has(a.properties.startRefId) && ids.has(a.properties.endRefId) })
    }
  })
  check(mural.blank, 'Copy to Mural carries blank Mural IDs')
  check(mural.area, 'Copy to Mural puts everything inside one area')
  check(mural.photos === 4 && mural.arrows === 3 && mural.attached, 'Copy to Mural has 4 screenshots (as data URIs) and 3 attached arrows')

  const figjam = await figjamCopy(page, '[data-copy-figjam]', path.join(SKILL, 'figjam-client.js'))
  check(figjam.blank, 'Copy to FigJam names no FigJam file')
  check(figjam.pictures === 4 && figjam.connectors === 3 && figjam.attached, 'Copy to FigJam has 4 screenshots (in the copy) and 3 attached connectors')
  check(figjam.textNamed, 'Copy to FigJam text is named after its words, with no stale layout')

  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-download-svg]')])
  check(/\.png$/.test(download.suggestedFilename()), 'Download as PNG gives a PNG')
  check(errors.length === 0, 'no errors in the browser' + (errors.length ? ': ' + errors.join(', ') : ''))
  await browser.close()
  fs.rmSync(shots, { recursive: true, force: true })
  fs.rmSync(path.join(KIT, 'app/assets/images/docs/smoke-test'), { recursive: true, force: true })

  // Record a flow by clicking through the journey, as a person would
  let refusedRecord = false
  try {
    execFileSync('node', [path.join(SKILL, 'record-flow.js'), '/start'], {
      cwd: KIT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { PROTOTYPE_URL: 'https://www.example.com' })
    })
  } catch (e) { refusedRecord = /Refusing to record/.test(String(e.stderr)) }
  check(refusedRecord, 'refuses to record on an address that is not on this computer')

  process.chdir(KIT)
  const recorder = require(path.join(SKILL, 'record-flow.js'))
  const rec = await recorder.open({ headless: true, start: '/start' })
  const rp = rec.page
  await rp.getByRole('button', { name: 'Record flow' }).click()
  await rp.click('text=Start now')
  await rp.waitForURL('**/name')
  await rp.fill('#full-name', 'Test name')
  await rp.click('main button:text-is("Continue")')
  await rp.waitForURL('**/check-answers')
  await rp.click('text=Accept and send')
  await rp.waitForURL('**/confirmation')
  await rp.getByRole('button', { name: 'Stop and save' }).click()
  await rp.fill('#fr-title', 'Recorded smoke test')
  await rp.getByRole('button', { name: 'Save flow' }).click()
  let timer
  const savedPath = await Promise.race([rec.done, new Promise(function (resolve) { timer = setTimeout(function () { resolve(null) }, 30000) })])
  clearTimeout(timer)
  check(!!savedPath, 'saves the recorded flow')
  const recorded = path.join(KIT, savedPath)
  check(savedPath === path.join('app', 'assets', 'flows', 'recorded-smoke-test.flow.json') && fs.existsSync(recorded), 'records a flow and saves it beside the diagrams')
  const steps = JSON.parse(fs.readFileSync(recorded, 'utf8')).scenarios[0].steps
  check(steps.map(function (st) { return st.url }).join(' ') === '/start /name /check-answers /confirmation', 'records each page in order')
  check(JSON.stringify(steps[1].setup) === JSON.stringify([{ fill: ['#full-name', 'Test name'] }]) && steps[1].next[0].label === 'Continue', 'records the answers given and the button selected')
  const recShots = fs.mkdtempSync(path.join(os.tmpdir(), 'userflow-recorded-'))
  run('capture-flow.js', [recorded, recShots])
  check(JSON.parse(fs.readFileSync(path.join(recShots, 'flow-capture.json'), 'utf8')).scenarios[0].steps.length === 4, 'capture-flow.js captures the recorded flow')
  fs.rmSync(recShots, { recursive: true, force: true })
  fs.rmSync(recorded)
})().catch(function (err) { console.error(err); process.exit(1) })
