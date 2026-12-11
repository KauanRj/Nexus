import { useCallback, useState } from 'react'
import { Outlet } from 'react-router-dom'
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
      >
        <div className="mx-auto w-full min-w-0 max-w-[1440px] px-4 md:px-6">
          <DashboardGreetingBar onSearch={openSearch} onQuickCapture={openQuickCapture} />
          <GlobalSearch open={globalSearchOpen} onClose={closeSearch} />
          <QuickNoteCapture />
          <main className="min-w-0 py-4 md:py-7">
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
