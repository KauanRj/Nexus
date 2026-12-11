import { useCallback, useEffect, useMemo, useState } from 'react'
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

const defaultWidgetLayout = { order: 0, visible: true }

export default function DashboardPage() {
  const widgetPreferences = useDashboardPreferencesStore((state) => state.widgets)
  const saveWidgetPreferences = useDashboardPreferencesStore((state) => state.saveWidgets)
  const [preferencesOpen, setPreferencesOpen] = useState(false)
  const [preferencesResult, setPreferencesResult] = useState<DataResult | null>(null)
  const [widgetDraft, setWidgetDraft] = useState<DashboardWidgetPreference[]>([])
  const [expandedCompactWidget, setExpandedCompactWidget] = useState<'habits' | 'focus' | null>(null)
  const widgetLayouts = useMemo(() => {
    const layouts = new Map<DashboardWidgetId, { order: number; visible: boolean }>()
    widgetPreferences.forEach((preference, index) => {
      layouts.set(preference.id, { order: index, visible: preference.visible })
    })
    return layouts
  }, [widgetPreferences])
  const canPairCompactWidgets = ['habits', 'focus'].every((id) =>
    widgetPreferences.some((widget) => widget.id === id && widget.visible),
  )

  function widgetLayout(id: DashboardWidgetId) {
    return widgetLayouts.get(id) ?? defaultWidgetLayout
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

  const toggleHabitDetails = useCallback(() => {
    setExpandedCompactWidget((current) => current === 'habits' ? null : 'habits')
  }, [])

  const toggleFocusDetails = useCallback(() => {
    setExpandedCompactWidget((current) => current === 'focus' ? null : 'focus')
  }, [])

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
        <TaskSummaryCard {...widgetLayout('taskSummary')} compactPair={canPairCompactWidgets} />
        <HabitsCard
          {...widgetLayout('habits')}
          compactPair={canPairCompactWidgets}
          detailsOpen={expandedCompactWidget === 'habits'}
          expandedGrid={expandedCompactWidget !== null}
          onToggleDetails={toggleHabitDetails}
        />
        <FocusCard
          {...widgetLayout('focus')}
          compactPair={canPairCompactWidgets}
          detailsOpen={expandedCompactWidget === 'focus'}
          expandedGrid={expandedCompactWidget !== null}
          onToggleDetails={toggleFocusDetails}
        />
        <AgendaCard {...widgetLayout('agenda')} compactPair={canPairCompactWidgets} />
        <TasksCard {...widgetLayout('tasks')} compactPair={canPairCompactWidgets} />
        <RecentNotesCard {...widgetLayout('notes')} compactPair={canPairCompactWidgets} />
        <ProjectsCard {...widgetLayout('projects')} compactPair={canPairCompactWidgets} />
      </div>
    </div>
  )
}
