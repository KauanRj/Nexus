import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import NotesPage from './NotesPage'
import { useNoteStore } from '../stores/noteStore'

const storedNote = {
  id: '8b170bdd-dc82-4455-9878-5875751535e6',
  content: 'Planejar a próxima leitura\nSeparar artigos para o fim de semana.',
  createdAt: '2026-11-19T14:30:00.000Z',
  updatedAt: '2026-11-20T14:30:00.000Z',
}

function renderNotes(path = '/notes') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/notes/*" element={<NotesPage />} /></Routes>
    </MemoryRouter>,
  )
}

describe('NotesPage', () => {
  beforeEach(() => useNoteStore.setState({ notes: [] }))

  it('shows an honest empty state without pretending remote data has loaded', () => {
    renderNotes()
    expect(screen.getByRole('heading', { name: 'Sua biblioteca está vazia' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Nova anotação' }).every((button) => (button as HTMLButtonElement).disabled)).toBe(true)
    expect(screen.getByRole('button', { name: /Experimentar BlockNote/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Experimentar Tiptap/ })).toBeInTheDocument()
    expect(screen.queryByText('Salvo')).not.toBeInTheDocument()
  })

  it('opens the Tiptap comparison route with an in-memory demo and no persistence confirmation', async () => {
    renderNotes()
    fireEvent.click(screen.getByRole('button', { name: /Experimentar Tiptap/ }))
    expect(await screen.findByRole('heading', { name: 'Demonstração Tiptap' })).toBeInTheDocument()
    expect(screen.getByText('Mesmo conteúdo sintético; nenhuma nota real é alterada.')).toBeInTheDocument()
    expect(await screen.findByRole('toolbar', { name: 'Ferramentas do Tiptap' }, { timeout: 10_000 })).toBeInTheDocument()
    expect(useNoteStore.getState().notes).toEqual([])
  })

  it('adapts local notes as read-only content and navigates to their detail route', () => {
    useNoteStore.setState({ notes: [storedNote] })
    renderNotes()

    const card = screen.getByRole('button', { name: /Planejar a próxima leitura/ })
    fireEvent.click(card)

    expect(within(screen.getByRole('region', { name: 'Área da anotação' })).getByRole('heading', { name: 'Sem título' })).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Área da anotação' })).getByText(/Separar artigos para o fim de semana/)).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Área da anotação' })).getByText('Somente leitura')).toBeInTheDocument()
    expect(screen.queryByText(/Nenhum salvamento remoto foi realizado/)).not.toBeInTheDocument()
    expect(useNoteStore.getState().notes).toEqual([storedNote])
    expect(within(screen.getByRole('region', { name: 'Área da anotação' })).getByRole('button', { name: /Favoritar indisponível/ })).toBeDisabled()
  })

  it('filters local note content without changing the persisted collection', () => {
    useNoteStore.setState({ notes: [storedNote] })
    renderNotes()

    fireEvent.change(screen.getByRole('textbox', { name: 'Pesquisar anotações locais' }), { target: { value: 'artigos' } })
    expect(screen.getByRole('button', { name: /Planejar a próxima leitura/ })).toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: 'Pesquisar anotações locais' }), { target: { value: 'inexistente' } })
    expect(screen.getByText('Nenhum resultado')).toBeInTheDocument()
    expect(useNoteStore.getState().notes).toEqual([storedNote])
  })

  it('exposes folder and tag screens without inventing organization for legacy notes', () => {
    renderNotes('/notes/folders')
    expect(screen.getAllByRole('heading', { name: 'Pastas' }).length).toBeGreaterThan(0)
    expect(screen.getByText(/As notas locais não possuem essa organização/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Criar pasta/ })).toBeDisabled()
  })

  it('moves focus to the panel control that remains visible when collapsing or reopening the list', async () => {
    renderNotes()
    fireEvent.click(screen.getByRole('button', { name: 'Recolher lista' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Mostrar lista' })).toHaveFocus())

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar lista' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Recolher lista' })).toHaveFocus())
  })
})
