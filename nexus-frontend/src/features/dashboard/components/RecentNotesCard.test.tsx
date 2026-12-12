import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { resetDashboardStores } from '../../../test/resetDashboardStores'
import RecentNotesCard from './RecentNotesCard'
import { useNoteStore } from '../../notes/stores/noteStore'

describe('RecentNotesCard semantics', () => {
  beforeEach(resetDashboardStores)

  it('exposes recent notes as a list without a nonfunctional library button', () => {
    render(<RecentNotesCard order={0} visible />)

    expect(screen.getByRole('heading', { name: 'Anotações recentes' })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Anotações recentes' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Abrir biblioteca de anotações' })).not.toBeInTheDocument()
  })

  it('announces successful note edits and deletions after updating the list', async () => {
    const user = userEvent.setup()
    useNoteStore.getState().addNote('Rascunho')
    render(<RecentNotesCard order={0} visible />)

    await user.click(screen.getByRole('button', { name: 'Abrir ações da anotação' }))
    await user.click(screen.getByRole('button', { name: 'Editar' }))
    const editor = screen.getByRole('textbox', { name: /Conteúdo da anotação/ })
    await user.clear(editor)
    await user.type(editor, 'Anotação revisada')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    expect(screen.getByRole('status')).toHaveTextContent('Anotação atualizada.')

    await user.click(screen.getByRole('button', { name: 'Abrir ações da anotação' }))
    await user.click(screen.getByRole('button', { name: /^Excluir$/ }))
    await user.click(screen.getByRole('button', { name: 'Excluir anotação' }))
    expect(screen.getByRole('status')).toHaveTextContent('Anotação excluída.')
  })
})
