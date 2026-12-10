import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readLocalCollection } from '../../../test/localCollectionStorage'
import { useAgendaStore } from './agendaStore'
import { resetDashboardStores } from '../../../test/resetDashboardStores'

describe('agendaStore', () => {
  beforeEach(resetDashboardStores)
  afterEach(resetDashboardStores)

  it('ordena eventos por data e horário e normaliza textos', () => {
    expect(useAgendaStore.getState().createEvent({ title: '  Revisão ', description: '  Projeto ', date: '2026-08-19', time: '09:00' })).toBe(true)
    expect(useAgendaStore.getState().createEvent({ title: 'Consulta', description: '', date: '2026-08-18', time: '14:00' })).toBe(true)
    expect(useAgendaStore.getState().createEvent({ title: 'Daily', description: '', date: '2026-08-19', time: '08:00' })).toBe(true)

    expect(useAgendaStore.getState().events.map(({ title }) => title)).toEqual(['Consulta', 'Daily', 'Revisão'])
    expect(useAgendaStore.getState().events[2].description).toBe('Projeto')
    expect(useAgendaStore.getState().events.every(({ id }) => /^[0-9a-f-]{36}$/i.test(id))).toBe(true)
  })

  it('rejeita evento sem campos obrigatórios', () => {
    expect(useAgendaStore.getState().createEvent({ title: ' ', description: '', date: '2026-08-19', time: '09:00' })).toBe(false)
    expect(useAgendaStore.getState().createEvent({ title: 'Evento', description: '', date: '', time: '09:00' })).toBe(false)
    expect(useAgendaStore.getState().createEvent({ title: 'Evento', description: '', date: '2026-08-19', time: '' })).toBe(false)
    expect(useAgendaStore.getState().events).toEqual([])
  })

  it('exclui e persiste a agenda local', () => {
    useAgendaStore.setState({ events: [{ id: 'event-1', title: 'Evento', description: '', date: '2026-08-19', time: '09:00' }] })
    useAgendaStore.getState().deleteEvent('event-1')

    expect(useAgendaStore.getState().events).toEqual([])
    expect(readLocalCollection('nexus_agenda', [])).toEqual([])
  })

  it('reidrata eventos antigos na ordem armazenada sem exigir campos novos', async () => {
    const storedEvents = [{ id: 'stored-event', title: 'Lembrete', description: '', date: '2025-02-01', time: '13:00' }]
    localStorage.setItem('nexus_agenda', JSON.stringify(storedEvents))
    vi.resetModules()

    const { useAgendaStore: restoredStore } = await import('./agendaStore')

    expect(restoredStore.getState().events).toEqual(storedEvents)
  })
})
