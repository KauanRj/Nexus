import { z } from 'zod'
import { dateSchema, nonBlankTextSchema, timeSchema, uuidSchema } from '../../../shared/schemas/commonValidation'

export const habitInputSchema = z.object({
  title: nonBlankTextSchema,
  time: timeSchema,
}).transform((input) => ({ ...input, title: input.title.trim() }))

export const habitSchema = z.object({
  id: uuidSchema,
  title: nonBlankTextSchema,
  time: timeSchema,
  completedDates: z.array(dateSchema),
})

export const legacyHabitSchema = habitSchema.extend({
  id: z.string().min(1),
  completedDates: z.array(dateSchema).default([]),
})

export type Habit = z.infer<typeof habitSchema>
export type HabitInput = z.input<typeof habitInputSchema>
