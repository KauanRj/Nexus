import type { Task } from '../../tasks/schemas/taskSchemas'

export interface WeeklyTaskActivity {
  day: string
  completed: number
}

export interface TaskSummaryMetrics {
  total: number
  completed: number
  pending: number
  progress: number
  weeklyActivity: WeeklyTaskActivity[]
}

function localDateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export function calculateTaskSummary(tasks: readonly Task[], today = new Date()): TaskSummaryMetrics {
  const total = tasks.length
  const completed = tasks.filter((task) => task.completed).length
  const startDate = new Date(today)
  startDate.setHours(0, 0, 0, 0)
  startDate.setDate(startDate.getDate() - 6)

  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(startDate)
    date.setDate(startDate.getDate() + index)
    const key = localDateKey(date)
    const count = tasks.filter((task) => task.completed && task.completedAt && localDateKey(new Date(task.completedAt)) === key).length
    return { day: date.toLocaleDateString('pt-BR', { weekday: 'short' }), completed: count }
  })

  return {
    total,
    completed,
    pending: total - completed,
    progress: total > 0 ? (completed / total) * 100 : 0,
    weeklyActivity,
  }
}
