import type { Dispatch, FormEvent, SetStateAction } from 'react'
import type { DataResult } from '../../../shared/data/dataResult'
import type { AgendaEventInput } from '../schemas/agendaSchemas'
import BottomSheet from '../../../shared/components/BottomSheet'
import DataResultFeedback from '../../../shared/components/DataResultFeedback'

interface AgendaEventFormProps {
  open: boolean
  event: AgendaEventInput
  setEvent: Dispatch<SetStateAction<AgendaEventInput>>
  result: DataResult | null
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export default function AgendaEventForm({ open, event, setEvent, result, onClose, onSubmit }: AgendaEventFormProps) {
  return (
    <BottomSheet open={open} onClose={onClose} labelledBy="new-agenda-event-title" panelClassName="md:max-w-md">
      <form onSubmit={onSubmit} aria-labelledby="new-agenda-event-title" className="flex max-h-[calc(100dvh-env(safe-area-inset-top)-2rem-env(safe-area-inset-bottom))] min-h-0 w-full flex-col p-4 md:max-h-[calc(100vh-2rem)] md:gap-3 md:p-6">
        <div className="shrink-0 pb-3 md:pb-0">
          <h2 id="new-agenda-event-title" className="text-base font-semibold text-[#EDEDED]">Novo evento</h2>
          <p className="mt-1 text-xs text-subtle">Adicione um compromisso à sua agenda.</p>
          <p id="agenda-event-required-help" className="mt-1 text-xs text-subtle">Título, data e horário são obrigatórios. Descrição é opcional.</p>
          <div className="mt-3"><DataResultFeedback result={result} /></div>
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain">
          <div>
            <label htmlFor="agenda-event-title" className="mb-1.5 block text-xs font-medium text-muted">Título <span aria-hidden="true">*</span></label>
            <input id="agenda-event-title" value={event.title} onChange={(change) => setEvent((current) => ({ ...current, title: change.target.value }))} placeholder="Ex: Consulta médica" required aria-describedby="agenda-event-required-help" className="min-h-11 w-full rounded-lg border border-control bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:min-h-0" />
          </div>
          <div>
            <label htmlFor="agenda-event-description" className="mb-1.5 block text-xs font-medium text-muted">Descrição <span className="font-normal text-subtle">(opcional)</span></label>
            <input id="agenda-event-description" value={event.description} onChange={(change) => setEvent((current) => ({ ...current, description: change.target.value }))} placeholder="Detalhes adicionais" className="min-h-11 w-full rounded-lg border border-control bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:min-h-0" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="agenda-event-date" className="mb-1.5 block text-xs font-medium text-muted">Data <span aria-hidden="true">*</span></label>
              <input id="agenda-event-date" type="date" value={event.date} onChange={(change) => setEvent((current) => ({ ...current, date: change.target.value }))} required aria-describedby="agenda-event-required-help" className="min-h-11 min-w-0 w-full rounded-lg border border-control bg-background px-3 py-2 text-sm text-muted outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:min-h-0" />
            </div>
            <div>
              <label htmlFor="agenda-event-time" className="mb-1.5 block text-xs font-medium text-muted">Horário <span aria-hidden="true">*</span></label>
              <input id="agenda-event-time" type="time" value={event.time} onChange={(change) => setEvent((current) => ({ ...current, time: change.target.value }))} required aria-describedby="agenda-event-required-help" className="min-h-11 min-w-0 w-full rounded-lg border border-control bg-background px-3 py-2 text-sm text-muted outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:min-h-0" />
            </div>
          </div>
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t border-border pt-3">
          <button type="button" onClick={onClose} className="min-h-11 rounded-lg px-4 py-2 text-sm text-muted transition hover:bg-surface-hover md:min-h-0 md:px-3">Cancelar</button>
          <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-background transition hover:bg-primary-hover md:min-h-0 md:px-3">Salvar evento</button>
        </div>
      </form>
    </BottomSheet>
  )
}
