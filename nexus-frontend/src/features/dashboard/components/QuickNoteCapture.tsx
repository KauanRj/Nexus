import { memo, useEffect, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import BottomSheet from '../../../shared/components/BottomSheet'
import DataResultFeedback from '../../../shared/components/DataResultFeedback'
import { dashboardDataSource } from '../data/dashboardDataSource'
import type { DataResult } from '../data/contracts'
import useDashboardCreateRequest from '../hooks/useDashboardCreateRequest'

function QuickNoteCapture() {
  const [open, setOpen] = useState(false)
  const [content, setContent] = useState('')
  const [result, setResult] = useState<DataResult | null>(null)
  const [noteSaved, setNoteSaved] = useState(false)

  useDashboardCreateRequest('note', () => {
    setContent('')
    setResult(null)
    setOpen(true)
  })

  useEffect(() => {
    if (!noteSaved) return
    const timeoutId = window.setTimeout(() => setNoteSaved(false), 2200)
    return () => window.clearTimeout(timeoutId)
  }, [noteSaved])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const saveResult = await dashboardDataSource.notes.create({ content })
    setResult(saveResult.ok ? null : saveResult)
    if (!saveResult.ok) return

    setContent('')
    setNoteSaved(true)
    setOpen(false)
  }

  return (
    <>
      <BottomSheet open={open} onClose={() => setOpen(false)} labelledBy="quick-capture-title" panelClassName="md:max-w-lg">
        <form
          onSubmit={handleSubmit}
          className="flex max-h-[calc(100dvh-env(safe-area-inset-top)-2rem-env(safe-area-inset-bottom))] min-h-0 w-full flex-col p-4 md:max-h-[calc(100vh-2rem)] md:gap-4 md:p-6"
        >
          <div className="shrink-0 pb-3 md:pb-0">
            <h2 id="quick-capture-title" className="text-base font-semibold">Captura rápida</h2>
            <p className="mt-1 text-xs text-muted">Registre suas ideias em segundos</p>
            <p id="quick-note-required-help" className="mt-1 text-xs text-subtle">Conteúdo obrigatório. Use Ctrl + Enter para salvar.</p>
            <div className="mt-3"><DataResultFeedback result={result} /></div>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain">
            <label htmlFor="quick-note-content" className="block text-xs font-medium text-muted">Conteúdo da anotação <span aria-hidden="true">*</span></label>
            <textarea
              id="quick-note-content"
              required
              rows={6}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              onKeyDown={(event) => {
                if (event.ctrlKey && event.key === 'Enter') {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
              placeholder="O que você deseja registrar?"
              maxLength={500}
              aria-labelledby="quick-note-content-label"
              aria-describedby="quick-note-required-help"
              className="min-h-32 w-full resize-y rounded-lg border border-control bg-background px-3 py-3 text-sm text-foreground placeholder:text-subtle focus:border-primary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-surface"
            />

            <div className="flex min-h-5 items-center justify-between gap-3">
              <p className="text-xs text-subtle">O campo aceita várias linhas.</p>
              <AnimatePresence mode="wait">
                {noteSaved && (
                  <motion.p
                    key="note-saved"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="text-xs font-medium text-primary"
                    role="status"
                  >
                    Anotação salva.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex shrink-0 justify-end gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={() => { setOpen(false); setResult(null) }}
              className="min-h-11 rounded-lg px-4 text-sm font-semibold text-muted hover:bg-surface-hover md:min-h-9 md:px-3 md:text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-background transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 md:min-h-9 md:px-3 md:text-xs"
            >
              Salvar anotação
            </button>
          </div>
        </form>
      </BottomSheet>

      {createPortal(
        <AnimatePresence>
          {noteSaved && !open && (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="fixed right-5 top-20 z-[110] rounded-lg border border-primary/20 bg-surface px-4 py-2 text-sm font-medium text-primary shadow-lg"
              role="status"
            >
              Anotação salva.
            </motion.p>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}

export default memo(QuickNoteCapture)
