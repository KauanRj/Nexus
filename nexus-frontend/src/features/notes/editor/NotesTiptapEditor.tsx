import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { autoUpdate, computePosition, flip, offset, shift, size, type VirtualElement } from '@floating-ui/dom'
import { EditorContent, NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, type NodeViewProps } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import { ListKit } from '@tiptap/extension-list'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import { Placeholder } from '@tiptap/extensions'
import { Extension, Node } from '@tiptap/core'
import { Fragment } from '@tiptap/pm/model'
import { Plugin } from '@tiptap/pm/state'
import { createLowlight } from 'lowlight'
import { ArrowDown, ArrowUp, Bold, CheckSquare, Code2, Copy, Ellipsis, Heading1, Heading2, Heading3, Info, Italic, Link as LinkIcon, List, ListOrdered, Minus, Pilcrow, Plus, Quote, Redo2, Strikethrough, Trash2, Underline as UnderlineIcon, Undo2, X } from 'lucide-react'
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

const lowlight = createLowlight()
const languageLoaders: Record<string, () => Promise<{ default: unknown }>> = {
  java: () => import('highlight.js/lib/languages/java'),
  javascript: () => import('highlight.js/lib/languages/javascript'),
  typescript: () => import('highlight.js/lib/languages/typescript'),
  python: () => import('highlight.js/lib/languages/python'),
  html: () => import('highlight.js/lib/languages/xml'),
  css: () => import('highlight.js/lib/languages/css'),
  sql: () => import('highlight.js/lib/languages/sql'),
  json: () => import('highlight.js/lib/languages/json'),
}
const languagePromises = new Map<string, Promise<void>>()

function loadCodeLanguage(language: string, editor: NodeViewProps['editor']) {
  const normalized = language.toLowerCase()
  if (!languageLoaders[normalized]) return Promise.resolve()
  let loading = languagePromises.get(normalized)
  if (!loading) {
    loading = languageLoaders[normalized]!().then(({ default: syntax }) => {
      const grammar = normalized === 'html' ? 'xml' : normalized
      lowlight.register(grammar, syntax as Parameters<typeof lowlight.register>[1])
      if (normalized === 'html') lowlight.registerAlias('html', 'xml')
    })
    languagePromises.set(normalized, loading)
  }
  return loading.then(() => {
    if (!editor.isDestroyed) editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false))
  })
}

