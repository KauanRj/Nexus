import { expect, test } from '@playwright/test'
import { mockNexusApi } from './helpers'

function luminance(hex: string) {
  const channels = hex.replace('#', '').match(/.{2}/g)
  if (!channels || channels.length !== 3) throw new Error(`Cor inválida: ${hex}`)
  const components = channels.map((channel) => {
    const value = Number.parseInt(channel, 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  const [red, green, blue] = components
  if (red === undefined || green === undefined || blue === undefined) throw new Error(`Cor inválida: ${hex}`)
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrastRatio(foreground: string, background: string) {
  const foregroundLuminance = luminance(foreground)
  const backgroundLuminance = luminance(background)
  return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05)
    / (Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
}

function rgbToHex(rgb: string) {
  const channels = rgb.match(/\d+/g)?.slice(0, 3).map(Number)
  if (!channels || channels.length !== 3) throw new Error(`Cor RGB inválida: ${rgb}`)
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

test('mantém contraste mínimo em placeholder, borda de campo e ação destrutiva', async ({ page }) => {
  await mockNexusApi(page)
  await page.goto('/login')

  const loginEmail = page.getByRole('textbox', { name: 'Endereço de email' })
  const emailColors = await loginEmail.evaluate((input) => {
    const styles = getComputedStyle(input)
    return {
      placeholder: getComputedStyle(input, '::placeholder').color,
      background: styles.backgroundColor,
      border: styles.borderTopColor,
    }
  })
  expect(contrastRatio(rgbToHex(emailColors.placeholder), rgbToHex(emailColors.background))).toBeGreaterThanOrEqual(4.5)
  expect(contrastRatio(rgbToHex(emailColors.border), rgbToHex(emailColors.background))).toBeGreaterThanOrEqual(3)
  await page.keyboard.press('Tab')
  await expect(loginEmail).toBeFocused()
  const focusedBorder = await loginEmail.evaluate((input) => getComputedStyle(input).borderTopColor)
  expect(contrastRatio(rgbToHex(focusedBorder), rgbToHex(emailColors.background))).toBeGreaterThanOrEqual(3)

  await page.getByRole('textbox', { name: 'Endereço de email' }).fill(`contrast-${crypto.randomUUID()}@example.test`)
  await page.getByRole('textbox', { name: 'Senha' }).fill(crypto.randomUUID())
  await page.getByRole('button', { name: 'Entrar na minha conta' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await page.getByRole('button', { name: 'Novo projeto' }).click()
  const projectForm = page.getByRole('dialog', { name: 'Novo projeto' })
  await projectForm.getByLabel('Nome').fill('Projeto de contraste')
  await projectForm.getByRole('button', { name: 'Criar projeto' }).click()
  await expect(projectForm).toHaveCount(0)

  await page.getByRole('button', { name: 'Excluir projeto Projeto de contraste' }).click()
  const confirmDelete = page.getByRole('dialog', { name: 'Excluir projeto?' }).getByRole('button', { name: 'Excluir projeto' })
  const buttonColors = await confirmDelete.evaluate((button) => {
    const styles = getComputedStyle(button)
    return { foreground: styles.color, background: styles.backgroundColor }
  })
  expect(contrastRatio(rgbToHex(buttonColors.foreground), rgbToHex(buttonColors.background))).toBeGreaterThanOrEqual(4.5)
  await page.keyboard.press('Tab')
  await expect(confirmDelete).toBeFocused()
  const focusOutline = await confirmDelete.evaluate((button) => {
    const styles = getComputedStyle(button)
    return { color: styles.outlineColor, width: styles.outlineWidth, offset: styles.outlineOffset, style: styles.outlineStyle }
  })
  expect(focusOutline.width).toBe('2px')
  expect(focusOutline.offset).toBe('3px')
  expect(focusOutline.style).toBe('solid')
  expect(contrastRatio(rgbToHex(focusOutline.color), '#171717')).toBeGreaterThanOrEqual(3)
})

test('mantém o reflow utilizável com ampliação e espaçamento de texto WCAG', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await mockNexusApi(page)
  await page.goto('/login')
  await page.addStyleTag({ content: `
    html { font-size: 200% !important; }
    *, *::before, *::after {
      line-height: 1.5 !important;
      letter-spacing: 0.12em !important;
      word-spacing: 0.16em !important;
    }
    p { margin-bottom: 2em !important; }
  ` })

  await expect(page.getByRole('heading', { name: 'Bem-vindo de volta' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Endereço de email' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Entrar na minha conta' })).toBeVisible()
  const widths = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
    root: document.querySelector('#root')?.scrollWidth ?? 0,
  }))
  expect(widths.document).toBeLessThanOrEqual(widths.viewport)
  expect(widths.root).toBeLessThanOrEqual(widths.viewport)
})

test('mantém navegação e Dashboard acessíveis com texto ampliado em 320 CSS px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await mockNexusApi(page)
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByRole('textbox', { name: 'Endereço de email' }).fill(`reflow-${crypto.randomUUID()}@example.test`)
  await page.getByRole('textbox', { name: 'Senha' }).fill(crypto.randomUUID())
  await page.getByRole('button', { name: 'Entrar na minha conta' }).click()
  await expect(page.getByRole('heading', { name: 'Visão geral' })).toBeVisible()

  await page.addStyleTag({ content: `
    html { font-size: 200% !important; }
    *, *::before, *::after {
      line-height: 1.5 !important;
      letter-spacing: 0.12em !important;
      word-spacing: 0.16em !important;
    }
    p { margin-bottom: 2em !important; }
  ` })

  await expect(page.getByRole('navigation', { name: 'Navegação mobile' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Abrir ações rápidas' })).toBeVisible()
  const widths = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
    root: document.querySelector('#root')?.scrollWidth ?? 0,
  }))
  expect(widths.document).toBeLessThanOrEqual(widths.viewport)
  expect(widths.root).toBeLessThanOrEqual(widths.viewport)
})
