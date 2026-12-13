import { noteDocumentSchema, type NoteDocument, type NoteDocumentBlock } from './noteDocumentSchema'

type EditorInlineText = { type: 'text'; text: string; styles: Record<string, boolean> }
type EditorInlineLink = { type: 'link'; href: string; content: EditorInlineText[] }
type EditorInline = EditorInlineText | EditorInlineLink
export type EditorBlock = { id: string; type: string; props?: Record<string, unknown>; content?: string | EditorInline[]; children?: EditorBlock[] }

const markToStyle: Record<string, string> = { bold: 'bold', italic: 'italic', underline: 'underline', strike: 'strike', code: 'code' }
const styleToMark = Object.fromEntries(Object.entries(markToStyle).map(([mark, style]) => [style, mark]))

function toEditorContent(content: NoteDocumentBlock['content']): string | EditorInline[] | undefined {
  if (typeof content === 'string' || content == null) return content ?? undefined
  return content.map((run) => {
    const marks = run.marks ?? []
    const styles: Record<string, boolean> = {}
    let href: string | undefined
    for (const mark of marks) {
      for (const [key, value] of Object.entries(mark)) {
        if (!value) continue
        if (key === 'link' && typeof value === 'string') href = value
        else if (markToStyle[key]) styles[markToStyle[key]] = true
        else throw new Error(`Marca sem suporte no editor: ${key}`)
      }
    }
    const text: EditorInlineText = { type: 'text', text: run.text, styles }
    return href ? { type: 'link', href, content: [text] } : text
  })
}

function toEditorBlock(block: NoteDocumentBlock): EditorBlock {
  const props: Record<string, unknown> = {}
  let type: string = block.type
  if (block.type === 'heading') props.level = block.properties?.level
  if (block.type === 'checklist') { type = 'checkListItem'; props.checked = block.properties?.checked ?? false }
  if (block.type === 'bulletList') type = 'bulletListItem'
  if (block.type === 'numberedList') type = 'numberedListItem'
  if (block.type === 'code') { type = 'codeBlock'; props.language = block.properties?.language ?? 'text' }
  if (block.type === 'callout') props.tone = block.properties?.tone ?? 'info'
  return {
    id: block.id,
    type,
    ...(Object.keys(props).length > 0 ? { props } : {}),
    ...(block.content != null ? { content: toEditorContent(block.content) } : {}),
    ...(block.children ? { children: block.children.map(toEditorBlock) } : {}),
  }
}

function fromEditorContent(content: EditorBlock['content']): NoteDocumentBlock['content'] {
  if (content === undefined) return null
  if (typeof content === 'string') return content
  return content.map((item) => {
    if (item.type === 'text') {
      const marks = Object.entries(item.styles).filter(([, active]) => active).map(([style]) => ({ [styleToMark[style] ?? style]: true }))
      return { text: item.text, marks }
    }
    if (item.type === 'link') {
      const child = item.content.map((part) => ({ text: part.text, marks: [...Object.entries(part.styles).filter(([, active]) => active).map(([style]) => ({ [styleToMark[style] ?? style]: true })), { link: item.href }] }))
      if (child.length !== 1) throw new Error('O editor produziu um link com conteúdo não representável no contrato.')
      return child[0]!
    }
    throw new Error('Conteúdo inline sem suporte pelo documento NEXUS.')
  })
}

function fromEditorBlock(block: EditorBlock): NoteDocumentBlock {
  let type = block.type
  const properties: Record<string, string | number | boolean> = {}
  if (block.type === 'bulletListItem') type = 'bulletList'
  if (block.type === 'numberedListItem') type = 'numberedList'
  if (block.type === 'checkListItem') { type = 'checklist'; properties.checked = block.props?.checked === true }
  if (block.type === 'codeBlock') { type = 'code'; const language = block.props?.language; if (typeof language === 'string' && language !== 'text') properties.language = language }
  if (block.type === 'heading') { const level = block.props?.level; if (typeof level !== 'number' || level < 1 || level > 3) throw new Error('Nível de título sem suporte pelo contrato.'); properties.level = level }
  if (block.type === 'callout') { const tone = block.props?.tone; if (typeof tone !== 'string' || !['info', 'success', 'warning', 'danger'].includes(tone)) throw new Error('Tom do aviso sem suporte pelo contrato.'); properties.tone = tone }
  const knownTypes = ['paragraph', 'heading', 'bulletList', 'numberedList', 'checklist', 'code', 'quote', 'divider', 'callout']
  if (!knownTypes.includes(type)) throw new Error(`Tipo de bloco sem suporte pelo contrato: ${type}`)
  return {
    id: block.id,
    type: type as NoteDocumentBlock['type'],
    ...(block.content !== undefined ? { content: fromEditorContent(block.content) } : {}),
    ...(Object.keys(properties).length ? { properties } : {}),
    ...(block.children && block.children.length > 0 ? { children: block.children.map(fromEditorBlock) } : {}),
  }
}

export function toBlockNoteDocument(document: NoteDocument): EditorBlock[] {
  const parsed = noteDocumentSchema.parse(document)
  return parsed.blocks.map(toEditorBlock)
}

export function fromBlockNoteDocument(blocks: EditorBlock[]): NoteDocument {
  const document = { blocks: blocks.map(fromEditorBlock) }
  return noteDocumentSchema.parse(document)
}
