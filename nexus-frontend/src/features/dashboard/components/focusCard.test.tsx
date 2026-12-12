import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { StrictMode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import FocusCard from './FocusCard'
import { useFocusStore } from '../../focus/focusStore'
import { createInitialFocusTimerSnapshot } from '../../focus/focusTimer'
import { FocusRuntime } from '../../focus/FocusRuntime'

const testStart = new Date('2026-06-01T12:00:00.000Z')

function createCard() {
  return <FocusCard order={0} visible detailsOpen onToggleDetails={() => undefined} />
}

function renderWithRuntime(card = createCard()) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<FocusRuntime />}>
          <Route path="/" element={card} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

async function settleStoreAction(action: () => Promise<void>) {
  await act(async () => { await action() })
}

beforeEach(async () => {
  vi.useFakeTimers()
  vi.setSystemTime(testStart)
  await useFocusStore.getState().restart()
  localStorage.clear()
  useFocusStore.setState({
    ...createInitialFocusTimerSnapshot(),
    sessions: [],
    hydrationStatus: 'not-hydrated',
    persistenceError: null,
    completionAnnouncement: null,
  })
})

afterEach(async () => {
  await useFocusStore.getState().restart()
  localStorage.clear()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('FocusCard integrado ao FocusStore', () => {
  it('expõe o progresso da sessão sem transformar os ticks em anúncios live', async () => {
    await act(async () => { await useFocusStore.getState().hydrate() })
    renderWithRuntime()
    await act(async () => { await Promise.resolve(); await Promise.resolve() })

    const progress = screen.getByRole('progressbar', { name: 'Progresso da sessão de Foco' })
    expect(progress).toHaveAttribute('aria-valuemin', '0')
    expect(progress).toHaveAttribute('aria-valuemax', '100')
    expect(progress).toHaveAttribute('aria-valuenow', '0')
    expect(progress).toHaveAttribute('aria-valuetext', '25:00 restantes de 25:00')
    expect(progress).not.toHaveAttribute('aria-live')
    expect(screen.getByRole('status')).toHaveTextContent('')
    expect(screen.getByRole('button', { name: 'Foco' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('hidrata e exibe o histórico legado sem criar um estado local paralelo', async () => {
    const legacySession = {
      id: '0f8fad5b-d9cb-469f-a165-70867728950e',
      mode: 'focus',
      duration: 25,
      completedAt: '2026-06-01T11:00:00.000Z',
    }
    localStorage.setItem('nexus_focus_sessions', JSON.stringify([legacySession]))
    await act(async () => { await useFocusStore.getState().hydrate() })

    renderWithRuntime()

    expect(useFocusStore.getState().hydrationStatus).toBe('hydrated')
    expect(screen.getByText('1 sessões concluídas')).toBeInTheDocument()
    expect(screen.getByText('Sessão de foco')).toBeInTheDocument()
    expect(screen.getAllByText('25 min')).toHaveLength(3)
    expect(useFocusStore.getState().sessions).toEqual([legacySession])
  })

  it('usa os comandos do store e mantém o timer ao desmontar e montar o card', async () => {
    await act(async () => { await useFocusStore.getState().hydrate() })
    const setInterval = vi.spyOn(globalThis, 'setInterval')
    function ToggleableCard() {
      const [visible, setVisible] = useState(true)
      return <>
        <button onClick={() => setVisible((current) => !current)}>{visible ? 'Ocultar widget' : 'Exibir widget'}</button>
        {visible && createCard()}
      </>
    }
    renderWithRuntime(<ToggleableCard />)
    await act(async () => { await Promise.resolve(); await Promise.resolve() })
    const startButton = screen.getByRole('button', { name: 'Iniciar' })
    expect(startButton).toBeEnabled()

    fireEvent.click(startButton)
    await settleStoreAction(() => useFocusStore.getState().start())
    expect(useFocusStore.getState().status).toBe('running')
    await act(async () => { await Promise.resolve(); await Promise.resolve() })
    await act(async () => { await vi.advanceTimersByTimeAsync(2_000) })
    expect(screen.getByText('24:58')).toBeInTheDocument()
    expect(setInterval).toHaveBeenCalledTimes(2)

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar widget' }))
    expect(screen.queryByText('24:58')).not.toBeInTheDocument()
    await act(async () => { await vi.advanceTimersByTimeAsync(2_000) })
    fireEvent.click(screen.getByRole('button', { name: 'Exibir widget' }))
    expect(screen.getByText('24:56')).toBeInTheDocument()
    expect(setInterval).toHaveBeenCalledTimes(2)

    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }))
    await settleStoreAction(() => useFocusStore.getState().pause())
    expect(useFocusStore.getState().status).toBe('paused')
    await act(async () => { await Promise.resolve(); await Promise.resolve() })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }))
    await settleStoreAction(() => useFocusStore.getState().start())
    expect(useFocusStore.getState().status).toBe('running')
    await act(async () => { await Promise.resolve(); await Promise.resolve() })
    fireEvent.click(screen.getByRole('button', { name: 'Pausa curta' }))
    await settleStoreAction(() => useFocusStore.getState().switchMode('shortBreak'))
    expect(useFocusStore.getState().mode).toBe('shortBreak')
    await act(async () => { await Promise.resolve(); await Promise.resolve() })
    expect(screen.getByText('05:00')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar temporizador' }))
    await settleStoreAction(() => useFocusStore.getState().restart())
    expect(useFocusStore.getState().status).toBe('idle')
    expect(screen.getByText('05:00')).toBeInTheDocument()
  })

  it('conclui pelo runtime global enquanto o widget está oculto', async () => {
    function ToggleableCard() {
      const [visible, setVisible] = useState(true)
      return <>
        <button onClick={() => setVisible((current) => !current)}>{visible ? 'Ocultar widget' : 'Exibir widget'}</button>
        {visible && createCard()}
      </>
    }
    renderWithRuntime(<ToggleableCard />)
    await act(async () => { await Promise.resolve(); await Promise.resolve() })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }))
    await settleStoreAction(() => useFocusStore.getState().start())
    await act(async () => { await Promise.resolve(); await Promise.resolve() })
    const deadline = useFocusStore.getState().deadlineAt
    if (deadline === null) throw new Error('O FocusStore deveria definir um prazo.')

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar widget' }))
    vi.setSystemTime(deadline + 5 * 60_000)
    await act(async () => { window.dispatchEvent(new Event('focus')); await Promise.resolve(); await Promise.resolve() })

    expect(useFocusStore.getState().sessions).toHaveLength(1)
    expect(useFocusStore.getState().sessions[0]?.completedAt).toBe(new Date(deadline).toISOString())
    expect(localStorage.getItem('nexus_focus_sessions')).not.toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent('Sessão de foco concluída.')
    await act(async () => { await vi.advanceTimersByTimeAsync(10_000) })
    expect(screen.getAllByRole('status').filter((status) => status.textContent?.includes('Sessão de foco concluída.'))).toHaveLength(1)
  })

  it('mantém apenas um tick do runtime sob React StrictMode', async () => {
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval')
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval')
    const addWindowListener = vi.spyOn(window, 'addEventListener')
    const removeWindowListener = vi.spyOn(window, 'removeEventListener')
    const addDocumentListener = vi.spyOn(document, 'addEventListener')
    const removeDocumentListener = vi.spyOn(document, 'removeEventListener')
    const view = render(
      <StrictMode>
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route element={<FocusRuntime />}>
              <Route path="/" element={createCard()} />
            </Route>
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    )
    await act(async () => { await Promise.resolve(); await Promise.resolve() })

    expect(setIntervalSpy.mock.calls.filter(([, delay]) => delay === 1000)).toHaveLength(1)
    if (!('locks' in navigator)) expect(localStorage.getItem('nexus_focus_runtime_lease')).not.toBeNull()
    view.unmount()
    expect(clearIntervalSpy).toHaveBeenCalledTimes(2)
    for (const eventName of ['focus', 'pageshow', 'storage']) {
      expect(removeWindowListener.mock.calls.filter(([name]) => name === eventName)).toHaveLength(
        addWindowListener.mock.calls.filter(([name]) => name === eventName).length,
      )
    }
    expect(removeDocumentListener.mock.calls.filter(([name]) => name === 'visibilitychange')).toHaveLength(
      addDocumentListener.mock.calls.filter(([name]) => name === 'visibilitychange').length,
    )
    if (!('locks' in navigator)) expect(localStorage.getItem('nexus_focus_runtime_lease')).toBeNull()
  })

  it('ativa a lease quando Web Locks está presente, mas rejeita a aquisição', async () => {
    const previousDescriptor = Object.getOwnPropertyDescriptor(navigator, 'locks')
    const failedLockManager = {
      request: vi.fn(() => Promise.reject(new Error('Web Locks indisponível'))),
    } as unknown as LockManager
    Object.defineProperty(navigator, 'locks', { configurable: true, value: failedLockManager })
    const view = renderWithRuntime()

    await act(async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve() })
    expect(localStorage.getItem('nexus_focus_runtime_lease')).not.toBeNull()
    await act(async () => { await useFocusStore.getState().start() })
    expect(useFocusStore.getState().status).toBe('running')
    view.unmount()
    expect(localStorage.getItem('nexus_focus_runtime_lease')).toBeNull()

    if (previousDescriptor) Object.defineProperty(navigator, 'locks', previousDescriptor)
    else Reflect.deleteProperty(navigator, 'locks')
  })

  it('registra a sessão uma única vez no store e preserva o resultado após remontagem', async () => {
    const historyWrites = vi.spyOn(localStorage, 'setItem')
    await act(async () => { await useFocusStore.getState().hydrate() })
    const { unmount } = renderWithRuntime()
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }))
    await settleStoreAction(() => useFocusStore.getState().start())
    expect(useFocusStore.getState().status).toBe('running')
    await act(async () => { await Promise.resolve(); await Promise.resolve() })
    const deadline = useFocusStore.getState().deadlineAt
    if (deadline === null) throw new Error('O FocusStore deveria definir um prazo.')

    vi.setSystemTime(deadline)
    await act(async () => { await useFocusStore.getState().synchronize() })

    expect(screen.getByText('Sessão concluída!')).toBeInTheDocument()
    expect(screen.getByText('1 sessões concluídas')).toBeInTheDocument()
    expect(useFocusStore.getState().sessions).toHaveLength(1)
    expect(historyWrites.mock.calls.filter(([key]) => key === 'nexus_focus_sessions')).toHaveLength(1)

    unmount()
    renderWithRuntime()
    expect(useFocusStore.getState().sessions).toHaveLength(1)
    expect(screen.getByText('1 sessões concluídas')).toBeInTheDocument()
  })

  it('anuncia acessivelmente uma falha ao salvar o histórico', async () => {
    const originalSetItem = localStorage.setItem.bind(localStorage)
    const historySetItem = vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === 'nexus_focus_sessions') throw new DOMException('Armazenamento cheio', 'QuotaExceededError')
      originalSetItem(key, value)
    })
    await act(async () => { await useFocusStore.getState().hydrate() })
    renderWithRuntime()
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }))
    await settleStoreAction(() => useFocusStore.getState().start())
    expect(useFocusStore.getState().status).toBe('running')
    await act(async () => { await Promise.resolve(); await Promise.resolve() })
    const deadline = useFocusStore.getState().deadlineAt
    if (deadline === null) throw new Error('O FocusStore deveria definir um prazo.')

    vi.setSystemTime(deadline)
    await act(async () => { await useFocusStore.getState().synchronize() })

    expect(screen.getByRole('alert')).toHaveTextContent('A sessão concluída permanece pendente para nova tentativa.')
    expect(useFocusStore.getState().pendingCompletions).toHaveLength(1)
    historySetItem.mockRestore()
  })
})
