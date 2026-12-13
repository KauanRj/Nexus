import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import DesktopPrimaryNavigation from './DesktopPrimaryNavigation'

describe('navegação principal desktop', () => {
  it('oferece destino para o Dashboard em Funcionalidades e preserva a rota de Anotações', async () => {
    const user = userEvent.setup()
    function CurrentPath() { return <output data-testid="current-path">{useLocation().pathname}</output> }
    render(<MemoryRouter initialEntries={['/notes']}><DesktopPrimaryNavigation /><Routes><Route path="*" element={<CurrentPath />} /></Routes></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: /Funcionalidades/ }))
    await user.click(screen.getByRole('link', { name: /Visão geralVisualize um resumo/ }))
    expect(screen.getByTestId('current-path')).toHaveTextContent('/dashboard')

    await user.click(screen.getByRole('button', { name: /Biblioteca/ }))
    await user.click(screen.getByRole('link', { name: /AnotaçõesRegistre e organize/ }))
    expect(screen.getByTestId('current-path')).toHaveTextContent('/notes')
  })

  it('abre o mega menu e fecha com Escape ou clique fora', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><DesktopPrimaryNavigation /></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: /Produtividade/ }))
    expect(screen.getByRole('button', { name: /AgendaOrganize seus compromissos/ })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('button', { name: /AgendaOrganize seus compromissos/ })).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: /Biblioteca/ }))
    expect(screen.getByRole('link', { name: /AnotaçõesRegistre e organize suas ideias/ })).toBeInTheDocument()
    fireEvent.pointerDown(document.body)
    await waitFor(() => expect(screen.queryByRole('link', { name: /AnotaçõesRegistre e organize suas ideias/ })).not.toBeInTheDocument())
  })

  it('fecha o mega menu quando uma opção é selecionada', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><DesktopPrimaryNavigation /></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: /Organização/ }))
    await user.click(screen.getByRole('button', { name: /ProjetosOrganize seus projetos e objetivos/ }))

    await waitFor(() => expect(screen.queryByRole('button', { name: /ProjetosOrganize seus projetos e objetivos/ })).not.toBeInTheDocument())
  })
})
