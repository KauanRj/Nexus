
import { memo, useState } from 'react'
import type { FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  CalendarDays,
  Clock3,
  Plus,
  Trash2,
} from 'lucide-react'
import { useAgendaStore } from '../../agenda/stores/agendaStore'
import { dashboardDataSource } from '../data/dashboardDataSource'
import AgendaEventForm from '../../agenda/components/AgendaEventForm'
import DataResultFeedback from '../../../shared/components/DataResultFeedback'
import OperationStatus from '../../../shared/components/OperationStatus'
import type { DataResult } from '../data/contracts'
import useDashboardCreateRequest from '../hooks/useDashboardCreateRequest'
import type { AgendaEventInput } from '../../agenda/schemas/agendaSchemas'

const emptyEvent: AgendaEventInput = { title: '', description: '', date: '', time: '' }

function AgendaCard({ order, visible, compactPair = false }: { order: number; visible: boolean; compactPair?: boolean }) {
  const events = useAgendaStore((state) => state.events)

  const [isCreating, setIsCreating] = useState(false)
  const [event, setEvent] = useState<AgendaEventInput>(emptyEvent)
  const [mutationResult, setMutationResult] = useState<DataResult | null>(null)
  const [operationStatus, setOperationStatus] = useState('')

  useDashboardCreateRequest('event', () => {
    setEvent(emptyEvent)
    setMutationResult(null)
    setIsCreating(true)
  })

  const createEvent = async () => {
    setOperationStatus('')
    const result = await dashboardDataSource.agenda.create({
      title: event.title.trim(),
      description: event.description.trim(),
      date: event.date,
      time: event.time,
    })
    setMutationResult(result.ok ? null : result)
    setOperationStatus(result.ok ? 'Evento adicionado à agenda.' : '')
    if (!result.ok) return

    setEvent(emptyEvent)
    setIsCreating(false)
  }

  function handleEventSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    void createEvent()
  }

  async function deleteEvent(eventId: string) {
    setOperationStatus('')
    const result = await dashboardDataSource.agenda.delete(eventId)
    setMutationResult(result.ok ? null : result)
    setOperationStatus(result.ok ? 'Evento excluído da agenda.' : '')
  }

  return (
    <section id="dashboard-agenda" style={{ order, display: visible ? undefined : 'none' }} className={`min-w-0 rounded-2xl border border-[#262626] bg-[#171717] p-3 md:p-5 md:col-span-1 xl:col-span-2 ${compactPair ? 'min-[360px]:col-span-2' : ''}`}>
      <OperationStatus message={operationStatus} />
      <div className="mb-3 flex items-center justify-between gap-2 md:mb-5">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <CalendarDays size={17} className="text-[#10B981]" />
            <h3 className="font-semibold text-[#EDEDED]">Agenda</h3>
          </div>
          <p className="hidden text-sm text-subtle md:block">
            Seus próximos compromissos
          </p>
        </div>

        <button
          type="button"
          onClick={() => { setMutationResult(null); setIsCreating(true) }}
          className="flex min-h-11 items-center gap-1.5 rounded-xl border border-[#262626] px-2.5 py-2 text-xs text-[#A3A3A3] transition hover:border-[#10B981]/40 hover:text-[#6EE7B7] md:min-h-9 md:gap-2 md:px-3 md:text-sm"
        >
          <Plus size={15} />
          <span className="md:hidden">Novo</span><span className="hidden md:inline">Novo evento</span>
        </button>
      </div>

      <AgendaEventForm open={isCreating} event={event} setEvent={setEvent} result={mutationResult} onClose={() => setIsCreating(false)} onSubmit={handleEventSubmit} />

      {!isCreating && <DataResultFeedback result={mutationResult} />}

      <ul aria-label="Lista de eventos da agenda" className="space-y-2 md:space-y-3">
        {events.length === 0 ? (
          <li className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#262626] py-8 text-center">
            <CalendarDays size={25} className="mb-3 text-[#525252]" />
            <p className="text-sm font-medium text-[#A3A3A3]">
              Nenhum evento agendado
            </p>
            <p className="mt-1 text-xs text-subtle">
              Seus próximos compromissos aparecerão aqui
            </p>
          </li>
        ) : (
          events.map((event) => (
            <motion.li
              key={event.id}
              data-search-id={`event:${event.id}`}
              layout
              className="flex items-start gap-2 rounded-xl border border-[#262626] bg-[#101010] p-2.5 md:gap-3 md:p-3"
            >
              <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-[#10B981]/10">
                <span className="text-xs font-semibold text-[#6EE7B7]">
                  {new Date(`${event.date}T12:00:00`).toLocaleDateString(
                    'pt-BR',
                    { day: '2-digit' },
                  )}
                </span>
                <span className="text-[10px] text-[#6EE7B7]">
                  {new Date(`${event.date}T12:00:00`)
                    .toLocaleDateString('pt-BR', { month: 'short' })
                    .replace('.', '')}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#EDEDED]">
                  {event.title}
                </p>

                {event.description && (
                  <p className="mt-1 hidden truncate text-xs text-subtle md:block">
                    {event.description}
                  </p>
                )}

                <div className="mt-2 flex items-center gap-1.5 text-xs text-[#A3A3A3]">
                  <Clock3 size={12} />
                  {event.time}
                  <span className="mx-1 text-[#525252]">•</span>
                  {new Date(`${event.date}T12:00:00`).toLocaleDateString(
                    'pt-BR',
                    { weekday: 'short' },
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => { void deleteEvent(event.id) }}
                aria-label={`Excluir evento ${event.title}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-subtle transition hover:bg-red-500/10 hover:text-red-400 md:h-9 md:w-9"
              >
                <Trash2 size={15} />
              </button>
            </motion.li>
          ))
        )}
      </ul>
    </section>
  )
}

export default memo(AgendaCard)
