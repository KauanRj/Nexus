import type { DashboardCreateTarget } from '../stores/dashboardCommandStore'
import type { DashboardWidgetId } from '../stores/dashboardPreferencesStore'
import { resultWidget, type DashboardSearchResult } from './dashboardSearch'

export interface SearchResultNavigationDependencies {
  showWidget: (id: DashboardWidgetId) => boolean
  closePalette: () => void
}

export function highlightDashboardItem(cardId: string, targetId?: string) {
  window.setTimeout(() => {
    const card = document.getElementById(cardId)
    const target = targetId
      ? Array.from(document.querySelectorAll<HTMLElement>('[data-search-id]'))
          .find((element) => element.dataset.searchId === targetId)
      : undefined
    const element = target ?? card
    if (!element) return

    element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    element.classList.add('ring-2', 'ring-primary', 'ring-offset-2', 'ring-offset-background')
    window.setTimeout(() => {
      element.classList.remove('ring-2', 'ring-primary', 'ring-offset-2', 'ring-offset-background')
    }, 1600)
  }, 180)
}

export function navigateToSearchResult(
  result: DashboardSearchResult,
  dependencies: SearchResultNavigationDependencies,
): boolean {
  const widgetId = resultWidget[result.type]
  if (!dependencies.showWidget(widgetId)) return false

  dependencies.closePalette()
  highlightDashboardItem(result.cardId, result.targetId)
  return true
}

export function runDashboardQuickAction(
  target: DashboardCreateTarget,
  cardId: string,
  dependencies: { closePalette: () => void; requestCreate: (target: DashboardCreateTarget) => void },
) {
  dependencies.closePalette()
  dependencies.requestCreate(target)
  highlightDashboardItem(cardId)
}
