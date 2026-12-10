import { beforeEach, describe, expect, it, vi } from 'vitest'
import { localDashboardDataSource as data } from './localDashboardDataSource'
import { useAgendaStore } from '../../agenda/stores/agendaStore'
import { useHabitStore } from '../../habits/stores/habitStore'
import { useNoteStore } from '../../notes/stores/noteStore'
import { useProjectStore } from '../../projects/stores/projectStore'
import { getTaskPersistenceStatus, useTaskStore } from '../../tasks/stores/taskStore'
import type { ProjectInput } from '../schemas/dashboardSchemas'

beforeEach(() => {
  localStorage.clear()
  useTaskStore.setState({ tasks: [] })
  useHabitStore.setState({ habits: [] })
  useAgendaStore.setState({ events: [] })
  useNoteStore.setState({ notes: [] })
  useProjectStore.setState({ projects: [] })
})

describe('localDashboardDataSource', () => {
  it('reads the task collection from Zustand without creating a second state', async () => {
    const records = useTaskStore.getState().tasks

    expect(await data.tasks.list()).toBe(records)
  })

  it('delegates task creation, completion, and deletion to the store and its persistence', async () => {
    expect(await data.tasks.create({ title: 'Planejar semana', category: 'Pessoal', time: '09:30' }))
      .toEqual({ ok: true, value: undefined })
    const task = useTaskStore.getState().tasks[0]
    expect(task).toBeDefined()
    if (!task) throw new Error('A tarefa criada deveria existir no store.')

    expect(await data.tasks.toggleCompletion(task.id)).toEqual({ ok: true, value: undefined })
    expect(useTaskStore.getState().tasks[0]?.completed).toBe(true)
    expect(await data.tasks.delete(task.id)).toEqual({ ok: true, value: undefined })
    expect(useTaskStore.getState().tasks).toHaveLength(0)
    expect(JSON.parse(localStorage.getItem('nexus_tasks') ?? 'null')).toEqual([])
  })

  it('returns structured validation and not-found errors for tasks', async () => {
    expect(await data.tasks.create({ title: ' ', category: 'Pessoal', time: '09:30' })).toMatchObject({
      ok: false,
      error: { code: 'validation' },
    })
    expect(await data.tasks.delete('missing-task')).toMatchObject({
      ok: false,
      error: { code: 'not-found' },
    })
  })

  it('rolls back in-memory changes and returns unavailable when localStorage quota is exceeded', async () => {
    const originalSetItem = localStorage.setItem.bind(localStorage)
    const quotaError = new DOMException('Armazenamento cheio', 'QuotaExceededError')
    vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === 'nexus_tasks') throw quotaError
      originalSetItem(key, value)
    })

    const result = await data.tasks.create({ title: 'Não persistida', category: 'Pessoal', time: '09:30' })

    expect(result).toMatchObject({ ok: false, error: { code: 'unavailable' } })
    expect(useTaskStore.getState().tasks).toEqual([])
    expect(JSON.parse(localStorage.getItem('nexus_tasks') ?? 'null')).toEqual([])
    expect(getTaskPersistenceStatus().lastError).toBe('write-failed')
  })

  it('não confirma operações enquanto a origem JSON corrompida estiver protegida', async () => {
    const raw = '{json corrompido'
    localStorage.setItem('nexus_tasks', raw)
    await useTaskStore.persist.rehydrate()

    const result = await data.tasks.create({ title: 'Não deve sobrescrever', category: 'Pessoal', time: '09:30' })

    expect(result).toMatchObject({ ok: false, error: { code: 'unavailable' } })
    expect(useTaskStore.getState().tasks).toEqual([])
    expect(localStorage.getItem('nexus_tasks')).toBe(raw)
  })

  it('creates, completes, and deletes habits through the same store', async () => {
    expect(await data.habits.create({ title: 'Ler', time: '08:00' })).toMatchObject({ ok: true })
    const habit = useHabitStore.getState().habits[0]
    if (!habit) throw new Error('O hábito criado deveria existir no store.')

    expect(await data.habits.toggleDay(habit.id, '2026-12-10')).toMatchObject({ ok: true })
    expect(useHabitStore.getState().habits[0]?.completedDates).toContain('2026-12-10')
    expect(await data.habits.delete(habit.id)).toMatchObject({ ok: true })
  })

  it('creates and deletes agenda events through the existing store', async () => {
    expect(await data.agenda.create({
      title: 'Revisão', description: '', date: '2026-12-10', time: '14:00',
    })).toMatchObject({ ok: true })
    const event = useAgendaStore.getState().events[0]
    if (!event) throw new Error('O evento criado deveria existir no store.')
    expect(await data.agenda.delete(event.id)).toMatchObject({ ok: true })
    expect(useAgendaStore.getState().events).toHaveLength(0)
  })

  it('creates, updates, and deletes notes while preserving their store metadata', async () => {
    expect(await data.notes.create({ content: 'Ideia inicial' })).toMatchObject({ ok: true })
    const note = useNoteStore.getState().notes[0]
    if (!note) throw new Error('A anotação criada deveria existir no store.')
    const originalId = note.id
    const originalCreatedAt = note.createdAt

    expect(await data.notes.update(note.id, { content: 'Ideia revisada' })).toMatchObject({ ok: true })
    expect(useNoteStore.getState().notes[0]).toMatchObject({
      id: originalId,
      createdAt: originalCreatedAt,
      content: 'Ideia revisada',
    })
    expect(await data.notes.delete(note.id)).toMatchObject({ ok: true })
  })

  it('creates, updates, and deletes projects through the existing store', async () => {
    const input: ProjectInput = {
      name: 'Projeto A', description: '', color: 'emerald',
      status: 'active', progress: 10, dueDate: undefined,
    }
    expect(await data.projects.create(input)).toMatchObject({ ok: true })
    const project = useProjectStore.getState().projects[0]
    if (!project) throw new Error('O projeto criado deveria existir no store.')

    expect(await data.projects.update(project.id, { ...input, progress: 50 })).toMatchObject({ ok: true })
    expect(useProjectStore.getState().projects[0]?.progress).toBe(50)
    expect(await data.projects.delete(project.id)).toMatchObject({ ok: true })
  })

  it('reports attempts to update missing domain records without changing state', async () => {
    expect(await data.notes.update('missing-note', { content: 'Texto' })).toMatchObject({
      ok: false,
      error: { code: 'not-found' },
    })
    expect(await data.projects.update('missing-project', {
      name: 'Projeto', description: '', color: 'blue', status: 'active', progress: 0,
    })).toMatchObject({ ok: false, error: { code: 'not-found' } })
  })
})
