import { COLLECTION_DEFINITIONS } from '@shared/collections'
import { isDoneThisPeriod } from '@shared/resets'
import type { CollectionType } from '@shared/types'
import { useStore, type View } from '../store/useStore'

interface NavItem {
  id: View
  label: string
  icon: string
  collectionType?: CollectionType
}

const items: NavItem[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: '📊' },
  { id: 'achievements', label: 'Hauts faits', icon: '🏆' },
  { id: 'newpatch', label: 'Nouveautés', icon: '✨' },
  { id: 'focus', label: 'Focus', icon: '🎯' },
  { id: 'recurring', label: 'Quotidiens', icon: '🔁' },
  ...COLLECTION_DEFINITIONS.map((c) => ({
    id: c.view,
    label: c.label,
    icon: c.icon,
    collectionType: c.type
  })),
  { id: 'suggestions', label: 'Suggestions', icon: '💡' },
  { id: 'settings', label: 'Paramètres', icon: '⚙️' }
]

export default function Sidebar() {
  const view = useStore((s) => s.view)
  const setView = useStore((s) => s.setView)
  const status = useStore((s) => s.catalogStatus)
  const recurring = useStore((s) => s.recurring)
  const newPatchPending = useStore((s) => s.newPatchPending)
  const collectionPending = useStore((s) => s.collectionPending)

  const pendingRecurring = recurring.filter(
    (t) => !isDoneThisPeriod(t.type, t.lastCompletedAt)
  ).length

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-slate-800 bg-slate-950">
      <div className="px-4 py-4">
        <h1 className="text-sm font-bold leading-tight">
          FFXIV
          <br />
          <span className="text-emerald-400">Achievement Tracker</span>
        </h1>
      </div>
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-2">
        {items.map((it) => {
          const collectionCount = it.collectionType ? collectionPending[it.collectionType] : 0
          return (
            <button
              key={it.id}
              onClick={() => setView(it.id)}
              className={`flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm transition-colors ${
                view === it.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800/50'
              }`}
            >
              <span>{it.icon}</span>
              <span className="flex-1">{it.label}</span>
              {it.id === 'recurring' && pendingRecurring > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 text-xs font-semibold text-slate-900">
                  {pendingRecurring}
                </span>
              )}
              {it.id === 'newpatch' && newPatchPending > 0 && (
                <span className="rounded-full bg-sky-500 px-1.5 text-xs font-semibold text-slate-900">
                  {newPatchPending}
                </span>
              )}
              {collectionCount > 0 && (
                <span className="rounded-full bg-sky-500 px-1.5 text-xs font-semibold text-slate-900">
                  {collectionCount}
                </span>
              )}
            </button>
          )
        })}
      </nav>
      {status && (
        <div className="border-t border-slate-800 px-4 py-3 text-xs text-slate-500">
          {status.achievementCount} hauts faits
        </div>
      )}
    </aside>
  )
}
