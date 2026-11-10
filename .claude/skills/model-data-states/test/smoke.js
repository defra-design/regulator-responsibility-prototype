#!/usr/bin/env node
/*
 * smoke.js — prove model-data-states works in a brand-new GOV.UK Prototype
 * Kit. Run by the skills repo's scripts/test-in-new-kit.js, which sets:
 *
 *   KIT_DIR         the new kit (prototype running)
 *   SKILL_DIR       this skill as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * Copies the worked example into the kit, checks it, builds its page and
 * loads it from the kit. Then breaks a rule and checks the run fails, that
 * template tags in the data show as text in a browser, that it never writes
 * outside the project or over a page it did not build, that unsafe links are
 * dropped, and that an adapter out of step with its model is refused.
 * Removes what it added. Exits non-zero on the first failure.
 */
const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')

const KIT = process.env.KIT_DIR
const SKILL = process.env.SKILL_DIR
const URL = process.env.PROTOTYPE_URL
if (!KIT || !SKILL || !URL) { console.error('Set KIT_DIR, SKILL_DIR and PROTOTYPE_URL'); process.exit(1) }
// Only ever run inside a kit made by the skills repo's test runner: this test
// adds files to the kit.
if (!fs.existsSync(path.join(KIT, '.skills-new-kit'))) { console.error('KIT_DIR is not a kit made by scripts/test-in-new-kit.js: refusing to change it'); process.exit(1) }

function check (ok, what) {
  console.log((ok ? '  ✓ ' : '  ✗ ') + what)
  if (!ok) { cleanUp(); process.exit(1) }
}
function run (model, extra) {
  const r = spawnSync('node', [path.join(SKILL, 'data-states.js'), model].concat(extra || []), { cwd: KIT, encoding: 'utf8' })
  return { code: r.status, out: r.stdout + r.stderr }
}
function sleep (ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms) }
// Pages are loaded in a browser from the kit, as a person would see them.
let browser = null
async function load (p, expect) {
  if (!browser) {
    const { chromium } = require('module').createRequire(path.join(KIT, 'package.json'))('playwright')
    browser = await chromium.launch({ headless: true })
  }
  // Changing a file under app/ restarts the kit, so try again until a read
  // completes. The kit's live reload would keep interrupting the load for a
  // while after a restart, so the page never loads its client
  let page = null
  let out = null
  for (let i = 0; i < 60 && !out; i++) {
    // A fresh tab each try: after a refused connection, Chromium keeps
    // reloading its error page, which cuts off every later load in that tab
    if (page) await page.close()
    page = await browser.newPage()
    await page.route('**/browser-sync/**', function (route) { route.abort() })
    try {
      const res = await page.goto(URL + p, { waitUntil: 'load' })
      await page.waitForTimeout(500)
      // The kit answers with an error page while it restarts, so a page that
      // is not 200 yet is tried again
      if (res && res.status() !== 200 && i < 30) { sleep(1000); continue }
      const body = await page.content()
      // Until the kit has restarted it still serves the old page, so wait for
      // the words this step expects
      if (expect && !expect.test(body) && i < 30) { sleep(1000); continue }
      out = { status: res ? res.status() : 0, body: body, text: await page.innerText('body') }
    } catch (e) { sleep(1000) }
  }
  await page.close()
  return out || { status: 0, body: '', text: '' }
}

const EX = path.join(SKILL, 'examples')
const dataFile = path.join(KIT, 'app', 'data', 'licence-applications.json')
const statesDir = path.join(KIT, 'app', 'data', 'states')
const pagesDir = path.join(KIT, 'app', 'views', 'states')
const model = 'app/data/states/licence-applications.model.json'
const outsideFile = path.join(KIT, '..', 'outside.html')
const handWritten = path.join(KIT, 'app', 'views', 'hand-written.html')
function cleanUp () {
  if (browser) browser.close().catch(function () {})
  fs.rmSync(outsideFile, { force: true })
  fs.rmSync(handWritten, { force: true })
  fs.rmSync(dataFile, { force: true })
  fs.rmSync(statesDir, { recursive: true, force: true })
  fs.rmSync(pagesDir, { recursive: true, force: true })
}

