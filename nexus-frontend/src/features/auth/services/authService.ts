
import { apiRequest, ApiError } from '../../../services/api'
import { useAuthStore } from '../stores/authStore'
import type { LoginFormData } from '../schemas/loginSchema'

export interface LoginResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
}

export async function login(
  credentials: LoginFormData,
): Promise<LoginResponse> {
  const response = await apiRequest<LoginResponse>(
    '/api/v1/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({
        email: credentials.email,
        senha: credentials.password,
      }),
    },
  )

  useAuthStore.getState().setAccessToken(response.accessToken)

  return response
}

export async function refreshSession(): Promise<boolean> {
  try {
    const response = await apiRequest<LoginResponse>(
      '/api/v1/auth/refresh',
      {
        method: 'POST',
      },
    )

    useAuthStore.getState().setAccessToken(response.accessToken)

    return true
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      useAuthStore.getState().clearAuth()
      return false
    }

    throw error
  }
}
