import { CornerDownLeft } from 'lucide-react'
import type { DashboardSearchGroup, DashboardSearchResult } from '../search/dashboardSearch'
import { searchCategoryInfo } from '../search/searchConfig'

interface GlobalSearchResultsProps {
  groups: DashboardSearchGroup[]
  allResults: DashboardSearchResult[]
  activeIndex: number
  onSelect: (result: DashboardSearchResult) => void
}

export default function GlobalSearchResults({ groups, allResults, activeIndex, onSelect }: GlobalSearchResultsProps) {
  return (
    <div className="space-y-3">
      {groups.map(({ type, results }) => {
        const { label, icon: Icon } = searchCategoryInfo[type]
        return (
          <section key={type} aria-label={label}>
            <p className="flex items-center gap-2 px-3 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-widest text-subtle">
              <Icon size={13} /> {label}
            </p>
            <div className="space-y-1">
              {results.map((result) => {
                const index = allResults.findIndex((item) => item.id === result.id)
                const ResultIcon = searchCategoryInfo[result.type].icon
                return (
                  <button
                    key={result.id}
                    id={`global-search-item-${index}`}
                    type="button"
                    onClick={() => onSelect(result)}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors md:min-h-0 md:py-2.5 ${activeIndex === index ? 'bg-primary/10 text-foreground' : 'text-muted hover:bg-surface-hover hover:text-foreground'}`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background text-primary"><ResultIcon size={16} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{result.title}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted">{result.subtitle}</span>
                    </span>
                    {activeIndex === index && <CornerDownLeft size={14} className="shrink-0 text-subtle" />}
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
