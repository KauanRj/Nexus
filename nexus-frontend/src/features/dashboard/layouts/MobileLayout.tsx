import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CalendarDays, CheckSquare, Flame, FolderKanban, Plus, StickyNote, X } from 'lucide-react'
import MobileHeader from '../components/MobileHeader'
import BottomNavigation from '../components/BottomNavigation'
import type { DashboardCreateTarget } from '../stores/dashboardCommandStore'
import FocusSessionIndicator from '../../focus/FocusSessionIndicator'

interface MobileLayoutProps {
  children: ReactNode
  onSearch: () => void
  onNotifications: () => void
  onProfile: () => void
  profileName: string | null
  profileOpen: boolean
  onCreate: (target: DashboardCreateTarget) => void
  searchOpen?: boolean
  hideBottomNavigation?: boolean
  hideGlobalCreate?: boolean
  fullHeightContent?: boolean
}

const quickActions: { target: DashboardCreateTarget; label: string; icon: typeof StickyNote }[] = [
  { target: 'note', label: 'Nova anotação', icon: StickyNote },
  { target: 'task', label: 'Nova tarefa', icon: CheckSquare },
  { target: 'habit', label: 'Novo hábito', icon: Flame },
  { target: 'event', label: 'Novo evento', icon: CalendarDays },
  { target: 'project', label: 'Novo projeto', icon: FolderKanban },
]

export default function MobileLayout({ children, onSearch, onNotifications, onProfile, profileName, profileOpen, onCreate, searchOpen = false, hideBottomNavigation = false, hideGlobalCreate = false, fullHeightContent = false }: MobileLayoutProps) {
  const [actionsOpen, setActionsOpen] = useState(false)
  const fabRef = useRef<HTMLButtonElement>(null)
  const firstActionRef = useRef<HTMLButtonElement>(null)
  const handleSearch = useCallback(() => {
    setActionsOpen(false)
    onSearch()
  }, [onSearch])
  const handleProfile = useCallback(() => {
    setActionsOpen(false)
    onProfile()
  }, [onProfile])

  useEffect(() => {
    if (!actionsOpen) return
    firstActionRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setActionsOpen(false)
        fabRef.current?.focus()
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') setActionsOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [actionsOpen])

  return (
    <div className={`fixed inset-x-0 top-0 z-10 flex h-[100dvh] w-full min-w-0 flex-col overflow-y-clip bg-background md:static md:z-auto md:overflow-visible ${fullHeightContent ? 'md:flex md:h-[calc(100dvh-72px)] md:flex-col' : 'md:block md:h-auto'}`}>
      <header className="relative z-20 w-full min-w-0 shrink-0 pt-[env(safe-area-inset-top)] md:hidden">
        <MobileHeader
          onSearch={handleSearch}
          onNotifications={onNotifications}
          onProfile={handleProfile}
          profileName={profileName}
          profileOpen={profileOpen}
        />
      </header>
      <FocusSessionIndicator variant="mobile" />
      <div id="mobile-dashboard-scroll" className={`mobile-dashboard-scroll min-h-0 min-w-0 w-full flex-1 overscroll-y-contain ${fullHeightContent ? 'flex flex-col overflow-hidden pb-0' : `overflow-y-auto ${hideBottomNavigation ? 'pb-[env(safe-area-inset-bottom)]' : 'pb-[calc(5rem+env(safe-area-inset-bottom))]'}`} md:overflow-visible md:pb-0`}>
        {children}
      </div>
      <AnimatePresence>
        {actionsOpen && (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActionsOpen(false)}
            className="absolute inset-0 z-[25] bg-black/35 md:hidden"
          />
        )}
      </AnimatePresence>

      {!hideGlobalCreate && <div className={`absolute bottom-[calc(4rem+env(safe-area-inset-bottom)+20px)] right-5 z-[40] flex max-w-[calc(100%-40px)] flex-col items-end gap-3 md:hidden ${searchOpen ? 'hidden' : ''}`}>
        <AnimatePresence>
          {actionsOpen && (
            <motion.div
              role="group"
              aria-label="Ações rápidas"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="mb-1 flex max-h-[calc(100dvh-10rem)] flex-col items-end gap-2 overflow-y-auto"
            >
              {quickActions.map(({ target, label, icon: Icon }, index) => (
                <motion.button
                  key={target}
                  type="button"
                  ref={index === 0 ? firstActionRef : undefined}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ duration: 0.16, delay: index * 0.025 }}
                  onClick={() => {
                    setActionsOpen(false)
                    fabRef.current?.focus()
                    onCreate(target)
                  }}
                  className="flex min-h-12 items-center gap-3 rounded-xl border border-border bg-surface px-3 text-left text-sm font-semibold text-foreground shadow-lg transition-colors hover:border-primary/30 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon size={17} />
                  </span>
                  {label}
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

          <button
          id="mobile-quick-actions-fab"
          ref={fabRef}
          type="button"
          onClick={() => setActionsOpen((open) => !open)}
          aria-label={actionsOpen ? 'Fechar ações rápidas' : 'Abrir ações rápidas'}
          aria-expanded={actionsOpen}
          title={actionsOpen ? 'Fechar ações rápidas' : 'Ações rápidas'}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-background shadow-[0_8px_24px_rgba(16,185,129,0.28)] transition-transform hover:scale-105 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={actionsOpen ? 'close' : 'plus'}
              initial={{ opacity: 0, rotate: actionsOpen ? -45 : 45, scale: 0.7 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: actionsOpen ? 45 : -45, scale: 0.7 }}
              transition={{ duration: 0.16 }}
              className="flex"
            >
              {actionsOpen ? <X size={23} strokeWidth={2.4} /> : <Plus size={23} strokeWidth={2.4} />}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>}
      <BottomNavigation onCreate={onCreate} hidden={searchOpen || hideBottomNavigation} />
    </div>
  )
}
