import type { NoteDocument } from './noteDocumentSchema'

export const PROTOTYPE_DOCUMENT: NoteDocument = {
  blocks: [
    { id: 'demo-heading', type: 'heading', content: 'Prototipação do editor', properties: { level: 1 } },
    { id: 'demo-paragraph', type: 'paragraph', content: [
      { text: 'Conteúdo sintético e temporário com ', marks: [] },
      { text: 'formatação rica', marks: [{ bold: true }, { italic: true }] },
      { text: ' e ', marks: [] },
      { text: 'link seguro', marks: [{ link: 'https://example.com' }] },
      { text: '.\nQuebras de linha são preservadas na conversão.', marks: [] },
    ] },
    { id: 'demo-bullet', type: 'bulletList', content: 'Lista com marcadores' },
    { id: 'demo-numbered', type: 'numberedList', content: 'Lista numerada' },
    { id: 'demo-checklist', type: 'checklist', content: 'Testar bloco de checklist', properties: { checked: false } },
    { id: 'demo-quote', type: 'quote', content: 'Citação demonstrativa' },
    { id: 'demo-code', type: 'code', content: 'const status = "rascunho";\nconsole.log(status);', properties: { language: 'typescript' } },
    { id: 'demo-callout', type: 'callout', content: 'Este editor ainda não salva dados.', properties: { tone: 'warning' } },
    { id: 'demo-divider', type: 'divider' },
    { id: 'demo-last-paragraph', type: 'paragraph', content: 'Experimente comandos com / e atalhos de formatação.' },
  ],
}

export function getPrototypeDocument(): NoteDocument {
  return structuredClone(PROTOTYPE_DOCUMENT)
}
