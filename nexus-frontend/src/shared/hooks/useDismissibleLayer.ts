import { useEffect, useRef, type RefObject } from 'react'

export default function useDismissibleLayer(
  enabled: boolean,
  rootRef: RefObject<HTMLElement | null>,
  onDismiss: () => void,
) {
  const dismissRef = useRef(onDismiss)

  useEffect(() => {
    dismissRef.current = onDismiss
  }, [onDismiss])

  useEffect(() => {
    if (!enabled) return

    function handleOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        dismissRef.current()
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') dismissRef.current()
    }

    document.addEventListener('pointerdown', handleOutsidePointer)
    window.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointer)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [enabled, rootRef])
}
