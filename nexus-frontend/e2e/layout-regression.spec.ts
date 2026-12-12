import { expect, test } from '@playwright/test'
import { loginThroughUi } from './helpers'

const viewportCases = [
  { width: 320, height: 568 },
  { width: 360, height: 844 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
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
    }
  }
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
    await expect(sheet.getByLabel('Nome da tarefa')).toBeVisible()
    await expect(sheet.getByRole('button', { name: 'Adicionar tarefa' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(sheet).toHaveCount(0)

    const fabBox = await page.getByRole('button', { name: 'Abrir ações rápidas' }).boundingBox()
    expect(fabBox).not.toBeNull()
    expect(fabBox!.x).toBeGreaterThanOrEqual(0)
    expect(fabBox!.x + fabBox!.width).toBeLessThanOrEqual(360)
  })
})
