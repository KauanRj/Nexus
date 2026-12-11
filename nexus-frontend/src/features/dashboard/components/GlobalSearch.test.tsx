import { Profiler } from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import GlobalSearch from './GlobalSearch'
import { useTaskStore } from '../../tasks/stores/taskStore'
import { resetDashboardStores } from '../../../test/resetDashboardStores'

describe('GlobalSearch subscriptions', () => {
  beforeEach(resetDashboardStores)

  it('does not subscribe to records while closed and shows their latest values when opened', async () => {
    const user = userEvent.setup()
    const onRender = vi.fn()
    const task = {
      id: '2fdb733e-1e07-4a17-9ad9-32be2c7d5082',
      title: 'Revisar relatório',
      category: 'Pessoal',
      time: '10:00',
      completed: false,
    }
    const view = render(
      <Profiler id="global-search" onRender={onRender}>
        <GlobalSearch open={false} onClose={vi.fn()} />
      </Profiler>,
    )
    const closedCommitCount = onRender.mock.calls.length

    act(() => useTaskStore.setState({ tasks: [task] }))

    expect(onRender).toHaveBeenCalledTimes(closedCommitCount)

    view.rerender(
      <Profiler id="global-search" onRender={onRender}>
        <GlobalSearch open onClose={vi.fn()} />
      </Profiler>,
    )
    const input = await screen.findByRole('textbox', { name: 'Termo de busca' })
    await user.type(input, 'relatório')
    expect(await screen.findByText('Revisar relatório')).toBeInTheDocument()

    act(() => useTaskStore.setState({ tasks: [{ ...task, title: 'Relatório atualizado' }] }))

    expect(await screen.findByText('Relatório atualizado')).toBeInTheDocument()
  })
})
