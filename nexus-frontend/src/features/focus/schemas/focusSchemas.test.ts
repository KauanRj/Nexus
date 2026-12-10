import { describe, expect, it } from 'vitest'
import {
  focusSessionSchema,
  focusTimerSnapshotSchema,
  legacyFocusSessionSchema,
} from './focusSchemas'

const validSession = {
  id: '0f8fad5b-d9cb-469f-a165-70867728950e',
  mode: 'focus',
  duration: 25,
  completedAt: '2026-01-02T03:04:05.000Z',
}

describe('schemas da persistência do foco', () => {
  it('valida sessões e estados de temporizador consistentes', () => {
    expect(focusSessionSchema.safeParse(validSession).success).toBe(true)
    expect(focusTimerSnapshotSchema.safeParse({
      mode: 'focus',
      status: 'running',
      remainingSeconds: 1_500,
      deadlineAt: 1_800_000_000_000,
      pendingCompletions: [],
    }).success).toBe(true)
  })

  it('rejeita sessões incompletas e combinações de estado impossíveis', () => {
    expect(focusSessionSchema.safeParse({ ...validSession, duration: 0 }).success).toBe(false)
    expect(focusSessionSchema.safeParse({ ...validSession, completedAt: 'ontem' }).success).toBe(false)
    expect(focusTimerSnapshotSchema.safeParse({
      mode: 'focus', status: 'running', remainingSeconds: 10, deadlineAt: null, pendingCompletions: [],
    }).success).toBe(false)
    expect(focusTimerSnapshotSchema.safeParse({
      mode: 'focus', status: 'paused', remainingSeconds: 0, deadlineAt: null, pendingCompletions: [],
    }).success).toBe(false)
  })

  it('aceita e preserva identificadores legados sem alterar sessões válidas', () => {
    const legacy = { ...validSession, id: 'focus-session-legacy-4' }
    expect(focusSessionSchema.safeParse(legacy).success).toBe(false)
    expect(legacyFocusSessionSchema.parse(legacy)).toEqual(legacy)
    expect(legacyFocusSessionSchema.parse(validSession)).toEqual(validSession)
  })
})
