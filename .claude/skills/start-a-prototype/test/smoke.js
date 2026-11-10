#!/usr/bin/env node
/*
 * smoke.js — prove what start-a-prototype tells Claude holds in a brand-new
 * GOV.UK Prototype Kit. Run by the skills repo's scripts/test-in-new-kit.js,
 * which sets:
 *
 *   KIT_DIR         the new kit (prototype running)
 *   SKILL_DIR       this skill as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * Checks the Node.js version the skill asks for matches the kit, the
 * templates are valid and point at the kit's own scripts, and that a journey
 * built the way the starter CLAUDE.md says works: GOV.UK macros without an
 * import, answers saved under the field's name, and a branch in routes.js.
 * Exits non-zero on the first failure.
 */
const fs = require('fs')
const path = require('path')

const KIT = process.env.KIT_DIR
const SKILL = process.env.SKILL_DIR
const URL = process.env.PROTOTYPE_URL
if (!KIT || !SKILL || !URL) { console.error('Set KIT_DIR, SKILL_DIR and PROTOTYPE_URL'); process.exit(1) }
// This test submits forms, so only ever to a prototype on this computer
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(URL)) { console.error('PROTOTYPE_URL must be a local address'); process.exit(1) }
// Only ever run inside a kit made by the skills repo's test runner: this test
// adds pages and a route to the kit.
if (!fs.existsSync(path.join(KIT, '.skills-new-kit'))) { console.error('KIT_DIR is not a kit made by scripts/test-in-new-kit.js: refusing to change it'); process.exit(1) }

function check (ok, what) {
  console.log((ok ? '  ✓ ' : '  ✗ ') + what)
  if (!ok) process.exit(1)
}
const read = function (f) { return fs.readFileSync(f, 'utf8') }

// 1. The skill asks for the Node.js version the kit needs
const kitPkg = JSON.parse(read(path.join(KIT, 'node_modules/govuk-prototype-kit/package.json')))
const needs = parseInt(String((kitPkg.engines || {}).node).replace(/[^0-9]/g, ' ').trim().split(/\s+/)[0], 10)
const skill = read(path.join(SKILL, 'SKILL.md'))
check(new RegExp('Node\\.js ' + needs + ' or later').test(skill), 'SKILL.md asks for Node.js ' + needs + ' or later, as the kit needs (' + kitPkg.engines.node + ')')

// 2. The templates are valid and match the kit
const launch = JSON.parse(read(path.join(SKILL, 'templates/launch.json')))
const conf = launch.configurations && launch.configurations[0]
const projectPkg = JSON.parse(read(path.join(KIT, 'package.json')))
check(conf && conf.runtimeExecutable === 'npm' && conf.runtimeArgs.join(' ') === 'run dev' && projectPkg.scripts && projectPkg.scripts.dev,
  'launch.json runs "npm run dev", which the kit defines')
check('serviceName' in JSON.parse(read(path.join(KIT, 'app/config.json'))), 'app/config.json has the serviceName the skill sets')
check(/layouts\/main\.html/.test(read(path.join(SKILL, 'templates/CLAUDE.md'))) && fs.existsSync(path.join(KIT, 'app/views/layouts/main.html')),
  'the layout CLAUDE.md names is in the kit')

