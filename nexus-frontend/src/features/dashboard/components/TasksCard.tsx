import { memo, useState } from 'react'
import type { FormEvent } from 'react'
import { motion } from 'motion/react'
import { CheckCircle2, Plus } from 'lucide-react'
import DataResultFeedback from '../../../shared/components/DataResultFeedback'
import OperationStatus from '../../../shared/components/OperationStatus'
import { dashboardDataSource } from '../data/dashboardDataSource'
import type { DataResult } from '../data/contracts'
import TaskForm from '../../tasks/components/TaskForm'
import TaskList from '../../tasks/components/TaskList'
import useDashboardCreateRequest from '../hooks/useDashboardCreateRequest'
import { useTaskStore } from '../../tasks/stores/taskStore'
import type { TaskInput } from '../../tasks/schemas/taskSchemas'

function TasksCard({ order, visible, compactPair = false }: { order: number; visible: boolean; compactPair?: boolean }) {
  const tasks = useTaskStore((state) => state.tasks)
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [taskResult, setTaskResult] = useState<DataResult | null>(null)
  const [operationStatus, setOperationStatus] = useState('')
  const [newTask, setNewTask] = useState<TaskInput>({ title: '', category: 'Pessoal', time: '' })

  useDashboardCreateRequest('task', () => {
    setNewTask({ title: '', category: 'Pessoal', time: '' })
    setTaskResult(null)
    setShowTaskForm(true)
  })

  async function handleCreateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setOperationStatus('')
    const result = await dashboardDataSource.tasks.create(newTask)
    setTaskResult(result.ok ? null : result)
    setOperationStatus(result.ok ? 'Tarefa adicionada.' : '')
    if (!result.ok) return
    setNewTask({ title: '', category: 'Pessoal', time: '' })
    setShowTaskForm(false)
  }

  async function handleToggleTask(taskId: string) {
    setOperationStatus('')
    const wasCompleted = tasks.find((task) => task.id === taskId)?.completed ?? false
    const result = await dashboardDataSource.tasks.toggleCompletion(taskId)
    setTaskResult(result.ok ? null : result)
    setOperationStatus(result.ok ? (wasCompleted ? 'Tarefa reaberta.' : 'Tarefa concluída.') : '')
  }

  async function handleDeleteTask(taskId: string) {
    setOperationStatus('')
    const result = await dashboardDataSource.tasks.delete(taskId)
    setTaskResult(result.ok ? null : result)
    setOperationStatus(result.ok ? 'Tarefa excluída.' : '')
  }

  return (
<motion.section
          id="dashboard-tasks"
          style={{ order, display: visible ? undefined : 'none' }}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
          className={`min-w-0 rounded-2xl border border-border bg-surface p-3 transition-all duration-300 hover:border-border-hover md:p-5 md:col-span-1 xl:col-span-2 ${compactPair ? 'min-[360px]:col-span-2' : ''}`}
        >
          <div className="mb-3 flex items-center justify-between gap-2 md:mb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <CheckCircle2 size={19} className="text-primary" />
              </div>

              <div>
                <h3 className="text-sm font-semibold">Minhas tarefas</h3>
                <p className="mt-0.5 text-xs text-muted">
                  Atividades recentes
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setTaskResult(null)
                setShowTaskForm(true)
              }}
              className="flex min-h-11 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-primary transition-colors hover:bg-surface-hover hover:text-accent md:min-h-9 md:gap-1.5 md:text-xs"
            >
              <Plus size={14} />
              <span className="md:hidden">Nova</span><span className="hidden md:inline">Nova tarefa</span>
            </button>
          </div>

          <div className="space-y-2 md:space-y-3">
            <OperationStatus message={operationStatus} />
            <TaskForm
              open={showTaskForm}
              task={newTask}
              setTask={setNewTask}
              result={taskResult}
              onClose={() => setShowTaskForm(false)}
              onCancel={() => {
                setShowTaskForm(false)
                setTaskResult(null)
                setNewTask({ title: '', category: 'Pessoal', time: '' })
              }}
              onSubmit={handleCreateTask}
            />

            {!showTaskForm && <DataResultFeedback result={taskResult} />}

            <TaskList tasks={tasks} onToggle={(id) => { void handleToggleTask(id) }} onDelete={(id) => { void handleDeleteTask(id) }} />
          </div>
          
        </motion.section>
  )
}

export default memo(TasksCard)
