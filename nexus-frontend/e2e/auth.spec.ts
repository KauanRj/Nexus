import { expect, test } from '@playwright/test'
import { loginThroughUi, mockNexusApi } from './helpers'

test('protege /dashboard e exige autenticação', async ({ page }) => {
  await mockNexusApi(page)
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Bem-vindo de volta' })).toBeVisible()
})

test('exibe erro de login sem autenticar para credenciais recusadas pela API simulada', async ({ page }) => {
  await mockNexusApi(page, { loginStatus: 401 })
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Endereço de email' }).fill(`e2e-${crypto.randomUUID()}@example.test`)
  await page.getByRole('textbox', { name: 'Senha' }).fill(crypto.randomUUID())
  await page.getByRole('button', { name: 'Entrar na minha conta' }).click()

  await expect(page.getByRole('alert')).toHaveText('Email ou senha incorretos.')
  await expect(page).toHaveURL(/\/login$/)
})

test('faz login e logout pela interface usando endpoints simulados', async ({ page }) => {
  await loginThroughUi(page)
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await expect(page.getByText('Sessão em andamento')).toBeVisible()
  await page.getByRole('button', { name: 'Abrir menu do perfil' }).click()
  await expect(page.getByText('e2e-user@example.test')).toBeVisible()
  await page.getByRole('button', { name: 'Sair da conta' }).click()

  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Bem-vindo de volta' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('nexus_focus_timer_v1'))).not.toBeNull()

  await page.getByRole('textbox', { name: 'Endereço de email' }).fill(`e2e-${crypto.randomUUID()}@example.test`)
  await page.getByRole('textbox', { name: 'Senha' }).fill(crypto.randomUUID())
  await page.getByRole('button', { name: 'Entrar na minha conta' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByText('Sessão em andamento')).toBeVisible()
  await expect(page.getByText(/^\d{2}:\d{2}$/).first()).not.toHaveText('25:00')
})
