
import { useAuthStore } from '../stores/authStore'
import { z } from 'zod'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

const apiErrorResponseSchema = z.object({ message: z.string().optional(), detail: z.string().optional() }).passthrough()
const csrfResponseSchema = z.object({ token: z.string(), headerName: z.string() })

function isJsonContentType(contentType: string | null): boolean {
  const mediaType = contentType?.split(';', 1)[0]?.trim().toLowerCase()
  return mediaType === 'application/json' || mediaType?.endsWith('+json') === true
}

export class ApiError extends Error {
  public readonly status: number

  constructor(message: string, status: number) {
    super(message)

    this.name = 'ApiError'
    this.status = status
  }
}

async function obterTokenCsrf(): Promise<z.infer<typeof csrfResponseSchema>> {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
  })

  if (!response.ok) {
    throw new ApiError(
      'Não foi possível obter o token de segurança.',
      response.status,
    )
  }

  const responseData: unknown = await response.json()
  const parsed = csrfResponseSchema.safeParse(responseData)
  if (!parsed.success) {
    throw new ApiError('O servidor retornou um token de segurança inválido.', response.status)
  }

  return parsed.data
}

export function apiRequest<T>(
  endpoint: string,
  options: RequestInit | undefined,
  responseSchema: z.ZodType<T>,
): Promise<T>
export function apiRequest(
  endpoint: string,
  options?: RequestInit,
): Promise<unknown>
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  responseSchema?: z.ZodType<T>,
): Promise<T | unknown> {
  const method = (options.method || 'GET').toUpperCase()
  const headers = new Headers(options.headers)

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const accessToken = useAuthStore.getState().accessToken

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = await obterTokenCsrf()
    headers.set(csrf.headerName, csrf.token)
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
  })

  if (response.status === 204) {
    if (responseSchema) {
      throw new ApiError('O servidor retornou uma resposta vazia inesperada.', response.status)
    }
    return undefined
  }

  const contentType = response.headers.get('content-type')

  const responseData: unknown = isJsonContentType(contentType)
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    const errorData = apiErrorResponseSchema.safeParse(responseData)

    throw new ApiError(
      errorData.success && (errorData.data.message || errorData.data.detail)
        ? errorData.data.message || errorData.data.detail || 'Ocorreu um erro ao comunicar com o servidor.'
        : 'Ocorreu um erro ao comunicar com o servidor.',
      response.status,
    )
  }

  if (!responseSchema) return responseData

  const parsed = responseSchema.safeParse(responseData)
  if (!parsed.success) {
    throw new ApiError('O servidor retornou uma resposta em formato inválido.', response.status)
  }

  return parsed.data
}
