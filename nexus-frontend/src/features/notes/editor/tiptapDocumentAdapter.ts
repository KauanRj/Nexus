import { noteDocumentSchema, type NoteDocument, type NoteDocumentBlock } from './noteDocumentSchema'

type JsonNode = { type: string; attrs?: Record<string, unknown>; text?: string; marks?: Array<{ type: string; attrs?: Record<string, unknown> }>; content?: JsonNode[] }

const markNames: Record<string, string> = { bold: 'bold', italic: 'italic', underline: 'underline', strike: 'strike', code: 'code', link: 'link' }

function inlineToTiptap(content: NoteDocumentBlock['content']): JsonNode[] | undefined {
  if (content == null) return undefined
  const runs = typeof content === 'string' ? [{ text: content, marks: [] }] : content
  const result: JsonNode[] = []
  for (const run of runs) {
    const marks = (run.marks ?? []).flatMap((mark) => Object.entries(mark).flatMap(([name, value]) => {
      if (!value) return []
      if (name === 'link' && typeof value === 'string') return [{ type: 'link', attrs: { href: value } }]
      if (markNames[name]) return [{ type: markNames[name]! }]
      throw new Error(`Marca sem suporte no Tiptap: ${name}`)
    }))
    const parts = run.text.split('\n')
    parts.forEach((part, index) => {
      if (part) result.push({ type: 'text', text: part, ...(marks.length ? { marks } : {}) })
      if (index < parts.length - 1) result.push({ type: 'hardBreak', ...(marks.length ? { marks } : {}) })
    })
  }
  return result.length ? result : undefined
}

function blockToTiptap(block: NoteDocumentBlock): JsonNode {
  const attrs: Record<string, unknown> = { nexusId: block.id }
  let type: string
  let content: JsonNode[] | undefined
  switch (block.type) {
    case 'paragraph': type = 'paragraph'; content = inlineToTiptap(block.content); break
    case 'heading': type = 'heading'; attrs.level = block.properties?.level; content = inlineToTiptap(block.content); break
    case 'bulletList':
    case 'numberedList':
    case 'checklist': {
      type = block.type === 'bulletList' ? 'listItem' : block.type === 'numberedList' ? 'listItem' : 'taskItem'
      if (block.type === 'checklist') attrs.checked = block.properties?.checked === true
      const paragraph: JsonNode = { type: 'paragraph', attrs: { nexusId: `${block.id}:text` }, ...(inlineToTiptap(block.content) ? { content: inlineToTiptap(block.content) } : {}) }
      content = [paragraph]
      if (block.children?.length) content.push(...listChildrenToTiptap(block.children))
      return { type: block.type === 'bulletList' ? 'bulletList' : block.type === 'numberedList' ? 'orderedList' : 'taskList', content: [{ type, attrs, content }] }
    }
    case 'code': type = 'codeBlock'; attrs.language = block.properties?.language ?? 'text'; content = typeof block.content === 'string' && block.content ? [{ type: 'text', text: block.content }] : undefined; break
    case 'quote': type = 'blockquote'; content = [{ type: 'paragraph', attrs: { nexusId: `${block.id}:quote` }, ...(inlineToTiptap(block.content) ? { content: inlineToTiptap(block.content) } : {}) }]; break
    case 'divider': return { type: 'horizontalRule', attrs }
    case 'callout': type = 'nexusCallout'; attrs.tone = block.properties?.tone ?? 'info'; content = inlineToTiptap(block.content); break
    default: throw new Error(`Bloco sem suporte no Tiptap: ${String(block.type)}`)
  }
  return { type, attrs, ...(content ? { content } : {}) }
}

function listChildrenToTiptap(children: NoteDocumentBlock[]): JsonNode[] {
  const output: JsonNode[] = []
  for (let index = 0; index < children.length;) {
    const first = children[index]!
    if (!['bulletList', 'numberedList', 'checklist'].includes(first.type)) throw new Error('Apenas itens de lista podem ser aninhados no documento NEXUS.')
    const wrapperType = first.type === 'bulletList' ? 'bulletList' : first.type === 'numberedList' ? 'orderedList' : 'taskList'
    const items: JsonNode[] = []
    while (index < children.length && children[index]!.type === first.type) {
      const wrapper = blockToTiptap(children[index]!)
      items.push(...(wrapper.content ?? [])); index += 1
    }
    output.push({ type: wrapperType, content: items })
  }
  return output
}

function blocksToTiptap(blocks: NoteDocumentBlock[]): JsonNode[] {
  const output: JsonNode[] = []
  for (let index = 0; index < blocks.length;) {
    const block = blocks[index]!
    if (['bulletList', 'numberedList', 'checklist'].includes(block.type)) {
      const wrapperType = block.type === 'bulletList' ? 'bulletList' : block.type === 'numberedList' ? 'orderedList' : 'taskList'
      const items: JsonNode[] = []
      while (index < blocks.length && blocks[index]!.type === block.type) {
        const mapped = blockToTiptap(blocks[index]!)
        items.push(...(mapped.content ?? []))
        index += 1
      }
      output.push({ type: wrapperType, content: items })
      continue
    }
    output.push(blockToTiptap(block))
    index += 1
  }
  return output
}

