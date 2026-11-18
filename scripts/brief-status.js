#!/usr/bin/env node
/**
 * Where each open brief is, and its next step.
 *
 * Reads briefs/*.md (not the template, not status: done), works out the
 * stage from the status line and which sections still match the template,
 * and prints the next step. Run as a Claude Code UserPromptSubmit hook, its
 * output reaches Claude with every message, so Claude can prompt the user.
 * Prints nothing when no brief is open. Never fails the prompt.
 *
 * Usage: node scripts/brief-status.js
 */
const fs = require('fs')
const path = require('path')

const DIR = path.join(__dirname, '..', 'briefs')
const NAMES = { 1: 'Context and goal', 2: 'Scenarios', 3: 'Approach', 4: 'Content', 5: 'Plan', 6: 'Verification' }
const norm = s => s.replace(/\s+/g, ' ').trim()

// Section number → its text, from "## N. Heading" to the next "## ".
function sections (md) {
  const out = {}
  for (const part of md.split(/^## /m).slice(1)) {
    const m = /^(\d+)\./.exec(part)
    if (m) out[m[1]] = norm(part.replace(/^[^\n]*\n/, ''))
  }
  return out
}

// shortcut: a section counts as not started only while it is identical to the template; half-filled tables are not detected
function nextStep (file, md, template) {
  const status = (/^status:\s*(\w+)/m.exec(md) || [])[1] || 'draft'
  const title = (/^title:\s*(.+)$/m.exec(md) || [])[1] || file
  const slug = file.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.md$/, '')
  const mine = sections(md)
  const blank = sections(template)
  const notStarted = n => !mine[n] || mine[n] === blank[n]
  const scenarios = (md.match(/^\|\s*(S\d+)\s*\|\s*[^|\s]/gm) || []).map(r => /S\d+/.exec(r)[0])
  let step
  if (status === 'draft') {
    const n = [1, 2, 3, 4, 5].find(notStarted)
    step = n
      ? `section ${n} (${NAMES[n]}) — ask the user the questions that fill it`
      : 'check every row in Scenarios, Content and Plan is filled in or marked Placeholder or Assumption, then ask the user to agree the brief'
  } else if (status === 'agreed') {
    step = `capture "npm run snapshot capture before-${slug}", set status: building, then build only what section 5 lists`
  } else if (status === 'building') {
    step = notStarted(6)
      ? `verify — npm test, "npm run snapshot capture after-${slug}" and compare with before-${slug}, node scripts/check-copy.js, walk ${scenarios.length ? scenarios.join(', ') : 'each scenario'}, open the pages; record results in section 6`
      : 'close — set status: done, commit with a "Brief: briefs/' + file + '" line, offer a change record once'
  } else {
    return null
  }
  return `- ${title} (briefs/${file}) — stage: ${status}. Next: ${step}.`
}

function report (dir) {
  if (!fs.existsSync(dir)) return ''
  const template = fs.readFileSync(path.join(dir, '_template.md'), 'utf8')
  const lines = fs.readdirSync(dir)
    .filter(f => f.endsWith('.md') && !f.startsWith('_'))
    .map(f => nextStep(f, fs.readFileSync(path.join(dir, f), 'utf8'), template))
    .filter(Boolean)
  if (!lines.length) return ''
  return 'Open briefs:\n' + lines.join('\n') +
    '\nIf the user\'s message is about this work, start your reply by saying which stage it is at and what comes next, and stop at any stage that needs their agreement. If it is about something else, mention the open brief in one line at the end.\n'
}

// One line on feature assessments (/assessments), so where each feature is up
// to is in view without opening the page. Brief 2026-11-18-feature-assessments.
function assessmentsLine () {
  const features = require('../app/utils/find-assessments').findAssessments()
  const ready = features.filter(f => f.ready).length
  const recheck = features.filter(f => f.thing.status === 'recheck' || f.way.status === 'recheck' ||
    f.thing.children.concat(f.way.children).some(c => c.changed === true)).map(f => f.title)
  return `Assessments (/assessments): ${ready} of ${features.length} features ready for build` +
    (recheck.length ? `; changed since last assessed: ${recheck.join(', ')}` : '') +
    '. Any audit, gap check, scenarios run or accessibility check updates a child listed in app/docs/_assessments.json, never a new doc.\n'
}

if (require.main === module) {
  try { process.stdout.write(report(DIR)) } catch (e) { /* never block a prompt */ }
  try { process.stdout.write(assessmentsLine()) } catch (e) { /* never block a prompt */ }
}

module.exports = { nextStep, sections }
