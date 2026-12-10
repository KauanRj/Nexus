import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import GlobalSearch from './GlobalSearch'
import DashboardPreferencesModal from './DashboardPreferencesModal'
import MobileLayout from '../layouts/MobileLayout'
import ProfileMenu from './ProfileMenu'
import { useDashboardCommandStore } from '../stores/dashboardCommandStore'
import { useDashboardPreferencesStore, defaultDashboardWidgets } from '../stores/dashboardPreferencesStore'
import { useTaskStore } from '../../tasks/stores/taskStore'
import { resetDashboardStores } from '../../../test/resetDashboardStores'

describe('busca global e comandos rápidos', () => {
  beforeEach(resetDashboardStores)

  it('filtra dados reais, ignora acentos e navega com setas e Enter', async () => {
    const user = userEvent.setup()
    useTaskStore.getState().createTask({ title: 'Revisar apresentação', category: 'Trabalho', time: '10:00' })
    const onClose = vi.fn()
    render(<GlobalSearch open onClose={onClose} />)

    await user.type(screen.getByRole('textbox', { name: 'Termo de busca' }), 'APRESENTACAO')
    expect(screen.getByRole('region', { name: 'Tarefas' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Revisar apresentação/ })).toBeInTheDocument()
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onClose).toHaveBeenCalledOnce()
    expect(useDashboardPreferencesStore.getState().widgets.find(({ id }) => id === 'tasks')?.visible).toBe(true)
  })

  it('expõe ações rápidas vazias, navega pelo teclado e fecha com Escape', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<GlobalSearch open onClose={onClose} />)

    expect(screen.getByText('Ações rápidas')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Criar tarefa' })).toBeInTheDocument()
    await user.keyboard('{ArrowDown}{Enter}')
    expect(useDashboardCommandStore.getState().createRequest?.target).toBe('habit')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('apresenta estado sem resultados e fecha com Escape', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<GlobalSearch open onClose={onClose} />)
    await user.type(screen.getByRole('textbox', { name: 'Termo de busca' }), 'sem correspondência')
    expect(screen.getByText('Nenhum resultado encontrado')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('mantém a busca aberta e anuncia falha ao reexibir um widget oculto', async () => {
    const user = userEvent.setup()
    useTaskStore.getState().createTask({ title: 'Tarefa em widget oculto', category: 'Pessoal', time: '10:00' })
    const widgets = useDashboardPreferencesStore.getState().widgets.map((widget) =>
      widget.id === 'tasks' ? { ...widget, visible: false } : widget,
    )
    useDashboardPreferencesStore.getState().saveWidgets(widgets)
    const originalSetItem = localStorage.setItem.bind(localStorage)
    vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === 'nexus_dashboard_preferences') throw new DOMException('Quota excedida', 'QuotaExceededError')
      originalSetItem(key, value)
    })
    const onClose = vi.fn()
    render(<GlobalSearch open onClose={onClose} />)

    await user.type(screen.getByRole('textbox', { name: 'Termo de busca' }), 'widget oculto')
    await user.click(screen.getByRole('button', { name: /Tarefa em widget oculto/ }))

    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível gravar os dados neste dispositivo.')
  })
})

describe('personalização dos widgets', () => {
  beforeEach(resetDashboardStores)

  it('permite ocultar, reordenar, restaurar e salvar preferências', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onSave = vi.fn()
    let currentDraft = defaultDashboardWidgets
    function PreferencesHarness() {
      const [draft, setDraft] = useState(defaultDashboardWidgets.map((widget) => ({ ...widget })))
      currentDraft = draft
      return <DashboardPreferencesModal open onClose={onClose} draft={draft} setDraft={setDraft} onSave={() => {
        onSave()
        useDashboardPreferencesStore.getState().saveWidgets(draft)
      }} />
    }
    render(<PreferencesHarness />)

    await user.click(screen.getByRole('switch', { name: 'Ocultar Meus hábitos' }))
    expect(currentDraft.find(({ id }) => id === 'habits')?.visible).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Mover Foco para cima' }))
    expect(currentDraft[1].id).toBe('focus')
    await user.click(screen.getByRole('button', { name: 'Restaurar padrão' }))
    expect(currentDraft).toEqual(defaultDashboardWidgets)
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    expect(onSave).toHaveBeenCalledOnce()
    expect(useDashboardPreferencesStore.getState().widgets).toEqual(defaultDashboardWidgets)
  })

  it('fecha o painel ao pressionar Escape', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<DashboardPreferencesModal open onClose={onClose} draft={defaultDashboardWidgets} setDraft={() => undefined} onSave={() => undefined} />)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(onClose).toHaveBeenCalled())
  })
})

describe('ações rápidas mobile', () => {
  beforeEach(resetDashboardStores)

  it('abre ações, seleciona nova tarefa e fecha o menu', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()
    render(<MemoryRouter><MobileLayout onSearch={() => undefined} onNotifications={() => undefined} onProfile={() => undefined} profileName="Ana" profileOpen={false} onCreate={onCreate}><div>Dashboard</div></MobileLayout></MemoryRouter>)
    await user.click(screen.getByRole('button', { name: 'Abrir ações rápidas' }))
    expect(screen.getByRole('group', { name: 'Ações rápidas' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Nova tarefa' }))
    expect(onCreate).toHaveBeenCalledWith('task')
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Ações rápidas' })).not.toBeInTheDocument())
  })
})

describe('menu de perfil mobile', () => {
  it('exibe identidade autenticada e permite fechar o Bottom Sheet com Escape', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<ProfileMenu
      variant="sheet"
      open
      onClose={onClose}
      user={{ id: 'u1', nome: 'Ana Pessoa', email: 'ana@example.test', fotoPerfil: null, ativo: true, criadoEm: '', atualizadoEm: '' }}
      isLoading={false}
      hasError={false}
      isLoggingOut={false}
      onLogout={() => undefined}
    />)
    expect(screen.getByRole('dialog', { name: 'Menu do perfil' })).toBeInTheDocument()
    expect(screen.getByText('ana@example.test')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
  })
})
