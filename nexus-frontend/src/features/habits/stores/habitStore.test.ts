import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readLocalCollection } from '../../../test/localCollectionStorage'
import { useHabitStore } from './habitStore'
import { resetDashboardStores } from '../../../test/resetDashboardStores'

describe('habitStore', () => {
  beforeEach(resetDashboardStores)
  afterEach(resetDashboardStores)

  it('cria hábitos com título aparado e rejeita dados vazios', () => {
    expect(useHabitStore.getState().createHabit('  Ler  ', '08:00')).toBe(true)
    expect(useHabitStore.getState().habits[0]).toMatchObject({ title: 'Ler', time: '08:00', completedDates: [] })
    expect(useHabitStore.getState().createHabit('   ', '08:00')).toBe(false)
    expect(useHabitStore.getState().createHabit('Caminhar', '')).toBe(false)
    expect(useHabitStore.getState().habits).toHaveLength(1)
  })

  it('marca e desmarca conclusão por data sem duplicar dias', () => {
    useHabitStore.setState({ habits: [{ id: 'habit-1', title: 'Ler', time: '08:00', completedDates: [] }] })

    useHabitStore.getState().toggleHabit('habit-1', '2026-02-03')
    useHabitStore.getState().toggleHabit('habit-1', '2026-02-03')
    useHabitStore.getState().toggleHabit('habit-1', '2026-02-04')
    useHabitStore.getState().toggleHabit('missing-habit', '2026-02-05')

    expect(useHabitStore.getState().habits[0].completedDates).toEqual(['2026-02-04'])
  })

  it('exclui hábito e mantém dados compatíveis com registros antigos', () => {
    const oldHabit = { id: 'old-habit', title: 'Alongar', time: '07:00', completedDates: ['2025-05-01'] }
    useHabitStore.setState({ habits: [oldHabit] })
    useHabitStore.getState().deleteHabit('old-habit')

    expect(useHabitStore.getState().habits).toEqual([])
    expect(readLocalCollection('nexus_habits', [])).toEqual([])
    expect(oldHabit).not.toHaveProperty('streak')
  })

  it('reidrata hábitos antigos sem dados de sequência adicionais', async () => {
    const storedHabits = [{ id: 'stored-habit', title: 'Alongar', time: '07:00', completedDates: ['2025-05-01'] }]
    localStorage.setItem('nexus_habits', JSON.stringify(storedHabits))
    vi.resetModules()

    const { useHabitStore: restoredStore } = await import('./habitStore')

    expect(restoredStore.getState().habits).toEqual(storedHabits)
  })
})
