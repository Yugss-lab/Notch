import { useEffect, useState } from 'react'
import { Flag, Play } from 'lucide-react'
import { useStore } from '../store.jsx'
import { lastEntry, targetFor } from '../lib/progression.js'
import { readiness } from '../lib/recovery.js'
import { sessionVolume, setCount } from '../lib/stats.js'
import { ago, clock, plural, uid, whenReady } from '../lib/format.js'
import { Button, ConfirmButton, Heading, Sheet, Title } from '../components/ui.jsx'
import ExerciseCard, { EffortPicker } from '../components/ExerciseCard.jsx'
import SwapSheet from '../components/SwapSheet.jsx'
import TargetCompare from '../components/TargetCompare.jsx'

export default function Workout({ go }) {
  const { state } = useStore()
  const [finished, setFinished] = useState(null)
  if (state.active) return <Active onFinished={setFinished} />
  if (finished) return <Finished session={finished} onClose={() => setFinished(null)} />
  return state.routines.length ? <Home /> : <Empty go={go} />
}

function Empty({ go }) {
  const { loadSample } = useStore()
  return (
    <>
      <Title sub="Add your routine and Notch works out the weight and reps to aim for each session.">Let's load the bar</Title>
      <div className="grid gap-3">
        <Button kind="primary" onClick={() => go('routines')}>Add my routine</Button>
        <Button onClick={() => loadSample(false)}>Load sample routine</Button>
        <Button kind="outline" onClick={() => loadSample(true)}>Load sample with 6 weeks of history</Button>
      </div>
      <p className="mt-4 text-dust">You can remove the sample data any time in Settings.</p>
    </>
  )
}

function Home() {
  const { state, startWorkout } = useStore()
  const usable = state.routines.filter((r) => r.exercises.length)
  const lastDone = (r) => state.sessions.findLast((s) => s.routineId === r.id)?.finishedAt ?? 0
  const suggested = [...usable].sort((a, b) => lastDone(a) - lastDone(b))[0]
  const [id, setId] = useState(null)
  const routine = usable.find((r) => r.id === id) ?? suggested
  if (!routine) return <Title sub="Your routines have no exercises yet. Add some in Routines.">Nothing to train yet</Title>

  const ready = readiness(state.sessions)
  const tired = [...new Set(routine.exercises.map((e) => e.muscle))].map((m) => ready[m]).filter((r) => r && !r.ready).sort((a, b) => b.readyAt - a.readyAt)
  const last = lastDone(routine)

  return (
    <>
      <Title sub={last ? `Last done ${ago(last)}` : 'Not done yet'}>{routine.name}</Title>
      {usable.length > 1 && (
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {usable.map((r) => (
            <button key={r.id} aria-pressed={r === routine} onClick={() => setId(r.id)}
              className={`min-h-12 shrink-0 rounded-full px-5 font-semibold ${r === routine ? 'bg-chalk text-floor' : 'bg-raised'}`}>{r.name}</button>
          ))}
        </div>
      )}
      {tired.length > 0 && <p className="mb-4 text-hold">{tired.map((r) => r.muscle).join(', ')} still recovering, ready {whenReady(tired[0].readyAt)}.</p>}
      <Button kind="primary" icon={Play} className="w-full !min-h-16 !text-xl" onClick={() => { startWorkout(routine.id); scrollTo(0, 0) }}>Start workout</Button>
      <Heading>Today's targets</Heading>
      <ul className="divide-y divide-line">
        {routine.exercises.map((item) => (
          <li key={item.id} className="py-4 first:pt-0">
            <h3 className="mb-1.5 text-lg font-semibold">{item.name}</h3>
            <TargetCompare target={targetFor(item, state.sessions, state.settings)} last={lastEntry(state.sessions, item.name)} equipment={item.equipment} showReason={false} />
          </li>
        ))}
      </ul>
    </>
  )
}

function Elapsed({ since }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  return <span className="num tabular-nums">{clock((now - since) / 1000)}</span>
}

