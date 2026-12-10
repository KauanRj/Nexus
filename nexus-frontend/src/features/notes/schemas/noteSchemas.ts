import { z } from 'zod'
import { dateTimeSchema, nonBlankTextSchema, uuidSchema } from '../../../shared/schemas/commonValidation'

export const noteInputSchema = z.string().transform((content) => content.trim()).pipe(nonBlankTextSchema)
export const noteMutationInputSchema = z.object({ content: noteInputSchema })

export const noteSchema = z.object({
  id: uuidSchema,
  content: nonBlankTextSchema,
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema.optional(),
})

export const legacyNoteSchema = noteSchema.extend({ id: z.string().min(1) })

export type Note = z.infer<typeof noteSchema>
export type NoteMutationInput = z.input<typeof noteMutationInputSchema>
