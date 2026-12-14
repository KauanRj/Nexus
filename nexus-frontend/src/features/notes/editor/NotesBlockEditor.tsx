import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FormattingToolbar, FormattingToolbarController, BasicTextStyleButton, BlockTypeSelect, SuggestionMenuController, useCreateBlockNote, type DefaultReactSuggestionItem, type SuggestionMenuProps } from '@blocknote/react'
import { BlockNoteView } from '@blocknote/ariakit'
import { insertOrUpdateBlockForSlashMenu } from '@blocknote/core'
import { pt as portugueseDictionary } from '@blocknote/core/locales'
import { SuggestionMenu as SuggestionMenuExtension } from '@blocknote/core/extensions'
import { ArrowDown, ArrowUp, Code2, Copy, Heading1, Heading2, Heading3, Info, List, ListOrdered, ListTodo, Minus, Pilcrow, Plus, Quote, Redo2, Trash2, Undo2 } from 'lucide-react'
import BottomSheet from '../../../shared/components/BottomSheet'
import { noteEditorSchema } from './noteEditorSchema'
import { fromBlockNoteDocument, toBlockNoteDocument, type EditorBlock } from './noteDocumentAdapter'
import { codeLanguageOptions } from './codeLanguageOptions'
import type { NoteDocument } from './noteDocumentSchema'
import '@blocknote/ariakit/style.css'
import './notesBlockEditor.css'

const commands = [
  { title: 'Texto', aliases: ['parágrafo', 'paragrafo', 'paragraph'], group: 'Texto', description: 'Parágrafo comum', icon: Pilcrow, block: { type: 'paragraph' } },
  { title: 'Título 1', aliases: ['h1', 'título', 'titulo'], group: 'Títulos', description: 'Título principal', icon: Heading1, block: { type: 'heading', props: { level: 1 } } },
  { title: 'Título 2', aliases: ['h2', 'subtítulo', 'subtitulo'], group: 'Títulos', description: 'Título secundário', icon: Heading2, block: { type: 'heading', props: { level: 2 } } },
  { title: 'Título 3', aliases: ['h3'], group: 'Títulos', description: 'Título de seção', icon: Heading3, block: { type: 'heading', props: { level: 3 } } },
  { title: 'Lista com marcadores', aliases: ['lista', 'marcadores', 'bullet'], group: 'Listas', description: 'Itens sem numeração', icon: List, block: { type: 'bulletListItem' } },
  { title: 'Lista numerada', aliases: ['numerada', 'números', 'numeros'], group: 'Listas', description: 'Itens em sequência', icon: ListOrdered, block: { type: 'numberedListItem' } },
  { title: 'Checklist', aliases: ['tarefa', 'caixa', 'check'], group: 'Listas', description: 'Itens que podem ser marcados', icon: ListTodo, block: { type: 'checkListItem' } },
  { title: 'Código', aliases: ['código', 'codigo', 'code'], group: 'Blocos', description: 'Trecho de código literal', icon: Code2, block: { type: 'codeBlock' } },
  { title: 'Citação', aliases: ['citação', 'citacao', 'quote'], group: 'Blocos', description: 'Citação em destaque', icon: Quote, block: { type: 'quote' } },
  { title: 'Aviso', aliases: ['callout', 'destaque', 'aviso'], group: 'Blocos', description: 'Nota destacada', icon: Info, block: { type: 'callout' } },
  { title: 'Divisor', aliases: ['linha', 'separador', 'divider'], group: 'Blocos', description: 'Separador visual', icon: Minus, block: { type: 'divider' } },
] as const

function PortugueseCommandsMenu({ items, selectedIndex, onItemClick }: SuggestionMenuProps<DefaultReactSuggestionItem>) {
  if (items.length === 0) return <div className="notes-command-empty" role="status">Nenhum comando encontrado</div>
  return <div className="notes-command-menu" role="listbox" aria-label="Comandos de bloco">
    {items.map((item, index) => {
      const command = commands.find((candidate) => candidate.title === item.title)
      const Icon = command?.icon ?? Pilcrow
      return <button key={`${item.group}-${item.title}`} id={`bn-suggestion-menu-item-${index}`} type="button" role="option" aria-selected={selectedIndex === index} className="notes-command-item" onMouseDown={(event) => event.preventDefault()} onClick={() => onItemClick ? onItemClick(item) : item.onItemClick()}>
      <Icon size={17} aria-hidden="true" className="shrink-0 text-accent" /><span className="min-w-0"><span className="notes-command-title">{item.title}</span><span className="notes-command-description">{command?.description ?? item.subtext}</span></span>
    </button>
    })}
  </div>
}

