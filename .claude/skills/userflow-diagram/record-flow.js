#!/usr/bin/env node
/*
 * record-flow.js — record a userflow by clicking through the prototype.
 *
 *   node record-flow.js [<start page>]      e.g. /apply/start (default /)
 *
 * Opens a browser window on the running prototype with a "Record flow" bar at
 * the bottom of every page. Select Record, click through the journey as a
 * user would, then select Stop and save and give the flow a title. It writes
 * a <slug>.flow.json manifest beside where the diagram will be built (the
 * "out" setting), ready for capture-flow.js and build-flow-diagram.js.
 *
 * Nothing is added to the prototype: the bar lives in this browser window
 * only, and the clicks are held here until you save. Each step records the
 * page (without its query), the link or button you selected, and the answers
 * in the form you sent, so capture can fill them in again. Passwords, files,
 * card details and one-time codes are never recorded.
 *
 * Like capture-flow.js, it only opens a prototype on this computer, or the
 * hosted prototype named in the settings.
 */
const path = require('path')
const fs = require('fs')
const project = require('./project')
const { chromium } = project.requireFromProject('playwright')
const BASE = process.env.PROTOTYPE_URL || project.config.baseUrl

const ORIGIN = new URL(BASE).origin
const hosted = typeof project.config.hostedPrototype === 'string' && project.config.hostedPrototype
  ? new URL(project.config.hostedPrototype).origin : null
if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(BASE).hostname) && ORIGIN !== hosted) {
  console.error('Refusing to record on ' + ORIGIN + ': it is not on this computer.\n' +
    'If this is a prototype hosted online, set "hostedPrototype": "' + ORIGIN + '" in userflow-diagram.config.json.')
  process.exit(1)
}

const start = (require.main === module && process.argv[2]) || '/'
if (!start.startsWith('/') || start.startsWith('//') || start.includes('\\')) {
  console.error('Give the start page as a path in the prototype, like /apply/start')
  process.exit(1)
}
const needsTopic = project.config.out.includes('{topic}')

// ------------------------------------------------------------------
// The recording, held here rather than in the prototype
// ------------------------------------------------------------------
const rec = { active: false, events: [] }
let saved = null

// Saved without the query or fragment, which can hold codes or personal
// details. Claude adds back a query a page needs (like ?id=) when tidying.
function pathOf (url) {
  return new URL(url).pathname
}

// Turn the recorded events into a manifest: one step per page visited, and
// on each step the click that left it and the answers given on it.
function buildManifest (meta) {
  const steps = []
  const used = {}
  rec.events.forEach(function (ev) {
    if (ev.t === 'visit') {
      // A reload of the same page with no click in between is not a new step
      const prev = steps[steps.length - 1]
      if (prev && prev.url === ev.url && !prev.next) return
      steps.push({ id: uniqueId(ev.url, used), url: ev.url, label: ev.label || '[Screen label]' })
    } else if (ev.t === 'click' && steps.length) {
      const last = steps[steps.length - 1]
      if (ev.setup.length) last.setup = ev.setup
      last.next = [{ click: ev.selector, label: ev.text || '[Action]' }]
    }
  })
  // The last page has nowhere to go
  if (steps.length && steps[steps.length - 1].next) delete steps[steps.length - 1].next

  const d = new Date()
  const manifest = {
    title: meta.title,
    description: '',
    slug: meta.slug,
    date: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'),
    scenarios: [{ name: meta.title, steps: steps }]
  }
  if (needsTopic) manifest.topic = meta.topic
  return manifest
}

function uniqueId (url, used) {
  let base = String(url).split('?')[0].replace(/^\/+|\/+$/g, '').split('/').pop() || 'start'
  base = base.replace(/[^a-z0-9-]/gi, '-').toLowerCase() || 'step'
  let id = base
  let n = 2
  while (used[id]) { id = base + '-' + n; n++ }
  used[id] = true
  return id
}

// Only what the bar sends is kept, and only in the shapes capture-flow.js reads.
function cleanSetup (setup) {
  if (!Array.isArray(setup)) return []
  return setup.filter(function (s) {
    if (s && typeof s.check === 'string') return true
    return s && Array.isArray(s.fill) && typeof s.fill[0] === 'string' && typeof s.fill[1] === 'string'
  }).map(function (s) { return s.check ? { check: s.check } : { fill: [s.fill[0], s.fill[1]] } })
}
function str (v, max) { return typeof v === 'string' ? v.slice(0, max) : '' }

