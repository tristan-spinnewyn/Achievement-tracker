import { useEffect, useState } from 'react'
import { COLLECTION_BY_VIEW, type CollectionView } from '@shared/collections'
import { SYNCABLE_COLLECTIONS } from '@shared/types'
import { useStore } from './store/useStore'
import Sidebar from './components/Sidebar'
import type { View } from './store/useStore'
import AchievementsView from './views/AchievementsView'
import DashboardView from './views/DashboardView'
import FocusView from './views/FocusView'
import SuggestionsView from './views/SuggestionsView'
import SettingsView from './views/SettingsView'
import RecurringView from './views/RecurringView'
import CollectionsView from './views/CollectionsView'
import NewPatchView from './views/NewPatchView'
import DetailDrawer from './components/DetailDrawer'
import LaunchAlert from './components/LaunchAlert'
import UpdateBanner from './components/UpdateBanner'

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable
  )
}

function App() {
  const view = useStore((s) => s.view)
  const setView = useStore((s) => s.setView)
  const init = useStore((s) => s.init)
  const error = useStore((s) => s.error)
  const select = useStore((s) => s.select)
  const [autoSyncing, setAutoSyncing] = useState(false)

  useEffect(() => {
    init()
  }, [init])

  // Listen for navigation requests from the backend (e.g. a click on a notification)
  useEffect(() => {
    const unsubscribe = window.api.onNavigate((targetView) => {
      setView(targetView as View)
    })
    return unsubscribe
  }, [setView])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+K or Ctrl+F: focus the search bar
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'f')) {
        e.preventDefault()
        const searchInput = document.getElementById('search-input')
        if (searchInput) {
          searchInput.focus()
          e.stopPropagation()
        }
        return
      }

      // Escape: close the DetailDrawer
      if (e.key === 'Escape') {
        e.preventDefault()
        select(null)
        return
      }

      // Never hijack editing shortcuts while the user is typing in a field.
      if (isEditableTarget(e.target)) return

      // Ctrl+1 to Ctrl+9: switch view
      if ((e.ctrlKey || e.metaKey) && e.key >= '1' && e.key <= '9') {
        e.preventDefault()
        const views: View[] = ['dashboard', 'achievements', 'focus', 'recurring', 'suggestions', 'settings']
        const index = parseInt(e.key, 10) - 1
        if (index < views.length) {
          setView(views[index])
        }
        return
      }

      // Ctrl+Z: undo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        useStore.getState().undo()
        return
      }

      // Ctrl+Y or Ctrl+Shift+Z: redo
      if (
        ((e.ctrlKey || e.metaKey) && e.key === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.key === 'z' && e.shiftKey)
      ) {
        e.preventDefault()
        useStore.getState().redo()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [setView, select])

  // Automatic sync at startup (if enabled and a character is configured).
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const s = await window.api.settings.get()
      if (cancelled || !s.autoSync || !s.lodestoneCharacterId) return
      setAutoSyncing(true)
      try {
        await window.api.lodestone.sync()
        for (const t of SYNCABLE_COLLECTIONS) await window.api.collections.sync(t)
      } catch {
        // best-effort sync
      }
      if (cancelled) return
      await useStore.getState().init()
      await useStore.getState().refreshCollectionPending()
      setAutoSyncing(false)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const collectionDef = COLLECTION_BY_VIEW[view as CollectionView]

  return (
    <div className="flex h-screen overflow-hidden bg-slate-900 text-slate-100">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        {autoSyncing && (
          <div className="bg-sky-900/50 px-4 py-1.5 text-xs text-sky-200">
            ⟳ Synchronisation automatique depuis le Lodestone…
          </div>
        )}
        {error && (
          <div className="bg-red-900/50 px-4 py-2 text-sm text-red-200">Erreur : {error}</div>
        )}
        {view === 'dashboard' && <DashboardView />}
        {view === 'achievements' && <AchievementsView />}
        {view === 'newpatch' && <NewPatchView />}
        {view === 'focus' && <FocusView />}
        {view === 'recurring' && <RecurringView />}
        {collectionDef && <CollectionsView type={collectionDef.type} />}
        {view === 'suggestions' && <SuggestionsView />}
        {view === 'settings' && <SettingsView />}
      </div>
      <DetailDrawer />
      <LaunchAlert />
      <UpdateBanner />
    </div>
  )
}

export default App
