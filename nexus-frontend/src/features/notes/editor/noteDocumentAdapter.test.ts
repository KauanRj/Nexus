import { describe, expect, it } from 'vitest'
import { fromBlockNoteDocument, toBlockNoteDocument, type EditorBlock } from './noteDocumentAdapter'
import { noteDocumentSchema } from './noteDocumentSchema'

const document = noteDocumentSchema.parse({
  blocks: [
    { id: 'heading-1', type: 'heading', properties: { level: 1 }, content: 'Título' },
    { id: 'paragraph-1', type: 'paragraph', content: [
      { text: 'Texto ', marks: [] },
      { text: 'destacado', marks: [{ bold: true }, { italic: true }, { underline: true }, { strike: true }, { code: true }] },
      { text: ' com ', marks: [] },
      { text: 'link', marks: [{ link: 'https://example.com/path' }] },
      { text: '\nsegunda linha', marks: [] },
    ] },
    { id: 'bullet-1', type: 'bulletList', content: 'Item', children: [{ id: 'bullet-child', type: 'bulletList', content: 'Subitem' }] },
    { id: 'number-1', type: 'numberedList', content: 'Passo' },
    { id: 'check-1', type: 'checklist', content: 'Feito', properties: { checked: true } },
    { id: 'code-1', type: 'code', content: 'const x = 1;\n\treturn x', properties: { language: 'typescript' } },
    { id: 'quote-1', type: 'quote', content: 'Citação' },
    { id: 'divider-1', type: 'divider' },
    { id: 'callout-1', type: 'callout', content: 'Atenção', properties: { tone: 'warning' } },
  ],
})

describe('adaptador do documento de Anotações', () => {
  it('converte ida e volta sem perder IDs, ordem, conteúdo, propriedades e marcas aceitas', () => {
    const editorDocument = toBlockNoteDocument(document)
    expect(editorDocument.map((block) => block.id)).toEqual(document.blocks.map((block) => block.id))
    expect(editorDocument[0]).toMatchObject({ id: 'heading-1', type: 'heading', props: { level: 1 } })
    expect(editorDocument[4]).toMatchObject({ id: 'check-1', type: 'checkListItem', props: { checked: true } })
    expect(editorDocument[5]).toMatchObject({ id: 'code-1', type: 'codeBlock', props: { language: 'typescript' } })
    expect(fromBlockNoteDocument(editorDocument)).toEqual(document)
  })

  it('preserva documento vazio e conteúdo textual com quebras de linha', () => {
    expect(fromBlockNoteDocument(toBlockNoteDocument({ blocks: [] }))).toEqual({ blocks: [] })
    const multiline = noteDocumentSchema.parse({ blocks: [{ id: 'multi', type: 'paragraph', content: 'linha 1\nlinha 2' }] })
    expect(fromBlockNoteDocument(toBlockNoteDocument(multiline))).toEqual(multiline)
  })

  it('rejeita blocos que não existem no contrato ao converter de volta', () => {
    const unsupported: EditorBlock[] = [{ id: 'vendor-image', type: 'image', props: { url: 'https://example.com/image.png' } }]
    expect(() => fromBlockNoteDocument(unsupported)).toThrow(/sem suporte pelo contrato/)
  })

  it('valida duplicação de IDs, formatos, marks, links e limites do contrato', () => {
    expect(() => noteDocumentSchema.parse({ blocks: [{ id: 'same', type: 'paragraph' }, { id: 'same', type: 'quote' }] })).toThrow(/duplicado/)
    expect(() => noteDocumentSchema.parse({ blocks: [{ id: 'x', type: 'paragraph', content: [{ text: 'x', marks: [{ highlight: true }] }] }] })).toThrow()
    expect(() => noteDocumentSchema.parse({ blocks: [{ id: 'x', type: 'paragraph', content: [{ text: 'x', marks: [{ link: 'javascript:alert(1)' }] }] }] })).toThrow()
    expect(() => noteDocumentSchema.parse({ blocks: [{ id: 'x', type: 'heading', properties: { level: 4 } }] })).toThrow()
    expect(() => noteDocumentSchema.parse({ blocks: [{ id: 'parent', type: 'quote', children: [{ id: 'child', type: 'paragraph' }] }] })).toThrow()
  })
})
