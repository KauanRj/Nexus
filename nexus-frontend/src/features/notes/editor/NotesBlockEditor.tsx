import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FormattingToolbar, FormattingToolbarController, BasicTextStyleButton, BlockTypeSelect, SuggestionMenuController, useCreateBlockNote, type DefaultReactSuggestionItem, type SuggestionMenuProps } from '@blocknote/react'
import { BlockNoteView } from '@blocknote/ariakit'
import { insertOrUpdateBlockForSlashMenu } from '@blocknote/core'
import { SuggestionMenu as SuggestionMenuExtension } from '@blocknote/core/extensions'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import BottomSheet from '../../../shared/components/BottomSheet'
import { noteEditorSchema } from './noteEditorSchema'
import { fromBlockNoteDocument, toBlockNoteDocument, type EditorBlock } from './noteDocumentAdapter'
import type { NoteDocument } from './noteDocumentSchema'
import './notesBlockEditor.css'
import '@blocknote/ariakit/style.css'

const commands = [
  { title: 'Texto', aliases: ['parágrafo', 'paragrafo', 'paragraph'], group: 'Texto', block: { type: 'paragraph' } },
  { title: 'Título 1', aliases: ['h1', 'título', 'titulo'], group: 'Títulos', block: { type: 'heading', props: { level: 1 } } },
  { title: 'Título 2', aliases: ['h2', 'subtítulo', 'subtitulo'], group: 'Títulos', block: { type: 'heading', props: { level: 2 } } },
  { title: 'Título 3', aliases: ['h3'], group: 'Títulos', block: { type: 'heading', props: { level: 3 } } },
  { title: 'Lista com marcadores', aliases: ['lista', 'marcadores', 'bullet'], group: 'Listas', block: { type: 'bulletListItem' } },
  { title: 'Lista numerada', aliases: ['numerada', 'números', 'numeros'], group: 'Listas', block: { type: 'numberedListItem' } },
  { title: 'Checklist', aliases: ['tarefa', 'caixa', 'check'], group: 'Listas', block: { type: 'checkListItem' } },
  { title: 'Código', aliases: ['código', 'codigo', 'code'], group: 'Blocos', block: { type: 'codeBlock' } },
  { title: 'Citação', aliases: ['citação', 'citacao', 'quote'], group: 'Blocos', block: { type: 'quote' } },
  { title: 'Aviso', aliases: ['callout', 'destaque', 'aviso'], group: 'Blocos', block: { type: 'callout' } },
  { title: 'Divisor', aliases: ['linha', 'separador', 'divider'], group: 'Blocos', block: { type: 'divider' } },
] as const

function PortugueseCommandsMenu({ items, selectedIndex, onItemClick }: SuggestionMenuProps<DefaultReactSuggestionItem>) {
  if (items.length === 0) return <div className="notes-command-empty" role="status">Nenhum comando encontrado</div>
  return <div className="notes-command-menu" role="listbox" aria-label="Comandos de bloco">
    {items.map((item, index) => <button key={`${item.group}-${item.title}`} id={`bn-suggestion-menu-item-${index}`} type="button" role="option" aria-selected={selectedIndex === index} className="notes-command-item" onMouseDown={(event) => event.preventDefault()} onClick={() => onItemClick ? onItemClick(item) : item.onItemClick()}>
      <span className="notes-command-title">{item.title}</span><span className="notes-command-description">{item.subtext}</span>
    </button>)}
  </div>
}

