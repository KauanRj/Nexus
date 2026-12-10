import { describe, expect, it } from 'vitest'
import type { AgendaEvent, Habit, Note, Project, Task } from '../schemas/dashboardSchemas'
import { groupDashboardSearchResults, searchDashboardRecords } from './dashboardSearch'

const collections = {
  tasks: [{ id: 'task-1', title: 'Revisar apresentação', category: 'Trabalho', time: '10:00', completed: true } satisfies Task],
  habits: [{ id: 'habit-1', title: 'Ler à noite', time: '21:00', completedDates: [] } satisfies Habit],
  events: [{ id: 'event-1', title: 'Consulta', description: 'Dentista', date: '2026-12-10', time: '09:00' } satisfies AgendaEvent],
  projects: [{ id: 'project-1', name: 'Portfólio', description: 'Site pessoal', color: 'emerald', status: 'active', progress: 30, createdAt: '2026-12-01T12:00:00.000Z' } satisfies Project],
  notes: [{ id: 'note-1', content: 'Ideia de leitura', createdAt: '2026-12-01T12:00:00.000Z' } satisfies Note],
}

describe('pesquisa de registros do Dashboard', () => {
  it('normaliza acentos e caixa e pesquisa nos campos indexados de cada domínio', () => {
    expect(searchDashboardRecords('APRESENTACAO', collections).map(({ id }) => id)).toEqual(['task:task-1'])
    expect(searchDashboardRecords('DENTISTA', collections).map(({ id }) => id)).toEqual(['event:event-1'])
    expect(searchDashboardRecords('site pessoal', collections).map(({ id }) => id)).toEqual(['project:project-1'])
  })

  it('retorna vazio para consultas vazias e agrupa os resultados por categoria mantendo sua ordem', () => {
    expect(searchDashboardRecords('   ', collections)).toEqual([])
    const results = searchDashboardRecords('a', collections)
    expect(groupDashboardSearchResults(results).map(({ type }) => type)).toEqual(['task', 'habit', 'event', 'project', 'note'])
  })
})
