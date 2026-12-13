import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { useFocusStore } from './focusStore'
import { createInitialFocusTimerSnapshot } from './focusTimer'
import FocusSessionIndicator from './FocusSessionIndicator'

const pause = vi.fn(async () => undefined)
const resume = vi.fn(async () => undefined)
const restart = vi.fn(async () => undefined)
const switchMode = vi.fn(async () => undefined)

function renderIndicator(variant: 'desktop' | 'mobile' = 'desktop') {
  return render(<MemoryRouter><FocusSessionIndicator variant={variant} /></MemoryRouter>)
}

describe('FocusSessionIndicator', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useFocusStore.setState({
      ...createInitialFocusTimerSnapshot(),
      mode: 'longBreak',
      status: 'paused',
      remainingSeconds: 421,
      hydrationStatus: 'hydrated',
      persistenceError: null,
      sessions: [],
      completionAnnouncement: null,
      pause,
      resume,
      restart,
      switchMode,
    })
  })

  it('mostra sessões pausadas e pausas longas sem anunciar cada atualização do contador', async () => {
    const user = userEvent.setup()
    renderIndicator('mobile')

    const indicator = screen.getByTestId('focus-session-indicator-mobile')
    const trigger = screen.getByRole('button', { name: 'Controles da sessão: Pausa longa · pausada' })
    expect(indicator).toHaveTextContent('07:01')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).not.toHaveAttribute('aria-live')
    expect(indicator.querySelector('[aria-live="off"]')).toHaveTextContent('07:01')
    expect(trigger.querySelector('[aria-hidden="true"]')).toBeInTheDocument()

    await user.click(trigger)
    expect(screen.getByRole('region', { name: 'Controles da sessão de foco' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled()
    expect(screen.getByRole('link', { name: 'Abrir Dashboard' })).toHaveAttribute('href', '/dashboard')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(resume).toHaveBeenCalledOnce()
    await user.keyboard('{Escape}')
    expect(trigger).toHaveFocus()
  })

  it('oculta o indicador sem sessão ativa ou pausada', () => {
    useFocusStore.setState({ status: 'idle' })
    renderIndicator()
    expect(screen.queryByTestId('focus-session-indicator-desktop')).not.toBeInTheDocument()
  })
})
