import { beforeEach, describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import TaskSummaryCard from './TaskSummaryCard'
import { resetDashboardStores } from '../../../test/resetDashboardStores'
import { useTaskStore } from '../../tasks/stores/taskStore'

describe('TaskSummaryCard accessibility', () => {
  beforeEach(resetDashboardStores)

  it('exposes task and weekly progress values and does not render an inert action', () => {
    render(<TaskSummaryCard order={0} visible />)
    act(() => useTaskStore.setState({
      tasks: [
        { id: 'task-1', title: 'Concluída', category: 'Trabalho', time: '10:00', completed: true, completedAt: new Date().toISOString() },
        { id: 'task-2', title: 'Pendente', category: 'Pessoal', time: '11:00', completed: false },
      ],
    }))

    expect(screen.getByRole('progressbar', { name: 'Progresso das tarefas' })).toHaveAttribute('aria-valuenow', '50')
    expect(screen.getByRole('progressbar', { name: 'Progresso das tarefas' })).toHaveAttribute('aria-valuetext', '1 de 2 tarefas concluídas')
    expect(screen.getAllByRole('progressbar')).toHaveLength(8)
    expect(screen.getAllByRole('progressbar', { name: /tarefas concluídas nesta semana/ })).toHaveLength(7)
    expect(screen.getAllByRole('progressbar', { name: /tarefas concluídas nesta semana/ })[0]).toHaveAttribute('aria-valuemin', '0')
    expect(screen.queryByRole('button', { name: 'Ver tarefas' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 4, name: 'Atividade semanal' })).toBeInTheDocument()
  })
})
