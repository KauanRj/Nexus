import { memo } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { LogOut, Settings2, UserRound, X } from 'lucide-react'
import type { AuthenticatedUser } from '../../auth/services/authService'
import BottomSheet from '../../../shared/components/BottomSheet'

interface ProfileMenuProps {
  variant: 'popover' | 'sheet'
  open: boolean
  onClose: () => void
  user: AuthenticatedUser | null
  isLoading: boolean
  hasError: boolean
  isLoggingOut: boolean
  onLogout: () => void
}

function MenuContents({ user, isLoading, hasError, isLoggingOut, onLogout, onClose, mobile }: Omit<ProfileMenuProps, 'variant' | 'open'> & { mobile: boolean }) {
  const initial = user?.nome.trim().charAt(0).toLocaleUpperCase('pt-BR')

  return (
    <div className="min-w-0">
      <div className="flex items-start gap-3 border-b border-border p-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-sm font-bold text-primary">
          {initial || <UserRound size={19} aria-hidden="true" />}
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          {isLoading ? (
            <>
              <div className="h-4 w-28 animate-pulse rounded bg-surface-hover" aria-label="Carregando perfil" />
              <div className="mt-2 h-3 w-40 max-w-full animate-pulse rounded bg-surface-hover" />
            </>
          ) : hasError ? (
            <>
              <p className="text-sm font-semibold">Perfil indisponível</p>
              <p className="mt-1 text-xs text-muted">Não foi possível carregar seus dados.</p>
            </>
          ) : (
            <>
              <p className="truncate text-sm font-semibold text-foreground">{user?.nome}</p>
              <p className="mt-1 break-all text-xs text-muted">{user?.email}</p>
            </>
          )}
        </div>
        {mobile && (
          <button type="button" onClick={onClose} aria-label="Fechar menu do perfil" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="space-y-1 p-2" role="group" aria-label="Opções do perfil">
        <button type="button" disabled title="Meu perfil ainda não está disponível" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-muted disabled:cursor-not-allowed disabled:opacity-60">
          <UserRound size={17} aria-hidden="true" />
          <span className="flex-1">Meu perfil</span>
          <span className="text-[10px] text-subtle">Em breve</span>
        </button>
        <button type="button" disabled title="Configurações ainda não estão disponíveis" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-muted disabled:cursor-not-allowed disabled:opacity-60">
          <Settings2 size={17} aria-hidden="true" />
          <span className="flex-1">Configurações</span>
          <span className="text-[10px] text-subtle">Em breve</span>
        </button>
        <div className="my-1 border-t border-border" />
        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-danger transition-colors hover:bg-danger/10 disabled:cursor-wait disabled:opacity-60"
        >
          <LogOut size={17} aria-hidden="true" />
          <span>{isLoggingOut ? 'Saindo da conta…' : 'Sair da conta'}</span>
        </button>
      </div>
    </div>
  )
}

function ProfileMenu(props: ProfileMenuProps) {
  const { variant, open, onClose } = props

  if (variant === 'sheet') {
    return (
      <BottomSheet open={open} onClose={onClose} labelledBy="mobile-profile-title" panelId="mobile-profile-dialog" panelClassName="md:max-w-md">
        <h2 id="mobile-profile-title" className="sr-only">Menu do perfil</h2>
        <MenuContents {...props} mobile />
      </BottomSheet>
    )
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="desktop-profile-popover"
          initial={{ opacity: 0, y: -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.98 }}
          transition={{ duration: 0.16 }}
          role="group"
          aria-label="Menu do perfil"
          className="absolute right-0 top-full z-[70] mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
        >
          <MenuContents {...props} mobile={false} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default memo(ProfileMenu)
