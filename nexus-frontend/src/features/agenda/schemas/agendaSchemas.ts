import { z } from 'zod'
import { dateSchema, nonBlankTextSchema, timeSchema, uuidSchema } from '../../../shared/schemas/commonValidation'

export const agendaEventInputSchema = z.object({
  title: nonBlankTextSchema,
  description: z.string(),
  date: dateSchema,
  time: timeSchema,
}).transform((input) => ({
  ...input,
  title: input.title.trim(),
  description: input.description.trim(),
}))

export const agendaEventSchema = z.object({
  id: uuidSchema,
  title: nonBlankTextSchema,
  description: z.string(),
  date: dateSchema,
  time: timeSchema,
})

export const legacyAgendaEventSchema = agendaEventSchema.extend({
  id: z.string().min(1),
  description: z.string().default(''),
})

export type AgendaEvent = z.infer<typeof agendaEventSchema>
export type AgendaEventInput = z.input<typeof agendaEventInputSchema>
