import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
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

test('destaca Notas visual e semanticamente nas rotas do módulo', async ({ page }) => {
  await signInToNotesTest(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/notes')

  const notesLink = page.getByRole('link', { name: 'Notas', exact: true })
  const agendaLink = page.getByRole('button', { name: 'Agenda', exact: true })
  await expect(notesLink).toHaveAttribute('aria-current', 'page')
  await expect(agendaLink).not.toHaveAttribute('aria-current')
  await expect(notesLink).toHaveCSS('color', 'rgb(16, 185, 129)')
  await expect(notesLink.locator('svg')).toHaveCSS('color', 'rgb(16, 185, 129)')
  await expect(notesLink.locator('span')).toHaveCSS('color', 'rgb(16, 185, 129)')
  await page.screenshot({ path: 'test-results/an71-mobile-notes-active.png', fullPage: true })

  await page.goto('/notes/folders')
  await expect(notesLink).toHaveAttribute('aria-current', 'page')
  await expect(notesLink).toHaveCSS('color', 'rgb(16, 185, 129)')
  await expect(agendaLink).not.toHaveCSS('color', 'rgb(16, 185, 129)')
  await expect(page.getByRole('button', { name: /Experimentar BlockNote/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Experimentar Tiptap/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Voltar às anotações' }).click()
  await expect(page).toHaveURL(/\/notes$/)
  await expect(page.getByRole('button', { name: /Experimentar BlockNote/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Experimentar Tiptap/ })).toBeVisible()
  await page.screenshot({ path: 'test-results/an71-mobile-demo-entry.png', fullPage: true })
  await page.getByRole('button', { name: /Experimentar BlockNote/ }).click()
  await expect(page).toHaveURL(/\/notes\/prototype$/)
  await expect(page.getByText('Mesmo conteúdo sintético; nenhuma nota real é alterada.')).toBeVisible()
  await page.screenshot({ path: 'test-results/an71-mobile-demo-editor.png', fullPage: true })
})

test('alcança o último bloco e as ferramentas em viewports curtas e estreitas', async ({ page }) => {
  test.setTimeout(90_000)
  await signInToNotesTest(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/notes')
  const demoButton = page.getByRole('button', { name: /Experimentar BlockNote/ })
  await expect(demoButton).toBeVisible()
  await demoButton.click()
  await expect(page).toHaveURL(/\/notes\/prototype$/)
  await expect(page.getByRole('toolbar', { name: 'Ferramentas do editor' })).toBeVisible()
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
    await expect(page.getByRole('toolbar', { name: 'Ferramentas do editor' })).toBeVisible()
    const layout = await page.evaluate(async () => {
      const editor = document.querySelector('.notes-block-editor')
      const scrollArea = editor?.closest<HTMLElement>('.notes-scroll-area')
      if (scrollArea) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
        scrollArea.scrollTo({ top: scrollArea.scrollHeight, behavior: 'instant' })
        await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      }
      const paragraphs = editor?.querySelectorAll('[data-content-type="paragraph"]')
      const last = paragraphs?.item((paragraphs.length ?? 1) - 1)
      const toolbar = editor?.querySelector('.notes-editor-tools')
      const toolbarRect = toolbar?.getBoundingClientRect()
      const toolbarControlsFit = Boolean(toolbarRect && [...(toolbar?.querySelectorAll('button') ?? [])].every((button) => {
        const rect = button.getBoundingClientRect()
        return rect.width > 0 && rect.left >= toolbarRect.left - 1 && rect.right <= toolbarRect.right + 1
      }))
      const listHeader = document.querySelector('[aria-label="Lista de anotações"] h2')
      return {
        horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
        scrollTop: scrollArea?.scrollTop ?? 0,
        scrollClientHeight: scrollArea?.clientHeight ?? 0,
        scrollHeight: scrollArea?.scrollHeight ?? 0,
        scrollOverflowY: scrollArea ? getComputedStyle(scrollArea).overflowY : 'missing',
        scrollTag: scrollArea?.tagName ?? 'missing',
        editorOverflowY: editor ? getComputedStyle(editor).overflowY : 'missing',
        lastBlockBottom: last?.getBoundingClientRect().bottom ?? 0,
        scrollBottom: scrollArea?.getBoundingClientRect().bottom ?? 0,
        mainHeight: document.querySelector('main')?.getBoundingClientRect().height ?? 0,
        notesHeight: document.querySelector('[aria-labelledby="notes-page-title"]')?.getBoundingClientRect().height ?? 0,
        toolbarVisible: Boolean(toolbar && toolbar.getBoundingClientRect().bottom <= window.innerHeight),
        toolbarControlsFit,
        listHeaderVisible: !listHeader || (listHeader.getBoundingClientRect().top >= 0 && listHeader.getBoundingClientRect().bottom <= window.innerHeight),
      }
    })
    expect(layout.horizontalOverflow, `overflow em ${viewport.width}×${viewport.height}`).toBe(false)
    expect(layout.scrollTop, `documento sem rolagem em ${viewport.width}×${viewport.height}: ${JSON.stringify(layout)}`).toBeGreaterThan(0)
    expect(layout.lastBlockBottom, `último bloco fora da região em ${viewport.width}×${viewport.height}`).toBeLessThanOrEqual(layout.scrollBottom + 4)
    expect(layout.toolbarVisible).toBe(true)
    expect(layout.toolbarControlsFit, `controles da toolbar fora da área em ${viewport.width}×${viewport.height}`).toBe(true)
    expect(layout.listHeaderVisible).toBe(true)
    await expect(page.getByRole('toolbar', { name: 'Ferramentas do editor' })).toBeVisible()
    if (viewport.width === 390 || viewport.width === 568) await page.screenshot({ path: `test-results/an71-editor-final-${viewport.width}x${viewport.height}.png`, fullPage: true })
    if (viewport.width === 390) {
      const editorAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      expect(editorAxe.violations).toEqual([])
    }
  }

  await page.setViewportSize({ width: 1366, height: 768 })
  await page.getByRole('button', { name: 'Concentrar' }).click()
  await page.evaluate(async () => {
    const scrollArea = document.querySelector('.notes-block-editor')?.closest<HTMLElement>('.notes-scroll-area')
    if (!scrollArea) return
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    scrollArea.scrollTo({ top: scrollArea.scrollHeight, behavior: 'instant' })
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  })
  await expect(page.getByRole('toolbar', { name: 'Ferramentas do editor' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sair do foco' })).toBeVisible()
  await expect(page.getByRole('toolbar', { name: 'Ferramentas do editor' })).toBeVisible()
  await page.screenshot({ path: 'test-results/an71-editor-final-focus-long.png', fullPage: true })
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

test('prototipa edição por blocos com conteúdo sintético sem alterar notas locais', async ({ page }) => {
  test.setTimeout(60_000)
  await signInToNotesTest(page)
  await page.evaluate(() => localStorage.setItem('nexus_notes', JSON.stringify([{
    id: '8b170bdd-dc82-4455-9878-5875751535e6',
    content: 'Nota local que não deve ser alterada pelo protótipo.',
    createdAt: '2026-11-19T14:30:00.000Z',
  }])))
  await page.reload()
  const localNotesBefore = await page.evaluate(() => localStorage.getItem('nexus_notes'))
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await expect(page.getByText('Sessão em andamento')).toBeVisible()
  await page.getByRole('button', { name: 'Biblioteca' }).click()
  await page.getByRole('link', { name: /Anotações Registre e organize suas ideias/ }).click()
  await expect(page).toHaveURL(/\/notes$/)
  await page.getByRole('button', { name: /Experimentar BlockNote/ }).click()
  await expect(page).toHaveURL(/\/notes\/prototype$/)
  await expect(page.getByRole('heading', { name: 'Demonstração BlockNote' })).toBeVisible()
  await expect(page.getByText('Mesmo conteúdo sintético; nenhuma nota real é alterada.')).toBeVisible()
  await expect(page.getByText('Prototipação do editor')).toBeVisible()
  await expect(page.getByText('Citação demonstrativa')).toBeVisible()
  await expect(page.getByText('Este editor ainda não salva dados.')).toBeVisible()
  await expect(page.getByRole('checkbox')).toBeVisible()
  await expect(page.getByText(/const status =/)).toBeVisible()
  await expect(page.getByTestId('focus-session-indicator-desktop')).toBeVisible()
  const editorAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(editorAxe.violations).toEqual([])
  await page.screenshot({ path: 'test-results/an71-editor-desktop.png', fullPage: true })
  await page.screenshot({ path: 'test-results/an71-editor-desktop-document.png', fullPage: true })
  await page.screenshot({ path: 'test-results/an71-editor-pomodoro-desktop.png', fullPage: true })

  await page.getByRole('button', { name: 'Inserir bloco' }).click()
  await expect(page.getByRole('listbox', { name: 'Comandos de bloco' })).toBeVisible()
  await page.screenshot({ path: 'test-results/an71-editor-slash-menu.png', fullPage: true })
  await page.screenshot({ path: 'test-results/an71-editor-command-menu.png', fullPage: true })
  await page.keyboard.press('Escape')

  const editor = page.locator('.bn-editor')
  await expect(editor).toBeVisible()
  const firstBlockNoteHeadingSize = await editor.locator('[data-content-type="heading"] h1').evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize))
  const desktopHeadingReference = await page.evaluate(() => Math.min(32, Math.max(26, window.innerWidth * 0.0235)))
  expect(firstBlockNoteHeadingSize).toBeCloseTo(desktopHeadingReference, 1)
  const lastParagraph = editor.getByText('Experimente comandos com / e atalhos de formatação.')
  await lastParagraph.click()
  await page.keyboard.press('End')
  await page.keyboard.type('/aviso')
  await expect(page.getByRole('option', { name: /Aviso/ })).toBeVisible()
  const desktopMenuAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(desktopMenuAxe.violations).toEqual([])
  await page.screenshot({ path: 'test-results/an71-editor-callout-menu.png', fullPage: true })
  await editor.getByText('Experimente comandos com / e atalhos de formatação.').click()
  await page.keyboard.press('End')
  await page.keyboard.type('/aviso')
  await expect(page.getByRole('option', { name: /Aviso/ })).toBeVisible()
  await page.getByRole('option', { name: /Aviso/ }).click()
  await expect(editor.getByText('Experimente comandos com / e atalhos de formatação.')).toBeVisible()

  await editor.getByText('Citação demonstrativa').click()
  await page.keyboard.press('End')
  await page.keyboard.press('Shift+ArrowLeft')
  await expect(page.getByRole('button', { name: 'Inserir link' })).toBeVisible()
  await page.screenshot({ path: 'test-results/an71-editor-formatting-toolbar-initial.png', fullPage: true })
  await page.screenshot({ path: 'test-results/an71-editor-formatting-toolbar.png', fullPage: true })
  await page.screenshot({ path: 'test-results/an71-editor-block-tools.png', fullPage: true })

  await editor.getByRole('checkbox').click()
  await expect(editor.getByRole('checkbox')).toBeChecked()
  await page.screenshot({ path: 'test-results/an71-editor-checklist.png', fullPage: true })
  await page.locator('[data-content-type="codeBlock"]').click()
  await page.getByRole('button', { name: 'Copiar código do bloco selecionado' }).click()
  await expect(page.getByText(/Código copiado|área de transferência não está disponível|Posicione o cursor/)).toBeVisible()
  await page.screenshot({ path: 'test-results/an71-editor-code-block.png', fullPage: true })

  await page.getByRole('button', { name: 'Concentrar' }).click()
  await expect(page.getByRole('button', { name: 'Sair do foco' })).toBeVisible()
  await page.screenshot({ path: 'test-results/an71-editor-focus-mode.png', fullPage: true })
  await page.getByRole('button', { name: 'Sair do foco' }).click()

  await page.setViewportSize({ width: 390, height: 844 })
  const mobileHeadingSize = await editor.locator('[data-content-type="heading"] h1').evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize))
  expect(mobileHeadingSize).toBeGreaterThanOrEqual(26)
  expect(mobileHeadingSize).toBeLessThanOrEqual(28)
  await page.screenshot({ path: 'test-results/an71-editor-mobile.png', fullPage: false })
  await expect(page.getByTestId('focus-session-indicator-mobile')).toBeVisible()
  await page.screenshot({ path: 'test-results/an71-editor-pomodoro-mobile.png', fullPage: true })
  await page.getByRole('button', { name: 'Inserir bloco' }).click()
  const mobileCommandSheet = page.getByRole('dialog', { name: 'Inserir bloco' })
  await expect(mobileCommandSheet).toBeVisible()
  await expect(mobileCommandSheet.getByRole('button').first()).toBeFocused()
  const mobileMenuAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(mobileMenuAxe.violations).toEqual([])
  await page.screenshot({ path: 'test-results/an71-editor-mobile-insert-menu.png', fullPage: true })
  await mobileCommandSheet.getByRole('button', { name: /Divisor/ }).click()
  await expect(page.locator('.bn-editor')).toBeFocused()
  await expect(page.locator('[data-content-type="divider"]')).toHaveCount(2)
  await page.keyboard.press('Control+z')
  await expect(page.locator('[data-content-type="divider"]')).toHaveCount(1)
  await page.keyboard.press('Control+Shift+z')
  await expect(page.locator('[data-content-type="divider"]')).toHaveCount(2)
  const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(hasHorizontalOverflow).toBe(false)

  const localNotesAfter = await page.evaluate(() => localStorage.getItem('nexus_notes'))
  expect(localNotesAfter).toBe(localNotesBefore)
  page.once('dialog', async (dialog) => { expect(dialog.message()).toContain('Descartar'); await dialog.accept() })
  await page.getByRole('button', { name: 'Encerrar demonstração' }).click()
  await expect(page).toHaveURL(/\/notes$/)
})

test('demonstra o Tiptap em desktop com o documento sintético sem alterar dados locais', async ({ page }) => {
  await signInToNotesTest(page)
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await expect(page.getByText('Sessão em andamento')).toBeVisible()
  const original = JSON.stringify([{ id: 'legacy', content: 'Nota local preservada', createdAt: '2026-01-01T00:00:00.000Z' }])
  await page.evaluate((value) => localStorage.setItem('nexus_notes', value), original)
  await page.goto('/notes')
  await page.getByRole('button', { name: /Experimentar Tiptap/ }).click()
  await expect(page).toHaveURL(/\/notes\/prototype-tiptap$/)
  await expect(page.getByRole('heading', { name: 'Demonstração Tiptap' })).toBeVisible()
  const content = page.locator('.notes-tiptap-content .ProseMirror')
  await expect(content).toBeVisible()
  const tiptapHeadingSize = await content.locator('h1').first().evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize))
  const tiptapHeadingReference = await page.evaluate(() => Math.min(32, Math.max(26, window.innerWidth * 0.0235)))
  expect(tiptapHeadingSize).toBeCloseTo(tiptapHeadingReference, 1)
  await expect(content.getByText('Prototipação do editor')).toBeVisible()
  await expect(content.getByRole('checkbox')).toHaveCount(1)
  await expect(content.locator('[data-nexus-callout]')).toBeVisible()
  const bulletList = content.locator('ul:not([data-type="taskList"])')
  const numberedList = content.locator('ol')
  await expect(bulletList.locator(':scope > li')).toHaveCount(2)
  await expect(numberedList.locator(':scope > li')).toHaveCount(2)
  expect(await bulletList.evaluate((node) => getComputedStyle(node).listStyleType)).toBe('disc')
  expect(await numberedList.evaluate((node) => getComputedStyle(node).listStyleType)).toBe('decimal')
  expect(await bulletList.locator(':scope > li').first().evaluate((node) => getComputedStyle(node).display)).toBe('list-item')
  await bulletList.locator(':scope > li').last().locator('p').click()
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Item criado durante a validação')
  await expect(bulletList.locator(':scope > li')).toHaveCount(3)
  const checklistItem = content.locator('li[data-type="taskItem"]').first()
  const checkboxRect = await checklistItem.locator('input[type="checkbox"]').boundingBox()
  const checklistTextRect = await checklistItem.locator(':scope > div p').boundingBox()
  expect(checkboxRect).not.toBeNull()
  expect(checklistTextRect).not.toBeNull()
  expect(Math.abs(checkboxRect!.y - checklistTextRect!.y)).toBeLessThan(12)
  expect(await checklistItem.locator('input').evaluate((node) => getComputedStyle(node).accentColor)).toBe('rgb(16, 185, 129)')
  await checklistItem.locator('input').click()
  await expect(checklistItem.locator('input')).toBeChecked()
  expect(await checklistItem.locator(':scope > div').evaluate((node) => getComputedStyle(node).textDecorationLine)).toContain('line-through')
  await page.keyboard.press('Control+z')
  await expect(checklistItem.locator('input')).not.toBeChecked()
  await page.keyboard.press('Control+Shift+z')
  await expect(checklistItem.locator('input')).toBeChecked()
  expect(await content.locator('[data-nexus-callout]').evaluate((node) => getComputedStyle(node, '::before').content)).toContain('ⓘ')
  const desktopAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(desktopAxe.violations).toEqual([])
  await page.screenshot({ path: 'test-results/an72-tiptap-desktop.png', fullPage: false })
  await page.screenshot({ path: 'test-results/an72-tiptap-formatting.png', fullPage: false })

  await page.getByRole('button', { name: 'Concentrar' }).click()
  await expect(page.getByRole('button', { name: 'Sair do foco' })).toBeVisible()
  await page.screenshot({ path: 'test-results/an72-tiptap-focus-mode.png', fullPage: false })
  await page.getByRole('button', { name: 'Sair do foco' }).click()

  await page.getByRole('button', { name: 'Inserir bloco' }).click()
  await expect(page.getByRole('listbox', { name: 'Comandos de bloco' })).toBeVisible()
  await page.screenshot({ path: 'test-results/an72-tiptap-command-menu.png', fullPage: false })
  await page.getByRole('option', { name: /Título 2/ }).click()
  await expect(content.locator('h2')).toHaveCount(2)
  await content.locator('pre').first().scrollIntoViewIfNeeded()
  const codeBlock = content.locator('pre').first()
  await expect(codeBlock).toContainText('const status = "rascunho";')
  await expect(codeBlock).toContainText('console.log(status);')
  await codeBlock.click()
  const languageSelector = page.getByRole('combobox', { name: 'Linguagem do código' })
  await expect(languageSelector).toHaveValue('typescript')
  await languageSelector.selectOption('java')
  await expect(languageSelector).toHaveValue('java')
  await expect(codeBlock).toContainText('console.log(status);')
  await page.screenshot({ path: 'test-results/an72-tiptap-code.png', fullPage: false })
  await content.getByRole('checkbox').first().scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'test-results/an72-tiptap-checklist-callout.png', fullPage: false })

  const lastBlock = content.getByText('Experimente comandos com / e atalhos de formatação.')
  await lastBlock.click()
  await page.keyboard.press('End')
  await page.keyboard.type(' /codigo')
  await expect(page.getByRole('option', { name: /Código/ })).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(content.locator('pre')).toHaveCount(2)

  expect(await page.evaluate(() => localStorage.getItem('nexus_notes'))).toBe(original)
})

