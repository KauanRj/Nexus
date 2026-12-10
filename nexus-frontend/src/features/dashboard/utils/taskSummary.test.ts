import { describe, expect, it } from 'vitest'
import type { Task } from '../schemas/dashboardSchemas'
import { calculateTaskSummary } from './taskSummary'

function createTask(id: string, completed: boolean, completedAt?: string): Task {
  return { id, title: id, category: 'Pessoal', time: '10:00', completed, ...(completedAt ? { completedAt } : {}) }
}

describe('métricas do resumo de tarefas', () => {
  it('calcula totais, progresso e atividade semanal com data controlada', () => {
    const today = new Date(2026, 11, 10, 12)
    const completedAt = new Date(2026, 11, 10, 10).toISOString()
    const metrics = calculateTaskSummary([
      createTask('done', true, completedAt),
      createTask('pending', false),
      createTask('old', true, new Date(2026, 10, 20, 10).toISOString()),
    ], today)

    expect(metrics).toMatchObject({ total: 3, completed: 2, pending: 1 })
    expect(metrics.progress).toBeCloseTo(200 / 3)
    expect(metrics.weeklyActivity).toHaveLength(7)
    expect(metrics.weeklyActivity[6].completed).toBe(1)
  })

  it('lida com uma coleção vazia sem divisão por zero', () => {
    expect(calculateTaskSummary([], new Date(2026, 11, 10))).toMatchObject({
      total: 0,
      completed: 0,
      pending: 0,
      progress: 0,
    })
  })
})
