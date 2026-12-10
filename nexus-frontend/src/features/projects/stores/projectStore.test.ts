import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PROJECT_COLORS } from '../constants/projectColors'
import { useProjectStore, type ProjectInput } from './projectStore'
import { resetDashboardStores } from '../../../test/resetDashboardStores'

const projectInput = (overrides: Partial<ProjectInput> = {}): ProjectInput => ({
  name: 'Projeto Nexus',
  description: 'Descrição inicial',
  color: 'emerald',
  status: 'active',
  progress: 40,
  dueDate: '2026-12-20',
  ...overrides,
})

describe('projectStore', () => {
  beforeEach(resetDashboardStores)
  afterEach(resetDashboardStores)

  it('define as oito cores de projeto com seus valores hexadecimais', () => {
    expect(PROJECT_COLORS.map(({ value, hex }) => [value, hex])).toEqual([
      ['emerald', '#10B981'], ['blue', '#3B82F6'], ['violet', '#8B5CF6'], ['amber', '#F59E0B'],
      ['rose', '#EC4899'], ['red', '#EF4444'], ['cyan', '#06B6D4'], ['orange', '#F97316'],
    ])

    for (const color of PROJECT_COLORS) {
      expect(useProjectStore.getState().createProject(projectInput({ color: color.value }))).toBe(true)
    }
    expect(useProjectStore.getState().projects.map(({ color }) => color)).toEqual(
      PROJECT_COLORS.map(({ value }) => value).reverse(),
    )
  })

  it('normaliza criação, limita progresso a 0–100 e permite prazo ausente', () => {
    useProjectStore.getState().createProject(projectInput({ name: '  Pesquisa  ', description: '  texto  ', progress: -5, dueDate: '' }))
    useProjectStore.getState().createProject(projectInput({ name: 'Entrega', progress: 150 }))

    expect(useProjectStore.getState().projects.find(({ name }) => name === 'Pesquisa')).toMatchObject({
      name: 'Pesquisa', description: 'texto', progress: 0, dueDate: undefined,
    })
    expect(useProjectStore.getState().projects.find(({ name }) => name === 'Entrega')?.progress).toBe(100)
    expect(useProjectStore.getState().projects[0].createdAt).toBeTruthy()
  })

  it('rejeita nome vazio e progresso não finito', () => {
    expect(useProjectStore.getState().createProject(projectInput({ name: '   ' }))).toBe(false)
    expect(useProjectStore.getState().createProject(projectInput({ progress: Number.NaN }))).toBe(false)
    expect(useProjectStore.getState().projects).toEqual([])
  })

  it('atualiza e exclui projetos', () => {
    useProjectStore.getState().createProject(projectInput())
    const projectId = useProjectStore.getState().projects[0].id

    expect(useProjectStore.getState().updateProject(projectId, projectInput({ name: 'Atualizado', progress: 72.6, status: 'paused' }))).toBe(true)
    expect(useProjectStore.getState().projects[0]).toMatchObject({ name: 'Atualizado', progress: 73, status: 'paused' })
    useProjectStore.getState().deleteProject(projectId)
    expect(useProjectStore.getState().projects).toEqual([])
  })

  it('recupera registros antigos sem prazo opcional pelo persist middleware', async () => {
    const legacyProject = {
      id: 'legacy-project', name: 'Projeto antigo', description: '', color: 'emerald',
      status: 'active', progress: 30, createdAt: '2025-01-01T00:00:00.000Z',
    }
    localStorage.setItem('nexus_projects', JSON.stringify({ state: { projects: [legacyProject] }, version: 0 }))

    await useProjectStore.persist.rehydrate()

    expect(useProjectStore.getState().projects[0]).toEqual(legacyProject)
    expect(useProjectStore.getState().projects[0].dueDate).toBeUndefined()
  })

  it('retorna false ao atualizar id inexistente sem alterar a lista', () => {
    useProjectStore.getState().createProject(projectInput({ name: 'Projeto preservado' }))
    const before = useProjectStore.getState().projects

    const result = useProjectStore.getState().updateProject('missing-project', projectInput({ name: 'Sem alvo' }))

    expect(result).toBe(false)
    expect(useProjectStore.getState().projects).toEqual(before)
  })

  it('rejeita atualização com nome inválido sem modificar o projeto', () => {
    useProjectStore.getState().createProject(projectInput())
    const projectId = useProjectStore.getState().projects[0].id
    const before = useProjectStore.getState().projects

    expect(useProjectStore.getState().updateProject(projectId, projectInput({ name: ' ' }))).toBe(false)
    expect(useProjectStore.getState().projects).toEqual(before)
  })
})
