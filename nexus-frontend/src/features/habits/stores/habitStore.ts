import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Habit } from '../schemas/habitSchemas'
import { habitSchema, legacyHabitSchema } from '../schemas/habitSchemas'
import { createValidatedPersistStorage } from '../../../shared/persistence/validatedPersistStorage'

export type { Habit } from '../schemas/habitSchemas'

interface HabitState {
  habits: Habit[]
  createHabit: (title: string, time: string) => boolean
  toggleHabit: (habitId: string, date: string) => void
  deleteHabit: (habitId: string) => void
}

const habitPersistence = createValidatedPersistStorage<{ habits: Habit[] }, Habit>('nexus_habits', {
  schema: habitSchema,
  legacySchema: legacyHabitSchema,
  writeFormat: 'array',
})

export const getHabitPersistenceStatus = () => habitPersistence.getStatus()

export const useHabitStore = create<HabitState>()(
  persist(
    (set, get) => ({
      habits: [],
      createHabit: (title, time) => {
        const normalizedTitle = title.trim()
        if (!normalizedTitle || !time) return false

        set((state) => ({
          habits: [...state.habits, {
            id: crypto.randomUUID(),
            title: normalizedTitle,
            time,
            completedDates: [],
          }],
        }))
        return true
      },
      toggleHabit: (habitId, date) => {
        if (!get().habits.some((habit) => habit.id === habitId)) return
        set((state) => ({
          habits: state.habits.map((habit) => {
            if (habit.id !== habitId) return habit
            const completedToday = habit.completedDates.includes(date)
            return {
              ...habit,
              completedDates: completedToday
                ? habit.completedDates.filter((completedDate) => completedDate !== date)
                : [...habit.completedDates, date],
            }
          }),
        }))
      },
      deleteHabit: (habitId) => {
        if (!get().habits.some((habit) => habit.id === habitId)) return
        set((state) => ({ habits: state.habits.filter((habit) => habit.id !== habitId) }))
      },
    }),
    {
      name: 'nexus_habits',
      version: habitPersistence.currentVersion,
      storage: habitPersistence.storage,
      partialize: (state) => ({ habits: state.habits }),
    },
  ),
)
