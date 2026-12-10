import { describe, expect, it } from 'vitest'
import { PROJECT_COLORS } from '../../projects/constants/projectColors'
import {
  DASHBOARD_WIDGET_IDS,
  agendaEventInputSchema,
  agendaEventSchema,
  dashboardPreferencesSchema,
  habitInputSchema,
  habitSchema,
  legacyAgendaEventSchema,
  legacyHabitSchema,
  legacyNoteSchema,
  legacyProjectSchema,
  legacyTaskSchema,
  noteInputSchema,
  noteSchema,
  projectInputSchema,
  projectSchema,
  taskInputSchema,
  taskSchema,
} from './dashboardSchemas'
import { safeParseCollection } from '../../../shared/persistence/safeParseCollection'

const uuid = 'd9428888-122b-4c7a-9c7e-9e8b6e5b4a11'

describe('dashboard schemas', () => {
  it('valida tarefa, hábito e seus campos de horário', () => {
    expect(taskSchema.safeParse({
      id: uuid,
      title: 'Revisar matéria',
      category: 'Estudos',
      time: '09:30',
      completed: true,
      completedAt: '2026-06-10T12:30:00.000Z',
    }).success).toBe(true)
    expect(habitSchema.safeParse({ id: uuid, title: 'Ler', time: '08:00', completedDates: ['2026-06-10'] }).success).toBe(true)
    expect(taskInputSchema.safeParse({ title: '   ', category: 'Pessoal', time: '09:00' }).success).toBe(false)
    expect(habitInputSchema.safeParse({ title: 'Meditar', time: '24:00' }).success).toBe(false)
    expect(taskSchema.safeParse({ id: 'nao-e-uuid', title: 'Tarefa', category: '', time: '09:00', completed: false }).success).toBe(false)

    const legacy = safeParseCollection(habitSchema, [{ id: 'old-habit', title: 'Caminhar', time: '07:00' }], legacyHabitSchema)
    expect(legacy.records[0]).toMatchObject({ id: 'old-habit', completedDates: [] })
    expect(legacy.recoveredLegacyIndexes).toEqual([0])
  })

  it('valida datas reais e mantém descrição de evento opcional no legado', () => {
    expect(agendaEventSchema.safeParse({
      id: uuid, title: 'Consulta', description: '', date: '2026-02-28', time: '14:15',
    }).success).toBe(true)
    expect(agendaEventInputSchema.safeParse({
      title: ' Reunião ', description: '  pauta  ', date: '2026-02-30', time: '10:00',
    }).success).toBe(false)
    expect(agendaEventSchema.safeParse({
      id: uuid, title: 'Consulta', description: '', date: '2026-01-01', time: '12:60',
    }).success).toBe(false)

    const legacy = safeParseCollection(agendaEventSchema, [{
      id: 'event-legacy', title: 'Lembrete', date: '2025-02-01', time: '13:00',
    }], legacyAgendaEventSchema)
    expect(legacy.records).toEqual([{
      id: 'event-legacy', title: 'Lembrete', description: '', date: '2025-02-01', time: '13:00',
    }])
    expect(legacy.recoveredLegacyIndexes).toEqual([0])
  })

  it('valida anotações multilinha, conteúdo obrigatório e datas ISO', () => {
    expect(noteInputSchema.safeParse('  ideia\ncom detalhes  ')).toMatchObject({ success: true, data: 'ideia\ncom detalhes' })
    expect(noteInputSchema.safeParse(' \n  ').success).toBe(false)
    expect(noteSchema.safeParse({
      id: uuid,
      content: 'Anotação',
      createdAt: '2026-06-10T12:00:00.000Z',
    }).success).toBe(true)
    expect(noteSchema.safeParse({
      id: uuid,
      content: 'Anotação',
      createdAt: '10/06/2026',
    }).success).toBe(false)

    const legacy = safeParseCollection(noteSchema, [{
      id: 'note-legacy', content: 'Nota antiga', createdAt: '2025-01-01T10:00:00.000Z',
    }], legacyNoteSchema)
    expect(legacy.records[0]).toMatchObject({ id: 'note-legacy', content: 'Nota antiga' })
    expect(legacy.records[0].updatedAt).toBeUndefined()
    expect(legacy.recoveredLegacyIndexes).toEqual([0])
  })

  it('valida cor, status, prazo e progresso de projetos sem mudar as regras de normalização', () => {
    const project = {
      id: uuid,
      name: 'Projeto Nexus',
      description: '',
      color: PROJECT_COLORS[0].value,
      status: 'active',
      progress: 40,
      createdAt: '2026-06-10T12:00:00.000Z',
    }
    expect(projectSchema.safeParse(project).success).toBe(true)
    expect(projectSchema.safeParse({ ...project, progress: 101 }).success).toBe(false)
    expect(projectSchema.safeParse({ ...project, status: 'blocked' }).success).toBe(false)
    expect(projectSchema.safeParse({ ...project, color: 'teal' }).success).toBe(false)
    expect(projectInputSchema.parse({ ...project, id: undefined, createdAt: undefined, progress: 72.6, dueDate: '' }))
      .toMatchObject({ name: 'Projeto Nexus', progress: 73, dueDate: undefined })
    expect(projectInputSchema.parse({
      name: '  Entrega  ', description: '  resumo  ', color: 'emerald', status: 'active', progress: -5,
    })).toMatchObject({ name: 'Entrega', description: 'resumo', progress: 0 })
    expect(projectInputSchema.parse({
      name: 'Entrega', description: '', color: 'emerald', status: 'completed', progress: 150,
    }).progress).toBe(100)
    expect(projectInputSchema.safeParse({
      name: 'Projeto', description: '', color: 'emerald', status: 'active', progress: 20, dueDate: '2026-02-30',
    }).success).toBe(false)

    const legacy = safeParseCollection(projectSchema, [{
      id: 'legacy-project', name: 'Antigo', description: '', color: 'emerald', status: 'active',
      progress: 30, createdAt: '2025-01-01T00:00:00.000Z',
    }], legacyProjectSchema)
    expect(legacy.records[0].dueDate).toBeUndefined()
    expect(legacy.recoveredLegacyIndexes).toEqual([0])
  })

  it('valida os IDs e controles de visibilidade das preferências existentes', () => {
    const preferences = { widgets: DASHBOARD_WIDGET_IDS.map((id) => ({ id, visible: true })) }
    expect(dashboardPreferencesSchema.safeParse(preferences).success).toBe(true)
    expect(dashboardPreferencesSchema.safeParse({ widgets: [{ id: 'unknown', visible: true }] }).success).toBe(false)
    expect(dashboardPreferencesSchema.safeParse({ widgets: [{ id: 'agenda', visible: 'yes' }] }).success).toBe(false)
  })

  it('preserva irmãos recuperáveis e valores rejeitados sem mutar a coleção original', () => {
    const invalidRecord = { id: 'bad-id', title: 'Sem status', category: 'Pessoal', time: '09:00' }
    const source = [
      { id: uuid, title: 'Atual', category: 'Pessoal', time: '09:00', completed: false },
      { id: 'legacy-task', title: 'Antiga', category: 'Estudos', time: '10:00', completed: true },
      invalidRecord,
    ]
    const sourceBefore = structuredClone(source)

    const result = safeParseCollection(taskSchema, source, legacyTaskSchema)

    expect(result.sourceWasArray).toBe(true)
    expect(result.records.map(({ title }) => title)).toEqual(['Atual', 'Antiga'])
    expect(result.recoveredLegacyIndexes).toEqual([1])
    expect(result.rejected).toHaveLength(1)
    expect(result.rejected[0]).toMatchObject({ index: 2, value: invalidRecord })
    expect(source).toEqual(sourceBefore)
  })

  it('devolve a coleção inválida inteira para recuperação quando a raiz não é um array', () => {
    const original = { damaged: true, records: ['preservar'] }
    const result = safeParseCollection(taskSchema, original, legacyTaskSchema)

    expect(result.sourceWasArray).toBe(false)
    expect(result.records).toEqual([])
    expect(result.rejected[0]).toMatchObject({ index: -1, value: original })
  })
})