// The review agents the skill copies in, and the CLAUDE.md that runs them
const claudeMd = read(path.join(SKILL, 'templates/CLAUDE.md'))
check(/## About this prototype/.test(claudeMd) && /## Checks/.test(claudeMd), 'CLAUDE.md has the "About this prototype" and "Checks" sections')
;['design-reviewer', 'content-designer', 'front-end-engineer', 'route-checker'].forEach(function (a) {
  const f = path.join(SKILL, 'templates/agents', a + '.md')
  check(fs.existsSync(f) && new RegExp('^---\\nname: ' + a + '\\n').test(read(f)) && claudeMd.indexOf('`' + a + '`') !== -1,
    'agent ' + a + ' is packaged with a name and CLAUDE.md says when to run it')
})

// 3. A journey built the way CLAUDE.md says
const page = function (body) { return '{% extends "layouts/main.html" %}\n{% block content %}\n' + body + '\n{% endblock %}\n' }
const files = {
  'app/views/sap-smoke/name.html': page(
    '<form method="post" action="/sap-smoke/licence" novalidate>\n' +
    '{{ govukInput({ label: { text: "[Heading]", classes: "govuk-label--l", isPageHeading: true }, id: "sap-full-name", name: "sap-full-name" }) }}\n' +
    '{{ govukButton({ text: "Continue" }) }}\n</form>'),
  'app/views/sap-smoke/licence.html': page(
    '<form method="post" action="/sap-smoke/branch" novalidate>\n' +
    '{{ govukRadios({ name: "sap-has-licence", fieldset: { legend: { text: "[Heading]", isPageHeading: true } }, items: [{ value: "yes", text: "Yes" }, { value: "no", text: "No" }] }) }}\n' +
    '{{ govukButton({ text: "Continue" }) }}\n</form>'),
  'app/views/sap-smoke/check.html': page('<p class="govuk-body" id="answer">{{ data[\'sap-full-name\'] }}</p>'),
  'app/views/sap-smoke/no-licence.html': page('<p class="govuk-body" id="answer">No licence</p>')
}
Object.keys(files).forEach(function (f) {
  fs.mkdirSync(path.dirname(path.join(KIT, f)), { recursive: true })
  fs.writeFileSync(path.join(KIT, f), files[f])
})
const routes = path.join(KIT, 'app/routes.js')
if (!/sap-smoke/.test(read(routes))) {
  fs.appendFileSync(routes, "\nrouter.post('/sap-smoke/branch', function (req, res) {\n" +
    "  res.redirect(req.session.data['sap-has-licence'] === 'no' ? '/sap-smoke/no-licence' : '/sap-smoke/check')\n})\n")
}

// Playwright comes from the kit, as the skill's scripts would load it
const { chromium } = require('module').createRequire(path.join(KIT, 'package.json'))('playwright')

// Adding files under app/ restarts the kit, so a load is retried for a while
async function load (page, url) {
  let last = null
  for (let i = 0; i < 40; i++) {
    try {
      const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 10000 })
      if (res) { last = res; if (res.status() === 200) return res }
    } catch (e) {}
    await new Promise(function (resolve) { setTimeout(resolve, 1000) })
  }
  return last
}

async function answer (page, name, licence) {
  await load(page, URL + '/sap-smoke/name')
  await page.fill('#sap-full-name', name)
  await Promise.all([page.waitForURL('**/sap-smoke/licence'), page.click('button.govuk-button')])
  await page.check('input[name="sap-has-licence"][value="' + licence + '"]')
  await Promise.all([page.waitForNavigation(), page.click('button.govuk-button')])
  return page.textContent('#answer')
}

;(async function () {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  // The kit's live reload would keep interrupting loads after its restart
  await page.route('**/browser-sync/**', function (route) { route.abort() })
  try {
    const first = await load(page, URL + '/sap-smoke/name')
    check(first && first.status() === 200 && await page.$('#sap-full-name') && await page.$('button.govuk-button'),
      'GOV.UK macros render without an import')
    // Routes are read when the kit starts, so wait for the restart to pick the branch up
    let shown = null
    for (let i = 0; i < 20 && shown === null; i++) {
      try { shown = (await answer(page, 'Sam Example', 'yes')).trim() } catch (e) { await new Promise(function (resolve) { setTimeout(resolve, 1000) }) }
    }
    check(shown === 'Sam Example', 'an answer is saved under the field name and shown on a later page')
    check((await answer(page, 'Sam Example', 'no')).trim() === 'No licence', 'a router.post in routes.js branches on the answer')
  } finally {
    await browser.close()
  }
})().catch(function (e) { console.error('  ✗ ' + e.message); process.exit(1) })
