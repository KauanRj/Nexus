import { CornerDownLeft } from 'lucide-react'
import { dashboardQuickActions } from '../search/searchConfig'

interface GlobalSearchQuickActionsProps {
  activeIndex: number
  onSelect: (actionIndex: number) => void
}

export default function GlobalSearchQuickActions({ activeIndex, onSelect }: GlobalSearchQuickActionsProps) {
  return (
    <>
      <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-subtle">Ações rápidas</p>
      <div className="space-y-1">
        {dashboardQuickActions.map((action, index) => {
          const Icon = action.icon
          return (
            <button
              key={action.target}
              id={`global-search-item-${index}`}
              type="button"
              onClick={() => onSelect(index)}
              className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors md:min-h-0 md:py-2.5 ${activeIndex === index ? 'bg-primary/10 text-foreground' : 'text-muted hover:bg-surface-hover hover:text-foreground'}`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-background text-primary"><Icon size={16} /></span>
              <span className="flex-1 text-sm font-medium">{action.label}</span>
              {index === activeIndex && <CornerDownLeft size={14} className="text-subtle" />}
            </button>
          )
        })}
      </div>
    </>
  )
}
