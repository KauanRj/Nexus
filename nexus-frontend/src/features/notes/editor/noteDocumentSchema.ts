import { z } from 'zod'

export const MAX_NOTE_DOCUMENT_BYTES = 1_048_576
export const MAX_NOTE_BLOCKS = 1_000
export const MAX_NOTE_DEPTH = 8
export const MAX_NOTE_TEXT_CHARS = 500_000

const markSchema = z.union([
  z.object({ bold: z.boolean().optional() }).strict(),
  z.object({ italic: z.boolean().optional() }).strict(),
  z.object({ underline: z.boolean().optional() }).strict(),
  z.object({ strike: z.boolean().optional() }).strict(),
  z.object({ code: z.boolean().optional() }).strict(),
  z.object({ link: z.string().max(2048).refine((value) => {
    if (value.startsWith('//')) return false
    try {
      const protocol = new URL(value, 'https://nexus.invalid').protocol
      return ['http:', 'https:', 'mailto:'].includes(protocol)
    } catch { return false }
  }).optional() }).strict(),
])

const textRunSchema = z.object({ text: z.string(), marks: z.array(markSchema).optional() }).strict()
const contentSchema = z.union([z.string(), z.array(textRunSchema)]).nullable()

export type NoteDocumentBlock = {
  id: string
  type: 'paragraph' | 'heading' | 'bulletList' | 'numberedList' | 'checklist' | 'code' | 'quote' | 'divider' | 'callout'
  content?: string | Array<{ text: string; marks?: Array<Record<string, boolean | string>> }> | null
  properties?: Record<string, unknown>
  children?: NoteDocumentBlock[]
}

const blockSchema: z.ZodType<NoteDocumentBlock> = z.lazy(() => z.object({
  id: z.string().min(1).max(128),
  type: z.enum(['paragraph', 'heading', 'bulletList', 'numberedList', 'checklist', 'code', 'quote', 'divider', 'callout']),
  content: contentSchema.optional(),
  properties: z.record(z.string(), z.unknown()).optional(),
  children: z.array(blockSchema).optional(),
}).strict().superRefine((block, context) => {
  const properties = block.properties ?? {}
  const allowed = block.type === 'heading' ? ['level'] : block.type === 'checklist' ? ['checked'] : block.type === 'code' ? ['language'] : block.type === 'callout' ? ['tone'] : []
  if (Object.keys(properties).some((key) => !allowed.includes(key))) context.addIssue({ code: 'custom', message: 'Propriedade de bloco não permitida.' })
  if (block.type === 'heading' && ![1, 2, 3].includes(Number(properties.level))) context.addIssue({ code: 'custom', message: 'Nível de título inválido.' })
  if (block.type === 'checklist' && properties.checked !== undefined && typeof properties.checked !== 'boolean') context.addIssue({ code: 'custom', message: 'Estado do checklist inválido.' })
  if (block.type === 'code' && typeof properties.language === 'string' && properties.language.length > 40) context.addIssue({ code: 'custom', message: 'Linguagem do código excede o limite.' })
  if (block.type === 'callout' && properties.tone !== undefined && !['info', 'success', 'warning', 'danger'].includes(String(properties.tone))) context.addIssue({ code: 'custom', message: 'Estilo do aviso inválido.' })
  if (block.children && !['bulletList', 'numberedList', 'checklist'].includes(block.type)) context.addIssue({ code: 'custom', message: 'Este bloco não permite itens aninhados.' })
}))

export const noteDocumentSchema = z.object({ blocks: z.array(blockSchema).max(MAX_NOTE_BLOCKS) }).strict().superRefine((document, context) => {
  const ids = new Set<string>()
  let count = 0
  let textChars = 0
  const visit = (blocks: NoteDocumentBlock[], depth: number) => {
    if (depth > MAX_NOTE_DEPTH) context.addIssue({ code: 'custom', message: 'Documento excede a profundidade permitida.' })
    for (const block of blocks) {
      count += 1
      if (ids.has(block.id)) context.addIssue({ code: 'custom', message: 'Identificador de bloco duplicado.' })
      ids.add(block.id)
      if (typeof block.content === 'string') textChars += block.content.length
      else if (Array.isArray(block.content)) textChars += block.content.reduce((sum, run) => sum + run.text.length, 0)
      if (block.children) visit(block.children, depth + 1)
    }
  }
  visit(document.blocks, 1)
  if (count > MAX_NOTE_BLOCKS) context.addIssue({ code: 'custom', message: 'Documento excede o limite de blocos.' })
  if (textChars > MAX_NOTE_TEXT_CHARS) context.addIssue({ code: 'custom', message: 'Texto excede o limite permitido.' })
  if (new TextEncoder().encode(JSON.stringify(document)).byteLength > MAX_NOTE_DOCUMENT_BYTES) context.addIssue({ code: 'custom', message: 'Documento excede o limite de 1 MiB.' })
})

export type NoteDocument = z.infer<typeof noteDocumentSchema>
