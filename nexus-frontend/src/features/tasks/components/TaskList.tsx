import { Check, Trash2 } from 'lucide-react'
import type { Task } from '../schemas/taskSchemas'

interface TaskListProps {
  tasks: readonly Task[]
  onToggle: (taskId: string) => void
  onDelete: (taskId: string) => void
}

export default function TaskList({ tasks, onToggle, onDelete }: TaskListProps) {
  return (
    <ul className="space-y-2">
      {tasks.map((task) => (
        <li key={task.id} data-search-id={`task:${task.id}`}>
          <div className="flex w-full items-center gap-2 rounded-xl bg-background/60 p-2.5 text-left transition-colors hover:bg-surface-hover md:gap-3 md:p-3">
            <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 md:min-h-0 md:gap-3">
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => onToggle(task.id)}
                aria-label={`${task.completed ? 'Reabrir' : 'Concluir'} tarefa: ${task.title}`}
                className="peer sr-only"
              />
              <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background ${task.completed ? 'border-primary bg-primary text-background' : 'border-control'}`}>
                {task.completed && <Check size={13} strokeWidth={3} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-sm font-medium ${task.completed ? 'text-muted line-through' : 'text-foreground'}`}>
                  {task.title}
                </span>
                <span className="mt-0.5 hidden text-xs text-muted md:block">{task.category}</span>
              </span>
              <span className="shrink-0 text-xs tabular-nums text-muted">{task.time}</span>
            </label>
            <button
              type="button"
              aria-label={`Excluir tarefa: ${task.title}`}
              onClick={() => onDelete(task.id)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-red-500/10 hover:text-red-400 md:h-9 md:w-9"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
