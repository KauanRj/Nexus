import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'motion/react'

import { AuthProvider } from './features/auth/components/AuthProvider'
import { PublicRoute } from './features/auth/components/PublicRoute'
import { ProtectedRoute } from './features/auth/components/ProtectedRoute'

import { RouteChunkBoundary } from './shared/components/RouteChunkBoundary'
import { RouteLoadingState } from './shared/components/RouteLoadingState'

const LoginPage = lazy(() => import('./features/auth/pages/LoginPage'))
const DashboardPage = lazy(() => import('./features/dashboard/pages/DashboardPage'))
const DashboardLayout = lazy(() => import('./features/dashboard/layouts/DashboardLayout'))
const NotesPage = lazy(() => import('./features/notes/pages/NotesPage'))
const FocusRuntime = lazy(() =>
  import('./features/focus/FocusRuntime').then((module) => ({ default: module.FocusRuntime })),
)

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <RouteChunkBoundary>
            <Suspense fallback={<RouteLoadingState />}>
              <Routes>
                {/* Rotas públicas */}
                <Route element={<PublicRoute />}>
                  <Route path="/login" element={<LoginPage />} />
                </Route>

                {/* Rotas protegidas */}
                <Route element={<ProtectedRoute />}>
                  <Route element={<FocusRuntime />}>
                    <Route element={<DashboardLayout />}>
                      <Route path="/dashboard" element={<DashboardPage />} />
                      <Route path="/notes/*" element={<NotesPage />} />
                    </Route>
                  </Route>
                </Route>

                {/* Rota padrão */}
                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </Suspense>
          </RouteChunkBoundary>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  )
}

export default App