export function NotesBlockEditor({ document, onChange }: { document: NoteDocument; onChange: (document: NoteDocument) => void }) {
  const initialContent = useMemo(() => toBlockNoteDocument(document), [document])
  const editor = useCreateBlockNote({ schema: noteEditorSchema, initialContent: initialContent as never, domAttributes: { editor: { 'aria-label': 'Conteúdo da anotação demonstrativa' } } })
  const editorRoot = useRef<HTMLDivElement>(null)
  const insertBlockButtonRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const contentEditable = editorRoot.current?.querySelector<HTMLElement>('[contenteditable="true"]')
    if (!contentEditable) return
    const syncSuggestionSemantics = () => {
      const expanded = contentEditable.getAttribute('aria-expanded') === 'true'
      contentEditable.setAttribute('role', expanded ? 'combobox' : 'textbox')
      if (!expanded) contentEditable.removeAttribute('aria-expanded')
    }
    syncSuggestionSemantics()
    const observer = new MutationObserver(syncSuggestionSemantics)
    observer.observe(contentEditable, { attributes: true, attributeFilter: ['aria-expanded'] })
    return () => observer.disconnect()
  }, [editor])
  const slashItems = useCallback(async (query: string) => {
    const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
    const normalized = normalize(query.trim())
    return commands.filter((item) => !normalized || normalize([item.title, ...item.aliases].join(' ')).includes(normalized)).map((item) => ({
      title: item.title, aliases: [...item.aliases], group: item.group,
      subtext: `Inserir ${item.title.toLocaleLowerCase('pt-BR')}`,
      onItemClick: () => insertOrUpdateBlockForSlashMenu(editor, item.block as never),
    })) as unknown as DefaultReactSuggestionItem[]
  }, [editor])
  const [feedback, setFeedback] = useState('Rascunho de protótipo — não salvo na conta nem nas notas locais.')
  const [mobileCommandsOpen, setMobileCommandsOpen] = useState(false)
  const closeMobileCommands = useCallback(() => setMobileCommandsOpen(false), [])
  const publishChange = useCallback(() => {
    try {
      onChange(fromBlockNoteDocument(editor.document as unknown as EditorBlock[]))
      setFeedback('Rascunho de protótipo — não salvo na conta nem nas notas locais.')
    } catch (error) {
      setFeedback(error instanceof Error ? `Conteúdo não representável pelo contrato atual: ${error.message}` : 'Conteúdo não representável pelo contrato atual.')
    }
  }, [editor, onChange])
  const openBlockMenu = useCallback(() => {
    if (window.matchMedia('(max-width: 767px)').matches) {
      setMobileCommandsOpen(true)
      return
    }
    editor.focus()
    requestAnimationFrame(() => editor.getExtension(SuggestionMenuExtension)?.openSuggestionMenu('/'))
  }, [editor])
  const insertMobileCommand = useCallback((block: (typeof commands)[number]['block']) => {
    const cursor = editor.getTextCursorPosition()
    editor.insertBlocks([block as never], cursor.block.id, 'after')
    closeMobileCommands()
  }, [closeMobileCommands, editor])

  return <div ref={editorRoot} className="notes-block-editor" aria-label="Editor de documento demonstrativo">
    <BlockNoteView editor={editor} theme="dark" onChange={publishChange} slashMenu={false} formattingToolbar={false} linkToolbar={false} sideMenu={false} filePanel={false} tableHandles={false} emojiPicker={false} comments={false}>
      <FormattingToolbarController formattingToolbar={() => <FormattingToolbar>
        <BlockTypeSelect key="block-type" />
        <BasicTextStyleButton key="bold" basicTextStyle="bold" />
        <BasicTextStyleButton key="italic" basicTextStyle="italic" />
        <BasicTextStyleButton key="underline" basicTextStyle="underline" />
        <BasicTextStyleButton key="strike" basicTextStyle="strike" />
        <BasicTextStyleButton key="code" basicTextStyle="code" />
        <button key="link" type="button" aria-label="Inserir link" title="Inserir link" onMouseDown={(event) => event.preventDefault()} onClick={() => {
          const href = window.prompt('Endereço do link (http, https, mailto ou caminho relativo):')
          if (!href) return
          if (href.startsWith('//') || !['http:', 'https:', 'mailto:'].includes(new URL(href, window.location.origin).protocol)) { setFeedback('Esse endereço não é permitido pelo contrato de Anotações.'); return }
          editor.createLink(href)
        }}>Link</button>
      </FormattingToolbar>} />
      <SuggestionMenuController triggerCharacter="/" getItems={slashItems} suggestionMenuComponent={PortugueseCommandsMenu} />
    </BlockNoteView>
    <div className="notes-editor-utilities">
      <span role="status" aria-live="polite">{feedback}</span>
      <button ref={insertBlockButtonRef} type="button" onMouseDown={(event) => event.preventDefault()} onClick={openBlockMenu}><Plus size={15} aria-hidden="true" />Inserir bloco</button>
      <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.moveBlocksUp(editor.getTextCursorPosition().block.id)}><ArrowUp size={15} aria-hidden="true" />Mover acima</button>
      <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.moveBlocksDown(editor.getTextCursorPosition().block.id)}><ArrowDown size={15} aria-hidden="true" />Mover abaixo</button>
      <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.removeBlocks([editor.getTextCursorPosition().block.id])}><Trash2 size={15} aria-hidden="true" />Excluir bloco</button>
      <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => {
        const selected = editor.getTextCursorPosition().block as unknown as EditorBlock
        if (selected.type !== 'codeBlock' || typeof selected.content !== 'string') { setFeedback('Posicione o cursor em um bloco de código para copiar.'); return }
        void navigator.clipboard.writeText(selected.content).then(() => setFeedback('Código copiado.')).catch(() => setFeedback('A área de transferência não está disponível neste navegador.'))
      }}>Copiar código selecionado</button>
    </div>
    <BottomSheet open={mobileCommandsOpen} onClose={closeMobileCommands} onCloseComplete={() => editor.focus()} labelledBy="notes-mobile-block-commands-title" panelClassName="notes-mobile-command-sheet md:max-w-xl">
        <div className="min-h-0 overflow-y-auto p-4">
          <h2 id="notes-mobile-block-commands-title" className="mb-3 font-heading text-lg font-bold">Inserir bloco</h2>
          <ul className="space-y-1" aria-label="Tipos de bloco">
            {commands.map((item, index) => <li key={item.title}><button autoFocus={index === 0} type="button" onClick={() => insertMobileCommand(item.block)} className="flex min-h-11 w-full flex-col items-start justify-center rounded-lg px-3 text-left hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span className="text-sm font-semibold text-foreground">{item.title}</span><span className="text-xs text-muted">Inserir {item.title.toLocaleLowerCase('pt-BR')}</span></button></li>)}
          </ul>
        </div>
    </BottomSheet>
  </div>
}
