import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Project, ProjectInput } from '../schemas/projectSchemas'
import { legacyProjectSchema, projectSchema } from '../schemas/projectSchemas'
import { createValidatedPersistStorage } from '../../../shared/persistence/validatedPersistStorage'

export type { Project, ProjectColor, ProjectInput, ProjectStatus } from '../schemas/projectSchemas'

interface ProjectState {
  projects: Project[]
  createProject: (input: ProjectInput) => boolean
  updateProject: (projectId: string, input: ProjectInput) => boolean
  deleteProject: (projectId: string) => void
}

function normalizeInput(input: ProjectInput): ProjectInput | null {
  const name = input.name.trim()
  const progress = Number(input.progress)
  if (!name || !Number.isFinite(progress)) return null

  return {
    ...input,
    name,
    description: input.description.trim(),
    progress: Math.min(100, Math.max(0, Math.round(progress))),
    dueDate: input.dueDate || undefined,
  }
}

const projectPersistence = createValidatedPersistStorage<{ projects: Project[] }, Project>('nexus_projects', {
  schema: projectSchema,
  legacySchema: legacyProjectSchema,
  writeFormat: 'zustand',
})

export const getProjectPersistenceStatus = () => projectPersistence.getStatus()

export const useProjectStore = create<ProjectState>()(
  persist(
    (set, get) => ({
      projects: [],
      createProject: (input) => {
        const normalizedInput = normalizeInput(input)
        if (!normalizedInput) return false

        const project: Project = {
          ...normalizedInput,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        }
        set((state) => ({ projects: [project, ...state.projects] }))
        return true
      },
      updateProject: (projectId, input) => {
        const normalizedInput = normalizeInput(input)
        if (!normalizedInput) return false

        const currentProject = get().projects.find((project) => project.id === projectId)
        if (!currentProject) return false
        const unchanged = currentProject.name === normalizedInput.name
          && currentProject.description === normalizedInput.description
          && currentProject.color === normalizedInput.color
          && currentProject.status === normalizedInput.status
          && currentProject.progress === normalizedInput.progress
          && currentProject.dueDate === normalizedInput.dueDate
        if (unchanged) return true

        let updated = false
        set((state) => {
          if (!state.projects.some((project) => project.id === projectId)) return state

          updated = true
          return {
            projects: state.projects.map((project) =>
              project.id === projectId
                ? { ...project, ...normalizedInput }
                : project,
            ),
          }
        })
        return updated
      },
      deleteProject: (projectId) => {
        if (!get().projects.some((project) => project.id === projectId)) return
        set((state) => ({ projects: state.projects.filter((project) => project.id !== projectId) }))
      },
    }),
    {
      name: 'nexus_projects',
      version: projectPersistence.currentVersion,
      storage: projectPersistence.storage,
      partialize: (state) => ({ projects: state.projects }),
    },
  ),
)
