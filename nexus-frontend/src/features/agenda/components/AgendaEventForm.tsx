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
          <p className="mt-1 text-xs text-[#737373]">Adicione um compromisso à sua agenda.</p>
          <div className="mt-3"><DataResultFeedback result={result} /></div>
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain">
          <input value={event.title} onChange={(change) => setEvent((current) => ({ ...current, title: change.target.value }))} placeholder="Título do evento" aria-label="Título do evento" className="min-h-11 w-full rounded-lg border border-[#262626] bg-[#101010] px-3 py-2 text-sm text-[#EDEDED] outline-none placeholder:text-[#737373] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/50 md:min-h-0" />
          <input value={event.description} onChange={(change) => setEvent((current) => ({ ...current, description: change.target.value }))} placeholder="Descrição (opcional)" aria-label="Descrição (opcional)" className="min-h-11 w-full rounded-lg border border-[#262626] bg-[#101010] px-3 py-2 text-sm text-[#EDEDED] outline-none placeholder:text-[#737373] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/50 md:min-h-0" />
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={event.date} onChange={(change) => setEvent((current) => ({ ...current, date: change.target.value }))} aria-label="Data do evento" className="min-h-11 min-w-0 rounded-lg border border-[#262626] bg-[#101010] px-3 py-2 text-sm text-[#A3A3A3] outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/50 md:min-h-0" />
            <input type="time" value={event.time} onChange={(change) => setEvent((current) => ({ ...current, time: change.target.value }))} aria-label="Horário do evento" className="min-h-11 min-w-0 rounded-lg border border-[#262626] bg-[#101010] px-3 py-2 text-sm text-[#A3A3A3] outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/50 md:min-h-0" />
          </div>
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t border-[#262626] pt-3">
          <button type="button" onClick={onClose} className="min-h-11 rounded-lg px-4 py-2 text-sm text-[#A3A3A3] transition hover:bg-[#202020] md:min-h-0 md:px-3">Cancelar</button>
          <button type="submit" disabled={!event.title.trim() || !event.date || !event.time} className="min-h-11 rounded-lg bg-[#10B981] px-4 py-2 text-sm font-medium text-[#101010] transition hover:bg-[#059669] disabled:cursor-not-allowed disabled:opacity-40 md:min-h-0 md:px-3">Salvar evento</button>
        </div>
      </form>
    </BottomSheet>
  )
}
