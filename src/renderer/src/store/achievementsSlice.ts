import type { StateCreator } from 'zustand'
import { emptyCollectionCounts } from '@shared/collections'
import type {
  AchievementCategory,
  AchievementDifficulty,
  AchievementFilter,
  AchievementKind,
  AchievementRow,
  CatalogStatus,
  CollectionType,
  DifficultyStats,
  Priority
} from '@shared/types'
import { formatIpcError } from '../lib/errors'
import type { RecurringSlice } from './recurringSlice'

export const DEFAULT_FILTER: AchievementFilter = {
  search: '',
  kindId: null,
  categoryId: null,
  status: 'all',
  priority: null,
  minPoints: null,
  maxPoints: null,
  obtainableOnly: false,
  hasNote: false,
  tags: [],
  sortBy: 'patch',
  sortDir: 'desc'
}

export interface AchievementsSlice {
  catalogStatus: CatalogStatus | null
  kinds: AchievementKind[]
  categories: AchievementCategory[]
  tags: string[]

  filter: AchievementFilter
  rows: AchievementRow[]
  loading: boolean
  /** Incremented after mutations/reloads so detail views can refresh without subscribing to `rows`. */
  dataVersion: number

  newPatchPending: number
  collectionPending: Record<CollectionType, number>

  difficulties: Map<number, AchievementDifficulty>
  difficultyStats: DifficultyStats | null

  loadRows: () => Promise<void>
  refreshStatus: () => Promise<void>
  refreshNewPatch: () => Promise<void>
  refreshCollectionPending: () => Promise<void>
  refreshTags: () => Promise<void>
  setFilter: (patch: Partial<AchievementFilter>) => void
  resetFilter: () => void
  loadDifficulties: () => Promise<void>

  toggleCompletion: (row: AchievementRow) => Promise<void>
  setPriority: (id: number, priority: Priority) => Promise<void>
  setFocus: (id: number, inFocus: boolean) => Promise<void>
  setNote: (id: number, note: string | null) => Promise<void>
  setTags: (id: number, tags: string[]) => Promise<void>
  setDeadline: (id: number, deadline: string | null) => Promise<void>
  undo: () => Promise<void>
  redo: () => Promise<void>
}

interface SharedError {
  error: string | null
}

export const createAchievementsSlice: StateCreator<
  AchievementsSlice & RecurringSlice & SharedError,
  [],
  [],
  AchievementsSlice
> = (set, get) => {
  const runMutation = async (fn: () => Promise<void>) => {
    try {
      await fn()
    } catch (e) {
      set({ error: formatIpcError(e) })
    }
  }

  const refreshAfterHistory = async () => {
    await get().loadRows()
    await get().refreshStatus()
    await get().refreshNewPatch()
    await get().refreshTags()
    await get().loadRecurring()
  }

  return {
    catalogStatus: null,
    kinds: [],
    categories: [],
    tags: [],

    filter: { ...DEFAULT_FILTER },
    rows: [],
    loading: false,
    dataVersion: 0,

    newPatchPending: 0,
    collectionPending: emptyCollectionCounts(),

    difficulties: new Map(),
    difficultyStats: null,

    loadRows: async () => {
      set({ loading: true })
      try {
        const rows = await window.api.achievements.list(get().filter)
        set((s) => ({ rows, loading: false, dataVersion: s.dataVersion + 1 }))
      } catch (e) {
        set({ error: formatIpcError(e), loading: false })
      }
    },

    loadDifficulties: async () => {
      try {
        const difficulties = await window.api.difficulty.all()
        const difficultyStats = await window.api.difficulty.stats()
        const difficultiesMap = new Map<number, AchievementDifficulty>(
          difficulties.map((d) => [d.id, d])
        )
        set({ difficulties: difficultiesMap, difficultyStats })
      } catch (e) {
        set({ error: formatIpcError(e) })
      }
    },

    refreshStatus: async () => {
      set({ catalogStatus: await window.api.catalog.status() })
    },

    refreshNewPatch: async () => {
      set({ newPatchPending: (await window.api.achievements.latestPatch()).pending })
    },

    refreshCollectionPending: async () => {
      set({ collectionPending: await window.api.collections.pending() })
    },

    refreshTags: async () => {
      set({ tags: await window.api.meta.tags() })
    },

    setFilter: (patch) => {
      set({ filter: { ...get().filter, ...patch } })
      get().loadRows()
    },

    resetFilter: () => {
      set({ filter: { ...DEFAULT_FILTER } })
      get().loadRows()
    },

    toggleCompletion: (row) =>
      runMutation(async () => {
        await window.api.achievements.setCompletion(row.id, !row.completed)
        await get().loadRows()
        await get().refreshStatus()
        await get().refreshNewPatch()
        await get().loadRecurring()
      }),

    setPriority: (id, priority) =>
      runMutation(async () => {
        await window.api.achievements.setPriority(id, priority)
        await get().loadRows()
      }),

    setFocus: (id, inFocus) =>
      runMutation(async () => {
        await window.api.achievements.setFocus(id, inFocus)
        await get().loadRows()
      }),

    setNote: (id, note) =>
      runMutation(async () => {
        await window.api.achievements.setNote(id, note)
        await get().loadRows()
      }),

    setTags: (id, tags) =>
      runMutation(async () => {
        await window.api.achievements.setTags(id, tags)
        await get().loadRows()
        await get().refreshTags()
      }),

    setDeadline: (id, deadline) =>
      runMutation(async () => {
        await window.api.achievements.setDeadline(id, deadline)
        await get().loadRows()
      }),

    undo: () =>
      runMutation(async () => {
        if (await window.api.history.undo()) await refreshAfterHistory()
      }),

    redo: () =>
      runMutation(async () => {
        if (await window.api.history.redo()) await refreshAfterHistory()
      })
  }
}
