import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DashboardPage from '../pages/DashboardPage'
import HabitsCard from './HabitsCard'
import AgendaCard from './AgendaCard'
import ProjectsCard from './ProjectsCard'
import { useAgendaStore } from '../../agenda/stores/agendaStore'
import { useHabitStore } from '../../habits/stores/habitStore'
import { useProjectStore } from '../../projects/stores/projectStore'
import { useTaskStore } from '../../tasks/stores/taskStore'
import { resetDashboardStores } from '../../../test/resetDashboardStores'
import { getTodayDate } from '../../habits/utils/habitDates'

describe('formulários do Dashboard', () => {
  beforeEach(resetDashboardStores)
  afterEach(() => vi.restoreAllMocks())

  it('cria uma tarefa com campos obrigatórios e mostra o estado vazio inicial', async () => {
    const user = userEvent.setup()
    render(<DashboardPage />)

    expect(useTaskStore.getState().tasks).toEqual([])
    await user.click(screen.getByRole('button', { name: /Nova tarefa/i }))
    expect(screen.getByRole('dialog', { name: 'Nova tarefa' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Adicionar tarefa' }))
    expect(useTaskStore.getState().tasks).toEqual([])
    expect(screen.getByLabelText(/Nome da tarefa/)).toBeRequired()

    await user.type(screen.getByLabelText(/Nome da tarefa/), 'Revisar relatório')
    await user.type(screen.getByLabelText(/Horário/), '10:30')
    await user.click(screen.getByRole('button', { name: 'Adicionar tarefa' }))

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Nova tarefa' })).not.toBeInTheDocument())
    expect(screen.getByRole('status')).toHaveTextContent('Tarefa adicionada.')
    expect(screen.getByRole('checkbox', { name: 'Concluir tarefa: Revisar relatório' })).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Concluir tarefa: Revisar relatório' }))
    expect(screen.getByRole('status')).toHaveTextContent('Tarefa concluída.')
    expect(screen.getByRole('checkbox', { name: 'Reabrir tarefa: Revisar relatório' })).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Excluir tarefa: Revisar relatório' }))
    expect(screen.getByRole('status')).toHaveTextContent('Tarefa excluída.')
    expect(screen.queryByRole('button', { name: 'Reabrir tarefa: Revisar relatório' })).not.toBeInTheDocument()
  })

  it('mantém o formulário aberto e os dados inalterados quando a persistência falha', async () => {
    const user = userEvent.setup()
    render(<DashboardPage />)
    await user.click(screen.getByRole('button', { name: /Nova tarefa/i }))
    await user.type(screen.getByLabelText(/Nome da tarefa/), 'Tarefa sem gravação')
    await user.type(screen.getByLabelText(/Horário/), '10:30')

    const originalSetItem = localStorage.setItem.bind(localStorage)
    vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === 'nexus_tasks') throw new DOMException('Quota excedida', 'QuotaExceededError')
      originalSetItem(key, value)
    })

    await user.click(screen.getByRole('button', { name: 'Adicionar tarefa' }))

    expect(useTaskStore.getState().tasks).toEqual([])
    expect(screen.getByRole('dialog', { name: 'Nova tarefa' })).toBeInTheDocument()
    expect(screen.getByLabelText(/Nome da tarefa/)).toHaveValue('Tarefa sem gravação')
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível gravar os dados neste dispositivo.')
  })

  it('cria, conclui e exclui um hábito pelo formulário e pela lista', async () => {
    const user = userEvent.setup()
    render(<HabitsCard order={0} visible detailsOpen onToggleDetails={() => undefined} />)

    expect(screen.getByText('Nenhum hábito cadastrado')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: /Novo hábito/i })[0])
    expect(screen.getByLabelText(/Nome do hábito/)).toBeRequired()
    expect(screen.getByLabelText(/Horário/)).toBeRequired()
    await user.click(screen.getByRole('button', { name: 'Adicionar' }))
    expect(useHabitStore.getState().habits).toEqual([])
    await user.type(screen.getByLabelText(/Nome do hábito/), 'Caminhar')
    await user.type(screen.getByLabelText(/Horário/), '07:15')
    await user.click(screen.getByRole('button', { name: 'Adicionar' }))

    expect(useHabitStore.getState().habits[0]).toMatchObject({ title: 'Caminhar', time: '07:15' })
    expect(screen.getByRole('status')).toHaveTextContent('Hábito adicionado.')
    await user.click(screen.getByRole('button', { name: 'Concluir hábito: Caminhar' }))
    expect(screen.getByRole('status')).toHaveTextContent('Hábito registrado hoje.')
    expect(useHabitStore.getState().habits[0].completedDates.length).toBe(1)
    await user.click(screen.getByRole('button', { name: 'Excluir hábito: Caminhar' }))
    expect(screen.getByRole('status')).toHaveTextContent('Hábito excluído.')
    expect(useHabitStore.getState().habits).toEqual([])
  })

  it('expõe progresso diário e o histórico semanal dos hábitos com nomes e valores', () => {
    render(<HabitsCard order={0} visible detailsOpen onToggleDetails={() => undefined} />)

    const progress = screen.getByRole('progressbar', { name: 'Progresso diário dos hábitos' })
    expect(progress).toHaveAttribute('aria-valuenow', '0')
    expect(progress).toHaveAttribute('aria-valuetext', 'Nenhum hábito cadastrado')

    act(() => useHabitStore.setState({
      habits: [{ id: 'habit-1', title: 'Caminhar', time: '07:00', completedDates: [getTodayDate()] }],
    }))

    expect(screen.getByRole('progressbar', { name: 'Progresso diário dos hábitos' })).toHaveAttribute('aria-valuenow', '100')
    expect(screen.getByRole('progressbar', { name: 'Progresso diário dos hábitos' })).toHaveAttribute('aria-valuetext', '1 de 1 hábitos concluídos hoje')
    expect(screen.getByRole('list', { name: 'Últimos sete dias de Caminhar' })).toBeInTheDocument()
  })

  it('valida os campos de evento e permite criar e excluir um evento', async () => {
    const user = userEvent.setup()
    render(<AgendaCard order={0} visible />)
    expect(screen.getByText('Nenhum evento agendado')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Novo evento/i }))

    expect(screen.getByLabelText(/Título/)).toBeRequired()
    expect(screen.getByLabelText(/Data/)).toBeRequired()
    expect(screen.getByLabelText(/Horário/)).toBeRequired()
    expect(screen.getByLabelText(/Descrição/)).not.toBeRequired()
    await user.click(screen.getByRole('button', { name: 'Salvar evento' }))
    expect(useAgendaStore.getState().events).toEqual([])
    await user.type(screen.getByLabelText(/Título/), 'Consulta')
    await user.type(screen.getByLabelText(/Data/), '2026-12-12')
    await user.type(screen.getByLabelText(/Horário/), '09:30')
    await user.click(screen.getByRole('button', { name: 'Salvar evento' }))

    expect(useAgendaStore.getState().events[0]).toMatchObject({ title: 'Consulta', date: '2026-12-12', time: '09:30' })
    expect(screen.getByRole('status')).toHaveTextContent('Evento adicionado à agenda.')
    await user.click(screen.getByRole('button', { name: 'Excluir evento Consulta' }))
    expect(useAgendaStore.getState().events).toEqual([])
  })

  it('cria, edita e exclui projeto com confirmação', async () => {
    const user = userEvent.setup()
    render(<ProjectsCard order={0} visible />)

    expect(screen.getByText('Nenhum projeto cadastrado')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Novo projeto/i }))
    await user.type(screen.getByLabelText(/Nome/), 'Site pessoal')
    await user.click(screen.getByRole('button', { name: 'Criar projeto' }))
    expect(useProjectStore.getState().projects[0].name).toBe('Site pessoal')
    expect(screen.getByRole('status')).toHaveTextContent('Projeto criado.')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projeto/i })).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Editar projeto Site pessoal' }))
    await user.clear(screen.getByLabelText(/Nome/))
    await user.type(screen.getByLabelText(/Nome/), 'Portfólio')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    expect(useProjectStore.getState().projects[0].name).toBe('Portfólio')
    expect(screen.getByRole('status')).toHaveTextContent('Projeto atualizado.')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projeto/i })).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Excluir projeto Portfólio' }))
    const deleteDialog = screen.getByRole('dialog', { name: 'Excluir projeto?' })
    expect(deleteDialog).toBeInTheDocument()
    expect(deleteDialog).toHaveAttribute('aria-describedby', 'delete-project-description')
    expect(deleteDialog).toHaveAttribute('aria-modal', 'true')
    const cancelButtons = screen.getAllByRole('button', { name: 'Cancelar' })
    const deleteDialogCancelButton = cancelButtons.at(-1)
    if (!deleteDialogCancelButton) throw new Error('Botão Cancelar do diálogo de exclusão não encontrado.')
    await waitFor(() => expect(deleteDialogCancelButton).toHaveFocus())
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Excluir projeto?' })).not.toBeInTheDocument())
    await waitFor(() => expect(screen.getByRole('button', { name: 'Excluir projeto Portfólio' })).toHaveFocus())
    await user.click(screen.getByRole('button', { name: 'Excluir projeto Portfólio' }))
    const reopenedCancel = screen.getByRole('button', { name: 'Cancelar' })
    await waitFor(() => expect(reopenedCancel).toHaveFocus())
    await user.click(reopenedCancel)
    expect(useProjectStore.getState().projects).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Excluir projeto Portfólio' }))
    await user.click(screen.getByRole('button', { name: 'Excluir projeto' }))
    expect(useProjectStore.getState().projects).toEqual([])
    expect(screen.getByRole('status')).toHaveTextContent('Projeto excluído.')
    await waitFor(() => expect(screen.getByRole('button', { name: /Novo projeto/i })).toHaveFocus())
  })
})
