import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Brain, ChevronDown, CirclePause, CirclePlay, RotateCcw } from 'lucide-react'
import useDismissibleLayer from '../../shared/hooks/useDismissibleLayer'
import { useFocusStore, type FocusMode } from './focusStore'

const modeLabels: Record<FocusMode, string> = {
  focus: 'Foco',
  shortBreak: 'Pausa curta',
  longBreak: 'Pausa longa',
}

const modes: FocusMode[] = ['focus', 'shortBreak', 'longBreak']

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remaining = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`
}

export default function FocusSessionIndicator({ variant = 'desktop' }: { variant?: 'desktop' | 'mobile' }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [expanded, setExpanded] = useState(false)
  const mode = useFocusStore((state) => state.mode)
  const status = useFocusStore((state) => state.status)
  const remainingSeconds = useFocusStore((state) => state.remainingSeconds)
  const hydrationStatus = useFocusStore((state) => state.hydrationStatus)
  const pause = useFocusStore((state) => state.pause)
  const resume = useFocusStore((state) => state.resume)
  const restart = useFocusStore((state) => state.restart)
  const switchMode = useFocusStore((state) => state.switchMode)
  const close = useCallback(() => setExpanded(false), [])

  useDismissibleLayer(expanded, rootRef, close, () => {
    close()
    triggerRef.current?.focus()
  })

  if (hydrationStatus !== 'hydrated' || (status !== 'running' && status !== 'paused')) return null

  const running = status === 'running'
  const sessionLabel = `${modeLabels[mode]} · ${running ? 'em andamento' : 'pausada'}`
  const compact = variant === 'desktop'

  return (
    <div ref={rootRef} data-testid={`focus-session-indicator-${variant}`} className={`relative ${compact ? 'hidden shrink-0 xl:block' : 'mx-3 shrink-0 md:mx-6 xl:hidden'}`}>
      <div className={`flex min-h-11 items-center rounded-xl border border-primary/25 bg-primary/5 text-sm text-foreground ${compact ? 'max-w-48 gap-1 pl-2.5' : 'w-full gap-2 pl-3'}`}>
        <Brain size={17} className="shrink-0 text-primary" aria-hidden="true" />
        {running ? <CirclePause size={14} className="shrink-0 text-primary" aria-hidden="true" /> : <CirclePlay size={14} className="shrink-0 text-muted" aria-hidden="true" />}
        <span className={`min-w-0 truncate text-left font-medium ${compact ? 'max-w-20 text-xs' : 'flex-1 text-sm'}`}>{modeLabels[mode]}</span>
        <span aria-live="off" className="shrink-0 font-mono text-xs font-semibold tabular-nums text-foreground">{formatTime(remainingSeconds)}</span>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setExpanded((open) => !open)}
          aria-label={`Controles da sessão: ${sessionLabel}`}
          aria-expanded={expanded}
          aria-controls={expanded ? `focus-session-controls-${variant}` : undefined}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-r-xl text-muted hover:bg-primary/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ChevronDown size={15} aria-hidden="true" className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {expanded && (
        <section id={`focus-session-controls-${variant}`} aria-label="Controles da sessão de foco" className={`absolute z-[70] mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-4 shadow-2xl ${compact ? 'right-0' : 'left-0'}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-foreground">{modeLabels[mode]}</p>
              <p className="mt-1 text-xs text-muted">{running ? 'Em andamento' : 'Pausada'}</p>
            </div>
            <span aria-hidden="true" className="font-mono text-lg font-bold tabular-nums text-foreground">{formatTime(remainingSeconds)}</span>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" disabled={hydrationStatus !== 'hydrated'} onClick={() => { void (running ? pause() : resume()) }} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-background hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50">
              {running ? <CirclePause size={17} aria-hidden="true" /> : <CirclePlay size={17} aria-hidden="true" />}
              {running ? 'Pausar' : 'Continuar'}
            </button>
            <button type="button" onClick={() => { void restart() }} aria-label="Reiniciar sessão de foco" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <RotateCcw size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-background p-1" aria-label="Tipo de sessão">
            {modes.map((item) => <button key={item} type="button" onClick={() => { void switchMode(item) }} aria-pressed={mode === item} className={`min-h-10 rounded-lg px-1 text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${mode === item ? 'bg-primary/10 text-accent' : 'text-muted hover:text-foreground'}`}>{modeLabels[item]}</button>)}
          </div>
          <Link to="/dashboard" onClick={close} className="mt-3 flex min-h-11 items-center justify-center rounded-xl text-xs font-semibold text-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Abrir Dashboard</Link>
        </section>
      )}
    </div>
  )
}
