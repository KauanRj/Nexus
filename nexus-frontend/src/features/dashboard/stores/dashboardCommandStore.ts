import { create } from 'zustand'

export type DashboardCreateTarget = 'task' | 'habit' | 'event' | 'project' | 'note'

interface CreateRequest {
  id: number
  target: DashboardCreateTarget
}

interface DashboardCommandState {
  createRequest: CreateRequest | null
  requestCreate: (target: DashboardCreateTarget) => void
  consumeCreateRequest: (id: number) => void
}

let requestId = 0

export const useDashboardCommandStore = create<DashboardCommandState>((set) => ({
  createRequest: null,
  requestCreate: (target) => set({ createRequest: { id: ++requestId, target } }),
  consumeCreateRequest: (id) => set((state) =>
    state.createRequest?.id === id ? { createRequest: null } : state,
  ),
}))
