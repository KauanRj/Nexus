import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type FocusStore = typeof import('./focusStore').useFocusStore

const timerKey = 'nexus_focus_timer_v1'
const sessionsKey = 'nexus_focus_sessions'
const testStart = new Date('2026-06-01T12:00:00.000Z')
let useFocusStore: FocusStore

async function importFreshStore(): Promise<void> {
  vi.resetModules()
  const module = await import('./focusStore')
  useFocusStore = module.useFocusStore
}

beforeEach(async () => {
  vi.useFakeTimers()
  vi.setSystemTime(testStart)
  localStorage.clear()
  await importFreshStore()
  await useFocusStore.getState().hydrate()
})

afterEach(async () => {
  await useFocusStore.getState().restart()
  localStorage.clear()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('FocusStore com persistência recuperável', () => {
  it('não inicia temporizador global nem grava ao importar/hidratar um estado ocioso', async () => {
    const setInterval = vi.spyOn(globalThis, 'setInterval')
    await importFreshStore()
    await useFocusStore.getState().hydrate()
    expect(setInterval).not.toHaveBeenCalled()
    expect(localStorage.getItem(timerKey)).toBeNull()
  })

  it('não inicia a contagem quando não consegue persistir o novo prazo', async () => {
    vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === timerKey) throw new DOMException('Armazenamento cheio', 'QuotaExceededError')
      Storage.prototype.setItem.call(localStorage, key, value)
    })

    await useFocusStore.getState().start()
    expect(useFocusStore.getState()).toMatchObject({ status: 'idle', deadlineAt: null, remainingSeconds: 25 * 60 })
    expect(useFocusStore.getState().persistenceError).toBe('focus-persistence-timer-write-failed')
  })

  it('inicia, pausa, retoma e reinicia com prazo absoluto sem gravar a cada segundo', async () => {
    const setItem = vi.spyOn(localStorage, 'setItem')

    await useFocusStore.getState().start()
    expect(useFocusStore.getState().status).toBe('running')
    expect(useFocusStore.getState().deadlineAt).toBe(testStart.getTime() + 25 * 60 * 1000)
    expect(setItem.mock.calls.filter(([key]) => key === timerKey)).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(8_000)
    expect(setItem.mock.calls.filter(([key]) => key === timerKey)).toHaveLength(1)
    await useFocusStore.getState().pause()
    const paused = useFocusStore.getState()
    expect(paused.status).toBe('paused')
    expect(paused.remainingSeconds).toBe(25 * 60 - 8)
    expect(paused.deadlineAt).toBeNull()
    expect(setItem.mock.calls.filter(([key]) => key === timerKey)).toHaveLength(2)

    await vi.advanceTimersByTimeAsync(60_000)
    await useFocusStore.getState().resume()
    const resumed = useFocusStore.getState()
    expect(resumed.status).toBe('running')
    expect(resumed.deadlineAt).toBe(Date.now() + paused.remainingSeconds * 1000)

    await useFocusStore.getState().restart()
    expect(useFocusStore.getState()).toMatchObject({
      status: 'idle', remainingSeconds: 25 * 60, deadlineAt: null,
    })
  })

  it('não relê nem valida o histórico em ticks sem conclusão e atualiza ao receber a sincronização completa', async () => {
    await useFocusStore.getState().start()
    const reads = vi.spyOn(localStorage, 'getItem')
    const { focusSessionSchema } = await import('./schemas/focusSchemas')
    const validateSession = vi.spyOn(focusSessionSchema, 'safeParse')

    for (let tick = 0; tick < 5; tick += 1) await useFocusStore.getState().synchronize()

    expect(reads.mock.calls.filter(([key]) => key === sessionsKey || key === `nexus_version_${sessionsKey}`)).toHaveLength(0)
    expect(validateSession).not.toHaveBeenCalled()

    const externalSession = {
      id: '0f8fad5b-d9cb-469f-a165-70867728950e', mode: 'focus', duration: 25,
      completedAt: '2026-06-01T11:00:00.000Z',
    }
    localStorage.setItem(sessionsKey, JSON.stringify([externalSession]))
    localStorage.setItem(`nexus_version_${sessionsKey}`, '1')
    await useFocusStore.getState().synchronizeFromStorage()

    expect(useFocusStore.getState().sessions).toEqual([externalSession])
    expect(validateSession).toHaveBeenCalledOnce()
  })

  it('permite a aba seguidora atualizar somente o timer no tick e sincronizar o histórico ao receber evento', async () => {
    await useFocusStore.getState().start()
    const reads = vi.spyOn(localStorage, 'getItem')

    await useFocusStore.getState().synchronizeFromStorage(false)

    expect(reads.mock.calls.filter(([key]) => key === sessionsKey || key === `nexus_version_${sessionsKey}`)).toHaveLength(0)

    const externalSession = {
      id: '0f8fad5b-d9cb-469f-a165-70867728950e', mode: 'focus', duration: 25,
      completedAt: '2026-06-01T11:00:00.000Z',
    }
    localStorage.setItem(sessionsKey, JSON.stringify([externalSession]))
    localStorage.setItem(`nexus_version_${sessionsKey}`, '1')
    await useFocusStore.getState().synchronizeFromStorage()

    expect(useFocusStore.getState().sessions).toEqual([externalSession])
  })

  it('prioriza a fila persistida ao reconciliar uma conclusão com o mesmo UUID', async () => {
    const persistedCompletion = {
      id: '0f8fad5b-d9cb-469f-a165-70867728950e', mode: 'focus' as const, duration: 25 as const,
      completedAt: '2026-06-01T11:00:00.000Z',
    }
    const staleLocalCompletion = { ...persistedCompletion, completedAt: '2026-06-01T10:00:00.000Z' }
    localStorage.setItem(timerKey, JSON.stringify({
      state: {
        timers: [{ mode: 'focus', status: 'idle', remainingSeconds: 0, deadlineAt: null, pendingCompletions: [persistedCompletion] }],
      },
      version: 1,
    }))
    useFocusStore.setState({ pendingCompletions: [staleLocalCompletion] })

    await useFocusStore.getState().retryPendingCompletions()

    expect(useFocusStore.getState().sessions).toEqual([persistedCompletion])
    expect(useFocusStore.getState().pendingCompletions).toEqual([])
  })

  it('serializa sincronização e pausa concorrentes no prazo sem duplicar a sessão', async () => {
    await useFocusStore.getState().start()
    const deadlineAt = useFocusStore.getState().deadlineAt
    if (deadlineAt === null) throw new Error('A sessão deveria ter um prazo.')
    vi.setSystemTime(deadlineAt)

    await Promise.all([
      useFocusStore.getState().synchronize(),
      useFocusStore.getState().pause(),
    ])

    expect(useFocusStore.getState().sessions).toHaveLength(1)
    expect(useFocusStore.getState().sessions[0]?.completedAt).toBe(new Date(deadlineAt).toISOString())
    expect(new Set(useFocusStore.getState().sessions.map(({ id }) => id)).size).toBe(1)
    expect(useFocusStore.getState().pendingCompletions).toHaveLength(0)
  })

  it('não descarta uma sessão vencida ao reiniciar ou trocar o modo', async () => {
    await useFocusStore.getState().start()
    const firstDeadline = useFocusStore.getState().deadlineAt
    if (firstDeadline === null) throw new Error('A sessão deveria ter um prazo.')
    vi.setSystemTime(firstDeadline)
    await useFocusStore.getState().restart()

    expect(useFocusStore.getState().sessions).toHaveLength(1)
    expect(useFocusStore.getState().sessions[0]?.completedAt).toBe(new Date(firstDeadline).toISOString())

    await useFocusStore.getState().start()
    const secondDeadline = useFocusStore.getState().deadlineAt
    if (secondDeadline === null) throw new Error('A sessão deveria ter um prazo.')
    vi.setSystemTime(secondDeadline)
    await useFocusStore.getState().switchMode('shortBreak')

    expect(useFocusStore.getState().mode).toBe('shortBreak')
    expect(useFocusStore.getState().sessions).toHaveLength(2)
    expect(useFocusStore.getState().sessions[1]?.completedAt).toBe(new Date(secondDeadline).toISOString())
  })

  it('recupera uma sessão pausada após recarregar sem perder o tempo restante', async () => {
    await useFocusStore.getState().start()
    await vi.advanceTimersByTimeAsync(11_000)
    await useFocusStore.getState().pause()
    const remainingSeconds = useFocusStore.getState().remainingSeconds

    await importFreshStore()
    await useFocusStore.getState().hydrate()

    expect(useFocusStore.getState()).toMatchObject({ status: 'paused', remainingSeconds, deadlineAt: null })
  })

  it('recupera uma sessão ativa pelo prazo e continua atualizando o contador', async () => {
    const deadlineAt = testStart.getTime() + 60_000
    localStorage.setItem(timerKey, JSON.stringify({
      state: { timers: [{ mode: 'focus', status: 'running', remainingSeconds: 1_500, deadlineAt, pendingCompletions: [] }] },
      version: 1,
    }))
    await importFreshStore()
    await useFocusStore.getState().hydrate()
    await useFocusStore.getState().synchronize()

    expect(useFocusStore.getState()).toMatchObject({ status: 'running', remainingSeconds: 60, deadlineAt })
    await vi.advanceTimersByTimeAsync(2_000)
    await useFocusStore.getState().synchronize()
    expect(useFocusStore.getState().remainingSeconds).toBe(58)
  })

  it('recupera a expiração durante ausência, usa o prazo efetivo e migra o histórico legado sem duplicar', async () => {
    const deadlineAt = testStart.getTime() - 4_500
    const legacySession = {
      id: 'legacy-focus-001', mode: 'focus', duration: 25,
      completedAt: '2025-01-02T03:04:05.000Z',
    }
    localStorage.setItem(timerKey, JSON.stringify({
      state: { timers: [{ mode: 'focus', status: 'running', remainingSeconds: 1, deadlineAt, pendingCompletions: [] }] },
      version: 1,
    }))
    localStorage.setItem(sessionsKey, JSON.stringify([legacySession]))

    await importFreshStore()
    await useFocusStore.getState().hydrate()
    await useFocusStore.getState().synchronize()

    const completed = useFocusStore.getState().sessions
    expect(useFocusStore.getState()).toMatchObject({ status: 'idle', remainingSeconds: 0, pendingCompletions: [] })
    expect(completed).toHaveLength(2)
    expect(completed[0]).toEqual(legacySession)
    expect(completed[1]?.completedAt).toBe(new Date(deadlineAt).toISOString())
    expect(JSON.parse(localStorage.getItem(sessionsKey) ?? '[]')).toEqual(completed)
    expect(localStorage.getItem('nexus_version_nexus_focus_sessions')).toBe('1')
    expect(localStorage.getItem('nexus_recovery_nexus_focus_sessions')).not.toBeNull()

    await useFocusStore.getState().hydrate()
    expect(useFocusStore.getState().sessions).toHaveLength(2)

    await importFreshStore()
    await useFocusStore.getState().hydrate()
    await useFocusStore.getState().synchronize()
    expect(useFocusStore.getState().sessions).toHaveLength(2)
  })

  it('conclui somente foco e preserva idempotência de uma conclusão pendente já gravada', async () => {
    await useFocusStore.getState().switchMode('shortBreak')
    await useFocusStore.getState().start()
    await vi.advanceTimersByTimeAsync(5 * 60 * 1000)
    expect(useFocusStore.getState().sessions).toHaveLength(0)

    const persistedCompletion = {
      id: '0f8fad5b-d9cb-469f-a165-70867728950e', mode: 'focus', duration: 25,
      completedAt: '2026-06-01T12:00:00.000Z',
    }
    localStorage.setItem(timerKey, JSON.stringify({
      state: { timers: [{
        mode: 'focus', status: 'idle', remainingSeconds: 0, deadlineAt: null,
        pendingCompletions: [persistedCompletion],
      }] },
      version: 1,
    }))
    localStorage.setItem(sessionsKey, JSON.stringify([persistedCompletion]))

    await importFreshStore()
    await useFocusStore.getState().hydrate()
    await useFocusStore.getState().synchronize()
    expect(useFocusStore.getState().sessions).toEqual([persistedCompletion])
    expect(useFocusStore.getState().pendingCompletions).toHaveLength(0)
    expect(JSON.parse(localStorage.getItem(sessionsKey) ?? '[]')).toHaveLength(1)
  })

  it('mantém a conclusão pendente quando a gravação do histórico falha e a tenta novamente', async () => {
    await useFocusStore.getState().start()
    const deadline = useFocusStore.getState().deadlineAt
    if (deadline === null) throw new Error('A sessão deveria ter um prazo.')
    const originalSetItem = localStorage.setItem.bind(localStorage)
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === sessionsKey) throw new DOMException('Armazenamento cheio', 'QuotaExceededError')
      originalSetItem(key, value)
    })

    vi.setSystemTime(deadline)
    await useFocusStore.getState().synchronize()

    expect(useFocusStore.getState().pendingCompletions).toHaveLength(1)
    expect(useFocusStore.getState().persistenceError).toBe('focus-persistence-sessions-write-failed')
    expect(localStorage.getItem(sessionsKey)).toBeNull()
    expect(JSON.parse(localStorage.getItem(timerKey) ?? 'null').state.timers[0].pendingCompletions).toHaveLength(1)

    setItem.mockRestore()
    await useFocusStore.getState().retryPendingCompletions()
    expect(useFocusStore.getState().pendingCompletions).toHaveLength(0)
    expect(useFocusStore.getState().sessions).toHaveLength(1)
    expect(JSON.parse(localStorage.getItem(sessionsKey) ?? '[]')).toHaveLength(1)

    await importFreshStore()
    await useFocusStore.getState().hydrate()
    expect(useFocusStore.getState().sessions).toHaveLength(1)
    expect(useFocusStore.getState().pendingCompletions).toHaveLength(0)
  })

  it('não grava o histórico se a fila durável da conclusão falhar', async () => {
    await useFocusStore.getState().start()
    const deadline = useFocusStore.getState().deadlineAt
    if (deadline === null) throw new Error('A sessão deveria ter um prazo.')
    const originalSetItem = localStorage.setItem.bind(localStorage)
    vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === timerKey) throw new DOMException('Armazenamento cheio', 'QuotaExceededError')
      originalSetItem(key, value)
    })

    vi.setSystemTime(deadline)
    await useFocusStore.getState().synchronize()

    expect(useFocusStore.getState().pendingCompletions).toHaveLength(1)
    expect(localStorage.getItem(sessionsKey)).toBeNull()
    expect(useFocusStore.getState().persistenceError).toBe('focus-persistence-timer-write-failed')
  })

  it('não sobrescreve estado futuro ou JSON corrompido e mantém uma cópia de recuperação', async () => {
    const futureTimer = JSON.stringify({ state: { timers: [] }, version: 99 })
    const brokenHistory = '{json quebrado'
    localStorage.setItem(timerKey, futureTimer)
    localStorage.setItem(sessionsKey, brokenHistory)

    await importFreshStore()
    await useFocusStore.getState().hydrate()
    await useFocusStore.getState().start()

    expect(localStorage.getItem(timerKey)).toBe(futureTimer)
    expect(localStorage.getItem(sessionsKey)).toBe(brokenHistory)
    expect(localStorage.getItem('nexus_recovery_nexus_focus_timer_v1')).not.toBeNull()
    expect(localStorage.getItem('nexus_recovery_nexus_focus_sessions')).not.toBeNull()
    expect(useFocusStore.getState().persistenceError).toContain('future-version')
  })
})
