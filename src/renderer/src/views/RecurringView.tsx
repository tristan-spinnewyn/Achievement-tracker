import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore'
import ResetTimers from './recurring/ResetTimers'
import TaskCreator from './recurring/TaskCreator'
import TaskColumn from './recurring/TaskColumn'

export default function RecurringView() {
  const recurring = useStore((s) => s.recurring)
  const addRecurring = useStore((s) => s.addRecurring)
  const deleteRecurring = useStore((s) => s.deleteRecurring)
  const setRecurringDone = useStore((s) => s.setRecurringDone)
  const select = useStore((s) => s.select)

  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(i)
  }, [])

  const daily = recurring.filter((t) => t.type === 'daily')
  const weekly = recurring.filter((t) => t.type === 'weekly')
  const daily22 = recurring.filter((t) => t.type === 'daily22')

  return (
    <div className="flex-1 overflow-auto p-6">
      <h2 className="mb-1 text-lg font-bold">Quotidiens &amp; Hebdomadaires</h2>
      <p className="mb-4 text-xs text-slate-500">
        Coche tes tâches quand tu les as faites ; elles se réinitialisent automatiquement au reset du
        jeu (quotidien 17 h, hebdo mardi 10 h — heure de Paris en été). Les missions de
        ravitaillement se réinitialisent à 22&nbsp;h (heure de Paris en été, 21&nbsp;h en hiver).
      </p>

      <ResetTimers now={now} />
      <TaskCreator recurring={recurring} onAdd={addRecurring} />

      <div className="grid max-w-5xl gap-6 md:grid-cols-3">
        <TaskColumn
          title="Quotidiens (jeu)"
          emptyText="Aucune tâche quotidienne."
          tasks={daily}
          now={now}
          onToggle={setRecurringDone}
          onDelete={deleteRecurring}
          onSelectAchievement={select}
        />
        <TaskColumn
          title="Ravitaillement (22 h)"
          emptyText="Aucune mission de ravitaillement."
          tasks={daily22}
          now={now}
          onToggle={setRecurringDone}
          onDelete={deleteRecurring}
          onSelectAchievement={select}
        />
        <TaskColumn
          title="Hebdomadaires"
          emptyText="Aucune tâche hebdomadaire."
          tasks={weekly}
          now={now}
          onToggle={setRecurringDone}
          onDelete={deleteRecurring}
          onSelectAchievement={select}
        />
      </div>
    </div>
  )
}
