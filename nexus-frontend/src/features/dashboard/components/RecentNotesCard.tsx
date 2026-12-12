import { memo, useState } from 'react'
import { motion } from 'motion/react'
import { StickyNote } from 'lucide-react'
import NoteActionsMenu from '../../notes/components/NoteActionsMenu'
import { useNoteStore } from '../../notes/stores/noteStore'
import { dashboardDataSource } from '../data/dashboardDataSource'
import OperationStatus from '../../../shared/components/OperationStatus'

function RecentNotesCard({ order, visible, compactPair = false }: { order: number; visible: boolean; compactPair?: boolean }) {
  const notes = useNoteStore((state) => state.notes)
  const [operationStatus, setOperationStatus] = useState('')
  return (
<motion.section
          id="dashboard-notes"
          style={{ order, display: visible ? undefined : 'none' }}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className={`min-w-0 rounded-2xl border border-border bg-surface p-3 transition-all duration-300 hover:border-border-hover md:p-5 md:col-span-1 xl:col-span-2 ${compactPair ? 'min-[360px]:col-span-2' : ''}`}
        >
          <OperationStatus message={operationStatus} />
          <div className="mb-3 flex items-center justify-between gap-2 md:mb-5">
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

          </div>

          <ul aria-label="Anotações recentes" className="space-y-2">
            {notes.length === 0 ? (
              <li className="flex min-h-28 flex-col items-center justify-center rounded-xl border border-dashed border-border p-4 text-center">
                <StickyNote size={18} className="text-subtle" />
                <p className="mt-2 text-xs text-muted">
                  Suas anotações capturadas aparecerão aqui.
                </p>
              </li>
            ) : notes.slice(0, 3).map((note) => (
              <li
                key={note.id}
                data-search-id={`note:${note.id}`}
                className="flex items-center gap-2 rounded-xl bg-background/60 p-2.5 transition-colors hover:bg-surface-hover md:gap-3 md:p-3"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400 md:h-10 md:w-10">
                  <StickyNote size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium">
                    {note.content}
                  </p>
                </div>

                <time className="shrink-0 text-xs text-muted" dateTime={note.updatedAt ?? note.createdAt}>
                  {new Date(note.updatedAt ?? note.createdAt).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: 'short',
                  }).replace('.', '')}
                </time>
                <NoteActionsMenu
                  note={note}
                  onUpdate={(noteId, content) => dashboardDataSource.notes.update(noteId, { content })}
                  onDelete={(noteId) => dashboardDataSource.notes.delete(noteId)}
                  onOperationStatus={setOperationStatus}
                />
              </li>
            ))}
          </ul>
        </motion.section>
  )
}

export default memo(RecentNotesCard)
