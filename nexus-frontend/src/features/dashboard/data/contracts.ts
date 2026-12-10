import type {
  AgendaEvent,
  AgendaEventInput,
} from '../../agenda/schemas/agendaSchemas'
import type { Habit, HabitInput } from '../../habits/schemas/habitSchemas'
import type { Note, NoteMutationInput } from '../../notes/schemas/noteSchemas'
import type { Project, ProjectInput } from '../../projects/schemas/projectSchemas'
import type { Task, TaskInput } from '../../tasks/schemas/taskSchemas'
import type { DataResult } from '../../../shared/data/dataResult'

export type { DataErrorCode, DataResult } from '../../../shared/data/dataResult'

export interface TaskRepository {
  list(): Promise<readonly Task[]>
  create(input: TaskInput): Promise<DataResult>
  toggleCompletion(taskId: Task['id']): Promise<DataResult>
  delete(taskId: Task['id']): Promise<DataResult>
}

export interface HabitRepository {
  list(): Promise<readonly Habit[]>
  create(input: HabitInput): Promise<DataResult>
  toggleDay(habitId: Habit['id'], date: string): Promise<DataResult>
  delete(habitId: Habit['id']): Promise<DataResult>
}

export interface AgendaRepository {
  list(): Promise<readonly AgendaEvent[]>
  create(input: AgendaEventInput): Promise<DataResult>
  delete(eventId: AgendaEvent['id']): Promise<DataResult>
}

export interface NoteRepository {
  list(): Promise<readonly Note[]>
  create(input: NoteMutationInput): Promise<DataResult>
  update(noteId: Note['id'], input: NoteMutationInput): Promise<DataResult>
  delete(noteId: Note['id']): Promise<DataResult>
}

export interface ProjectRepository {
  list(): Promise<readonly Project[]>
  create(input: ProjectInput): Promise<DataResult>
  update(projectId: Project['id'], input: ProjectInput): Promise<DataResult>
  delete(projectId: Project['id']): Promise<DataResult>
}

/** Current local source of truth, independent of the persistence transport. */
export interface DashboardDataSource {
  tasks: TaskRepository
  habits: HabitRepository
  agenda: AgendaRepository
  notes: NoteRepository
  projects: ProjectRepository
}
