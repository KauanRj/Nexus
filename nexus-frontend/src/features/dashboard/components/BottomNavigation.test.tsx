import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import BottomNavigation from './BottomNavigation'

describe('BottomNavigation disclosure semantics', () => {
  it('navega entre Dashboard e Anotações e reflete o destino atual', async () => {
    const user = userEvent.setup()
    function CurrentPath() { return <output data-testid="current-path">{useLocation().pathname}</output> }
    render(<MemoryRouter initialEntries={['/dashboard']}><BottomNavigation onCreate={vi.fn()} /><Routes><Route path="*" element={<CurrentPath />} /></Routes></MemoryRouter>)

    const agenda = screen.getByRole('button', { name: 'Agenda' })
    await user.click(agenda)
    expect(agenda).toHaveAttribute('aria-current', 'location')
    expect((agenda as HTMLElement).style.color).toBe('var(--color-primary)')

    await user.click(screen.getByRole('link', { name: 'Notas' }))
    expect(screen.getByTestId('current-path')).toHaveTextContent('/notes')
    const notes = screen.getByRole('link', { name: 'Notas' })
    expect(notes).toHaveAttribute('aria-current', 'page')
    expect((notes as HTMLElement).style.color).toBe('var(--color-primary)')
    expect(agenda).not.toHaveAttribute('aria-current')
    expect((agenda as HTMLElement).style.color).toBe('')

    await user.click(screen.getByRole('link', { name: 'Início' }))
    expect(screen.getByTestId('current-path')).toHaveTextContent('/dashboard')
    expect(screen.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page')
  })

  it('exposes the Mais panel as a labelled group, not an incomplete ARIA menu', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><BottomNavigation onCreate={vi.fn()} /></MemoryRouter>)

    const trigger = screen.getByRole('button', { name: 'Mais' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).not.toHaveAttribute('aria-haspopup', 'menu')

    await user.click(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(trigger).toHaveAttribute('aria-controls', 'mobile-more-actions')
    expect(screen.getByRole('group', { name: 'Mais áreas e ações' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hábitos' })).toBeInTheDocument()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument()
  })
})
