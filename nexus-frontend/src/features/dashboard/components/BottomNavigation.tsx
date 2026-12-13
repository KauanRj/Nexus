import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CalendarDays, CheckSquare, ChevronUp, Ellipsis, Flame, FolderKanban, Home, StickyNote, Target } from 'lucide-react'
import type { DashboardCreateTarget } from '../stores/dashboardCommandStore'

type MobileDestination = 'home' | 'tasks' | 'notes' | 'agenda' | 'more'

interface BottomNavigationProps {
  onCreate: (target: DashboardCreateTarget) => void
  hidden?: boolean
}

const primaryItems: { id: Exclude<MobileDestination, 'more'>; label: string; icon: typeof Home; target: string | null }[] = [
  { id: 'home', label: 'Início', icon: Home, target: null },
  { id: 'tasks', label: 'Tarefas', icon: CheckSquare, target: 'dashboard-tasks' },
  { id: 'notes', label: 'Notas', icon: StickyNote, target: 'dashboard-notes' },
  { id: 'agenda', label: 'Agenda', icon: CalendarDays, target: 'dashboard-agenda' },
]

const moreItems: { label: string; icon: typeof Target; target?: string; create?: DashboardCreateTarget }[] = [
  { label: 'Hábitos', icon: Flame, target: 'dashboard-habits' },
  { label: 'Foco', icon: Target, target: 'dashboard-focus' },
  { label: 'Projetos', icon: FolderKanban, target: 'dashboard-projects' },
  { label: 'Novo hábito', icon: Flame, create: 'habit' },
  { label: 'Novo evento', icon: CalendarDays, create: 'event' },
  { label: 'Novo projeto', icon: FolderKanban, create: 'project' },
]

function scrollTo(target: string | null) {
  if (!target) {
    const content = document.getElementById('mobile-dashboard-scroll')
    if (content) content.scrollTo({ top: 0, behavior: 'smooth' })
    else window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }

  document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function BottomNavigation({ onCreate, hidden = false }: BottomNavigationProps) {
  const [active, setActive] = useState<MobileDestination>('home')
  const [moreOpen, setMoreOpen] = useState(false)
  const location = useLocation()
  const inNotes = location.pathname.startsWith('/notes')
  const inDashboard = location.pathname.startsWith('/dashboard')

  function chooseDestination(id: Exclude<MobileDestination, 'more'>, target: string | null) {
    setActive(id)
    setMoreOpen(false)
    scrollTo(target)
  }

  return (
    <div className={`relative z-20 w-full min-w-0 shrink-0 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(0,0,0,0.18)] backdrop-blur-md md:hidden ${hidden ? 'hidden' : ''}`}>
      {moreOpen && (
        <div id="mobile-more-actions" role="group" aria-label="Mais áreas e ações" className="absolute inset-x-4 bottom-[calc(100%+0.5rem)] max-h-[min(60dvh,28rem)] overflow-y-auto rounded-2xl border border-border bg-surface p-2 shadow-2xl">
          {moreItems.map(({ label, icon: Icon, target, create }) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setMoreOpen(false)
                setActive('more')
                if (create) onCreate(create)
                else if (target) scrollTo(target)
              }}
              className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Icon size={17} className="text-primary" />
              {label}
            </button>
          ))}
        </div>
      )}

      <nav aria-label="Navegação mobile" className="grid h-16 w-full min-w-0 grid-cols-5 items-center px-4">
        {primaryItems.map(({ id, label, icon: Icon, target }) => {
          const selected = id === 'notes'
            ? inNotes
            : id === 'home'
              ? inDashboard
              : inDashboard && active === id && !moreOpen
          const classes = `flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${selected ? 'bg-primary/10' : 'text-muted hover:bg-surface-hover hover:text-foreground'}`
          const activeColor = selected ? 'var(--color-primary)' : undefined
          if (id === 'notes' || id === 'home') return (
            <Link key={id} to={id === 'notes' ? '/notes' : '/dashboard'} aria-current={selected ? 'page' : undefined} className={classes} style={{ color: activeColor }}>
              <Icon size={20} strokeWidth={selected ? 2.4 : 1.9} aria-hidden="true" />
              <span className="truncate">{label}</span>
            </Link>
          )
          return (
            <button key={id} type="button" onClick={() => chooseDestination(id, target)} aria-current={selected ? 'location' : undefined} className={classes} style={{ color: activeColor }}>
              <Icon size={20} strokeWidth={selected ? 2.4 : 1.9} aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          )
        })}
        <button type="button" onClick={() => setMoreOpen((open) => !open)} aria-expanded={moreOpen} aria-controls={moreOpen ? 'mobile-more-actions' : undefined} className={`flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${moreOpen ? 'text-primary' : 'text-muted hover:text-foreground'}`}>
          {moreOpen ? <ChevronUp size={20} /> : <Ellipsis size={20} />}
          <span>Mais</span>
        </button>
      </nav>
    </div>
  )
}
