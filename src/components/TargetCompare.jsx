import { ArrowUp, Flag, Pause } from 'lucide-react'
import { load, num } from '../lib/format.js'
import { workingWeight } from '../lib/progression.js'

const LOOK = {
  weight: { icon: ArrowUp, color: 'text-up' },
  reps: { icon: ArrowUp, color: 'text-up' },
  hold: { icon: Pause, color: 'text-hold' },
  start: { icon: Flag, color: 'text-dust' },
}

/** "60 kg, 8/8/7" */
export function describeSets(sets, equipment) {
  const same = sets.every((s) => s.weight === sets[0].weight)
  if (same) return `${load(sets[0].weight, equipment)}, ${sets.map((s) => s.reps).join('/')}`
  return sets.map((s) => `${num(s.weight)}×${s.reps}`).join(', ')
}

function changeLabel(target, last) {
  if (target.action === 'start' || !last) return 'Start'
  if (target.action === 'hold') return 'Repeat'
  if (target.action === 'reps') return '+1 rep'
  const diff = target.weight - workingWeight(last.sets)
  return diff > 0 ? `+${num(diff)} kg` : 'Repeat'
}

export default function TargetCompare({ target, last, equipment, lastLabel = 'Last session', nextLabel = "Today's target", showReason = true }) {
  const { icon: Icon, color } = LOOK[target.action]
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-sm text-dust">{lastLabel}</p>
          <p className="num text-xl leading-tight font-semibold text-dust">{last ? describeSets(last.sets, equipment) : 'None yet'}</p>
        </div>
        <div>
          <p className="text-sm text-dust">{nextLabel}</p>
          <p className="num text-xl leading-tight font-bold">{load(target.weight, equipment)}, {target.sets}×{target.reps}</p>
        </div>
      </div>
      <p className={`mt-1.5 flex items-start gap-1.5 ${color}`}>
        <Icon size={18} strokeWidth={3} aria-hidden className="mt-0.5 shrink-0" />
        <span><b className="font-semibold">{changeLabel(target, last)}</b>{showReason && <span className="text-dust"> {target.reason}</span>}</span>
      </p>
    </div>
  )
}
