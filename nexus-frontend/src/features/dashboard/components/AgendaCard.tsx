
import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import {
  CalendarDays,
  Clock3,
  Plus,
  Trash2,
} from 'lucide-react'

type AgendaEvent = {
  id: string
  title: string
  description: string
  date: string
  time: string
}

export default function AgendaCard() {
  const [events, setEvents] = useState<AgendaEvent[]>(() => {
    try {
      const savedEvents = localStorage.getItem('nexus_agenda')
      return savedEvents ? JSON.parse(savedEvents) : []
    } catch {
      return []
    }
  })

  const [isCreating, setIsCreating] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')

  useEffect(() => {
    localStorage.setItem('nexus_agenda', JSON.stringify(events))
  }, [events])

  const createEvent = () => {
    if (!title.trim() || !date || !time) return

    const newEvent: AgendaEvent = {
      id: crypto.randomUUID(),
      title: title.trim(),
      description: description.trim(),
      date,
      time,
    }

    setEvents((currentEvents) =>
      [...currentEvents, newEvent].sort(
        (a, b) =>
          new Date(`${a.date}T${a.time}`).getTime() -
          new Date(`${b.date}T${b.time}`).getTime(),
      ),
    )

    setTitle('')
    setDescription('')
    setDate('')
    setTime('')
    setIsCreating(false)
  }

  const deleteEvent = (eventId: string) => {
    setEvents((currentEvents) =>
      currentEvents.filter((event) => event.id !== eventId),
    )
  }

  return (
    <section className="rounded-2xl border border-[#262626] bg-[#171717] p-5 xl:col-span-2">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <CalendarDays size={17} className="text-[#10B981]" />
            <h2 className="font-semibold text-[#EDEDED]">Agenda</h2>
          </div>
          <p className="text-sm text-[#737373]">
            Seus próximos compromissos
          </p>
        </div>

        <button
          onClick={() => setIsCreating((current) => !current)}
          className="flex items-center gap-2 rounded-xl border border-[#262626] px-3 py-2 text-sm text-[#A3A3A3] transition hover:border-[#10B981]/40 hover:text-[#6EE7B7]"
        >
          <Plus size={15} />
          Novo evento
        </button>
      </div>

      {isCreating && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mb-5 space-y-3 overflow-hidden rounded-xl border border-[#262626] bg-[#101010] p-4"
        >
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Título do evento"
            className="w-full rounded-lg border border-[#262626] bg-[#171717] px-3 py-2 text-sm text-[#EDEDED] outline-none placeholder:text-[#737373] focus:border-[#10B981]"
          />

          <input
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Descrição (opcional)"
            className="w-full rounded-lg border border-[#262626] bg-[#171717] px-3 py-2 text-sm text-[#EDEDED] outline-none placeholder:text-[#737373] focus:border-[#10B981]"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="min-w-0 rounded-lg border border-[#262626] bg-[#171717] px-3 py-2 text-sm text-[#A3A3A3] outline-none focus:border-[#10B981]"
            />

            <input
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              className="min-w-0 rounded-lg border border-[#262626] bg-[#171717] px-3 py-2 text-sm text-[#A3A3A3] outline-none focus:border-[#10B981]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              onClick={() => setIsCreating(false)}
              className="rounded-lg px-3 py-2 text-sm text-[#A3A3A3] transition hover:bg-[#202020]"
            >
              Cancelar
            </button>

            <button
              onClick={createEvent}
              disabled={!title.trim() || !date || !time}
              className="rounded-lg bg-[#10B981] px-3 py-2 text-sm font-medium text-[#101010] transition hover:bg-[#059669] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Salvar evento
            </button>
          </div>
        </motion.div>
      )}

      <div className="space-y-3">
        {events.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#262626] py-8 text-center">
            <CalendarDays size={25} className="mb-3 text-[#525252]" />
            <p className="text-sm font-medium text-[#A3A3A3]">
              Nenhum evento agendado
            </p>
            <p className="mt-1 text-xs text-[#737373]">
              Seus próximos compromissos aparecerão aqui
            </p>
          </div>
        ) : (
          events.map((event) => (
            <motion.div
              key={event.id}
              layout
              className="flex items-start gap-3 rounded-xl border border-[#262626] bg-[#101010] p-3"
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
                  <p className="mt-1 truncate text-xs text-[#737373]">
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
                onClick={() => deleteEvent(event.id)}
                aria-label={`Excluir evento ${event.title}`}
                className="rounded-lg p-2 text-[#737373] transition hover:bg-red-500/10 hover:text-red-400"
              >
                <Trash2 size={15} />
              </button>
            </motion.div>
          ))
        )}
      </div>
    </section>
  )
}
