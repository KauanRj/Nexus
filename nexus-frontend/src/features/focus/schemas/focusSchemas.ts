import { z } from 'zod'
import { dateTimeSchema, uuidSchema } from '../../../shared/schemas/commonValidation'

export const focusModeSchema = z.enum(['focus', 'shortBreak', 'longBreak'])
export const focusTimerStatusSchema = z.enum(['idle', 'running', 'paused'])

export const focusSessionSchema = z.object({
  id: uuidSchema,
  mode: focusModeSchema,
  duration: z.number().int().positive(),
  completedAt: dateTimeSchema,
})

/** Older FocusCard records were UUID-backed but were not validated on read. */
export const legacyFocusSessionSchema = focusSessionSchema.extend({
  id: z.string().trim().min(1),
})

export const pendingFocusCompletionSchema = focusSessionSchema.extend({
  mode: z.literal('focus'),
  duration: z.literal(25),
})

export const focusTimerSnapshotSchema = z.object({
  mode: focusModeSchema,
  status: focusTimerStatusSchema,
  remainingSeconds: z.number().int().min(0),
  deadlineAt: z.number().int().positive().nullable(),
  pendingCompletions: z.array(pendingFocusCompletionSchema),
}).superRefine((snapshot, context) => {
  const maximumSeconds = snapshot.mode === 'focus' ? 25 * 60 : snapshot.mode === 'shortBreak' ? 5 * 60 : 15 * 60
  if (snapshot.remainingSeconds > maximumSeconds) {
    context.addIssue({ code: 'custom', path: ['remainingSeconds'], message: 'O tempo restante excede a duração do modo.' })
  }
  if (snapshot.status === 'running' && snapshot.deadlineAt === null) {
    context.addIssue({ code: 'custom', path: ['deadlineAt'], message: 'Uma sessão ativa precisa de um prazo.' })
  }
  if (snapshot.status !== 'running' && snapshot.deadlineAt !== null) {
    context.addIssue({ code: 'custom', path: ['deadlineAt'], message: 'Somente uma sessão ativa pode ter prazo.' })
  }
  if (snapshot.status === 'paused' && snapshot.remainingSeconds === 0) {
    context.addIssue({ code: 'custom', path: ['remainingSeconds'], message: 'Uma sessão pausada precisa de tempo restante.' })
  }
})

export const focusTimerCollectionSchema = z.array(focusTimerSnapshotSchema).length(1)
export const focusSessionsCollectionSchema = z.array(focusSessionSchema)

export type FocusSessionRecord = z.infer<typeof focusSessionSchema>
export type FocusTimerSnapshotRecord = z.infer<typeof focusTimerSnapshotSchema>