function CodeBlockNodeView({ node, updateAttributes, selected, editor, getPos }: NodeViewProps) {
  const [copyStatus, setCopyStatus] = useState('')
  const code = node.textContent
  const language = String(node.attrs.language ?? 'text')
  useEffect(() => {
    if (language === 'text') return
    void loadCodeLanguage(language, editor).then(() => {
      const position = getPos()
      if (typeof position === 'number' && !editor.isDestroyed) {
        const current = editor.state.doc.nodeAt(position)
        if (current?.type.name === 'codeBlock') editor.view.dispatch(editor.state.tr.setNodeMarkup(position, undefined, current.attrs).setMeta('addToHistory', false))
      }
    })
  }, [editor, getPos, language])
  return <NodeViewWrapper as="section" className="notes-code-block" data-language={language} data-selected={selected || undefined}>
    <div className="notes-code-block-header" contentEditable={false}>
      <label><span>Linguagem</span><select aria-label="Linguagem do código" value={language} onChange={(event) => { updateAttributes({ language: event.target.value }); void loadCodeLanguage(event.target.value, editor) }}>{codeLanguageOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select></label>
      <button type="button" title="Copiar código" aria-label="Copiar código" onMouseDown={(event) => event.preventDefault()} onClick={() => { void navigator.clipboard.writeText(code).then(() => setCopyStatus('Código copiado.')).catch(() => setCopyStatus('A área de transferência não está disponível neste navegador.')) }}><Copy size={15} /><span>Copiar</span></button>
      <span className="sr-only" role="status" aria-live="polite">{copyStatus}</span>
    </div>
    <pre><NodeViewContent<'code'> as="code" className={code.length === 0 ? 'is-empty' : undefined} data-placeholder={code.length === 0 ? 'Digite seu código...' : undefined} /></pre>
  </NodeViewWrapper>
}

const NotesCodeBlock = CodeBlockLowlight.extend({
  addNodeView() { return ReactNodeViewRenderer(CodeBlockNodeView) },
}).configure({
  lowlight,
  defaultLanguage: 'plaintext',
  enableTabIndentation: true,
  tabSize: 2,
})

const extensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] }, codeBlock: false, bulletList: false, orderedList: false, listItem: false, listKeymap: false, link: { openOnClick: false, protocols: ['http', 'https', 'mailto'], isAllowedUri: (url) => {
    if (url.startsWith('//')) return false
    try { return ['http:', 'https:', 'mailto:'].includes(new URL(url, window.location.origin).protocol) } catch { return false }
  } } }),
  ListKit.configure({
    taskItem: { nested: true, HTMLAttributes: { 'data-type': 'taskItem' }, a11y: { checkboxLabel: (node) => `Marcar tarefa: ${node.textContent || 'item vazio'}` } },
    taskList: { HTMLAttributes: { 'aria-label': 'Lista de verificação', 'data-type': 'taskList' } },
  }),
  NotesCodeBlock,
  Placeholder.configure({
    placeholder: ({ editor, node, pos }) => {
      if (node.type.name === 'heading') return `Título ${String(node.attrs.level ?? 1)}`
      if (node.type.name === 'codeBlock') return 'Digite seu código...'
      if (node.type.name === 'nexusCallout') return 'Digite uma informação...'

      const document = editor.state.doc
      const $position = document.resolve(Math.min(pos + 1, document.content.size))
      for (let depth = $position.depth; depth >= 0; depth -= 1) {
        const ancestor = $position.node(depth)
        if (ancestor.type.name === 'taskItem') return 'Digite uma tarefa...'
        if (ancestor.type.name === 'bulletList' || ancestor.type.name === 'orderedList') return 'Digite um item...'
        if (ancestor.type.name === 'blockquote') return 'Digite uma citação...'
      }
      return 'Digite um texto ou pressione / para inserir um bloco...'
    },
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
  const [slash, setSlash] = useState<{ from: number; query: string; source: 'typed' | 'toolbar'; anchor?: HTMLElement } | null>(null)
  const [selectedCommand, setSelectedCommand] = useState(0)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false)
  const [linkPopover, setLinkPopover] = useState<{ anchor: HTMLElement; from: number; to: number; text: string; href: string } | null>(null)
  const [feedback, setFeedback] = useState('Rascunho Tiptap — não salvo na conta nem nas notas locais.')
  const commandMenuRef = useRef<HTMLDivElement>(null)
  const linkPopoverRef = useRef<HTMLFormElement>(null)
  const editor = useEditor({ extensions, content: initial, immediatelyRender: false, editorProps: { attributes: { 'aria-label': 'Conteúdo demonstrativo Tiptap' } }, onUpdate: ({ editor: current }) => {
    try { onChange(noteDocumentSchema.parse(fromTiptapDocument(current.getJSON()))); setFeedback('Rascunho Tiptap — não salvo na conta nem nas notas locais.') }
    catch (error) { setFeedback(error instanceof Error ? `Conteúdo não representável pelo contrato atual: ${error.message}` : 'Conteúdo não representável pelo contrato atual.') }
    const { $from } = current.state.selection
    const text = $from.parent.textContent
    const match = text.match(/(?:^|\s)\/([^\s/]*)$/)
    if (match) {
      setSelectedCommand(0)
      setSlash({ from: current.state.selection.from - match[1]!.length - 1, query: match[1]!, source: 'typed' })
    } else setSlash(null)
  } }, [])

  useLayoutEffect(() => {
    if (!editor || !slash || !commandMenuRef.current) return
    const virtualReference: VirtualElement = {
      contextElement: editor.view.dom,
      getBoundingClientRect: () => {
        if (slash.anchor) return slash.anchor.getBoundingClientRect()
        const rect = editor.view.coordsAtPos(Math.min(editor.state.selection.from, editor.state.doc.content.size))
        return new DOMRect(rect.left, rect.bottom, 0, 0)
      },
    }
    const menuElement = commandMenuRef.current
    const update = () => { void computePosition(virtualReference, menuElement, {
      strategy: 'fixed', placement: 'bottom-start', middleware: [offset(8), flip({ padding: 12 }), shift({ padding: 12 }), size({ padding: 12, apply({ availableHeight, elements }) { elements.floating.style.maxHeight = `${Math.max(120, Math.min(availableHeight, 384))}px` } })],
    }).then(({ x, y }) => { Object.assign(menuElement.style, { left: `${x}px`, top: `${y}px` }) }) }
    return autoUpdate(virtualReference, menuElement, update, { animationFrame: true })
  }, [editor, slash])

  useLayoutEffect(() => {
    if (!linkPopover || !linkPopoverRef.current) return
    const form = linkPopoverRef.current
    const update = () => { void computePosition(linkPopover.anchor, form, { strategy: 'fixed', placement: 'bottom', middleware: [offset(8), flip({ padding: 12 }), shift({ padding: 12 })] }).then(({ x, y }) => Object.assign(form.style, { left: `${x}px`, top: `${y}px` })) }
    return autoUpdate(linkPopover.anchor, form, update)
  }, [linkPopover])

  useEffect(() => {
    if (!slash && !linkPopover) return
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof globalThis.Node)) return
      if (slash && !commandMenuRef.current?.contains(target) && !editor?.view.dom.contains(target) && !slash.anchor?.contains(target)) setSlash(null)
      if (linkPopover && !linkPopoverRef.current?.contains(target) && !linkPopover.anchor.contains(target)) setLinkPopover(null)
    }
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setSlash(null); setLinkPopover(null); editor?.commands.focus() } }
    globalThis.document.addEventListener('pointerdown', closeOnOutside)
    globalThis.document.addEventListener('keydown', closeOnEscape)
    return () => { globalThis.document.removeEventListener('pointerdown', closeOnOutside); globalThis.document.removeEventListener('keydown', closeOnEscape) }
  }, [editor, linkPopover, slash])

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
  const menu = <div ref={commandMenuRef} className="notes-tiptap-command-menu" role="listbox" aria-label="Comandos de bloco" data-testid="tiptap-command-menu">
    {filtered.length ? filtered.map((command, index) => { const Icon = command.icon; return <button key={command.name} type="button" role="option" aria-selected={index === activeCommand} onMouseDown={(event) => event.preventDefault()} onClick={() => insertCommand(command)}><Icon size={17} aria-hidden="true" /><span><strong>{command.name}</strong><small>{command.description}</small></span></button> }) : <p role="status">Nenhum comando encontrado</p>}
  </div>

  return <div className="notes-tiptap-editor">
    <BubbleMenu editor={editor} shouldShow={({ state }) => !state.selection.empty && state.selection.$from.parent.isTextblock} className="notes-tiptap-bubble" role="toolbar" aria-label="Formatação da seleção">
      <button type="button" aria-label="Negrito na seleção" aria-pressed={editor.isActive('bold')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleBold().run()}><Bold /></button>
      <button type="button" aria-label="Itálico na seleção" aria-pressed={editor.isActive('italic')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic /></button>
      <button type="button" aria-label="Sublinhado na seleção" aria-pressed={editor.isActive('underline')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon /></button>
    </BubbleMenu>
    <div className="notes-tiptap-toolbar" role="toolbar" aria-label="Ferramentas do editor">
      <div className="notes-tiptap-desktop-tools">
      <div className="notes-tiptap-toolgroup" role="group" aria-label="Histórico"><button type="button" aria-label="Desfazer" title="Desfazer" disabled={!editor.can().undo()} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().undo().run()}><Undo2 /></button><button type="button" aria-label="Refazer" title="Refazer" disabled={!editor.can().redo()} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().redo().run()}><Redo2 /></button></div>
      <span className="notes-tiptap-divider" aria-hidden="true" />
      <div className="notes-tiptap-toolgroup" role="group" aria-label="Formatação de texto"><button type="button" aria-label="Negrito" title="Negrito" aria-pressed={editor.isActive('bold')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleBold().run()}><Bold /></button><button type="button" aria-label="Itálico" title="Itálico" aria-pressed={editor.isActive('italic')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic /></button><button type="button" aria-label="Sublinhado" title="Sublinhado" aria-pressed={editor.isActive('underline')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon /></button><button type="button" aria-label="Tachado" title="Tachado" aria-pressed={editor.isActive('strike')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough /></button><button type="button" aria-label="Código inline" title="Código inline" aria-pressed={editor.isActive('code')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleCode().run()}><Code2 /></button><button type="button" aria-label="Inserir link" title="Inserir ou editar link" onMouseDown={(event) => event.preventDefault()} onClick={(event) => setLinkPopover({ anchor: event.currentTarget, from: editor.state.selection.from, to: editor.state.selection.to, text: editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to), href: String(editor.getAttributes('link').href ?? '') })}><LinkIcon /></button></div>
      <span className="notes-tiptap-divider" aria-hidden="true" />
      <div className="notes-tiptap-toolgroup notes-tiptap-insert" role="group" aria-label="Inserção de blocos"><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().setParagraph().run()} aria-label="Inserir texto"><Pilcrow /></button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} aria-label="Inserir título 1"><Heading1 /></button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleBulletList().run()} aria-label="Lista com marcadores"><List /></button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleOrderedList().run()} aria-label="Lista numerada"><ListOrdered /></button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleTaskList().run()} aria-label="Inserir checklist"><CheckSquare /></button></div>
      <span className="notes-tiptap-divider" aria-hidden="true" />
      <div className="notes-tiptap-toolgroup" role="group" aria-label="Ações do bloco"><button type="button" disabled={editor.state.selection.$from.index(0) === 0} onMouseDown={(event) => event.preventDefault()} onClick={() => operateBlock('up')} aria-label="Mover bloco para cima" title="Mover bloco para cima"><ArrowUp /></button><button type="button" disabled={editor.state.selection.$from.index(0) >= editor.state.doc.childCount - 1} onMouseDown={(event) => event.preventDefault()} onClick={() => operateBlock('down')} aria-label="Mover bloco para baixo" title="Mover bloco para baixo"><ArrowDown /></button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => operateBlock('delete')} aria-label="Excluir bloco" title="Excluir bloco"><Trash2 /></button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={(event) => { editor.commands.focus(); if (window.matchMedia('(max-width: 767px)').matches) setMobileMenuOpen(true); else setSlash({ from: editor.state.selection.from, query: '', source: 'toolbar', anchor: event.currentTarget }) }} aria-label="Inserir bloco" title="Inserir bloco"><Plus /></button></div>
      </div>
      <div className="notes-tiptap-mobile-tools" role="group" aria-label="Ferramentas rápidas"><button type="button" aria-label="Desfazer" title="Desfazer" disabled={!editor.can().undo()} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().undo().run()}><Undo2 /></button><button type="button" aria-label="Refazer" title="Refazer" disabled={!editor.can().redo()} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().redo().run()}><Redo2 /></button><button type="button" aria-label="Negrito" title="Negrito" aria-pressed={editor.isActive('bold')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleBold().run()}><Bold /></button><button type="button" aria-label="Itálico" title="Itálico" aria-pressed={editor.isActive('italic')} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic /></button><button type="button" aria-label="Inserir bloco" title="Inserir bloco" onMouseDown={(event) => event.preventDefault()} onClick={() => setMobileMenuOpen(true)}><Plus /></button><button type="button" aria-label="Mais ferramentas" title="Mais ferramentas" onClick={() => setMobileToolsOpen(true)}><Ellipsis /></button></div>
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
      {slash && createPortal(menu, globalThis.document.body)}
      <EditorContent editor={editor} />
    </div>
    {linkPopover && createPortal(<form ref={linkPopoverRef} className="notes-tiptap-link-popover" onSubmit={(event) => { event.preventDefault(); const value = linkPopover.href.trim(); try { if (value.startsWith('//') || !['http:', 'https:', 'mailto:'].includes(new URL(value, window.location.origin).protocol)) throw new Error('protocolo'); editor.chain().focus().setTextSelection({ from: linkPopover.from, to: linkPopover.to }).setLink({ href: value }).run(); setLinkPopover(null) } catch { setFeedback('Esse endereço não é permitido pelo contrato de Anotações.') } }}>
      <label><span>Texto do link</span><input value={linkPopover.text} onChange={(event) => setLinkPopover({ ...linkPopover, text: event.target.value })} autoFocus /></label>
      <label><span>Endereço</span><input type="url" inputMode="url" placeholder="https://" value={linkPopover.href} onChange={(event) => setLinkPopover({ ...linkPopover, href: event.target.value })} required /></label>
      <div><button type="submit">Aplicar link</button>{editor.isActive('link') && <button type="button" onClick={() => { editor.chain().focus().setTextSelection({ from: linkPopover.from, to: linkPopover.to }).unsetLink().run(); setLinkPopover(null) }}>Remover link</button>}<button type="button" onClick={() => setLinkPopover(null)}>Cancelar</button></div>
    </form>, globalThis.document.body)}
    <BottomSheet open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} labelledBy="tiptap-mobile-menu-title" panelClassName="md:max-w-xl"><div className="max-h-[min(70dvh,36rem)] overflow-y-auto p-4"><h2 id="tiptap-mobile-menu-title" className="mb-3 font-heading text-lg font-bold">Inserir bloco</h2>{commands.map((command) => { const Icon = command.icon; return <button key={command.name} type="button" onClick={() => insertCommand(command)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Icon size={17} /><span><span className="block text-sm font-semibold">{command.name}</span><span className="text-xs text-muted">{command.description}</span></span></button> })}<button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Fechar inserção de blocos" className="sr-only"><X /></button></div></BottomSheet>
    <BottomSheet open={mobileToolsOpen} onClose={() => setMobileToolsOpen(false)} labelledBy="tiptap-mobile-tools-title" panelClassName="md:max-w-xl"><div className="max-h-[min(70dvh,36rem)] overflow-y-auto p-4"><h2 id="tiptap-mobile-tools-title" className="mb-3 font-heading text-lg font-bold">Mais ferramentas</h2>{[
      { label: 'Sublinhado', icon: UnderlineIcon, action: () => editor.chain().focus().toggleUnderline().run() },
      { label: 'Tachado', icon: Strikethrough, action: () => editor.chain().focus().toggleStrike().run() },
      { label: 'Código inline', icon: Code2, action: () => editor.chain().focus().toggleCode().run() },
      { label: 'Inserir link', icon: LinkIcon, action: () => { const current = editor.state.selection; setLinkPopover({ anchor: editor.view.dom, from: current.from, to: current.to, text: editor.state.doc.textBetween(current.from, current.to), href: '' }) } },
      { label: 'Parágrafo', icon: Pilcrow, action: () => editor.chain().focus().setParagraph().run() },
      { label: 'Título 1', icon: Heading1, action: () => editor.chain().focus().toggleHeading({ level: 1 }).run() },
      { label: 'Título 2', icon: Heading2, action: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
      { label: 'Título 3', icon: Heading3, action: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
      { label: 'Lista com marcadores', icon: List, action: () => editor.chain().focus().toggleBulletList().run() },
      { label: 'Lista numerada', icon: ListOrdered, action: () => editor.chain().focus().toggleOrderedList().run() },
      { label: 'Checklist', icon: CheckSquare, action: () => editor.chain().focus().toggleTaskList().run() },
      { label: 'Mover bloco para cima', icon: ArrowUp, action: () => operateBlock('up') },
      { label: 'Mover bloco para baixo', icon: ArrowDown, action: () => operateBlock('down') },
      { label: 'Excluir bloco', icon: Trash2, action: () => operateBlock('delete') },
    ].map(({ label, icon: Icon, action }) => <button key={label} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { action(); setMobileToolsOpen(false) }} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Icon size={17} aria-hidden="true" />{label}</button>)}</div></BottomSheet>
  </div>
}
