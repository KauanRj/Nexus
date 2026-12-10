import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readLocalCollection } from '../../../test/localCollectionStorage'
import { useTaskStore } from './taskStore'
import { resetDashboardStores } from '../../../test/resetDashboardStores'

describe('taskStore', () => {
  beforeEach(resetDashboardStores)
  afterEach(() => {
    vi.useRealTimers()
    resetDashboardStores()
  })

  it('cria tarefas com título normalizado e UUID', () => {
    const created = useTaskStore.getState().createTask({
      title: '  Preparar apresentação  ',
      category: 'Estudos',
      time: '10:30',
    })
    const [task] = useTaskStore.getState().tasks

    expect(created).toBe(true)
    expect(task).toMatchObject({ title: 'Preparar apresentação', category: 'Estudos', time: '10:30', completed: false })
    expect(task.id).toMatch(/^[0-9a-f-]{36}$/i)
  })

  it.each([
    { title: '   ', category: 'Pessoal', time: '10:00' },
    { title: 'Tarefa sem horário', category: 'Pessoal', time: '' },
  ])('rejeita tarefa sem título ou horário: %o', (input) => {
    expect(useTaskStore.getState().createTask(input)).toBe(false)
    expect(useTaskStore.getState().tasks).toEqual([])
  })

  it('alterna conclusão com horário controlado e permite desfazer', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-15T12:30:00.000Z'))
    useTaskStore.setState({ tasks: [{ id: 'task-1', title: 'Tarefa', category: 'Pessoal', time: '12:00', completed: false }] })

    useTaskStore.getState().toggleTask('task-1')
    expect(useTaskStore.getState().tasks[0]).toMatchObject({
      completed: true,
      completedAt: '2026-01-15T12:30:00.000Z',
    })

    useTaskStore.getState().toggleTask('task-1')
    expect(useTaskStore.getState().tasks[0]).toMatchObject({ completed: false, completedAt: undefined })
    useTaskStore.getState().toggleTask('missing-task')
    expect(useTaskStore.getState().tasks[0].completed).toBe(false)
  })

  it('exclui tarefa e persiste as alterações na coleção local', () => {
    useTaskStore.setState({ tasks: [{ id: 'task-1', title: 'Tarefa', category: 'Pessoal', time: '12:00', completed: false }] })

    useTaskStore.getState().deleteTask('task-1')

    expect(useTaskStore.getState().tasks).toEqual([])
    expect(JSON.parse(localStorage.getItem('nexus_tasks') ?? 'null')).toEqual([])
  })

  it('recupera tarefas antigas sem completedAt do armazenamento', () => {
    const oldTasks = [{ id: 'old-task', title: 'Antiga', category: 'Pessoal', time: '09:00', completed: true }]
    localStorage.setItem('nexus_tasks', JSON.stringify(oldTasks))

    expect(readLocalCollection('nexus_tasks', [])).toEqual(oldTasks)
  })

  it('reidrata a coleção real do store ao inicializar com registros existentes', async () => {
    const storedTasks = [{ id: 'stored-task', title: 'Persistida', category: 'Pessoal', time: '09:00', completed: true }]
    localStorage.setItem('nexus_tasks', JSON.stringify(storedTasks))
    vi.resetModules()

    const { useTaskStore: restoredStore } = await import('./taskStore')

    expect(restoredStore.getState().tasks).toEqual(storedTasks)
  })
})
