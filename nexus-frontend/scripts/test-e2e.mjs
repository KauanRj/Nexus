import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const playwrightCli = require.resolve('@playwright/test/cli')
const viteCli = path.join(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js')
const externalBaseUrl = process.env.PLAYWRIGHT_BASE_URL?.trim()
const baseURL = externalBaseUrl || 'http://127.0.0.1:4173'

function waitForExit(child) {
  return new Promise((resolve, reject) => {
    child.once('error', reject)
    child.once('exit', (code, signal) => resolve({ code, signal }))
  })
}

async function waitForServer(server, url) {
  const deadline = Date.now() + 30_000

  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`O servidor Vite encerrou antes de ficar pronto (código ${server.exitCode}).`)
    }

    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(2_000) })
      if (response.ok) return
    } catch {
      // Aguarda a próxima tentativa enquanto o servidor inicia.
    }

    await delay(200)
  }

  throw new Error(`O servidor Vite não ficou disponível em ${url} dentro de 30 segundos.`)
}

async function stopServer(server) {
  if (!server || server.exitCode !== null || server.signalCode !== null) return

  const exited = waitForExit(server).catch(() => ({ code: null, signal: null }))
  server.kill('SIGTERM')
  const stopped = await Promise.race([exited.then(() => true), delay(3_000).then(() => false)])
  if (stopped) return

  if (process.platform === 'win32' && server.pid) {
    const taskkill = spawn('taskkill', ['/PID', String(server.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    })
    await waitForExit(taskkill).catch(() => undefined)
  } else {
    server.kill('SIGKILL')
  }

  await Promise.race([exited, delay(2_000)])
}

let viteServer
let exitCode = 1

try {
  if (!externalBaseUrl) {
    viteServer = spawn(process.execPath, [
      viteCli,
      '--host', '127.0.0.1',
      '--port', '4173',
      '--strictPort',
      '--bypass-lock',
    ], {
      cwd: projectRoot,
      stdio: 'inherit',
      windowsHide: true,
    })

    await waitForServer(viteServer, baseURL)
  }

  const playwright = spawn(process.execPath, [playwrightCli, 'test', ...process.argv.slice(2)], {
    cwd: projectRoot,
    stdio: 'inherit',
    windowsHide: true,
    env: { ...process.env, PLAYWRIGHT_BASE_URL: baseURL },
  })
  const result = await waitForExit(playwright)
  exitCode = result.code ?? 1
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Falha ao executar os testes E2E.')
} finally {
  await stopServer(viteServer)
}

process.exitCode = exitCode
