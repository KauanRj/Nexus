import { z } from 'zod'

export const loginResponseSchema = z.object({
  accessToken: z.string(),
  tokenType: z.string(),
  expiresIn: z.number(),
})

export const authenticatedUserSchema = z.object({
  id: z.string(),
  nome: z.string(),
  email: z.string(),
  fotoPerfil: z.string().nullable(),
  ativo: z.boolean(),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
})

export type LoginResponse = z.infer<typeof loginResponseSchema>
export type AuthenticatedUser = z.infer<typeof authenticatedUserSchema>
