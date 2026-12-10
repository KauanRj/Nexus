import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useNoteStore, type Note } from './noteStore'
import { resetDashboardStores } from '../../../test/resetDashboardStores'

describe('noteStore', () => {
  beforeEach(resetDashboardStores)
  afterEach(() => {
    vi.useRealTimers()
    resetDashboardStores()
  })

  it('cria notas com conteúdo normalizado, UUID e datas de criação/edição', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-04-05T10:00:00.000Z'))

    expect(useNoteStore.getState().addNote('  Ideia útil  ')).toBe(true)
    const [note] = useNoteStore.getState().notes

    expect(note).toMatchObject({
      content: 'Ideia útil',
      createdAt: '2026-04-05T10:00:00.000Z',
      updatedAt: '2026-04-05T10:00:00.000Z',
    })
    expect(note.id).toMatch(/^[0-9a-f-]{36}$/i)
  })

  it('rejeita notas vazias e atualização sem conteúdo ou id existente', () => {
    expect(useNoteStore.getState().addNote(' \n ')).toBe(false)
    expect(useNoteStore.getState().updateNote('missing', 'texto')).toBe(false)
    expect(useNoteStore.getState().notes).toEqual([])

    useNoteStore.getState().addNote('Nota válida')
    const [note] = useNoteStore.getState().notes
    expect(useNoteStore.getState().updateNote(note.id, '  ')).toBe(false)
    expect(useNoteStore.getState().notes[0].content).toBe('Nota válida')
  })

  it('atualiza conteúdo, registra updatedAt e reordena pela edição mais recente', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-04-05T10:00:00.000Z'))
    useNoteStore.getState().addNote('Primeira')
    const firstId = useNoteStore.getState().notes[0].id
    vi.setSystemTime(new Date('2026-04-06T10:00:00.000Z'))
    useNoteStore.getState().addNote('Segunda')
    vi.setSystemTime(new Date('2026-04-07T10:00:00.000Z'))

    expect(useNoteStore.getState().updateNote(firstId, '  Primeira editada  ')).toBe(true)
    expect(useNoteStore.getState().notes.map(({ content }) => content)).toEqual(['Primeira editada', 'Segunda'])
    expect(useNoteStore.getState().notes[0].updatedAt).toBe('2026-04-07T10:00:00.000Z')
  })

  it('recupera notas antigas sem updatedAt e mantém compatibilidade ao editar', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-04-08T10:00:00.000Z'))
    const legacyNote: Note = { id: 'legacy-note', content: 'Anotação antiga', createdAt: '2025-01-01T10:00:00.000Z' }
    localStorage.setItem('nexus_notes', JSON.stringify({ state: { notes: [legacyNote] }, version: 0 }))

    await useNoteStore.persist.rehydrate()

    expect(useNoteStore.getState().notes[0]).toEqual(legacyNote)
    expect(useNoteStore.getState().updateNote('legacy-note', 'Atualizada')).toBe(true)
    expect(useNoteStore.getState().notes[0]).toMatchObject({
      content: 'Atualizada',
      updatedAt: '2026-04-08T10:00:00.000Z',
    })
  })

  it('ordena notas antigas usando createdAt quando updatedAt ainda não existe', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-04-08T10:00:00.000Z'))
    const legacyNotes: Note[] = [
      { id: 'legacy-feb', content: 'Fevereiro', createdAt: '2025-02-01T00:00:00.000Z' },
      { id: 'legacy-jan', content: 'Janeiro', createdAt: '2025-01-01T00:00:00.000Z' },
      { id: 'legacy-mar', content: 'Março', createdAt: '2025-03-01T00:00:00.000Z' },
    ]
    localStorage.setItem('nexus_notes', JSON.stringify({ state: { notes: legacyNotes }, version: 0 }))
    await useNoteStore.persist.rehydrate()

    useNoteStore.getState().updateNote('legacy-mar', 'Março editado')

    expect(useNoteStore.getState().notes.map(({ id }) => id)).toEqual(['legacy-mar', 'legacy-feb', 'legacy-jan'])
  })

  it('exclui notas e persiste o estado no localStorage', () => {
    useNoteStore.getState().addNote('Remover')
    const noteId = useNoteStore.getState().notes[0].id

    useNoteStore.getState().deleteNote(noteId)

    expect(useNoteStore.getState().notes).toEqual([])
    expect(JSON.parse(localStorage.getItem('nexus_notes') ?? '{}')).toMatchObject({ state: { notes: [] } })
  })
})