;(async function () {
  fs.mkdirSync(statesDir, { recursive: true })
  fs.copyFileSync(path.join(EX, 'licence-applications.json'), dataFile)
  fs.copyFileSync(path.join(EX, 'licence-applications.model.json'), path.join(KIT, model))
  fs.copyFileSync(path.join(EX, 'licence-applications.adapter.js'), path.join(statesDir, 'licence-applications.adapter.js'))

  const first = run(model, ['--build'])
  check(first.code === 0, 'the worked example passes' + (first.code === 0 ? '' : ':\n' + first.out))
  check(/pass R2/.test(first.out) && /ok\s+C4/.test(first.out), 'reports each rule and scenario')
  check(/blkd C8/.test(first.out) && /blocked by Q1/.test(first.out), 'marks a scenario blocked by an open question')
  check(fs.existsSync(path.join(pagesDir, 'licence-applications.html')), 'builds the page')

  sleep(2000) // let the kit pick up the new page
  let page = await load('/states/licence-applications', /Licence application states/)
  check(page.status === 200 && /Licence application states/.test(page.body), 'the kit serves the page at /states/licence-applications' +
    (page.status === 200 && /Licence application states/.test(page.body) ? '' : ' (got ' + page.status + ': ' + String(page.text || '').slice(0, 200).replace(/\s+/g, ' ') + ')'))
  check(/Answered/.test(page.body) && /Blocked/.test(page.body) && /Team decision/.test(page.body), 'the page shows answered questions, blocked scenarios and sources')

  // Break a rule, with template tags in the data
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'))
  data.applications.push({ id: 'LA-9999', applicantName: '{{ 7 * 7 }} Test', applicantType: 'individual', status: 'Approved', feePaid: false, decidedBy: 'Sam Caseworker', decidedDate: '2026-03-10', history: [] })
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2))
  const broken = run(model, ['--build'])
  check(broken.code === 1 && /FAIL R2/.test(broken.out) && /LA-9999/.test(broken.out), 'fails, naming the record, when an error rule breaks')
  sleep(2000)
  page = await load('/states/licence-applications', /\{\{ 7 \* 7 \}\} Test/)
  check(page.status === 200 && page.text.includes('{{ 7 * 7 }} Test') && !page.text.includes('49 Test'), 'shows template tags in the data as text, never runs them')

  // Refuses a path outside the project
  const outside = JSON.parse(fs.readFileSync(path.join(KIT, model), 'utf8'))
  outside.output = '../outside.html'
  const outsideModel = 'app/data/states/outside.model.json'
  fs.writeFileSync(path.join(KIT, outsideModel), JSON.stringify(outside))
  const refused = run(outsideModel, ['--build'])
  check(refused.code === 2 && /inside the project/.test(refused.out) && !fs.existsSync(outsideFile), 'refuses to write outside the project')
  outside.output = outsideFile
  fs.writeFileSync(path.join(KIT, outsideModel), JSON.stringify(outside))
  const absolute = run(outsideModel, ['--build'])
  check(absolute.code === 2 && !fs.existsSync(outsideFile), 'refuses an absolute path outside the project')
  fs.symlinkSync(path.dirname(KIT), path.join(statesDir, 'link'))
  outside.output = 'app/data/states/link/outside.html'
  fs.writeFileSync(path.join(KIT, outsideModel), JSON.stringify(outside))
  const linked = run(outsideModel, ['--build'])
  check(linked.code === 2 && !fs.existsSync(outsideFile), 'refuses to write through a link to outside the project')

  fs.symlinkSync(outsideFile, path.join(pagesDir, 'broken.html'))
  outside.output = 'app/views/states/broken.html'
  fs.writeFileSync(path.join(KIT, outsideModel), JSON.stringify(outside))
  const broken2 = run(outsideModel, ['--build'])
  check(broken2.code === 2 && !fs.existsSync(outsideFile), 'refuses to write through a broken link')

  // Never replaces a page it did not build
  fs.writeFileSync(handWritten, '<h1>[A page someone wrote]</h1>\n')
  outside.output = 'app/views/hand-written.html'
  fs.writeFileSync(path.join(KIT, outsideModel), JSON.stringify(outside))
  const replaced = run(outsideModel, ['--build'])
  check(replaced.code === 2 && /did not build/.test(replaced.out) && fs.readFileSync(handWritten, 'utf8').includes('A page someone wrote'), 'never replaces a page it did not build')

  // Links that would leave the prototype or run script become "#"
  const links = JSON.parse(fs.readFileSync(path.join(KIT, model), 'utf8'))
  links.sources[0].href = 'javascript:alert(1)'
  links.sources[1].href = '/\t/other.example/x'
  links.output = 'app/views/states/links.html'
  const linksModel = 'app/data/states/links.model.json'
  fs.writeFileSync(path.join(KIT, linksModel), JSON.stringify(links))
  run(linksModel, ['--build'])
  const linksPage = fs.readFileSync(path.join(pagesDir, 'links.html'), 'utf8')
  check(!/javascript:/i.test(linksPage) && !linksPage.includes('other.example'), 'drops links that run script or leave the prototype')

  // Refuses an adapter out of step with its model
  const extra = JSON.parse(fs.readFileSync(path.join(KIT, model), 'utf8'))
  extra.cases.push({ id: 'C99', label: '[New scenario]', view: 'raw', why: '', prov: [] })
  const extraModel = 'app/data/states/extra.model.json'
  fs.writeFileSync(path.join(KIT, extraModel), JSON.stringify(extra))
  const drift = run(extraModel)
  check(drift.code === 2 && /C99/.test(drift.out), 'refuses a model with a scenario the adapter has no function for')

  if (browser) await browser.close()
  browser = null
  cleanUp()
  console.log('\nmodel-data-states works in a brand-new kit.')
})().catch(function (e) { console.error(e); cleanUp(); process.exit(1) })
