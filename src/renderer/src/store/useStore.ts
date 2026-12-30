import { create } from 'zustand'
import type { AchievementDifficulty } from '@shared/types'
import { formatIpcError } from '../lib/errors'
import {
  createAchievementsSlice,
  DEFAULT_FILTER,
  type AchievementsSlice
} from './achievementsSlice'
import { createNavigationSlice, type NavigationSlice, type View } from './navigationSlice'
import { createRecurringSlice, type RecurringSlice } from './recurringSlice'

export { DEFAULT_FILTER, type View }

export type AppStore = NavigationSlice &
  AchievementsSlice &
  RecurringSlice & {
    error: string | null
    init: () => Promise<void>
  }

export const useStore = create<AppStore>()((set, get, store) => ({
  ...createNavigationSlice(set, get, store),
  ...createAchievementsSlice(set, get, store),
  ...createRecurringSlice(set, get, store),

  error: null,

  init: async () => {
    try {
      const [
        catalogStatus,
        kinds,
        categories,
        tags,
        recurring,
        latestPatch,
        collectionPending,
        difficulties
      ] = await Promise.all([
        window.api.catalog.status(),
        window.api.meta.kinds(),
        window.api.meta.categories(),
        window.api.meta.tags(),
        window.api.recurring.list(),
        window.api.achievements.latestPatch(),
        window.api.collections.pending(),
        window.api.difficulty.all()
      ])
      const difficultyStats = await window.api.difficulty.stats()
      const difficultiesMap = new Map<number, AchievementDifficulty>(
        difficulties.map((d) => [d.id, d])
      )

      set({
        catalogStatus,
        kinds,
        categories,
        tags,
        recurring,
        newPatchPending: latestPatch.pending,
        collectionPending,
        difficulties: difficultiesMap,
        difficultyStats,
        error: null
      })
      await get().loadRows()
    } catch (e) {
      set({ error: formatIpcError(e) })
    }
  }
}))
