#!/usr/bin/env node
/*
 * smoke.js — prove what include-or-macro says holds in a brand-new GOV.UK
 * Prototype Kit. Run by the skills repo's scripts/test-in-new-kit.js, which
 * sets:
 *
 *   KIT_DIR         the new kit (prototype running)
 *   SKILL_DIR       this skill as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * Checks that govuk-frontend's own macros have the macro + template shape the
 * skill tells Claude to copy; builds a macro that way, imports a GOV.UK
 * Frontend macro explicitly inside it, calls it twice on one page and checks
 * each call shows its own data; and proves the trap is real: the same template
 * without the import fails to render. Exits non-zero on the first failure.
 */
const fs = require('fs')
const path = require('path')

const KIT = process.env.KIT_DIR
const SKILL = process.env.SKILL_DIR
const URL = process.env.PROTOTYPE_URL
if (!KIT || !SKILL || !URL) { console.error('Set KIT_DIR, SKILL_DIR and PROTOTYPE_URL'); process.exit(1) }
// Only ever run inside a kit made by the skills repo's test runner: this test
// adds pages to the kit.
if (!fs.existsSync(path.join(KIT, '.skills-new-kit'))) { console.error('KIT_DIR is not a kit made by scripts/test-in-new-kit.js: refusing to change it'); process.exit(1) }

function check (ok, what) {
  console.log((ok ? '  ✓ ' : '  ✗ ') + what)
  if (!ok) process.exit(1)
}

// 1. The convention the skill copies is really what govuk-frontend ships
const tableMacro = fs.readFileSync(path.join(KIT, 'node_modules/govuk-frontend/dist/govuk/components/table/macro.njk'), 'utf8')
check(/\{% macro govukTable\(params\) %\}\s*\{%-? include "\.\/template\.njk" -?%\}\s*\{% endmacro %\}/.test(tableMacro.trim()),
  'govuk-frontend table macro is a macro + template pair taking one params object')

// 2. A macro built the skill's way, importing the GOV.UK Frontend macro it uses
const page = function (body) { return '{% extends "layouts/main.html" %}\n{% block content %}\n' + body + '\n{% endblock %}\n' }
const template = function (withImport) {
  return (withImport ? '{% from "govuk/components/table/macro.njk" import govukTable %}\n' : '') +
    '{# params: caption (string), rows (array of [label, value]) #}\n' +
    '{{ govukTable({ caption: params.caption, captionClasses: "govuk-table__caption--m", rows: params.rows }) }}\n'
}
const files = {
  'app/views/macros/iom-card/macro.njk': '{% macro iomCard(params) %}{%- include "./template.njk" -%}{% endmacro %}\n',
  'app/views/macros/iom-card/template.njk': template(true),
  'app/views/macros/iom-card-no-import/macro.njk': '{% macro iomCardNoImport(params) %}{%- include "./template.njk" -%}{% endmacro %}\n',
  'app/views/macros/iom-card-no-import/template.njk': template(false),
  'app/views/iom-smoke/twice.html': page(
    '{% from "macros/iom-card/macro.njk" import iomCard %}\n' +
    '<h1 class="govuk-heading-l">Apply for a licence</h1>\n' +
    '{{ iomCard({ caption: "Your details", rows: [[{ text: "Name" }, { text: "Example Applicant" }]] }) }}\n' +
    '{{ iomCard({ caption: "Your licence", rows: [[{ text: "Type" }, { text: "Standard" }]] }) }}'),
  'app/views/iom-smoke/trap.html': page(
    '{% from "macros/iom-card-no-import/macro.njk" import iomCardNoImport %}\n' +
    '{{ iomCardNoImport({ caption: "Your details", rows: [[{ text: "Name" }, { text: "Example Applicant" }]] }) }}')
}
Object.keys(files).forEach(function (f) {
  fs.mkdirSync(path.dirname(path.join(KIT, f)), { recursive: true })
  fs.writeFileSync(path.join(KIT, f), files[f])
})

// Playwright comes from the kit, as the skill's scripts would load it
const { chromium } = require('module').createRequire(path.join(KIT, 'package.json'))('playwright')

// Adding files under app/ restarts the kit, so a load is retried for a while
async function load (page, url) {
  let last = null
  for (let i = 0; i < 40; i++) {
    try {
      const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 10000 })
      if (res) { last = res; if (res.status() === 200 || res.status() >= 500) return res }
    } catch (e) {}
    await new Promise(function (resolve) { setTimeout(resolve, 1000) })
  }
  return last
}

;(async function () {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  // The kit's live reload would keep interrupting loads after its restart
  await page.route('**/browser-sync/**', function (route) { route.abort() })
  try {
    const twice = await load(page, URL + '/iom-smoke/twice')
    check(twice && twice.status() === 200, 'a page calling the macro twice renders')
    const captions = await page.$$eval('.govuk-table__caption', function (els) { return els.map(function (e) { return e.textContent.trim() }) })
    check(JSON.stringify(captions) === JSON.stringify(['Your details', 'Your licence']), 'each call shows its own data, in order: ' + captions.join(', '))
    const cells = await page.$$eval('.govuk-table__cell', function (els) { return els.map(function (e) { return e.textContent.trim() }) })
    check(cells.includes('Example Applicant') && cells.includes('Standard'), 'both tables carry their own rows')

    // The trap: the same template without the explicit import cannot render
    const trap = await load(page, URL + '/iom-smoke/trap')
    const body = await page.content()
    check(trap && (trap.status() !== 200 || /govukTable/.test(body)) && !/Example Applicant/.test(body),
      'without the import, the imported macro cannot call govukTable (status ' + (trap ? trap.status() : 'none') + ')')
  } finally {
    await browser.close()
  }
})().catch(function (e) { console.error('  ✗ ' + e.message); process.exit(1) })
