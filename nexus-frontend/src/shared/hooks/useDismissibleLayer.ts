import { useEffect, useRef, type RefObject } from 'react'
import { isTopOverlay, registerOverlayLayer } from './overlayLayers'

export default function useDismissibleLayer(
  enabled: boolean,
  rootRef: RefObject<HTMLElement | null>,
  onDismiss: () => void,
  onEscape?: () => void,
) {
  const dismissRef = useRef(onDismiss)
  const escapeRef = useRef(onEscape)

  useEffect(() => {
    dismissRef.current = onDismiss
  }, [onDismiss])

  useEffect(() => {
    escapeRef.current = onEscape
  }, [onEscape])

  useEffect(() => {
    if (!enabled) return
    const layer = registerOverlayLayer(rootRef.current, false)

    function handleOutsidePointer(event: PointerEvent) {
      if (isTopOverlay(layer.token) && event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        dismissRef.current()
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && isTopOverlay(layer.token)) {
        event.preventDefault()
        event.stopPropagation()
        escapeRef.current?.()
        if (!escapeRef.current) dismissRef.current()
      }
    }

    document.addEventListener('pointerdown', handleOutsidePointer)
    document.addEventListener('keydown', handleEscape, true)
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointer)
      document.removeEventListener('keydown', handleEscape, true)
      layer.unregister()
    }
  }, [enabled, rootRef])
}
