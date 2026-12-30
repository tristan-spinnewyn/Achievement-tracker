import { useEffect, useState } from 'react'
import type { AchievementRow, RecurringTask, RecurringType } from '@shared/types'
import AppIcon from '../../components/AppIcon'

const PRESETS: { name: string; type: RecurringType }[] = [
  { name: 'Roulette : Expert', type: 'daily' },
  { name: 'Roulette : Niveau maximal', type: 'daily' },
  { name: 'Roulette : Alliance', type: 'daily' },
  { name: 'Roulette : Défis (primordiaux)', type: 'daily' },
  { name: 'Roulette : Donjons de la dévastation', type: 'daily' },
  { name: 'Roulette : Frontline (JcJ)', type: 'daily' },
  { name: 'Mini Loto', type: 'daily' },
  { name: 'Quêtes de tribus', type: 'daily' },
  { name: 'Échoppe de Doma', type: 'daily' },
  { name: 'Missions de ravitaillement (grande compagnie)', type: 'daily22' },
  { name: 'Livraisons clientes', type: 'weekly' },
  { name: 'Carnet d’aventures (Wondrous Tails)', type: 'weekly' },
  { name: 'Rapport de mode (Fashion Report)', type: 'weekly' },
  { name: 'Jumbo Loto', type: 'weekly' },
  { name: 'Marques de chasse (hebdo)', type: 'weekly' },
  { name: 'Tomes hebdomadaires plafonnés', type: 'weekly' }
]

const typeLabel = (t: RecurringType): string =>
  t === 'weekly' ? 'Hebdomadaire' : t === 'daily22' ? 'Ravitaillement (22 h)' : 'Quotidien'
const typeBadge = (t: RecurringType): string => (t === 'weekly' ? 'H' : t === 'daily22' ? 'R' : 'J')

interface Props {
  recurring: RecurringTask[]
  onAdd: (input: {
    name: string
    type: RecurringType
    achievementId?: number | null
    iconPath?: string | null
  }) => void
}

export default function TaskCreator({ recurring, onAdd }: Props) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<AchievementRow[]>([])
  const [type, setType] = useState<RecurringType>('daily')

  // Autocomplete: search unobtained achievements to link.
  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setResults([])
      return
    }
    const id = setTimeout(async () => {
      setResults(await window.api.achievements.list({ search: q, status: 'todo', limit: 8 }))
    }, 250)
    return () => clearTimeout(id)
  }, [query])

  const addFree = () => {
    const n = query.trim()
    if (!n) return
    onAdd({ name: n, type })
    setQuery('')
    setResults([])
  }

  const addLinked = (r: AchievementRow) => {
    onAdd({ name: r.name, type, achievementId: r.id, iconPath: r.iconPath })
    setQuery('')
    setResults([])
  }

  return (
    <div className="mb-6 max-w-lg">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addFree()
            }}
            placeholder="Rechercher un haut fait, ou saisir une tâche libre…"
            className="w-full rounded bg-slate-800 px-3 py-1.5 text-sm outline-none focus:ring-1 focus:ring-emerald-500"
          />
          {results.length > 0 && (
            <ul className="absolute z-10 mt-1 max-h-72 w-full overflow-auto rounded border border-slate-700 bg-slate-900 shadow-xl">
              {results.map((r) => (
                <li key={r.id}>
                  <button
                    onClick={() => addLinked(r)}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-slate-800"
                  >
                    <AppIcon path={r.iconPath} className="h-5 w-5 rounded" />
                    <span className="flex-1 truncate">{r.name}</span>
                    <span className="shrink-0 text-xs text-slate-500">{r.categoryName}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as RecurringType)}
          className="rounded bg-slate-800 px-2 text-sm text-slate-200"
        >
          <option value="daily">Quotidien (jeu)</option>
          <option value="daily22">Ravitaillement (22 h)</option>
          <option value="weekly">Hebdo</option>
        </select>
        <button
          onClick={addFree}
          className="rounded bg-emerald-600 px-3 py-1.5 text-sm font-medium hover:bg-emerald-500"
        >
          Ajouter
        </button>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Choisis un haut fait dans la liste pour <b>lier</b> la tâche — elle disparaîtra
        automatiquement une fois le haut fait obtenu.
      </p>

      <details className="mt-3">
        <summary className="cursor-pointer text-xs text-slate-400 hover:text-slate-200">
          Ajouter un préréglage courant…
        </summary>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {PRESETS.map((p) => {
            const added = recurring.some((t) => t.name.toLowerCase() === p.name.toLowerCase())
            return (
              <button
                key={p.name}
                disabled={added}
                onClick={() => onAdd({ name: p.name, type: p.type })}
                title={typeLabel(p.type)}
                className={`rounded-full border px-2 py-0.5 text-xs ${
                  added
                    ? 'cursor-default border-slate-800 text-slate-600'
                    : 'border-slate-700 text-slate-300 hover:border-emerald-500 hover:text-white'
                }`}
              >
                {added ? '✓ ' : '+ '}
                {p.name}
                <span className="ml-1 text-[10px] text-slate-500">{typeBadge(p.type)}</span>
              </button>
            )
          })}
        </div>
      </details>
    </div>
  )
}
