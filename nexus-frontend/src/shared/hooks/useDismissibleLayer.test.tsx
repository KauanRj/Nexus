import { useRef } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import useDismissibleLayer from './useDismissibleLayer'

function DismissibleHarness({ onDismiss, enabled = true }: { onDismiss: () => void; enabled?: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null)
  useDismissibleLayer(enabled, rootRef, onDismiss)
  return <div ref={rootRef}><button type="button">Inside menu</button></div>
}

describe('useDismissibleLayer', () => {
  it('dismisses on Escape or an outside pointer, but keeps inside interactions open', () => {
    const onDismiss = vi.fn()
    render(<DismissibleHarness onDismiss={onDismiss} />)

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Inside menu' }))
    expect(onDismiss).not.toHaveBeenCalled()

    fireEvent.pointerDown(document.body)
    expect(onDismiss).toHaveBeenCalledOnce()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onDismiss).toHaveBeenCalledTimes(2)
  })

  it('does not install active dismissal behavior while disabled', () => {
    const onDismiss = vi.fn()
    render(<DismissibleHarness enabled={false} onDismiss={onDismiss} />)

    fireEvent.pointerDown(document.body)
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('removes dismissal listeners when the layer unmounts', () => {
    const onDismiss = vi.fn()
    const { unmount } = render(<DismissibleHarness onDismiss={onDismiss} />)
    unmount()

    fireEvent.pointerDown(document.body)
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onDismiss).not.toHaveBeenCalled()
  })
})