export function NotesBlockEditor({ document, onChange }: { document: NoteDocument; onChange: (document: NoteDocument) => void }) {
  const initialContent = useMemo(() => toBlockNoteDocument(document), [document])
  const editor = useCreateBlockNote({ schema: noteEditorSchema, initialContent: initialContent as never, dictionary: { ...portugueseDictionary, placeholders: { ...portugueseDictionary.placeholders, default: 'Digite um texto ou pressione / para inserir um bloco...' } }, domAttributes: { editor: { 'aria-label': 'Conteúdo da anotação demonstrativa' } } })
  const editorRoot = useRef<HTMLDivElement>(null)
  const [selectedBlockType, setSelectedBlockType] = useState<string>(() => editor.getTextCursorPosition().block.type)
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
  const updateSelectedBlock = useCallback(() => setSelectedBlockType(editor.getTextCursorPosition().block.type), [editor])
  const currentBlock = editor.getTextCursorPosition().block as unknown as EditorBlock
  const selectedIsCodeBlock = currentBlock.type === 'codeBlock'
  const selectedCodeLanguage = typeof currentBlock.props?.language === 'string' ? currentBlock.props.language : 'text'

  return <div ref={editorRoot} className="notes-block-editor" aria-label="Editor de documento demonstrativo">
    <div className="notes-editor-tools" role="toolbar" aria-label="Ferramentas do editor">
      <span className="notes-editor-tools-label">{selectedBlockType === 'codeBlock' ? 'Bloco de código' : 'Bloco selecionado'}</span>
      {selectedIsCodeBlock && <label className="notes-editor-language-label">Linguagem <select aria-label="Linguagem do código" value={selectedCodeLanguage} onChange={(event) => editor.updateBlock(currentBlock.id, { props: { language: event.target.value } } as never)}>{!codeLanguageOptions.some(({ value }) => value === selectedCodeLanguage) && <option value={selectedCodeLanguage}>{selectedCodeLanguage}</option>}{codeLanguageOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select></label>}
      <div className="notes-editor-tool-group" role="group" aria-label="Ações do bloco selecionado">
        <button type="button" aria-label="Desfazer" title="Desfazer" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.undo()}><Undo2 size={17} aria-hidden="true" /></button>
        <button type="button" aria-label="Refazer" title="Refazer" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.redo()}><Redo2 size={17} aria-hidden="true" /></button>
        <span className="notes-editor-tool-separator" aria-hidden="true" />
        <button type="button" aria-label="Mover bloco para cima" title="Mover bloco para cima" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.moveBlocksUp(editor.getTextCursorPosition().block.id)}><ArrowUp size={17} aria-hidden="true" /></button>
        <button type="button" aria-label="Mover bloco para baixo" title="Mover bloco para baixo" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.moveBlocksDown(editor.getTextCursorPosition().block.id)}><ArrowDown size={17} aria-hidden="true" /></button>
        <button type="button" aria-label="Excluir bloco selecionado" title="Excluir bloco selecionado" onMouseDown={(event) => event.preventDefault()} onClick={() => editor.removeBlocks([editor.getTextCursorPosition().block.id])}><Trash2 size={17} aria-hidden="true" /></button>
        <button type="button" aria-label="Inserir bloco" title="Inserir bloco" onMouseDown={(event) => event.preventDefault()} onClick={openBlockMenu}><Plus size={17} aria-hidden="true" /><span className="notes-editor-insert-label">Inserir bloco</span></button>
        <button type="button" disabled={!selectedIsCodeBlock} aria-label="Copiar código do bloco selecionado" title="Copiar código do bloco selecionado" onMouseDown={(event) => event.preventDefault()} onClick={() => {
          if (currentBlock.type !== 'codeBlock' || typeof currentBlock.content !== 'string') { setFeedback('Posicione o cursor em um bloco de código para copiar.'); return }
          void navigator.clipboard.writeText(currentBlock.content).then(() => setFeedback('Código copiado.')).catch(() => setFeedback('A área de transferência não está disponível neste navegador.'))
        }}><Copy size={17} aria-hidden="true" /><span className="notes-editor-copy-label">Copiar código</span></button>
      </div>
      <span role="status" aria-live="polite" className="notes-editor-feedback">{feedback}</span>
    </div>
    <BlockNoteView editor={editor} theme="dark" onChange={publishChange} onSelectionChange={updateSelectedBlock} slashMenu={false} formattingToolbar={false} linkToolbar={false} sideMenu={false} filePanel={false} tableHandles={false} emojiPicker={false} comments={false}>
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
