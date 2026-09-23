#!/usr/bin/env node
/*
 * login.js — sign in to the live service YOURSELF and save only the session.
 *
 * Opens a visible browser at the service. You type the username and password
 * into that browser window. Once the service redirects back to its own host,
 * the script saves the browser's cookies and local storage (no password) to a
 * file outside the repo and closes. Claude Code never sees the credentials.
 *
 * Usage (run it yourself — in the Claude Code prompt, prefix with "!"):
 *   npm run live-login
 *   npm run live-login -- https://other-env.example/regulators/home
 *
 * Env:
 *   LIVE_SERVICE_URL   start URL (default: rwd-dev9 regulator home)
 *   LIVE_AUTH_STATE    where to save the session (default: ~/.config/live-service-screens/rwd-dev9.auth.json)
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const { chromium } = require('playwright')

const url = process.argv[2] || process.env.LIVE_SERVICE_URL || 'https://rwd-dev9.azure.defra.cloud/regulators/home'
const host = new URL(url).hostname
const out = process.env.LIVE_AUTH_STATE || path.join(os.homedir(), '.config', 'live-service-screens', host.split('.')[0] + '.auth.json')

;(async () => {
  const browser = await chromium.launch({ headless: false })
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  console.log('Opening ' + url)
  console.log('Sign in in the browser window. This script only waits for the redirect back to ' + host + '.')
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  // Wait until we are back on the service host AND not on a sign-in redirect page.
  await page.waitForURL(function (u) { return u.hostname === host && !/signin-oidc/.test(u.pathname) }, { timeout: 10 * 60 * 1000 })
  await page.waitForLoadState('networkidle')
  fs.mkdirSync(path.dirname(out), { recursive: true, mode: 0o700 })
  await context.storageState({ path: out })
  fs.chmodSync(out, 0o600)
  await browser.close()
  console.log('Session saved to ' + out)
  console.log('It holds cookies and tokens only, no password. Delete it when you are done: rm "' + out + '"')
})().catch(function (e) { console.error('Login not completed: ' + e.message); process.exit(1) })
