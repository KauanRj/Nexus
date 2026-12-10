import { z } from 'zod'
import { PROJECT_COLORS } from '../constants/projectColors'
import { dateSchema, dateTimeSchema, nonBlankTextSchema, uuidSchema } from '../../../shared/schemas/commonValidation'

const projectColorSchema = z.enum(
  PROJECT_COLORS.map(({ value }) => value) as [typeof PROJECT_COLORS[number]['value'], ...typeof PROJECT_COLORS[number]['value'][]],
)

export const projectStatusSchema = z.enum(['active', 'paused', 'completed'])

export const projectInputSchema = z.object({
  name: nonBlankTextSchema,
  description: z.string(),
  color: projectColorSchema,
  status: projectStatusSchema,
  progress: z.number().finite().transform((value) => Math.min(100, Math.max(0, Math.round(value)))),
  dueDate: z.union([dateSchema, z.literal('')]).optional().transform((value) => value || undefined),
}).transform((input) => ({
  ...input,
  name: input.name.trim(),
  description: input.description.trim(),
}))

export const projectSchema = z.object({
  id: uuidSchema,
  name: nonBlankTextSchema,
  description: z.string(),
  color: projectColorSchema,
  status: projectStatusSchema,
  progress: z.number().int().min(0).max(100),
  dueDate: dateSchema.optional(),
  createdAt: dateTimeSchema,
})

export const legacyProjectSchema = projectSchema.extend({ id: z.string().min(1) })

export type Project = z.infer<typeof projectSchema>
export type ProjectInput = z.input<typeof projectInputSchema>
export type ProjectStatus = z.infer<typeof projectStatusSchema>
export type ProjectColor = z.infer<typeof projectColorSchema>