export function toTiptapDocument(document: NoteDocument): JsonNode {
  const safe = noteDocumentSchema.parse(document)
  return { type: 'doc', content: blocksToTiptap(safe.blocks) }
}

function inlineFromTiptap(nodes: JsonNode[] | undefined): NoteDocumentBlock['content'] {
  if (!nodes?.length) return null
  const runs: Array<{ text: string; marks: Array<Record<string, boolean | string>> }> = []
  const appendRun = (text: string, marks: Array<Record<string, boolean | string>>) => {
    const previous = runs.at(-1)
    if (previous && JSON.stringify(previous.marks) === JSON.stringify(marks)) previous.text += text
    else runs.push({ text, marks })
  }
  for (const node of nodes) {
    if (node.type === 'hardBreak') {
      const marks = (node.marks ?? []).map((mark) => mark.type === 'link' ? { link: String(mark.attrs?.href ?? '') } : ({ [mark.type]: true }))
      appendRun('\n', marks); continue
    }
    if (node.type !== 'text' || typeof node.text !== 'string') throw new Error(`Conteúdo inline sem suporte no documento NEXUS: ${node.type}`)
    const marks = (node.marks ?? []).map((mark) => {
      if (mark.type === 'link') return { link: String(mark.attrs?.href ?? '') }
      if (!['bold', 'italic', 'underline', 'strike', 'code'].includes(mark.type)) throw new Error(`Formatação sem suporte no documento NEXUS: ${mark.type}`)
      return { [mark.type]: true }
    })
    appendRun(node.text, marks)
  }
  return runs.length === 1 && runs[0]!.marks.length === 0 ? runs[0]!.text : runs
}

function listItemToNote(item: JsonNode, listType: string): NoteDocumentBlock {
  const id = String(item.attrs?.nexusId ?? '')
  if (!id) throw new Error('Identificador de item de lista ausente no documento Tiptap.')
  const paragraph = item.content?.find((child) => child.type === 'paragraph')
  const children: NoteDocumentBlock[] = []
  for (const child of item.content ?? []) {
    if (child.type === 'bulletList' || child.type === 'orderedList' || child.type === 'taskList') children.push(...listFromTiptap(child))
  }
  const type = listType === 'bulletList' ? 'bulletList' : listType === 'orderedList' ? 'numberedList' : 'checklist'
  return {
    id, type, content: inlineFromTiptap(paragraph?.content),
    ...(type === 'checklist' ? { properties: { checked: item.attrs?.checked === true } } : {}),
    ...(children.length ? { children } : {}),
  }
}

function listFromTiptap(node: JsonNode): NoteDocumentBlock[] {
  const listType = node.type
  const itemType = listType === 'taskList' ? 'taskItem' : 'listItem'
  return (node.content ?? []).filter((item) => item.type === itemType).map((item) => listItemToNote(item, listType))
}

function blockFromTiptap(node: JsonNode): NoteDocumentBlock {
  if (['bulletList', 'orderedList', 'taskList'].includes(node.type)) throw new Error('Listas devem ser convertidas pelo adaptador de listas.')
  const id = String(node.attrs?.nexusId ?? '')
  if (!id) throw new Error(`Identificador de bloco ausente no documento Tiptap (${node.type}).`)
  const content = node.type === 'blockquote'
    ? inlineFromTiptap(node.content?.find((child) => child.type === 'paragraph')?.content)
    : node.type === 'codeBlock'
      ? (node.content ?? []).map((part) => part.text ?? '').join('')
      : inlineFromTiptap(node.content)
  switch (node.type) {
    case 'paragraph': return { id, type: 'paragraph', content }
    case 'heading': return { id, type: 'heading', content, properties: { level: Number(node.attrs?.level) } }
    case 'blockquote': return { id, type: 'quote', content }
    case 'codeBlock': return { id, type: 'code', content, ...(node.attrs?.language && node.attrs.language !== 'text' ? { properties: { language: String(node.attrs.language) } } : {}) }
    case 'horizontalRule': return { id, type: 'divider' }
    case 'nexusCallout': return { id, type: 'callout', content, properties: { tone: String(node.attrs?.tone ?? 'info') } }
    default: throw new Error(`Tipo de bloco Tiptap sem suporte: ${node.type}`)
  }
}

export function fromTiptapDocument(value: unknown): NoteDocument {
  if (!value || typeof value !== 'object' || (value as JsonNode).type !== 'doc' || !Array.isArray((value as JsonNode).content)) throw new Error('Documento raiz Tiptap inválido.')
  const nodes = (value as JsonNode).content!
  const blocks: NoteDocumentBlock[] = []
  for (const node of nodes) {
    if (['bulletList', 'orderedList', 'taskList'].includes(node.type)) blocks.push(...listFromTiptap(node))
    else blocks.push(blockFromTiptap(node))
  }
  return noteDocumentSchema.parse({ blocks })
}
