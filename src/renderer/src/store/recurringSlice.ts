import type { StateCreator } from 'zustand'
import type { RecurringTask, RecurringType } from '@shared/types'
import { formatIpcError } from '../lib/errors'

export interface RecurringSlice {
  recurring: RecurringTask[]
  loadRecurring: () => Promise<void>
  addRecurring: (input: {
    name: string
    type: RecurringType
    achievementId?: number | null
    iconPath?: string | null
  }) => Promise<void>
  deleteRecurring: (id: string) => Promise<void>
  setRecurringDone: (id: string, done: boolean) => Promise<void>
}

interface ErrorAware {
  error: string | null
}

export const createRecurringSlice: StateCreator<
  RecurringSlice & ErrorAware,
  [],
  [],
  RecurringSlice
> = (set, get) => {
  const run = async (fn: () => Promise<void>) => {
    try {
      await fn()
    } catch (e) {
      set({ error: formatIpcError(e) })
    }
  }

  return {
    recurring: [],

    loadRecurring: async () => {
      set({ recurring: await window.api.recurring.list() })
    },

    addRecurring: (input) =>
      run(async () => {
        await window.api.recurring.add(input)
        await get().loadRecurring()
      }),

    deleteRecurring: (id) =>
      run(async () => {
        await window.api.recurring.delete(id)
        await get().loadRecurring()
      }),

    setRecurringDone: (id, done) =>
      run(async () => {
        await window.api.recurring.setDone(id, done)
        await get().loadRecurring()
      })
  }
}
