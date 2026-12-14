import { useCallback, useMemo, useState } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { ListKit } from '@tiptap/extension-list'
import { Placeholder } from '@tiptap/extensions'
import { Extension, Node } from '@tiptap/core'
import { Fragment } from '@tiptap/pm/model'
import { Plugin } from '@tiptap/pm/state'
import { ArrowDown, ArrowUp, Bold, CheckSquare, Code2, Copy, Heading1, Heading2, Heading3, Info, Italic, Link as LinkIcon, List, ListOrdered, Minus, Pilcrow, Plus, Quote, Redo2, Strikethrough, Trash2, Underline as UnderlineIcon, Undo2, X } from 'lucide-react'
import BottomSheet from '../../../shared/components/BottomSheet'
import { noteDocumentSchema, type NoteDocument } from './noteDocumentSchema'
import { fromTiptapDocument, toTiptapDocument } from './tiptapDocumentAdapter'
import { codeLanguageOptions } from './codeLanguageOptions'
import './notesTiptapEditor.css'

const NoteAttributes = Extension.create({
  name: 'nexusNoteAttributes',
  addGlobalAttributes() {
    return [{ types: ['paragraph', 'heading', 'bulletList', 'orderedList', 'taskList', 'listItem', 'taskItem', 'blockquote', 'codeBlock', 'horizontalRule', 'nexusCallout'], attributes: {
      nexusId: { default: null, parseHTML: (element) => element.getAttribute('data-nexus-id'), renderHTML: (attributes) => attributes.nexusId ? { 'data-nexus-id': attributes.nexusId } : {} },
      language: { default: 'text', parseHTML: (element) => element.getAttribute('data-language') ?? 'text', renderHTML: (attributes) => attributes.language && attributes.language !== 'text' ? { 'data-language': attributes.language } : {} },
    } }]
  },
  addProseMirrorPlugins() {
    return [new Plugin({ appendTransaction: (_transactions, _oldState, state) => {
      if (!_transactions.some((transaction) => transaction.docChanged)) return null
      const seen = new Set<string>()
      let transaction = state.tr
      let changed = false
      state.doc.descendants((node, position) => {
        if (!node.isBlock || !('nexusId' in node.attrs)) return
        const id = typeof node.attrs.nexusId === 'string' ? node.attrs.nexusId : ''
        if (!id || seen.has(id)) {
          transaction = transaction.setNodeMarkup(position, undefined, { ...node.attrs, nexusId: crypto.randomUUID() })
          changed = true
        } else seen.add(id)
      })
      return changed ? transaction : null
    } })]
  },
})

const NexusCallout = Node.create({
  name: 'nexusCallout', group: 'block', content: 'inline*', defining: true,
  addAttributes() { return { tone: { default: 'info', parseHTML: (element) => element.getAttribute('data-tone') ?? 'info', renderHTML: (attributes) => ({ 'data-tone': attributes.tone }) } } },
  parseHTML() { return [{ tag: 'aside[data-nexus-callout]' }] },
  renderHTML({ HTMLAttributes }) { return ['aside', { ...HTMLAttributes, 'data-nexus-callout': 'true' }, 0] },
})

const extensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] }, bulletList: false, orderedList: false, listItem: false, listKeymap: false, link: { openOnClick: false, protocols: ['http', 'https', 'mailto'], isAllowedUri: (url) => {
    if (url.startsWith('//')) return false
    try { return ['http:', 'https:', 'mailto:'].includes(new URL(url, window.location.origin).protocol) } catch { return false }
  } } }),
  ListKit.configure({
    taskItem: { nested: true, HTMLAttributes: { 'data-type': 'taskItem' }, a11y: { checkboxLabel: (node) => `Marcar tarefa: ${node.textContent || 'item vazio'}` } },
    taskList: { HTMLAttributes: { 'aria-label': 'Lista de verificação', 'data-type': 'taskList' } },
  }),
  Placeholder.configure({
    placeholder: 'Digite um texto ou pressione / para inserir um bloco...',
    showOnlyCurrent: true,
    includeChildren: true,
    emptyNodeClass: 'is-empty',
  }),
  NoteAttributes,
  NexusCallout,
]

