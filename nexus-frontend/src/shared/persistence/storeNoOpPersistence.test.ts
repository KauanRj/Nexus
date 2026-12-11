import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultDashboardWidgets, useDashboardPreferencesStore } from '../../features/dashboard/stores/dashboardPreferencesStore'
import { useAgendaStore } from '../../features/agenda/stores/agendaStore'
import { useHabitStore } from '../../features/habits/stores/habitStore'
import { useNoteStore } from '../../features/notes/stores/noteStore'
import { useProjectStore } from '../../features/projects/stores/projectStore'
import { useTaskStore } from '../../features/tasks/stores/taskStore'
import { resetDashboardStores } from '../../test/resetDashboardStores'

const projectInput = {
  name: 'Projeto', description: 'Descrição', color: 'emerald' as const,
  status: 'active' as const, progress: 20, dueDate: '',
}

describe('stores avoid persistence when a command makes no change', () => {
  beforeEach(resetDashboardStores)
  afterEach(() => {
    vi.restoreAllMocks()
    resetDashboardStores()
  })

  it('does not serialize tasks, habits, or agenda for missing record IDs', () => {
    const setItem = vi.spyOn(localStorage, 'setItem')

    useTaskStore.getState().toggleTask('missing')
    useTaskStore.getState().deleteTask('missing')
    useHabitStore.getState().toggleHabit('missing', '2026-06-01')
    useHabitStore.getState().deleteHabit('missing')
    useAgendaStore.getState().deleteEvent('missing')

    expect(setItem).not.toHaveBeenCalled()
  })

  it('preserves a note timestamp and avoids writing an identical note', () => {
    useNoteStore.getState().addNote('Anotação sem alteração')
    const note = useNoteStore.getState().notes[0]
    if (!note) throw new Error('A anotação deveria existir.')
    const setItem = vi.spyOn(localStorage, 'setItem')

    expect(useNoteStore.getState().updateNote(note.id, note.content)).toBe(true)

    expect(setItem).not.toHaveBeenCalled()
    expect(useNoteStore.getState().notes[0]?.updatedAt).toBe(note.updatedAt)
  })

  it('does not write for an unchanged or missing project', () => {
    useProjectStore.getState().createProject(projectInput)
    const project = useProjectStore.getState().projects[0]
    if (!project) throw new Error('O projeto deveria existir.')
    const setItem = vi.spyOn(localStorage, 'setItem')

    expect(useProjectStore.getState().updateProject(project.id, projectInput)).toBe(true)
    expect(useProjectStore.getState().updateProject('missing', projectInput)).toBe(false)
    useProjectStore.getState().deleteProject('missing')

    expect(setItem).not.toHaveBeenCalled()
  })

  it('does not write unchanged dashboard preferences', () => {
    const setItem = vi.spyOn(localStorage, 'setItem')
    const samePreferences = defaultDashboardWidgets.map((widget) => ({ ...widget }))

    expect(useDashboardPreferencesStore.getState().saveWidgets(samePreferences)).toBe(true)
    expect(useDashboardPreferencesStore.getState().showWidget('habits')).toBe(true)

    expect(setItem).not.toHaveBeenCalled()
  })
})
