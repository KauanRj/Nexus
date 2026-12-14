import { Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Archive, ArrowDownWideNarrow, ArrowLeft, BookOpen, Check,
  Code2, Ellipsis, FileText, Folder, FolderOpen,
  Hash, ListFilter, PanelLeft, PanelLeftClose, PanelLeftOpen, PanelRightClose,
  PanelRightOpen, Pin, Plus, Search, Settings2, Sparkles, Star,
  StickyNote, Tags, X,
} from 'lucide-react'
import BottomSheet from '../../../shared/components/BottomSheet'
import { useNoteStore } from '../stores/noteStore'
import type { Note } from '../schemas/noteSchemas'
import { getPrototypeDocument } from '../editor/prototypeDocument'
import { noteDocumentSchema } from '../editor/noteDocumentSchema'
const editorBuild = import.meta.env.VITE_NOTES_POC_EDITOR
const showBlockNoteDemo = editorBuild !== 'tiptap'
const showTiptapDemo = editorBuild !== 'blocknote'
const NotesBlockEditor = lazy(() => editorBuild === 'tiptap' ? Promise.reject(new Error('BlockNote desativado nesta baseline isolada.')) : import('../editor/NotesBlockEditor').then((module) => ({ default: module.NotesBlockEditor })))
const NotesTiptapEditor = lazy(() => editorBuild === 'blocknote' ? Promise.reject(new Error('Tiptap desativado nesta baseline isolada.')) : import('../editor/NotesTiptapEditor').then((module) => ({ default: module.NotesTiptapEditor })))


type CollectionView = 'all' | 'recent' | 'favorites' | 'pinned' | 'folders' | 'tags' | 'archive' | 'trash'

const unavailableMessage = 'Esta ação depende da integração da API, prevista na etapa AN.8.'

function readableDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Data indisponível' : new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

function noteDisplayTitle() {
  return 'Sem título'
}

