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
  await expect(page.getByRole('button', { name: /Experimentar editor/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Voltar às anotações' }).click()
  await expect(page).toHaveURL(/\/notes$/)
  await expect(page.getByRole('button', { name: /Experimentar editor/ })).toBeVisible()
  await page.screenshot({ path: 'test-results/an71-mobile-demo-entry.png', fullPage: true })
  await page.getByRole('button', { name: /Experimentar editor/ }).click()
  await expect(page).toHaveURL(/\/notes\/prototype$/)
  await expect(page.getByText('Conteúdo sintético temporário; nada será salvo nas notas.')).toBeVisible()
  await page.screenshot({ path: 'test-results/an71-mobile-demo-editor.png', fullPage: true })
})

test('alcança o último bloco e as ferramentas em viewports curtas e estreitas', async ({ page }) => {
  test.setTimeout(90_000)
  await signInToNotesTest(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/notes')
  const demoButton = page.getByRole('button', { name: /Experimentar editor/ })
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
      const editor = document.querySelector('.notes-tiptap-content .ProseMirror')
      const scrollArea = editor?.closest<HTMLElement>('.notes-scroll-area')
      if (scrollArea) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
        scrollArea.scrollTo({ top: scrollArea.scrollHeight, behavior: 'instant' })
        await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      }
      const paragraphs = editor?.querySelectorAll('p')
      const last = paragraphs?.item((paragraphs.length ?? 1) - 1)
      const editorShell = editor?.closest('.notes-tiptap-editor')
      const toolbar = editorShell?.querySelector('.notes-tiptap-toolbar')
      const toolbarRect = toolbar?.getBoundingClientRect()
      const controlSelector = window.matchMedia('(max-width: 767px)').matches
        ? '.notes-tiptap-mobile-tools button'
        : '.notes-tiptap-desktop-tools button'
      const toolbarControlsFit = Boolean(toolbarRect && [...(editorShell?.querySelectorAll(controlSelector) ?? [])].every((button) => {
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
    const scrollArea = document.querySelector('.notes-tiptap-content .ProseMirror')?.closest<HTMLElement>('.notes-scroll-area')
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

test('demonstra o Tiptap em desktop com o documento sintético sem alterar dados locais', async ({ page }) => {
  await signInToNotesTest(page)
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await expect(page.getByText('Sessão em andamento')).toBeVisible()
  const original = JSON.stringify([{ id: 'legacy', content: 'Nota local preservada', createdAt: '2026-01-01T00:00:00.000Z' }])
  await page.evaluate((value) => localStorage.setItem('nexus_notes', value), original)
  await page.goto('/notes')
  await page.getByRole('button', { name: /Experimentar editor/ }).click()
  await expect(page).toHaveURL(/\/notes\/prototype$/)
  await expect(page.getByRole('heading', { name: 'Demonstração do editor' })).toBeVisible()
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

  const firstParagraph = content.locator('p').first()
  await firstParagraph.click()
  await page.keyboard.press('Home')
  await page.keyboard.press('Shift+End')
  const bubble = page.getByRole('toolbar', { name: 'Formatação da seleção' })
  await expect(bubble).toBeVisible()
  const bubbleBox = await bubble.boundingBox()
  const paragraphBox = await firstParagraph.boundingBox()
  expect(bubbleBox).not.toBeNull()
  expect(paragraphBox).not.toBeNull()
  expect(bubbleBox!.x).toBeGreaterThanOrEqual(0)
  expect(bubbleBox!.y).toBeGreaterThanOrEqual(0)
  expect(bubbleBox!.x + bubbleBox!.width).toBeLessThanOrEqual(1366)
  expect(bubbleBox!.y + bubbleBox!.height).toBeLessThanOrEqual(768)
  expect(Math.abs(bubbleBox!.y - paragraphBox!.y)).toBeLessThan(160)
  await page.screenshot({ path: 'test-results/an73b-tiptap-selection-toolbar.png', fullPage: false })
  await page.getByRole('button', { name: 'Inserir link' }).first().click()
  const linkForm = page.locator('.notes-tiptap-link-popover')
  await expect(linkForm).toBeVisible()
  const linkBox = await linkForm.boundingBox()
  expect(linkBox).not.toBeNull()
  expect(linkBox!.x).toBeGreaterThanOrEqual(0)
  expect(linkBox!.x + linkBox!.width).toBeLessThanOrEqual(1366)
  expect(linkBox!.y + linkBox!.height).toBeLessThanOrEqual(768)
  await expect(linkForm.getByLabel('Texto do link')).toBeVisible()
  await page.screenshot({ path: 'test-results/an73b-tiptap-link-editor.png', fullPage: false })
  await page.keyboard.press('Escape')
  await expect(linkForm).toHaveCount(0)

  await page.getByRole('button', { name: 'Concentrar' }).click()
  await expect(page.getByRole('button', { name: 'Sair do foco' })).toBeVisible()
  await page.screenshot({ path: 'test-results/an72-tiptap-focus-mode.png', fullPage: false })
  await page.getByRole('button', { name: 'Sair do foco' }).click()

  await page.getByRole('button', { name: 'Inserir bloco' }).click()
  const commandMenu = page.getByRole('listbox', { name: 'Comandos de bloco' })
  await expect(commandMenu).toBeVisible()
  const commandBox = await commandMenu.boundingBox()
  const insertButtonBox = await page.getByRole('button', { name: 'Inserir bloco' }).boundingBox()
  expect(commandBox).not.toBeNull()
  expect(insertButtonBox).not.toBeNull()
  expect(commandBox!.x).toBeGreaterThanOrEqual(0)
  expect(commandBox!.x + commandBox!.width).toBeLessThanOrEqual(1366)
  expect(commandBox!.y).toBeGreaterThanOrEqual(0)
  expect(commandBox!.y + commandBox!.height).toBeLessThanOrEqual(768)
  expect(Math.abs(commandBox!.x - insertButtonBox!.x)).toBeLessThan(400)
  await page.screenshot({ path: 'test-results/an72-tiptap-command-menu.png', fullPage: false })
  await page.getByRole('option', { name: /Título 2/ }).click()
  await expect(content.locator('h2')).toHaveCount(2)
  await content.locator('pre').first().scrollIntoViewIfNeeded()
  const codeBlock = content.locator('.notes-code-block').first()
  const codePre = codeBlock.locator('pre')
  await expect(codePre).toContainText('const status = "rascunho";')
  await expect(codePre).toContainText('console.log(status);')
  await expect(codePre.locator('code .hljs-keyword').first()).toHaveText('const')
  await codePre.click()
  const languageSelector = page.getByRole('combobox', { name: 'Linguagem do código' })
  await expect(languageSelector).toHaveValue('typescript')
  await languageSelector.selectOption('java')
  await expect(languageSelector).toHaveValue('java')
  await expect(codePre).toContainText('console.log(status);')
  await expect(codeBlock).toHaveAttribute('data-language', 'java')
  await page.screenshot({ path: 'test-results/an72-tiptap-code.png', fullPage: false })
  await content.getByRole('checkbox').first().scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'test-results/an72-tiptap-checklist-callout.png', fullPage: false })

  const lastBlock = content.getByText('Experimente comandos com / e atalhos de formatação.')
  await lastBlock.click()
  await page.keyboard.press('End')
  await page.keyboard.type(' /codigo')
  const slashMenu = page.getByRole('listbox', { name: 'Comandos de bloco' })
  await expect(page.getByRole('option', { name: /Código/ })).toBeVisible()
  const slashBox = await slashMenu.boundingBox()
  const slashContextBox = await lastBlock.boundingBox()
  expect(slashBox).not.toBeNull()
  expect(slashContextBox).not.toBeNull()
  expect(slashBox!.x).toBeGreaterThanOrEqual(0)
  expect(slashBox!.x + slashBox!.width).toBeLessThanOrEqual(1366)
  expect(slashBox!.y).toBeGreaterThanOrEqual(0)
  expect(slashBox!.y + slashBox!.height).toBeLessThanOrEqual(768)
  expect(Math.abs(slashBox!.y - slashContextBox!.y)).toBeLessThan(384)
  await page.screenshot({ path: 'test-results/an73b-tiptap-command-menu-near-viewport-edge.png', fullPage: false })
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
  await page.getByRole('button', { name: /Experimentar editor/ }).click()
  const content = page.locator('.notes-tiptap-content .ProseMirror')
  await expect(content).toBeVisible()
  expect(await content.locator('h1').first().evaluate((node) => getComputedStyle(node).fontSize)).toBe('26px')
  await expect(page.getByTestId('focus-session-indicator-mobile')).toBeVisible()
  await page.screenshot({ path: 'test-results/an72-tiptap-mobile.png', fullPage: false })
  await page.getByRole('button', { name: 'Inserir bloco' }).click()
  const sheet = page.getByRole('dialog', { name: 'Inserir bloco' })
  await expect(sheet).toBeVisible()
  const sheetBox = await sheet.boundingBox()
  expect(sheetBox).not.toBeNull()
  expect(sheetBox!.x).toBeGreaterThanOrEqual(0)
  expect(sheetBox!.x + sheetBox!.width).toBeLessThanOrEqual(390)
  // Wait for the existing entry animation to reach its final geometry, then
  // assert the actual sheet remains inside the mobile viewport.
  await expect.poll(async () => {
    const box = await sheet.boundingBox()
    return box ? box.y + box.height : Number.POSITIVE_INFINITY
  }).toBeLessThanOrEqual(845)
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
  await page.getByRole('button', { name: /Experimentar editor/ }).click()
  const content = page.locator('.notes-tiptap-content .ProseMirror')
  await expect(content).toBeVisible()

  const lastParagraph = content.locator('p').last()
  await lastParagraph.click()
  await page.keyboard.press('Control+End')
  await page.keyboard.press('Enter')
  const emptyCurrentBlock = content.locator('.is-empty[data-placeholder]')
  await expect(emptyCurrentBlock).toHaveCount(1)
  const emptyGeometry = await emptyCurrentBlock.evaluate((node) => {
    const element = node as HTMLElement
    const rect = element.getBoundingClientRect()
    const caretLine = element.querySelector('br.ProseMirror-trailingBreak')?.getBoundingClientRect()
    return { top: rect.top, lineHeight: Number.parseFloat(getComputedStyle(element).lineHeight), height: rect.height, caretTop: caretLine?.top ?? null, nextTop: element.nextElementSibling?.getBoundingClientRect().top ?? null }
  })
  expect(emptyGeometry.caretTop).not.toBeNull()
  expect(emptyGeometry.caretTop!).toBeGreaterThanOrEqual(emptyGeometry.top - 1)
  expect(emptyGeometry.caretTop!).toBeLessThanOrEqual(emptyGeometry.top + emptyGeometry.lineHeight * 0.6)
  if (emptyGeometry.nextTop !== null) expect(emptyGeometry.top + emptyGeometry.height).toBeLessThanOrEqual(emptyGeometry.nextTop + 1)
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
  const codeBlock = page.locator('.notes-code-block').last()
  const selector = codeBlock.getByRole('combobox', { name: 'Linguagem do código' })
  await expect(selector).toHaveValue('text')
  await expect(codeBlock.getByRole('button', { name: 'Copiar código' })).toBeEnabled()
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await selector.selectOption('typescript')
  await code.click()
  await page.keyboard.type('  const answer = 42;\n\treturn answer;')
  await expect(code).toContainText('const answer = 42;')
  await expect(code).toContainText('return answer;')
  await expect(code.locator('code .hljs-keyword').first()).toHaveText('const')
  await codeBlock.getByRole('button', { name: 'Copiar código' }).click()
  await expect(codeBlock.getByRole('status')).toContainText('Código copiado.')
  expect(await code.evaluate((node) => getComputedStyle(node).whiteSpace)).toBe('pre')
  expect(await page.locator('.notes-tiptap-content .ProseMirror').evaluate((node) => node.textContent)).not.toContain('Digite um texto ou pressione / para inserir um bloco...')
})

test('placeholders vazios usam texto contextual e mantêm cursor na primeira linha', async ({ page }) => {
  await signInToNotesTest(page)
  await page.goto('/notes')
  await page.getByRole('button', { name: /Experimentar editor/ }).click()
  const content = page.locator('.notes-tiptap-content .ProseMirror')
  await expect(content).toBeVisible()
  await page.setViewportSize({ width: 320, height: 568 })
  await content.locator('p').last().scrollIntoViewIfNeeded()

  await content.locator('p').last().click()
  await page.keyboard.press('Control+End')
  await page.keyboard.press('Enter')
  const empty = content.locator('.is-empty[data-placeholder]').last()
  await expect(empty).toHaveAttribute('data-placeholder', 'Digite um texto ou pressione / para inserir um bloco...')
  const paragraphMetrics = await empty.evaluate((node) => {
    const element = node as HTMLElement
    const rect = element.getBoundingClientRect()
    const caretLine = element.querySelector('br.ProseMirror-trailingBreak')?.getBoundingClientRect()
    const style = getComputedStyle(element)
    return { top: rect.top, bottom: rect.bottom, caretTop: caretLine?.top ?? null, nextTop: element.nextElementSibling?.getBoundingClientRect().top ?? null, lineHeight: Number.parseFloat(style.lineHeight) }
  })
  expect(paragraphMetrics.caretTop).not.toBeNull()
  expect(paragraphMetrics.caretTop!).toBeGreaterThanOrEqual(paragraphMetrics.top - 1)
  expect(paragraphMetrics.caretTop!).toBeLessThanOrEqual(paragraphMetrics.top + paragraphMetrics.lineHeight * 0.6)
  expect(paragraphMetrics.bottom - paragraphMetrics.top).toBeGreaterThanOrEqual(paragraphMetrics.lineHeight * 2 - 1)
  if (paragraphMetrics.nextTop !== null) expect(paragraphMetrics.bottom).toBeLessThanOrEqual(paragraphMetrics.nextTop + 1)
  await empty.scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'test-results/an73b-empty-paragraph-placeholder-mobile.png' })
  await page.keyboard.type('Início')
  await expect(empty).toHaveCount(0)
  expect(await content.evaluate((node) => node.textContent)).not.toContain('Digite um texto ou pressione / para inserir um bloco...')
  for (let index = 0; index < 'Início'.length; index += 1) await page.keyboard.press('Backspace')
  await expect(content.locator('.is-empty[data-placeholder]').last()).toHaveAttribute('data-placeholder', 'Digite um texto ou pressione / para inserir um bloco...')

  const insert = async (commandName: RegExp, targetSelector: string, expectedPlaceholder: string, screenshotName: string) => {
    await page.getByRole('button', { name: 'Inserir bloco' }).click()
    await page.getByRole('button', { name: commandName }).click()
    const current = content.locator(targetSelector).last()
    await current.click({ position: { x: 2, y: 2 } })
    await expect(current).toHaveAttribute('data-placeholder', expectedPlaceholder)
    const measurement = await current.evaluate((node) => {
      const element = node as HTMLElement
      const rect = element.getBoundingClientRect()
      const caretLine = element.querySelector('br.ProseMirror-trailingBreak')?.getBoundingClientRect()
      return { top: rect.top, lineHeight: Number.parseFloat(getComputedStyle(element).lineHeight), caretTop: caretLine?.top ?? null }
    })
    expect(measurement.caretTop).not.toBeNull()
    expect(measurement.caretTop!).toBeGreaterThanOrEqual(measurement.top - 1)
    expect(measurement.caretTop!).toBeLessThanOrEqual(measurement.top + measurement.lineHeight * 0.6)
    await current.scrollIntoViewIfNeeded()
    await page.screenshot({ path: `test-results/an73b-empty-${screenshotName}.png`, fullPage: false })
    if (screenshotName !== 'callout') await page.keyboard.press('Control+z')
  }

  await insert(/^Título 1/, 'h1', 'Título 1', 'heading')
  await insert(/^Lista com marcadores/, 'ul:not([data-type="taskList"]) li p', 'Digite um item...', 'bullets')
  await insert(/^Lista numerada/, 'ol li p', 'Digite um item...', 'numbered')
  await insert(/^Checklist/, 'ul[data-type="taskList"] li p', 'Digite uma tarefa...', 'checklist')
  await insert(/^Citação/, 'blockquote p', 'Digite uma citação...', 'quote')
  await insert(/^Código/, '.notes-code-block code', 'Digite seu código...', 'code')
  await insert(/^Aviso/, 'aside[data-nexus-callout]', 'Digite uma informação...', 'callout')
})

test('seções de Anotações ocupam full bleed e comunicam ações indisponíveis', async ({ page }) => {
  await signInToNotesTest(page)
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/notes')
  const navigateNotesRoute = async (route: string) => {
    await page.evaluate((nextRoute) => {
      window.history.pushState({}, '', nextRoute)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }, route)
  }

  const primarySections = ['', 'recent', 'favorites', 'pinned']
  for (const section of primarySections) {
    const route = section ? `/notes/${section}` : '/notes'
    if (section) await navigateNotesRoute(route)
    const notesLayout = page.locator('section[aria-labelledby="notes-page-title"]')
    await expect(notesLayout).toBeVisible()
    const bounds = await page.evaluate(() => {
      const main = document.querySelector('#dashboard-main')!.getBoundingClientRect()
      const notes = document.querySelector('section[aria-labelledby="notes-page-title"]')!.getBoundingClientRect()
      return { main: { x: main.x, y: main.y, width: main.width, height: main.height }, notes: { x: notes.x, y: notes.y, width: notes.width, height: notes.height } }
    })
    expect(bounds.notes.x).toBe(bounds.main.x)
    expect(bounds.notes.y).toBe(bounds.main.y)
    expect(bounds.notes.width).toBe(bounds.main.width)
    expect(Math.abs(bounds.notes.height - bounds.main.height)).toBeLessThanOrEqual(1)
    if (section === '') await page.screenshot({ path: 'test-results/an73b-all-desktop.png' })
  }

  const collections = ['folders', 'tags', 'archive', 'trash']
  for (const collection of collections) {
    await navigateNotesRoute(`/notes/${collection}`)
    const layout = page.getByTestId('notes-desktop-collection-layout')
    await expect(layout).toBeVisible()
    const geometry = await page.evaluate(() => {
      const main = document.querySelector('#dashboard-main')!.getBoundingClientRect()
      const collection = document.querySelector('[data-testid="notes-desktop-collection-layout"]')!.getBoundingClientRect()
      return { main: { x: main.x, y: main.y, width: main.width, height: main.height }, collection: { x: collection.x, y: collection.y, width: collection.width, height: collection.height }, radius: getComputedStyle(document.querySelector('[data-testid="notes-desktop-collection-layout"]')!).borderRadius }
    })
    expect(geometry.collection.x).toBe(geometry.main.x)
    expect(geometry.collection.y).toBe(geometry.main.y)
    expect(geometry.collection.width).toBe(geometry.main.width)
    expect(Math.abs(geometry.collection.height - geometry.main.height)).toBeLessThanOrEqual(1)
    expect(geometry.radius).toBe('0px')
    if (collection === 'folders' || collection === 'tags') {
      const createButton = page.getByRole('button', { name: collection === 'folders' ? 'Criar pasta' : 'Criar tag' })
      await expect(createButton).toBeDisabled()
      await expect(createButton).toHaveAttribute('aria-describedby', 'notes-collection-action-help')
      expect(await createButton.evaluate((button) => getComputedStyle(button).backgroundColor)).not.toBe('rgb(16, 185, 129)')
    }
    if (collection === 'folders' || collection === 'tags') await page.screenshot({ path: `test-results/an73b-${collection}-desktop.png` })
  }

  await page.setViewportSize({ width: 390, height: 844 })
  for (const collection of collections) {
    await navigateNotesRoute(`/notes/${collection}`)
    const mobileCollection = page.getByTestId('notes-mobile-collection-layout')
    await expect(mobileCollection).toBeVisible()
    const mobileGeometry = await page.evaluate(() => {
      const main = document.querySelector('#dashboard-main')!.getBoundingClientRect()
      const collection = document.querySelector('[data-testid="notes-mobile-collection-layout"]')!.getBoundingClientRect()
      return { main: { x: main.x, y: main.y, width: main.width, height: main.height }, collection: { x: collection.x, y: collection.y, width: collection.width, height: collection.height } }
    })
    expect(mobileGeometry.collection.x).toBe(mobileGeometry.main.x)
    expect(mobileGeometry.collection.y).toBe(mobileGeometry.main.y)
    expect(mobileGeometry.collection.width).toBe(mobileGeometry.main.width)
    expect(Math.abs(mobileGeometry.collection.height - mobileGeometry.main.height)).toBeLessThanOrEqual(1)
    if (collection === 'folders' || collection === 'tags') await page.screenshot({ path: `test-results/an73b-${collection}-mobile.png` })
  }

  for (const section of primarySections) {
    const route = section ? `/notes/${section}` : '/notes'
    await navigateNotesRoute(route)
    const notesLayout = page.locator('section[aria-labelledby="notes-page-title"]')
    await expect(notesLayout).toBeVisible()
    const bounds = await page.evaluate(() => {
      const main = document.querySelector('#dashboard-main')!.getBoundingClientRect()
      const notes = document.querySelector('section[aria-labelledby="notes-page-title"]')!.getBoundingClientRect()
      return { main: { x: main.x, y: main.y, width: main.width, height: main.height }, notes: { x: notes.x, y: notes.y, width: notes.width, height: notes.height } }
    })
    expect(bounds.notes.x).toBe(bounds.main.x)
    expect(bounds.notes.y).toBe(bounds.main.y)
    expect(bounds.notes.width).toBe(bounds.main.width)
    expect(Math.abs(bounds.notes.height - bounds.main.height)).toBeLessThanOrEqual(1)
    if (section === '') await page.screenshot({ path: 'test-results/an73b-all-mobile.png' })
  }
})

test('confirma escala tipográfica e captura a demonstração Tiptap em desktop e mobile', async ({ page }) => {
  await signInToNotesTest(page)
  for (const viewport of [{ width: 1366, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport)
    await page.goto('/notes')
    await page.getByRole('button', { name: /Experimentar editor/ }).click()
    const content = page.locator('.notes-tiptap-content .ProseMirror')
    await expect(content).toBeVisible()
    const sizes = await Promise.all(['h1', 'h2', 'h3', 'p'].map((selector) => content.locator(selector).first().evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize))))
    const expected = viewport.width < 768 ? [26, 22, 18, 16] : [32, 26, 21, 16]
    sizes.forEach((size, index) => expect(size, `${['H1', 'H2', 'H3', 'parágrafo'][index]} em ${viewport.width}px`).toBeCloseTo(expected[index]!, 0))
    await content.click()
    await content.evaluate((node) => node.closest('.notes-scroll-area')?.scrollTo({ top: 0, behavior: 'instant' }))
    const size = viewport.width < 768 ? 'mobile' : 'desktop'
    await page.screenshot({ path: `test-results/an73b-tiptap-${size}.png`, fullPage: false })
  }
})
