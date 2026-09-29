#!/usr/bin/env node
/*
 * smoke.js — prove the skill works in a brand-new GOV.UK Prototype Kit with
 * no settings file. Run by the skills repo's scripts/test-in-new-kit.js,
 * which creates the kit, starts it and installs this plugin, then sets:
 *
 *   KIT_DIR         the new kit (Playwright installed, prototype running)
 *   PLUGIN_DIR      this plugin as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * Adds a four-page journey (test/pages) to the kit, captures and builds a
 * diagram with the installed scripts, then checks the served page in a
 * browser: page styles, Copy to Mural (blank IDs, area, attached arrows)
 * and Download as PNG. Exits non-zero on the first failure.
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const { execFileSync } = require('child_process')
const { createRequire } = require('module')

const KIT = process.env.KIT_DIR
const PLUGIN = process.env.PLUGIN_DIR
const URL = process.env.PROTOTYPE_URL
if (!KIT || !PLUGIN || !URL) { console.error('Set KIT_DIR, PLUGIN_DIR and PROTOTYPE_URL'); process.exit(1) }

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

  const shots = fs.mkdtempSync(path.join(os.tmpdir(), 'userflow-smoke-'))
  const run = function (script, args) {
    return execFileSync('node', [path.join(PLUGIN, script)].concat(args), { cwd: KIT, encoding: 'utf8', env: process.env })
  }
  run('capture-flow.js', [path.join(flowsDir, 'smoke-test.flow.json'), shots])
  check(fs.existsSync(path.join(shots, 'flow-capture.json')), 'captured 4 screens by clicking through the kit')
  const built = run('build-flow-diagram.js', [path.join(shots, 'flow-capture.json')])
  check(/\/public\/flows\/smoke-test\.html/.test(built) && fs.existsSync(path.join(flowsDir, 'smoke-test.html')),
    'built app/assets/flows/smoke-test.html, served at /public/flows/smoke-test.html')

  const { chromium } = createRequire(path.join(KIT, 'package.json'))('playwright')
  const browser = await chromium.launch()
  const page = await browser.newPage({ acceptDownloads: true })
  const errors = []; const failed = []
  page.on('pageerror', function (e) { errors.push(e.message) })
  page.on('response', function (r) { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()) })
  await page.addInitScript(function () {
    navigator.clipboard.write = async function (items) { window.__clip = await items[0].getType('text/html').then(function (b) { return b.text() }) }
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
      photos: j.widgets.filter(function (w) { return /PhotoWidget$/.test(w.type) }).length,
      arrows: arrows.length,
      attached: arrows.every(function (a) { return ids.has(a.properties.startRefId) && ids.has(a.properties.endRefId) })
    }
  })
  check(mural.blank, 'Copy to Mural carries blank Mural IDs')
  check(mural.area, 'Copy to Mural puts everything inside one area')
  check(mural.photos === 4 && mural.arrows === 3 && mural.attached, 'Copy to Mural has 4 screenshots and 3 attached arrows')

  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-download-svg]')])
  check(/\.png$/.test(download.suggestedFilename()), 'Download as PNG gives a PNG')
  check(errors.length === 0, 'no errors in the browser' + (errors.length ? ': ' + errors.join(', ') : ''))
  await browser.close()
  fs.rmSync(shots, { recursive: true, force: true })
})().catch(function (err) { console.error(err); process.exit(1) })
