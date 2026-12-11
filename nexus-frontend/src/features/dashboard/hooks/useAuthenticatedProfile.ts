import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../../auth/services/api'
import { getCurrentUser, logout, type AuthenticatedUser } from '../../auth/services/authService'
import { useAuthStore } from '../../auth/stores/authStore'

export default function useAuthenticatedProfile() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<AuthenticatedUser | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileLoadError, setProfileLoadError] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  useEffect(() => {
    let active = true

    getCurrentUser()
      .then((user) => {
        if (active) setProfile(user)
      })
      .catch((error: unknown) => {
        if (!active) return
        if (error instanceof ApiError && error.status === 401) {
          useAuthStore.getState().clearAuth()
          return
        }
        setProfileLoadError(true)
      })
      .finally(() => {
        if (active) setProfileLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const handleLogout = useCallback(async () => {
    setIsLoggingOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      navigate('/login', {
        replace: true,
        state: {
          logoutError: 'O acesso local foi encerrado, mas não foi possível confirmar a revogação da sessão no servidor.',
        },
      })
    }
  }, [navigate])

  return { profile, profileLoading, profileLoadError, isLoggingOut, handleLogout }
}
