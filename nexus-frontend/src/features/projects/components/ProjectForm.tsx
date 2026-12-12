import type { Dispatch, FormEvent, SetStateAction } from 'react'
import { Check } from 'lucide-react'
import type { DataResult } from '../../../shared/data/dataResult'
import type { ProjectInput } from '../schemas/projectSchemas'
import { projectStatusSchema } from '../schemas/projectSchemas'
import { PROJECT_COLORS } from '../constants/projectColors'
import BottomSheet from '../../../shared/components/BottomSheet'
import DataResultFeedback from '../../../shared/components/DataResultFeedback'

interface ProjectFormProps {
  open: boolean
  editing: boolean
  form: ProjectInput
  setForm: Dispatch<SetStateAction<ProjectInput>>
  result: DataResult | null
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export default function ProjectForm({ open, editing, form, setForm, result, onClose, onSubmit }: ProjectFormProps) {
  return (
    <BottomSheet open={open} onClose={onClose} labelledBy="project-form-title" panelClassName="md:max-w-lg">
      <form onSubmit={onSubmit} aria-labelledby="project-form-title" className="flex max-h-[calc(100dvh-env(safe-area-inset-top)-2rem-env(safe-area-inset-bottom))] min-h-0 w-full flex-col p-4 md:max-h-[calc(100vh-2rem)] md:gap-4 md:p-6">
        <div className="shrink-0 pb-3 md:pb-0">
          <h2 id="project-form-title" className="text-base font-semibold">{editing ? 'Editar projeto' : 'Novo projeto'}</h2>
          <p className="mt-1 text-xs text-muted">Organize os detalhes e acompanhe o andamento.</p>
          <div className="mt-3"><DataResultFeedback result={result} /></div>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain">
          <div>
            <label htmlFor="project-name" className="mb-1.5 block text-xs font-medium text-muted">Nome <span aria-hidden="true">*</span> <span className="sr-only">obrigatório</span></label>
            <input
              id="project-name"
              required
              maxLength={80}
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="Ex: Novo portfólio"
              className="h-11 w-full rounded-lg border border-control bg-background px-3 text-sm text-foreground placeholder:text-subtle focus:border-primary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:h-10"
            />
          </div>
          <div>
            <label htmlFor="project-description" className="mb-1.5 block text-xs font-medium text-muted">Descrição <span className="font-normal text-subtle">(opcional)</span></label>
            <textarea
              id="project-description"
              rows={2}
              maxLength={240}
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              placeholder="Sobre o que é este projeto?"
              className="min-h-20 w-full resize-y rounded-lg border border-control bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-subtle focus:border-primary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="project-status" className="mb-1.5 block text-xs font-medium text-muted">Status</label>
              <select
                id="project-status"
                value={form.status}
                onChange={(event) => {
                  const status = projectStatusSchema.safeParse(event.target.value)
                  if (status.success) setForm((current) => ({ ...current, status: status.data }))
                }}
                className="h-11 w-full rounded-lg border border-control bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:h-10"
              >
                <option value="active">Em andamento</option>
                <option value="paused">Pausado</option>
                <option value="completed">Concluído</option>
              </select>
            </div>
            <div>
              <label htmlFor="project-due-date" className="mb-1.5 block text-xs font-medium text-muted">Prazo (opcional)</label>
              <input
                id="project-due-date"
                type="date"
                value={form.dueDate ?? ''}
                onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value || undefined }))}
                className="h-11 w-full rounded-lg border border-control bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:h-10"
              />
            </div>
          </div>

          <fieldset>
            <legend className="mb-2 text-xs font-medium text-muted">Cor do projeto</legend>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {PROJECT_COLORS.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  onClick={() => setForm((current) => ({ ...current, color: color.value }))}
                  aria-label={`Cor ${color.label}${form.color === color.value ? ', selecionada' : ''}`}
                  title={color.label}
                  aria-pressed={form.color === color.value}
                  className={`relative flex aspect-square min-h-11 min-w-0 items-center justify-center rounded-full border-2 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${form.color === color.value ? 'border-foreground ring-2 ring-primary ring-offset-2 ring-offset-surface' : 'border-transparent hover:scale-105'}`}
                >
                  <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full shadow-inner" style={{ backgroundColor: color.hex }}>
                    {form.color === color.value && <Check size={16} className="text-white drop-shadow" strokeWidth={3} />}
                  </span>
                  <span className="sr-only">{color.label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="project-progress" className="text-xs font-medium text-muted">Progresso</label>
              <span className="text-xs font-semibold tabular-nums text-primary">{form.progress}%</span>
            </div>
            <input
              id="project-progress"
              type="range"
              min={0}
              max={100}
              step={1}
              value={form.progress}
              onChange={(event) => setForm((current) => ({ ...current, progress: Number(event.target.value) }))}
              className="h-8 w-full cursor-pointer accent-emerald-500 md:h-2"
            />
          </div>
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t border-border pt-3">
          <button type="button" onClick={onClose} className="min-h-11 rounded-lg px-4 text-sm font-semibold text-muted hover:bg-surface-hover md:min-h-9 md:px-3 md:text-xs">Cancelar</button>
          <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-background transition-colors hover:bg-primary-hover md:min-h-9 md:px-3 md:text-xs">
            {editing ? 'Salvar alterações' : 'Criar projeto'}
          </button>
        </div>
      </form>
    </BottomSheet>
  )
}
