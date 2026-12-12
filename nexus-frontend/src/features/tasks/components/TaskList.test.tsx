import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Task } from '../schemas/taskSchemas'
import TaskList from './TaskList'

const task: Task = {
  id: 'task-1',
  title: 'Revisar relatório',
  category: 'Trabalho',
  time: '10:30',
  completed: false,
}

describe('TaskList accessibility and actions', () => {
  it('exposes a semantic task list with a named native checkbox and separate delete button', () => {
    const { container } = render(
      <TaskList tasks={[task]} onToggle={vi.fn()} onDelete={vi.fn()} />,
    )

    expect(screen.getByRole('list')).toBeInTheDocument()
    expect(screen.getByRole('listitem')).toHaveTextContent('Revisar relatório')
    expect(screen.getByRole('checkbox', { name: 'Concluir tarefa: Revisar relatório' })).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Excluir tarefa: Revisar relatório' })).toBeInTheDocument()
    expect(container.querySelector('button button, button input, button [role="button"]')).toBeNull()
  })

  it('keeps completion and deletion independent and supports both with the keyboard', async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    const onDelete = vi.fn()
    render(<TaskList tasks={[task]} onToggle={onToggle} onDelete={onDelete} />)

    const checkbox = screen.getByRole('checkbox', { name: 'Concluir tarefa: Revisar relatório' })
    checkbox.focus()
    await user.keyboard(' ')
    expect(onToggle).toHaveBeenCalledExactlyOnceWith(task.id)
    expect(onDelete).not.toHaveBeenCalled()

    const deleteButton = screen.getByRole('button', { name: 'Excluir tarefa: Revisar relatório' })
    deleteButton.focus()
    await user.keyboard('{Enter}')
    expect(onDelete).toHaveBeenCalledExactlyOnceWith(task.id)
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('exposes the completed state through native checkbox semantics', () => {
    render(
      <TaskList
        tasks={[{ ...task, completed: true, completedAt: '2026-12-11T10:30:00.000Z' }]}
        onToggle={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    expect(screen.getByRole('checkbox', { name: 'Reabrir tarefa: Revisar relatório' })).toBeChecked()
  })
})
