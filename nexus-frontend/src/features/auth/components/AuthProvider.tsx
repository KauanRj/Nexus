
import { useEffect, useState } from 'react'
import { refreshSession } from '../services/authService'

interface AuthProviderProps {
  children: React.ReactNode
}

let initializationPromise: Promise<void> | null = null

function initializeSession(): Promise<void> {
  if (!initializationPromise) {
    initializationPromise = refreshSession()
      .then(() => undefined)
      .catch((error: unknown) => {
        console.error('Erro ao restaurar a sessão:', error)
      })
  }

  return initializationPromise
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [isInitializing, setIsInitializing] = useState(true)

  useEffect(() => {
    let active = true

    initializeSession().finally(() => {
      if (active) {
        setIsInitializing(false)
      }
    })

    return () => {
      active = false
    }
  }, [])

  if (isInitializing) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-primary" />

          <p className="text-sm text-muted">
            Preparando seu espaço...
          </p>
        </div>
      </main>
    )
  }

  return children
}
