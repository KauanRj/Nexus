import { memo } from 'react'
import { motion } from 'motion/react'
import { CheckCircle2 } from 'lucide-react'
import { useTaskStore } from '../../tasks/stores/taskStore'
import { calculateTaskSummary } from '../utils/taskSummary'

function TaskSummaryCard({ order, visible, compactPair = false }: { order: number; visible: boolean; compactPair?: boolean }) {
  const tasks = useTaskStore((state) => state.tasks)
  const { total: totalTasks, completed: completedTasks, pending: pendingTasks, progress, weeklyActivity } = calculateTaskSummary(tasks)
  return (
<motion.section
          style={{ order, display: visible ? undefined : 'none' }}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className={`flex min-w-0 flex-col rounded-2xl border border-border bg-surface p-3 transition-all duration-300 hover:border-border-hover md:p-5 md:col-span-1 xl:col-span-2 ${compactPair ? 'min-[360px]:col-span-2' : ''}`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <CheckCircle2 size={19} className="text-primary" />
              </div>

              <div>
                <h3 className="text-sm font-semibold">Resumo de tarefas</h3>
                <p className="mt-0.5 hidden text-xs text-muted md:block">
                  Seu progresso diário
                </p>
              </div>
            </div>

          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center md:mt-7 md:gap-4">
            <div>
              <p className="font-heading text-2xl font-bold tabular-nums md:text-3xl xl:text-4xl">
                {String(totalTasks).padStart(2, '0')}
              </p>
              <p className="mt-1 text-xs text-muted">Total</p>
            </div>

            <div>
              <p className="font-heading text-2xl font-bold tabular-nums text-primary md:text-3xl xl:text-4xl">
                {String(completedTasks).padStart(2, '0')}
              </p>
              <p className="mt-1 text-xs text-muted">Concluídas</p>
            </div>

            <div>
              <p className="font-heading text-2xl font-bold tabular-nums md:text-3xl xl:text-4xl">
                {String(pendingTasks).padStart(2, '0')}
              </p>
              <p className="mt-1 text-xs text-muted">Pendentes</p>
            </div>
          </div>

          <div className="mt-4 md:mt-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Progresso diário
              </span>

              <span className="text-xs font-semibold text-primary">
                {progress.toFixed(1).replace('.', ',')}%
              </span>
            </div>

            <div
              className="h-2 overflow-hidden rounded-full bg-background"
              role="progressbar"
              aria-label="Progresso das tarefas"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={`${completedTasks} de ${totalTasks} tarefas concluídas`}
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
                className="h-full rounded-full bg-primary"
              />
            </div>
          </div>
          {/* Atividade semanal */}
          <div className="mt-4 flex flex-1 flex-col border-t border-border pt-3 md:mt-6 md:pt-4">
            <div className="mb-2 flex items-center justify-between gap-2 md:mb-4">
              <div>
                <h4 className="text-sm font-semibold">
                  Atividade semanal
                </h4>
                <p className="mt-0.5 hidden text-xs text-muted md:block">
                  Tarefas concluídas nos últimos 7 dias
                </p>
              </div>

              <span className="text-xs font-semibold text-primary">
                {weeklyActivity.reduce(
                  (total, day) => total + day.completed,
                  0,
                )} concluídas
              </span>
            </div>

          <div className="mt-2 flex min-h-[56px] flex-1 items-end justify-between gap-2 md:mt-4 md:min-h-[120px] md:gap-3">
              {weeklyActivity.map((day, index) => {
                const maxCompleted = Math.max(
                  ...weeklyActivity.map((item) => item.completed),
                  1,
                )

                const height =
                  day.completed > 0
                    ? Math.max((day.completed / maxCompleted) * 100, 12)
                    : 4

                return (
                    <div
                    key={index}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <div
                      role="progressbar"
                      aria-label={`${day.day.replace('.', '')}: tarefas concluídas nesta semana`}
                      aria-valuemin={0}
                      aria-valuemax={maxCompleted}
                      aria-valuenow={day.completed}
                      aria-valuetext={`${day.completed} de ${maxCompleted} tarefas concluídas`}
                      className="w-full rounded-t-md bg-primary transition-all duration-300"
                      style={{ height: `${height}%` }}
                      title={`${day.completed} tarefas concluídas`}
                    />

                    <span className="text-[10px] capitalize text-muted">
                      {day.day.replace('.', '')}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </motion.section>
  )
}

export default memo(TaskSummaryCard)
