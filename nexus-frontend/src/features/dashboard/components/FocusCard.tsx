
import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import {
  Brain,
  Check,
  CirclePause,
  CirclePlay,
  RotateCcw,
} from 'lucide-react'

type FocusMode = 'focus' | 'shortBreak' | 'longBreak'

const modes: {
  id: FocusMode
  label: string
  duration: number
}[] = [
  { id: 'focus', label: 'Foco', duration: 1 },
  { id: 'shortBreak', label: 'Pausa curta', duration: 5 },
  { id: 'longBreak', label: 'Pausa longa', duration: 15 },
]

type FocusSession = {
  id: string
  mode: FocusMode
  duration: number
  completedAt: string
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  return `${String(minutes).padStart(2, '0')}:${String(
    remainingSeconds,
  ).padStart(2, '0')}`
}

export default function FocusCard() {
  const [mode, setMode] = useState<FocusMode>('focus')
  const [timeLeft, setTimeLeft] = useState(25 * 60)
  const [isRunning, setIsRunning] = useState(false)
  

  const [sessions, setSessions] = useState<FocusSession[]>(() => {
    try {
      const savedSessions = localStorage.getItem('nexus_focus_sessions')
      return savedSessions ? JSON.parse(savedSessions) : []
    } catch {
      return []
    }
  })

  const selectedMode = modes.find((item) => item.id === mode)!
  const totalSeconds = selectedMode.duration * 60


  const today = new Date().toLocaleDateString('pt-BR')
  
  const todaySessions = sessions.filter(
    (session) =>
      new Date(session.completedAt).toLocaleDateString('pt-BR') === today &&
      session.mode === 'focus',
  )
  
  const totalFocusSessions = sessions.filter(
    (session) => session.mode === 'focus',
  )
  
  const totalFocusMinutes = totalFocusSessions.reduce(
    (total, session) => total + session.duration,
    0,
  )
  
  const todayFocusMinutes = todaySessions.reduce(
    (total, session) => total + session.duration,
    0,
  )


  useEffect(() => {
    localStorage.setItem(
      'nexus_focus_sessions',
      JSON.stringify(sessions),
    )
  }, [sessions])
  useEffect(() => {
    if (!isRunning || timeLeft === 0) return
  
    const timeout = window.setTimeout(() => {
      if (timeLeft === 1) {
        setTimeLeft(0)
        setIsRunning(false)
  
        if (mode === 'focus') {
          setSessions((currentSessions) => [
            ...currentSessions,
            {
              id: crypto.randomUUID(),
              mode,
              duration: modes.find((item) => item.id === mode)!.duration,
              completedAt: new Date().toISOString(),
            },
          ])
        }
  
        return
      }
  
      setTimeLeft(timeLeft - 1)
    }, 1000)
  
    return () => window.clearTimeout(timeout)
  }, [isRunning, timeLeft, mode])


  function changeMode(newMode: FocusMode) {
    const selected = modes.find((item) => item.id === newMode)!

    setMode(newMode)
    setTimeLeft(selected.duration * 60)
    setIsRunning(false)
  }

  function resetTimer() {
    setTimeLeft(totalSeconds)
    setIsRunning(false)
  }

  const progress = ((totalSeconds - timeLeft) / totalSeconds) * 100

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl border border-border bg-surface p-5 transition-all duration-300 hover:border-border-hover"
    >
      <div className="flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
          <Brain size={19} className="text-primary" />
        </div>

        <span className="text-xs font-medium text-muted">
          {sessions.length} sessões concluídas
        </span>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-1.5">
        {modes.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => changeMode(item.id)}
            className={`flex h-9 items-center justify-center whitespace-nowrap rounded-lg px-1.5 text-xs font-medium transition-colors ${
              mode === item.id
                ? 'bg-primary/10 text-primary'
                : 'text-muted hover:bg-hover hover:text-foreground'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6 text-center">
        <span className="font-heading text-5xl font-bold tabular-nums tracking-tight">
          {formatTime(timeLeft)}
        </span>

        <p className="mt-2 text-xs text-muted">
          {isRunning ? 'Sessão em andamento' : 'Pronto para começar'}
        </p>
      </div>

      <div className="mt-5 h-2 overflow-hidden rounded-full bg-border">
        <motion.div
          className="h-full rounded-full bg-primary"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      <div className="mt-5 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setIsRunning((running) => !running)}
          disabled={timeLeft === 0}
          className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-black transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isRunning ? (
            <CirclePause size={18} />
          ) : (
            <CirclePlay size={18} />
          )}

          {isRunning ? 'Pausar' : 'Iniciar'}
        </button>

        <button
          type="button"
          onClick={resetTimer}
          aria-label="Reiniciar temporizador"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-border text-muted transition-colors hover:border-border-hover hover:text-foreground"
        >
          <RotateCcw size={17} />
        </button>
      </div>

      {timeLeft === 0 && (
        <div className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-primary">
          <Check size={16} />
          Sessão concluída!
        </div>
      )}
      <div className="mt-5 grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-hover p-3 text-center">
          <p className="whitespace-nowrap text-lg font-bold tabular-nums">
            {totalFocusSessions.length}
          </p>
          <p className="mt-1 text-[10px] text-muted">
            Sessões totais
          </p>
        </div>
      
        <div className="rounded-xl bg-hover p-3 text-center">
          <p className="whitespace-nowrap text-lg font-bold tabular-nums">
            {totalFocusMinutes} min
          </p>
          <p className="mt-1 text-[10px] text-muted">
            Tempo total
          </p>
        </div>
      
        <div className="rounded-xl bg-hover p-3 text-center">
          <p className="whitespace-nowrap text-lg font-bold tabular-nums">
            {todayFocusMinutes} min
          </p>
          <p className="mt-1 text-[10px] text-muted">
            Foco hoje
          </p>
        </div>
      </div>

      <div className="mt-5 border-t border-border pt-4">
       <div className="mb-3 flex items-center justify-between">
         <h3 className="text-sm font-semibold">
           Histórico de sessões
         </h3>
       
         <span className="text-xs text-muted">
           {sessions.length} registradas
         </span>
       </div>
       
       {sessions.length === 0 ? (
         <p className="text-xs text-muted">
           Suas sessões concluídas aparecerão aqui.
         </p>
       ) : (
         <div className="space-y-3">
           {sessions.slice(-3).reverse().map((session) => (
             <div
               key={session.id}
               className="flex items-center justify-between gap-3"
             >
               <div className="flex items-center gap-2">
                 <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                   <Check size={15} className="text-primary" />
                 </div>
         
                 <div>
                   <p className="text-xs font-medium">
                     {session.mode === 'focus'
                       ? 'Sessão de foco'
                       : session.mode === 'shortBreak'
                         ? 'Pausa curta'
                         : 'Pausa longa'}
                   </p>
                     
                   <p className="text-[11px] text-muted">
                     {new Date(session.completedAt).toLocaleString('pt-BR')}
                   </p>
                 </div>
               </div>
                     
               <span className="text-xs font-semibold text-muted">
                 {session.duration} min
               </span>
             </div>
           ))}
         </div>
       )}
     </div>
    </motion.section>
  )
}
