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
  const file = fileFor(name)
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

// Nunjucks global
function pageContent (name) {
  return load(name)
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
function middleware (req, res, next) {
  request.run({ v4: req.path.startsWith('/v4/') }, next)
}
const isV4 = () => Boolean((request.getStore() || {}).v4)

module.exports = { load, pageContent, fill, fileFor, record, middleware, isV4 }
