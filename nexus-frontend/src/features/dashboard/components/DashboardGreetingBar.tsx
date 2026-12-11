import { memo } from 'react'
import { CircleCheck, Plus, Search } from 'lucide-react'

interface DashboardGreetingBarProps {
  onSearch: () => void
  onQuickCapture: () => void
}

function DashboardGreetingBar({ onSearch, onQuickCapture }: DashboardGreetingBarProps) {
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'
  const formattedDate = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <section className="flex flex-col items-stretch justify-between gap-3 border-b border-border py-3 md:flex-row md:flex-wrap md:items-center md:gap-8 md:py-7">
      <div className="flex min-w-0 items-baseline gap-2 md:block">
        <h1 className="shrink-0 font-heading text-base font-bold tracking-tight text-foreground md:text-[28px]">
          {greeting}, Kauan<span className="text-primary">.</span>
        </h1>
        <p className="min-w-0 truncate text-[11px] font-medium capitalize text-muted md:mt-2 md:text-[13px]">
          <span className="md:hidden">{new Date().toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
          <span className="hidden md:inline">{formattedDate}</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-start gap-2 sm:justify-end sm:gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 md:flex">
          <CircleCheck size={13} className="text-primary" />
          <span className="text-xs font-medium text-primary">Sincronizado</span>
        </div>
        <button
          id="dashboard-search-trigger"
          type="button"
          onClick={onSearch}
          aria-label="Buscar em tudo"
          className="hidden h-11 w-full min-w-0 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-left transition-colors hover:border-primary/50 md:flex md:w-auto md:flex-none"
        >
          <Search size={16} className="shrink-0 text-subtle" />
          <span className="min-w-0 flex-1 truncate text-sm text-muted sm:w-44 sm:flex-none">Buscar em tudo</span>
          <span className="hidden rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-subtle sm:block">Ctrl K</span>
        </button>
        <button
          type="button"
          onClick={onQuickCapture}
          className="hidden h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-background transition-colors hover:bg-primary-hover md:flex md:w-auto md:flex-none md:px-4"
        >
          <Plus size={17} />
          Captura rápida
        </button>
      </div>
    </section>
  )
}

export default memo(DashboardGreetingBar)
