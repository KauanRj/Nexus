
import { z } from 'zod'

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Informe seu endereço de email.')
    .email('Informe um endereço de email válido.'),

  password: z
    .string()
    .min(1, 'Informe sua senha.')
    .max(72, 'A senha deve ter no máximo 72 caracteres.'),
})

export type LoginFormData = z.infer<typeof loginSchema>
