import { nextDaily22Reset, nextDailyReset, nextWeeklyReset } from '@shared/resets'
import { formatCountdown } from '../../lib/time'

function ResetCard({ label, target, now }: { label: string; target: Date; now: Date }) {
  return (
    <div className="rounded border border-slate-800 bg-slate-950 p-4">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 font-mono text-xl text-emerald-400">
        {formatCountdown(target.getTime() - now.getTime())}
      </div>
      <div className="text-xs text-slate-500">{target.toLocaleString('fr-FR')}</div>
    </div>
  )
}

export default function ResetTimers({ now }: { now: Date }) {
  return (
    <div className="mb-6 grid max-w-2xl grid-cols-3 gap-3">
      <ResetCard label="Reset quotidien dans" target={nextDailyReset(now)} now={now} />
      <ResetCard label="Reset ravitaillement (22 h) dans" target={nextDaily22Reset(now)} now={now} />
      <ResetCard label="Reset hebdo (mardi) dans" target={nextWeeklyReset(now)} now={now} />
    </div>
  )
}
