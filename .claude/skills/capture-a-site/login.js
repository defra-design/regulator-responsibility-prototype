#!/usr/bin/env node
/*
 * login.js — sign in to ANY web service yourself and save only the session.
 *
 * Opens a visible browser at the URL you give. You sign in in that window.
 * The script finishes when either
 *   (a) the browser lands back on the URL's own host, off any sign-in path, or
 *   (b) you press Enter in this terminal (for sites that don't redirect, or
 *       where the identity provider shares the host).
 * It then saves the browser's cookies and local storage (never a password) to
 * a file outside the repo and closes. Claude Code never sees the credentials.
 *
 * Usage (run it yourself — in the Claude Code prompt, prefix with "!"):
 *   node login.js https://service.example/some/page
 *   node login.js                           # prompts for the URL when run in a terminal
 *
 * Env:
 *   LIVE_SERVICE_URL   URL to open if none is given
 *   LIVE_AUTH_STATE    where to save the session (default ~/.config/capture-a-site/<host>.auth.json)
 *
 * Also writes ~/.config/capture-a-site/last.json ({ url, auth, savedAt })
 * so the capture scripts know which service was signed in to last.
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const readline = require('readline')
const { requireFromProject, writePrivate, withoutQuery, assertOutsideRepo } = require('./lib')
const { chromium } = requireFromProject('playwright')

const CONFIG_DIR = path.join(os.homedir(), '.config', 'capture-a-site')

function ask (question) {
  return new Promise(function (resolve) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    rl.question(question, function (a) { rl.close(); resolve(a.trim()) })
  })
}
function waitForEnter (hint) {
  return new Promise(function (resolve) {
    if (!process.stdin.isTTY) return // never resolves: rely on host detection
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    rl.question(hint, function () { rl.close(); resolve('enter') })
  })
}

;(async () => {
  let url = process.argv[2] || process.env.LIVE_SERVICE_URL
  if (!url && process.stdin.isTTY) url = await ask('Which URL do you want to open and sign in to? ')
  if (!url) { console.error('Usage: node ' + path.join(__dirname, 'login.js') + ' <url>'); process.exit(1) }
  if (!/^https?:\/\//.test(url)) url = 'https://' + url
  const host = new URL(url).hostname
  const out = process.env.LIVE_AUTH_STATE || path.join(CONFIG_DIR, host.replace(/[^a-z0-9.-]/gi, '') + '.auth.json')
  assertOutsideRepo(out) // throws: a session must never be saved inside the project

  const browser = await chromium.launch({ headless: false })
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  console.log('Opening ' + withoutQuery(url))
  console.log('Sign in in the browser window. I will finish when the site returns to ' + host + ',')
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  const startedOnHost = new URL(page.url()).hostname === host
  const leftHost = startedOnHost
    ? page.waitForURL(function (u) { return u.hostname !== host }, { timeout: 10 * 60 * 1000 }).then(function () { return true }).catch(function () { return false })
    : Promise.resolve(true)
  const backOnHost = leftHost.then(function (left) {
    if (!left) return new Promise(function () {})
    return page.waitForURL(function (u) { return u.hostname === host && !/sign[-_]?in|login|auth/i.test(u.pathname) }, { timeout: 10 * 60 * 1000 }).then(function () { return 'redirect' })
  })
  const signal = await Promise.race([backOnHost, waitForEnter('or press Enter here once you are signed in. ')])
  await page.waitForLoadState('networkidle').catch(function () {})
  // Owner-only from the moment each file is created. The address is kept and
  // shown without its query: sign-in codes can ride on it.
  fs.mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 })
  fs.chmodSync(CONFIG_DIR, 0o700)
  writePrivate(out, JSON.stringify(await context.storageState()))
  const landed = withoutQuery(page.url())
  writePrivate(path.join(CONFIG_DIR, 'last.json'), JSON.stringify({ url: landed, auth: out, savedAt: new Date().toISOString() }, null, 1))
  await browser.close()
  console.log('\nSigned-in page: ' + landed + (signal === 'redirect' ? ' (detected the redirect back)' : ''))
  console.log('Session saved to ' + out)
  console.log('It holds cookies and tokens only, no password. Delete it when you are done: rm "' + out + '"')
  process.exit(0)
})().catch(function (e) { console.error('Login not completed: ' + e.message); process.exit(1) })
