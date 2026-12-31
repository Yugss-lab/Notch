import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { emptyState, loadState, saveState } from './lib/storage.js'
import { lastEntry, targetFor, targetForSwap } from './lib/progression.js'
import { sampleRoutines, sampleSessions } from './lib/sample.js'
import { uid } from './lib/format.js'

const Store = createContext(null)
export const useStore = () => useContext(Store)

const pick = ({ name, muscle, secondary, type, equipment }) => ({ name, muscle, secondary: secondary ?? [], type, equipment })
const blankSets = (target) => Array.from({ length: target.sets }, () => ({ weight: target.weight, reps: target.reps, done: false }))
const summary = (e) => (e ? { date: e.date, effort: e.effort, sets: e.sets.map(({ weight, reps }) => ({ weight, reps })) } : null)

export function StoreProvider({ children }) {
  const [state, setState] = useState(loadState)
  const [toast, setToast] = useState(null)
  const timer = useRef()

  const notify = useCallback((text) => {
    clearTimeout(timer.current)
    setToast(text)
    timer.current = setTimeout(() => setToast(null), 3500)
  }, [])

  useEffect(() => {
    if (!saveState(state)) notify("Couldn't save: browser storage is full or blocked. Export a backup now.")
  }, [state, notify])

  const actions = useMemo(() => {
    /** Copy, let the callback edit the copy, store it. */
    const update = (edit) => setState((s) => { const draft = structuredClone(s); edit(draft); return draft })
    const inActive = (exId, edit) => update((s) => {
      const ex = s.active?.exercises.find((e) => e.id === exId)
      if (ex) edit(ex, s)
    })

    return {
      update,
      replaceAll: setState,
      reset: () => setState(emptyState()),

      addRoutines: (routines) => update((s) => { s.routines.push(...routines) }),
      saveRoutine: (routine) => update((s) => {
        const i = s.routines.findIndex((r) => r.id === routine.id)
        if (i < 0) s.routines.push(routine)
        else s.routines[i] = routine
      }),
      deleteRoutine: (id) => update((s) => { s.routines = s.routines.filter((r) => r.id !== id) }),
      loadSample: (withHistory) => update((s) => {
        const routines = sampleRoutines()
        s.routines.push(...routines)
        if (withHistory) s.sessions = [...s.sessions, ...sampleSessions(routines, s.settings)].sort((a, b) => a.finishedAt - b.finishedAt)
      }),
      removeSample: () => update((s) => {
        s.routines = s.routines.filter((r) => !r.sample)
        s.sessions = s.sessions.filter((x) => !x.sample)
      }),
      deleteSession: (id) => update((s) => { s.sessions = s.sessions.filter((x) => x.id !== id) }),

      startWorkout: (routineId) => update((s) => {
        const r = s.routines.find((x) => x.id === routineId)
        s.active = {
          id: uid(), routineId, routineName: r.name, startedAt: Date.now(), rest: null,
          exercises: r.exercises.map((item) => {
            const target = targetFor(item, s.sessions, s.settings)
            return { id: uid(), itemId: item.id, ...pick(item), target, last: summary(lastEntry(s.sessions, item.name)), sets: blankSets(target), effort: null }
          }),
        }
      }),
      discardWorkout: () => update((s) => { s.active = null }),

      /** Changing a set carries forward to later sets that aren't done yet. */
      editSet: (exId, index, patch) => inActive(exId, (ex) => {
        ex.sets.forEach((set, i) => { if (i === index || (i > index && !set.done && !ex.sets[index].done)) Object.assign(set, patch) })
      }),
      toggleSet: (exId, index) => inActive(exId, (ex, s) => {
        const set = ex.sets[index]
        set.done = !set.done
        const allDone = s.active.exercises.every((e) => e.sets.every((x) => x.done))
        const seconds = ex.type === 'compound' ? s.settings.restCompound : s.settings.restIsolation
        s.active.rest = set.done && !allDone && seconds > 0 ? { endsAt: Date.now() + seconds * 1000, total: seconds } : null
      }),
      addSet: (exId) => inActive(exId, (ex) => { const l = ex.sets.at(-1); ex.sets.push({ weight: l.weight, reps: l.reps, done: false }) }),
      removeSet: (exId) => inActive(exId, (ex) => { if (ex.sets.length > 1 && !ex.sets.at(-1).done) ex.sets.pop() }),
      rate: (exId, effort) => inActive(exId, (ex) => { ex.effort = effort }),

      /** Replaces an exercise. Sets already done stay logged; the new one takes the remaining sets. */
      swap: (exId, choice, newId) => update((s) => {
        const list = s.active.exercises
        const i = list.findIndex((e) => e.id === exId)
        const old = list[i]
        const done = old.sets.filter((x) => x.done)
        const sets = Math.max(1, old.sets.length - done.length)
        const target = targetForSwap(choice, sets, old.target.baseReps ?? old.target.reps, s.sessions, s.settings)
        const next = { id: newId, itemId: old.itemId, swappedFrom: old.swappedFrom ?? old.name, ...pick(choice), target, last: summary(lastEntry(s.sessions, choice.name)), sets: blankSets(target), effort: null }
        if (done.length) { old.sets = done; list.splice(i + 1, 0, next) } else list[i] = next
      }),

      extendRest: (sec) => update((s) => {
        const r = s.active?.rest
        if (r) { r.endsAt = Math.max(r.endsAt, Date.now()) + sec * 1000; r.total += sec }
      }),
      skipRest: () => update((s) => { if (s.active) s.active.rest = null }),
    }
  }, [])

  const finishWorkout = () => {
    const a = state.active
    const exercises = a.exercises
      .map(({ last: _, ...e }) => ({ ...e, sets: e.sets.filter((x) => x.done) }))
      .filter((e) => e.sets.length)
    const { rest: _, ...meta } = a
    const session = { ...meta, finishedAt: Date.now(), exercises }
    actions.update((s) => { s.sessions.push(session); s.active = null })
    navigator.storage?.persist?.() // ask the browser not to evict this data
    return session
  }

  return <Store.Provider value={{ state, ...actions, finishWorkout, notify, toast }}>{children}</Store.Provider>
}
