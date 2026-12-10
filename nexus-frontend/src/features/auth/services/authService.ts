
import { apiRequest, ApiError } from './api'
import { useAuthStore } from '../stores/authStore'
import type { LoginFormData } from '../schemas/loginSchema'
import {
  authenticatedUserSchema,
  loginResponseSchema,
  type AuthenticatedUser,
  type LoginResponse,
} from '../schemas/authResponseSchemas'

export type { AuthenticatedUser, LoginResponse } from '../schemas/authResponseSchemas'

export async function login(
  credentials: LoginFormData,
): Promise<LoginResponse> {
  const response = await apiRequest(
    '/api/v1/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({
        email: credentials.email,
        senha: credentials.password,
      }),
    },
    loginResponseSchema,
  )

  useAuthStore.getState().setAccessToken(response.accessToken)

  return response
}

export async function refreshSession(): Promise<boolean> {
  try {
    const response = await apiRequest(
      '/api/v1/auth/refresh',
      {
        method: 'POST',
      },
      loginResponseSchema,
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

export async function getCurrentUser(): Promise<AuthenticatedUser> {
  return apiRequest('/api/v1/users/me', undefined, authenticatedUserSchema)
}

export async function logout(): Promise<void> {
  try {
    await apiRequest('/api/v1/auth/logout', { method: 'POST' })
  } finally {
    useAuthStore.getState().clearAuth()
  }
}
