import { z } from 'zod'
import { dateTimeSchema, nonBlankTextSchema, timeSchema, uuidSchema } from '../../../shared/schemas/commonValidation'

export const taskInputSchema = z.object({
  title: nonBlankTextSchema,
  category: z.string(),
  time: timeSchema,
}).transform((input) => ({ ...input, title: input.title.trim() }))

export const taskSchema = z.object({
  id: uuidSchema,
  title: nonBlankTextSchema,
  category: z.string(),
  time: timeSchema,
  completed: z.boolean(),
  completedAt: dateTimeSchema.optional(),
})

export const legacyTaskSchema = taskSchema.extend({ id: z.string().min(1) })

export type Task = z.infer<typeof taskSchema>
export type TaskInput = z.input<typeof taskInputSchema>
