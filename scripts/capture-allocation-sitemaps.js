#!/usr/bin/env node
/*
 * Rebuild the CoC allocation sitemap — one page, one map per persona (admin
 * user, basic user):
 *   /docs/certificates-of-compliance/audits/allocation-sitemap-csoc
 *
 * Re-run this whenever the allocation journey's content or layout changes so
 * the sitemap stays current. The page is drawn from its model,
 * app/docs/certificates-of-compliance/audits/allocation-sitemap-csoc.sitemap.json:
 * this captures the user flows the model lists in "captures" (the allocation
 * user flows, plus the extra screens no flow reaches) with the userflow-diagram
 * skill, then builds the page with the sitemap-diagram skill. Screenshots are
 * written to app/assets/images/docs/allocation-sitemap-csoc/.
 *
 * Requires: npm run dev (server at http://localhost:3000) + playwright installed.
 * Usage:
 *   node scripts/capture-allocation-sitemaps.js                 # capture and build
 *   node scripts/capture-allocation-sitemaps.js --reuse-images  # rebuild the page, same screenshots
 */
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFileSync } = require('child_process')

const ROOT = path.join(__dirname, '..')
const SKILLS = path.join(ROOT, '.claude', 'skills')
const MODEL = path.join(ROOT, 'app/docs/certificates-of-compliance/audits/allocation-sitemap-csoc.sitemap.json')
const DOC = MODEL.replace(/\.sitemap\.json$/, '.html')

function run (script, args, env) {
  execFileSync('node', [path.join(SKILLS, script)].concat(args), {
    cwd: ROOT, stdio: 'inherit', env: Object.assign({}, process.env, env)
  })
}

if (process.argv.includes('--reuse-images')) {
  run('sitemap-diagram/build-sitemap.js', [MODEL, '--reuse-images', DOC])
} else {
  const captures = JSON.parse(fs.readFileSync(MODEL, 'utf8')).captures
  const dirs = captures.map(function (rel) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'allocation-sitemap-'))
    // the tiles are downscaled anyway, so capture at 1x
    run('userflow-diagram/capture-flow.js', [path.resolve(path.dirname(MODEL), rel), dir], { CAPTURE_SCALE: '1' })
    return dir
  })
  run('sitemap-diagram/build-sitemap.js', [MODEL].concat(dirs))
  dirs.forEach(function (dir) { fs.rmSync(dir, { recursive: true, force: true }) })
}
