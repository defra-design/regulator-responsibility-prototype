#!/usr/bin/env node
/*
 * smoke.js — prove sitemap-diagram works in a brand-new GOV.UK Prototype
 * Kit with no settings file. Run by the skills repo's
 * scripts/test-in-new-kit.js, which sets:
 *
 *   KIT_DIR         the new kit (Playwright installed, prototype running)
 *   SKILL_DIR       this skill as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * Captures a four-page journey with the userflow-diagram skill beside this
 * one, builds a sitemap with a boxes view and a screenshots view, then checks
 * the served page in a browser: styles, both views, Copy to Mural for each
 * (blank IDs, area, attached arrows) and Download as PNG.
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
const USERFLOW = path.join(SKILL, '..', 'userflow-diagram')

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
  check(fs.existsSync(path.join(USERFLOW, 'capture-flow.js')), 'the userflow-diagram skill is installed beside this one')
  const pages = path.join(__dirname, 'pages')
  fs.readdirSync(pages).forEach(function (f) { fs.copyFileSync(path.join(pages, f), path.join(KIT, 'app', 'views', f)) })

  const flowsDir = path.join(KIT, 'app', 'assets', 'flows')
  fs.mkdirSync(flowsDir, { recursive: true })
  const journeys = path.join(flowsDir, 'smoke-sitemap-journeys.flow.json')
  fs.writeFileSync(journeys, JSON.stringify({
    title: 'Smoke sitemap journeys', slug: 'smoke-sitemap-journeys', date: '2026-01-01',
    scenarios: [{
      group: 'Apply', name: 'Send',
      steps: [
        { id: 'start', url: '/start', label: 'Start page', next: [{ click: 'text=Start now', label: 'Start now' }] },
        { id: 'name', url: '/name', label: 'Your name', setup: [{ fill: ['#full-name', 'Test name'] }], next: [{ click: 'main button:text-is("Continue")', label: 'Continue' }] },
        { id: 'check', url: '/check-answers', label: 'Check your answers', next: [{ click: 'text=Accept and send', label: 'Accept and send' }] },
        { id: 'done', url: '/confirmation', label: 'Application complete' }
      ]
    }]
  }, null, 2))

  const shots = fs.mkdtempSync(path.join(os.tmpdir(), 'sitemap-smoke-'))
  execFileSync('node', [path.join(USERFLOW, 'capture-flow.js'), journeys, shots], {
    cwd: KIT, stdio: 'ignore', env: Object.assign({}, process.env, { CAPTURE_SCALE: '1' })
  })
  check(fs.existsSync(path.join(shots, 'flow-capture.json')), 'captured the journey with the userflow-diagram capture')

  const shot = function (id) { return 'Apply|Send|' + id }
  fs.writeFileSync(path.join(flowsDir, 'smoke-sitemap.sitemap.json'), JSON.stringify({
    title: 'Smoke sitemap', slug: 'smoke-sitemap', date: '2026-01-01',
    mapLabel: 'Smoke sitemap',
    views: [{ id: 'diagram', label: 'Boxes' }, { id: 'shots', label: 'Screenshots' }],
    defaultView: 'diagram',
    legend: { hub: 'Where a workflow starts', page: 'Page', decision: 'Question or confirmation', outcome: 'Result' },
    hub: { id: 'start', title: 'Start page', url: '/start', shot: shot('start') },
    bands: [{
      id: 'apply', title: 'Apply',
      nodes: [
        { id: 'name', type: 'hub', col: 0, row: 0, title: 'Your name', url: '/name', shot: shot('name') },
        { id: 'check', type: 'decision', col: 1, row: 0, title: 'Check your answers', url: '/check-answers', shot: shot('check') },
        { id: 'done', type: 'outcome', col: 2, row: 0, title: 'Application complete', shot: shot('done') }
      ],
      edges: [{ from: 'name', to: 'check', label: 'Continue' }, { from: 'check', to: 'done', label: 'Accept and send' }]
    }]
  }, null, 2))

  const built = execFileSync('node', [path.join(SKILL, 'build-sitemap.js'), path.join(flowsDir, 'smoke-sitemap.sitemap.json'), shots], { cwd: KIT, encoding: 'utf8' })
  check(/\/public\/flows\/smoke-sitemap\.html/.test(built) && !/no screen for/.test(built), 'built app/assets/flows/smoke-sitemap.html with every screen found')
  check(!/data:image\/png/.test(fs.readFileSync(path.join(flowsDir, 'smoke-sitemap.html'), 'utf8')), 'screenshots are files, not inlined')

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
  const res = await page.goto(URL + '/public/flows/smoke-sitemap.html', { waitUntil: 'networkidle' })
  check(res.status() === 200, 'the kit serves the sitemap')
  check(failed.length === 0, 'every stylesheet, font and image loads' + (failed.length ? ': ' + failed.join(', ') : ''))
  check(await page.isVisible('.govuk-service-navigation__service-name'), 'service name shows in the service navigation')

  for (const view of ['diagram', 'shots']) {
    await page.check('#sm-view-' + view)
    await page.evaluate(function () { window.__clip = null })
    await page.click('[data-sm-mural]')
    await page.waitForFunction(function () { return window.__clip }, null, { timeout: 60000 })
    const m = await page.evaluate(function () {
      const j = JSON.parse(decodeURIComponent(escape(atob(window.__clip.match(/mly:\/\/([^"]+)/)[1]))))
      const ids = new Set(j.widgets.map(function (w) { return w.id }))
      const arrows = j.widgets.filter(function (w) { return /arrow$/.test(w.type) })
      return {
        blank: j.muralId === '' && j.canvasLink === '' && j.widgets.every(function (w) { return w.owner === '' }),
        area: j.widgets[0].type === 'murally.widget.ClusterWidget',
        photos: j.widgets.filter(function (w) { return /PhotoWidget$/.test(w.type) && /^data:image\//.test(w.properties.photoURL) }).length,
        arrows: arrows.length,
        attached: arrows.every(function (a) { return ids.has(a.properties.startRefId) && ids.has(a.properties.endRefId) })
      }
    })
    check(m.blank && m.area && m.arrows === 3 && m.attached && m.photos === (view === 'shots' ? 4 : 0),
      'Copy to Mural (' + view + ' view): blank IDs, one area, 3 attached arrows' + (view === 'shots' ? ', 4 screenshots' : ''))
    const fjm = await figjamCopy(page, '[data-sm-figjam]', path.join(SKILL, '..', 'userflow-diagram', 'figjam-client.js'))
    check(fjm.blank && fjm.connectors === 3 && fjm.attached && fjm.textNamed && fjm.pictures === (view === 'shots' ? 4 : 0),
      'Copy to FigJam (' + view + ' view): no FigJam file named, 3 attached connectors, text named' + (view === 'shots' ? ', 4 screenshots' : ''))
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-sm-download]')])
    check(download.suggestedFilename() === 'smoke-sitemap-' + view + '.png', 'Download as PNG (' + view + ' view)')
  }
  check(errors.length === 0, 'no errors in the browser' + (errors.length ? ': ' + errors.join(', ') : ''))
  await browser.close()
  fs.rmSync(shots, { recursive: true, force: true })
  fs.rmSync(path.join(KIT, 'app/assets/images/docs/smoke-sitemap'), { recursive: true, force: true })
})().catch(function (err) { console.error(err); process.exit(1) })
