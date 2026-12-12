import { CalendarDays, FolderKanban, Pencil, Trash2 } from 'lucide-react'
import { motion } from 'motion/react'
import type { Project, ProjectStatus } from '../schemas/projectSchemas'
import { PROJECT_COLORS } from '../constants/projectColors'
import { formatProjectDueDate } from '../utils/projectDates'

const statusLabels: Record<ProjectStatus, string> = {
  active: 'Em andamento',
  paused: 'Pausado',
  completed: 'Concluído',
}

interface ProjectListProps {
  projects: readonly Project[]
  onEdit: (project: Project) => void
  onDelete: (project: Project) => void
}

export default function ProjectList({ projects, onEdit, onDelete }: ProjectListProps) {
  if (projects.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 py-6 text-center">
        <FolderKanban size={21} className="text-subtle" />
        <p className="mt-2 text-sm font-medium">Nenhum projeto cadastrado</p>
        <p className="mt-1 max-w-xs text-xs text-muted">Crie um projeto para acompanhar seus objetivos e progresso.</p>
      </div>
    )
  }

  return (
    <ul aria-label="Lista de projetos" className="max-h-64 flex-1 space-y-2 overflow-y-auto pr-1">
      {projects.map((project) => {
        const color = PROJECT_COLORS.find((item) => item.value === project.color) ?? PROJECT_COLORS[0]
        return (
          <motion.li key={project.id} data-search-id={`project:${project.id}`} layout className="rounded-xl bg-background/60 p-2.5 transition-colors hover:bg-surface-hover md:p-3">
            <div className="flex items-start gap-3">
              <div style={{ backgroundColor: `${color.hex}1A`, color: color.hex }} className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                <FolderKanban size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="min-w-0 flex-1 truncate text-sm font-semibold">{project.name}</h4>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-medium text-muted">{statusLabels[project.status]}</span>
                </div>
                {project.description && <p className="mt-1 hidden line-clamp-1 text-xs text-muted md:block">{project.description}</p>}
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-border" role="progressbar" aria-label={`Progresso de ${project.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={project.progress} aria-valuetext={`${project.progress}% concluído`}>
                    <motion.div initial={{ width: 0 }} animate={{ width: `${project.progress}%` }} transition={{ duration: 0.45, ease: 'easeOut' }} style={{ backgroundColor: color.hex }} className="h-full rounded-full" />
                  </div>
                  <span className="w-9 text-right text-[10px] tabular-nums text-muted">{project.progress}%</span>
                </div>
                {project.dueDate && <p className="mt-1.5 flex items-center gap-1 text-[10px] text-muted"><CalendarDays size={11} /> Prazo {formatProjectDueDate(project.dueDate)}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-0.5">
                <button type="button" onClick={() => onEdit(project)} aria-label={`Editar projeto ${project.name}`} className="flex h-11 w-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-primary md:h-9 md:w-9"><Pencil size={14} /></button>
                <button type="button" onClick={() => onDelete(project)} aria-label={`Excluir projeto ${project.name}`} className="flex h-11 w-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-500/10 hover:text-red-400 md:h-9 md:w-9"><Trash2 size={14} /></button>
              </div>
            </div>
          </motion.li>
        )
      })}
    </ul>
  )
}
