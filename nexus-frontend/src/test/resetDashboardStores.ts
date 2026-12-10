import { useAgendaStore } from '../features/agenda/stores/agendaStore'
import { useDashboardPreferencesStore, defaultDashboardWidgets } from '../features/dashboard/stores/dashboardPreferencesStore'
import { useHabitStore } from '../features/habits/stores/habitStore'
import { useNoteStore } from '../features/notes/stores/noteStore'
import { useProjectStore } from '../features/projects/stores/projectStore'
import { useTaskStore } from '../features/tasks/stores/taskStore'
import { useDashboardCommandStore } from '../features/dashboard/stores/dashboardCommandStore'
import { useAuthStore } from '../features/auth/stores/authStore'

export function resetDashboardStores() {
  localStorage.clear()
  useTaskStore.setState({ tasks: [] })
  useHabitStore.setState({ habits: [] })
  useAgendaStore.setState({ events: [] })
  useNoteStore.setState({ notes: [] })
  useProjectStore.setState({ projects: [] })
  useDashboardPreferencesStore.setState({
    widgets: defaultDashboardWidgets.map((widget) => ({ ...widget })),
  })
  useDashboardCommandStore.setState({ createRequest: null })
  useAuthStore.getState().clearAuth()
  localStorage.clear()
}
