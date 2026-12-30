import type { StateCreator } from 'zustand'
import type { CollectionView } from '@shared/collections'

export type View =
  | 'dashboard'
  | 'achievements'
  | 'newpatch'
  | 'focus'
  | 'recurring'
  | CollectionView
  | 'suggestions'
  | 'settings'

export interface NavigationSlice {
  view: View
  setView: (v: View) => void
  selectedId: number | null
  select: (id: number | null) => void
}

const VIEW_KEY = 'ffxiv.lastView'

function initialView(): View {
  try {
    const v = localStorage.getItem(VIEW_KEY) as View | null
    if (v) return v
  } catch {
    // localStorage unavailable
  }
  return 'achievements'
}

export const createNavigationSlice: StateCreator<NavigationSlice, [], [], NavigationSlice> = (set) => ({
  view: initialView(),
  setView: (v) => {
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {
      // ignore
    }
    set({ view: v })
  },
  selectedId: null,
  select: (id) => set({ selectedId: id })
})
