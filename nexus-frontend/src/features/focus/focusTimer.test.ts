import { describe, expect, it } from 'vitest'
import {
  advanceFocusTimer,
  calculateRemainingSeconds,
  createInitialFocusTimerSnapshot,
  durationSecondsForMode,
} from './focusTimer'

describe('cálculos puros do temporizador de foco', () => {
  it('preserva as durações atuais dos três modos', () => {
    expect(durationSecondsForMode('focus')).toBe(25 * 60)
    expect(durationSecondsForMode('shortBreak')).toBe(5 * 60)
    expect(durationSecondsForMode('longBreak')).toBe(15 * 60)
  })

  it('calcula o tempo restante a partir do prazo, arredondando segundos parciais para cima', () => {
    expect(calculateRemainingSeconds(10_000, 8_001)).toBe(2)
    expect(calculateRemainingSeconds(10_000, 9_999)).toBe(1)
    expect(calculateRemainingSeconds(10_000, 10_000)).toBe(0)
    expect(calculateRemainingSeconds(10_000, 12_000)).toBe(0)
  })

  it('conclui a transição uma vez quando o prazo vence e mantém pausas sem alteração', () => {
    const initial = createInitialFocusTimerSnapshot()
    const running = {
      ...initial,
      status: 'running' as const,
      deadlineAt: 100_000,
    }

    const beforeDeadline = advanceFocusTimer(running, 99_999)
    expect(beforeDeadline.snapshot.remainingSeconds).toBe(1)
    expect(beforeDeadline.completedMode).toBeNull()

    const completion = advanceFocusTimer(beforeDeadline.snapshot, 100_000)
    expect(completion.snapshot.status).toBe('idle')
    expect(completion.snapshot.remainingSeconds).toBe(0)
    expect(completion.completedMode).toBe('focus')

    const afterCompletion = advanceFocusTimer(completion.snapshot, 110_000)
    expect(afterCompletion.completedMode).toBeNull()
    expect(afterCompletion.snapshot).toEqual(completion.snapshot)
  })
})
