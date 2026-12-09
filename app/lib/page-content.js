/**
 * Words files: a template's wording lives in `<template>.content.md` beside
 * it, so a content designer can change words without touching data or logic.
 *
 *   {% set words = pageContent("v4/certificates-of-compliance/cancel-certificate") %}
 *   {{ words.legend | fill({ orgName: cert.orgName }) }}
 *
 * JS reads the same files with `load(name)`. The front matter is YAML read
 * with the failsafe schema, so every value stays a string exactly as written
 * ("12", "yes" and dates are never turned into numbers or booleans).
 * Files are read again whenever they change, so an edit shows on reload.
 */
const fs = require('fs')
const path = require('path')
const yaml = require('js-yaml')
const { AsyncLocalStorage } = require('async_hooks')

const VIEWS = path.join(__dirname, '..', 'views')
const cache = new Map()

const fileFor = name => path.join(VIEWS, name + '.content.md')

// Every value must be words: a missing value (`key:` with nothing after it)
// would show nothing on the page, so it fails loudly instead.
function check (value, where, file) {
  if (value === null || value === undefined) throw new Error(file + ': ' + where + ' has no words. Write "" if it should be empty.')
  if (typeof value === 'object') for (const k of Object.keys(value)) check(value[k], where ? where + '.' + k : k, file)
}

function load (name) {
  if (log && !log.includes(name)) log.push(name)
  // A screen wall card (app/lib/screen-wall.js) notes every words file it
  // reads, and a variant card reads <name>~<copy>.content.md where there is one
  const card = request.getStore()
  if (card && card.used && !card.used.includes(name)) card.used.push(name)
  const variant = card && card.copy ? fileFor(name + '~' + card.copy) : null
  const file = variant && fs.existsSync(variant) ? variant : fileFor(name)
  const mtime = fs.statSync(file).mtimeMs
  const hit = cache.get(file)
  if (hit && hit.mtime === mtime) return hit.words
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(file, 'utf8'))
  if (!match) throw new Error(file + ': the words go between two --- lines at the top')
  const words = yaml.load(match[1], { schema: yaml.FAILSAFE_SCHEMA, filename: file }) || {}
  check(words, '', file)
  cache.set(file, { mtime, words })
  return words
}

// While the /content view shows a page it gives a list here, to learn which
// words files the page used, read by its route or its templates (macros
// cannot see the page's variables, so the list is kept here).
let log = null
const record = list => { log = list }

// Edit mode (app/lib/words-edit.js): each value a page shows is wrapped in
// invisible characters that name its file and key, so the page can outline
// it. START, the id in binary (ZERO and ONE), SEP, the words, END. They
// survive escaping, fill and macros; the cached words are never marked.
const START = '\u2063'
const SEP = '\u2062'
const END = '\u2064'
const ZERO = '\u200B'
const ONE = '\u200C'
const ids = new Map()
const places = []
function idFor (name, keys) {
  const k = name + '\u0000' + keys.join('\u0000')
  if (!ids.has(k)) ids.set(k, places.push({ name, keys }) - 1)
  return ids.get(k)
}
// An empty or blank value stays as it is: a marked "" would be truthy.
function marked (words, name, keys = []) {
  if (typeof words === 'object') {
    return Object.fromEntries(Object.entries(words).map(([k, v]) => [k, marked(v, name, keys.concat(k))]))
  }
  if (!words.trim()) return words
  const bits = idFor(name, keys).toString(2).replace(/0/g, ZERO).replace(/1/g, ONE)
  return START + bits + SEP + words + END
}
const placeOf = id => places[id]

// Nunjucks global, and JS that shows words on the page (tab labels, column
// headings): marked in edit mode. JS that stores or compares words uses load().
function pageContent (name) {
  const store = request.getStore()
  return store && store.editing ? marked(load(name), name) : load(name)
}

// The words for a data value, such as a status:
//   lookup("v4/certificates-of-compliance/includes/status-tags", "submissionStatus", "Pending")
// A value the words file does not list fails loudly, naming the file and the
// value, so a new status never shows a blank tag. Pass load as read for words
// that are compared or written to a file, which must not carry edit marks.
function lookup (name, group, value, read = pageContent) {
  const list = String(group).split('.').reduce((o, k) => o && o[k], read(name))
  if (!list || typeof list !== 'object' || !Object.prototype.hasOwnProperty.call(list, value)) {
    throw new Error(fileFor(name) + ': ' + group + ' has no words for "' + value + '"')
  }
  return list[value]
}

// "Why are you cancelling {orgName}'s {document}?" with the gaps filled.
// A gap with no value given is left as it is ({n_s} is filled later on); a
// value that is empty (undefined or null) prints nothing, as {{ x }} does.
function fill (words, values) {
  return String(words).replace(/\{(\w+)\}/g, (gap, key) => {
    if (!values || !Object.prototype.hasOwnProperty.call(values, key)) return gap
    const value = values[key]
    return value === undefined || value === null ? '' : String(value)
  })
}

// What the current request is, for helpers that cannot see the page's
// variables, such as t() inside the defra-internal-frontend macros.
const request = new AsyncLocalStorage()
// words-edit.js sets `editing` on the same store.
function middleware (req, res, next) {
  const copy = req.wallCard && /^[a-z]+$/.test(req.query._copy || '') ? req.query._copy : null
  request.run({ v4: req.path.startsWith('/v4/'), editing: false, used: req.wallCard ? [] : null, copy }, next)
}
const isV4 = () => Boolean((request.getStore() || {}).v4)
const store = () => request.getStore()

module.exports = { load, pageContent, lookup, fill, fileFor, record, middleware, isV4, store, placeOf, MARKS: { START, SEP, END, ZERO, ONE } }
