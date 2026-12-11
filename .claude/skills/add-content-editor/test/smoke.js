#!/usr/bin/env node
/*
 * smoke.js — prove add-content-editor works in a brand-new GOV.UK Prototype
 * Kit. Set:
 *
 *   KIT_DIR         the new kit (yaml and Playwright installed, prototype running)
 *   SKILL_DIR       this skill as installed
 *   PROTOTYPE_URL   where the kit is running
 *
 * Makes two pages whose words are in markdown files, adds the editor as
 * SKILL.md says, then edits words in a browser: a value, a list item, the text
 * below the front matter, a shared file and a plain YAML file. Exits non-zero on the first failure.
 */
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const KIT = process.env.KIT_DIR
const SKILL = process.env.SKILL_DIR
const URL = process.env.PROTOTYPE_URL
if (!KIT || !SKILL || !URL) { console.error('Set KIT_DIR, SKILL_DIR and PROTOTYPE_URL'); process.exit(1) }
// Only ever run inside a kit made for tests: this changes its routes and pages
if (!fs.existsSync(path.join(KIT, '.skills-new-kit'))) { console.error('KIT_DIR has no .skills-new-kit file, so it is not a test kit: refusing to change it'); process.exit(1) }

function check (ok, what) {
  console.log((ok ? '  ✓ ' : '  ✗ ') + what)
  if (!ok) throw new Error(what)
}
const write = (file, text) => {
  fs.mkdirSync(path.dirname(path.join(KIT, file)), { recursive: true })
  fs.writeFileSync(path.join(KIT, file), text)
}
const read = file => fs.readFileSync(path.join(KIT, file), 'utf8')
// Put back at the end, so the next skill's test gets the kit as it was
const BEFORE = { 'app/routes.js': read('app/routes.js'), 'app/filters.js': read('app/filters.js') }
const ADDED = ['content/ce', 'app/views/ce', 'app/lib/ce-words.js', 'app/lib/content-editor.js', 'app/lib/content-editor-local.js', 'app/assets/content-editor', 'app/views/includes/content-editor']

// Before anything is changed, so a kit without it is left alone
const { chromium } = require('module').createRequire(path.join(KIT, 'package.json'))('playwright')

