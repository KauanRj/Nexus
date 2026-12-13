import { useCallback, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import DesktopHeader from '../components/DesktopHeader'
import DashboardGreetingBar from '../components/DashboardGreetingBar'
import GlobalSearch from '../components/GlobalSearch'
import MobileLayout from './MobileLayout'
import ProfileMenu from '../components/ProfileMenu'
import QuickNoteCapture from '../components/QuickNoteCapture'
import useAuthenticatedProfile from '../hooks/useAuthenticatedProfile'
import useGlobalSearchShortcut from '../hooks/useGlobalSearchShortcut'
import useMobileViewport from '../hooks/useMobileViewport'
import { useDashboardCommandStore } from '../stores/dashboardCommandStore'

export default function DashboardLayout() {
  const location = useLocation()
  const isNotesRoute = location.pathname.startsWith('/notes')
  const isNotesEditorRoute = /^\/notes\/[^/]+\/?$/.test(location.pathname)
    && !['folders', 'tags', 'archive', 'trash', 'favorites', 'pinned', 'recent'].includes(location.pathname.split('/')[2] ?? '')
  const [activeProfileMenu, setActiveProfileMenu] = useState(false)
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false)
  const isMobileViewport = useMobileViewport()
  const requestCreate = useDashboardCommandStore((state) => state.requestCreate)
  const { profile, profileLoading, profileLoadError, isLoggingOut, handleLogout } = useAuthenticatedProfile()

  const openSearch = useCallback(() => setGlobalSearchOpen(true), [])
  const closeSearch = useCallback(() => setGlobalSearchOpen(false), [])
  const closeProfileMenu = useCallback(() => setActiveProfileMenu(false), [])
  const toggleProfileMenu = useCallback(() => setActiveProfileMenu((open) => !open), [])
  const openQuickCapture = useCallback(() => requestCreate('note'), [requestCreate])
  const openNotifications = useCallback(() => {
    document.getElementById('dashboard-agenda')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  useGlobalSearchShortcut(openSearch)

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a href="#dashboard-main" className="sr-only fixed left-4 top-4 z-[200] rounded-lg bg-surface px-4 py-3 text-sm font-semibold text-foreground shadow-xl focus:not-sr-only focus:outline-none focus:ring-2 focus:ring-primary">
        Pular para o conteúdo principal
      </a>
      <DesktopHeader
        profile={profile}
        profileOpen={activeProfileMenu && !isMobileViewport}
        profileLoading={profileLoading}
        profileLoadError={profileLoadError}
        isLoggingOut={isLoggingOut}
        onToggleProfile={toggleProfileMenu}
        onCloseProfile={closeProfileMenu}
        onLogout={handleLogout}
      />

      <MobileLayout
        onSearch={openSearch}
        onNotifications={openNotifications}
        onProfile={toggleProfileMenu}
        profileName={profile?.nome ?? null}
        profileOpen={activeProfileMenu && isMobileViewport}
        onCreate={requestCreate}
        searchOpen={globalSearchOpen}
        hideBottomNavigation={isNotesEditorRoute}
        hideGlobalCreate={isNotesRoute}
      >
        <div className={`mx-auto w-full min-w-0 ${isNotesRoute ? 'max-w-none px-3 md:px-6' : 'max-w-[1440px] px-4 md:px-6'}`}>
          {!isNotesRoute && <DashboardGreetingBar onSearch={openSearch} onQuickCapture={openQuickCapture} />}
          <GlobalSearch open={globalSearchOpen} onClose={closeSearch} />
          <QuickNoteCapture />
          <main id="dashboard-main" tabIndex={-1} className={`${isNotesRoute ? 'h-[calc(100dvh-8rem)] min-w-0 overflow-hidden py-1 outline-none md:h-[calc(100dvh-72px)] md:py-0' : 'min-w-0 py-4 outline-none md:py-7'}`}>
            <Outlet />
          </main>
        </div>
      </MobileLayout>

      <ProfileMenu
        variant="sheet"
        open={activeProfileMenu && isMobileViewport}
        onClose={closeProfileMenu}
        user={profile}
        isLoading={profileLoading}
        hasError={profileLoadError}
        isLoggingOut={isLoggingOut}
        onLogout={handleLogout}
      />
    </div>
  )
}
