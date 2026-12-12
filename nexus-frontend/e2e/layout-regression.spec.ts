import { expect, test } from '@playwright/test'
import { loginThroughUi, waitForVisualStability } from './helpers'

const viewportCases = [
  { width: 320, height: 568 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1366, height: 768 },
]

test('mantém viewport, conteúdo e navegação dentro dos limites em todas as larguras solicitadas', async ({ page }) => {
  await loginThroughUi(page)

  for (const viewport of viewportCases) {
    await page.setViewportSize(viewport)
    await expect(page.getByRole('heading', { name: 'Visão geral' })).toBeVisible()
    const dimensions = await page.evaluate(() => {
      const root = document.getElementById('root')
      const shell = document.querySelector<HTMLElement>('.mobile-dashboard-scroll')?.parentElement
      return {
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        root: root?.scrollWidth ?? 0,
        shell: shell?.scrollWidth ?? 0,
        visualViewportWidth: window.visualViewport?.width ?? 0,
        visualViewportScale: window.visualViewport?.scale ?? 0,
      }
    })

    expect(dimensions.viewport).toBe(viewport.width)
    expect(dimensions.document).toBeLessThanOrEqual(viewport.width)
    expect(dimensions.body).toBeLessThanOrEqual(viewport.width)
    expect(dimensions.root).toBeLessThanOrEqual(viewport.width)
    expect(dimensions.shell).toBeLessThanOrEqual(viewport.width)
    expect(dimensions.visualViewportScale).toBe(1)

    if (viewport.width < 768) {
      const header = page.getByRole('banner')
      const navigation = page.getByRole('navigation', { name: 'Navegação mobile' })
      const fab = page.getByRole('button', { name: 'Abrir ações rápidas' })
      await expect(header).toBeVisible()
      await expect(navigation).toBeVisible()
      await expect(fab).toBeVisible()

      const [headerBox, navigationBox, fabBox] = await Promise.all([
        header.boundingBox(), navigation.boundingBox(), fab.boundingBox(),
      ])
      expect(headerBox).not.toBeNull()
      expect(navigationBox).not.toBeNull()
      expect(fabBox).not.toBeNull()
      expect(navigationBox!.x).toBeGreaterThanOrEqual(0)
      expect(navigationBox!.x + navigationBox!.width).toBeLessThanOrEqual(viewport.width)
      expect(navigationBox!.y + navigationBox!.height).toBeGreaterThanOrEqual(viewport.height - 2)
      expect(fabBox!.x).toBeGreaterThanOrEqual(0)
      expect(fabBox!.x + fabBox!.width).toBeLessThanOrEqual(viewport.width)
    } else {
      await expect(page.getByRole('navigation', { name: 'Navegação mobile' })).toBeHidden()
      await expect(page.getByRole('button', { name: 'Abrir menu do perfil' })).toBeVisible()
      if (viewport.width < 1280) {
        const primaryNavigation = page.getByRole('navigation', { name: 'Navegação principal' })
        await primaryNavigation.getByRole('button', { name: 'Produtividade' }).click()
        const menuItem = page.locator('#desktop-primary-menu-produtividade').getByRole('button', { name: /Tarefas/ })
        await expect(menuItem).toBeVisible()
        const menuBox = await menuItem.boundingBox()
        expect(menuBox).not.toBeNull()
        expect(menuBox!.x).toBeGreaterThanOrEqual(0)
        expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(viewport.width)
        await primaryNavigation.getByRole('button', { name: 'Produtividade' }).click()
      }
    }
  }
})

test('mantém o shell dentro da viewport em orientação horizontal mobile', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 })
  await loginThroughUi(page)
  await expect(page.getByRole('banner')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Navegação mobile' })).toBeVisible()
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }))
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport)
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport)
})