function Active({ onFinished }) {
  const { state, swap, discardWorkout, finishWorkout, rate } = useStore()
  const { active } = state
  const firstOpen = active.exercises.find((e) => e.sets.some((s) => !s.done))?.id
  const [openId, setOpenId] = useState(firstOpen)
  const [swapId, setSwapId] = useState(null)
  const [finishing, setFinishing] = useState(false)
  const swapping = active.exercises.find((e) => e.id === swapId)
  const total = active.exercises.reduce((n, e) => n + e.sets.length, 0)
  const done = active.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0)
  const unrated = active.exercises.filter((e) => e.sets.some((s) => s.done) && !e.effort)

  const reveal = (id) => {
    setOpenId(id)
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
  }
  const afterRating = (id) => {
    const next = active.exercises.find((e) => e.id !== id && e.sets.some((s) => !s.done))
    if (next) reveal(next.id)
    else setOpenId(null)
  }

  return (
    <>
      <Title sub={<><Elapsed since={active.startedAt} />, {done} of {total} sets done</>}>{active.routineName}</Title>
      <div className="grid gap-3">
        {active.exercises.map((ex) => (
          <div key={ex.id} id={ex.id} className="scroll-mt-4">
            <ExerciseCard ex={ex} open={openId === ex.id} onToggle={() => setOpenId(openId === ex.id ? null : ex.id)}
              onSwap={() => setSwapId(ex.id)} onRated={() => afterRating(ex.id)} />
          </div>
        ))}
      </div>
      <Button kind="primary" icon={Flag} className="mt-6 w-full !min-h-16 !text-xl" onClick={() => setFinishing(true)}>Finish workout</Button>

      {swapping && <SwapSheet exercise={swapping} onClose={() => setSwapId(null)} onPick={(choice) => { const id = uid(); swap(swapId, choice, id); setSwapId(null); setOpenId(id) }} />}

      {finishing && (
        <Sheet title="Finish workout" onClose={() => setFinishing(false)}>
          <p className="mb-4 text-dust">
            {done === 0 ? 'No sets ticked off yet, so there is nothing to save.' : done < total ? `${plural(total - done, 'set')} not done. Exercises you skipped keep their current target.` : 'Every set done.'}
          </p>
          {unrated.map((e) => (
            <div key={e.id} className="mb-5">
              <p className="mb-2 font-semibold">How hard was {e.name}?</p>
              <EffortPicker value={e.effort} onChange={(v) => rate(e.id, v)} />
            </div>
          ))}
          {unrated.length > 0 && <p className="mb-4 text-dust">Unrated exercises repeat the same weight next time.</p>}
          <div className="grid gap-3">
            <Button kind="primary" disabled={!done} onClick={() => { onFinished(finishWorkout()); scrollTo(0, 0) }}>Save workout</Button>
            <ConfirmButton confirmText="Tap again to discard" onConfirm={discardWorkout}>Discard workout</ConfirmButton>
          </div>
        </Sheet>
      )}
    </>
  )
}

function Finished({ session, onClose }) {
  const { state } = useStore()
  const routine = state.routines.find((r) => r.id === session.routineId)
  const minutes = Math.max(1, Math.round((session.finishedAt - session.startedAt) / 60e3))
  return (
    <>
      <Title sub={`${plural(minutes, 'minute')}, ${plural(setCount(session), 'set')}, ${Math.round(sessionVolume(session)).toLocaleString()} kg lifted in total`}>{session.routineName} saved</Title>
      <Heading>Next session</Heading>
      <ul className="mb-6 divide-y divide-line">
        {routine?.exercises.map((item) => (
          <li key={item.id} className="py-4 first:pt-0">
            <h3 className="mb-1.5 text-lg font-semibold">{item.name}</h3>
            <TargetCompare target={targetFor(item, state.sessions, state.settings)} last={lastEntry(state.sessions, item.name)} equipment={item.equipment} lastLabel="Last done" nextLabel="Next target" />
          </li>
        ))}
      </ul>
      <Button kind="primary" className="w-full" onClick={onClose}>Done</Button>
    </>
  )
}
