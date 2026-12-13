import { memo, useCallback, useRef } from 'react'
import { GitBranch, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { AuthenticatedUser } from '../../auth/services/authService'
import DesktopPrimaryNavigation from './DesktopPrimaryNavigation'
import ProfileMenu from './ProfileMenu'
import useDismissibleLayer from '../../../shared/hooks/useDismissibleLayer'
import FocusSessionIndicator from '../../focus/FocusSessionIndicator'

interface DesktopHeaderProps {
  profile: AuthenticatedUser | null
  profileOpen: boolean
  profileLoading: boolean
  profileLoadError: boolean
  isLoggingOut: boolean
  onToggleProfile: () => void
  onCloseProfile: () => void
  onLogout: () => void
}

function DesktopHeader({
  profile,
  profileOpen,
  profileLoading,
  profileLoadError,
  isLoggingOut,
  onToggleProfile,
  onCloseProfile,
  onLogout,
}: DesktopHeaderProps) {
  const profileRef = useRef<HTMLDivElement>(null)
  const profileTriggerRef = useRef<HTMLButtonElement>(null)
  const closeProfile = useCallback(() => onCloseProfile(), [onCloseProfile])
  useDismissibleLayer(profileOpen, profileRef, closeProfile, () => profileTriggerRef.current?.focus())

  return (
    <header className="hidden border-b border-border bg-surface md:sticky md:top-0 md:z-50 md:block">
      <div className="flex min-h-[72px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        <div className="flex shrink-0 items-center gap-3">
          <Link to="/dashboard" aria-label="NEXUS, Dashboard" className="flex min-h-11 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <GitBranch size={25} className="text-primary" />
            <span className="font-heading text-xl font-bold tracking-tight">Nexus</span>
          </Link>
        </div>

        <DesktopPrimaryNavigation />
        <FocusSessionIndicator variant="desktop" />

        <div ref={profileRef} className="relative shrink-0">
          <button
            ref={profileTriggerRef}
            type="button"
            title="Meu perfil"
            aria-label="Abrir menu do perfil"
            aria-expanded={profileOpen}
            aria-controls={profileOpen ? 'desktop-profile-popover' : undefined}
            onClick={onToggleProfile}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-sm font-bold transition-all hover:border-primary/50 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {profile ? profile.nome.trim().charAt(0).toLocaleUpperCase('pt-BR') : <UserRound size={17} aria-hidden="true" />}
          </button>
          <ProfileMenu
            variant="popover"
            open={profileOpen}
            onClose={onCloseProfile}
            user={profile}
            isLoading={profileLoading}
            hasError={profileLoadError}
            isLoggingOut={isLoggingOut}
            onLogout={onLogout}
          />
        </div>
      </div>
    </header>
  )
}

export default memo(DesktopHeader)
