import type { DataResult, DashboardDataSource } from './contracts'
import { getAgendaPersistenceStatus, useAgendaStore } from '../../agenda/stores/agendaStore'
import { getHabitPersistenceStatus, useHabitStore } from '../../habits/stores/habitStore'
import { getNotePersistenceStatus, useNoteStore } from '../../notes/stores/noteStore'
import { getProjectPersistenceStatus, useProjectStore } from '../../projects/stores/projectStore'
import { getTaskPersistenceStatus, useTaskStore } from '../../tasks/stores/taskStore'
import type { PersistenceStatus } from '../../../shared/persistence/validatedPersistStorage'

function success(): DataResult {
  return { ok: true, value: undefined }
}

function validationError(): DataResult {
  return { ok: false, error: { code: 'validation', message: 'Os dados informados são inválidos.' } }
}

function notFoundError(): DataResult {
  return { ok: false, error: { code: 'not-found', message: 'O registro não foi encontrado.' } }
}

function unavailableError(): DataResult {
  return { ok: false, error: { code: 'unavailable', message: 'Não foi possível gravar os dados neste dispositivo.' } }
}

function mutateCollection<TRecord>(
  read: () => TRecord[],
  mutate: () => boolean | void,
  restore: (records: TRecord[]) => void,
  getStatus: () => PersistenceStatus,
): DataResult {
  const previousRecords = read()
  const accepted = mutate()
  if (accepted === false) return validationError()

  const status = getStatus()
  if (status.writeBlocked || status.lastError !== undefined) {
    restore(previousRecords)
    return unavailableError()
  }

  return success()
}

/**
 * Adapts the current Zustand stores to the asynchronous repository contracts.
 * The stores remain the only in-memory and persisted source of truth.
 */
export const localDashboardDataSource: DashboardDataSource = {
  tasks: {
    async list() {
      return useTaskStore.getState().tasks
    },
    async create(input) {
      return mutateCollection(
        () => useTaskStore.getState().tasks,
        () => useTaskStore.getState().createTask(input),
        (tasks) => useTaskStore.setState({ tasks }),
        getTaskPersistenceStatus,
      )
    },
    async toggleCompletion(taskId) {
      const state = useTaskStore.getState()
      if (!state.tasks.some((task) => task.id === taskId)) return notFoundError()
      return mutateCollection(
        () => useTaskStore.getState().tasks,
        () => useTaskStore.getState().toggleTask(taskId),
        (tasks) => useTaskStore.setState({ tasks }),
        getTaskPersistenceStatus,
      )
    },
    async delete(taskId) {
      const state = useTaskStore.getState()
      if (!state.tasks.some((task) => task.id === taskId)) return notFoundError()
      return mutateCollection(
        () => useTaskStore.getState().tasks,
        () => useTaskStore.getState().deleteTask(taskId),
        (tasks) => useTaskStore.setState({ tasks }),
        getTaskPersistenceStatus,
      )
    },
  },
  habits: {
    async list() {
      return useHabitStore.getState().habits
    },
    async create(input) {
      return mutateCollection(
        () => useHabitStore.getState().habits,
        () => useHabitStore.getState().createHabit(input.title, input.time),
        (habits) => useHabitStore.setState({ habits }),
        getHabitPersistenceStatus,
      )
    },
    async toggleDay(habitId, date) {
      const state = useHabitStore.getState()
      if (!state.habits.some((habit) => habit.id === habitId)) return notFoundError()
      return mutateCollection(
        () => useHabitStore.getState().habits,
        () => useHabitStore.getState().toggleHabit(habitId, date),
        (habits) => useHabitStore.setState({ habits }),
        getHabitPersistenceStatus,
      )
    },
    async delete(habitId) {
      const state = useHabitStore.getState()
      if (!state.habits.some((habit) => habit.id === habitId)) return notFoundError()
      return mutateCollection(
        () => useHabitStore.getState().habits,
        () => useHabitStore.getState().deleteHabit(habitId),
        (habits) => useHabitStore.setState({ habits }),
        getHabitPersistenceStatus,
      )
    },
  },
  agenda: {
    async list() {
      return useAgendaStore.getState().events
    },
    async create(input) {
      return mutateCollection(
        () => useAgendaStore.getState().events,
        () => useAgendaStore.getState().createEvent(input),
        (events) => useAgendaStore.setState({ events }),
        getAgendaPersistenceStatus,
      )
    },
    async delete(eventId) {
      const state = useAgendaStore.getState()
      if (!state.events.some((event) => event.id === eventId)) return notFoundError()
      return mutateCollection(
        () => useAgendaStore.getState().events,
        () => useAgendaStore.getState().deleteEvent(eventId),
        (events) => useAgendaStore.setState({ events }),
        getAgendaPersistenceStatus,
      )
    },
  },
  notes: {
    async list() {
      return useNoteStore.getState().notes
    },
    async create(input) {
      return mutateCollection(
        () => useNoteStore.getState().notes,
        () => useNoteStore.getState().addNote(input.content),
        (notes) => useNoteStore.setState({ notes }),
        getNotePersistenceStatus,
      )
    },
    async update(noteId, input) {
      const state = useNoteStore.getState()
      if (!state.notes.some((note) => note.id === noteId)) return notFoundError()
      return mutateCollection(
        () => useNoteStore.getState().notes,
        () => state.updateNote(noteId, input.content),
        (notes) => useNoteStore.setState({ notes }),
        getNotePersistenceStatus,
      )
    },
    async delete(noteId) {
      const state = useNoteStore.getState()
      if (!state.notes.some((note) => note.id === noteId)) return notFoundError()
      return mutateCollection(
        () => useNoteStore.getState().notes,
        () => useNoteStore.getState().deleteNote(noteId),
        (notes) => useNoteStore.setState({ notes }),
        getNotePersistenceStatus,
      )
    },
  },
  projects: {
    async list() {
      return useProjectStore.getState().projects
    },
    async create(input) {
      return mutateCollection(
        () => useProjectStore.getState().projects,
        () => useProjectStore.getState().createProject(input),
        (projects) => useProjectStore.setState({ projects }),
        getProjectPersistenceStatus,
      )
    },
    async update(projectId, input) {
      const state = useProjectStore.getState()
      if (!state.projects.some((project) => project.id === projectId)) return notFoundError()
      return mutateCollection(
        () => useProjectStore.getState().projects,
        () => state.updateProject(projectId, input),
        (projects) => useProjectStore.setState({ projects }),
        getProjectPersistenceStatus,
      )
    },
    async delete(projectId) {
      const state = useProjectStore.getState()
      if (!state.projects.some((project) => project.id === projectId)) return notFoundError()
      return mutateCollection(
        () => useProjectStore.getState().projects,
        () => useProjectStore.getState().deleteProject(projectId),
        (projects) => useProjectStore.setState({ projects }),
        getProjectPersistenceStatus,
      )
    },
  },
}
