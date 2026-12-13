import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import DesktopHeader from './DesktopHeader'

function Header() {
  return <DesktopHeader profile={null} profileOpen={false} profileLoading={false} profileLoadError={false} isLoggingOut={false} onToggleProfile={() => undefined} onCloseProfile={() => undefined} onLogout={() => undefined} />
}

describe('marca e navegação desktop', () => {
  it('leva ao Dashboard ao ativar o logotipo', async () => {
    const user = userEvent.setup()
    function CurrentPath() { return <output data-testid="current-path">{useLocation().pathname}</output> }
    render(<MemoryRouter initialEntries={['/notes']}><Header /><Routes><Route path="*" element={<CurrentPath />} /></Routes></MemoryRouter>)

    await user.click(screen.getByRole('link', { name: 'NEXUS, Dashboard' }))

    expect(screen.getByTestId('current-path')).toHaveTextContent('/dashboard')
  })
})
