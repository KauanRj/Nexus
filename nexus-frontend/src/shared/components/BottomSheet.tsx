import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, animate, motion, useDragControls } from 'motion/react'

interface BottomSheetProps {
  open: boolean
  onClose: () => void
  labelledBy: string
  panelClassName?: string
  children: ReactNode
}

export default function BottomSheet({ open, onClose, labelledBy, panelClassName = 'md:max-w-xl', children }: BottomSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const dragControls = useDragControls()

  useEffect(() => {
    if (!open) return

    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const frame = window.requestAnimationFrame(() => {
      const firstFocusable = panelRef.current?.querySelector<HTMLElement>(
        '[autofocus], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      const focusTarget = firstFocusable ?? panelRef.current
      focusTarget?.focus()
    })

    return () => {
      window.cancelAnimationFrame(frame)
      document.body.style.overflow = previousOverflow
      if (previousFocus.current?.isConnected) {
        previousFocus.current.focus()
      } else {
        const fallback = document.getElementById('mobile-quick-actions-fab')
          ?? document.getElementById('mobile-search-trigger')
          ?? document.getElementById('dashboard-search-trigger')
        if (fallback instanceof HTMLElement && fallback.getClientRects().length > 0) fallback.focus()
      }
    }
  }, [open])

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }

    if (event.key !== 'Tab' || !panelRef.current) return
    const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ))
    if (!focusable.length) {
      event.preventDefault()
      panelRef.current.focus()
      return
    }

    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: { offset: { y: number }; velocity: { y: number } }) {
    if (info.offset.y > 110 || info.velocity.y > 650) {
      onClose()
      return
    }
    if (panelRef.current) animate(panelRef.current, { y: 0 }, { type: 'spring', stiffness: 420, damping: 34 })
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose()
          }}
          onTouchStart={(event) => {
            if (event.target === event.currentTarget) onClose()
          }}
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 pt-[env(safe-area-inset-top)] backdrop-blur-[2px] md:items-center md:bg-black/60 md:p-4 md:backdrop-blur-sm"
          role="presentation"
        >
          <motion.div
            ref={panelRef}
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 420 }}
            dragElastic={0.14}
            dragMomentum={false}
            onDragEnd={handleDragEnd}
            onKeyDown={handleKeyDown}
            aria-labelledby={labelledBy}
            aria-modal="true"
            role="dialog"
            tabIndex={-1}
            className={`flex max-h-[calc(100dvh-env(safe-area-inset-top))] min-h-0 w-full flex-col overflow-hidden rounded-t-3xl border border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-2xl md:max-h-[calc(100dvh-2rem)] md:rounded-2xl md:pb-0 ${panelClassName}`}
          >
            <div
              aria-hidden="true"
              onPointerDown={(event) => dragControls.start(event)}
              className="flex h-8 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing md:hidden"
            >
              <span className="h-1.5 w-10 rounded-full bg-subtle/50" />
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
