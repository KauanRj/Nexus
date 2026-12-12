import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import DashboardLayout from './DashboardLayout'
import DashboardPage from '../pages/DashboardPage'
import { useAuthStore } from '../../auth/stores/authStore'
import { useDashboardCommandStore } from '../stores/dashboardCommandStore'
import { useNoteStore } from '../../notes/stores/noteStore'
import { resetDashboardStores } from '../../../test/resetDashboardStores'

const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }))

vi.mock('../../auth/services/api', () => ({
  apiRequest,
  ApiError: class ApiError extends Error {
    status: number
    constructor(status: number) { super('API error'); this.status = status }
  },
}))

vi.mock('../../auth/services/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../auth/services/authService')>()
  return { ...actual, getCurrentUser: vi.fn(async () => userRecord) }
})

const userRecord = {
  id: 'user-1', nome: 'Ana Pessoa', email: 'ana@example.test', fotoPerfil: null,
  ativo: true, criadoEm: '2026-01-01T00:00:00.000Z', atualizadoEm: '2026-01-01T00:00:00.000Z',
}

function RoutedDashboard() {
  const location = useLocation()
  return (
    <>
      <output aria-label="Rota atual">{location.pathname}</output>
      <Routes>
        <Route path="/" element={<DashboardLayout />}><Route index element={<DashboardPage />} /></Route>
        <Route path="/login" element={<p>Login destination</p>} />
      </Routes>
    </>
  )
}

function renderDashboard() {
  return render(<MemoryRouter initialEntries={['/']}><RoutedDashboard /></MemoryRouter>)
}

describe('integração autenticada do Dashboard', () => {
  beforeEach(() => {
    resetDashboardStores()
    apiRequest.mockReset()
    apiRequest.mockImplementation((path: string) => Promise.resolve(path === '/api/v1/users/me' ? userRecord : undefined))
    useAuthStore.getState().setAccessToken('test-access-token')
  })

  it('apresenta perfil real e encerra a sessão chamando a API de logout', async () => {
    const user = userEvent.setup()
    renderDashboard()
    await user.click(screen.getAllByRole('button', { name: 'Abrir menu do perfil' })[0])
    expect(await screen.findByText('ana@example.test')).toBeInTheDocument()
    expect(screen.getByText('Ana Pessoa')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Sair da conta' }))

    await waitFor(() => expect(screen.getByLabelText('Rota atual')).toHaveTextContent('/login'))
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/auth/logout', { method: 'POST' })
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('encerra acesso local e redireciona mesmo quando a API de logout falha', async () => {
    const user = userEvent.setup()
    apiRequest.mockImplementation((path: string) => path === '/api/v1/users/me'
      ? Promise.resolve(userRecord)
      : Promise.reject(new Error('Network unavailable')))
    renderDashboard()
    await user.click(screen.getAllByRole('button', { name: 'Abrir menu do perfil' })[0])
    expect(await screen.findByText('ana@example.test')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Sair da conta' }))

    await waitFor(() => expect(screen.getByLabelText('Rota atual')).toHaveTextContent('/login'))
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('abre captura rápida por comando, rejeita vazio e salva por Ctrl+Enter', async () => {
    renderDashboard()
    actRequestNote()
    const input = await screen.findByRole('textbox', { name: 'Conteúdo da anotação' })
    expect(screen.getByRole('button', { name: 'Salvar anotação' })).toBeEnabled()
    expect(input).toBeRequired()
    fireEvent.change(input, { target: { value: 'Ideia para depois' } })
    fireEvent.keyDown(input, { key: 'Enter', ctrlKey: true })

    await waitFor(() => expect(useNoteStore.getState().notes[0]?.content).toBe('Ideia para depois'))
    expect(screen.getAllByRole('status').some((status) => status.textContent?.includes('Anotação salva.'))).toBe(true)
  })

  it('preserva o rascunho e anuncia a falha ao salvar captura rápida', async () => {
    const user = userEvent.setup()
    renderDashboard()
    actRequestNote()

    const input = await screen.findByRole('textbox', { name: 'Conteúdo da anotação' })
    expect(input).toBeRequired()
    await user.type(input, 'Rascunho que deve permanecer')
    const originalSetItem = localStorage.setItem.bind(localStorage)
    vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === 'nexus_notes') throw new DOMException('Quota excedida', 'QuotaExceededError')
      originalSetItem(key, value)
    })

    await user.click(screen.getByRole('button', { name: 'Salvar anotação' }))

    expect(screen.getByRole('dialog', { name: 'Captura rápida' })).toBeInTheDocument()
    expect(input).toHaveValue('Rascunho que deve permanecer')
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível gravar os dados neste dispositivo.')
  })
})

function actRequestNote() {
  act(() => useDashboardCommandStore.getState().requestCreate('note'))
}