test('demonstra o Tiptap em mobile, com comandos acessíveis e dados locais intactos', async ({ page }) => {
  await signInToNotesTest(page)
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await expect(page.getByText('Sessão em andamento')).toBeVisible()
  const original = JSON.stringify([{ id: 'legacy', content: 'Nota local preservada', createdAt: '2026-01-01T00:00:00.000Z' }])
  await page.evaluate((value) => localStorage.setItem('nexus_notes', value), original)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/notes')
  await page.getByRole('button', { name: /Experimentar Tiptap/ }).click()
  const content = page.locator('.notes-tiptap-content .ProseMirror')
  await expect(content).toBeVisible()
  expect(await content.locator('h1').first().evaluate((node) => getComputedStyle(node).fontSize)).toBe('26px')
  await expect(page.getByTestId('focus-session-indicator-mobile')).toBeVisible()
  await page.screenshot({ path: 'test-results/an72-tiptap-mobile.png', fullPage: false })
  await page.getByRole('button', { name: 'Inserir bloco' }).click()
  const sheet = page.getByRole('dialog', { name: 'Inserir bloco' })
  await expect(sheet).toBeVisible()
  await page.screenshot({ path: 'test-results/an72-tiptap-mobile-menu.png', fullPage: false })
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(axe.violations).toEqual([])
  await sheet.getByRole('button', { name: /Checklist/ }).click()
  await expect(content.getByRole('checkbox')).toHaveCount(2)
  const lastParagraph = content.locator('p').last()
  await lastParagraph.scrollIntoViewIfNeeded()
  await expect(lastParagraph).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
  expect(await page.evaluate(() => localStorage.getItem('nexus_notes'))).toBe(original)
  await page.screenshot({ path: 'test-results/an72-tiptap-mobile-last-block.png', fullPage: false })
})

