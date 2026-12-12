import { memo } from 'react'
import { Bell, GitBranch, Search, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'

interface MobileHeaderProps {
  onSearch: () => void
  onNotifications: () => void
  onProfile: () => void
  profileName: string | null
  profileOpen: boolean
}

function MobileHeader({ onSearch, onNotifications, onProfile, profileName, profileOpen }: MobileHeaderProps) {
  return (
    <div className="flex h-14 w-full min-w-0 items-center justify-between gap-2 border-b border-border bg-surface/95 px-4 backdrop-blur-sm">
      <Link to="/dashboard" aria-label="NEXUS, início" className="flex min-h-11 items-center gap-2">
        <GitBranch size={22} className="text-primary" />
        <span className="font-heading text-lg font-bold tracking-tight">NEXUS</span>
      </Link>

      <div className="flex items-center gap-1">
        <button id="mobile-search-trigger" type="button" onClick={onSearch} aria-label="Buscar em tudo" className="flex h-11 w-11 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <Search size={19} />
        </button>
        <button type="button" onClick={onNotifications} aria-label="Abrir agenda e notificações" className="flex h-11 w-11 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <Bell size={19} />
        </button>
        <button type="button" onClick={onProfile} aria-label="Abrir menu do perfil" aria-haspopup="dialog" aria-expanded={profileOpen} aria-controls={profileOpen ? 'mobile-profile-dialog' : undefined} className="ml-1 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background text-sm font-bold text-foreground transition-colors hover:border-primary/50 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          {profileName ? profileName.trim().charAt(0).toLocaleUpperCase('pt-BR') : <UserRound size={17} aria-hidden="true" />}
        </button>
      </div>
    </div>
  )
}

export default memo(MobileHeader)
