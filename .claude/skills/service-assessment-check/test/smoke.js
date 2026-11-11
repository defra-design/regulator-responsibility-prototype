#!/usr/bin/env node
/*
 * smoke.js — prove what service-assessment-check relies on holds in a
 * brand-new GOV.UK Prototype Kit. Run by the skills repo's
 * scripts/test-in-new-kit.js, which sets:
 *
 *   KIT_DIR         the new kit (prototype running)
 *   SKILL_DIR       this skill as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * The skill has no scripts, so this checks its instructions: the kit check in
 * "First-time setup" passes in a new kit, the skills and agent it hands work
 * to are installed beside it, the reference has all 14 points with every part
 * the process reads, and every link goes to GOV.UK. It changes nothing.
 * Exits non-zero on the first failure.
 */
const fs = require('fs')
const path = require('path')

const KIT = process.env.KIT_DIR
const SKILL = process.env.SKILL_DIR
if (!KIT || !SKILL || !process.env.PROTOTYPE_URL) { console.error('Set KIT_DIR, SKILL_DIR and PROTOTYPE_URL'); process.exit(1) }

function check (ok, what) {
  console.log((ok ? '  ✓ ' : '  ✗ ') + what)
  if (!ok) process.exit(1)
}
const read = function (f) { return fs.readFileSync(f, 'utf8') }
const skill = read(path.join(SKILL, 'SKILL.md'))
const ref = read(path.join(SKILL, 'references/service-standard.md'))

// 1. The kit check in First-time setup passes in a new kit
const pkg = JSON.parse(read(path.join(KIT, 'package.json')))
check(/`package\.json` lists `govuk-prototype-kit`\s+in `dependencies`/.test(skill) && pkg.dependencies && pkg.dependencies['govuk-prototype-kit'],
  'a new kit lists govuk-prototype-kit in dependencies, as First-time setup checks')

// 2. What it hands work to is installed beside it
check(fs.existsSync(path.join(SKILL, '..', 'ready-for-build', 'SKILL.md')) && fs.existsSync(path.join(SKILL, '..', 'accessibility-review', 'SKILL.md')),
  'ready-for-build and accessibility-review are installed beside it')
check(fs.existsSync(path.join(SKILL, '..', '..', 'agents', 'content-designer.md')), 'the content-designer agent comes with the same plugin')

// 3. The reference has all 14 points, in order, each with what the process reads
const points = ref.split(/\n(?=## Point \d+: )/).slice(1)
check(points.length === 14 && points.every(function (p, i) { return p.indexOf('## Point ' + (i + 1) + ': ') === 0 }), 'the reference has points 1 to 14, in order')
points.forEach(function (p, i) {
  const ok = ['### What it means', '### Check', '### Ask the team', '### Readiness'].every(function (h) { return p.indexOf(h) !== -1 }) &&
    ['Green', 'Amber', 'Red', 'Cannot assess from here'].every(function (r) { return new RegExp('^\\| ' + r + ' \\|', 'm').test(p) })
  if (!ok) check(false, 'point ' + (i + 1) + ' has What it means, Check, Ask the team and a Readiness row for every rating')
})
check(true, 'every point has What it means, Check, Ask the team and a Readiness row for every rating')
check(/Copied from GOV\.UK on \d{1,2} \w+ \d{4}/.test(ref), 'the reference says when it was copied from GOV.UK, for the report to state')

// 4. The statement every doc opens with is there, word for word
check(/This is a readiness check, not a service assessment\.\s+Only an assessment panel can say whether the standard is met\./.test(skill),
  'SKILL.md gives the opening statement word for word')

// 5. Every link goes to GOV.UK: no other site is ever opened
const links = (skill + ref).match(/https?:\/\/[^\s)>"]+/g) || []
const other = links.filter(function (l) { return !/^https:\/\/www\.gov\.uk\//.test(l) })
check(links.length > 0 && other.length === 0, 'every link is to www.gov.uk' + (other.length ? ': ' + other.join(', ') : ''))
