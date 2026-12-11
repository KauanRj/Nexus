import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Note } from '../schemas/noteSchemas'
import { legacyNoteSchema, noteSchema } from '../schemas/noteSchemas'
import { createValidatedPersistStorage } from '../../../shared/persistence/validatedPersistStorage'

export type { Note } from '../schemas/noteSchemas'

interface NoteState {
  notes: Note[]
  addNote: (content: string) => boolean
  updateNote: (noteId: string, content: string) => boolean
  deleteNote: (noteId: string) => void
}

const notePersistence = createValidatedPersistStorage<{ notes: Note[] }, Note>('nexus_notes', {
  schema: noteSchema,
  legacySchema: legacyNoteSchema,
  writeFormat: 'zustand',
})

export const getNotePersistenceStatus = () => notePersistence.getStatus()

export const useNoteStore = create<NoteState>()(
  persist(
    (set, get) => ({
      notes: [],
      addNote: (content) => {
        const normalizedContent = content.trim()
        if (!normalizedContent) return false

        const createdAt = new Date().toISOString()

        const note: Note = {
          id: crypto.randomUUID(),
          content: normalizedContent,
          createdAt,
          updatedAt: createdAt,
        }

        set((state) => ({ notes: [note, ...state.notes] }))
        return true
      },
      updateNote: (noteId, content) => {
        const normalizedContent = content.trim()
        if (!normalizedContent) return false
        const currentNote = get().notes.find((note) => note.id === noteId)
        if (!currentNote) return false
        if (currentNote.content === normalizedContent) return true

        const updatedAt = new Date().toISOString()
        set((state) => {
          return {
            notes: state.notes
              .map((note) => note.id === noteId
                ? { ...note, content: normalizedContent, updatedAt }
                : note)
              .sort((a, b) =>
                new Date(b.updatedAt ?? b.createdAt).getTime()
                - new Date(a.updatedAt ?? a.createdAt).getTime(),
              ),
          }
        })
        return true
      },
      deleteNote: (noteId) => {
        if (!get().notes.some((note) => note.id === noteId)) return
        set((state) => ({ notes: state.notes.filter((note) => note.id !== noteId) }))
      },
    }),
    {
      name: 'nexus_notes',
      version: notePersistence.currentVersion,
      storage: notePersistence.storage,
      partialize: (state) => ({ notes: state.notes }),
    },
  ),
)
