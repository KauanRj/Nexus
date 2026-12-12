import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import NoteActionsMenu from './NoteActionsMenu'
import { dashboardDataSource } from '../../dashboard/data/dashboardDataSource'
import { useNoteStore } from '../stores/noteStore'
import { resetDashboardStores } from '../../../test/resetDashboardStores'

describe('ações de anotação', () => {
  beforeEach(resetDashboardStores)

  it('edita uma anotação, impede conteúdo vazio e confirma exclusão', async () => {
    const user = userEvent.setup()
    useNoteStore.getState().addNote('Ideia inicial')
    const note = useNoteStore.getState().notes[0]
    render(<NoteActionsMenu note={note} onUpdate={(noteId, content) => dashboardDataSource.notes.update(noteId, { content })} onDelete={(noteId) => dashboardDataSource.notes.delete(noteId)} />)

    await user.click(screen.getByRole('button', { name: 'Abrir ações da anotação' }))
    await user.click(screen.getByRole('button', { name: 'Editar' }))
    const editor = screen.getByRole('textbox', { name: /Conteúdo da anotação/ })
    await user.clear(editor)
    expect(screen.getByRole('alert')).toHaveTextContent('A anotação não pode ficar vazia.')
    expect(editor).toHaveAttribute('aria-invalid', 'true')
    expect(editor).toBeRequired()
    expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeEnabled()

    await user.type(editor, 'Ideia revisada')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editar anotação' })).not.toBeInTheDocument())
    expect(useNoteStore.getState().notes[0].content).toBe('Ideia revisada')
    expect(useNoteStore.getState().notes[0].updatedAt).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Abrir ações da anotação' }))
    await user.click(screen.getByRole('button', { name: 'Excluir' }))
    expect(screen.getByRole('dialog', { name: 'Excluir anotação?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Excluir anotação' }))
    expect(useNoteStore.getState().notes).toEqual([])
  })

  it('fecha o menu de ações ao pressionar Escape', async () => {
    const user = userEvent.setup()
    useNoteStore.getState().addNote('Nota')
    render(<NoteActionsMenu note={useNoteStore.getState().notes[0]} onUpdate={(noteId, content) => dashboardDataSource.notes.update(noteId, { content })} onDelete={(noteId) => dashboardDataSource.notes.delete(noteId)} />)
    await user.click(screen.getByRole('button', { name: 'Abrir ações da anotação' }))
    expect(screen.getByRole('group', { name: 'Ações da anotação' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Ações da anotação' })).not.toBeInTheDocument())
  })
})
