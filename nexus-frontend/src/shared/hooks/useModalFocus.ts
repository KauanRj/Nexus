import { useEffect, useRef, type RefObject } from 'react'
import { getTopModalRoot, isTopModal, isTopOverlay, registerOverlayLayer } from './overlayLayers'

interface ModalFocusOptions {
  onEscape: () => void
  initialFocusRef?: RefObject<HTMLElement | null>
  fallbackFocusRef?: RefObject<HTMLElement | null>
  fallbackSelector?: string
}

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'textarea:not([disabled])',
  'select:not([disabled])',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

function getFocusable(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>(focusableSelector)).filter((element) => {
    if (element.closest('[hidden], [inert], [aria-hidden="true"]')) return false
    const style = window.getComputedStyle(element)
    return style.display !== 'none' && style.visibility !== 'hidden' && element.getClientRects().length > 0
  })
}

function canReceiveFocus(element: HTMLElement) {
  if (element.closest('[hidden], [inert], [aria-hidden="true"]')) return false
  const style = window.getComputedStyle(element)
  return style.display !== 'none' && style.visibility !== 'hidden'
}

export default function useModalFocus(
  enabled: boolean,
  rootRef: RefObject<HTMLElement | null>,
  { onEscape, initialFocusRef, fallbackFocusRef, fallbackSelector }: ModalFocusOptions,
) {
  const escapeRef = useRef(onEscape)
  const initialRef = useRef(initialFocusRef)
  const fallbackRef = useRef(fallbackFocusRef)
  const fallbackSelectorRef = useRef(fallbackSelector)
  useEffect(() => { escapeRef.current = onEscape }, [onEscape])
  useEffect(() => { initialRef.current = initialFocusRef }, [initialFocusRef])
  useEffect(() => { fallbackRef.current = fallbackFocusRef }, [fallbackFocusRef])
  useEffect(() => { fallbackSelectorRef.current = fallbackSelector }, [fallbackSelector])

  useEffect(() => {
    if (!enabled) return
    const root = rootRef.current
    if (!root) return

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const layer = registerOverlayLayer(root, true)
    let active = true

    function focusInitial() {
      const rootElement = rootRef.current
      if (!rootElement) return
      const explicitTarget = initialRef.current?.current
      const firstInput = rootElement.querySelector<HTMLElement>(
        '[autofocus], input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled])',
      )
      const focusTarget = explicitTarget ?? firstInput ?? getFocusable(rootElement)[0] ?? rootElement
      focusTarget.focus()
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && isTopOverlay(layer.token)) {
        event.preventDefault()
        event.stopPropagation()
        escapeRef.current()
        return
      }
      if (event.key !== 'Tab' || !isTopModal(layer.token)) return

      const rootElement = rootRef.current
      if (!rootElement) return
      const focusable = getFocusable(rootElement)
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (!first || !last) {
        event.preventDefault()
        rootElement.focus()
      } else if (event.shiftKey && (document.activeElement === first || !rootElement.contains(document.activeElement))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (document.activeElement === last || !rootElement.contains(document.activeElement))) {
        event.preventDefault()
        first.focus()
      }
    }

    function containProgrammaticFocus(event: FocusEvent) {
      if (!isTopModal(layer.token)) return
      const rootElement = rootRef.current
      if (rootElement && event.target instanceof Node && !rootElement.contains(event.target)) focusInitial()
    }

    document.addEventListener('keydown', handleKeyDown, true)
    document.addEventListener('focusin', containProgrammaticFocus, true)
    const frame = window.requestAnimationFrame(focusInitial)

    return () => {
      if (!active) return
      active = false
      window.cancelAnimationFrame(frame)
      document.removeEventListener('keydown', handleKeyDown, true)
      document.removeEventListener('focusin', containProgrammaticFocus, true)
      layer.unregister()

      const currentTopModal = getTopModalRoot()
      if (previousFocus?.isConnected && (!currentTopModal || currentTopModal.contains(previousFocus))) {
        previousFocus.focus()
        return
      }
      const fallback = fallbackRef.current?.current
      if (fallback?.isConnected && canReceiveFocus(fallback)) {
        fallback.focus()
        return
      }
      const selectedFallback = fallbackSelectorRef.current
        ? document.querySelector<HTMLElement>(fallbackSelectorRef.current)
        : null
      if (selectedFallback && canReceiveFocus(selectedFallback)) {
        selectedFallback.focus()
        return
      }
      const main = document.getElementById('dashboard-main')
      if (main instanceof HTMLElement) main.focus()
    }
  }, [enabled, rootRef])
}