;(async function () {
  const browser = await chromium.launch({ headless: true })

  // A small content markdown prototype
  const NAME = `---
# The name page
title: Your name
options:
  # The first option
  - label: "Yes: use it"
    value: 'yes'
  - label: No
    value: 'no'
note: |-
  Line one
  Line two
---

## [Body heading]

[Body text]
`
  write('content/ce/name.md', NAME)
  write('content/ce/shared.md', '---\nbutton: Continue\n---\n')
  // The same words as plain YAML, with no --- lines
  const PLAIN = `# The plain page
title: Plain title
steps:
  - First step # the first
  - Second step
`
  write('content/ce/plain-words.yaml', PLAIN)
  write('app/lib/ce-words.js', `const fs = require('fs')
const YAML = require('yaml')
const { link } = require('./content-editor')
module.exports = function (name) {
  if (name.endsWith('.yaml')) return { words: link('content/' + name, YAML.parse(fs.readFileSync('content/' + name, 'utf8'))) }
  const file = 'content/' + name + '.md'
  const [, front, body] = /^---\\n([\\s\\S]*?)\\n---\\n([\\s\\S]*)$/.exec(fs.readFileSync(file, 'utf8').replace(/\\r/g, ''))
  const words = YAML.parse(front)
  const html = body.trim().split('\\n\\n').map(p => p.startsWith('## ') ? '<h2>' + p.slice(3) + '</h2>' : '<p>' + p + '</p>').join('')
  // Settings, such as an option's value, are not linked
  const values = (words.options || []).map(o => o.value)
  return { words: link(file, words), values, html: html && link(file, html, []) }
}
`)
  const page = body => '{% extends "layouts/main.html" %}\n{% set name = ceWords("ce/name") %}\n{% block pageTitle %}{{ name.words.title }}{% endblock %}\n{% block content %}' + body + '<button class="govuk-button">{{ ceWords("ce/shared").words.button }}</button>{% endblock %}\n'
  write('app/views/ce/name.html', page('<h1>{{ name.words.title }}</h1><p id="note">{{ name.words.note }}</p>{% for o in name.words.options %}<label data-label="{{ o.label }}">{{ o.label }}</label>{% endfor %}<div id="text">{{ name.html | safe }}</div>'))
  write('app/views/ce/other.html', page('<h1>{{ ceWords("ce/shared").words.button }}</h1>'))
  write('app/views/ce/plain.html', '{% extends "layouts/main.html" %}{% block content %}<h1>No words file</h1>{% endblock %}')

  write('app/views/ce/yaml.html', '{% extends "layouts/main.html" %}{% set w = ceWords("ce/plain-words.yaml").words %}{% block content %}<h1>{{ w.title }}</h1>{% for s in w.steps %}<p class="step">{{ s }}</p>{% endfor %}{% endblock %}')

  // A file whose name no template gives, and a value filled in at the end of another
  write('content/ce/fill.yaml', 'title: For {{length}}\nlength: 1 year\n')
  write('app/views/ce/fill.html', '{% extends "layouts/main.html" %}{% set file = "fill" %}{% set w = ceWords("ce/" + file + ".yaml").words %}{% block content %}<h1>{{ w.title | replace("{{length}}", w.length) }}</h1>{% endblock %}')
  write('app/views/ce/frame.html', '{% extends "layouts/main.html" %}{% block content %}<iframe src="/ce/fill"></iframe>{% endblock %}')

  // Added the way SKILL.md says
  fs.cpSync(path.join(SKILL, 'files', 'app'), path.join(KIT, 'app'), { recursive: true })
  if (!/ce-words/.test(read('app/filters.js'))) write('app/filters.js', read('app/filters.js') + "\ngovukPrototypeKit.views.addFunction('ceWords', require('./lib/ce-words'))\n")
  if (!/content-editor/.test(read('app/routes.js'))) write('app/routes.js', read('app/routes.js').replace(/(const router = .*\n)/, "$1require('./lib/content-editor').routes(router)\n"))
  // Last, so a kit that answers with this run's number has every file above
  const RUN = String(Date.now())
  write('app/routes.js', read('app/routes.js').replace(/router\.get\('\/ce-run'.*\n/, '').trimEnd() + "\nrouter.get('/ce-run', (req, res) => res.send('" + RUN + "'))\n")

  const MARKS = /[\u2062-\u2064\u200B\u200C]/

  const context = await browser.newContext()
  // The kit's browser-sync reloads the page under the test
  await context.route('**/browser-sync/**', r => r.abort())
  const tab = await context.newPage()
  const open = async function (url, ready) {
    for (let i = 0; i < 40; i++) {
      const res = await tab.goto(URL + url).catch(() => null)
      if (res && res.status() === 200 && (!ready || await tab.locator(ready).count())) return res
      await tab.waitForTimeout(1000)
    }
    check(false, 'opens ' + url)
  }
  const edit = async function (target, words) {
    await target.click()
    await tab.locator('#app-content-editor-words').fill(words)
    await Promise.all([tab.waitForNavigation(), tab.getByRole('button', { name: 'Save and reload page' }).click()])
  }
  try {
    // The kit restarts when its files change: wait until it has, and stays up
    let ready = 0
    for (let i = 0; i < 60 && ready < 4; i++) {
      const res = await context.request.get(URL + '/ce-run').catch(() => null)
      ready = res && await res.text() === RUN ? ready + 1 : 0
      await tab.waitForTimeout(1000)
    }
    check(ready === 4, 'the kit restarts with the editor added')
    const off = await (await open('/ce/name', '.app-content-editor-bar')).text()
    check(!MARKS.test(off) && !/app-content-editor-panel/.test(off), 'every page gets the two links, and nothing else until editing is on')

    await tab.getByRole('link', { name: 'Content markdown' }).click()
    const view = await tab.locator('main').innerText()
    check(/content\/ce\/name\.md/.test(view) && /options\.0\.label/.test(view) && /\[Body text\]/.test(view), 'the markdown view lists the page\'s files and their words')
    check(/Shared content[\s\S]*content\/ce\/shared\.md/.test(view) && /\/ce\/other/.test(await tab.locator('main').textContent()), 'and says which other pages use a shared file, before anyone opens them')
    await open('/content-markdown/ce/plain')
    check(/does not have a words file yet/.test(await tab.locator('main').innerText()), 'a page with no markdown file says so')

    await open('/ce/name')
    await tab.getByRole('button', { name: 'Edit content markdown' }).click()
    // The marks go when the page's script has run
    await tab.locator('.app-content-editor-mark').first().waitFor()
    await tab.waitForLoadState()
    check(tab.url() === URL + '/ce/name' && !MARKS.test(await tab.title()) && !MARKS.test(await tab.locator('label').first().getAttribute('data-label')) && !MARKS.test(await tab.locator('body').innerText()), 'edit mode comes back to the page, with no marks left in the title, attributes or text')

    await edit(tab.locator('h1 .app-content-editor-mark'), 'What is your name: "in full" # now')
    check(await tab.locator('h1').innerText() === 'What is your name: "in full" # now', 'changes a value, whatever punctuation it has')
    await edit(tab.locator('label .app-content-editor-mark').nth(1), 'no')
    check(/ {2}- label: "no"\n {4}value: 'no'/.test(read('content/ce/name.md')), 'changes a list item, quoted when YAML would read it as something else')
    await edit(tab.locator('#note .app-content-editor-mark'), 'One line')
    await edit(tab.locator('#text .app-content-editor-mark p'), '## New heading\n\nNew text')
    check(await tab.locator('#text h2').innerText() === 'New heading', 'changes the text below the front matter')
    check(read('content/ce/name.md') === NAME.replace('Your name', '"What is your name: \\"in full\\" # now"').replace('label: No', 'label: "no"').replace('|-\n  Line one\n  Line two', 'One line').replace('[Body heading]', 'New heading').replace('[Body text]', 'New text'), 'every comment and every other line of the file is untouched')

    await tab.locator('button .app-content-editor-mark').click()
    check(/\/ce\/other/.test(await tab.locator('[data-words-pages]').innerText()), 'the panel lists the other pages a shared change reaches')
    write('content/ce/shared.md', '---\nbutton: Changed in a code editor\n---\n')
    await tab.locator('#app-content-editor-words').fill('Mine')
    await tab.getByRole('button', { name: 'Save and reload page' }).click()
    await tab.locator('#app-content-editor-error').waitFor({ state: 'visible' })
    check(/Changed in a code editor/.test(read('content/ce/shared.md')), 'refuses to overwrite a change made in a code editor')
    check(await tab.locator('#app-content-editor-words').inputValue() === 'Mine', 'and keeps what was typed')
    await Promise.all([tab.waitForNavigation(), tab.getByRole('button', { name: 'Save and reload page' }).click()])
    await tab.locator('#app-content-editor-error').waitFor({ state: 'visible' })
    check(/Changed in a code editor/.test(read('content/ce/shared.md')), 'and saving again still does not overwrite it')
    await tab.keyboard.press('Escape')
    check(!await tab.locator('#app-content-editor-panel').isVisible(), 'Escape closes the panel')
    await open('/ce/name')
    check(!await tab.locator('#app-content-editor-panel').isVisible(), 'a refused save shows once')

    // A file with Windows line endings, and a page longer than the screen
    write('content/ce/name.md', NAME.replace(/\n/g, '\r\n').replace('[Body text]', '[Body text]\r\n\r\n' + 'Line\r\n\r\n'.repeat(80) + 'Last'))
    const crlf = read('content/ce/name.md')
    await open('/ce/name')
    await tab.evaluate(() => window.scrollTo(0, 900))
    await edit(tab.locator('#text .app-content-editor-mark p').nth(30), crlf.split('---\r\n')[2].trim().replace(/\r\n/g, '\n').replace('Last', 'End'))
    check(read('content/ce/name.md') === crlf.replace('Last', 'End'), 'changes the text in a file with Windows line endings, and keeps them')
    check(await tab.evaluate(() => window.scrollY) > 300, 'comes back to the same place on the page after a save')

    await open('/ce/yaml')
    await edit(tab.locator('h1 .app-content-editor-mark'), 'New: title')
    await edit(tab.locator('.step .app-content-editor-mark').first(), 'New step')
    check(read('content/ce/plain-words.yaml') === PLAIN.replace('Plain title', '"New: title"').replace('First step', 'New step'), 'changes a value and a list item in a plain YAML file, and nothing else')
    await open('/content-markdown/ce/yaml')
    check(/content\/ce\/plain-words\.yaml[\s\S]*steps\.0/.test(await tab.locator('main').innerText()), 'the markdown view lists a plain YAML file')

    await open('/ce/fill')
    const outlined = await tab.locator('h1 .app-content-editor-mark').allInnerTexts()
    check(outlined[0] === 'For 1 year' && outlined[1] === '1 year', 'outlines words that end in a filled-in value, and the value')
    await open('/content-markdown/ce/fill')
    const unsure = await tab.locator('main').innerText()
    check(/content\/ce\/fill\.yaml/.test(unsure) && !/only/.test(unsure), 'does not say a file is used only here when it cannot know')
    await open('/ce/frame')
    const frame = tab.frameLocator('iframe')
    check(await frame.locator('h1').innerText() === 'For 1 year' && await frame.locator('.app-content-editor-bar, .app-content-editor-mark').count() === 0, 'a page shown inside another page has no editor')

    // Another website can send someone to any address on the prototype
    const other = await browser.newContext()
    const sent = await (await other.request.get(URL + '/ce/name?content-editor=on&content-editor-failed[file]=content/ce/name.md&content-editor-failed[words]=Theirs')).text()
    check(/app-content-editor-bar/.test(sent) && !/app-content-editor-panel/.test(sent), 'an address cannot turn editing on or fill in the panel')
    for (const dest of ['object', 'embed', 'frame']) {
      check(!/app-content-editor/.test(await (await context.request.get(URL + '/ce/name', { headers: { 'Sec-Fetch-Dest': dest } })).text()), 'no editor in a page shown with <' + dest + '>')
    }
    await other.close()

    // Files a save could damage
    const title = async words => { await open('/ce/name'); await edit(tab.locator('h1 .app-content-editor-mark'), words) }
    const latin = Buffer.from(NAME.replace('[Body text]', 'Caf\u00E9'), 'latin1')
    fs.writeFileSync(path.join(KIT, 'content/ce/name.md'), latin)
    await title('New')
    check(await tab.locator('#app-content-editor-error').isVisible() && fs.readFileSync(path.join(KIT, 'content/ce/name.md')).equals(latin), 'refuses to save a file that is not UTF-8')
    write('content/ce/name.md', NAME)
    fs.renameSync(path.join(KIT, 'content/ce/name.md'), path.join(KIT, 'content/ce/real.md'))
    fs.symlinkSync('real.md', path.join(KIT, 'content/ce/name.md'))
    await title('New')
    check(fs.lstatSync(path.join(KIT, 'content/ce/name.md')).isSymbolicLink() && /title: New/.test(read('content/ce/real.md')), 'saves through a link to another file, and keeps the link')

    const post = (form, origin) => context.request.post(URL + '/content-editor/save', { form, headers: { origin }, maxRedirects: 0 }).then(r => r.status())
    const form = { 'content-editor-file': 'content/ce/shared.md', 'content-editor-keys': '["button"]', 'content-editor-was': 'Changed in a code editor', 'content-editor-words': 'x' }
    check(await post(form, 'http://service.example') === 403, 'refuses a save from another website')
    const pkg = read('package.json')
    await post({ ...form, 'content-editor-file': 'package.json', 'content-editor-keys': '[]', 'content-editor-was': pkg.trim() }, URL)
    check(read('package.json') === pkg, 'refuses a file no page has linked')

    // Anyone not at this computer, as the kit's proxy sees them
    const network = Object.values(require('os').networkInterfaces()).flat().find(a => a.family === 'IPv4' && !a.internal)
    const here = new global.URL(URL)
    const away = [['a tunnel', here.hostname, { 'x-forwarded-for': '203.0.113.5' }], ['another website pointed here', here.hostname, { host: 'service.example' }]]
    if (network) away.push(['another computer on the network, with a forged Host', network.address, {}])
    const ask = (host, method, page, headers) => new Promise((resolve, reject) => {
      require('http').request({ host, port: here.port, method, path: page, headers: { host: here.host, origin: URL, ...headers } }, res => {
        let body = ''
        res.on('data', d => { body += d }).on('end', () => resolve({ status: res.statusCode, body }))
      }).on('error', reject).end()
    })
    check(/app-content-editor-bar/.test((await ask(here.hostname, 'GET', '/ce/name', {})).body), 'the editor is on for someone at this computer')
    for (const [who, host, headers] of away) {
      const got = await ask(host, 'GET', '/ce/name', headers)
      check(got.status === 200 && !/app-content-editor/.test(got.body) && (await ask(host, 'GET', '/content-markdown/ce/name', headers)).status === 404 &&
        (await ask(host, 'POST', '/content-editor/save', headers)).status === 403 && (await ask(host, 'POST', '/content-editor/switch', headers)).status === 403, 'and off for ' + who)
    }

    // A save hidden in the body of another request, which the kit's proxy sends on as a request of its own
    const before = read('content/ce/shared.md')
    const words = String(new URLSearchParams(form))
    const hidden = ['POST /content-editor/save HTTP/1.1', 'Host: ' + here.host, 'Origin: ' + here.origin, 'Content-Type: application/x-www-form-urlencoded', 'Content-Length: ' + words.length, '', words].join('\r\n')
    await new Promise(resolve => {
      const socket = require('net').connect(here.port, here.hostname, () => socket.write(['OPTIONS /x HTTP/1.1', 'Host: service.example', 'Transfer-Encoding: chunked', 'Connection: upgrade', '', hidden.length.toString(16), hidden, '0', '', ''].join('\r\n')))
      socket.on('error', () => {}).on('close', resolve)
      setTimeout(() => socket.destroy(), 2000)
    })
    check(read('content/ce/shared.md') === before, 'and for a save hidden inside another request')

    const registered = env => execFileSync('node', ['-e', "let n = 0; const add = () => n++; require('./app/lib/content-editor').routes({ use: add, post: add }); console.log(n)"], { cwd: KIT, env: { ...process.env, NODE_ENV: '', DYNO: '', ...env }, encoding: 'utf8' }).trim()
    check(registered({}) !== '0' && [{ NODE_ENV: 'production' }, { NODE_ENV: 'Production' }, { NODE_ENV: 'staging' }, { DYNO: 'web.1' }].every(env => registered(env) === '0'), 'adds nothing on Heroku, or when NODE_ENV is not development')
  } finally {
    await browser.close()
    Object.entries(BEFORE).forEach(([file, text]) => write(file, text))
    ADDED.forEach(f => fs.rmSync(path.join(KIT, f), { recursive: true, force: true }))
    // Let the kit finish restarting
    await new Promise(resolve => setTimeout(resolve, 8000))
  }
})().catch(function (err) { console.error(err); process.exit(1) })
