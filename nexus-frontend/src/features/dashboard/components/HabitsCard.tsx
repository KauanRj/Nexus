import { memo, useState } from 'react'
import {
  Flame,
  ChevronDown,
  Plus,
  Check,
  Clock3,
  Trash2,
  Target,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useHabitStore } from '../../habits/stores/habitStore'
import { dashboardDataSource } from '../data/dashboardDataSource'
import HabitForm from '../../habits/components/HabitForm'
import DataResultFeedback from '../../../shared/components/DataResultFeedback'
import OperationStatus from '../../../shared/components/OperationStatus'
import type { DataResult } from '../data/contracts'
import useDashboardCreateRequest from '../hooks/useDashboardCreateRequest'
import type { HabitInput } from '../../habits/schemas/habitSchemas'
import {
  calculateBestStreak,
  calculateCurrentStreak,
  getLastSevenDays,
  getTodayDate,
} from '../../habits/utils/habitDates'

function HabitsCard({ order, visible, compactPair = false, detailsOpen = false, expandedGrid = false, onToggleDetails }: { order: number; visible: boolean; compactPair?: boolean; detailsOpen?: boolean; expandedGrid?: boolean; onToggleDetails: () => void }) {
  const habits = useHabitStore((state) => state.habits)

  const [showForm, setShowForm] = useState(false)
  const [mutationResult, setMutationResult] = useState<DataResult | null>(null)
  const [operationStatus, setOperationStatus] = useState('')

  const [newHabit, setNewHabit] = useState<HabitInput>({
    title: '',
    time: '',
  })

  useDashboardCreateRequest('habit', () => {
    setNewHabit({ title: '', time: '' })
    setMutationResult(null)
    setShowForm(true)
  })

  async function toggleHabit(habitId: string) {
    setOperationStatus('')
    const wasCompleted = habits.find((habit) => habit.id === habitId)?.completedDates.includes(getTodayDate()) ?? false
    const result = await dashboardDataSource.habits.toggleDay(habitId, getTodayDate())
    setMutationResult(result.ok ? null : result)
    setOperationStatus(result.ok ? (wasCompleted ? 'Registro de hábito desfeito.' : 'Hábito registrado hoje.') : '')
  }

  const completedTodayCount = habits.filter((habit) =>
    habit.completedDates.includes(getTodayDate()),
  ).length
  
  const habitProgress =
    habits.length > 0
      ? Math.round((completedTodayCount / habits.length) * 100)
      : 0

  
  const bestStreak = habits.reduce(
    (best, habit) =>
      Math.max(best, calculateBestStreak(habit.completedDates)),
    0,
  )
  async function handleCreateHabit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setOperationStatus('')

    const result = await dashboardDataSource.habits.create(newHabit)
    setMutationResult(result.ok ? null : result)
    setOperationStatus(result.ok ? 'Hábito adicionado.' : '')
    if (!result.ok) return

    setNewHabit({ title: '', time: '' })
    setShowForm(false)
  }

  async function handleDeleteHabit(habitId: string) {
    setOperationStatus('')
    const result = await dashboardDataSource.habits.delete(habitId)
    setMutationResult(result.ok ? null : result)
    setOperationStatus(result.ok ? 'Hábito excluído.' : '')
  }

  return (
    <motion.section
      id="dashboard-habits"
      style={{ order, display: visible ? undefined : 'none' }}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={`flex min-w-0 flex-col rounded-2xl border border-border bg-surface p-3 transition-all duration-300 hover:border-border-hover md:p-5 ${compactPair ? (expandedGrid ? 'min-[360px]:col-span-2 md:col-span-1' : 'min-[360px]:col-span-1 md:col-span-1') : ''}`}
    >
      <OperationStatus message={operationStatus} />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10">
            <Flame size={19} className="text-orange-400" />
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-semibold">Meus hábitos</h3>
            <p className="mt-0.5 hidden text-xs text-muted md:block">
              Construa sua consistência diária
            </p>
          </div>
        </div>

        <Target size={18} className="hidden text-primary md:block" />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 md:mt-6">
        <div>
          <p className="hidden text-xs text-muted md:block">Hábitos cadastrados</p>
          <p className="font-heading text-2xl font-bold tabular-nums md:mt-1 md:text-3xl">
            {String(habits.length).padStart(2, '0')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => { setMutationResult(null); setShowForm(true) }}
          className="hidden min-h-11 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-[11px] font-semibold text-background transition-colors hover:bg-primary-hover md:flex md:min-h-9 md:gap-2 md:px-3 md:text-xs"
        >
          <Plus size={15} />
          <span className="md:hidden">Novo</span><span className="hidden md:inline">Novo hábito</span>
        </button>
      </div>
      <div className={`${detailsOpen ? 'block' : 'hidden'} mt-4 md:mt-5 md:block`}>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium text-muted">
            Progresso de hoje
          </span>
      
          <span className="text-xs font-semibold text-primary tabular-nums">
            {completedTodayCount}/{habits.length} hábitos · {habitProgress}%
          </span>
        </div>
      
        <div
          className="h-2 overflow-hidden rounded-full bg-border"
          role="progressbar"
          aria-label="Progresso diário dos hábitos"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={habitProgress}
          aria-valuetext={habits.length === 0
            ? 'Nenhum hábito cadastrado'
            : `${completedTodayCount} de ${habits.length} hábitos concluídos hoje`}
        >
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${habitProgress}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="h-full rounded-full bg-primary"
          />
        </div>
      </div>
      <div className={`${detailsOpen ? 'flex' : 'hidden'} mt-4 items-center justify-between rounded-xl border border-border bg-background/50 px-3 py-3 md:flex`}>
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/10">
            <Flame size={17} className="text-orange-400" />
          </div>

          <div>
            <p className="text-xs font-semibold">
              Melhor sequência
            </p>
            <p className="mt-0.5 text-[11px] text-muted">
              Seu recorde de consistência
            </p>
          </div>
        </div>

        <span className="font-heading text-lg font-bold tabular-nums text-orange-400">
          {bestStreak} {bestStreak === 1 ? 'dia' : 'dias'}
        </span>
      </div>
      <button type="button" onClick={onToggleDetails} aria-expanded={detailsOpen} className="mt-3 flex min-h-11 items-center justify-center gap-1 rounded-lg text-xs font-medium text-primary transition-colors hover:bg-primary/5 md:hidden">
        {detailsOpen ? 'Ocultar detalhes' : 'Ver detalhes'}
        <ChevronDown size={14} className={`transition-transform ${detailsOpen ? 'rotate-180' : ''}`} />
      </button>
      {detailsOpen && (
        <button type="button" onClick={() => { setMutationResult(null); setShowForm(true) }} className="mt-1 flex min-h-11 items-center justify-center gap-1 rounded-lg text-xs font-medium text-muted hover:bg-surface-hover md:hidden">
          <Plus size={14} /> Novo hábito
        </button>
      )}
      <HabitForm
        open={showForm}
        habit={newHabit}
        setHabit={setNewHabit}
        result={mutationResult}
        onClose={() => setShowForm(false)}
        onCancel={() => { setShowForm(false); setMutationResult(null) }}
        onSubmit={handleCreateHabit}
      />

      {!showForm && <DataResultFeedback result={mutationResult} />}

      <ul aria-label="Lista de hábitos" className={`${detailsOpen ? 'flex' : 'hidden'} mt-3 flex-1 flex-col gap-2 md:mt-5 md:flex`}>
        {habits.length === 0 ? (
          <li className="my-auto flex min-h-[120px] flex-col items-center justify-center rounded-xl border border-dashed border-border p-3 text-center md:min-h-[190px] md:p-5">
            <Target size={22} className="mx-auto text-subtle" />

            <p className="mt-2 text-sm font-medium">
              Nenhum hábito cadastrado
            </p>

            <p className="mt-1 text-xs text-muted">
              Comece criando seu primeiro hábito.
            </p>
          </li>
        ) : (
          habits.map((habit) => (
            <li
              key={habit.id}
              data-search-id={`habit:${habit.id}`}
              className="flex items-start gap-2 rounded-xl bg-background/60 p-2 md:gap-3 md:p-3"
            >
              <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted md:flex">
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
                        {calculateCurrentStreak(habit.completedDates)}
                      </span>
                    </div>
                  </div>

                  <p className="mt-0.5 text-xs text-muted">
                    {habit.time}
                  </p>

                  {/* Histórico dos últimos 7 dias */}
                  <ul aria-label={`Últimos sete dias de ${habit.title}`} className={`${detailsOpen ? 'flex' : 'hidden'} mt-3 items-center gap-2 md:flex`}>
                    {getLastSevenDays().map((day) => {
                      const completed = habit.completedDates.includes(day.key)
                    
                      return (
                        <li
                          key={day.key}
                          className="flex flex-1 flex-col items-center gap-1.5"
                        >
                          <span className="text-[10px] capitalize text-muted">
                            {day.label}
                          </span>
                    
                          <div
                            role="img"
                            aria-label={`${day.label}: ${completed ? 'Concluído' : 'Pendente'}`}
                            className={`h-2 w-full rounded-full transition-colors ${
                              completed ? 'bg-primary' : 'bg-border'
                            }`}
                            title={`${day.label}: ${completed ? 'Concluído' : 'Pendente'}`}
                          />
                        </li>
                      )
                    })}
                  </ul>
              </div>
              {(() => {
                  const completedToday = habit.completedDates.includes(getTodayDate())

                  return (
                    <button
                      type="button"
                      onClick={() => toggleHabit(habit.id)}
                      aria-label={`${completedToday ? 'Desmarcar' : 'Concluir'} hábito: ${habit.title}`}
                      aria-pressed={completedToday}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-all md:h-9 md:w-9 ${
                        completedToday
                          ? 'border-primary bg-primary text-background'
                          : 'border-control text-muted hover:border-primary hover:text-primary'
                      }`}
                    >
                      <Check size={17} />
                    </button>
                  )
                })()}
                <button
                  type="button"
                  onClick={() => { void handleDeleteHabit(habit.id) }}
                  aria-label={`Excluir hábito: ${habit.title}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-500/10 hover:text-red-400 md:h-9 md:w-9"
                >
                  <Trash2 size={16} />
                </button>
            </li>
          ))
        )}
      </ul>
    </motion.section>
  )
}

export default memo(HabitsCard)
