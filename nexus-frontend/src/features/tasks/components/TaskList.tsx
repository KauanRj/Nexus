import { Check, Trash2 } from 'lucide-react'
import type { Task } from '../schemas/taskSchemas'

interface TaskListProps {
  tasks: readonly Task[]
  onToggle: (taskId: string) => void
  onDelete: (taskId: string) => void
}

export default function TaskList({ tasks, onToggle, onDelete }: TaskListProps) {
  return (
    <div className="space-y-2">
      {tasks.map((task) => (
        <button
          key={task.id}
          data-search-id={`task:${task.id}`}
          type="button"
          onClick={() => onToggle(task.id)}
          aria-pressed={task.completed}
          aria-label={`${task.completed ? 'Reabrir' : 'Concluir'} tarefa: ${task.title}`}
          className="flex w-full items-center gap-2 rounded-xl bg-background/60 p-2.5 text-left transition-colors hover:bg-surface-hover md:gap-3 md:p-3"
        >
          <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all ${task.completed ? 'border-primary bg-primary text-background' : 'border-border'}`}>
            {task.completed && <Check size={13} strokeWidth={3} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className={`block truncate text-sm font-medium ${task.completed ? 'text-muted line-through' : 'text-foreground'}`}>
              {task.title}
            </span>
            <span className="mt-0.5 hidden text-xs text-muted md:block">{task.category}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 md:gap-2">
            <span className="text-xs tabular-nums text-muted">{task.time}</span>
            <span
              role="button"
              tabIndex={0}
              aria-label={`Excluir tarefa: ${task.title}`}
              onClick={(event) => {
                event.stopPropagation()
                onDelete(task.id)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  event.stopPropagation()
                  onDelete(task.id)
                }
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-red-500/10 hover:text-red-400 md:h-9 md:w-9"
            >
              <Trash2 size={15} />
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}
