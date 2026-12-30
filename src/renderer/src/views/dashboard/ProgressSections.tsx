import { COLLECTION_BY_TYPE } from '@shared/collections'
import type { CollectionType, DashboardData } from '@shared/types'
import { Bar, pct } from './DashboardPrimitives'

interface Props {
  data: DashboardData
  collections: { type: CollectionType; owned: number; total: number }[]
}

export default function ProgressSections({ data, collections }: Props) {
  return (
    <>
      {collections.some((c) => c.total > 0) && (
        <>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Collections
          </h3>
          <div className="mb-6 grid gap-2 sm:grid-cols-2">
            {collections
              .filter((c) => c.total > 0)
              .map((c) => {
                const p = pct(c.owned, c.total)
                return (
                  <div key={c.type} className="rounded border border-slate-800 bg-slate-950 p-3">
                    <div className="mb-1 flex justify-between text-sm">
                      <span>{COLLECTION_BY_TYPE[c.type].label}</span>
                      <span className="text-slate-400">
                        {c.owned}/{c.total} · {p}%
                      </span>
                    </div>
                    <Bar value={p} />
                  </div>
                )
              })}
          </div>
        </>
      )}

      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
        Progression par type
      </h3>
      <div className="mb-6 space-y-2">
        {data.byKind.map((k) => {
          const p = pct(k.completed, k.total)
          return (
            <div key={k.kindId} className="rounded border border-slate-800 bg-slate-950 p-3">
              <div className="mb-1 flex justify-between text-sm">
                <span>{k.kindName}</span>
                <span className="text-slate-400">
                  {k.completed}/{k.total} · {p}%
                </span>
              </div>
              <Bar value={p} />
            </div>
          )
        })}
      </div>

      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
        Progression par catégorie
      </h3>
      <div className="mb-6 space-y-3">
        {data.byKind.map((k) => {
          const cats = data.byCategory.filter((c) => c.kindId === k.kindId)
          if (!cats.length) return null
          return (
            <details key={k.kindId} className="rounded border border-slate-800 bg-slate-950 p-3">
              <summary className="cursor-pointer text-sm font-medium">
                {k.kindName}{' '}
                <span className="text-xs text-slate-500">
                  ({k.completed}/{k.total})
                </span>
              </summary>
              <div className="mt-2 space-y-2">
                {cats.map((c) => (
                  <div key={c.categoryId}>
                    <div className="mb-0.5 flex justify-between text-xs text-slate-400">
                      <span>{c.categoryName}</span>
                      <span>
                        {c.completed}/{c.total}
                      </span>
                    </div>
                    <Bar value={pct(c.completed, c.total)} />
                  </div>
                ))}
              </div>
            </details>
          )
        })}
      </div>
    </>
  )
}
