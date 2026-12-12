import { useEffect } from 'react'

export default function useGlobalSearchShortcut(onOpen: () => void) {
  useEffect(() => {
    function handleGlobalShortcut(event: KeyboardEvent) {
      const target = event.target
      const isEditableTarget = target instanceof HTMLElement && (
        target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]') !== null
      )
      if (isEditableTarget) return
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onOpen()
      }
    }

    window.addEventListener('keydown', handleGlobalShortcut)
    return () => window.removeEventListener('keydown', handleGlobalShortcut)
  }, [onOpen])
}
