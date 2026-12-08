import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { motion } from 'motion/react'
import HabitsCard from '../components/HabitsCard'
import FocusCard from '../components/FocusCard'
import AgendaCard from '../components/AgendaCard'
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Trash2,
  FolderKanban,
  Plus,
  Sparkles,
  StickyNote,

} from 'lucide-react'

const initialTasks: Task[] = [
  {
    id: crypto.randomUUID(),
    title: 'Revisar conteúdos de Java',
    category: 'Estudos',
    time: '09:30',
    completed: true,
  },
  {
    id: crypto.randomUUID(),
    title: 'Organizar tarefas do projeto',
    category: 'Pessoal',
    time: '11:00',
    completed: false,
  },
  {
    id: crypto.randomUUID(),
    title: 'Estudar arquitetura de software',
    category: 'Estudos',
    time: '14:30',
    completed: false,
  },
]
type Task = {
  id: string
  title: string
  category: string
  time: string
  completed: boolean
}
const notes = [
  {
    title: 'Ideias para o NEXUS',
    description: 'Novas funcionalidades e melhorias para o sistema.',
    date: 'Hoje',
    color: 'bg-primary/10 text-primary',
  },
  {
    title: 'Estudos de arquitetura',
    description: 'Anotações sobre organização de projetos.',
    date: 'Ontem',
    color: 'bg-blue-500/10 text-blue-400',
  },
]