test('Tiptap mostra placeholder somente no bloco vazio selecionado e permite digitar código vazio', async ({ page }) => {
  await signInToNotesTest(page)
  await page.goto('/notes')
  await page.getByRole('button', { name: /Experimentar Tiptap/ }).click()
  const content = page.locator('.notes-tiptap-content .ProseMirror')
  await expect(content).toBeVisible()

  const lastParagraph = content.locator('p').last()
  await lastParagraph.click()
  await page.keyboard.press('Control+End')
  await page.keyboard.press('Enter')
  const emptyCurrentBlock = content.locator('.is-empty[data-placeholder]')
  await expect(emptyCurrentBlock).toHaveCount(1)
  const placeholderStyle = await emptyCurrentBlock.evaluate((node) => ({
    content: getComputedStyle(node, '::before').content,
    color: getComputedStyle(node, '::before').color,
    style: getComputedStyle(node, '::before').fontStyle,
  }))
  expect(placeholderStyle.content).toContain('Digite um texto ou pressione / para inserir um bloco...')
  expect(placeholderStyle.color).not.toBe('rgba(0, 0, 0, 0)')
  expect(placeholderStyle.style).toBe('italic')
  await page.keyboard.type('rascunho')
  await expect(emptyCurrentBlock).toHaveCount(0)
  for (let index = 0; index < 'rascunho'.length; index += 1) await page.keyboard.press('Backspace')
  await expect(content.locator('.is-empty[data-placeholder]')).toHaveCount(1)

  await page.keyboard.type('/')
  await expect(page.getByRole('listbox', { name: 'Comandos de bloco' })).toBeVisible()
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Inserir bloco' }).click()
  await page.getByRole('option', { name: /^Código/ }).click()
  const code = content.locator('pre').last()
  await expect(code).toBeVisible()
  const selector = page.getByRole('combobox', { name: 'Linguagem do código' })
  await expect(selector).toHaveValue('text')
  await expect(page.getByRole('button', { name: 'Copiar código do bloco selecionado' })).toBeEnabled()
  await code.click()
  await page.keyboard.type('  const answer = 42;\n\treturn answer;')
  await expect(code).toContainText('const answer = 42;')
  await expect(code).toContainText('return answer;')
  expect(await code.evaluate((node) => getComputedStyle(node).whiteSpace)).toBe('pre')
  expect(await page.locator('.notes-tiptap-content .ProseMirror').evaluate((node) => node.textContent)).not.toContain('Digite um texto ou pressione / para inserir um bloco...')
})

