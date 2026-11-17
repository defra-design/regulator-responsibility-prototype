#!/usr/bin/env node
/*
 * smoke.js — prove what refine-a-feature relies on holds in a brand-new
 * GOV.UK Prototype Kit. Run by the skills repo's scripts/test-in-new-kit.js,
 * which sets:
 *
 *   KIT_DIR         the new kit (prototype running)
 *   SKILL_DIR       this skill as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * The skill has no scripts, so this checks its instructions: the kit check in
 * "First-time setup" passes in a new kit, the skills and agent it hands work
 * to are installed beside it, the template has every section the
 * instructions name, and every status pill the template uses is one the
 * instructions define. It changes nothing. Exits non-zero on the first
 * failure.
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
const template = read(path.join(SKILL, 'template.md'))

// 1. The kit check in First-time setup passes in a new kit
const pkg = JSON.parse(read(path.join(KIT, 'package.json')))
check(/`package\.json` lists `govuk-prototype-kit`\s+in `dependencies`/.test(skill) && pkg.dependencies && pkg.dependencies['govuk-prototype-kit'],
  'a new kit lists govuk-prototype-kit in dependencies, as First-time setup checks')

// 2. What it hands work to is installed beside it
check(fs.existsSync(path.join(SKILL, '..', 'ready-for-build', 'SKILL.md')) && fs.existsSync(path.join(SKILL, '..', 'accessibility-review', 'SKILL.md')),
  'ready-for-build and accessibility-review are installed beside it')
check(fs.existsSync(path.join(SKILL, '..', '..', 'agents', 'content-designer.md')), 'the content-designer agent comes with the same plugin')
check(fs.existsSync(path.join(SKILL, 'references', 'refinement-practice.md')) && skill.indexOf('references/refinement-practice.md') !== -1,
  'the sources the skill cites are installed with it')

// 3. The template has every section the instructions name
const sections = ['Where it stands', 'What this is', 'User needs', 'Rules the prototype follows', 'Running order', 'Open questions',
  'What the prototype needs to change', 'Since the last pack', 'Assumptions', 'Decisions', 'Split off']
const missing = sections.filter(function (h) { return !new RegExp('^## ' + h + '$', 'm').test(template) })
check(missing.length === 0, 'the template has every section' + (missing.length ? ': missing ' + missing.join(', ') : ''))
check(/^\| Verdict \|/m.test(template) && /^\| Key \|/m.test(template), 'the template opens with a Verdict and a Key')

// 3b. The findings register template has every group the audit step names
const audit = read(path.join(SKILL, 'audit-template.md'))
const groups = ['## To resolve', '### Gaps', '### Needs changing', '### Open questions', '### Left out on purpose: confirm', '### Resolved', '## Later', '## Changed on purpose', '## What the proposal does']
const missingGroups = groups.filter(function (h) { return audit.split('\n').indexOf(h) === -1 })
check(missingGroups.length === 0 && skill.indexOf('audit-template.md') !== -1, 'the findings register template has every group' + (missingGroups.length ? ': missing ' + missingGroups.join(', ') : ''))

// 4. Every pill the template uses is one the instructions define, and the key shows all five
const defined = ['good', 'warn', 'bad', 'neutral', 'info']
check(defined.every(function (c) { return skill.indexOf('`status--' + c + '`') !== -1 }), 'SKILL.md defines the five pill colours')
const used = (template.match(/status status--([a-z]+)/g) || []).map(function (m) { return m.split('--')[1] })
const unknown = used.filter(function (c) { return defined.indexOf(c) === -1 })
check(used.length > 0 && unknown.length === 0, 'the template uses only defined pills' + (unknown.length ? ': ' + unknown.join(', ') : ''))
const key = (template.match(/^\| Key \|.*$/m) || [''])[0]
check(defined.every(function (c) { return key.indexOf('status--' + c) !== -1 }), 'the key shows all five pills')

// 5. Nothing meant only for the project it was built in is left
check((skill + template + audit).indexOf('<!-- repo' + '-only') === -1, 'no project-only blocks are left in the installed skill')
