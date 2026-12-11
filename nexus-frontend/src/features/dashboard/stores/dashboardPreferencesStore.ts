import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { DashboardWidgetId, DashboardWidgetPreference } from '../schemas/dashboardSchemas'
import { dashboardWidgetPreferenceSchema } from '../schemas/dashboardSchemas'
import { createValidatedPersistStorage } from '../../../shared/persistence/validatedPersistStorage'

export type { DashboardWidgetId, DashboardWidgetPreference } from '../schemas/dashboardSchemas'

export const defaultDashboardWidgets: DashboardWidgetPreference[] = [
  { id: 'taskSummary', visible: true },
  { id: 'habits', visible: true },
  { id: 'focus', visible: true },
  { id: 'agenda', visible: true },
  { id: 'tasks', visible: true },
  { id: 'notes', visible: true },
  { id: 'projects', visible: true },
]

interface DashboardPreferencesState {
  widgets: DashboardWidgetPreference[]
  saveWidgets: (widgets: DashboardWidgetPreference[]) => boolean
  showWidget: (id: DashboardWidgetId) => boolean
}

const preferencesPersistence = createValidatedPersistStorage<{ widgets: DashboardWidgetPreference[] }, DashboardWidgetPreference>(
  'nexus_dashboard_preferences',
  {
    schema: dashboardWidgetPreferenceSchema,
    writeFormat: 'zustand',
  },
)

export const getPreferencesPersistenceStatus = () => preferencesPersistence.getStatus()

export const useDashboardPreferencesStore = create<DashboardPreferencesState>()(
  persist(
    (set, get) => ({
      widgets: defaultDashboardWidgets,
      saveWidgets: (widgets) => {
        const previous = get().widgets
        const statusBeforeUpdate = getPreferencesPersistenceStatus()
        if (statusBeforeUpdate.writeBlocked || statusBeforeUpdate.lastError !== undefined) return false
        const unchanged = previous.length === widgets.length
          && previous.every((widget, index) => {
            const next = widgets[index]
            return next !== undefined && widget.id === next.id && widget.visible === next.visible
          })
        if (unchanged) return true
        set({ widgets })
        const status = getPreferencesPersistenceStatus()
        if (status.writeBlocked || status.lastError !== undefined) {
          set({ widgets: previous })
          return false
        }
        return true
      },
      showWidget: (id) => {
        const previous = get().widgets
        if (!previous.some((widget) => widget.id === id && !widget.visible)) return true

        set((state) => ({
          widgets: state.widgets.map((widget) => widget.id === id ? { ...widget, visible: true } : widget),
        }))
        const status = getPreferencesPersistenceStatus()
        if (status.writeBlocked || status.lastError !== undefined) {
          set({ widgets: previous })
          return false
        }
        return true
      },
    }),
    {
      name: 'nexus_dashboard_preferences',
      version: preferencesPersistence.currentVersion,
      storage: preferencesPersistence.storage,
      partialize: (state) => ({ widgets: state.widgets }),
    },
  ),
)
