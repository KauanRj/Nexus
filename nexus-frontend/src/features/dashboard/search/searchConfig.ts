import {
  CalendarDays,
  CheckSquare,
  Flame,
  FolderKanban,
  StickyNote,
  type LucideIcon,
} from 'lucide-react'
import type { DashboardCreateTarget } from '../stores/dashboardCommandStore'

export const searchCategoryInfo: Record<DashboardCreateTarget, { label: string; icon: LucideIcon }> = {
  task: { label: 'Tarefas', icon: CheckSquare },
  habit: { label: 'Hábitos', icon: Flame },
  event: { label: 'Agenda', icon: CalendarDays },
  project: { label: 'Projetos', icon: FolderKanban },
  note: { label: 'Anotações', icon: StickyNote },
}

export interface DashboardQuickAction {
  target: DashboardCreateTarget
  label: string
  icon: LucideIcon
  cardId: string
}

export const dashboardQuickActions: DashboardQuickAction[] = [
  { target: 'task', label: 'Criar tarefa', icon: CheckSquare, cardId: 'dashboard-tasks' },
  { target: 'habit', label: 'Criar hábito', icon: Flame, cardId: 'dashboard-habits' },
  { target: 'event', label: 'Criar evento', icon: CalendarDays, cardId: 'dashboard-agenda' },
  { target: 'project', label: 'Criar projeto', icon: FolderKanban, cardId: 'dashboard-projects' },
  { target: 'note', label: 'Nova anotação', icon: StickyNote, cardId: 'dashboard-notes' },
]
