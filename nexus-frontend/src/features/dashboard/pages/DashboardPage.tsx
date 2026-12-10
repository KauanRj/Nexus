import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { motion } from 'motion/react'
import { Settings2, Sparkles } from 'lucide-react'
import AgendaCard from '../components/AgendaCard'
import DashboardPreferencesModal from '../components/DashboardPreferencesModal'
import FocusCard from '../components/FocusCard'
import HabitsCard from '../components/HabitsCard'
import ProjectsCard from '../components/ProjectsCard'
import RecentNotesCard from '../components/RecentNotesCard'
import TaskSummaryCard from '../components/TaskSummaryCard'
import TasksCard from '../components/TasksCard'
import type { DataResult } from '../data/contracts'
import {
  type DashboardWidgetId,
  type DashboardWidgetPreference,
  useDashboardPreferencesStore,
} from '../stores/dashboardPreferencesStore'

export default function DashboardPage() {
  const widgetPreferences = useDashboardPreferencesStore((state) => state.widgets)
  const saveWidgetPreferences = useDashboardPreferencesStore((state) => state.saveWidgets)
  const [preferencesOpen, setPreferencesOpen] = useState(false)
  const [preferencesResult, setPreferencesResult] = useState<DataResult | null>(null)
  const [widgetDraft, setWidgetDraft] = useState<DashboardWidgetPreference[]>([])
  const [expandedCompactWidget, setExpandedCompactWidget] = useState<'habits' | 'focus' | null>(null)
  const canPairCompactWidgets = ['habits', 'focus'].every((id) =>
    widgetPreferences.some((widget) => widget.id === id && widget.visible),
  )

  function widgetStyle(id: DashboardWidgetId): CSSProperties {
    const index = widgetPreferences.findIndex((widget) => widget.id === id)
    const preference = widgetPreferences[index]
    return {
      order: index < 0 ? 0 : index,
      display: preference?.visible === false ? 'none' : undefined,
    }
  }

  function openPreferences() {
    setPreferencesResult(null)
    setWidgetDraft(widgetPreferences.map((widget) => ({ ...widget })))
    setPreferencesOpen(true)
  }

  function closePreferences() {
    setPreferencesOpen(false)
    setPreferencesResult(null)
  }

  function savePreferences() {
    if (!saveWidgetPreferences(widgetDraft)) {
      setPreferencesResult({
        ok: false,
        error: { code: 'unavailable', message: 'Não foi possível gravar os dados neste dispositivo.' },
      })
      return
    }
    closePreferences()
  }

  function toggleCompactWidgetDetails(widget: 'habits' | 'focus') {
    setExpandedCompactWidget((current) => current === widget ? null : widget)
  }

  useEffect(() => {
    if (!preferencesOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closePreferences()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [preferencesOpen])

  return (
    <div className="space-y-4 md:space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-wrap items-center justify-between gap-3 md:gap-4"
      >
        <div>
          <div className="mb-1 hidden items-center gap-2 md:mb-2 md:flex">
            <Sparkles size={15} className="text-primary" />
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">Seu espaço pessoal</span>
          </div>
          <h2 className="font-heading text-lg font-bold tracking-tight md:text-xl">Visão geral</h2>
          <p className="mt-0.5 hidden text-xs text-muted md:mt-1 md:block md:text-sm">
            Acompanhe suas atividades e mantenha tudo organizado.
          </p>
        </div>
        <button
          type="button"
          onClick={openPreferences}
          aria-haspopup="dialog"
          aria-label="Personalizar Dashboard"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-foreground transition-all hover:border-primary/30 hover:bg-surface-hover md:h-10 md:w-auto md:gap-2 md:px-4 md:text-sm"
        >
          <Settings2 size={17} className="text-primary" />
          <span className="hidden md:inline">Personalizar</span>
        </button>
      </motion.div>

      <DashboardPreferencesModal
        open={preferencesOpen}
        onClose={closePreferences}
        draft={widgetDraft}
        setDraft={setWidgetDraft}
        onSave={savePreferences}
        saveResult={preferencesResult}
      />

      <div className={`grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-4 ${canPairCompactWidgets ? 'min-[360px]:grid-cols-2' : ''}`}>
        <TaskSummaryCard style={widgetStyle('taskSummary')} compactPair={canPairCompactWidgets} />
        <HabitsCard
          style={widgetStyle('habits')}
          compactPair={canPairCompactWidgets}
          detailsOpen={expandedCompactWidget === 'habits'}
          expandedGrid={expandedCompactWidget !== null}
          onToggleDetails={() => toggleCompactWidgetDetails('habits')}
        />
        <FocusCard
          style={widgetStyle('focus')}
          compactPair={canPairCompactWidgets}
          detailsOpen={expandedCompactWidget === 'focus'}
          expandedGrid={expandedCompactWidget !== null}
          onToggleDetails={() => toggleCompactWidgetDetails('focus')}
        />
        <AgendaCard style={widgetStyle('agenda')} compactPair={canPairCompactWidgets} />
        <TasksCard style={widgetStyle('tasks')} compactPair={canPairCompactWidgets} />
        <RecentNotesCard style={widgetStyle('notes')} compactPair={canPairCompactWidgets} />
        <ProjectsCard style={widgetStyle('projects')} compactPair={canPairCompactWidgets} />
      </div>
    </div>
  )
}