function DashboardPage() {
  
    const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const savedTasks = localStorage.getItem('nexus_tasks')

      return savedTasks ? JSON.parse(savedTasks) : initialTasks
    } catch {
      return initialTasks
    }
  })

  const [showTaskForm, setShowTaskForm] = useState(false)

  const [newTask, setNewTask] = useState({
    title: '',
    category: 'Pessoal',
    time: '',
  })

  // Salva as tarefas sempre que houver alterações
  useEffect(() => {
    localStorage.setItem('nexus_tasks', JSON.stringify(tasks))
  }, [tasks])

  // Indicadores calculados a partir das tarefas
  const totalTasks = tasks.length
  const completedTasks = tasks.filter((task) => task.completed).length
  const pendingTasks = totalTasks - completedTasks

  const progress =
    totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0

  // Alterna entre concluída e pendente
  function toggleTask(taskId: string) {
   setTasks((currentTasks) =>
     currentTasks.map((task) =>
       task.id === taskId
         ? { ...task, completed: !task.completed }
         : task,
     ),
   )
 }

  // Remove uma tarefa da lista
  function deleteTask(taskId: string) {
   setTasks((currentTasks) =>
     currentTasks.filter((task) => task.id !== taskId),
   )
 }


  // Cadastra uma nova tarefa
  function handleCreateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!newTask.title.trim() || !newTask.time) {
      return
    }

    setTasks((currentTasks) => [
      ...currentTasks,
      {
        id: crypto.randomUUID(),
        title: newTask.title.trim(),
        category: newTask.category,
        time: newTask.time,
        completed: false,
      },
    ])

    setNewTask({
      title: '',
      category: 'Pessoal',
      time: '',
    })

    setShowTaskForm(false)
  }


  return (
    <div className="space-y-6">
      {/* Introdução */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Sparkles size={15} className="text-primary" />
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">
              Seu espaço pessoal
            </span>
          </div>

          <h2 className="font-heading text-xl font-bold tracking-tight">
            Visão geral
          </h2>

          <p className="mt-1 text-sm text-muted">
            Acompanhe suas atividades e mantenha tudo organizado.
          </p>
        </div>

        <button
          type="button"
          className="flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-all hover:border-primary/30 hover:bg-surface-hover"
        >
          <Plus size={16} className="text-primary" />
          Personalizar
        </button>
      </motion.div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">

        {/* Resumo de tarefas */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="flex flex-col rounded-2xl border border-border bg-surface p-5 transition-all duration-300 hover:border-border-hover xl:col-span-2"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <CheckCircle2 size={19} className="text-primary" />
              </div>

              <div>
                <h3 className="text-sm font-semibold">Resumo de tarefas</h3>
                <p className="mt-0.5 text-xs text-muted">
                  Seu progresso diário
                </p>
              </div>
            </div>

            <button
              type="button"
              className="rounded-lg p-2 text-subtle transition-colors hover:bg-surface-hover hover:text-foreground"
              aria-label="Ver tarefas"
            >
              <ArrowUpRight size={18} />
            </button>
          </div>

          <div className="mt-7 grid flex-1 grid-cols-3 items-center gap-4 text-center">
            <div>
              <p className="font-heading text-3xl font-bold tabular-nums xl:text-4xl">
                {String(totalTasks).padStart(2, '0')}
              </p>
              <p className="mt-1 text-xs text-muted">Total</p>
            </div>

            <div>
              <p className="font-heading text-3xl font-bold tabular-nums xl:text-4xl text-primary">
                {String(completedTasks).padStart(2, '0')}
              </p>
              <p className="mt-1 text-xs text-muted">Concluídas</p>
            </div>

            <div>
              <p className="font-heading text-3xl font-bold tabular-nums xl:text-4xl">
                {String(pendingTasks).padStart(2, '0')}
              </p>
              <p className="mt-1 text-xs text-muted">Pendentes</p>
            </div>
          </div>

          <div className="mt-6">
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
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
                className="h-full rounded-full bg-primary"
              />
            </div>
          </div>
        </motion.section>

        {/* Hábitos */}
        <HabitsCard />

        {/* Foco */}
        <FocusCard />

        {/* Agenda */}
        <AgendaCard />

        {/* Minhas tarefas */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
          className="rounded-2xl border border-border bg-surface p-5 transition-all duration-300 hover:border-border-hover xl:col-span-2"
        >
          <div className="mb-5 flex items-center justify-between">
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
              onClick={() => setShowTaskForm((current) => !current)}
              className="flex items-center gap-1.5 text-xs font-semibold text-primary transition-colors hover:text-accent"
            >
              <Plus size={14} />
              Nova tarefa
            </button>
          </div>

          <div className="space-y-3">
            {showTaskForm && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleCreateTask}
                className="space-y-3 overflow-hidden rounded-xl border border-border bg-background/60 p-3"
              >
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted">
                    Nome da tarefa
                  </label>

                  <input
                    type="text"
                    placeholder="Ex: Estudar Java..."
                    value={newTask.title}
                    onChange={(event) =>
                      setNewTask((current) => ({
                        ...current,
                        title: event.target.value,
                      }))
                    }
                    maxLength={100}
                    required
                    autoFocus
                    className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground placeholder:text-subtle focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-muted">
                      Categoria
                    </label>

                    <select
                      value={newTask.category}
                      onChange={(event) =>
                        setNewTask((current) => ({
                          ...current,
                          category: event.target.value,
                        }))
                      }
                      className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                    >
                      <option value="Pessoal">Pessoal</option>
                      <option value="Estudos">Estudos</option>
                      <option value="Trabalho">Trabalho</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-muted">
                      Horário
                    </label>

                    <input
                      type="time"
                      value={newTask.time}
                      onChange={(event) =>
                        setNewTask((current) => ({
                          ...current,
                          time: event.target.value,
                        }))
                      }
                      required
                      className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowTaskForm(false)
                      setNewTask({
                        title: '',
                        category: 'Pessoal',
                        time: '',
                      })
                    }}
                    className="h-9 rounded-lg px-3 text-xs font-semibold text-muted transition-colors hover:bg-surface-hover hover:text-foreground"
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    className="flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-background transition-colors hover:bg-primary-hover"
                  >
                    <Plus size={14} />
                    Adicionar tarefa
                  </button>
                </div>
              </motion.form>
            )}

            <div className="space-y-2">
              {tasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  aria-pressed={task.completed}
                  aria-label={`${task.completed ? 'Reabrir' : 'Concluir'} tarefa: ${task.title}`}
                  className="flex w-full items-center gap-3 rounded-xl bg-background/60 p-3 text-left transition-colors hover:bg-surface-hover"
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all ${
                      task.completed
                        ? 'border-primary bg-primary text-background'
                        : 'border-border'
                    }`}
                  >
                    {task.completed && (
                      <Check size={13} strokeWidth={3} />
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-sm font-medium ${
                        task.completed
                          ? 'text-muted line-through'
                          : 'text-foreground'
                      }`}
                    >
                      {task.title}
                    </span>

                    <span className="mt-0.5 block text-xs text-muted">
                      {task.category}
                    </span>
                  </span>

                  <span className="flex shrink-0 items-center gap-2">
                      <span className="text-xs tabular-nums text-muted">
                        {task.time}
                      </span>

                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={`Excluir tarefa: ${task.title}`}
                        onClick={(event) => {
                          event.stopPropagation()
                          deleteTask(task.id)
                        }}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            event.stopPropagation()
                            deleteTask(task.id)
                          }
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-red-500/10 hover:text-red-400"
                      >
                        <Trash2 size={15} />
                      </span>
                    </span>
                </button>
              ))}
            </div>
          </div>
          
        </motion.section>

        {/* Anotações recentes */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="rounded-2xl border border-border bg-surface p-5 transition-all duration-300 hover:border-border-hover xl:col-span-2"
        >
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10">
                <StickyNote size={19} className="text-violet-400" />
              </div>

              <div>
                <h3 className="text-sm font-semibold">
                  Anotações recentes
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  Suas últimas ideias
                </p>
              </div>
            </div>

            <button
              type="button"
              className="text-xs font-semibold text-primary transition-colors hover:text-accent"
            >
              Ver biblioteca
            </button>
          </div>

          <div className="space-y-2">
            {notes.map((note) => (
              <div
                key={note.title}
                className="flex items-center gap-3 rounded-xl bg-background/60 p-3 transition-colors hover:bg-surface-hover"
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${note.color}`}>
                  <StickyNote size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {note.title}
                  </p>

                  <p className="mt-0.5 truncate text-xs text-muted">
                    {note.description}
                  </p>
                </div>

                <span className="text-xs text-muted">{note.date}</span>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Projetos */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.35 }}
          className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 transition-all duration-300 hover:border-border-hover xl:col-span-2"
        >
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
              <FolderKanban size={19} className="text-amber-400" />
            </div>

            <h3 className="mt-5 text-sm font-semibold">
              Seus projetos
            </h3>

            <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">
              Mantenha seus objetivos, ideias e projetos organizados em um só lugar.
            </p>
          </div>

          <button
            type="button"
            className="mt-6 flex w-fit items-center gap-2 text-xs font-semibold text-primary transition-colors hover:text-accent"
          >
            Explorar projetos
            <ArrowUpRight size={15} />
          </button>
        </motion.section>
      </div>

      <p className="pb-2 text-center text-[11px] text-subtle">
        Prévia visual do NEXUS · Dados demonstrativos
      </p>
    </div>
  )
}

export default DashboardPage
