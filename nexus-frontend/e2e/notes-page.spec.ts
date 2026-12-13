import { expect, test } from '@playwright/test'
import { mockNexusApi } from './helpers'

async function signInToNotesTest(page: import('@playwright/test').Page) {
  await mockNexusApi(page)
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Endereço de email' }).fill('notes-e2e@example.test')
  await page.getByRole('textbox', { name: 'Senha' }).fill('senha-sintetica-e2e')
  await page.getByRole('button', { name: 'Entrar na minha conta' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

test('navegação para Anotações, visualização local e reflow mobile', async ({ page }) => {
  test.setTimeout(60_000)
  await signInToNotesTest(page)
  await page.getByRole('button', { name: 'Biblioteca' }).click()
  await page.getByRole('link', { name: /Anotações Registre e organize suas ideias/ }).click()
  await expect(page).toHaveURL(/\/notes$/)
  await expect(page.getByRole('heading', { name: 'Sua biblioteca está vazia' })).toBeVisible()
  await page.screenshot({ path: 'test-results/notes-empty.png', fullPage: true })

  await page.evaluate(() => {
    localStorage.setItem('nexus_notes', JSON.stringify([{
      id: '8b170bdd-dc82-4455-9878-5875751535e6',
      content: 'Nota de validação visual\nConteúdo sintético para verificar a tela de leitura.',
      createdAt: '2026-11-19T14:30:00.000Z',
      updatedAt: '2026-11-20T14:30:00.000Z',
    }]))
  })
  await page.reload()
  await expect(page.getByRole('button', { name: /Nota de validação visual/ })).toBeVisible()
  await page.getByRole('button', { name: /Nota de validação visual/ }).click()
  await expect(page.getByRole('region', { name: 'Área da anotação' }).getByRole('heading', { name: 'Sem título' })).toBeVisible()
  await page.screenshot({ path: 'test-results/notes-desktop-selected.png', fullPage: true })

  await page.setViewportSize({ width: 768, height: 1024 })
  const tabletOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(tabletOverflow).toBe(false)
  await page.screenshot({ path: 'test-results/notes-tablet.png', fullPage: true })
  await page.setViewportSize({ width: 320, height: 568 })
  await expect(page.getByRole('navigation', { name: 'Navegação mobile' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Voltar à lista de anotações' })).toBeVisible()
  const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(desktopOverflow).toBe(false)
  await page.screenshot({ path: 'test-results/notes-mobile-reading.png', fullPage: true })

  await page.getByRole('button', { name: 'Voltar à lista de anotações' }).click()
  await expect(page.getByRole('navigation', { name: 'Navegação mobile' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Sem título Nota de validação visual/ })).toBeFocused()
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(mobileOverflow).toBe(false)
  await page.screenshot({ path: 'test-results/notes-mobile-list.png', fullPage: true })
  await page.getByRole('button', { name: 'Abrir organização' }).click()
  await expect(page.getByRole('dialog', { name: 'Organização das anotações' })).toBeVisible()
  await page.screenshot({ path: 'test-results/notes-mobile-organization-sheet.png', fullPage: true })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Organização das anotações' })).toHaveCount(0)
})

test('modo de concentração preserva conteúdo e o shell global', async ({ page }) => {
  test.setTimeout(60_000)
  await signInToNotesTest(page)
  await page.goto('/notes')
  await page.evaluate(() => localStorage.setItem('nexus_notes', JSON.stringify([{
    id: '8b170bdd-dc82-4455-9878-5875751535e6',
    content: 'Conteúdo de leitura',
    createdAt: '2026-11-19T14:30:00.000Z',
  }])))
  await page.reload()
  await page.getByRole('button', { name: /Conteúdo de leitura/ }).click()
  await page.getByRole('button', { name: 'Concentrar' }).click()
  await expect(page.getByText(/Conteúdo de leitura/).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sair do foco' })).toBeVisible()
  await expect(page.getByRole('banner')).toBeVisible()
  await page.screenshot({ path: 'test-results/notes-desktop-focus.png', fullPage: true })
  await page.getByRole('button', { name: 'Sair do foco' }).click()
  await expect(page.getByRole('button', { name: 'Recolher organização' })).toBeVisible()
})

test('mantém foco global, navegação por rota e notas locais ao alternar módulos', async ({ page }) => {
  test.setTimeout(60_000)
  await signInToNotesTest(page)
  await page.evaluate(() => localStorage.setItem('nexus_notes', JSON.stringify([{
    id: '8b170bdd-dc82-4455-9878-5875751535e6',
    content: 'Anotação sintética preservada durante a navegação.',
    createdAt: '2026-11-19T14:30:00.000Z',
  }])))

  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await expect(page.getByText('Sessão em andamento')).toBeVisible()
  await page.getByRole('button', { name: 'Biblioteca' }).click()
  await page.getByRole('link', { name: /Anotações Registre e organize suas ideias/ }).click()
  await expect(page).toHaveURL(/\/notes$/)

  const desktopIndicator = page.getByTestId('focus-session-indicator-desktop')
  await expect(desktopIndicator).toBeVisible()
  await page.screenshot({ path: 'test-results/notes-desktop-focus-session.png', fullPage: true })
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 360, height: 800 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1366, height: 768 },
    { width: 1920, height: 1080 },
  ]) {
    await page.setViewportSize(viewport)
    const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(hasHorizontalOverflow, `overflow horizontal em ${viewport.width}×${viewport.height}`).toBe(false)
  }
  await page.setViewportSize({ width: 1366, height: 768 })
  await desktopIndicator.getByRole('button', { name: /Controles da sessão: Foco · em andamento/ }).click()
  await page.getByRole('button', { name: 'Pausar' }).click()
  await expect(desktopIndicator.getByRole('button', { name: /Controles da sessão: Foco · pausada/ })).toBeVisible()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(desktopIndicator.getByRole('button', { name: /Controles da sessão: Foco · em andamento/ })).toBeVisible()

  const focusData = await page.evaluate(() => ({
    notes: localStorage.getItem('nexus_notes'),
    sessions: JSON.parse(localStorage.getItem('nexus_focus_sessions') ?? '[]') as unknown[],
    timer: JSON.parse(localStorage.getItem('nexus_focus_timer_v1') ?? 'null') as { state?: { timers?: unknown[] } } | null,
  }))
  expect(JSON.parse(focusData.notes ?? '[]')).toHaveLength(1)
  expect(focusData.sessions).toHaveLength(0)
  expect(focusData.timer?.state?.timers).toHaveLength(1)

  await page.getByRole('link', { name: 'NEXUS, Dashboard' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await page.goBack()
  await expect(page).toHaveURL(/\/notes$/)
  await page.goForward()
  await expect(page).toHaveURL(/\/dashboard$/)

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('link', { name: 'Início', exact: true }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  const mobileIndicator = page.getByTestId('focus-session-indicator-mobile')
  await expect(mobileIndicator).toBeVisible()
  await page.getByRole('link', { name: 'Notas' }).click()
  await expect(page).toHaveURL(/\/notes$/)
  await expect(page.getByRole('link', { name: 'Notas' })).toHaveAttribute('aria-current', 'page')
  await expect(mobileIndicator.getByRole('button', { name: /Controles da sessão: Foco · em andamento/ })).toBeVisible()
  await page.screenshot({ path: 'test-results/notes-mobile-focus-session.png', fullPage: true })

  const menuTrigger = page.getByRole('button', { name: 'Funcionalidades' })
  await expect(menuTrigger).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'NEXUS, início' })).toBeVisible()
  await page.getByRole('link', { name: 'NEXUS, início' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(mobileIndicator).toBeVisible()
})
