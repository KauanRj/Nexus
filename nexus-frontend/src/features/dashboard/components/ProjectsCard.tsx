import { memo, useRef, useState, type RefObject } from 'react'
import type { FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  FolderKanban,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  type Project,
  type ProjectInput,
  useProjectStore,
} from '../../projects/stores/projectStore'
import useDashboardCreateRequest from '../hooks/useDashboardCreateRequest'
import useModalFocus from '../../../shared/hooks/useModalFocus'
import { dashboardDataSource } from '../data/dashboardDataSource'
import type { DataResult } from '../data/contracts'
import DataResultFeedback from '../../../shared/components/DataResultFeedback'
import OperationStatus from '../../../shared/components/OperationStatus'
import ProjectForm from '../../projects/components/ProjectForm'
import ProjectList from '../../projects/components/ProjectList'

const emptyProject: ProjectInput = {
  name: '',
  description: '',
  color: 'emerald',
  status: 'active',
  progress: 0,
  dueDate: undefined,
}

function ProjectDeleteConfirmation({
  project,
  result,
  onCancel,
  onConfirm,
  cancelRef,
  fallbackRef,
}: {
  project: Project
  result: DataResult | null
  onCancel: () => void
  onConfirm: () => void
  cancelRef: RefObject<HTMLButtonElement | null>
  fallbackRef: RefObject<HTMLButtonElement | null>
}) {
  const dialogRef = useRef<HTMLDivElement>(null)
  useModalFocus(true, dialogRef, {
    onEscape: onCancel,
    initialFocusRef: cancelRef,
    fallbackFocusRef: fallbackRef,
  })

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onPointerDown={(event) => { if (event.target === event.currentTarget) onCancel() }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="presentation"
    >
      <motion.div
        ref={dialogRef}
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        aria-labelledby="delete-project-title"
        aria-describedby="delete-project-description"
        aria-modal="true"
        role="dialog"
        tabIndex={-1}
        className="max-h-[calc(100dvh-2rem)] w-full max-w-sm space-y-4 overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
            <Trash2 size={18} />
          </div>
          <div>
            <h2 id="delete-project-title" className="text-base font-semibold">Excluir projeto?</h2>
            <p id="delete-project-description" className="mt-1 text-sm text-muted">
              “{project.name}” será removido permanentemente deste dispositivo.
            </p>
            <div className="mt-3"><DataResultFeedback result={result} /></div>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button ref={cancelRef} type="button" onClick={onCancel} className="min-h-11 rounded-lg px-3 text-xs font-semibold text-muted hover:bg-surface-hover md:min-h-9">Cancelar</button>
          <button type="button" onClick={onConfirm} className="min-h-11 rounded-lg bg-danger-action px-3 text-xs font-semibold text-white transition-colors hover:bg-red-700 md:min-h-9">Excluir projeto</button>
        </div>
      </motion.div>
    </motion.div>
  )
}

function ProjectsCard({ order, visible, compactPair = false }: { order: number; visible: boolean; compactPair?: boolean }) {
  const projects = useProjectStore((state) => state.projects)
  const [formOpen, setFormOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)
  const [form, setForm] = useState<ProjectInput>(emptyProject)
  const [mutationResult, setMutationResult] = useState<DataResult | null>(null)
  const [operationStatus, setOperationStatus] = useState('')
  const createProjectButtonRef = useRef<HTMLButtonElement>(null)
  const cancelDeleteButtonRef = useRef<HTMLButtonElement>(null)

  useDashboardCreateRequest('project', () => {
    openCreateForm()
  })

  function openCreateForm() {
    setMutationResult(null)
    setEditingProject(null)
    setForm(emptyProject)
    setFormOpen(true)
  }

  function openEditForm(project: Project) {
    setMutationResult(null)
    setEditingProject(project)
    setForm({
      name: project.name,
      description: project.description,
      color: project.color,
      status: project.status,
      progress: project.progress,
      dueDate: project.dueDate,
    })
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditingProject(null)
    setMutationResult(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setOperationStatus('')
    const result = editingProject
      ? await dashboardDataSource.projects.update(editingProject.id, form)
      : await dashboardDataSource.projects.create(form)
    setMutationResult(result.ok ? null : result)
    setOperationStatus(result.ok ? (editingProject ? 'Projeto atualizado.' : 'Projeto criado.') : '')
    if (result.ok) {
      closeForm()
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setOperationStatus('')
    const result = await dashboardDataSource.projects.delete(deleteTarget.id)
    setMutationResult(result.ok ? null : result)
    if (result.ok) {
      setOperationStatus('Projeto excluído.')
      setDeleteTarget(null)
    }
  }

  return (
    <motion.section
      id="dashboard-projects"
      style={{ order, display: visible ? undefined : 'none' }}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.35 }}
      className={`flex min-h-0 min-w-0 flex-col rounded-2xl border border-border bg-surface p-3 transition-all duration-300 hover:border-border-hover md:min-h-[280px] md:p-5 md:col-span-1 xl:col-span-2 ${compactPair ? 'min-[360px]:col-span-2' : ''}`}
    >
      <OperationStatus message={operationStatus} />
      <div className="mb-3 flex items-center justify-between gap-2 md:mb-4 md:gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
            <FolderKanban size={19} className="text-amber-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">Seus projetos</h3>
            <p className="mt-0.5 text-xs text-muted">
              {projects.length === 1 ? '1 projeto' : `${projects.length} projetos`}
            </p>
          </div>
        </div>
        <button
          ref={createProjectButtonRef}
          type="button"
          onClick={openCreateForm}
          className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-primary px-2.5 text-[11px] font-semibold text-background transition-colors hover:bg-primary-hover md:min-h-9 md:gap-1.5 md:px-3 md:text-xs"
        >
          <Plus size={14} />
          <span className="md:hidden">Novo</span><span className="hidden md:inline">Novo projeto</span>
        </button>
      </div>

      <ProjectList projects={projects} onEdit={openEditForm} onDelete={(project) => { setMutationResult(null); setDeleteTarget(project) }} />

      <ProjectForm open={formOpen} editing={editingProject !== null} form={form} setForm={setForm} result={mutationResult} onClose={closeForm} onSubmit={handleSubmit} />

      {createPortal(
        <AnimatePresence>
          {deleteTarget && (
            <ProjectDeleteConfirmation
              key="project-delete-confirmation"
              project={deleteTarget}
              result={mutationResult}
              onCancel={() => setDeleteTarget(null)}
              onConfirm={() => { void handleDelete() }}
              cancelRef={cancelDeleteButtonRef}
              fallbackRef={createProjectButtonRef}
            />
          )}
        </AnimatePresence>,
        document.body,
      )}
    </motion.section>
  )
}

export default memo(ProjectsCard)

