import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { apiRequest } from './api'

function jsonResponse(value: unknown, status = 200, contentType = 'application/json') {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'content-type': contentType },
  })
}

describe('apiRequest', () => {
  let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>

  beforeEach(() => {
    fetchMock = vi.fn<typeof fetch>()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('valida a resposta HTTP com o schema informado', async () => {
    const responseSchema = z.object({ id: z.string() })
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 'record-1' }))

    await expect(apiRequest('/api/v1/test', undefined, responseSchema))
      .resolves.toEqual({ id: 'record-1' })
  })

  it('rejeita com ApiError um corpo bem-sucedido que não corresponde ao schema', async () => {
    const responseSchema = z.object({ id: z.string() })
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 42 }))

    await expect(apiRequest('/api/v1/test', undefined, responseSchema))
      .rejects.toMatchObject({ name: 'ApiError', status: 200 })
  })

  it('extrai a mensagem de erro de um corpo HTTP estruturado', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ success: false, message: 'Acesso negado' }, 403))

    await expect(apiRequest('/api/v1/protected'))
      .rejects.toMatchObject({ message: 'Acesso negado', status: 403 })
  })

  it('extrai a mensagem do contrato Problem Details application/problem+json', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({
      type: 'about:blank',
      title: 'Acesso negado',
      status: 403,
      success: false,
      code: 'ACCESS_DENIED',
      message: 'Você não tem permissão para realizar esta operação.',
      fieldErrors: {},
    }, 403, 'application/problem+json'))

    await expect(apiRequest('/api/v1/protected'))
      .rejects.toMatchObject({
        message: 'Você não tem permissão para realizar esta operação.',
        status: 403,
      })
  })

  it('usa o campo detail do Problem Details quando message não está presente', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({
      type: 'about:blank', title: 'Muitas requisições', status: 429,
      detail: 'Aguarde antes de tentar novamente.',
    }, 429, 'application/problem+json'))

    await expect(apiRequest('/api/v1/auth/login'))
      .rejects.toMatchObject({ message: 'Aguarde antes de tentar novamente.', status: 429 })
  })

  it('retorna undefined para HTTP 204 sem declarar uma resposta JSON', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ token: 'csrf-token', headerName: 'X-CSRF-TOKEN' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))

    await expect(apiRequest('/api/v1/auth/logout', { method: 'POST' })).resolves.toBeUndefined()
  })

  it('valida o token CSRF antes de enviar uma mutação', async () => {
    const responseSchema = z.object({ saved: z.boolean() })
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ token: 'csrf-token', headerName: 'X-CSRF-TOKEN' }))
      .mockResolvedValueOnce(jsonResponse({ saved: true }))

    await expect(apiRequest('/api/v1/items', {
      method: 'POST',
      body: JSON.stringify({ name: 'item' }),
    }, responseSchema)).resolves.toEqual({ saved: true })

    const mutationHeaders = new Headers(fetchMock.mock.calls[1]?.[1]?.headers)
    expect(mutationHeaders.get('X-CSRF-TOKEN')).toBe('csrf-token')
  })

  it('não envia a mutação quando o formato do token CSRF é inválido', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ token: 10, headerName: 'X-CSRF-TOKEN' }))

    await expect(apiRequest('/api/v1/items', { method: 'POST' }))
      .rejects.toMatchObject({ name: 'ApiError' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
