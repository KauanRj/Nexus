import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Task, TaskInput } from '../schemas/taskSchemas'
import { legacyTaskSchema, taskSchema } from '../schemas/taskSchemas'
import { createValidatedPersistStorage } from '../../../shared/persistence/validatedPersistStorage'

export type { Task, TaskInput } from '../schemas/taskSchemas'

interface TaskState {
  tasks: Task[]
  createTask: (input: TaskInput) => boolean
  toggleTask: (taskId: string) => void
  deleteTask: (taskId: string) => void
}

const initialTasks: Task[] = [
  { id: crypto.randomUUID(), title: 'Revisar conteúdos de Java', category: 'Estudos', time: '09:30', completed: true },
  { id: crypto.randomUUID(), title: 'Organizar tarefas do projeto', category: 'Pessoal', time: '11:00', completed: false },
  { id: crypto.randomUUID(), title: 'Estudar arquitetura de software', category: 'Estudos', time: '14:30', completed: false },
]

const taskPersistence = createValidatedPersistStorage<{ tasks: Task[] }, Task>('nexus_tasks', {
  schema: taskSchema,
  legacySchema: legacyTaskSchema,
  writeFormat: 'array',
})

export const getTaskPersistenceStatus = () => taskPersistence.getStatus()

export const useTaskStore = create<TaskState>()(
  persist(
    (set, get) => ({
      tasks: initialTasks,
      createTask: (input) => {
        const title = input.title.trim()
        if (!title || !input.time) return false

        set((state) => ({
          tasks: [...state.tasks, {
            id: crypto.randomUUID(),
            title,
            category: input.category,
            time: input.time,
            completed: false,
          }],
        }))
        return true
      },
      toggleTask: (taskId) => {
        if (!get().tasks.some((task) => task.id === taskId)) return
        set((state) => ({
          tasks: state.tasks.map((task) => task.id === taskId
            ? {
                ...task,
                completed: !task.completed,
                completedAt: task.completed ? undefined : new Date().toISOString(),
              }
            : task),
        }))
      },
      deleteTask: (taskId) => {
        if (!get().tasks.some((task) => task.id === taskId)) return
        set((state) => ({ tasks: state.tasks.filter((task) => task.id !== taskId) }))
      },
    }),
    {
      name: 'nexus_tasks',
      version: taskPersistence.currentVersion,
      storage: taskPersistence.storage,
      partialize: (state) => ({ tasks: state.tasks }),
    },
  ),
)
