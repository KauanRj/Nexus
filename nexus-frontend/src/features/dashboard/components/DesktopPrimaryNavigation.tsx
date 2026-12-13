import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { navigationCategories, navigationMenuGroups, type NavigationCategory } from '../navigation/navigationConfig'
import useDismissibleLayer from '../../../shared/hooks/useDismissibleLayer'

export default function DesktopPrimaryNavigation() {
  const rootRef = useRef<HTMLElement>(null)
  const triggerRefs = useRef(new Map<NavigationCategory, HTMLButtonElement>())
  const [activeMenu, setActiveMenu] = useState<NavigationCategory | null>(null)
  const location = useLocation()

  useDismissibleLayer(
    activeMenu !== null,
    rootRef,
    () => setActiveMenu(null),
    () => {
      if (activeMenu) triggerRefs.current.get(activeMenu)?.focus()
      setActiveMenu(null)
    },
  )

  function closeMenuToTrigger(label: NavigationCategory) {
    setActiveMenu(null)
    triggerRefs.current.get(label)?.focus()
  }

  return (
    <nav ref={rootRef} aria-label="Navegação principal" className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto overflow-y-visible px-1 py-2 xl:overflow-visible xl:px-2">
      {navigationCategories.map(({ label, icon: Icon }) => {
        const isActive = activeMenu === label
        const isCurrentArea = label === 'Biblioteca'
          ? location.pathname.startsWith('/notes')
          : label === 'Funcionalidades' && location.pathname.startsWith('/dashboard')
        const menuId = `desktop-primary-menu-${label.toLowerCase()}`
        return (
          <div key={label} className="relative shrink-0">
            <button
              ref={(element) => {
                if (element) triggerRefs.current.set(label, element)
                else triggerRefs.current.delete(label)
              }}
              type="button"
              onClick={() => setActiveMenu((current) => current === label ? null : label)}
              aria-expanded={isActive}
              aria-controls={isActive ? menuId : undefined}
              className={`flex h-[42px] items-center gap-2 rounded-[10px] border px-3 text-[13px] font-semibold transition-all duration-200 ${isActive || isCurrentArea ? 'border-primary bg-primary/10 text-foreground shadow-[0_0_12px_rgba(16,185,129,0.06)]' : 'border-[#303030] bg-[#171717] text-[#C4C4C4] hover:border-[#404040] hover:bg-[#202020] hover:text-foreground'}`}
            >
              <Icon size={16} className={isActive || isCurrentArea ? 'text-primary' : 'text-muted'} />
              {label}
              <ChevronDown size={13} className={`transition-transform duration-200 ${isActive || isCurrentArea ? 'text-primary' : 'text-subtle'} ${isActive ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {isActive && (
                <motion.div
                  id={menuId}
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  className="fixed left-3 right-3 top-[68px] z-[60] max-h-[calc(100dvh-84px)] overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-2xl xl:absolute xl:left-0 xl:right-auto xl:top-full xl:mt-3 xl:max-h-[calc(100vh-90px)] xl:w-[340px] xl:max-w-[calc(100vw-32px)] xl:p-5"
                >
                  {navigationMenuGroups[label].map((group) => (
                    <div key={group.title} className="mb-5 last:mb-0">
                      <p className="mb-3 text-[10px] font-bold tracking-widest text-subtle">{group.title}</p>
                      <div className="grid grid-cols-2 gap-2">
                        {group.items.map((item) => {
                          const ItemIcon = item.icon
                          const content = <>
                            <div className="mb-3 flex w-full items-center justify-between">
                              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/10 bg-primary/10 transition-colors group-hover:bg-primary/15"><ItemIcon size={17} className="text-primary" /></div>
                              {item.badge && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-background">{item.badge}</span>}
                            </div>
                            <span className="text-sm font-semibold text-foreground">{item.label}</span>
                            <span className="mt-1 text-xs leading-relaxed text-muted">{item.description}</span>
                          </>
                          const className = 'group flex min-h-[112px] flex-col items-start rounded-xl border border-transparent bg-background/60 p-3 text-left transition-all duration-200 hover:border-primary/20 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
                          const destination = item.label === 'Anotações'
                            ? '/notes'
                            : label === 'Funcionalidades' && item.label === 'Visão geral'
                              ? '/dashboard'
                              : null
                          const isCurrentDestination = (destination === '/notes' && location.pathname.startsWith('/notes'))
                            || (destination === '/dashboard' && location.pathname.startsWith('/dashboard'))
                          return destination ? (
                            <Link key={item.label} to={destination} aria-current={isCurrentDestination ? 'page' : undefined} onClick={() => setActiveMenu(null)} className={className}>{content}</Link>
                          ) : (
                            <button key={item.label} type="button" onClick={() => closeMenuToTrigger(label)} className={className}>{content}</button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </nav>
  )
}
