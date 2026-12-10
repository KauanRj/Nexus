import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  defaultDashboardWidgets,
  useDashboardPreferencesStore,
  type DashboardWidgetPreference,
} from './dashboardPreferencesStore'
import { resetDashboardStores } from '../../../test/resetDashboardStores'

describe('dashboardPreferencesStore', () => {
  beforeEach(resetDashboardStores)
  afterEach(() => {
    vi.restoreAllMocks()
    resetDashboardStores()
  })

  it('inicia com os sete widgets visíveis na ordem padrão', () => {
    expect(useDashboardPreferencesStore.getState().widgets).toEqual(defaultDashboardWidgets)
    expect(useDashboardPreferencesStore.getState().widgets).toHaveLength(7)
    expect(useDashboardPreferencesStore.getState().widgets.every(({ visible }) => visible)).toBe(true)
  })

  it('salva visibilidade e reordenação dos widgets no Zustand e no localStorage', () => {
    const preferences: DashboardWidgetPreference[] = defaultDashboardWidgets.map((widget) => ({ ...widget }))
    const [moved] = preferences.splice(2, 1)
    preferences.unshift(moved)
    const notesPreference = preferences.find(({ id }) => id === 'notes')
    if (!notesPreference) throw new Error('Preferência de anotações ausente no fixture.')
    notesPreference.visible = false

    useDashboardPreferencesStore.getState().saveWidgets(preferences)

    expect(useDashboardPreferencesStore.getState().widgets[0].id).toBe('focus')
    expect(useDashboardPreferencesStore.getState().widgets.find(({ id }) => id === 'notes')?.visible).toBe(false)
    expect(JSON.parse(localStorage.getItem('nexus_dashboard_preferences') ?? '{}'))
      .toMatchObject({ state: { widgets: preferences } })
  })

  it('reexibe um widget sem alterar a visibilidade dos demais', () => {
    const hidden = defaultDashboardWidgets.map((widget) => ({ ...widget, visible: widget.id !== 'agenda' }))
    useDashboardPreferencesStore.getState().saveWidgets(hidden)

    useDashboardPreferencesStore.getState().showWidget('agenda')

    expect(useDashboardPreferencesStore.getState().widgets.find(({ id }) => id === 'agenda')?.visible).toBe(true)
    expect(useDashboardPreferencesStore.getState().widgets.find(({ id }) => id === 'focus')?.visible).toBe(true)
  })

  it('restaura a ordem padrão ao salvar as preferências padrão', () => {
    useDashboardPreferencesStore.getState().saveWidgets([...defaultDashboardWidgets].reverse().map((widget) => ({ ...widget, visible: false })))
    useDashboardPreferencesStore.getState().saveWidgets(defaultDashboardWidgets.map((widget) => ({ ...widget })))

    expect(useDashboardPreferencesStore.getState().widgets).toEqual(defaultDashboardWidgets)
  })

  it('recupera preferências persistidas sem compartilhar arrays mutáveis do padrão', async () => {
    const saved = defaultDashboardWidgets.map((widget) => ({ ...widget }))
    saved[0] = { ...saved[0], visible: false }
    localStorage.setItem('nexus_dashboard_preferences', JSON.stringify({ state: { widgets: saved }, version: 0 }))

    await useDashboardPreferencesStore.persist.rehydrate()

    expect(useDashboardPreferencesStore.getState().widgets).toEqual(saved)
    expect(defaultDashboardWidgets[0].visible).toBe(true)
  })

  it('reverte mudanças de interface e retorna falha quando o armazenamento excede a quota', () => {
    const original = useDashboardPreferencesStore.getState().widgets
    const originalSetItem = localStorage.setItem.bind(localStorage)
    vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === 'nexus_dashboard_preferences') throw new DOMException('quota', 'QuotaExceededError')
      originalSetItem(key, value)
    })

    const saved = useDashboardPreferencesStore.getState().saveWidgets(
      [...original].reverse().map((widget) => ({ ...widget, visible: false })),
    )

    expect(saved).toBe(false)
    expect(useDashboardPreferencesStore.getState().widgets).toEqual(original)
  })
})
