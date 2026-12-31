import { MUSCLES } from './exercises.js'
import { HOUR } from './format.js'

/*
 * Rough readiness estimate, not physiology. Typical hours to recover from REFERENCE_SETS
 * moderate sets; fewer/easier sets shorten it, more/harder sets lengthen it.
 */
export const BASE_HOURS = { Chest: 60, Back: 60, Shoulders: 48, Biceps: 40, Triceps: 40, Quads: 72, Hamstrings: 72, Glutes: 60, Calves: 36, Core: 30 }
const REFERENCE_SETS = 6
const SECONDARY_SHARE = 0.5
const EFFORT_FACTOR = { easy: 0.8, moderate: 1, hard: 1.3 }

export function muscleLoad(session) {
  const load = {}
  for (const e of session.exercises) {
    const amount = e.sets.length * (EFFORT_FACTOR[e.effort] ?? 1)
    load[e.muscle] = (load[e.muscle] ?? 0) + amount
    for (const m of e.secondary ?? []) load[m] = (load[m] ?? 0) + amount * SECONDARY_SHARE
  }
  return load
}

export function recoveryHours(muscle, load) {
  const factor = Math.min(1.35, Math.max(0.35, 0.3 + 0.7 * (load / REFERENCE_SETS)))
  return (BASE_HOURS[muscle] ?? 48) * factor
}

export function readiness(sessions, now = Date.now()) {
  const state = Object.fromEntries(MUSCLES.map((m) => [m, { muscle: m, last: null, readyAt: 0, percent: 100, ready: true }]))
  for (const s of sessions) {
    for (const [m, load] of Object.entries(muscleLoad(s))) {
      const r = state[m]
      if (!r) continue
      const hours = recoveryHours(m, load)
      r.last = Math.max(r.last ?? 0, s.finishedAt)
      const readyAt = s.finishedAt + hours * HOUR
      if (readyAt > r.readyAt) {
        r.readyAt = readyAt
        r.percent = Math.max(0, Math.min(100, Math.round(((now - s.finishedAt) / (hours * HOUR)) * 100)))
      }
    }
  }
  for (const r of Object.values(state)) { r.ready = r.readyAt <= now; if (r.ready) r.percent = 100 }
  return state
}
