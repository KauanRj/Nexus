import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from '@playwright/test'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const viteCli = path.resolve(path.dirname(require.resolve('vite')), '../../bin/vite.js')
const builds = [
  { editor: 'blocknote', outDir: process.env.NEXUS_AN73_BLOCKNOTE_DIR ?? path.join(process.env.TEMP, 'nexus-an72-blocknote'), port: 4184, button: /Experimentar BlockNote/, locator: '.bn-editor' },
  { editor: 'tiptap', outDir: process.env.NEXUS_AN73_TIPTAP_DIR ?? path.join(process.env.TEMP, 'nexus-an72-tiptap'), port: 4185, button: /Experimentar Tiptap/, locator: '.notes-tiptap-content [contenteditable="true"]' },
]

async function waitForServer(url, process) {
  for (let i = 0; i < 100; i += 1) {
    if (process.exitCode !== null) throw new Error(`Preview encerrou inesperadamente: ${process.exitCode}`)
    try { if ((await fetch(url)).ok) return } catch { /* início */ }
    await delay(200)
  }
  throw new Error(`Preview não iniciou: ${url}`)
}

function summarize(values) {
  const sorted = [...values].sort((a, b) => a - b)
  return { median: sorted[Math.floor(sorted.length / 2)], min: sorted[0], max: sorted.at(-1), samples: values }
}

async function mockApi(page, origin) {
  let session = false
  await page.route('**/api/v1/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' } })
    if (pathname.endsWith('/auth/csrf')) return route.fulfill({ json: { token: crypto.randomUUID(), headerName: 'X-XSRF-TOKEN' } })
    if (pathname.endsWith('/auth/refresh')) return route.fulfill({ status: session ? 200 : 401, json: session ? { accessToken: crypto.randomUUID(), tokenType: 'Bearer', expiresIn: 900 } : { message: 'Sem sessão de medição' } })
    if (pathname.endsWith('/auth/login')) { session = true; return route.fulfill({ json: { accessToken: crypto.randomUUID(), tokenType: 'Bearer', expiresIn: 900 } }) }
    if (pathname.endsWith('/users/me')) return route.fulfill({ json: { id: 'benchmark-user', nome: 'Pessoa de teste', email: 'benchmark@example.test', fotoPerfil: null, ativo: true, criadoEm: '2026-01-01T00:00:00.000Z', atualizadoEm: '2026-01-01T00:00:00.000Z' } })
    if (pathname.endsWith('/auth/logout')) { session = false; return route.fulfill({ status: 204, body: '' }) }
    return route.fulfill({ json: {} })
  })
}

function resourcesSince(page, before) {
  return page.evaluate((known) => {
    const resources = performance.getEntriesByType('resource').filter((entry) => !known.includes(entry.name))
    const scripts = resources.filter((entry) => /\.m?js(?:\?|$)/i.test(entry.name))
    const styles = resources.filter((entry) => /\.css(?:\?|$)/i.test(entry.name))
    const totals = (entries) => ({ requested: entries.length, transferred: entries.reduce((sum, entry) => sum + entry.transferSize, 0), encoded: entries.reduce((sum, entry) => sum + entry.encodedBodySize, 0) })
    return { javascript: totals(scripts), css: totals(styles), resources: resources.length, names: resources.map((entry) => new URL(entry.name).pathname.split('/').at(-1)) }
  }, before)
}

const previews = []
let browser
const results = []
try {
  for (const build of builds) {
    const proc = spawn(process.execPath, [viteCli, 'preview', '--host', '127.0.0.1', '--port', String(build.port), '--strictPort', '--bypass-lock', '--outDir', build.outDir], { windowsHide: true, stdio: 'inherit' })
    previews.push(proc)
    build.baseUrl = `http://127.0.0.1:${build.port}`
    await waitForServer(build.baseUrl, proc)
  }
  browser = await chromium.launch({ headless: true })
  for (const build of builds) {
    for (const throttled of [false, true]) {
      const opens = [], warmOpens = [], firstJs = [], firstCss = [], firstRequests = [], warmRequests = []
      for (let sample = 0; sample < 5; sample += 1) {
        const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
        const page = await context.newPage()
        const origin = build.baseUrl
        await mockApi(page, origin)
        const cdp = await context.newCDPSession(page)
        await cdp.send('Network.enable')
        if (throttled) {
          await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
          await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
          await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: 204800, uploadThroughput: 96000, connectionType: 'cellular3g' })
        }
        await page.goto(`${origin}/login`, { waitUntil: 'domcontentloaded' })
        await page.getByRole('textbox', { name: 'Endereço de email' }).fill('benchmark@example.test')
        await page.getByRole('textbox', { name: 'Senha' }).fill('senha-sintetica-benchmark')
        await page.getByRole('button', { name: 'Entrar na minha conta' }).click()
        await page.waitForURL(/\/dashboard$/)
        await page.getByRole('button', { name: 'Biblioteca' }).click()
        await page.getByRole('link', { name: /Anotações Registre e organize suas ideias/ }).click()
        await page.waitForURL(/\/notes$/)
        const before = await page.evaluate(() => performance.getEntriesByType('resource').map((entry) => entry.name))
        const started = await page.evaluate(() => performance.now())
        await page.getByRole('button', { name: build.button }).click()
        await page.locator(build.locator).waitFor({ state: 'visible', timeout: 60_000 })
        await page.waitForTimeout(100)
        opens.push(await page.evaluate((start) => performance.now() - start, started))
        const first = await resourcesSince(page, before)
        firstJs.push(first.javascript.transferred); firstCss.push(first.css.transferred); firstRequests.push(first.resources)

        await page.getByRole('button', { name: 'Encerrar demonstração' }).click()
        await page.waitForURL(/\/notes$/)
        const warmBefore = await page.evaluate(() => performance.getEntriesByType('resource').map((entry) => entry.name))
        const warmStart = await page.evaluate(() => performance.now())
        await page.getByRole('button', { name: build.button }).click()
        await page.locator(build.locator).waitFor({ state: 'visible', timeout: 20_000 })
        await page.waitForTimeout(50)
        warmOpens.push(await page.evaluate((start) => performance.now() - start, warmStart))
        warmRequests.push((await resourcesSince(page, warmBefore)).resources)
        await context.close()
      }
      results.push({ editor: build.editor, scenario: throttled ? 'cpu4x-rtt100ms-1.6mbps' : 'sem-limitacao', firstOpenMs: summarize(opens), coldJavaScriptTransferBytes: summarize(firstJs), coldCssTransferBytes: summarize(firstCss), coldResourceRequests: summarize(firstRequests), warmOpenMs: summarize(warmOpens), warmResourceRequests: summarize(warmRequests) })
      console.log(JSON.stringify(results.at(-1)))
    }
  }
} catch (error) {
  console.error(error)
  process.exitCode = 1
} finally {
  await browser?.close()
  for (const process of previews) {
    process.kill('SIGTERM')
    await delay(100)
  }
}
