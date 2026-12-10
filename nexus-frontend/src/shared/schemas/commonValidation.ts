import { z } from 'zod'

export const uuidSchema = z.uuid()

export const nonBlankTextSchema = z.string().refine((value) => value.trim().length > 0, {
  message: 'Este campo é obrigatório.',
})

export const timeSchema = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, {
  message: 'Informe um horário válido no formato HH:mm.',
})

export const dateSchema = z.iso.date()
export const dateTimeSchema = z.iso.datetime()
