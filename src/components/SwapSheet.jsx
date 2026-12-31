import { useState } from 'react'
import { alternatives, describe } from '../lib/exercises.js'
import { lastEntry } from '../lib/progression.js'
import { useStore } from '../store.jsx'
import { Button, Sheet, fieldClass } from './ui.jsx'
import { describeSets } from './TargetCompare.jsx'

const EQUIPMENT = { barbell: 'Barbell', dumbbell: 'Dumbbells', machine: 'Machine', cable: 'Cable', bodyweight: 'Bodyweight', other: 'Other' }

export default function SwapSheet({ exercise, onPick, onClose }) {
  const { state } = useStore()
  const [filter, setFilter] = useState(null)
  const [custom, setCustom] = useState('')
  const all = alternatives(exercise)
  const kinds = [...new Set(all.map((e) => e.equipment))]
  const list = filter ? all.filter((e) => e.equipment === filter) : all
  const chip = (on) => `min-h-11 rounded-full px-4 font-semibold ${on ? 'bg-chalk text-floor' : 'bg-raised'}`

  return (
    <Sheet title={`Swap ${exercise.name}`} onClose={onClose}>
      <p className="mb-3 text-dust">Other {exercise.muscle.toLowerCase()} exercises. This only changes today; your routine stays as it is.</p>
      <div className="mb-3 flex flex-wrap gap-2">
        <button className={chip(!filter)} aria-pressed={!filter} onClick={() => setFilter(null)}>All</button>
        {kinds.map((k) => <button key={k} className={chip(filter === k)} aria-pressed={filter === k} onClick={() => setFilter(k)}>{EQUIPMENT[k]}</button>)}
      </div>
      <ul className="divide-y divide-line">
        {list.map((e) => {
          const last = lastEntry(state.sessions, e.name)
          return (
            <li key={e.name}>
              <button onClick={() => onPick(e)} className="flex min-h-16 w-full flex-col justify-center py-2 text-left active:bg-raised">
                <span className="text-lg font-semibold">{e.name}</span>
                <span className="text-dust">{EQUIPMENT[e.equipment]}{last && `, last ${describeSets(last.sets, e.equipment)}`}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <form className="mt-4 flex gap-2" onSubmit={(ev) => { ev.preventDefault(); if (custom.trim()) onPick({ ...describe(custom), muscle: exercise.muscle, name: custom.trim() }) }}>
        <input className={fieldClass} aria-label="Something else" placeholder="Something else" value={custom} onChange={(ev) => setCustom(ev.target.value)} />
        <Button type="submit" disabled={!custom.trim()}>Use</Button>
      </form>
    </Sheet>
  )
}
