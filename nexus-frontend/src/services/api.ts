
import { useAuthStore } from '../features/auth/stores/authStore'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

interface ApiErrorResponse {
  success?: boolean
  message?: string
  data?: unknown
}

interface CsrfResponse {
  token: string
  headerName: string
}

export class ApiError extends Error {
  public readonly status: number

  constructor(message: string, status: number) {
    super(message)

    this.name = 'ApiError'
    this.status = status
  }
}

async function obterTokenCsrf(): Promise<CsrfResponse> {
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

  return response.json() as Promise<CsrfResponse>
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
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
    return undefined as T
  }

  const contentType = response.headers.get('content-type')

  const responseData = contentType?.includes('application/json')
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    const errorData = responseData as ApiErrorResponse

    throw new ApiError(
      errorData?.message || 'Ocorreu um erro ao comunicar com o servidor.',
      response.status,
    )
  }

  return responseData as T
}
