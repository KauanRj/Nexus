import type { Dispatch, SetStateAction } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  FolderKanban,
  GripVertical,
  RotateCcw,
  StickyNote,
  Target,
  X,
  CheckSquare,
  type LucideIcon,
} from 'lucide-react'
import BottomSheet from '../../../shared/components/BottomSheet'
import type { DataResult } from '../data/contracts'
import DataResultFeedback from '../../../shared/components/DataResultFeedback'
import {
  defaultDashboardWidgets,
  type DashboardWidgetId,
  type DashboardWidgetPreference,
} from '../stores/dashboardPreferencesStore'

const widgetInfo: Record<DashboardWidgetId, { title: string; description: string; icon: LucideIcon }> = {
  taskSummary: { title: 'Resumo de tarefas', description: 'Indicadores e atividade semanal', icon: CheckCircle2 },
  habits: { title: 'Meus hábitos', description: 'Progresso e consistência diária', icon: Flame },
  focus: { title: 'Foco', description: 'Temporizador e sessões de foco', icon: Target },
  agenda: { title: 'Agenda', description: 'Próximos compromissos', icon: CalendarDays },
  tasks: { title: 'Minhas tarefas', description: 'Lista de tarefas recentes', icon: CheckSquare },
  notes: { title: 'Anotações recentes', description: 'Ideias capturadas recentemente', icon: StickyNote },
  projects: { title: 'Seus projetos', description: 'Projetos e progresso', icon: FolderKanban },
}

interface DashboardPreferencesModalProps {
  open: boolean
  onClose: () => void
  draft: DashboardWidgetPreference[]
  setDraft: Dispatch<SetStateAction<DashboardWidgetPreference[]>>
  onSave: () => void
  saveResult?: DataResult | null
}

function moveItem(items: DashboardWidgetPreference[], from: number, to: number) {
  if (from < 0 || from >= items.length || to < 0 || to >= items.length || from === to) return items
  const updated = [...items]
  const [moved] = updated.splice(from, 1)
  updated.splice(to, 0, moved)
  return updated
}

export default function DashboardPreferencesModal({
  open,
  onClose,
  draft,
  setDraft,
  onSave,
  saveResult = null,
}: DashboardPreferencesModalProps) {
  function reorder(from: number, to: number) {
    setDraft((current) => moveItem(current, from, to))
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>, targetIndex: number) {
    event.preventDefault()
    if (!window.matchMedia('(min-width: 768px)').matches) return
    const sourceIndex = Number(event.dataTransfer.getData('text/plain'))
    if (Number.isInteger(sourceIndex)) reorder(sourceIndex, targetIndex)
  }

  function restoreDefaults() {
    setDraft(defaultDashboardWidgets.map((widget) => ({ ...widget })))
  }

  return (
    <BottomSheet open={open} onClose={onClose} labelledBy="dashboard-preferences-title" panelClassName="md:max-w-xl">
      <div className="flex h-[calc(100dvh-env(safe-area-inset-top)-2rem-env(safe-area-inset-bottom))] max-h-[calc(100dvh-env(safe-area-inset-top)-2rem-env(safe-area-inset-bottom))] min-h-0 w-full flex-col md:h-auto md:max-h-[calc(100vh-2rem)]">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-4 pb-4 pt-2 sm:px-6 sm:pb-5 md:pt-0">
          <div className="min-w-0">
            <h2 id="dashboard-preferences-title" className="text-base font-semibold">Personalizar Dashboard</h2>
            <p className="mt-1 text-xs text-muted">Organize os widgets e escolha o que aparece no seu espaço.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar personalização" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-hover hover:text-foreground md:h-9 md:w-9">
            <X size={16} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-4 sm:p-5" aria-label="Widgets do Dashboard">
              {draft.map((widget, index) => {
                const info = widgetInfo[widget.id]
                const Icon = info.icon
                return (
                  <div
                    key={widget.id}
                    draggable
                    onDragStart={(event) => {
                      if (!window.matchMedia('(min-width: 768px)').matches) {
                        event.preventDefault()
                        return
                      }
                      event.dataTransfer.setData('text/plain', String(index))
                      event.dataTransfer.effectAllowed = 'move'
                    }}
                    onDragOver={(event) => {
                      if (window.matchMedia('(min-width: 768px)').matches) event.preventDefault()
                    }}
                    onDrop={(event) => handleDrop(event, index)}
                    className="flex touch-pan-y items-center gap-1.5 rounded-xl border border-border bg-background/60 p-2.5 sm:gap-3 sm:p-3"
                  >
                    <span aria-hidden="true" className="hidden cursor-grab text-subtle active:cursor-grabbing md:block">
                      <GripVertical size={17} />
                    </span>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{info.title}</p>
                      <p className="hidden truncate text-xs text-muted sm:block">{info.description}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button type="button" onClick={() => reorder(index, index - 1)} disabled={index === 0} aria-label={`Mover ${info.title} para cima`} className="flex h-11 w-11 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30 md:h-9 md:w-9">
                        <ArrowUp size={14} />
                      </button>
                      <button type="button" onClick={() => reorder(index, index + 1)} disabled={index === draft.length - 1} aria-label={`Mover ${info.title} para baixo`} className="flex h-11 w-11 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30 md:h-9 md:w-9">
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={widget.visible}
                        aria-label={`${widget.visible ? 'Ocultar' : 'Mostrar'} ${info.title}`}
                        onClick={() => setDraft((current) => current.map((item) => item.id === widget.id ? { ...item, visible: !item.visible } : item))}
                        className={`ml-1 flex h-11 w-11 items-center justify-center rounded-lg transition-colors md:h-9 md:w-9 ${widget.visible ? 'bg-primary/10 text-primary hover:bg-primary/15' : 'bg-surface text-muted hover:bg-surface-hover'}`}
                      >
                        {widget.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                      </button>
                    </div>
                  </div>
                )
              })}
        </div>

        <div className="flex shrink-0 flex-col gap-2 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 md:p-6">
          <div className="sm:order-3 sm:w-full"><DataResultFeedback result={saveResult} /></div>
          <button type="button" onClick={restoreDefaults} className="flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-muted transition-colors hover:bg-surface-hover hover:text-foreground md:min-h-9">
            <RotateCcw size={14} /> Restaurar padrão
          </button>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="min-h-11 rounded-lg px-4 text-xs font-semibold text-muted transition-colors hover:bg-surface-hover md:min-h-9">Cancelar</button>
            <button type="button" onClick={onSave} className="min-h-11 rounded-lg bg-primary px-4 text-xs font-semibold text-background transition-colors hover:bg-primary-hover md:min-h-9">Salvar alterações</button>
          </div>
        </div>
      </div>
    </BottomSheet>
  )
}
