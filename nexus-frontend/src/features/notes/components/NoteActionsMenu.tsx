import { useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Ellipsis, Eye, Pencil, Trash2 } from 'lucide-react'
import type { Note } from '../../notes/stores/noteStore'
import type { DataResult } from '../../../shared/data/dataResult'
import DataResultFeedback from '../../../shared/components/DataResultFeedback'
import BottomSheet from '../../../shared/components/BottomSheet'
import useDismissibleLayer from '../../../shared/hooks/useDismissibleLayer'

type NoteDialog = 'view' | 'edit' | 'delete' | null

interface NoteActionsMenuProps {
  note: Note
  onUpdate: (noteId: Note['id'], content: string) => Promise<DataResult>
  onDelete: (noteId: Note['id']) => Promise<DataResult>
  onOperationStatus?: (message: string) => void
}

export default function NoteActionsMenu({ note, onUpdate, onDelete, onOperationStatus }: NoteActionsMenuProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [dialog, setDialog] = useState<NoteDialog>(null)
  const [draft, setDraft] = useState(note.content)
  const [mutationResult, setMutationResult] = useState<DataResult | null>(null)
  const dialogTitleId = `note-${note.id}-${dialog}-title`

  useDismissibleLayer(menuOpen, rootRef, () => setMenuOpen(false))

  function openDialog(nextDialog: Exclude<NoteDialog, null>) {
    if (nextDialog === 'edit') setDraft(note.content)
    setMutationResult(null)
    setMenuOpen(false)
    setDialog(nextDialog)
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onOperationStatus?.('')
    const result = await onUpdate(note.id, draft)
    setMutationResult(result.ok ? null : result)
    onOperationStatus?.(result.ok ? 'Anotação atualizada.' : '')
    if (result.ok) setDialog(null)
  }

  async function handleDelete() {
    onOperationStatus?.('')
    const result = await onDelete(note.id)
    setMutationResult(result.ok ? null : result)
    onOperationStatus?.(result.ok ? 'Anotação excluída.' : '')
    if (result.ok) setDialog(null)
  }

  const updatedAt = note.updatedAt ?? note.createdAt

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setMenuOpen((open) => !open)}
        aria-label="Abrir ações da anotação"
        aria-haspopup="true"
        aria-expanded={menuOpen}
        className="flex h-11 w-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-active hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:h-10 md:w-10"
      >
        <Ellipsis size={19} aria-hidden="true" />
      </button>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            role="group"
            aria-label="Ações da anotação"
            className="absolute right-0 top-full z-30 mt-1 w-44 overflow-hidden rounded-xl border border-border bg-surface p-1.5 shadow-xl"
          >
            <button type="button" onClick={() => openDialog('view')} className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-xs font-medium text-foreground transition-colors hover:bg-surface-hover md:min-h-10">
              <Eye size={15} aria-hidden="true" />
              Visualizar
            </button>
            <button type="button" onClick={() => openDialog('edit')} className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-xs font-medium text-foreground transition-colors hover:bg-surface-hover md:min-h-10">
              <Pencil size={15} aria-hidden="true" />
              Editar
            </button>
            <button type="button" onClick={() => openDialog('delete')} className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-xs font-medium text-danger transition-colors hover:bg-danger/10 md:min-h-10">
              <Trash2 size={15} aria-hidden="true" />
              Excluir
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <BottomSheet
        open={dialog !== null}
        onClose={() => setDialog(null)}
        labelledBy={dialogTitleId}
        panelClassName="md:max-w-lg"
      >
        {dialog === 'edit' ? (
          <form onSubmit={handleSave} className="flex max-h-[calc(100dvh-env(safe-area-inset-top)-2rem-env(safe-area-inset-bottom))] min-h-0 w-full flex-col p-4 md:max-h-[calc(100vh-2rem)] md:gap-4 md:p-6">
            <div className="shrink-0 pb-3 md:pb-0">
              <h2 id={dialogTitleId} className="text-base font-semibold">Editar anotação</h2>
              <p className="mt-1 text-xs text-muted">Atualize o conteúdo da sua anotação.</p>
              <div className="mt-3"><DataResultFeedback result={mutationResult} /></div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <label htmlFor={`edit-note-content-${note.id}`} className="mb-1.5 block text-xs font-medium text-muted">Conteúdo da anotação <span aria-hidden="true">*</span> <span className="sr-only">obrigatório</span></label>
              <textarea
                id={`edit-note-content-${note.id}`}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                required
                aria-invalid={!draft.trim()}
                aria-describedby={!draft.trim() ? 'note-empty-error' : undefined}
                className="min-h-40 w-full resize-y rounded-xl border border-control bg-background px-3 py-3 text-sm text-foreground outline-none placeholder:text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
              {!draft.trim() && <p id="note-empty-error" className="mt-2 text-xs text-danger" role="alert">A anotação não pode ficar vazia.</p>}
            </div>
            <div className="flex shrink-0 justify-end gap-2 border-t border-border pt-3">
              <button type="button" onClick={() => setDialog(null)} className="min-h-11 rounded-lg px-4 text-sm font-semibold text-muted transition-colors hover:bg-surface-hover md:min-h-9 md:px-3 md:text-xs">Cancelar</button>
              <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-background transition-colors hover:bg-primary-hover md:min-h-9 md:px-3 md:text-xs">Salvar alterações</button>
            </div>
          </form>
        ) : (
          <div className="flex max-h-[calc(100dvh-env(safe-area-inset-top)-2rem-env(safe-area-inset-bottom))] min-h-0 w-full flex-col p-4 md:max-h-[calc(100vh-2rem)] md:gap-4 md:p-6">
            <div className="shrink-0 pb-3 md:pb-0">
              <h2 id={dialogTitleId} className="text-base font-semibold">
                {dialog === 'delete' ? 'Excluir anotação?' : 'Visualizar anotação'}
              </h2>
              <p className="mt-1 text-xs text-muted">
                {dialog === 'delete' ? 'Esta anotação será removida deste dispositivo.' : `Criada em ${new Date(note.createdAt).toLocaleString('pt-BR')}${note.updatedAt && note.updatedAt !== note.createdAt ? ` · Editada em ${new Date(updatedAt).toLocaleString('pt-BR')}` : ''}`}
              </p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-xl border border-border bg-background p-3">
              <DataResultFeedback result={mutationResult} />
              <p className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground">{note.content}</p>
            </div>
            <div className="flex shrink-0 justify-end gap-2 border-t border-border pt-3">
              <button type="button" onClick={() => setDialog(null)} className="min-h-11 rounded-lg px-4 text-sm font-semibold text-muted transition-colors hover:bg-surface-hover md:min-h-9 md:px-3 md:text-xs">Cancelar</button>
              {dialog === 'delete' ? (
                <button type="button" onClick={handleDelete} className="min-h-11 rounded-lg bg-danger px-4 text-sm font-semibold text-white transition-colors hover:bg-danger/90 md:min-h-9 md:px-3 md:text-xs">Excluir anotação</button>
              ) : (
                <button type="button" onClick={() => openDialog('edit')} className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-background transition-colors hover:bg-primary-hover md:min-h-9 md:px-3 md:text-xs">Editar</button>
              )}
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  )
}

