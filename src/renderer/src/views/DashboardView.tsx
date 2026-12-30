import { useEffect, useState } from 'react'
import type { AchievementRow, CollectionType, DashboardData, DifficultyStats } from '@shared/types'
import ProgressChart from '../components/ProgressChart'
import { DifficultyBadge } from '../components/DifficultyBadge'
import { useStore } from '../store/useStore'
import { Stat, pct } from './dashboard/DashboardPrimitives'
import ProgressSections from './dashboard/ProgressSections'
import DifficultyOverview from './dashboard/DifficultyOverview'

export default function DashboardView() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [collections, setCollections] = useState<
    { type: CollectionType; owned: number; total: number }[]
  >([])
  const [difficultyStats, setDifficultyStats] = useState<DifficultyStats | null>(null)
  const [hardestTodo, setHardestTodo] = useState<AchievementRow[]>([])
  const select = useStore((s) => s.select)

  useEffect(() => {
    window.api.dashboard().then(setData)
    window.api.collections.allProgress().then(setCollections)
    window.api.difficulty.stats().then(setDifficultyStats)
    window.api.achievements
      .list({ status: 'todo', obtainableOnly: true, sortBy: 'difficulty', sortDir: 'desc', limit: 10 })
      .then(setHardestTodo)
  }, [])

  if (!data) return <div className="p-6 text-slate-400">Chargement…</div>

  const completionPct = pct(data.completedAchievements, data.totalAchievements)
  const pointsPct = pct(data.earnedPoints, data.totalPoints)

  return (
    <div className="flex-1 overflow-auto p-6">
      <h2 className="mb-4 text-lg font-bold">Tableau de bord</h2>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Hauts faits"
          value={`${data.completedAchievements} / ${data.totalAchievements}`}
          sub={`${completionPct}% complété`}
        />
        <Stat label="Points" value={`${data.earnedPoints} / ${data.totalPoints}`} sub={`${pointsPct}%`} />
        <Stat label="Focus" value={String(data.focusCount)} sub="objectifs en cours" />
        <Stat
          label="Restants"
          value={String(data.totalAchievements - data.completedAchievements)}
          sub="à obtenir"
        />
      </div>

      <div className="mb-6 rounded border border-slate-800 bg-slate-950 p-4">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
          Historique de progression
        </h3>
        <ProgressChart />
      </div>

      <ProgressSections data={data} collections={collections} />

      {difficultyStats && <DifficultyOverview stats={difficultyStats} />}

      {hardestTodo.length > 0 && (
        <>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Plus difficiles encore à faire
          </h3>
          <ul className="mb-6 space-y-1">
            {hardestTodo.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => select(r.id)}
                  className="flex w-full items-center gap-3 rounded bg-slate-800/60 px-3 py-1.5 text-left text-sm hover:bg-slate-700/60"
                >
                  <DifficultyBadge achievementId={r.id} />
                  <span className="flex-1 truncate">{r.name}</span>
                  <span className="text-xs text-slate-500">{r.categoryName}</span>
                  <span className="w-10 text-right font-mono text-amber-400">{r.points}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {data.recentCompletions.length > 0 && (
        <>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Derniers obtenus
          </h3>
          <ul className="space-y-1">
            {data.recentCompletions.map((r) => (
              <li
                key={r.id}
                className="flex items-center gap-3 rounded bg-slate-800/60 px-3 py-1.5 text-sm"
              >
                <span className="w-10 text-right font-mono text-amber-400">{r.points}</span>
                <span className="flex-1 truncate">{r.name}</span>
                <span className="text-xs text-slate-500">{r.completedDate}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
