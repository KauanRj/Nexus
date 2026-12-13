import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import BottomNavigation from './BottomNavigation'

describe('BottomNavigation disclosure semantics', () => {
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
