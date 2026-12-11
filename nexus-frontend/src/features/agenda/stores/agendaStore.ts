import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AgendaEvent, AgendaEventInput } from '../schemas/agendaSchemas'
import { agendaEventSchema, legacyAgendaEventSchema } from '../schemas/agendaSchemas'
import { createValidatedPersistStorage } from '../../../shared/persistence/validatedPersistStorage'

export type { AgendaEvent, AgendaEventInput } from '../schemas/agendaSchemas'

interface AgendaState {
  events: AgendaEvent[]
  createEvent: (input: AgendaEventInput) => boolean
  deleteEvent: (eventId: string) => void
}

const agendaPersistence = createValidatedPersistStorage<{ events: AgendaEvent[] }, AgendaEvent>('nexus_agenda', {
  schema: agendaEventSchema,
  legacySchema: legacyAgendaEventSchema,
  writeFormat: 'array',
})

export const getAgendaPersistenceStatus = () => agendaPersistence.getStatus()

export const useAgendaStore = create<AgendaState>()(
  persist(
    (set, get) => ({
      events: [],
      createEvent: (input) => {
        const title = input.title.trim()
        if (!title || !input.date || !input.time) return false

        const event: AgendaEvent = {
          ...input,
          title,
          description: input.description.trim(),
          id: crypto.randomUUID(),
        }

        set((state) => ({
          events: [...state.events, event].sort((a, b) =>
            new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime(),
          ),
        }))
        return true
      },
      deleteEvent: (eventId) => {
        if (!get().events.some((event) => event.id === eventId)) return
        set((state) => ({ events: state.events.filter((event) => event.id !== eventId) }))
      },
    }),
    {
      name: 'nexus_agenda',
      version: agendaPersistence.currentVersion,
      storage: agendaPersistence.storage,
      partialize: (state) => ({ events: state.events }),
    },
  ),
)