function save (meta) {
  if (!rec.events.length) return { error: 'Record at least one step before you save.' }
  const title = str(meta.title, 200).trim()
  const slug = str(meta.slug, 80).trim()
  const topic = str(meta.topic, 80).trim()
  if (!title) return { error: 'Enter a title.' }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) return { error: 'File name must only include lowercase letters, numbers and hyphens.' }
  if (needsTopic && !/^[a-z0-9][a-z0-9-]*$/i.test(topic)) return { error: 'Topic must only include letters, numbers and hyphens.' }
  const manifest = buildManifest({ title: title, slug: slug, topic: topic })
  const file = project.outPath(manifest).replace(/\.html$/, '') + '.flow.json'
  fs.mkdirSync(path.dirname(file), { recursive: true })
  try {
    fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' }) // never replaces a file
  } catch (e) {
    if (e.code === 'EEXIST') return { error: 'A flow called ' + slug + ' already exists. Choose another file name.' }
    throw e
  }
  saved = path.relative(project.root, file)
  rec.active = false
  rec.events = []
  return { ok: true, path: saved }
}

// Calls from the bar. Only pages on the prototype's own address are listened to.
function onCall (source, msg) {
  let from
  try { from = new URL(source.frame.url()) } catch (e) { return { error: 'Unknown page' } }
  if (from.origin !== ORIGIN || source.frame.parentFrame()) return { error: 'Not the prototype' }
  if (!msg || typeof msg !== 'object') return { error: 'Bad message' }
  switch (msg.t) {
    case 'state':
      return { active: rec.active, count: rec.events.filter(e => e.t === 'click').length, needsTopic: needsTopic }
    case 'start':
      rec.active = true
      rec.events = [{ t: 'visit', url: pathOf(from.href), label: str(msg.label, 200) }]
      return { ok: true }
    case 'visit':
      if (rec.active) rec.events.push({ t: 'visit', url: pathOf(from.href), label: str(msg.label, 200) })
      return { ok: true }
    case 'click':
      if (rec.active) rec.events.push({ t: 'click', selector: str(msg.selector, 300), text: str(msg.text, 200), setup: cleanSetup(msg.setup) })
      return { ok: true }
    case 'cancel':
      rec.active = false
      rec.events = []
      return { ok: true }
    case 'save':
      return save(msg)
    default:
      return { error: 'Unknown message' }
  }
}