test.describe('áreas de toque mobile', () => {
  test.use({ isMobile: true, hasTouch: true, deviceScaleFactor: 1, viewport: { width: 320, height: 568 } })

  test('mantém alvos primários e ações rápidas com pelo menos 44 CSS px', async ({ page }) => {
    await loginThroughUi(page)

    const mobileControls = [
      page.getByRole('link', { name: 'NEXUS, início' }),
      page.getByRole('button', { name: 'Buscar em tudo' }),
      page.getByRole('button', { name: 'Abrir agenda e notificações' }),
      page.getByRole('button', { name: 'Abrir menu do perfil' }),
      page.getByRole('navigation', { name: 'Navegação mobile' }).getByRole('button', { name: 'Início' }),
      page.getByRole('navigation', { name: 'Navegação mobile' }).getByRole('button', { name: 'Tarefas' }),
      page.getByRole('navigation', { name: 'Navegação mobile' }).getByRole('button', { name: 'Mais' }),
      page.getByRole('button', { name: 'Abrir ações rápidas' }),
    ]

    for (const control of mobileControls) {
      const box = await control.boundingBox()
      expect(box, 'controle mobile deve estar visível').not.toBeNull()
      expect(box!.width).toBeGreaterThanOrEqual(44)
      expect(box!.height).toBeGreaterThanOrEqual(44)
    }

    await page.getByRole('button', { name: 'Abrir ações rápidas' }).tap()
    const createTask = page.getByRole('button', { name: 'Nova tarefa' })
    await waitForVisualStability(page)
    const actionBox = await createTask.boundingBox()
    expect(actionBox).not.toBeNull()
    expect(actionBox!.width).toBeGreaterThanOrEqual(44)
    expect(actionBox!.height).toBeGreaterThanOrEqual(44)
    await createTask.tap()

    const dialog = page.getByRole('dialog', { name: 'Nova tarefa' })
    await waitForVisualStability(page)
    const formActions = [dialog.getByRole('button', { name: 'Cancelar' }), dialog.getByRole('button', { name: 'Adicionar tarefa' })]
    for (const control of formActions) {
      const box = await control.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.width).toBeGreaterThanOrEqual(44)
      expect(box!.height).toBeGreaterThanOrEqual(44)
    }

    await dialog.getByLabel(/Nome da tarefa/).fill('Alvo de toque')
    await dialog.getByLabel(/Horário/).fill('09:00')
    await dialog.getByRole('button', { name: 'Adicionar tarefa' }).tap()
    const taskCheckbox = page.getByRole('checkbox', { name: 'Concluir tarefa: Alvo de toque' })
    const taskHitArea = await taskCheckbox.locator('xpath=ancestor::label').boundingBox()
    expect(taskHitArea).not.toBeNull()
    expect(taskHitArea!.width).toBeGreaterThanOrEqual(44)
    expect(taskHitArea!.height).toBeGreaterThanOrEqual(44)

    const deleteTask = page.getByRole('button', { name: 'Excluir tarefa: Alvo de toque' })
    const deleteBox = await deleteTask.boundingBox()
    expect(deleteBox).not.toBeNull()
    expect(deleteBox!.width).toBeGreaterThanOrEqual(44)
    expect(deleteBox!.height).toBeGreaterThanOrEqual(44)
  })
})

test('mantém ações de confirmação da personalização acessíveis em viewport mobile baixa', async ({ page }) => {
  await loginThroughUi(page)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.getByRole('button', { name: 'Personalizar Dashboard' }).click()

  const dialog = page.getByRole('dialog', { name: 'Personalizar Dashboard' })
  const restore = dialog.getByRole('button', { name: 'Restaurar padrão' })
  const cancel = dialog.getByRole('button', { name: 'Cancelar' })
  const save = dialog.getByRole('button', { name: 'Salvar alterações' })
  await expect(restore).toBeVisible()
  await expect(cancel).toBeVisible()
  await expect(save).toBeVisible()

  const [restoreBox, cancelBox, saveBox] = await Promise.all([
    restore.boundingBox(), cancel.boundingBox(), save.boundingBox(),
  ])
  for (const box of [restoreBox, cancelBox, saveBox]) {
    expect(box).not.toBeNull()
    expect(box!.y).toBeGreaterThanOrEqual(0)
    expect(box!.y + box!.height).toBeLessThanOrEqual(568)
  }
})

test('mantém FAB e Bottom Sheet funcionais com movimento reduzido', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await loginThroughUi(page)

  await page.getByRole('button', { name: 'Abrir ações rápidas' }).click()
  await page.getByRole('button', { name: 'Nova anotação' }).click()

  const dialog = page.getByRole('dialog', { name: 'Captura rápida' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('textbox', { name: 'Conteúdo da anotação' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test.describe('shell mobile com emulação de toque', () => {
  test.use({ isMobile: true, hasTouch: true, deviceScaleFactor: 1, viewport: { width: 360, height: 844 } })

  test('mantém escala 1, navegação inferior, FAB e Bottom Sheet utilizáveis por toque', async ({ page }) => {
    await loginThroughUi(page)
    const viewport = await page.evaluate(() => ({
      scale: window.visualViewport?.scale,
      width: window.visualViewport?.width,
      innerWidth: window.innerWidth,
    }))
    expect(viewport.scale).toBe(1)
    expect(viewport.width).toBe(viewport.innerWidth)

    const mobileHeader = page.getByRole('banner')
    const nav = page.getByRole('navigation', { name: 'Navegação mobile' })
    await expect(mobileHeader).toBeVisible()
    await expect(nav).toBeVisible()
    await nav.getByRole('button', { name: 'Tarefas' }).tap()
    await expect(nav.getByRole('button', { name: 'Tarefas' })).toHaveAttribute('aria-current', 'location')

    await page.getByRole('button', { name: 'Abrir ações rápidas' }).tap()
    await page.getByRole('button', { name: 'Nova tarefa' }).tap()
    const sheet = page.getByRole('dialog', { name: 'Nova tarefa' })
    await expect(sheet).toBeVisible()
    await expect(sheet.getByLabel(/Nome da tarefa/)).toBeVisible()
    await expect(sheet.getByRole('button', { name: 'Adicionar tarefa' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(sheet).toHaveCount(0)

    const fabBox = await page.getByRole('button', { name: 'Abrir ações rápidas' }).boundingBox()
    expect(fabBox).not.toBeNull()
    expect(fabBox!.x).toBeGreaterThanOrEqual(0)
    expect(fabBox!.x + fabBox!.width).toBeLessThanOrEqual(360)
  })
})