const commands = [
  { name: 'Texto', aliases: 'parágrafo paragrafo texto', description: 'Parágrafo comum', icon: Pilcrow, content: { type: 'paragraph', attrs: { nexusId: `tiptap-${crypto.randomUUID()}` } } },
  { name: 'Título 1', aliases: 'h1 título titulo', description: 'Título principal', icon: Heading1, content: { type: 'heading', attrs: { level: 1, nexusId: `tiptap-${crypto.randomUUID()}` } } },
  { name: 'Título 2', aliases: 'h2 subtítulo subtitulo', description: 'Título secundário', icon: Heading2, content: { type: 'heading', attrs: { level: 2, nexusId: `tiptap-${crypto.randomUUID()}` } } },
  { name: 'Título 3', aliases: 'h3', description: 'Título de seção', icon: Heading3, content: { type: 'heading', attrs: { level: 3, nexusId: `tiptap-${crypto.randomUUID()}` } } },
  { name: 'Lista com marcadores', aliases: 'lista marcadores bullet', description: 'Itens sem numeração', icon: List, content: { type: 'bulletList', content: [{ type: 'listItem', attrs: { nexusId: `tiptap-${crypto.randomUUID()}` }, content: [{ type: 'paragraph' }] }] } },
  { name: 'Lista numerada', aliases: 'numerada números numeros', description: 'Itens em sequência', icon: ListOrdered, content: { type: 'orderedList', content: [{ type: 'listItem', attrs: { nexusId: `tiptap-${crypto.randomUUID()}` }, content: [{ type: 'paragraph' }] }] } },
  { name: 'Checklist', aliases: 'tarefa caixa check', description: 'Itens que podem ser marcados', icon: CheckSquare, content: { type: 'taskList', content: [{ type: 'taskItem', attrs: { nexusId: `tiptap-${crypto.randomUUID()}`, checked: false }, content: [{ type: 'paragraph' }] }] } },
  { name: 'Código', aliases: 'código codigo code', description: 'Trecho literal', icon: Code2, content: { type: 'codeBlock', attrs: { nexusId: `tiptap-${crypto.randomUUID()}`, language: 'text' } } },
  { name: 'Citação', aliases: 'citação citacao quote', description: 'Citação em destaque', icon: Quote, content: { type: 'blockquote', attrs: { nexusId: `tiptap-${crypto.randomUUID()}` }, content: [{ type: 'paragraph' }] } },
  { name: 'Aviso', aliases: 'callout destaque aviso', description: 'Nota destacada', icon: Info, content: { type: 'nexusCallout', attrs: { nexusId: `tiptap-${crypto.randomUUID()}`, tone: 'info' } } },
  { name: 'Divisor', aliases: 'linha separador divider', description: 'Separador visual', icon: Minus, content: { type: 'horizontalRule', attrs: { nexusId: `tiptap-${crypto.randomUUID()}` } } },
]

