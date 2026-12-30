import { isDoneThisPeriod } from '@shared/resets'
import type { RecurringTask } from '@shared/types'
import AppIcon from '../../components/AppIcon'

interface Props {
  title: string
  emptyText: string
  tasks: RecurringTask[]
  now: Date
  onToggle: (id: string, done: boolean) => void
  onDelete: (id: string) => void
  onSelectAchievement: (id: number) => void
}

export default function TaskColumn({
  title,
  emptyText,
  tasks,
  now,
  onToggle,
  onDelete,
  onSelectAchievement
}: Props) {
  const pending = tasks.filter((t) => !isDoneThisPeriod(t.type, t.lastCompletedAt, now)).length

  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
        {title} <span className="text-amber-400">({pending} à faire)</span>
      </h3>
      <ul className="space-y-1">
        {tasks.map((t) => {
          const done = isDoneThisPeriod(t.type, t.lastCompletedAt, now)
          return (
            <li key={t.id} className="flex items-center gap-3 rounded bg-slate-800/60 px-3 py-2">
              <input
                type="checkbox"
                checked={done}
                onChange={() => onToggle(t.id, !done)}
                className="h-4 w-4 accent-emerald-500"
              />
              <AppIcon path={t.iconPath} className="h-6 w-6 rounded" />
              {t.achievementId != null ? (
                <button
                  onClick={() => onSelectAchievement(t.achievementId!)}
                  title="Voir le haut fait"
                  className={`flex-1 truncate text-left hover:text-white ${done ? 'text-slate-500 line-through' : ''}`}
                >
                  {t.name}
                </button>
              ) : (
                <span className={`flex-1 ${done ? 'text-slate-500 line-through' : ''}`}>{t.name}</span>
              )}
              {(t.streak ?? 0) >= 2 && (
                <span
                  className="shrink-0 text-xs text-orange-400"
                  title={`Série : ${t.streak} périodes consécutives`}
                >
                  🔥 {t.streak}
                </span>
              )}
              {t.achievementId != null && (
                <span className="text-xs text-slate-600" title="Lié à un haut fait (disparaît une fois obtenu)">
                  🔗
                </span>
              )}
              <button
                onClick={() => onDelete(t.id)}
                className="text-slate-500 hover:text-red-400"
                title="Supprimer"
              >
                ✕
              </button>
            </li>
          )
        })}
        {tasks.length === 0 && <li className="text-sm text-slate-500">{emptyText}</li>}
      </ul>
    </div>
  )
}
