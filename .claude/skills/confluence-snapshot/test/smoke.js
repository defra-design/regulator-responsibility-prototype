#!/usr/bin/env node
/*
 * smoke.js — prove confluence-snapshot's scripts work in a brand-new GOV.UK
 * Prototype Kit. Run by the skills repo's scripts/test-in-new-kit.js, which
 * sets:
 *
 *   KIT_DIR         the new kit (prototype running)
 *   SKILL_DIR       this skill as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * Adds a page with a form to the kit, captures it with capture-pages.js into a
 * folder outside the project, runs a scenario through capture-scenario.js that
 * fills the form in, then builds the Word document and the HTML preview from a
 * manifest. Checks the document is a valid ZIP whose entries pass their CRCs
 * and whose XML is well formed with an apostrophe in an image name, that it
 * holds both screenshots with their own ids, and that the preview embeds them.
 * Checks both capture scripts refuse an address that is not this computer and
 * stop a page leaving the prototype, that a missing image is reported, that
 * the builders refuse to write inside the project, and that no project file
 * changed. Exits non-zero on the first failure.
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const zlib = require('zlib')
const crypto = require('crypto')
const { spawnSync } = require('child_process')

const KIT = process.env.KIT_DIR
const SKILL = process.env.SKILL_DIR
const URL = process.env.PROTOTYPE_URL
if (!KIT || !SKILL || !URL) { console.error('Set KIT_DIR, SKILL_DIR and PROTOTYPE_URL'); process.exit(1) }
// Only ever run inside a kit made by the skills repo's test runner: this test
// adds a page to the kit.
if (!fs.existsSync(path.join(KIT, '.skills-new-kit'))) { console.error('KIT_DIR is not a kit made by scripts/test-in-new-kit.js: refusing to change it'); process.exit(1) }

function check (ok, what) {
  console.log((ok ? '  ✓ ' : '  ✗ ') + what)
  if (!ok) process.exit(1)
}

const TITLE = "Apply for a licence: the applicant's screens"
const pageFile = 'app/views/cs-smoke/start.html'
fs.mkdirSync(path.dirname(path.join(KIT, pageFile)), { recursive: true })
// The kit stores a posted form and redirects back to the page, so the page
// can show what was entered
fs.writeFileSync(path.join(KIT, pageFile), '{% extends "layouts/main.html" %}\n{% block content %}\n<h1 class="govuk-heading-l">Apply for a licence</h1>\n' +
  '{% if data["full-name"] %}<p class="govuk-body" id="entered">Entered: {{ data["full-name"] }}</p>{% endif %}\n' +
  '<form method="post"><div class="govuk-form-group"><label class="govuk-label" for="full-name">Full name</label>' +
  '<input class="govuk-input" id="full-name" name="full-name" type="text"></div>' +
  '<button class="govuk-button" type="submit">Continue</button></form>\n' +
  '<p class="govuk-body"><a class="govuk-link" id="away-tab" href="/cs-smoke/away" target="_blank" rel="noopener">Open in a new tab</a></p>\n{% endblock %}\n')

// A route that leaves the prototype, to prove a redirect is stopped
fs.appendFileSync(path.join(KIT, 'app', 'routes.js'), "\nrouter.get('/cs-smoke/away', function (req, res) { res.redirect('https://example.com/') })\n")

// A fingerprint of every file under app/, to prove the scripts change nothing
function fingerprint () {
  const hash = crypto.createHash('sha256')
  ;(function walk (dir) {
    fs.readdirSync(dir, { withFileTypes: true }).sort(function (a, b) { return a.name < b.name ? -1 : 1 }).forEach(function (e) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p); else hash.update(p + fs.readFileSync(p))
    })
  })(path.join(KIT, 'app'))
  return hash.digest('hex')
}
const before = fingerprint()
// Adding the page restarts the kit; give it time to settle before capturing
spawnSync('sleep', ['10'])

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-smoke-'))
process.on('exit', function () { fs.rmSync(out, { recursive: true, force: true }) })

function run (script, args, env) {
  const r = spawnSync('node', [path.join(SKILL, script)].concat(args), { cwd: KIT, env: Object.assign({}, process.env, { PROTOTYPE_URL: URL }, env || {}), encoding: 'utf8' })
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') }
}

// ---- capture-pages.js ----
// Adding a page restarts the kit, so the capture is retried for a while
const pagesJson = path.join(out, 'pages.json')
fs.writeFileSync(pagesJson, JSON.stringify([{ name: '01-start', url: '/cs-smoke/start' }]))
let cap = null
for (let i = 0; i < 12; i++) {
  cap = run('capture-pages.js', [pagesJson, out])
  if (cap.code === 0) break
  spawnSync('sleep', ['5'])
}
check(cap.code === 0, 'capture-pages.js captures a page from the kit' + (cap.code === 0 ? '' : ':\n' + cap.out))
const png = path.join(out, '01-start.png')
const head = fs.existsSync(png) ? fs.readFileSync(png).slice(0, 8).toString('latin1') : ''
check(head === '\x89PNG\r\n\x1a\n', 'the screenshot is a PNG')

const away = run('capture-pages.js', [pagesJson, out], { PROTOTYPE_URL: 'https://example.com' })
check(away.code === 1 && /only on this computer/.test(away.out), 'refuses to capture an address that is not this computer')
const signedIn = run('capture-pages.js', [pagesJson, out], { PROTOTYPE_URL: URL.replace('://', '://user:secret@') })
check(signedIn.code === 1 && /username or password/.test(signedIn.out) && !/secret/.test(signedIn.out), 'refuses an address carrying sign-in details, without printing them')
const badPages = path.join(out, 'bad.json')
fs.writeFileSync(badPages, JSON.stringify([{ name: '02', url: 'https://example.com/' }]))
check(run('capture-pages.js', [badPages, out]).code === 1, 'refuses a page address that is not a path')
const noPage = path.join(out, 'none.json')
fs.writeFileSync(noPage, JSON.stringify([{ name: '03', url: '/cs-smoke/nowhere?token=SECRET123#frag' }]))
const none = run('capture-pages.js', [noPage, out])
check(none.code === 1 && /HTTP 404/.test(none.out) && !/SECRET123|#frag/.test(none.out), 'reports a page it could not capture without its query or fragment')
const awayPages = path.join(out, 'away.json')
fs.writeFileSync(awayPages, JSON.stringify([{ name: '04-away', url: '/cs-smoke/away' }]))
let awayRun = null
for (let i = 0; i < 12; i++) {
  awayRun = run('capture-pages.js', [awayPages, out])
  if (!/ERR_CONNECTION_REFUSED|ERR_FAILED|ERR_CONNECTION|HTTP 404/.test(awayRun.out)) break
  spawnSync('sleep', ['5'])
}
check(awayRun.code === 1 && /04-away \(\/cs-smoke\/away: Stopped a page leaving the prototype\. It tried to reach: https:\/\/example\.com\)/.test(awayRun.out) && !fs.existsSync(path.join(out, '04-away.png')), 'stops a prototype route that redirects to another site, and takes no screenshot')
check(run('capture-pages.js', [pagesJson, path.join(KIT, 'shots')]).code === 1 && !fs.existsSync(path.join(KIT, 'shots')), 'refuses to save screenshots inside the project')

// ---- capture-scenario.js ----
const scenarios = path.join(out, 'scenarios.js')
fs.writeFileSync(scenarios, "module.exports = [\n" +
  "  { name: 'fills-the-form', run: async function ({ page, base, shot }) {\n" +
  "    await page.goto(base + '/cs-smoke/start', { waitUntil: 'load' })\n" +
  "    await page.fill('#full-name', \"Example O'Neill\")\n" +
  "    await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), page.click('button[type=submit]')])\n" +
  "    if (!(await page.textContent('#entered')).includes(\"Example O'Neill\")) throw new Error('the entered name is not shown')\n" +
  "    await shot(\"02-o'neill-entered\")\n" +
  "  } },\n" +
  "  { name: 'leaves-the-prototype', run: async function ({ page }) {\n" +
  "    await page.goto('https://example.com/')\n" +
  "  } },\n" +
  "  { name: 'redirected-away', run: async function ({ page, base, shot }) {\n" +
  "    await page.goto(base + '/cs-smoke/away').catch(function () {})\n" +
  "    await shot('05-away')\n" +
  "  } },\n" +
  "  { name: 'new-tab-away', run: async function ({ page, base, shot }) {\n" +
  "    await page.goto(base + '/cs-smoke/start', { waitUntil: 'load' })\n" +
  "    const popup = await Promise.all([page.context().waitForEvent('page'), page.click('#away-tab')]).then(function (r) { return r[0] })\n" +
  "    await popup.waitForTimeout(3000)\n" +
  "    if (popup.url() !== 'about:blank') throw new Error('the new tab is on ' + popup.url())\n" +
  "    await shot('06-new-tab')\n" +
  "  } }\n" +
  ']\n')
// The kit may still be restarting, so a run that could not connect is retried
let scen = null
for (let i = 0; i < 12; i++) {
  scen = run('capture-scenario.js', [scenarios, out])
  if (!/ERR_CONNECTION_REFUSED|ERR_FAILED|ERR_CONNECTION/.test(scen.out)) break
  spawnSync('sleep', ['5'])
}
check(/✓ fills-the-form → 02-o'neill-entered/.test(scen.out), 'capture-scenario.js runs a scenario that fills in a form and screenshots the result' + (scen.out.includes('fills-the-form →') ? '' : ':\n' + scen.out))
check(scen.code === 1 && /✗ leaves-the-prototype \(Stopped a page leaving the prototype\. It tried to reach: https:\/\/example\.com\)/.test(scen.out), 'it stops a scenario leaving the prototype and reports it')
check(/✗ redirected-away \(Stopped a page leaving the prototype\. It tried to reach: https:\/\/example\.com\)/.test(scen.out) && !fs.existsSync(path.join(out, '05-away.png')), 'it stops a redirect to another site and takes no screenshot')
check(/✗ new-tab-away \(Stopped a page leaving the prototype\. It tried to reach: https:\/\/example\.com\)/.test(scen.out) && !fs.existsSync(path.join(out, '06-new-tab.png')), 'it empties a new tab that a redirect took to another site, and takes no screenshot')
check(run('capture-scenario.js', [scenarios, path.join(KIT, 'shots')]).code === 1 && !fs.existsSync(path.join(KIT, 'shots')), 'it refuses to save screenshots inside the project')
check(fs.existsSync(path.join(out, "02-o'neill-entered.png")), 'the scenario screenshot was saved')
check(run('capture-scenario.js', [scenarios, out], { PROTOTYPE_URL: 'https://example.com' }).code === 1, 'it refuses an address that is not this computer')

// ---- the manifest: two image rows, one heading-only row, one missing image ----
const manifest = path.join(out, 'manifest.json')
fs.writeFileSync(manifest, JSON.stringify({
  title: TITLE,
  intro: 'Captured from the prototype on this computer.',
  rows: [
    { image: '01-start.png', state: 'Start page', description: 'The first page of the journey.', status: 'Baseline' },
    { image: "02-o'neill-entered.png", state: "Name entered", description: 'After the applicant sends their name: <not markup> & "quoted".', status: 'Success' },
    { state: 'Errors', description: 'What happens when the form is sent empty.' },
    { image: '99-missing.png', state: 'Missing', description: 'Not captured yet.', status: 'Gap' }
  ]
}))

const docx = run('build-confluence-docx.js', [manifest])
check(docx.code === 0 && /images embedded: 2/.test(docx.out), 'build-confluence-docx.js embeds both images' + (docx.code === 0 ? '' : ':\n' + docx.out))
check(/MISSING images \(1\): 99-missing\.png/.test(docx.out), 'it reports the missing image')
const html = run('build-confluence-doc.js', [manifest])
check(html.code === 0 && /images embedded: 2/.test(html.out) && /MISSING images \(1\)/.test(html.out), 'build-confluence-doc.js embeds both images and reports the missing one')
check(run('build-confluence-docx.js', [manifest, path.join(KIT, 'confluence.docx')]).code === 1 && !fs.existsSync(path.join(KIT, 'confluence.docx')), 'the Word builder refuses to write inside the project')
check(run('build-confluence-doc.js', [manifest, path.join(KIT, 'app', 'confluence.html')]).code === 1 && !fs.existsSync(path.join(KIT, 'app', 'confluence.html')), 'the HTML builder refuses to write inside the project')
const escaping = path.join(out, 'escaping.json')
fs.writeFileSync(escaping, JSON.stringify({ title: 'x', rows: [{ image: '../outside.png', state: 'x' }] }))
check(run('build-confluence-docx.js', [escaping]).code === 1 && run('build-confluence-doc.js', [escaping]).code === 1, 'both builders refuse an image outside the images folder')

// ---- the Word document: a ZIP whose entries pass their CRCs, well-formed XML, both images ----
const CRC_TABLE = (function () {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0 }
  return t
})()
function crc32 (buf) { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0 }
function unzip (buf) {
  const entries = {}
  let pos = 0
  while (pos + 30 <= buf.length && buf.readUInt32LE(pos) === 0x04034b50) {
    const method = buf.readUInt16LE(pos + 8)
    const crc = buf.readUInt32LE(pos + 14)
    const compSize = buf.readUInt32LE(pos + 18)
    const nameLen = buf.readUInt16LE(pos + 26)
    const extraLen = buf.readUInt16LE(pos + 28)
    const name = buf.toString('utf8', pos + 30, pos + 30 + nameLen)
    const start = pos + 30 + nameLen + extraLen
    const comp = buf.slice(start, start + compSize)
    const data = method === 8 ? zlib.inflateRawSync(comp) : comp
    entries[name] = { data: data, crcOk: crc32(data) === crc }
    pos = start + compSize
  }
  return entries
}
// Well formed enough for Word: every tag has balanced, quoted attributes and
// tags nest; text holds no bare < or &
function wellFormed (xml) {
  const body = xml.replace(/^<\?xml[^>]*\?>/, '')
  const tag = /^<(\/?)([\w:.-]+)((?:\s+[\w:.-]+=(?:'[^'<&]*(?:&(?:amp|lt|gt|quot|apos|#\d+);[^'<&]*)*'|"[^"<&]*(?:&(?:amp|lt|gt|quot|apos|#\d+);[^"<&]*)*"))*)\s*(\/?)>/
  const text = /^[^<&]*(?:&(?:amp|lt|gt|quot|apos|#\d+);[^<&]*)*/
  const stack = []
  let rest = body
  while (rest.length) {
    if (rest[0] === '<') {
      const m = rest.match(tag)
      if (!m) return 'bad tag at: ' + rest.slice(0, 80)
      if (m[1]) { if (stack.pop() !== m[2]) return 'mismatched close </' + m[2] + '>' } else if (!m[4]) stack.push(m[2])
      rest = rest.slice(m[0].length)
    } else {
      const m = rest.match(text)
      if (!m[0].length) return 'bad text at: ' + rest.slice(0, 80)
      rest = rest.slice(m[0].length)
    }
  }
  return stack.length ? 'unclosed <' + stack.join(', ') + '>' : null
}
const zipBuf = fs.readFileSync(path.join(out, 'confluence.docx'))
check(zipBuf.readUInt32LE(0) === 0x04034b50, 'confluence.docx is a ZIP')
const entries = unzip(zipBuf)
const names = Object.keys(entries)
check(names.every(function (n) { return entries[n].crcOk }), 'every entry passes its CRC (' + names.length + ' entries)')
check(names.includes('word/document.xml') && names.includes('[Content_Types].xml') && names.includes('word/media/image1.png') && names.includes('word/media/image2.png'), 'it holds the document, content types and both screenshots')
check(Buffer.compare(entries['word/media/image1.png'].data, fs.readFileSync(png)) === 0, 'the first embedded screenshot is the captured one, byte for byte')
const doc = entries['word/document.xml'].data.toString('utf8')
names.filter(function (n) { return /\.(xml|rels)$/.test(n) }).forEach(function (n) {
  const problem = wellFormed(entries[n].data.toString('utf8'))
  check(!problem, n + ' is well-formed XML' + (problem ? ': ' + problem : ''))
})
check(doc.includes(esc(TITLE)) && doc.includes('Start page') && doc.includes(esc('After the applicant sends their name: <not markup> & "quoted".')), 'the document carries the manifest words, escaped')
check(/<wp:docPr id='1' name='01-start\.png'\/>/.test(doc) && /<wp:docPr id='2' name='02-o&apos;neill-entered\.png'\/>/.test(doc), 'each image has its own id and an escaped name')
check(/r:embed='rIdImg1'/.test(doc) && /r:embed='rIdImg2'/.test(doc) && /\[image not found: 99-missing\.png\]/.test(doc), 'the document places both images and marks the missing one')
check(/<w:tblGrid>(<w:gridCol w:w='\d+'\/>){4}<\/w:tblGrid>/.test(doc), 'the summary table declares its four columns')
function esc (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;') }

const preview = fs.readFileSync(path.join(out, 'confluence.html'), 'utf8')
check((preview.match(/data:image\/png;base64,/g) || []).length === 2 && preview.includes('the applicant&#39;s screens'), 'confluence.html embeds both images and escapes the title')
check(/image not found: 99-missing\.png/.test(preview), 'the preview marks the missing image')
check(fingerprint() === before, 'changed no file in the kit')