// ------------------------------------------------------------------
// The bar, added to every page in this browser window only
// ------------------------------------------------------------------
function bar (origin) {
  if (window.top !== window || location.origin !== origin) return
  const call = window.__flowRecorder
  if (!call) return

  function el (tag, attrs, text) {
    const e = document.createElement(tag)
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]) })
    if (text) e.textContent = text
    return e
  }
  function labelOf () {
    const h = document.querySelector('main h1, h1')
    return (h && h.textContent.trim()) || document.title || location.pathname
  }
  function quote (s) { return String(s).replace(/(["\\])/g, '\\$1') }
  // A selector capture-flow.js can click: the link address, the button
  // text, then an id or name
  function selectorFor (e) {
    if (e.tagName === 'A' && e.getAttribute('href')) return 'a[href="' + quote(e.getAttribute('href')) + '"]'
    const text = ((e.tagName === 'INPUT' ? e.value : e.textContent) || '').replace(/\s+/g, ' ').trim()
    if (text && text.length <= 60) return 'text="' + text.replace(/"/g, '') + '"'
    if (e.id) return '#' + quote(e.id)
    if (e.getAttribute('name')) return e.tagName.toLowerCase() + '[name="' + quote(e.getAttribute('name')) + '"]'
    return e.tagName.toLowerCase()
  }
  function fieldSelector (f) {
    if (f.id) return '#' + quote(f.id)
    if (!f.name) return null
    const b = f.tagName.toLowerCase() + '[name="' + quote(f.name) + '"]'
    return (f.type === 'checkbox' || f.type === 'radio') ? b + '[value="' + quote(f.value) + '"]' : b
  }
  // The answers in the form being sent, so capture can give them again.
  // Never passwords, files, card details or one-time codes.
  function answers (form) {
    const out = []
    if (!form) return out
    form.querySelectorAll('input, textarea').forEach(function (f) {
      const type = (f.type || 'text').toLowerCase()
      if (['hidden', 'submit', 'button', 'password', 'file', 'reset', 'image'].includes(type) || f.name === '_csrf') return
      if (/cc-|password|one-time-code/i.test(f.getAttribute('autocomplete') || '')) return
      const sel = fieldSelector(f)
      if (!sel) return
      if (type === 'checkbox' || type === 'radio') { if (f.checked) out.push({ check: sel }) } else if (f.value) out.push({ fill: [sel, f.value] })
    })
    return out
  }

  const root = el('div', { id: 'flow-recorder', 'data-nosnippet': '' })
  const style = el('style')
  style.textContent = [
    '#flow-recorder{all:initial}',
    '#flow-recorder .fr-bar{position:fixed;bottom:16px;left:16px;z-index:2147483646;display:flex;align-items:center;gap:8px;background:#0b0c0c;color:#fff;padding:8px 12px;font:16px/1.25 arial,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3)}',
    '#flow-recorder button{font:inherit;cursor:pointer;border:0;padding:6px 12px;background:#fff;color:#0b0c0c}',
    '#flow-recorder button:focus{outline:3px solid #ffdd00;outline-offset:0}',
    '#flow-recorder .fr-stop{background:#d4351c;color:#fff}',
    '#flow-recorder .fr-link{background:transparent;color:inherit;text-decoration:underline;padding:6px 4px}',
    '#flow-recorder .fr-dot{width:10px;height:10px;border-radius:50%;background:#d4351c;display:inline-block}',
    '#flow-recorder .fr-dialog{position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font:16px/1.25 arial,sans-serif;color:#0b0c0c}',
    '#flow-recorder .fr-panel{background:#fff;padding:24px;max-width:520px;width:92%}',
    '#flow-recorder h2{font:bold 24px/1.25 arial,sans-serif;margin:0 0 16px}',
    '#flow-recorder label{display:block;font-weight:bold;margin:0 0 4px}',
    '#flow-recorder .fr-hint{display:block;color:#505a5f;margin:0 0 4px}',
    '#flow-recorder input{display:block;box-sizing:border-box;width:100%;font:inherit;padding:5px;border:2px solid #0b0c0c;margin:0 0 16px}',
    '#flow-recorder .fr-save{background:#00703c;color:#fff;margin-right:12px}',
    '#flow-recorder .fr-error{color:#d4351c;font-weight:bold;margin:0 0 12px}',
    '#flow-recorder [hidden]{display:none!important}'
  ].join('')
  root.appendChild(style)

  const barEl = el('div', { class: 'fr-bar', role: 'region', 'aria-label': 'Flow recorder' })
  const recBtn = el('button', { type: 'button' }, 'Record flow')
  const live = el('span', { 'aria-live': 'polite' })
  const stopBtn = el('button', { type: 'button', class: 'fr-stop' }, 'Stop and save')
  const cancelBtn = el('button', { type: 'button', class: 'fr-link' }, 'Cancel')
  barEl.append(recBtn, live, stopBtn, cancelBtn)
  root.appendChild(barEl)

  const dialog = el('div', { class: 'fr-dialog', hidden: '' })
  const panel = el('div', { class: 'fr-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'fr-heading' })
  const err = el('p', { class: 'fr-error', hidden: '' })
  const title = el('input', { id: 'fr-title', type: 'text', autocomplete: 'off', spellcheck: 'false' })
  const slug = el('input', { id: 'fr-slug', type: 'text', autocomplete: 'off', spellcheck: 'false' })
  const topic = el('input', { id: 'fr-topic', type: 'text', autocomplete: 'off', spellcheck: 'false' })
  const topicGroup = el('div', { hidden: '' })
  topicGroup.append(el('label', { for: 'fr-topic' }, 'Topic'), el('span', { class: 'fr-hint' }, 'Where the flow is saved'), topic)
  const saveBtn = el('button', { type: 'button', class: 'fr-save' }, 'Save flow')
  const closeBtn = el('button', { type: 'button', class: 'fr-link' }, 'Keep recording')
  panel.append(el('h2', { id: 'fr-heading' }, 'Save this flow'), err,
    el('label', { for: 'fr-title' }, 'Title'), title,
    el('label', { for: 'fr-slug' }, 'File name'), el('span', { class: 'fr-hint' }, 'Lowercase letters, numbers and hyphens'), slug,
    topicGroup, saveBtn, closeBtn)
  dialog.appendChild(panel)
  root.appendChild(dialog)

  let state = { active: false, count: 0 }
  function paint () {
    recBtn.hidden = state.active
    stopBtn.hidden = cancelBtn.hidden = !state.active
    live.textContent = state.active ? 'Recording: ' + state.count + ' step' + (state.count === 1 ? '' : 's') : ''
  }
  function showError (text) { err.textContent = text; err.hidden = !text }

  recBtn.addEventListener('click', function () {
    call({ t: 'start', label: labelOf() }).then(function () { state.active = true; state.count = 0; paint() })
  })
  cancelBtn.addEventListener('click', function () {
    call({ t: 'cancel' }).then(function () { state.active = false; paint() })
  })
  stopBtn.addEventListener('click', function () { showError(''); dialog.hidden = false; title.focus() })
  closeBtn.addEventListener('click', function () { dialog.hidden = true; stopBtn.focus() })
  title.addEventListener('input', function () {
    slug.value = title.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  })
  saveBtn.addEventListener('click', function () {
    call({ t: 'save', title: title.value, slug: slug.value, topic: topic.value }).then(function (r) {
      if (!r || r.error) { showError((r && r.error) || 'The flow was not saved.'); return }
      state.active = false
      paint()
      panel.replaceChildren(el('h2', { id: 'fr-heading' }, 'Flow saved'), el('p', {}, 'Saved to ' + r.path + '.'))
    })
  })

  // Each link or button that moves the journey on is a step. Buttons that
  // only open something on the page (type="button") are not.
  let lastClick = 0
  function record (e) {
    if (!state.active || !e || e.closest('#flow-recorder')) return
    if (e.tagName === 'A') {
      const href = e.getAttribute('href') || ''
      if (!href || href[0] === '#' || /^javascript:/i.test(href) || e.target === '_blank') return
    }
    if (e.tagName === 'BUTTON' && e.type === 'button') return
    lastClick = Date.now()
    state.count++
    paint()
    call({ t: 'click', selector: selectorFor(e), text: ((e.tagName === 'INPUT' ? e.value : e.textContent) || '').replace(/\s+/g, ' ').trim(), setup: answers(e.form || e.closest('form')) })
  }
  document.addEventListener('click', function (e) {
    record(e.target.closest('a[href], button, input[type="submit"], input[type="image"], [role="button"]'))
  }, true)
  // Pressing Enter in a form submits it without a click
  document.addEventListener('submit', function (e) {
    if (Date.now() - lastClick > 500 && e.submitter) record(e.submitter)
  }, true)

  function mount () {
    document.body.appendChild(root)
    call({ t: 'state' }).then(function (s) {
      state = s
      topicGroup.hidden = !s.needsTopic
      paint()
      if (state.active) call({ t: 'visit', label: labelOf() })
    })
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount)
}

// Opens the recording window. Returns the page and a promise of the saved
// manifest's path (null if the window was closed first). The smoke test
// drives it headless; people use it from the command line below.
async function open (options) {
  const opts = options || {}
  const browser = await chromium.launch({ headless: !!opts.headless })
  const context = await browser.newContext({ viewport: opts.headless ? { width: 1280, height: 900 } : null })
  await context.exposeBinding('__flowRecorder', onCall)
  await context.addInitScript(bar, ORIGIN)
  const page = await context.newPage()
  // Nothing is recorded off the prototype, but say so if the window leaves it
  page.on('framenavigated', function (frame) {
    if (frame === page.mainFrame() && !frame.url().startsWith(ORIGIN + '/') && !/^(about:blank|chrome-error:)/.test(frame.url())) {
      console.log('This window has left the prototype. Nothing is recorded there. Go back to ' + ORIGIN + ' to carry on.')
    }
  })
  const first = opts.start || start
  if (!first.startsWith('/') || first.startsWith('//') || first.includes('\\')) throw new Error('The start page must be a path in the prototype, like /apply/start')
  await page.goto(ORIGIN + first)
  const done = new Promise(function (resolve) {
    browser.on('disconnected', function () { resolve(saved) })
    const timer = setInterval(function () {
      if (saved) { clearInterval(timer); setTimeout(function () { browser.close().catch(function () {}) }, 1500) }
    }, 300)
  })
  return { page: page, done: done, close: function () { return browser.close() } }
}

module.exports = { open: open }

if (require.main === module) {
  open().then(function (rec) {
    console.log('Recording window open on ' + ORIGIN + start + '.\n' +
      'Select "Record flow", click through the journey, then select "Stop and save".')
    return rec.done
  }).then(function (file) {
    if (!file) {
      console.log('The window was closed before the flow was saved. Nothing was written.')
      process.exit(1)
    }
    console.log('\nSaved ' + file + '\nNext, capture it and build the diagram:\n' +
      '  node <skill>/capture-flow.js ' + file + ' <scratch folder>\n' +
      '  node <skill>/build-flow-diagram.js <scratch folder>/flow-capture.json')
  }).catch(function (e) { console.error(e.message); process.exit(1) })
}
