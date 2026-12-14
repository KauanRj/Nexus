import { describe, expect, it } from 'vitest'
import { noteDocumentSchema } from './noteDocumentSchema'
import { fromTiptapDocument, toTiptapDocument } from './tiptapDocumentAdapter'
import { fromBlockNoteDocument, toBlockNoteDocument } from './noteDocumentAdapter'

const document = noteDocumentSchema.parse({ blocks: [
  { id: 'title', type: 'heading', content: 'Título', properties: { level: 1 } },
  { id: 'text', type: 'paragraph', content: [{ text: 'Rico ', marks: [] }, { text: 'negrito', marks: [{ bold: true }] }, { text: '\nlinha', marks: [] }, { text: ' link', marks: [{ link: 'https://example.com' }] }] },
  { id: 'bullet-1', type: 'bulletList', content: 'Item', children: [{ id: 'bullet-2', type: 'bulletList', content: 'Filho' }] },
  { id: 'number', type: 'numberedList', content: 'Passo' },
  { id: 'task', type: 'checklist', content: 'Concluída', properties: { checked: true } },
  { id: 'code', type: 'code', content: '  const x = 1;\n\treturn x', properties: { language: 'typescript' } },
  { id: 'quote', type: 'quote', content: 'Citação' },
  { id: 'divider', type: 'divider' },
  { id: 'callout', type: 'callout', content: 'Aviso', properties: { tone: 'warning' } },
] })

describe('adaptador Tiptap do documento NEXUS', () => {
  it('faz round-trip dos blocos, identificadores, marcas, propriedades e ordem', () => {
    expect(fromTiptapDocument(toTiptapDocument(document))).toEqual(document)
  })

  it.each([20, 100, 500])('preserva ordem e IDs em documento sintético de %i blocos nos dois adaptadores', (size) => {
    const blockTypes = [
      { type: 'paragraph', content: (index: number) => `Texto do bloco ${index}` },
      { type: 'heading', content: (index: number) => `Título ${index}`, properties: { level: 2 } },
      { type: 'bulletList', content: (index: number) => `Marcador ${index}` },
      { type: 'numberedList', content: (index: number) => `Passo ${index}` },
      { type: 'checklist', content: (index: number) => `Tarefa ${index}`, properties: { checked: true } },
      { type: 'code', content: (index: number) => `  const bloco${index} = true;\n`, properties: { language: 'typescript' } },
      { type: 'quote', content: (index: number) => `Citação ${index}` },
      { type: 'divider', content: () => undefined },
      { type: 'callout', content: (index: number) => `Aviso ${index}`, properties: { tone: 'info' } },
    ]
    const sizedDocument = noteDocumentSchema.parse({ blocks: Array.from({ length: size }, (_, index) => {
      const template = blockTypes[index % blockTypes.length]
      return { id: `block-${index}`, type: template.type, content: template.content(index), ...(template.properties ? { properties: template.properties } : {}) }
    }) })

    expect(fromTiptapDocument(toTiptapDocument(sizedDocument))).toEqual(sizedDocument)
    expect(fromBlockNoteDocument(toBlockNoteDocument(sizedDocument))).toEqual(sizedDocument)
  })

  it('preserva documento vazio, indentação, quebras de linha e linguagem', () => {
    expect(fromTiptapDocument(toTiptapDocument({ blocks: [] }))).toEqual({ blocks: [] })
    expect(fromTiptapDocument(toTiptapDocument({ blocks: [{ id: 'code', type: 'code', content: '\tfoo\n  bar', properties: { language: 'typescript' } }] }))).toEqual({ blocks: [{ id: 'code', type: 'code', content: '\tfoo\n  bar', properties: { language: 'typescript' } }] })
  })

  it('preserva o documento em uma travessia BlockNote → NEXUS → Tiptap → NEXUS', () => {
    const blocknote = toBlockNoteDocument(document)
    expect(fromTiptapDocument(toTiptapDocument(fromBlockNoteDocument(blocknote)))).toEqual(document)
  })

  it('preserva também a travessia Tiptap → NEXUS → BlockNote → NEXUS', () => {
    const tiptap = toTiptapDocument(document)
    expect(fromBlockNoteDocument(toBlockNoteDocument(fromTiptapDocument(tiptap)))).toEqual(document)
  })

  it('preserva blocos de código vazios e preenchidos entre os dois formatos', () => {
    const codeDocuments = noteDocumentSchema.parse({ blocks: [
      { id: 'empty-code', type: 'code', content: '', properties: { language: 'java' } },
      { id: 'filled-code', type: 'code', content: 'class App {\n\tvoid run() {}\n}', properties: { language: 'java' } },
    ] })
    expect(fromTiptapDocument(toTiptapDocument(fromBlockNoteDocument(toBlockNoteDocument(codeDocuments))))).toEqual(codeDocuments)
    expect(fromBlockNoteDocument(toBlockNoteDocument(fromTiptapDocument(toTiptapDocument(codeDocuments))))).toEqual(codeDocuments)
  })

  it('não serializa os atributos visuais do placeholder do editor', () => {
    const emptyParagraph = fromTiptapDocument({ type: 'doc', content: [{
      type: 'paragraph',
      attrs: { nexusId: 'empty-block', placeholder: 'Digite um texto ou pressione / para inserir um bloco...' },
      content: [],
    }] })
    expect(emptyParagraph).toEqual({ blocks: [{ id: 'empty-block', type: 'paragraph', content: null }] })
    expect(JSON.stringify(emptyParagraph)).not.toContain('Digite um texto')
  })

  it('rejeita tipos desconhecidos, IDs ausentes, links ou marks incompatíveis', () => {
    expect(() => fromTiptapDocument({ type: 'doc', content: [{ type: 'image', attrs: { nexusId: 'img' } }] })).toThrow(/sem suporte/)
    expect(() => fromTiptapDocument({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x', marks: [{ type: 'highlight' }] }] }] })).toThrow(/Identificador/)
    expect(() => noteDocumentSchema.parse({ blocks: [{ id: 'x', type: 'paragraph', content: [{ text: 'x', marks: [{ link: 'javascript:alert(1)' }] }] }] })).toThrow()
  })

  it('não depende do formato da biblioteca para o contrato persistido', () => {
    const internal = toTiptapDocument(document)
    expect(internal.type).toBe('doc')
    expect(fromTiptapDocument(internal)).toEqual(document)
    expect((internal.content?.[0]?.attrs)?.nexusId).toBe('title')
  })
})
