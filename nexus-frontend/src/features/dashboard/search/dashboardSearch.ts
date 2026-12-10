import type { AgendaEvent } from '../../agenda/schemas/agendaSchemas'
import type { Habit } from '../../habits/schemas/habitSchemas'
import type { Note } from '../../notes/schemas/noteSchemas'
import type { Project } from '../../projects/schemas/projectSchemas'
import type { Task } from '../../tasks/schemas/taskSchemas'
import type { DashboardCreateTarget } from '../stores/dashboardCommandStore'
import type { DashboardWidgetId } from '../stores/dashboardPreferencesStore'
import { normalizeSearchText } from '../utils/searchText'

export interface DashboardSearchResult {
  id: string
  type: DashboardCreateTarget
  title: string
  subtitle: string
  targetId: string
  cardId: string
}

export interface DashboardSearchCollections {
  tasks: readonly Task[]
  habits: readonly Habit[]
  events: readonly AgendaEvent[]
  projects: readonly Project[]
  notes: readonly Note[]
}

export interface DashboardSearchGroup {
  type: DashboardCreateTarget
  results: DashboardSearchResult[]
}

export const resultWidget: Record<DashboardCreateTarget, DashboardWidgetId> = {
  task: 'tasks',
  habit: 'habits',
  event: 'agenda',
  project: 'projects',
  note: 'notes',
}

export function searchDashboardRecords(query: string, collections: DashboardSearchCollections): DashboardSearchResult[] {
  const normalizedQuery = normalizeSearchText(query.trim())
  if (!normalizedQuery) return []

  const matches = (value: string) => normalizeSearchText(value).includes(normalizedQuery)
  return [
    ...collections.tasks.filter((task) => matches(`${task.title} ${task.category} ${task.time} ${task.completed ? 'concluída' : 'pendente'}`))
      .map((task) => ({ id: `task:${task.id}`, type: 'task' as const, title: task.title, subtitle: `${task.category} · ${task.time}`, targetId: `task:${task.id}`, cardId: 'dashboard-tasks' })),
    ...collections.habits.filter((habit) => matches(`${habit.title} ${habit.time}`))
      .map((habit) => ({ id: `habit:${habit.id}`, type: 'habit' as const, title: habit.title, subtitle: `Hábito · ${habit.time}`, targetId: `habit:${habit.id}`, cardId: 'dashboard-habits' })),
    ...collections.events.filter((event) => matches(`${event.title} ${event.description} ${event.date} ${event.time}`))
      .map((event) => ({ id: `event:${event.id}`, type: 'event' as const, title: event.title, subtitle: `${event.description ? `${event.description} · ` : ''}${event.date} · ${event.time}`, targetId: `event:${event.id}`, cardId: 'dashboard-agenda' })),
    ...collections.projects.filter((project) => matches(`${project.name} ${project.description} ${project.status} ${project.progress}`))
      .map((project) => ({ id: `project:${project.id}`, type: 'project' as const, title: project.name, subtitle: `${project.description ? `${project.description} · ` : ''}${project.progress}% concluído`, targetId: `project:${project.id}`, cardId: 'dashboard-projects' })),
    ...collections.notes.filter((note) => matches(note.content))
      .map((note) => ({ id: `note:${note.id}`, type: 'note' as const, title: note.content, subtitle: new Date(note.createdAt).toLocaleDateString('pt-BR'), targetId: `note:${note.id}`, cardId: 'dashboard-notes' })),
  ]
}

export function groupDashboardSearchResults(results: readonly DashboardSearchResult[]): DashboardSearchGroup[] {
  const groups = new Map<DashboardCreateTarget, DashboardSearchResult[]>()
  for (const result of results) {
    const group = groups.get(result.type) ?? []
    group.push(result)
    groups.set(result.type, group)
  }
  return [...groups].map(([type, groupedResults]) => ({ type, results: groupedResults }))
}
