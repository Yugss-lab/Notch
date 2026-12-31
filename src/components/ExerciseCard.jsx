import { useState } from 'react'
import { Check, ChevronDown, Minus, Plus, Repeat2 } from 'lucide-react'
import { useStore } from '../store.jsx'
import { EFFORT } from '../lib/progression.js'
import { unlockSound } from '../lib/alert.js'
import { load, plural } from '../lib/format.js'
import { Button, NumberInput } from './ui.jsx'
import PlateBar from './PlateBar.jsx'
import TargetCompare from './TargetCompare.jsx'

function Stepper({ label, value, step, min, integer, onChange }) {
  const set = (n) => onChange(Math.max(min, Math.round(n * 100) / 100))
  const btn = 'grid h-14 w-16 shrink-0 place-items-center bg-raised active:bg-line'
  return (
    <div className="flex items-center gap-3">
      <p className="w-16 shrink-0 text-dust">{label}</p>
      <div className="flex min-w-0 flex-1 overflow-hidden rounded-lg border-2 border-line">
        <button className={btn} aria-label={`Less ${label}`} onClick={() => set(value - step)}><Minus aria-hidden /></button>
        <NumberInput aria-label={label} value={value} min={min} integer={integer} onChange={set} className="num w-full min-w-0 bg-floor text-center !text-3xl font-bold" />
        <button className={btn} aria-label={`More ${label}`} onClick={() => set(value + step)}><Plus aria-hidden /></button>
      </div>
    </div>
  )
}

export function EffortPicker({ value, onChange }) {
  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="Effort">
      {Object.entries(EFFORT).map(([key, e]) => (
        <button key={key} aria-pressed={value === key} onClick={() => onChange(key)}
          className={`min-h-16 rounded-lg px-1 py-2 leading-tight ${value === key ? 'bg-chalk text-floor' : 'bg-raised'}`}>
          <span className="block font-semibold">{e.label}</span>
          <span className={`text-sm ${value === key ? '' : 'text-dust'}`}>{e.hint}</span>
        </button>
      ))}
    </div>
  )
}

export default function ExerciseCard({ ex, open, onToggle, onSwap, onRated }) {
  const { state, editSet, toggleSet, addSet, removeSet, rate } = useStore()
  const [picked, setPicked] = useState(null)
  const done = ex.sets.filter((s) => s.done).length
  const complete = done === ex.sets.length
  const next = ex.sets.findIndex((s) => !s.done)
  const current = picked ?? next
  const set = ex.sets[current]

  const check = (i) => { unlockSound(); toggleSet(ex.id, i); setPicked(null) }

  return (
    <section className={`rounded-xl bg-panel ${open ? 'ring-2 ring-line' : ''}`}>
      <h2>
        <button onClick={onToggle} aria-expanded={open} className="flex min-h-18 w-full items-center gap-3 px-4 py-3 text-left">
          <span className={`num grid size-11 shrink-0 place-items-center rounded-full text-lg font-bold ${complete ? 'bg-up text-floor' : 'bg-raised'}`}>
            {complete ? <Check strokeWidth={3} aria-label="Done" /> : `${done}/${ex.sets.length}`}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg leading-tight font-semibold">{ex.name}</span>
            <span className="text-dust">{ex.muscle}{ex.swappedFrom && `, instead of ${ex.swappedFrom}`}</span>
          </span>
          <ChevronDown aria-hidden className={`shrink-0 text-dust ${open ? 'rotate-180' : ''}`} />
        </button>
      </h2>

      <div className="px-4 pb-4">
        <TargetCompare target={ex.target} last={ex.last} equipment={ex.equipment} showReason={open} />

        {open && (
          <>
            {ex.equipment === 'barbell' && <div className="mt-3"><PlateBar weight={(set ?? ex.sets[0]).weight} bar={state.settings.barWeight} /></div>}

            <ul className="mt-3 divide-y divide-line border-y border-line">
              {ex.sets.map((s, i) => (
                <li key={i} className={i === current ? '-mx-4 bg-raised/40 px-4' : ''}>
                  <div className="flex items-center gap-3 py-2">
                    <button onClick={() => setPicked(i)} className="flex min-h-14 flex-1 items-center gap-4 text-left" aria-label={`Edit set ${i + 1}`}>
                      <span className="w-12 text-dust">Set {i + 1}</span>
                      <span className={`num text-2xl font-bold ${s.done ? 'text-up' : ''}`}>{load(s.weight, ex.equipment)} × {s.reps}</span>
                    </button>
                    <button role="checkbox" aria-checked={s.done} aria-label={`Set ${i + 1} done`} onClick={() => check(i)}
                      className={`grid size-14 shrink-0 place-items-center rounded-lg border-2 ${s.done ? 'border-up bg-up text-floor' : i === next ? 'border-plate text-plate' : 'border-line text-line'}`}>
                      <Check size={30} strokeWidth={3} aria-hidden />
                    </button>
                  </div>
                  {i === current && (
                    <div className="grid gap-2 pb-4">
                      <Stepper label={ex.equipment === 'bodyweight' ? 'Added kg' : 'Weight kg'} value={s.weight} step={state.settings.compoundIncrement || 2.5} min={0} onChange={(weight) => editSet(ex.id, i, { weight })} />
                      <Stepper label="Reps" value={s.reps} step={1} min={1} integer onChange={(reps) => editSet(ex.id, i, { reps })} />
                    </div>
                  )}
                </li>
              ))}
            </ul>

            {done > 0 && (
              <div className="mt-4">
                <p className="mb-2 font-semibold">How hard was it?</p>
                <EffortPicker value={ex.effort} onChange={(v) => { rate(ex.id, v); if (complete) onRated() }} />
              </div>
            )}

            <div className="mt-4 flex gap-2">
              <Button icon={Repeat2} kind="outline" className="flex-1" onClick={onSwap}>Swap exercise</Button>
              <Button kind="outline" aria-label="Remove last set" disabled={ex.sets.length < 2 || ex.sets.at(-1).done} onClick={() => removeSet(ex.id)}><Minus aria-hidden /></Button>
              <Button kind="outline" aria-label="Add a set" onClick={() => addSet(ex.id)}><Plus aria-hidden /></Button>
            </div>
            <span className="sr-only">{plural(done, 'set')} done</span>
          </>
        )}
      </div>
    </section>
  )
}
