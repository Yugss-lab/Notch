import { useMemo, useState } from 'react'
import { useStore } from '../store.jsx'
import { EFFORT } from '../lib/progression.js'
import { readiness } from '../lib/recovery.js'
import { liftSeries, sessionVolume, setCount, trackedLifts } from '../lib/stats.js'
import { ago, longDate, num, plural, whenReady } from '../lib/format.js'
import { ConfirmButton, Field, fieldClass, Title } from '../components/ui.jsx'
import Chart from '../components/Chart.jsx'
import { describeSets } from '../components/TargetCompare.jsx'

const VIEWS = { lifts: ['Lifts', Lifts], recovery: ['Recovery', Recovery], history: ['History', History] }

export default function Progress() {
  const { state } = useStore()
  const [view, setView] = useState('lifts')
  const View = VIEWS[view][1]
  return (
    <>
      <Title>Progress</Title>
      <div className="mb-5 grid grid-cols-3 rounded-lg bg-panel p-1">
        {Object.entries(VIEWS).map(([k, [label]]) => (
          <button key={k} aria-pressed={view === k} onClick={() => setView(k)} className={`min-h-12 rounded-md font-semibold ${view === k ? 'bg-chalk text-floor' : 'text-dust'}`}>{label}</button>
        ))}
      </div>
      {state.sessions.length ? <View /> : <p className="text-dust">Finish a workout and it shows up here.</p>}
    </>
  )
}

function Lifts() {
  const { state } = useStore()
  const lifts = useMemo(() => trackedLifts(state.sessions), [state.sessions])
  const [picked, setPicked] = useState(null)
  const name = lifts.find((l) => l.name === picked)?.name ?? lifts[0].name
  const series = useMemo(() => liftSeries(state.sessions, name), [state.sessions, name])
  const weighted = series.some((p) => p.e1rm > 0)
  const strength = useMemo(() => series.map((p) => ({ date: p.date, value: weighted ? p.e1rm : p.reps })), [series, weighted])
  const volume = useMemo(() => series.map((p) => ({ date: p.date, value: p.volume })), [series])

  return (
    <div className="grid grid-cols-1 gap-4">
      <Field label="Exercise"><select className={fieldClass} value={name} onChange={(e) => setPicked(e.target.value)}>{lifts.map((l) => <option key={l.name}>{l.name}</option>)}</select></Field>
      <Chart points={strength} color="var(--color-plate)" label={weighted ? 'Estimated 1-rep max' : 'Best set'} format={(v) => (weighted ? `${num(Math.round(v * 10) / 10)} kg` : plural(v, 'rep'))} />
      {weighted && <Chart points={volume} kind="bar" color="#5b93f7" label="Total volume" format={(v) => `${Math.round(v).toLocaleString()} kg`} />}
      <details className="rounded-xl bg-panel px-4">
        <summary className="flex min-h-13 cursor-pointer items-center font-semibold">Show as a table</summary>
        <table className="mb-4 w-full text-left">
          <thead className="text-sm text-dust"><tr><th className="font-normal">Date</th><th className="text-right font-normal">{weighted ? 'Est. 1RM, kg' : 'Best reps'}</th><th className="text-right font-normal">Volume, kg</th></tr></thead>
          <tbody className="num text-lg">{[...series].reverse().map((p) => (
            <tr key={p.date} className="border-t border-line"><td className="py-1.5">{longDate(p.date)}</td><td className="text-right">{weighted ? p.e1rm.toFixed(1) : p.reps}</td><td className="text-right">{Math.round(p.volume).toLocaleString()}</td></tr>
          ))}</tbody>
        </table>
      </details>
    </div>
  )
}

function Recovery() {
  const { state } = useStore()
  const list = Object.values(readiness(state.sessions)).sort((a, b) => a.percent - b.percent || (b.last ?? 0) - (a.last ?? 0))
  return (
    <>
      <ul className="divide-y divide-line">
        {list.map((r) => (
          <li key={r.muscle} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-lg font-semibold">{r.muscle}</span>
              <span className={r.ready ? 'text-up' : 'text-hold'}>{r.ready ? 'Ready' : `Ready ${whenReady(r.readyAt)}`}</span>
            </div>
            <div className="my-2 h-2.5 overflow-hidden rounded-full bg-raised" role="meter" aria-valuenow={r.percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${r.muscle} recovery`}>
              <div className={`h-full rounded-full ${r.ready ? 'bg-up' : 'bg-hold'}`} style={{ width: `${r.percent}%` }} />
            </div>
            <p className="text-dust">{r.last ? `Trained ${ago(r.last)}, ${r.percent}% recovered` : 'Not trained yet'}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-dust">A rough guide from the sets and effort you logged. Go by how you feel first.</p>
    </>
  )
}

function History() {
  const { state, deleteSession } = useStore()
  const [limit, setLimit] = useState(20)
  const list = [...state.sessions].reverse()
  return (
    <>
      <ul className="grid gap-3">
        {list.slice(0, limit).map((s) => (
          <li key={s.id} className="rounded-xl bg-panel">
            <details>
              <summary className="flex min-h-18 cursor-pointer items-center justify-between gap-3 px-4 py-3">
                <span><span className="block text-lg font-semibold">{s.routineName}</span><span className="text-dust">{longDate(s.finishedAt)}{s.sample && ' (sample)'}</span></span>
                <span className="num text-right text-lg font-semibold">{plural(setCount(s), 'set')}<br /><span className="text-dust">{Math.round(sessionVolume(s)).toLocaleString()} kg</span></span>
              </summary>
              <ul className="divide-y divide-line border-t border-line px-4">
                {s.exercises.map((e) => (
                  <li key={e.id} className="py-2.5">
                    <span className="block font-semibold">{e.name}</span>
                    <span className="text-dust">{describeSets(e.sets, e.equipment)}{e.effort && `, ${EFFORT[e.effort].label.toLowerCase()}`}</span>
                  </li>
                ))}
              </ul>
              <div className="p-4 pt-2">
                <ConfirmButton className="w-full" confirmText="Tap again to delete" onConfirm={() => deleteSession(s.id)}>Delete workout</ConfirmButton>
                <p className="mt-2 text-sm text-dust">Your next targets are recalculated without it.</p>
              </div>
            </details>
          </li>
        ))}
      </ul>
      {list.length > limit && <button className="mt-3 min-h-13 w-full font-semibold text-plate" onClick={() => setLimit(limit + 20)}>Show older workouts</button>}
    </>
  )
}