test('registra capturas equivalentes dos dois editores em desktop e mobile', async ({ page }) => {
  await signInToNotesTest(page)

  async function capture(editor: 'blocknote' | 'tiptap', viewport: { width: number; height: number }, screenshot: string) {
    await page.setViewportSize(viewport)
    await page.goto('/notes')
    await page.getByRole('button', { name: editor === 'blocknote' ? /Experimentar BlockNote/ : /Experimentar Tiptap/ }).click()
    const scroller = page.locator('.notes-scroll-area').last()
    if (editor === 'blocknote') {
      const body = page.locator('.bn-editor[contenteditable="true"]').first()
      await expect(body).toBeVisible()
      await scroller.evaluate((node) => { node.scrollTop = 0 })
      await body.focus()
      const heading = page.locator('.bn-block-content[data-content-type="heading"] > .bn-inline-content').first()
      const headingSizes = await page.locator('.bn-block-content[data-content-type="heading"] > .bn-inline-content').evaluateAll((nodes) => nodes.slice(0, 3).map((node) => Number.parseFloat(getComputedStyle(node).fontSize)))
      const paragraph = page.locator('.bn-block-content[data-content-type="paragraph"] > .bn-inline-content').first()
      return { headingSize: await heading.evaluate((node) => getComputedStyle(node).fontSize), headingSizes, headingWeight: await heading.evaluate((node) => getComputedStyle(node).fontWeight), paragraphSize: await paragraph.evaluate((node) => getComputedStyle(node).fontSize), paragraphLineHeight: await paragraph.evaluate((node) => getComputedStyle(node).lineHeight), capture: () => page.screenshot({ path: screenshot, fullPage: false }) }
    }
    const body = page.locator('.notes-tiptap-content .ProseMirror')
    await expect(body).toBeVisible()
    await scroller.evaluate((node) => { node.scrollTop = 0 })
    await body.focus()
    const heading = body.locator('h1').first()
    const headingSizes = await body.locator('h1, h2, h3').evaluateAll((nodes) => nodes.slice(0, 3).map((node) => Number.parseFloat(getComputedStyle(node).fontSize)))
    const paragraph = body.locator('p').first()
    return { headingSize: await heading.evaluate((node) => getComputedStyle(node).fontSize), headingSizes, headingWeight: await heading.evaluate((node) => getComputedStyle(node).fontWeight), paragraphSize: await paragraph.evaluate((node) => getComputedStyle(node).fontSize), paragraphLineHeight: await paragraph.evaluate((node) => getComputedStyle(node).lineHeight), capture: () => page.screenshot({ path: screenshot, fullPage: false }) }
  }

  const desktopBlockNote = await capture('blocknote', { width: 1366, height: 900 }, 'test-results/an73-blocknote-desktop.png')
  await desktopBlockNote.capture()
  const desktopTiptap = await capture('tiptap', { width: 1366, height: 900 }, 'test-results/an73-tiptap-desktop.png')
  await desktopTiptap.capture()
  expect(desktopBlockNote.headingSize).toBe('32px')
  expect(desktopTiptap.headingSizes).toEqual(desktopBlockNote.headingSizes)
  desktopBlockNote.headingSizes.forEach((size, index) => expect(size).toBeCloseTo([32, 26, 21][index]!, 0))
  expect(desktopTiptap.headingSize).toBe(desktopBlockNote.headingSize)
  expect(desktopTiptap.headingWeight).toBe(desktopBlockNote.headingWeight)
  expect(desktopBlockNote.paragraphSize).toBe('16px')
  expect(desktopTiptap.paragraphSize).toBe(desktopBlockNote.paragraphSize)
  expect(desktopTiptap.paragraphLineHeight).toBe(desktopBlockNote.paragraphLineHeight)

  const mobileBlockNote = await capture('blocknote', { width: 390, height: 844 }, 'test-results/an73-blocknote-mobile.png')
  await mobileBlockNote.capture()
  const mobileTiptap = await capture('tiptap', { width: 390, height: 844 }, 'test-results/an73-tiptap-mobile.png')
  await mobileTiptap.capture()
  expect(mobileBlockNote.headingSize).toBe('26px')
  expect(mobileTiptap.headingSizes).toEqual(mobileBlockNote.headingSizes)
  mobileBlockNote.headingSizes.forEach((size, index) => expect(size).toBeCloseTo([26, 22, 18][index]!, 0))
  expect(mobileTiptap.headingSize).toBe(mobileBlockNote.headingSize)
  expect(mobileTiptap.headingWeight).toBe(mobileBlockNote.headingWeight)
  expect(mobileBlockNote.paragraphSize).toBe('16px')
  expect(mobileTiptap.paragraphSize).toBe(mobileBlockNote.paragraphSize)
  expect(mobileTiptap.paragraphLineHeight).toBe(mobileBlockNote.paragraphLineHeight)
})
