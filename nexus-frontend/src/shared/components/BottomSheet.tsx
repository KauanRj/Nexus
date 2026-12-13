import { useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, animate, motion, useDragControls } from 'motion/react'
import useModalFocus from '../hooks/useModalFocus'

interface BottomSheetProps {
  open: boolean
  onClose: () => void
  onCloseComplete?: () => void
  labelledBy: string
  panelId?: string
  panelClassName?: string
  children: ReactNode
}

type BottomSheetPanelProps = Omit<BottomSheetProps, 'open'>

function BottomSheetPanel({ onClose, labelledBy, panelId, panelClassName = 'md:max-w-xl', children }: BottomSheetPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const dragControls = useDragControls()

  useModalFocus(true, panelRef, {
    onEscape: onClose,
    fallbackSelector: '#mobile-quick-actions-fab, #mobile-search-trigger, #dashboard-search-trigger, #dashboard-main',
  })

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: { offset: { y: number }; velocity: { y: number } }) {
    if (info.offset.y > 110 || info.velocity.y > 650) {
      onClose()
      return
    }
    if (panelRef.current) animate(panelRef.current, { y: 0 }, { type: 'spring', stiffness: 420, damping: 34 })
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onPointerDown={(event) => {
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
        id={panelId}
        aria-labelledby={labelledBy}
        aria-modal="true"
        role="dialog"
        tabIndex={-1}
        className={`flex max-h-[calc(100dvh-env(safe-area-inset-top))] min-h-0 w-full flex-col overflow-hidden rounded-t-3xl border border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-2xl md:max-h-[calc(100dvh-2rem)] md:rounded-2xl md:pb-0 ${panelClassName}`}
      >
        <div
          aria-hidden="true"
          onPointerDown={(event) => dragControls.start(event)}
          className="flex h-11 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing md:hidden"
        >
          <span className="h-1.5 w-10 rounded-full bg-subtle/50" />
        </div>
        {children}
      </motion.div>
    </motion.div>
  )
}

export default function BottomSheet({ open, onClose, onCloseComplete, labelledBy, panelId, panelClassName, children }: BottomSheetProps) {
  return createPortal(
    <AnimatePresence onExitComplete={onCloseComplete}>
      {open && <BottomSheetPanel onClose={onClose} labelledBy={labelledBy} panelId={panelId} panelClassName={panelClassName}>{children}</BottomSheetPanel>}
    </AnimatePresence>,
    document.body,
  )
}
