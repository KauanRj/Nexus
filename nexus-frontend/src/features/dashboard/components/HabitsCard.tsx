import { useEffect, useState } from 'react'
import {
  Flame,
  Plus,
  Check,
  Clock3,
  Trash2,
  Target,
} from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'

type Habit = {
  id: string
  title: string
  time: string
  completedDates: string[]
}
function getTodayDate() {
  const today = new Date()

  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}
function getDateString(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}


function HabitsCard() {
  const [habits, setHabits] = useState<Habit[]>(() => {
    try {
      const savedHabits = localStorage.getItem('nexus_habits')

      return savedHabits ? JSON.parse(savedHabits) : []
    } catch {
      return []
    }
  })

  const [showForm, setShowForm] = useState(false)

  const [newHabit, setNewHabit] = useState({
    title: '',
    time: '',
  })

  useEffect(() => {
    localStorage.setItem('nexus_habits', JSON.stringify(habits))
  }, [habits])

  function toggleHabit(habitId: string) {
  const today = getTodayDate()

  setHabits((currentHabits) =>
    currentHabits.map((habit) => {
      if (habit.id !== habitId) {
        return habit
      }

      const completedToday = habit.completedDates.includes(today)

      return {
        ...habit,
        completedDates: completedToday
          ? habit.completedDates.filter((date) => date !== today)
          : [...habit.completedDates, today],
      }
    }),
  )
}

  function calculateStreak(completedDates: string[]) {
    const completed = new Set(completedDates)
  
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
  
    const currentDate = completed.has(getTodayDate()) ? today : yesterday
    let streak = 0
  
    while (completed.has(
      `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`
    )) {
      streak++
      currentDate.setDate(currentDate.getDate() - 1)
    }
  
    return streak
  }

    function getLastSevenDays() {
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date()
      date.setDate(date.getDate() - (6 - index))
  
      return {
        key: getDateString(date),
        label: date.toLocaleDateString('pt-BR', {
          weekday: 'short',
        }).replace('.', ''),
      }
    })
  }
  const completedTodayCount = habits.filter((habit) =>
    habit.completedDates.includes(getTodayDate()),
  ).length
  
  const habitProgress =
    habits.length > 0
      ? Math.round((completedTodayCount / habits.length) * 100)
      : 0

  

  function handleCreateHabit(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault()

  if (!newHabit.title.trim() || !newHabit.time) {
    return
  }

  const habit: Habit = {
    id: crypto.randomUUID(),
    title: newHabit.title.trim(),
    time: newHabit.time,
    completedDates: [],
  }

  setHabits((currentHabits) => [...currentHabits, habit])

  setNewHabit({
    title: '',
    time: '',
  })

  setShowForm(false)
}

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col rounded-2xl border border-border bg-surface p-5 transition-all duration-300 hover:border-border-hover"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10">
            <Flame size={19} className="text-orange-400" />
          </div>

          <div>
            <h3 className="text-sm font-semibold">Meus hábitos</h3>
            <p className="mt-0.5 text-xs text-muted">
              Construa sua consistência diária
            </p>
          </div>
        </div>

        <Target size={18} className="text-primary" />
      </div>

      <div className="mt-6 flex items-center justify-between">
        <div>
          <p className="text-xs text-muted">Hábitos cadastrados</p>
          <p className="mt-1 font-heading text-3xl font-bold tabular-nums">
            {String(habits.length).padStart(2, '0')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((current) => !current)}
          className="flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-background transition-colors hover:bg-primary-hover"
        >
          <Plus size={15} />
          Novo hábito
        </button>
      </div>
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium text-muted">
            Progresso de hoje
          </span>
      
          <span className="text-xs font-semibold text-primary tabular-nums">
            {completedTodayCount}/{habits.length} hábitos · {habitProgress}%
          </span>
        </div>
      
        <div className="h-2 overflow-hidden rounded-full bg-border">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${habitProgress}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="h-full rounded-full bg-primary"
          />
        </div>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleCreateHabit}
              className="mt-5 space-y-3 overflow-hidden"
            >
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">
                Nome do hábito
              </label>

              <input
                type="text"
                placeholder="Ex: Ler 20 minutos..."
                value={newHabit.title}
                onChange={(event) =>
                  setNewHabit((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                maxLength={80}
                required
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-subtle focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted">
                Horário
              </label>

              <input
                type="time"
                value={newHabit.time}
                onChange={(event) =>
                  setNewHabit((current) => ({
                    ...current,
                    time: event.target.value,
                  }))
                }
                required
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="h-9 rounded-lg px-3 text-xs font-semibold text-muted hover:bg-surface-hover"
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-background hover:bg-primary-hover"
              >
                Adicionar
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="mt-5 flex flex-1 flex-col gap-2">
        {habits.length === 0 ? (
          <div className="flex min-h-[160px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border p-5 text-center">
            <Target size={22} className="mx-auto text-subtle" />

            <p className="mt-2 text-sm font-medium">
              Nenhum hábito cadastrado
            </p>

            <p className="mt-1 text-xs text-muted">
              Comece criando seu primeiro hábito.
            </p>
          </div>
        ) : (
          habits.map((habit) => (
            <div
              key={habit.id}
              className="flex items-start gap-3 rounded-xl bg-background/60 p-3"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted">
                <Clock3 size={16} />
              </div>

              <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium">
                      {habit.title}
                    </p>

                    <div className="flex shrink-0 items-center gap-1 text-xs text-orange-400">
                      <Flame size={14} />
                      <span className="font-semibold tabular-nums">
                        {calculateStreak(habit.completedDates)}
                      </span>
                    </div>
                  </div>

                  <p className="mt-0.5 text-xs text-muted">
                    {habit.time}
                  </p>

                  {/* Histórico dos últimos 7 dias */}
                  <div className="mt-3 flex items-center gap-2">
                    {getLastSevenDays().map((day) => {
                      const completed = habit.completedDates.includes(day.key)
                    
                      return (
                        <div
                          key={day.key}
                          className="flex flex-1 flex-col items-center gap-1.5"
                        >
                          <span className="text-[10px] capitalize text-muted">
                            {day.label}
                          </span>
                    
                          <div
                            className={`h-2 w-full rounded-full transition-colors ${
                              completed ? 'bg-primary' : 'bg-border'
                            }`}
                            title={`${day.label}: ${completed ? 'Concluído' : 'Pendente'}`}
                          />
                        </div>
                      )
                    })}
                  </div>
                </div>
              <div className="flex shrink-0 items-center gap-1 text-xs text-orange-400">
                <Flame size={14} />
                <span className="font-semibold tabular-nums">
                  {calculateStreak(habit.completedDates)}
                </span>
              </div>

              {(() => {
                  const completedToday = habit.completedDates.includes(getTodayDate())

                  return (
                    <button
                      type="button"
                      onClick={() => toggleHabit(habit.id)}
                      aria-label={completedToday ? 'Desmarcar hábito' : 'Concluir hábito'}
                      aria-pressed={completedToday}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-all ${
                        completedToday
                          ? 'border-primary bg-primary text-background'
                          : 'border-border text-muted hover:border-primary hover:text-primary'
                      }`}
                    >
                      <Check size={17} />
                    </button>
                  )
                })()}
                <button
                  type="button"
                  onClick={() =>
                    setHabits((currentHabits) =>
                      currentHabits.filter((item) => item.id !== habit.id),
                    )
                  }
                  aria-label="Excluir hábito"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 size={16} />
                </button>
            </div>
          ))
        )}
      </div>
    </motion.section>
  )
}

export default HabitsCard
