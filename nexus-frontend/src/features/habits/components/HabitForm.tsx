import type { Dispatch, FormEvent, SetStateAction } from 'react'
import type { DataResult } from '../../../shared/data/dataResult'
import type { HabitInput } from '../schemas/habitSchemas'
import BottomSheet from '../../../shared/components/BottomSheet'
import DataResultFeedback from '../../../shared/components/DataResultFeedback'

interface HabitFormProps {
  open: boolean
  habit: HabitInput
  setHabit: Dispatch<SetStateAction<HabitInput>>
  result: DataResult | null
  onClose: () => void
  onCancel: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export default function HabitForm({ open, habit, setHabit, result, onClose, onCancel, onSubmit }: HabitFormProps) {
  return (
    <BottomSheet open={open} onClose={onClose} labelledBy="new-habit-title" panelClassName="md:max-w-md">
      <form onSubmit={onSubmit} aria-labelledby="new-habit-title" className="flex max-h-[calc(100dvh-env(safe-area-inset-top)-2rem-env(safe-area-inset-bottom))] min-h-0 w-full flex-col p-4 md:max-h-[calc(100vh-2rem)] md:gap-4 md:p-6">
        <div className="shrink-0 pb-3 md:pb-0">
          <h2 id="new-habit-title" className="text-base font-semibold">Novo hábito</h2>
          <p className="mt-1 text-xs text-muted">Defina um hábito para acompanhar sua consistência.</p>
          <div className="mt-3"><DataResultFeedback result={result} /></div>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain">
          <div>
            <label htmlFor="new-habit-name" className="mb-1.5 block text-xs font-medium text-muted">Nome do hábito <span aria-hidden="true">*</span> <span className="sr-only">obrigatório</span></label>
            <input id="new-habit-name" type="text" placeholder="Ex: Ler 20 minutos..." value={habit.title} onChange={(event) => setHabit((current) => ({ ...current, title: event.target.value }))} maxLength={80} required className="h-11 w-full rounded-lg border border-control bg-background px-3 text-sm text-foreground placeholder:text-subtle focus:border-primary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:h-10" />
          </div>
          <div>
            <label htmlFor="new-habit-time" className="mb-1.5 block text-xs font-medium text-muted">Horário <span aria-hidden="true">*</span> <span className="sr-only">obrigatório</span></label>
            <input id="new-habit-time" type="time" value={habit.time} onChange={(event) => setHabit((current) => ({ ...current, time: event.target.value }))} required className="h-11 w-full rounded-lg border border-control bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:h-10" />
          </div>
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t border-border pt-3">
          <button type="button" onClick={onCancel} className="min-h-11 rounded-lg px-4 text-sm font-semibold text-muted hover:bg-surface-hover md:min-h-9 md:px-3 md:text-xs">Cancelar</button>
          <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-background hover:bg-primary-hover md:min-h-9 md:px-3 md:text-xs">Adicionar</button>
        </div>
      </form>
    </BottomSheet>
  )
}
