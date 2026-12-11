import { memo, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  Clock3,
  Search,
  X,
} from 'lucide-react'
import { useAgendaStore } from '../../agenda/stores/agendaStore'
import { useDashboardCommandStore } from '../stores/dashboardCommandStore'
import { useHabitStore } from '../../habits/stores/habitStore'
import { useNoteStore } from '../../notes/stores/noteStore'
import { useProjectStore } from '../../projects/stores/projectStore'
import { useTaskStore } from '../../tasks/stores/taskStore'
import { useDashboardPreferencesStore } from '../stores/dashboardPreferencesStore'
import DataResultFeedback from '../../../shared/components/DataResultFeedback'
import GlobalSearchQuickActions from './GlobalSearchQuickActions'
import GlobalSearchResults from './GlobalSearchResults'
import { groupDashboardSearchResults, searchDashboardRecords } from '../search/dashboardSearch'
import type { DashboardSearchResult } from '../search/dashboardSearch'
import { dashboardQuickActions } from '../search/searchConfig'
import { navigateToSearchResult, runDashboardQuickAction } from '../search/searchNavigation'
import type { DataResult } from '../data/contracts'

interface GlobalSearchProps {
  open: boolean
  onClose: () => void
}

function GlobalSearchDialog({ onClose }: Pick<GlobalSearchProps, 'onClose'>) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const tasks = useTaskStore((state) => state.tasks)
  const habits = useHabitStore((state) => state.habits)
  const events = useAgendaStore((state) => state.events)
  const projects = useProjectStore((state) => state.projects)
  const notes = useNoteStore((state) => state.notes)
  const requestCreate = useDashboardCommandStore((state) => state.requestCreate)
  const showWidget = useDashboardPreferencesStore((state) => state.showWidget)
  const [navigationError, setNavigationError] = useState<DataResult | null>(null)

  const results = useMemo(() => searchDashboardRecords(query, { tasks, habits, events, projects, notes }), [events, habits, notes, projects, query, tasks])

  const selectableCount = query.trim() ? results.length : dashboardQuickActions.length
  const groupedResults = useMemo(() => groupDashboardSearchResults(results), [results])

  useEffect(() => {
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus())

    return () => {
      window.cancelAnimationFrame(frame)
      document.body.style.overflow = previousOverflow
      if (previousFocus.current?.isConnected) previousFocus.current.focus()
    }
  }, [])

  useEffect(() => {
    document.getElementById(`global-search-item-${activeIndex}`)?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  function chooseResult(result: DashboardSearchResult) {
    const navigated = navigateToSearchResult(result, { showWidget, closePalette })
    setNavigationError(navigated ? null : {
      ok: false,
      error: { code: 'unavailable', message: 'Não foi possível gravar os dados neste dispositivo.' },
    })
  }

  function chooseQuickAction(actionIndex: number) {
    const action = dashboardQuickActions[actionIndex]
    if (!action) return
    runDashboardQuickAction(action.target, action.cardId, { closePalette, requestCreate })
  }

  function closePalette() {
    setQuery('')
    setActiveIndex(0)
    setNavigationError(null)
    onClose()
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Tab' && dialogRef.current) {
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      )).filter((element) => element.getClientRects().length > 0)
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    } else if (event.key === 'Escape') {
      event.preventDefault()
      closePalette()
    } else if (event.key === 'ArrowDown' && selectableCount > 0) {
      event.preventDefault()
      setActiveIndex((current) => (current + 1) % selectableCount)
    } else if (event.key === 'ArrowUp' && selectableCount > 0) {
      event.preventDefault()
      setActiveIndex((current) => (current - 1 + selectableCount) % selectableCount)
    } else if (event.key === 'Enter' && selectableCount > 0) {
      event.preventDefault()
      if (!query.trim()) {
        chooseQuickAction(activeIndex)
      } else {
        chooseResult(results[activeIndex])
      }
    }
  }

  return createPortal(
    <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
      onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePalette()
          }}
            className="fixed inset-0 z-[100] flex items-stretch justify-center overflow-hidden bg-background md:items-start md:overflow-y-auto md:bg-black/60 md:px-4 md:pb-8 md:pt-[16vh] md:backdrop-blur-sm"
          role="presentation"
          onKeyDown={handleKeyDown}
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            role="dialog"
            aria-modal="true"
            aria-label="Buscar em tudo"
            ref={dialogRef}
            className="flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-background pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] md:h-auto md:max-h-[calc(100dvh-2rem)] md:max-w-2xl md:rounded-2xl md:border md:border-border md:bg-surface md:pt-0 md:pb-0 md:shadow-2xl"
          >
            <div id="global-search-field" className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2 transition-colors md:gap-3 md:px-5 md:py-4">
              <button type="button" onClick={closePalette} aria-label="Voltar ao Dashboard" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden">
                <ArrowLeft size={20} />
              </button>
              <Search size={19} className="shrink-0 text-primary" />
              <input
                ref={inputRef}
                id="global-search-input"
                value={query}
      onChange={(event) => {
        setQuery(event.target.value)
        setActiveIndex(0)
        setNavigationError(null)
      }}
                placeholder="Buscar tarefas, hábitos, projetos..."
                aria-label="Termo de busca"
                className="h-11 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-subtle md:h-8"
              />
              <button type="button" onClick={() => { setQuery(''); setActiveIndex(0); setNavigationError(null); inputRef.current?.focus() }} disabled={!query} aria-label="Limpar pesquisa" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-35 md:hidden">
                <X size={18} />
              </button>
              <kbd className="hidden rounded-md border border-border bg-background px-2 py-1 text-[10px] text-muted md:block">ESC</kbd>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-3 md:max-h-[min(60vh,480px)] md:p-3">
              {navigationError && <div className="mb-3"><DataResultFeedback result={navigationError} /></div>}
              {!query.trim() ? (
                <GlobalSearchQuickActions activeIndex={activeIndex} onSelect={chooseQuickAction} />
              ) : results.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                  <Search size={22} className="text-subtle" />
                  <p className="mt-3 text-sm font-medium">Nenhum resultado encontrado</p>
                  <p className="mt-1 text-xs text-muted">Tente outro termo de busca.</p>
                </div>
              ) : (
                <GlobalSearchResults groups={groupedResults} allResults={results} activeIndex={activeIndex} onSelect={chooseResult} />
              )}
            </div>

            <div className="hidden flex-wrap items-center gap-x-3 gap-y-2 border-t border-border px-4 py-3 text-[10px] text-subtle md:flex md:gap-4 md:px-5">
              <span className="flex items-center gap-1"><kbd className="rounded border border-border px-1">↑</kbd><kbd className="rounded border border-border px-1">↓</kbd> navegar</span>
              <span className="flex items-center gap-1"><kbd className="rounded border border-border px-1">↵</kbd> selecionar</span>
              <span className="ml-auto flex items-center gap-1"><Clock3 size={12} /> Busca no Dashboard</span>
            </div>
          </motion.div>
        </motion.div>,
    document.body,
  )
}

function GlobalSearch({ open, onClose }: GlobalSearchProps) {
  return (
    <AnimatePresence>
      {open && <GlobalSearchDialog key="global-search-dialog" onClose={onClose} />}
    </AnimatePresence>
  )
}

export default memo(GlobalSearch)
