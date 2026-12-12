
import { memo, useMemo } from 'react'
import { motion } from 'motion/react'
import {
  Brain,
  Check,
  CirclePause,
  CirclePlay,
  RotateCcw,
  ChevronDown,
} from 'lucide-react'
import { useFocusStore } from '../../focus/focusStore'
import { durationSecondsForMode, type FocusMode } from '../../focus/focusTimer'

const modes: {
  id: FocusMode
  label: string
}[] = [
  { id: 'focus', label: 'Foco' },
  { id: 'shortBreak', label: 'Pausa curta' },
  { id: 'longBreak', label: 'Pausa longa' },
]

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  return `${String(minutes).padStart(2, '0')}:${String(
    remainingSeconds,
  ).padStart(2, '0')}`
}

function FocusCard({ order, visible, compactPair = false, detailsOpen = false, expandedGrid = false, onToggleDetails }: { order: number; visible: boolean; compactPair?: boolean; detailsOpen?: boolean; expandedGrid?: boolean; onToggleDetails: () => void }) {
  const mode = useFocusStore((state) => state.mode)
  const status = useFocusStore((state) => state.status)
  const timeLeft = useFocusStore((state) => state.remainingSeconds)
  const sessions = useFocusStore((state) => state.sessions)
  const hydrationStatus = useFocusStore((state) => state.hydrationStatus)
  const persistenceError = useFocusStore((state) => state.persistenceError)
  const start = useFocusStore((state) => state.start)
  const pause = useFocusStore((state) => state.pause)
  const resume = useFocusStore((state) => state.resume)
  const restart = useFocusStore((state) => state.restart)
  const switchMode = useFocusStore((state) => state.switchMode)
  const isRunning = status === 'running'
  const totalSeconds = durationSecondsForMode(mode)

  const today = new Date().toLocaleDateString('pt-BR')
  const { todaySessions, totalFocusSessions, totalFocusMinutes, todayFocusMinutes } = useMemo(() => {
    const focusSessions = sessions.filter((session) => session.mode === 'focus')
    const focusSessionsToday = focusSessions.filter(
      (session) => new Date(session.completedAt).toLocaleDateString('pt-BR') === today,
    )

    return {
      todaySessions: focusSessionsToday,
      totalFocusSessions: focusSessions,
      totalFocusMinutes: focusSessions.reduce((total, session) => total + session.duration, 0),
      todayFocusMinutes: focusSessionsToday.reduce((total, session) => total + session.duration, 0),
    }
  }, [sessions, today])
  const progress = ((totalSeconds - timeLeft) / totalSeconds) * 100
  const persistenceMessage = persistenceError?.includes('sessions')
    ? 'Não foi possível salvar o histórico de foco. A sessão concluída permanece pendente para nova tentativa.'
    : persistenceError
      ? 'Não foi possível salvar o temporizador neste dispositivo.'
      : null

  return (
    <motion.section
      id="dashboard-focus"
      style={{ order, display: visible ? undefined : 'none' }}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={`min-w-0 rounded-2xl border border-border bg-surface p-3 transition-all duration-300 hover:border-border-hover md:p-5 ${compactPair ? (expandedGrid ? 'min-[360px]:col-span-2 md:col-span-1' : 'min-[360px]:col-span-1 md:col-span-1') : ''}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Brain size={19} className="text-primary" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">Foco</h3>
            <p className={`${detailsOpen ? 'block' : 'hidden'} mt-0.5 text-xs text-muted md:block`}>Sua produtividade em sessões</p>
          </div>
        </div>

        <span className="hidden shrink-0 text-xs font-medium text-muted md:inline">
          {sessions.length} sessões concluídas
        </span>
      </div>

      <div className={`${detailsOpen ? 'grid' : 'hidden'} mt-3 grid-cols-3 gap-1.5 md:mt-5 md:grid`}>
        {modes.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => { void switchMode(item.id) }}
            aria-pressed={mode === item.id}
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

      <div className="mt-3 text-center md:mt-6">
        <span className="font-heading text-3xl font-bold tabular-nums tracking-tight md:text-5xl">
          {formatTime(timeLeft)}
        </span>

        <p className="mt-1 text-[10px] text-muted md:mt-2 md:text-xs">
          <span className="md:hidden">{isRunning ? 'Em andamento' : `${todaySessions.length} sessões hoje`}</span>
          <span className="hidden md:inline">{isRunning ? 'Sessão em andamento' : 'Pronto para começar'}</span>
        </p>
      </div>

      <div
        className={`${detailsOpen ? 'block' : 'hidden'} mt-3 h-1.5 overflow-hidden rounded-full bg-border md:mt-5 md:block md:h-2`}
        role="progressbar"
        aria-label={`Progresso da sessão de ${modes.find((item) => item.id === mode)?.label ?? 'foco'}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.max(0, Math.min(100, Math.round(progress)))}
        aria-valuetext={`${formatTime(timeLeft)} restantes de ${formatTime(totalSeconds)}`}
      >
        <motion.div
          className="h-full rounded-full bg-primary"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      <div className={`${detailsOpen ? 'flex' : 'hidden'} mt-3 items-center justify-center gap-2 md:mt-5 md:flex md:gap-3`}>
        <button
          type="button"
          onClick={() => {
            if (isRunning) void pause()
            else if (status === 'paused') void resume()
            else void start()
          }}
          disabled={hydrationStatus !== 'hydrated' || timeLeft === 0}
          className="flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-black transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 md:gap-2 md:px-5 md:py-3 md:text-sm"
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
          onClick={() => { void restart() }}
          aria-label="Reiniciar temporizador"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-muted transition-colors hover:border-border-hover hover:text-foreground md:h-11 md:w-11"
        >
          <RotateCcw size={17} />
        </button>
      </div>

      <button type="button" onClick={onToggleDetails} aria-expanded={detailsOpen} className="mt-2 flex min-h-9 w-full items-center justify-center gap-1 rounded-lg text-xs font-medium text-primary transition-colors hover:bg-primary/5 md:hidden">
        {detailsOpen ? 'Ocultar detalhes' : 'Ver detalhes'}
        <ChevronDown size={14} className={`transition-transform ${detailsOpen ? 'rotate-180' : ''}`} />
      </button>

      {persistenceMessage && (
        <p role="alert" aria-live="polite" className="mt-3 text-center text-xs text-muted">
          {persistenceMessage}
        </p>
      )}
      {timeLeft === 0 && (
        <div className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-primary">
          <Check size={16} />
          Sessão concluída!
        </div>
      )}
      <div className={`${detailsOpen ? 'grid' : 'hidden'} mt-4 grid-cols-3 gap-1 md:mt-5 md:gap-2 md:grid`}>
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

      <div className={`${detailsOpen ? 'block' : 'hidden'} mt-4 border-t border-border pt-3 md:block`}>
       <div className="mb-3 flex items-center justify-between">
         <h4 className="text-sm font-semibold">
           Histórico de sessões
         </h4>
       
         <span className="text-xs text-muted">
           {sessions.length} registradas
         </span>
       </div>
       
       {sessions.length === 0 ? (
         <p className="text-xs text-muted">
           Suas sessões concluídas aparecerão aqui.
         </p>
       ) : (
         <ul className="space-y-2">
           {sessions.slice(-3).reverse().map((session) => (
             <li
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
             </li>
           ))}
         </ul>
       )}
     </div>
    </motion.section>
  )
}

export default memo(FocusCard)