function normalize(value: string) { return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR') }

export function NotesTiptapEditor({ document, onChange }: { document: NoteDocument; onChange: (document: NoteDocument) => void }) {
  const initial = useMemo(() => toTiptapDocument(document), [document])
  const [slash, setSlash] = useState<{ from: number; query: string; source: 'typed' | 'toolbar' } | null>(null)
  const [selectedCommand, setSelectedCommand] = useState(0)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [feedback, setFeedback] = useState('Rascunho Tiptap — não salvo na conta nem nas notas locais.')
  const editor = useEditor({ extensions, content: initial, immediatelyRender: false, editorProps: { attributes: { 'aria-label': 'Conteúdo demonstrativo Tiptap' } }, onUpdate: ({ editor: current }) => {
    try { onChange(noteDocumentSchema.parse(fromTiptapDocument(current.getJSON()))); setFeedback('Rascunho Tiptap — não salvo na conta nem nas notas locais.') }
    catch (error) { setFeedback(error instanceof Error ? `Conteúdo não representável pelo contrato atual: ${error.message}` : 'Conteúdo não representável pelo contrato atual.') }
    const { $from } = current.state.selection
    const text = $from.parent.textContent
    const match = text.match(/(?:^|\s)\/([^\s/]*)$/)
    setSlash(match ? { from: current.state.selection.from - match[1]!.length - 1, query: match[1]!, source: 'typed' } : null)
  } }, [])
  const selectedCode = useEditorState({ editor, selector: ({ editor: current }) => {
    if (!current) return { isCodeBlock: false, language: 'text' }
    const parent = current.state.selection.$from.parent
    return { isCodeBlock: parent.type.name === 'codeBlock', language: String(parent.attrs.language ?? 'text') }
  } })

  const visibleCommands = useMemo(() => commands.filter((command) => !slash?.query || normalize(`${command.name} ${command.aliases}`).includes(normalize(slash.query))), [slash])
  const activeCommand = Math.min(selectedCommand, Math.max(0, visibleCommands.length - 1))
  const insertCommand = useCallback((command: typeof commands[number]) => {
    if (!editor) return
    const target = slash ? { from: slash.from, to: editor.state.selection.from } : undefined
    if (target && slash?.source === 'typed') {
      editor.chain().focus().deleteRange(target).run()
      const chain = editor.chain().focus()
      switch (command.name) {
        case 'Texto': chain.setParagraph().run(); break
        case 'Título 1': chain.setHeading({ level: 1 }).run(); break
        case 'Título 2': chain.setHeading({ level: 2 }).run(); break
        case 'Título 3': chain.setHeading({ level: 3 }).run(); break
        case 'Lista com marcadores': chain.toggleBulletList().run(); break
        case 'Lista numerada': chain.toggleOrderedList().run(); break
        case 'Checklist': chain.toggleTaskList().run(); break
        case 'Código': chain.toggleCodeBlock().run(); break
        case 'Citação': chain.toggleBlockquote().run(); break
        case 'Aviso': chain.setNode('nexusCallout').run(); break
        case 'Divisor': chain.setHorizontalRule().run(); break
      }
    } else if (target) editor.chain().focus().insertContentAt(target, command.content as never).run()
    else editor.chain().focus().insertContent(command.content as never).run()
    setSlash(null); setMobileMenuOpen(false)
  }, [editor, slash])

  if (!editor) return <div className="notes-tiptap-editor" role="status">Carregando demonstração Tiptap…</div>
  const activeEditor = editor
  const selectedParent = editor.state.selection.$from.parent
  const selectedIsCodeBlock = selectedCode?.isCodeBlock ?? false
  const selectedCodeLanguage = selectedCode?.language ?? 'text'

  function operateBlock(action: 'up' | 'down' | 'delete') {
    const { state, view } = activeEditor
    const index = state.selection.$from.index(0)
    const children = Array.from({ length: state.doc.childCount }, (_, childIndex) => state.doc.child(childIndex))
    if (action === 'delete') {
      const position = state.selection.$from.depth > 0 ? state.selection.$from.before(1) : 0
      const node = state.doc.child(index)
      view.dispatch(state.tr.delete(position, position + node.nodeSize))
      return
    }
    const target = action === 'up' ? index - 1 : index + 1
    if (target < 0 || target >= children.length) return
    ;[children[index], children[target]] = [children[target]!, children[index]!]
    view.dispatch(state.tr.replaceWith(0, state.doc.content.size, Fragment.fromArray(children)))
  }

  const filtered = visibleCommands
  const menu = <div className="notes-tiptap-command-menu" role="listbox" aria-label="Comandos de bloco" data-testid="tiptap-command-menu">
    {filtered.length ? filtered.map((command, index) => { const Icon = command.icon; return <button key={command.name} type="button" role="option" aria-selected={index === activeCommand} onMouseDown={(event) => event.preventDefault()} onClick={() => insertCommand(command)}><Icon size={17} aria-hidden="true" /><span><strong>{command.name}</strong><small>{command.description}</small></span></button> }) : <p role="status">Nenhum comando encontrado</p>}
  </div>

  return <div className="notes-tiptap-editor">
    <div className="notes-tiptap-toolbar" role="toolbar" aria-label="Ferramentas do Tiptap">
      <div className="notes-tiptap-toolgroup" role="group" aria-label="Histórico"><button type="button" aria-label="Desfazer" title="Desfazer" disabled={!editor.can().undo()} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().undo().run()}><Undo2 /></button><button type="button" aria-label="Refazer" title="Refazer" disabled={!editor.can().redo()} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().redo().run()}><Redo2 /></button></div>
      <span className="notes-tiptap-divider" aria-hidden="true" />
      <div className="notes-tiptap-toolgroup" role="group" aria-label="Formatação de texto"><button type="button" aria-label="Negrito" aria-pressed={editor.isActive('bold')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleBold().run()}><Bold /></button><button type="button" aria-label="Itálico" aria-pressed={editor.isActive('italic')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic /></button><button type="button" aria-label="Sublinhado" aria-pressed={editor.isActive('underline')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon /></button><button type="button" aria-label="Tachado" aria-pressed={editor.isActive('strike')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough /></button><button type="button" aria-label="Código inline" aria-pressed={editor.isActive('code')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleCode().run()}><Code2 /></button><button type="button" aria-label="Inserir link" onMouseDown={(event) => event.preventDefault()} onClick={() => { const value = window.prompt('Endereço do link (http, https ou mailto):'); if (!value) return; try { if (value.startsWith('//') || !['http:', 'https:', 'mailto:'].includes(new URL(value, window.location.origin).protocol)) throw new Error('protocolo'); editor.chain().focus().setLink({ href: value }).run() } catch { setFeedback('Esse endereço não é permitido pelo contrato de Anotações.') } }}><LinkIcon /></button></div>
      <span className="notes-tiptap-divider" aria-hidden="true" />
      <div className="notes-tiptap-toolgroup notes-tiptap-insert" role="group" aria-label="Inserção de blocos"><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().setParagraph().run()} aria-label="Inserir texto"><Pilcrow /></button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} aria-label="Inserir título 1"><Heading1 /></button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleBulletList().run()} aria-label="Lista com marcadores"><List /></button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleOrderedList().run()} aria-label="Lista numerada"><ListOrdered /></button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleTaskList().run()} aria-label="Inserir checklist"><CheckSquare /></button></div>
      <span className="notes-tiptap-divider" aria-hidden="true" />
      {selectedIsCodeBlock && <label className="notes-tiptap-language-label">Linguagem <select aria-label="Linguagem do código" value={selectedCodeLanguage} onChange={(event) => editor.chain().focus().updateAttributes('codeBlock', { language: event.target.value }).run()}>{!codeLanguageOptions.some(({ value }) => value === selectedCodeLanguage) && <option value={selectedCodeLanguage}>{selectedCodeLanguage}</option>}{codeLanguageOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select></label>}
      <div className="notes-tiptap-toolgroup" role="group" aria-label="Ações do bloco"><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => operateBlock('up')} aria-label="Mover bloco para cima"><ArrowUp /></button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => operateBlock('down')} aria-label="Mover bloco para baixo"><ArrowDown /></button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => operateBlock('delete')} aria-label="Excluir bloco"><Trash2 /></button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { editor.commands.focus(); if (window.matchMedia('(max-width: 767px)').matches) setMobileMenuOpen(true); else setSlash({ from: editor.state.selection.from, query: '', source: 'toolbar' }) }} aria-label="Inserir bloco"><Plus /></button><button type="button" disabled={!selectedIsCodeBlock} onMouseDown={(event) => event.preventDefault()} onClick={() => { if (!selectedIsCodeBlock) return; void navigator.clipboard.writeText(selectedParent.textContent).then(() => setFeedback('Código copiado.')).catch(() => setFeedback('A área de transferência não está disponível neste navegador.')) }} aria-label="Copiar código do bloco selecionado" title="Copiar código do bloco selecionado"><Copy /></button></div>
    </div>
    <p className="notes-tiptap-status" role="status" aria-live="polite">{feedback}</p>
    <div className="notes-tiptap-content" onKeyDownCapture={(event) => {
      if (event.key === 'Escape' && (slash || mobileMenuOpen)) { event.preventDefault(); setSlash(null); setMobileMenuOpen(false); editor.commands.focus(); return }
      if (slash && event.key === 'ArrowDown') { event.preventDefault(); setSelectedCommand((value) => Math.min(value + 1, filtered.length - 1)); return }
      if (slash && event.key === 'ArrowUp') { event.preventDefault(); setSelectedCommand((value) => Math.max(0, value - 1)); return }
      if (event.key === 'Enter' && slash && filtered.length) { event.preventDefault(); insertCommand(filtered[activeCommand]!); return }
      if (event.key === '/' && !event.shiftKey) { const { $from } = editor.state.selection; if ($from.parent.content.size === 0 || /\s$/.test($from.parent.textContent)) setTimeout(() => setSlash((current) => current ?? { from: editor.state.selection.from - 1, query: '', source: 'typed' }), 0) }
      if (event.key === 'Backspace' && slash && !slash.query) setSlash(null)
    }}>
      {slash && <div className="notes-tiptap-popover">{menu}</div>}
      <EditorContent editor={editor} />
    </div>
    <BottomSheet open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} labelledBy="tiptap-mobile-menu-title" panelClassName="md:max-w-xl"><div className="max-h-[min(70dvh,36rem)] overflow-y-auto p-4"><h2 id="tiptap-mobile-menu-title" className="mb-3 font-heading text-lg font-bold">Inserir bloco</h2>{commands.map((command) => { const Icon = command.icon; return <button key={command.name} type="button" onClick={() => insertCommand(command)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Icon size={17} /><span><span className="block text-sm font-semibold">{command.name}</span><span className="text-xs text-muted">{command.description}</span></span></button> })}<button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Fechar inserção de blocos" className="sr-only"><X /></button></div></BottomSheet>
  </div>
}
