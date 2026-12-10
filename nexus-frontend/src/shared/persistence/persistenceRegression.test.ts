import { beforeEach, describe, expect, it } from 'vitest'
import { useAgendaStore } from '../../features/agenda/stores/agendaStore'
import { useDashboardPreferencesStore } from '../../features/dashboard/stores/dashboardPreferencesStore'
import { useHabitStore } from '../../features/habits/stores/habitStore'
import { useNoteStore } from '../../features/notes/stores/noteStore'
import { useProjectStore } from '../../features/projects/stores/projectStore'
import { useTaskStore } from '../../features/tasks/stores/taskStore'
import { getPersistenceVersionKey } from './validatedPersistStorage'

beforeEach(() => {
  localStorage.clear()
  useTaskStore.setState({ tasks: [] })
  useHabitStore.setState({ habits: [] })
  useAgendaStore.setState({ events: [] })
  useNoteStore.setState({ notes: [] })
  useProjectStore.setState({ projects: [] })
  useDashboardPreferencesStore.setState({ widgets: [] })
})

describe('regressão de hidratação e compatibilidade dos stores', () => {
  it('hidrata os seis stores de formatos legados preservando IDs, datas e valores conhecidos', async () => {
    const completedAt = '2026-12-09T10:20:30.000Z'
    const createdAt = '2026-11-01T08:00:00.000Z'
    const habitDate = '2026-12-09'
    const eventDate = '2026-12-15'
    const noteUpdatedAt = '2026-11-03T12:30:00.000Z'

    localStorage.setItem('nexus_tasks', JSON.stringify([{
      id: 'legacy-task-id', title: 'Tarefa preservada', category: 'Estudos',
      time: '09:30', completed: true, completedAt,
    }]))
    localStorage.setItem(getPersistenceVersionKey('nexus_tasks'), '0')
    localStorage.setItem('nexus_habits', JSON.stringify([{
      id: 'legacy-habit-id', title: 'Hábito preservado', time: '07:00', completedDates: [habitDate],
    }]))
    localStorage.setItem('nexus_agenda', JSON.stringify([{
      id: 'legacy-event-id', title: 'Evento preservado', description: 'Detalhe',
      date: eventDate, time: '16:45',
    }]))
    localStorage.setItem('nexus_notes', JSON.stringify({ state: { notes: [{
      id: 'legacy-note-id', content: 'Anotação preservada', createdAt, updatedAt: noteUpdatedAt,
    }] }, version: 0 }))
    localStorage.setItem('nexus_projects', JSON.stringify({ state: { projects: [{
      id: 'legacy-project-id', name: 'Projeto preservado', description: 'Descrição',
      color: 'emerald', status: 'paused', progress: 35, dueDate: '2026-12-31', createdAt,
    }] }, version: 0 }))
    localStorage.setItem('nexus_dashboard_preferences', JSON.stringify({
      state: { widgets: [{ id: 'notes', visible: false }] }, version: 0,
    }))

    await useTaskStore.persist.rehydrate()
    await useHabitStore.persist.rehydrate()
    await useAgendaStore.persist.rehydrate()
    await useNoteStore.persist.rehydrate()
    await useProjectStore.persist.rehydrate()
    await useDashboardPreferencesStore.persist.rehydrate()

    expect(useTaskStore.getState().tasks[0]).toMatchObject({
      id: 'legacy-task-id', completed: true, completedAt,
    })
    expect(useHabitStore.getState().habits[0]).toMatchObject({
      id: 'legacy-habit-id', completedDates: [habitDate],
    })
    expect(useAgendaStore.getState().events[0]).toMatchObject({
      id: 'legacy-event-id', date: eventDate, time: '16:45', description: 'Detalhe',
    })
    expect(useNoteStore.getState().notes[0]).toMatchObject({
      id: 'legacy-note-id', createdAt, updatedAt: noteUpdatedAt,
    })
    expect(useProjectStore.getState().projects[0]).toMatchObject({
      id: 'legacy-project-id', createdAt, dueDate: '2026-12-31', progress: 35,
    })
    expect(useDashboardPreferencesStore.getState().widgets).toEqual([{ id: 'notes', visible: false }])
    expect(localStorage.getItem('nexus_tasks')).toBe(JSON.stringify([{
      id: 'legacy-task-id', title: 'Tarefa preservada', category: 'Estudos',
      time: '09:30', completed: true, completedAt,
    }]))
  })

  it('mantém um registro gravado disponível após nova hidratação', async () => {
    const createdAt = '2026-11-01T08:00:00.000Z'
    const serialized = JSON.stringify({
      state: { notes: [{
        id: 'persisted-note-id', content: 'Recarregada', createdAt,
      }] },
      version: 1,
    })
    localStorage.setItem('nexus_notes', serialized)

    await useNoteStore.persist.rehydrate()

    expect(useNoteStore.getState().notes).toEqual([{
      id: 'persisted-note-id', content: 'Recarregada', createdAt,
    }])
    expect(localStorage.getItem('nexus_notes')).toBe(serialized)
  })
})
