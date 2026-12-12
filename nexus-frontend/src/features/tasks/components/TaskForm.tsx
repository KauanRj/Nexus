import type { Dispatch, FormEvent, SetStateAction } from 'react'
import { Plus } from 'lucide-react'
import type { DataResult } from '../../../shared/data/dataResult'
import type { TaskInput } from '../schemas/taskSchemas'
import BottomSheet from '../../../shared/components/BottomSheet'
import DataResultFeedback from '../../../shared/components/DataResultFeedback'

interface TaskFormProps {
  open: boolean
  task: TaskInput
  setTask: Dispatch<SetStateAction<TaskInput>>
  result: DataResult | null
  onClose: () => void
  onCancel: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export default function TaskForm({ open, task, setTask, result, onClose, onCancel, onSubmit }: TaskFormProps) {
  return (
    <BottomSheet open={open} onClose={onClose} labelledBy="new-task-title" panelClassName="md:max-w-md">
      <form onSubmit={onSubmit} aria-labelledby="new-task-title" className="flex max-h-[calc(100dvh-env(safe-area-inset-top)-2rem-env(safe-area-inset-bottom))] min-h-0 w-full flex-col p-4 md:max-h-[calc(100vh-2rem)] md:gap-4 md:p-6">
        <div className="shrink-0 pb-3 md:pb-0">
          <h2 id="new-task-title" className="mb-1 text-base font-semibold">Nova tarefa</h2>
          <DataResultFeedback result={result} />
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain">
          <div>
              <label htmlFor="new-task-name" className="mb-1.5 block text-xs font-medium text-muted">Nome da tarefa <span aria-hidden="true">*</span> <span className="sr-only">obrigatório</span></label>
            <input
              id="new-task-name"
              type="text"
              placeholder="Ex: Estudar Java..."
              value={task.title}
              onChange={(event) => setTask((current) => ({ ...current, title: event.target.value }))}
              maxLength={100}
              required
              className="h-11 w-full rounded-lg border border-control bg-surface px-3 text-sm text-foreground placeholder:text-subtle focus:border-primary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:h-10"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
                <label htmlFor="new-task-category" className="mb-1.5 block text-xs font-medium text-muted">Categoria <span className="font-normal text-subtle">(opcional)</span></label>
              <select
                id="new-task-category"
                value={task.category}
                onChange={(event) => setTask((current) => ({ ...current, category: event.target.value }))}
                className="h-11 min-w-0 w-full rounded-lg border border-control bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:h-10"
              >
                <option value="Pessoal">Pessoal</option>
                <option value="Estudos">Estudos</option>
                <option value="Trabalho">Trabalho</option>
              </select>
            </div>
            <div>
              <label htmlFor="new-task-time" className="mb-1.5 block text-xs font-medium text-muted">Horário <span aria-hidden="true">*</span> <span className="sr-only">obrigatório</span></label>
              <input
                id="new-task-time"
                type="time"
                value={task.time}
                onChange={(event) => setTask((current) => ({ ...current, time: event.target.value }))}
                required
                className="h-11 min-w-0 w-full rounded-lg border border-control bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:h-10"
              />
            </div>
          </div>
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t border-border pt-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 rounded-lg px-4 text-sm font-semibold text-muted transition-colors hover:bg-surface-hover hover:text-foreground md:min-h-9 md:px-3 md:text-xs"
          >
            Cancelar
          </button>
          <button type="submit" className="flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-background transition-colors hover:bg-primary-hover md:min-h-9 md:px-3 md:text-xs">
            <Plus size={14} /> Adicionar tarefa
          </button>
        </div>
      </form>
    </BottomSheet>
  )
}