export default function NotesPage() {
  const notes = useNoteStore((state) => state.notes)
  const location = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [order, setOrder] = useState<'recent' | 'oldest'>('recent')
  const [leftCollapsed, setLeftCollapsed] = useState(false)
  const [listCollapsed, setListCollapsed] = useState(false)
  const [focusMode, setFocusMode] = useState(false)
  const [organizationOpen, setOrganizationOpen] = useState(false)
  const [actionsOpen, setActionsOpen] = useState(false)
  const [prototypeDocument, setPrototypeDocument] = useState(getPrototypeDocument)
  const [prototypeDirty, setPrototypeDirty] = useState(false)
  const noteButtons = useRef(new Map<string, HTMLButtonElement>())
  const editorHeading = useRef<HTMLHeadingElement>(null)
  const listCollapseButton = useRef<HTMLButtonElement>(null)
  const listReopenButton = useRef<HTMLButtonElement>(null)
  const prototypeButton = useRef<HTMLButtonElement>(null)
  const previousListCollapsed = useRef(listCollapsed)
  const previousNoteId = useRef<string | null>(null)

  useEffect(() => {
    if (!['/notes/prototype', '/notes/prototype-tiptap'].includes(location.pathname) || !prototypeDirty) return
    const warnBeforeLeave = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warnBeforeLeave)
    return () => window.removeEventListener('beforeunload', warnBeforeLeave)
  }, [location.pathname, prototypeDirty])

  function openPrototype(editor: 'blocknote' | 'tiptap') {
    if (!prototypeDirty) setPrototypeDocument(getPrototypeDocument())
    navigate(editor === 'tiptap' ? '/notes/prototype-tiptap' : '/notes/prototype')
  }

  function closePrototype() {
    if (prototypeDirty && !window.confirm('Descartar as alterações do protótipo temporário? Elas não foram salvas em uma anotação.')) return
    setPrototypeDocument(noteDocumentSchema.parse({ blocks: [] }))
    setPrototypeDirty(false)
    navigate('/notes')
  }

  const segments = location.pathname.replace(/^\/notes\/?/, '').split('/').filter(Boolean)
  const routeView = segments[0] as CollectionView | undefined
  const view: CollectionView = routeView && ['folders', 'tags', 'archive', 'trash', 'favorites', 'pinned', 'recent'].includes(routeView) ? routeView : 'all'
  const noteId = view === 'all' && segments.length === 1 ? decodeURIComponent(segments[0] ?? '') : undefined
  const prototypeOpen = noteId === 'prototype' || noteId === 'prototype-tiptap'
  const tiptapOpen = noteId === 'prototype-tiptap'
  const useTiptapPrototype = editorBuild ? editorBuild === 'tiptap' : tiptapOpen
  const selectedNote = notes.find((note) => note.id === noteId)
  const isEditorRoute = Boolean(noteId)
  const isMobileOnlyScreen = view === 'folders' || view === 'tags' || view === 'archive' || view === 'trash'

  useEffect(() => {
    if (isEditorRoute) {
      previousNoteId.current = noteId ?? null
      requestAnimationFrame(() => editorHeading.current?.focus())
    } else if (previousNoteId.current) {
      const previousId = previousNoteId.current
      previousNoteId.current = null
      requestAnimationFrame(() => (previousId.startsWith('prototype') ? prototypeButton.current : noteButtons.current.get(previousId))?.focus())
    }
  }, [isEditorRoute, noteId])

  useLayoutEffect(() => {
    if (previousListCollapsed.current === listCollapsed) return
    previousListCollapsed.current = listCollapsed
    if (listCollapsed) listReopenButton.current?.focus()
    else listCollapseButton.current?.focus()
  }, [listCollapsed])

  const sortedNotes = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('pt-BR')
    return [...notes]
      .filter((note) => !normalized || note.content.toLocaleLowerCase('pt-BR').includes(normalized))
      .sort((a, b) => {
        const left = new Date(a.updatedAt ?? a.createdAt).getTime()
        const right = new Date(b.updatedAt ?? b.createdAt).getTime()
        return order === 'recent' ? right - left : left - right
      })
  }, [notes, order, query])

  function goToView(next: CollectionView) {
    navigate(next === 'all' ? '/notes' : `/notes/${next}`)
  }

  const orgPanel = (helpId: string) => (
    <aside aria-label="Organização das anotações" className="flex min-h-0 flex-col border-r border-border bg-surface/60">
      <div className="flex flex-col gap-2 border-b border-border px-4 py-3">
        <Link to="/notes" className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label="Anotações, todas as notas">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><StickyNote size={18} /></span>
          <span className="truncate font-heading text-base font-bold">Anotações</span>
        </Link>
        <button type="button" disabled aria-describedby={helpId} title={unavailableMessage} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-muted opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed">
          <Plus size={17} aria-hidden="true" />Nova anotação
        </button>
      </div>
      <p id={helpId} className="sr-only">A criação ainda não está disponível.</p>

      <nav aria-label="Coleções de anotações" className="notes-scroll-area min-h-0 flex-1 overflow-y-auto p-3">
        <p className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-subtle">Biblioteca</p>
        <div className="space-y-1">
          <CollectionButton active={view === 'all'} icon={FileText} label="Todas as notas" onClick={() => goToView('all')} />
          <CollectionButton active={view === 'recent'} icon={Sparkles} label="Recentes" onClick={() => goToView('recent')} />
          <CollectionButton active={view === 'favorites'} icon={Star} label="Favoritas" onClick={() => goToView('favorites')} disabled />
          <CollectionButton active={view === 'pinned'} icon={Pin} label="Fixadas" onClick={() => goToView('pinned')} disabled />
        </div>
        <div className="mt-6 flex items-center justify-between px-3 pb-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-subtle">Organizar</p>
          <button type="button" onClick={() => goToView('folders')} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label="Abrir pastas"><Settings2 size={15} /></button>
        </div>
        <div className="space-y-1">
          <CollectionButton active={view === 'folders'} icon={Folder} label="Pastas" onClick={() => goToView('folders')} />
          <CollectionButton active={view === 'tags'} icon={Tags} label="Tags" onClick={() => goToView('tags')} />
        </div>
        <div className="mt-6 space-y-1">
          <CollectionButton active={view === 'archive'} icon={Archive} label="Arquivadas" onClick={() => goToView('archive')} />
          <CollectionButton active={view === 'trash'} icon={X} label="Lixeira" onClick={() => goToView('trash')} />
        </div>
      </nav>
    </aside>
  )

  const selectedCollectionTitle = view === 'recent' ? 'Recentes' : view === 'favorites' ? 'Favoritas' : view === 'pinned' ? 'Fixadas' : 'Todas as notas'

  const listPanel = (
    <section aria-label="Lista de anotações" className="flex h-full min-h-0 min-w-0 flex-col border-r border-border bg-background">
      <div className="sticky top-0 z-10 space-y-3 border-b border-border bg-background p-3 md:p-4">
        <div className="flex min-h-11 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" onClick={() => setOrganizationOpen(true)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary xl:hidden" aria-label="Abrir organização"><PanelLeft size={18} /></button>
            <h2 className="truncate font-heading text-lg font-bold">{selectedCollectionTitle}</h2>
          </div>
          <div className="hidden items-center gap-1 xl:flex">
            <button type="button" onClick={() => setLeftCollapsed((value) => !value)} aria-label={leftCollapsed ? 'Expandir organização' : 'Recolher organização'} aria-expanded={!leftCollapsed} title={leftCollapsed ? 'Expandir organização' : 'Recolher organização'} className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{leftCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}</button>
            <button ref={listCollapseButton} type="button" onClick={() => setListCollapsed((value) => !value)} aria-label={listCollapsed ? 'Expandir lista' : 'Recolher lista'} aria-expanded={!listCollapsed} title={listCollapsed ? 'Expandir lista' : 'Recolher lista'} className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{listCollapsed ? <PanelRightOpen size={17} /> : <PanelRightClose size={17} />}</button>
          </div>
        </div>
        <label className="flex h-11 items-center gap-2 rounded-xl border border-control bg-surface px-3 focus-within:ring-2 focus-within:ring-primary">
          <Search size={16} className="shrink-0 text-muted" aria-hidden="true" />
          <span className="sr-only">Pesquisar anotações locais</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar nesta biblioteca" className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Limpar pesquisa" className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><X size={15} /></button>}
        </label>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 md:hidden" aria-label="Atalhos de coleções">
            <button type="button" aria-pressed={view === 'all'} onClick={() => goToView('all')} className={`min-h-10 shrink-0 rounded-lg px-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${view === 'all' ? 'bg-primary/10 text-accent' : 'text-muted hover:bg-surface-hover'}`}>Todas</button>
            <button type="button" disabled title="Ainda não há metadados de favoritas nas notas locais." className="min-h-10 shrink-0 rounded-lg px-2 text-xs font-semibold text-muted opacity-50 disabled:cursor-not-allowed">Favoritas</button>
            <button type="button" disabled title="Ainda não há metadados de fixação nas notas locais." className="min-h-10 shrink-0 rounded-lg px-2 text-xs font-semibold text-muted opacity-50 disabled:cursor-not-allowed">Fixadas</button>
          </div>
          <label className="flex h-10 shrink-0 items-center gap-1 rounded-lg px-2 text-xs text-muted hover:bg-surface-hover">
            <ArrowDownWideNarrow size={15} aria-hidden="true" />
            <span className="sr-only">Ordenar anotações</span>
            <select aria-label="Ordenar anotações" value={order} onChange={(event) => setOrder(event.target.value as 'recent' | 'oldest')} className="max-w-24 bg-transparent text-xs text-muted outline-none">
              <option value="recent">Recentes</option><option value="oldest">Antigas</option>
            </select>
          </label>
        </div>
        <div className="grid gap-2">
          {showBlockNoteDemo && <button ref={prototypeButton} type="button" onClick={() => openPrototype('blocknote')} className="flex min-h-12 items-center gap-3 rounded-lg border border-border bg-surface px-3 text-left hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Sparkles size={17} aria-hidden="true" className="shrink-0 text-accent" /><span className="min-w-0"><span className="block text-sm font-semibold">Experimentar BlockNote</span><span className="block text-xs font-normal text-muted">Demonstração temporária, sem salvar</span></span></button>}
          {showTiptapDemo && <button type="button" onClick={() => openPrototype('tiptap')} className="flex min-h-12 items-center gap-3 rounded-lg border border-border bg-surface px-3 text-left hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Code2 size={17} aria-hidden="true" className="shrink-0 text-accent" /><span className="min-w-0"><span className="block text-sm font-semibold">Experimentar Tiptap</span><span className="block text-xs font-normal text-muted">Demonstração temporária, sem salvar</span></span></button>}
        </div>
      </div>
      <div role="region" aria-label="Resultados das anotações" tabIndex={0} className="notes-scroll-area min-h-0 flex-1 overflow-y-auto p-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
        {view === 'favorites' || view === 'pinned' ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center"><Star size={21} className="mb-3 text-muted" /><h3 className="font-semibold text-foreground">Coleção indisponível</h3><p className="mt-2 max-w-xs text-sm leading-5 text-muted">As anotações locais ainda não armazenam estados de favoritas ou fixadas. Nenhum registro foi presumido.</p></div>
        ) : notes.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center" data-testid="notes-empty">
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface text-muted"><BookOpen size={21} /></span>
            <h3 className="font-semibold text-foreground">Sua biblioteca está vazia</h3>
            <p className="mt-2 max-w-xs text-sm leading-5 text-muted">As anotações salvas neste dispositivo aparecerão aqui. A criação remota será conectada em uma etapa futura.</p>
          </div>
        ) : sortedNotes.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center px-5 text-center"><Search size={20} className="mb-3 text-muted" /><h3 className="font-semibold">Nenhum resultado</h3><p className="mt-1 text-sm text-muted">Tente outro termo de pesquisa.</p></div>
        ) : (
          <ul className="space-y-2">
            {sortedNotes.map((note) => <NoteCard key={note.id} note={note} selected={note.id === selectedNote?.id} onClick={() => navigate(`/notes/${encodeURIComponent(note.id)}`)} register={(element) => { if (element) noteButtons.current.set(note.id, element); else noteButtons.current.delete(note.id) }} />)}
          </ul>
        )}
      </div>
      <div className="border-t border-border px-4 py-2 text-[11px] text-muted">{notes.length} {notes.length === 1 ? 'anotação neste dispositivo' : 'anotações neste dispositivo'}</div>
    </section>
  )

  const editorPanel = (
    <section aria-label="Área da anotação" className={`relative flex h-full min-h-0 min-w-0 flex-col bg-background ${focusMode ? 'xl:col-span-3' : ''}`}>
      {prototypeOpen ? <>
        <div className="flex min-h-[68px] flex-col items-stretch justify-center gap-2 border-b border-border px-4 py-2 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0"><h2 ref={editorHeading} tabIndex={-1} className="font-heading text-lg font-bold outline-none focus-visible:ring-2 focus-visible:ring-primary">Demonstração {useTiptapPrototype ? 'Tiptap' : 'BlockNote'}</h2><p className="text-xs text-muted">Mesmo conteúdo sintético; nenhuma nota real é alterada.</p></div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => setFocusMode((value) => !value)} aria-pressed={focusMode} className="hidden min-h-11 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:flex"><PanelLeft size={16} />{focusMode ? 'Sair do foco' : 'Concentrar'}</button>
            <button type="button" onClick={closePrototype} className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm text-foreground hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><X size={16} />Encerrar demonstração</button>
          </div>
        </div>
        <div className="notes-scroll-area min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
          <Suspense fallback={<div role="status" className="p-6 text-sm text-muted">Carregando editor…</div>}>
            {useTiptapPrototype
              ? <NotesTiptapEditor document={prototypeDocument} onChange={(next) => { const safe = noteDocumentSchema.parse(next); setPrototypeDocument(safe); setPrototypeDirty(true) }} />
              : <NotesBlockEditor document={prototypeDocument} onChange={(next) => { const safe = noteDocumentSchema.parse(next); setPrototypeDocument(safe); setPrototypeDirty(true) }} />}
          </Suspense>
        </div>
      </> : selectedNote ? <>
        <div className="flex min-h-[68px] items-center justify-between gap-3 border-b border-border px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" onClick={() => navigate('/notes')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden" aria-label="Voltar à lista de anotações"><ArrowLeft size={18} /></button>
            <div className="min-w-0"><h2 ref={editorHeading} tabIndex={-1} className="truncate font-heading text-lg font-bold outline-none focus-visible:ring-2 focus-visible:ring-primary" title={noteDisplayTitle()}>Sem título</h2></div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" disabled title={unavailableMessage} aria-label="Favoritar indisponível nesta etapa" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted opacity-50 disabled:cursor-not-allowed"><Star size={18} /></button>
            <details className="relative hidden md:block">
              <summary aria-label="Abrir opções da anotação" className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Ellipsis size={20} /></summary>
              <div role="group" aria-label="Opções indisponíveis nesta etapa" className="absolute right-0 top-full z-30 mt-1 w-52 rounded-xl border border-border bg-surface p-2 shadow-xl">
                {['Fixar', 'Mover para pasta', 'Gerenciar tags', 'Duplicar', 'Arquivar', 'Mover para lixeira'].map((action) => <button key={action} type="button" disabled title={unavailableMessage} className="flex min-h-10 w-full items-center rounded-lg px-3 text-left text-xs text-muted opacity-55 disabled:cursor-not-allowed">{action}</button>)}
              </div>
            </details>
            <button type="button" onClick={() => setActionsOpen(true)} aria-label="Abrir ações da anotação" aria-haspopup="dialog" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden"><Ellipsis size={20} /></button>
            {listCollapsed && <button ref={listReopenButton} type="button" onClick={() => setListCollapsed(false)} className="hidden h-11 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary xl:flex"><PanelRightOpen size={16} />Mostrar lista</button>}
            <button type="button" onClick={() => setFocusMode((value) => !value)} aria-pressed={focusMode} className="hidden h-11 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:flex"><PanelLeft size={16} />{focusMode ? 'Sair do foco' : 'Concentrar'}</button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-2.5 text-xs text-muted sm:px-6">
          <time dateTime={selectedNote.updatedAt ?? selectedNote.createdAt}>{selectedNote.updatedAt ? 'Atualizada em' : 'Criada em'} {readableDate(selectedNote.updatedAt ?? selectedNote.createdAt)}</time>
          <span className="ml-auto inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5"><span className="h-1.5 w-1.5 rounded-full bg-muted" aria-hidden="true" />Somente leitura</span>
        </div>
        <div role="region" aria-label="Conteúdo da anotação" tabIndex={0} className="notes-scroll-area flex min-h-0 flex-1 flex-col overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
          <div className="sticky top-0 z-10 flex min-h-12 items-center gap-1 border-b border-border/70 bg-background/95 px-4 backdrop-blur-sm sm:px-8" aria-label="Ferramentas de formatação">
            {[['Parágrafo', FileText], ['Título', Hash], ['Lista', ListFilter], ['Código', Code2]].map(([label, Icon]) => {
              const ToolIcon = Icon as typeof FileText
              return <button key={label as string} type="button" disabled title="Edição indisponível nesta visualização." className="flex h-9 min-w-9 items-center gap-2 rounded-lg px-2 text-xs text-muted opacity-55 disabled:cursor-not-allowed"><ToolIcon size={15} /><span className="hidden sm:inline">{label as string}</span></button>
            })}
          </div>
          <div className="mx-auto w-full max-w-[760px] flex-1 px-5 py-6 sm:px-8 sm:py-8">
            <p className="whitespace-pre-wrap break-words text-[15px] leading-7 text-foreground">{selectedNote.content}</p>
          </div>
        </div>
      </> : (
      <div className="flex min-h-80 flex-1 flex-col items-center justify-center px-6 text-center" data-testid="notes-no-selection">
          {isEditorRoute && <button type="button" onClick={() => navigate('/notes')} className="mb-4 flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden"><ArrowLeft size={17} />Voltar à lista</button>}
          {(leftCollapsed || listCollapsed) && <div className="mb-4 hidden flex-wrap justify-center gap-2 xl:flex">
            {leftCollapsed && <button type="button" onClick={() => setLeftCollapsed(false)} className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-xs text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><PanelLeftOpen size={15} />Mostrar organização</button>}
            {listCollapsed && <button ref={listReopenButton} type="button" onClick={() => setListCollapsed(false)} className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-xs text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><PanelRightOpen size={15} />Mostrar lista</button>}
          </div>}
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface text-primary"><StickyNote size={24} /></span>
          <h2 className="mt-4 font-heading text-lg font-bold">Selecione uma anotação</h2>
          <p className="mt-2 max-w-sm text-sm leading-6 text-muted">Escolha uma nota local para visualizá-la em segurança ou experimente o editor com conteúdo sintético.</p>
        </div>
      )}
      <BottomSheet open={actionsOpen} onClose={() => setActionsOpen(false)} labelledBy="notes-actions-title" panelId="notes-actions-sheet" panelClassName="md:max-w-md">
        <div className="p-5">
          <h2 id="notes-actions-title" className="font-heading text-lg font-bold">Ações da anotação</h2>
          <p className="mt-1 text-sm text-muted">Indisponíveis para notas locais até a integração com a API.</p>
          <ul className="mt-4 space-y-1">
            {['Fixar', 'Mover para pasta', 'Gerenciar tags', 'Duplicar', 'Arquivar', 'Mover para lixeira'].map((action) => <li key={action}><button disabled title={unavailableMessage} className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm text-muted opacity-55 disabled:cursor-not-allowed">{action}</button></li>)}
          </ul>
        </div>
      </BottomSheet>
    </section>
  )

  const title = view === 'folders' ? 'Pastas' : view === 'tags' ? 'Tags' : view === 'archive' ? 'Arquivadas' : 'Lixeira'
  const Icon = view === 'folders' ? FolderOpen : view === 'tags' ? Tags : view === 'archive' ? Archive : X

  if (isMobileOnlyScreen) return <>
    <section className="h-full min-h-0 overflow-y-auto px-1 pb-[calc(1rem+env(safe-area-inset-bottom))] md:hidden" aria-labelledby="notes-mobile-screen-title">
      <div className="flex min-h-14 items-center gap-3 border-b border-border py-2"><button type="button" onClick={() => navigate('/notes')} aria-label="Voltar às anotações" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft size={18} /></button><Icon size={19} className="text-primary" /><h1 id="notes-mobile-screen-title" className="font-heading text-lg font-bold">{title}</h1></div>
      <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center"><Icon size={26} className="text-muted" /><h2 className="mt-4 font-semibold">{view === 'folders' || view === 'tags' ? `Nenhuma ${view === 'folders' ? 'pasta' : 'tag'} disponível` : `Nenhuma anotação ${view === 'archive' ? 'arquivada' : 'na lixeira'} disponível`}</h2><p className="mt-2 max-w-sm text-sm leading-6 text-muted">O formato das anotações locais não contém {view === 'folders' ? 'pastas' : view === 'tags' ? 'tags' : 'estados de arquivo ou lixeira'}. Esses dados não são simulados nesta interface.</p></div>
    </section>
    <div className="hidden min-h-[560px] overflow-hidden rounded-2xl border border-border md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      {orgPanel('notes-folder-sidebar-help')}
      <section aria-labelledby="notes-desktop-collection-title" className="flex flex-col items-center justify-center px-8 text-center">
        <Icon size={28} className="text-muted" /><h1 id="notes-desktop-collection-title" className="mt-4 font-heading text-xl font-bold">{title}</h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted">{view === 'folders' || view === 'tags' ? 'Pastas e tags estarão disponíveis quando a interface for conectada à API. As notas locais não possuem essa organização.' : 'As notas locais ainda não têm estados de arquivamento ou lixeira; por isso, esta tela não presume registros.'}</p>
        {(view === 'folders' || view === 'tags') && <button type="button" disabled title={unavailableMessage} className="mt-5 flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-background opacity-50 disabled:cursor-not-allowed"><Plus size={17} />{view === 'folders' ? 'Criar pasta' : 'Criar tag'}</button>}
      </section>
    </div>
  </>

  return (
    <section aria-labelledby="notes-page-title" className="h-full min-h-0 min-w-0">
      <h1 id="notes-page-title" className="sr-only">Anotações</h1>
      <div className={`grid h-full min-h-0 min-w-0 grid-rows-[minmax(0,1fr)] overflow-hidden bg-background ${focusMode ? 'md:grid-cols-1 xl:grid-cols-1' : 'md:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.2fr)]'} ${focusMode ? '' : leftCollapsed && listCollapsed ? 'xl:grid-cols-1' : leftCollapsed ? 'xl:grid-cols-[minmax(280px,320px)_minmax(0,1fr)]' : listCollapsed ? 'xl:grid-cols-[240px_minmax(0,1fr)]' : 'xl:grid-cols-[240px_minmax(280px,320px)_minmax(0,1fr)]'}`}>
        {!focusMode && <div className={`hidden min-h-0 xl:flex ${leftCollapsed ? 'xl:hidden' : ''}`}>{orgPanel('notes-sidebar-help')}</div>}
        {!focusMode && <div className={`min-h-0 min-w-0 ${listCollapsed ? 'hidden' : ''} ${isEditorRoute ? 'hidden md:block' : 'block'}`}>{listPanel}</div>}
        <div className={`${isEditorRoute ? 'block' : 'hidden md:block'} ${focusMode ? 'md:col-span-full xl:col-span-1' : ''} min-h-0 min-w-0`}>{editorPanel}</div>
      </div>
      <BottomSheet open={organizationOpen} onClose={() => setOrganizationOpen(false)} labelledBy="notes-organization-title" panelId="notes-organization-sheet" panelClassName="md:max-w-sm">
        <div className="h-[min(70dvh,36rem)]"><h2 id="notes-organization-title" className="sr-only">Organização das anotações</h2>{orgPanel('notes-sheet-help')}</div>
      </BottomSheet>
    </section>
  )
}

function CollectionButton({ active, icon: Icon, label, onClick, disabled = false }: { active: boolean; icon: typeof FileText; label: string; onClick: () => void; disabled?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} title={disabled ? 'Disponível após a integração da API de Anotações.' : undefined} aria-current={active ? 'page' : undefined} className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${active ? 'bg-primary/10 text-accent' : 'text-muted hover:bg-surface-hover hover:text-foreground'} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}><Icon size={17} aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{label}</span>{active && <Check size={15} aria-hidden="true" />}</button>
}

function NoteCard({ note, selected, onClick, register }: { note: Note; selected: boolean; onClick: () => void; register: (element: HTMLButtonElement | null) => void }) {
  const updatedAt = note.updatedAt ?? note.createdAt
  return <li><button ref={register} type="button" onClick={onClick} aria-current={selected ? 'page' : undefined} className={`flex min-h-11 w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${selected ? 'border-primary/60 bg-primary/5' : 'border-border bg-surface/70 hover:border-border-hover hover:bg-surface'}`}>
    <FileText size={16} aria-hidden="true" className={`mt-0.5 shrink-0 ${selected ? 'text-primary' : 'text-muted'}`} />
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-semibold text-foreground">{noteDisplayTitle()}</span>
      <span className="mt-1 block overflow-hidden text-ellipsis whitespace-pre-wrap text-xs leading-5 text-muted [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2]">{note.content}</span>
      <time className="mt-2 block text-[11px] text-subtle" dateTime={updatedAt}>{readableDate(updatedAt)}</time>
    </span>
  </button></li>
}
