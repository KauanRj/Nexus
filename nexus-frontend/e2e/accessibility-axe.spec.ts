import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { loginThroughUi, mockNexusApi, waitForVisualStability } from './helpers'

const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

async function expectNoWcagViolations(page: Page, state: string) {
  await waitForVisualStability(page)
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
  const summary = results.violations.map((violation) => {
    const targets = violation.nodes.map((node) => node.target.join(', ')).join('; ')
    return `${violation.id} (${violation.impact ?? 'sem impacto'}): ${violation.help} — ${targets}`
  }).join('\n')
  expect(results.violations, `Violações axe em ${state}:\n${summary}`).toEqual([])
}

async function openQuickAction(page: Page, action: string, dialogName: string) {
  await page.getByRole('button', { name: 'Abrir ações rápidas' }).click()
  await page.getByRole('button', { name: action }).click()
  const dialog = page.getByRole('dialog', { name: dialogName })
  await expect(dialog).toBeVisible()
  return dialog
}

test('axe: Login atende às regras WCAG selecionadas', async ({ page }) => {
  await mockNexusApi(page)
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'Bem-vindo de volta' })).toBeVisible()
  await expectNoWcagViolations(page, 'Login')
})

test('axe: Dashboard autenticado desktop e mega menu', async ({ page }) => {
  await loginThroughUi(page)
  await expectNoWcagViolations(page, 'Dashboard desktop')

  await page.getByRole('button', { name: 'Produtividade' }).click()
  await expect(page.getByRole('button', { name: /Tarefas Gerencie suas atividades diárias/ })).toBeVisible()
  await expectNoWcagViolations(page, 'mega menu de produtividade')
})

test('axe: Command Palette e busca mobile', async ({ page }) => {
  await loginThroughUi(page)
  await page.getByRole('button', { name: 'Buscar em tudo' }).first().click()
  await expect(page.getByRole('dialog', { name: 'Buscar em tudo' })).toBeVisible()
  await expectNoWcagViolations(page, 'busca global desktop')

  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Buscar em tudo' }).click()
  await expect(page.getByRole('button', { name: 'Voltar ao Dashboard' })).toBeVisible()
  await expectNoWcagViolations(page, 'busca global mobile')
})

test('axe: formulários de tarefa, hábito, evento, anotação e projeto em Bottom Sheets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await loginThroughUi(page)

  const forms = [
    { action: 'Nova tarefa', dialog: 'Nova tarefa' },
    { action: 'Novo hábito', dialog: 'Novo hábito' },
    { action: 'Novo evento', dialog: 'Novo evento' },
    { action: 'Nova anotação', dialog: 'Captura rápida' },
    { action: 'Novo projeto', dialog: 'Novo projeto' },
  ]

  for (const { action, dialog: dialogName } of forms) {
    const dialog = await openQuickAction(page, action, dialogName)
    await expectNoWcagViolations(page, `formulário ${dialogName} mobile`)
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  }
})

test('axe: confirmação de exclusão de projeto e personalização', async ({ page }) => {
  await loginThroughUi(page)
  await page.getByRole('button', { name: 'Novo projeto' }).click()
  const projectForm = page.getByRole('dialog', { name: 'Novo projeto' })
  await projectForm.getByLabel('Nome').fill('Projeto de auditoria axe')
  await projectForm.getByRole('button', { name: 'Criar projeto' }).click()
  await expect(projectForm).toHaveCount(0)

  await page.getByRole('button', { name: 'Excluir projeto Projeto de auditoria axe' }).click()
  await expect(page.getByRole('dialog', { name: 'Excluir projeto?' })).toBeVisible()
  await expectNoWcagViolations(page, 'confirmação de exclusão')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Personalizar Dashboard' }).click()
  await expect(page.getByRole('dialog', { name: 'Personalizar Dashboard' })).toBeVisible()
  await expectNoWcagViolations(page, 'personalização desktop')
})

test('axe: navegação mobile, Dashboard e personalização em viewport estreita', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await loginThroughUi(page)
  await expect(page.getByRole('navigation', { name: 'Navegação mobile' })).toBeVisible()
  await expectNoWcagViolations(page, 'Dashboard mobile em 320 CSS px')

  await page.getByRole('button', { name: 'Personalizar Dashboard' }).click()
  await expect(page.getByRole('dialog', { name: 'Personalizar Dashboard' })).toBeVisible()
  await expectNoWcagViolations(page, 'personalização mobile em 320 CSS px')
})

test('axe: biblioteca de anotações sem dados locais em desktop e mobile', async ({ page }) => {
  await loginThroughUi(page)
  await page.getByRole('button', { name: 'Biblioteca' }).click()
  await page.getByRole('link', { name: /Anotações Registre e organize suas ideias/ }).click()
  await expect(page.getByRole('heading', { name: 'Sua biblioteca está vazia' })).toBeVisible()
  await expectNoWcagViolations(page, 'Anotações desktop vazia')

  await page.setViewportSize({ width: 320, height: 568 })
  await expectNoWcagViolations(page, 'Anotações mobile em 320 CSS px')

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Abrir organização' }).click()
  await expect(page.getByRole('dialog', { name: 'Organização das anotações' })).toBeVisible()
  await expectNoWcagViolations(page, 'organização das anotações em Bottom Sheet')
})

test('axe: indicador global de foco durante a sessão no shell desktop e mobile', async ({ page }) => {
  await loginThroughUi(page)
  await page.evaluate(() => localStorage.setItem('nexus_focus_timer_v1', JSON.stringify({
    state: { timers: [{ mode: 'focus', status: 'running', remainingSeconds: 1200, deadlineAt: Date.now() + 1_200_000, pendingCompletions: [] }] },
    version: 1,
  })))
  await page.reload()

  const desktopIndicator = page.getByTestId('focus-session-indicator-desktop')
  await expect(desktopIndicator).toBeVisible()
  await expectNoWcagViolations(page, 'indicador de foco ativo desktop recolhido')
  await desktopIndicator.getByRole('button', { name: /Controles da sessão: Foco · em andamento/ }).click()
  await expectNoWcagViolations(page, 'controles expandidos do indicador de foco desktop')

  await page.setViewportSize({ width: 390, height: 844 })
  const mobileIndicator = page.getByTestId('focus-session-indicator-mobile')
  await expect(mobileIndicator).toBeVisible()
  await expectNoWcagViolations(page, 'indicador de foco ativo mobile recolhido')
  await mobileIndicator.getByRole('button', { name: /Controles da sessão: Foco · em andamento/ }).click()
  await expectNoWcagViolations(page, 'controles expandidos do indicador de foco mobile')
})
