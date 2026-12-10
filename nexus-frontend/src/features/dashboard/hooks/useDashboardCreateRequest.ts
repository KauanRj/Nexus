import { useEffect, useRef } from 'react'
import type { DashboardCreateTarget } from '../stores/dashboardCommandStore'
import { useDashboardCommandStore } from '../stores/dashboardCommandStore'

export default function useDashboardCreateRequest(
  target: DashboardCreateTarget,
  onCreateRequested: () => void,
) {
  const callbackRef = useRef(onCreateRequested)

  useEffect(() => {
    callbackRef.current = onCreateRequested
  }, [onCreateRequested])

  useEffect(() => useDashboardCommandStore.subscribe((state) => {
    const request = state.createRequest
    if (request?.target !== target) return

    state.consumeCreateRequest(request.id)
    callbackRef.current()
  }), [target])
}
