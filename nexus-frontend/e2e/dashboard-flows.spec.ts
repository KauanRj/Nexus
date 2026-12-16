import { expect, test } from '@playwright/test'
import { loginThroughUi } from './helpers'

test('cria, conclui e exclui uma tarefa', async ({ page }) => {
  await loginThroughUi(page)
  await page.getByRole('button', { name: 'Nova tarefa', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Nova tarefa' })).toBeVisible()
  await page.getByLabel(/Nome da tarefa/).fill('Revisar fluxo E2E')
  await page.getByLabel(/Horário/).fill('10:30')
  await page.getByRole('button', { name: 'Adicionar tarefa' }).click()

  const task = page.getByRole('checkbox', { name: 'Concluir tarefa: Revisar fluxo E2E' })
  await expect(task).toBeVisible()
  await page.getByText('Revisar fluxo E2E', { exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Reabrir tarefa: Revisar fluxo E2E' })).toBeChecked()
  await page.getByRole('button', { name: 'Excluir tarefa: Revisar fluxo E2E' }).click()
  await expect(page.getByRole('checkbox', { name: 'Reabrir tarefa: Revisar fluxo E2E' })).toHaveCount(0)
})

test('cria, conclui e exclui um hábito', async ({ page }) => {
  await loginThroughUi(page)
  await page.getByRole('button', { name: 'Novo hábito' }).click()
  const dialog = page.getByRole('dialog', { name: 'Novo hábito' })
  await dialog.getByLabel(/Nome do hábito/).fill('Alongar pela manhã')
  await dialog.getByLabel(/Horário/).fill('07:00')
  await dialog.getByRole('button', { name: 'Adicionar' }).click()

  await expect(page.getByText('Alongar pela manhã')).toBeVisible()
  await page.getByRole('button', { name: 'Concluir hábito' }).click()
  await expect(page.getByRole('button', { name: 'Desmarcar hábito' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Excluir hábito' }).click()
  await expect(page.getByText('Nenhum hábito cadastrado')).toBeVisible()
})

test('cria e exclui um evento na agenda', async ({ page }) => {
  await loginThroughUi(page)
  await page.getByRole('button', { name: 'Novo evento' }).click()
  const dialog = page.getByRole('dialog', { name: 'Novo evento' })
  await dialog.getByRole('button', { name: 'Salvar evento' }).click()
  await expect(dialog.getByLabel('Título *')).toBeFocused()
  await dialog.getByLabel('Título *').fill('Revisão de projeto')
  await dialog.getByLabel('Data *').fill('2030-02-05')
  await dialog.getByLabel('Horário *').fill('14:00')
  await dialog.getByRole('button', { name: 'Salvar evento' }).click()

  await expect(page.getByText('Revisão de projeto')).toBeVisible()
  await page.getByRole('button', { name: 'Excluir evento Revisão de projeto' }).click()
  await expect(page.getByText('Nenhum evento agendado')).toBeVisible()
})

test('cria, edita e exclui projeto com confirmação', async ({ page }) => {
  await loginThroughUi(page)
  await page.getByRole('button', { name: 'Novo projeto' }).click()
  const createDialog = page.getByRole('dialog', { name: 'Novo projeto' })
  await createDialog.getByLabel(/Nome/).fill('Projeto de teste')
  await createDialog.getByRole('button', { name: 'Criar projeto' }).click()

  await expect(page.getByText('Projeto de teste')).toBeVisible()
  await page.getByRole('button', { name: 'Editar projeto Projeto de teste' }).click()
  const editDialog = page.getByRole('dialog', { name: 'Editar projeto' })
  await editDialog.getByLabel(/Nome/).fill('Projeto atualizado')
  await editDialog.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(page.getByRole('heading', { name: 'Projeto atualizado' })).toBeVisible()

  await page.getByRole('button', { name: 'Excluir projeto Projeto atualizado' }).click()
  const confirm = page.getByRole('dialog', { name: 'Excluir projeto?' })
  await expect(confirm).toBeVisible()
  await confirm.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByRole('heading', { name: 'Projeto atualizado' })).toBeVisible()
  await page.getByRole('button', { name: 'Excluir projeto Projeto atualizado' }).click()
  await page.getByRole('dialog', { name: 'Excluir projeto?' }).getByRole('button', { name: 'Excluir projeto' }).click()
  await expect(page.getByText('Nenhum projeto cadastrado')).toBeVisible()
})

test('captura, edita e exclui uma anotação pelo Dashboard', async ({ page }) => {
  await loginThroughUi(page)
  await page.getByRole('button', { name: 'Captura rápida' }).click()
  const dialog = page.getByRole('dialog', { name: 'Captura rápida' })
  const noteText = dialog.getByRole('textbox', { name: /Conteúdo da anotação/ })
  await noteText.fill('Uma ideia de apresentação')
  await noteText.press('Control+Enter')
  await expect(page.locator('#dashboard-notes').getByText('Uma ideia de apresentação')).toBeVisible()

  await page.getByRole('button', { name: 'Abrir ações da anotação' }).click()
  await page.getByRole('button', { name: 'Editar' }).click()
  const editDialog = page.getByRole('dialog', { name: 'Editar anotação' })
  const editor = editDialog.getByRole('textbox', { name: /Conteúdo da anotação/ })
  await editor.fill('Ideia atualizada para apresentação')
  await editDialog.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(page.locator('#dashboard-notes').getByText('Ideia atualizada para apresentação')).toBeVisible()

  await page.getByRole('button', { name: 'Abrir ações da anotação' }).click()
  await page.getByRole('button', { name: 'Excluir', exact: true }).click()
  const confirm = page.getByRole('dialog', { name: 'Excluir anotação?' })
  await expect(confirm).toBeVisible()
  await confirm.getByRole('button', { name: 'Excluir anotação' }).click()
  await expect(page.locator('#dashboard-notes').getByText('Ideia atualizada para apresentação')).toHaveCount(0)
})

test('busca dados do Dashboard, navega por teclado e abre ações com Ctrl+K', async ({ page }) => {
  await loginThroughUi(page)
  await page.getByRole('button', { name: 'Nova tarefa', exact: true }).click()
  const taskDialog = page.getByRole('dialog', { name: 'Nova tarefa' })
  await taskDialog.getByLabel(/Nome da tarefa/).fill('Preparar apresentação')
  await taskDialog.getByLabel(/Horário/).fill('11:00')
  await taskDialog.getByRole('button', { name: 'Adicionar tarefa' }).click()

  await page.keyboard.press('Control+k')
  const search = page.getByRole('dialog', { name: 'Buscar em tudo' })
  await expect(search).toBeVisible()
  await search.getByRole('textbox', { name: 'Termo de busca' }).fill('APRESENTACAO')
  await expect(search.getByRole('region', { name: 'Tarefas' })).toContainText('Preparar apresentação')
  await search.getByRole('textbox', { name: 'Termo de busca' }).press('ArrowDown')
  await search.getByRole('textbox', { name: 'Termo de busca' }).press('Enter')
  await expect(search).toHaveCount(0)

  await page.keyboard.press('Control+k')
  const quickSearch = page.getByRole('dialog', { name: 'Buscar em tudo' })
  await expect(quickSearch.getByText('Ações rápidas')).toBeVisible()
  await quickSearch.getByRole('textbox', { name: 'Termo de busca' }).press('ArrowDown')
  await quickSearch.getByRole('textbox', { name: 'Termo de busca' }).press('Enter')
  await expect(page.getByRole('dialog', { name: 'Novo hábito' })).toBeVisible()
})

test('persiste ordenação e visibilidade escolhidas na personalização', async ({ page }) => {
  await loginThroughUi(page)
  await page.getByRole('button', { name: 'Personalizar Dashboard' }).click()
  const dialog = page.getByRole('dialog', { name: 'Personalizar Dashboard' })
  await dialog.getByRole('switch', { name: 'Ocultar Meus hábitos' }).click()
  await dialog.getByRole('button', { name: 'Mover Foco para cima' }).click()
  await dialog.getByRole('button', { name: 'Salvar alterações' }).click()

  await expect(page.locator('#dashboard-habits')).toBeHidden()
  const preference = await page.evaluate(() => localStorage.getItem('nexus_dashboard_preferences'))
  expect(preference).toContain('"id":"focus"')
  expect(preference).toContain('"visible":false')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Visão geral' })).toBeVisible()
  await expect(page.locator('#dashboard-habits')).toBeHidden()
  expect(await page.evaluate(() => localStorage.getItem('nexus_dashboard_preferences'))).toBe(preference)
})

test('anuncia a conclusão do Pomodoro mesmo com o widget oculto', async ({ page }) => {
  await loginThroughUi(page)
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await page.getByRole('button', { name: 'Personalizar Dashboard' }).click()
  const preferences = page.getByRole('dialog', { name: 'Personalizar Dashboard' })
  await preferences.getByRole('switch', { name: 'Ocultar Foco' }).click()
  await preferences.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(page.locator('#dashboard-focus')).toBeHidden()

  await page.evaluate(() => {
    const key = 'nexus_focus_timer_v1'
    const stored = JSON.parse(localStorage.getItem(key) ?? 'null') as { state: { timers: Array<Record<string, unknown>> } }
    const timer = stored.state.timers[0]
    if (!timer) throw new Error('Snapshot do temporizador ausente.')
    timer.status = 'running'
    timer.remainingSeconds = 1
    timer.deadlineAt = Date.now() - 1000
    localStorage.setItem(key, JSON.stringify(stored))
    window.dispatchEvent(new Event('focus'))
  })

  const completion = page.getByRole('status').filter({ hasText: 'Sessão de foco concluída.' })
  await expect(completion).toHaveCount(1)
  await expect(completion).toHaveText('Sessão de foco concluída.')
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(completion).toHaveCount(1)
})

test('inicia, pausa e retoma Pomodoro sem reiniciar o timer', async ({ page }) => {
  await loginThroughUi(page)
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await expect(page.getByText('Sessão em andamento')).toBeVisible()
  const timer = page.getByText(/^\d{2}:\d{2}$/).first()
  await expect.poll(() => timer.innerText()).not.toBe('25:00')
  await page.getByRole('button', { name: 'Pausar', exact: true }).click()
  const pausedAt = await timer.innerText()
  await expect(page.getByText('Pronto para começar')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Visão geral' })).toBeVisible()
  await expect(timer).toHaveText(pausedAt)
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await expect(page.getByText('Sessão em andamento')).toBeVisible()
  await expect.poll(() => timer.innerText()).not.toBe(pausedAt)
})

test('serializa comandos concorrentes e transfere o runtime ao fechar a aba coordenadora', async ({ page, context }) => {
  await loginThroughUi(page)
  await expect.poll(() => page.evaluate(async () => {
    if (!('locks' in navigator)) return false
    return (await navigator.locks.query()).held?.some(({ name }) => name === 'nexus-focus-runtime-v1') ?? false
  })).toBe(true)
  const secondPage = await context.newPage()
  await loginThroughUi(secondPage)

  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await expect(page.getByText('Sessão em andamento')).toBeVisible()
  await expect(secondPage.getByText('Sessão em andamento')).toBeVisible()

  const firstDeadline = await page.evaluate(() => {
    const storageKey = 'nexus_focus_timer_v1'
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as { state: { timers: Array<Record<string, unknown>> }; version: number }
    const deadlineAt = Date.now() - 1000
    const current = stored.state.timers[0]
    if (!current) throw new Error('Snapshot do temporizador ausente.')
    current.status = 'running'
    current.remainingSeconds = 1
    current.deadlineAt = deadlineAt
    localStorage.setItem(storageKey, JSON.stringify(stored))
    return deadlineAt
  })
  await Promise.all([
    page.evaluate(() => window.dispatchEvent(new Event('focus'))),
    secondPage.getByRole('button', { name: 'Reiniciar temporizador' }).click(),
  ])
  await expect.poll(() => secondPage.evaluate(() => {
    const history: unknown = JSON.parse(localStorage.getItem('nexus_focus_sessions') ?? '[]')
    return Array.isArray(history) ? history.length : -1
  })).toBe(1)
  const firstHistory = await secondPage.evaluate(() => JSON.parse(localStorage.getItem('nexus_focus_sessions') ?? '[]') as Array<{ completedAt: string }>)
  expect(firstHistory[0]?.completedAt).toBe(new Date(firstDeadline).toISOString())
  expect(firstHistory).toHaveLength(1)

  await page.close()
  await expect.poll(() => secondPage.evaluate(async () => {
    if (!('locks' in navigator)) return false
    return (await navigator.locks.query()).held?.some(({ name }) => name === 'nexus-focus-runtime-v1') ?? false
  })).toBe(true)
  await secondPage.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await expect(secondPage.getByText('Sessão em andamento')).toBeVisible()
  await secondPage.evaluate(() => {
    const storageKey = 'nexus_focus_timer_v1'
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as { state: { timers: Array<Record<string, unknown>> }; version: number }
    const current = stored.state.timers[0]
    if (!current) throw new Error('Snapshot do temporizador ausente.')
    current.status = 'running'
    current.remainingSeconds = 1
    current.deadlineAt = Date.now() - 1000
    localStorage.setItem(storageKey, JSON.stringify(stored))
    // localStorage writes in this tab do not emit a storage event here. Use
    // the runtime's real focus synchronization signal instead of waiting for
    // its next periodic tick.
    window.dispatchEvent(new Event('focus'))
  })
  await expect.poll(() => secondPage.evaluate(() => {
    const history: unknown = JSON.parse(localStorage.getItem('nexus_focus_sessions') ?? '[]')
    return Array.isArray(history) ? history.length : -1
  }), { timeout: 10_000 }).toBe(2)
  const finalHistory = await secondPage.evaluate(() => JSON.parse(localStorage.getItem('nexus_focus_sessions') ?? '[]') as Array<{ id: string; completedAt: string }>)
  expect(new Set(finalHistory.map(({ id }) => id)).size).toBe(2)
  expect(new Set(finalHistory.map(({ completedAt }) => completedAt)).size).toBe(2)
  expect(finalHistory[1]?.completedAt).not.toBe(finalHistory[0]?.completedAt)
})
