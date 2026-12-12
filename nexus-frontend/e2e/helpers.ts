import { expect, type Page, type Route } from '@playwright/test'

const mockUser = {
  id: 'e2e-user',
  nome: 'Pessoa de teste',
  email: 'e2e-user@example.test',
  fotoPerfil: null,
  ativo: true,
  criadoEm: '2026-01-01T00:00:00.000Z',
  atualizadoEm: '2026-01-01T00:00:00.000Z',
}

const corsHeaders = {
  'access-control-allow-origin': process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:4173',
  'access-control-allow-credentials': 'true',
  'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'access-control-allow-headers': 'Content-Type, Authorization, X-XSRF-TOKEN',
  vary: 'Origin',
}

async function fulfillJson(route: Route, status: number, body: unknown) {
  await route.fulfill({
    status,
    headers: corsHeaders,
    contentType: 'application/json',
    body: JSON.stringify(body),
  })
}

/** All E2E API responses are intercepted here: no backend or database is contacted. */
export async function mockNexusApi(page: Page, options: { loginStatus?: number } = {}) {
  let hasMockSession = false

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const { pathname } = new URL(request.url())

    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders })
      return
    }

    if (pathname.endsWith('/auth/csrf')) {
      await fulfillJson(route, 200, { token: crypto.randomUUID(), headerName: 'X-XSRF-TOKEN' })
      return
    }

    if (pathname.endsWith('/auth/refresh')) {
      await fulfillJson(route, hasMockSession ? 200 : 401, hasMockSession
        ? { accessToken: crypto.randomUUID(), tokenType: 'Bearer', expiresIn: 900 }
        : { message: 'Sem sessão E2E' })
      return
    }

    if (pathname.endsWith('/auth/login')) {
      const status = options.loginStatus ?? 200
      hasMockSession = status === 200
      await fulfillJson(route, status, status === 200
        ? { accessToken: crypto.randomUUID(), tokenType: 'Bearer', expiresIn: 900 }
        : { message: 'Email ou senha incorretos.' })
      return
    }

    if (pathname.endsWith('/users/me')) {
      await fulfillJson(route, 200, mockUser)
      return
    }

    if (pathname.endsWith('/auth/logout')) {
      hasMockSession = false
      await route.fulfill({ status: 204, headers: corsHeaders, body: '' })
      return
    }

    await fulfillJson(route, 200, {})
  })
}

export async function loginThroughUi(page: Page) {
  await mockNexusApi(page)
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login$/)

  const email = `e2e-${crypto.randomUUID()}@example.test`
  const password = crypto.randomUUID()
  await page.getByRole('textbox', { name: 'Endereço de email' }).fill(email)
  await page.getByRole('textbox', { name: 'Senha' }).fill(password)
  await page.getByRole('button', { name: 'Entrar na minha conta' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('heading', { name: 'Visão geral' })).toBeVisible()
}

/** Wait for finite entrance/exit transitions before measuring rendered contrast or hit areas. */
export async function waitForVisualStability(page: Page) {
  await page.mouse.move(0, 0)
  await page.evaluate(async () => {
    const finiteRunningAnimations = document.getAnimations().filter((animation) => {
      const iterations = animation.effect instanceof KeyframeEffect
        ? animation.effect.getTiming().iterations
        : 1
      return animation.playState === 'running' && iterations !== Infinity
    })
    await Promise.all(finiteRunningAnimations.map((animation) => animation.finished.catch(() => undefined)))
  })
}
