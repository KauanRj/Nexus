import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useDashboardCommandStore } from '../stores/dashboardCommandStore'
import useDashboardCreateRequest from './useDashboardCreateRequest'

beforeEach(() => {
  useDashboardCommandStore.setState({ createRequest: null })
})

describe('useDashboardCreateRequest', () => {
  it('consumes only matching requests and invokes the current callback once', () => {
    const onCreateRequested = vi.fn()
    const { rerender } = renderHook(
      ({ callback }: { callback: () => void }) => useDashboardCreateRequest('task', callback),
      { initialProps: { callback: onCreateRequested } },
    )

    act(() => useDashboardCommandStore.getState().requestCreate('habit'))
    expect(onCreateRequested).not.toHaveBeenCalled()
    expect(useDashboardCommandStore.getState().createRequest?.target).toBe('habit')

    const latestCallback = vi.fn()
    rerender({ callback: latestCallback })
    act(() => useDashboardCommandStore.getState().requestCreate('task'))

    expect(onCreateRequested).not.toHaveBeenCalled()
    expect(latestCallback).toHaveBeenCalledOnce()
    expect(useDashboardCommandStore.getState().createRequest).toBeNull()
  })

  it('unsubscribes when the consumer unmounts', () => {
    const onCreateRequested = vi.fn()
    const { unmount } = renderHook(() => useDashboardCreateRequest('note', onCreateRequested))
    unmount()

    act(() => useDashboardCommandStore.getState().requestCreate('note'))

    expect(onCreateRequested).not.toHaveBeenCalled()
    expect(useDashboardCommandStore.getState().createRequest?.target).toBe('note')
  })
})
