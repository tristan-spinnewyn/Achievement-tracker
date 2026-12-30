import { DIFFICULTY_LEVELS } from '@shared/difficulty'
import type { DifficultyStats } from '@shared/types'
import { Bar, Stat, pct } from './DashboardPrimitives'

export default function DifficultyOverview({ stats }: { stats: DifficultyStats }) {
  return (
    <>
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
        Répartition par difficulté
      </h3>
      <div className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {DIFFICULTY_LEVELS.map((lvl) => {
          const count = stats.byLevel[lvl.key] ?? 0
          const p = pct(count, stats.total)
          return (
            <div key={lvl.key} className="rounded border border-slate-800 bg-slate-950 p-3">
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="flex items-center gap-1">
                  <span style={{ color: lvl.color }}>{lvl.stars}</span>
                  <span>{lvl.label}</span>
                </span>
                <span className="text-slate-400">
                  {count} · {p}%
                </span>
              </div>
              <Bar value={p} />
            </div>
          )
        })}
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Score moyen" value={stats.averageScore.toFixed(1)} sub="de difficulté" />
        {stats.hardest && (
          <Stat
            label="Le plus difficile"
            value={stats.hardest.name}
            sub={`Score: ${stats.hardest.score}`}
          />
        )}
        {stats.easiest && (
          <Stat
            label="Le plus facile"
            value={stats.easiest.name}
            sub={`Score: ${stats.easiest.score}`}
          />
        )}
      </div>
    </>
  )
}
