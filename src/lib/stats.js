/** Epley estimate: weight x (1 + reps / 30). A single is its own max. */
export const e1rm = (weight, reps) => (reps <= 1 ? weight : weight * (1 + reps / 30))

export const entryVolume = (e) => e.sets.reduce((sum, s) => sum + s.weight * s.reps, 0)
export const sessionVolume = (s) => s.exercises.reduce((sum, e) => sum + entryVolume(e), 0)
export const setCount = (s) => s.exercises.reduce((sum, e) => sum + e.sets.length, 0)

/** Exercises that have history, most-trained first. */
export function trackedLifts(sessions) {
  const m = new Map()
  for (const s of sessions) for (const e of s.exercises) {
    const k = e.name.toLowerCase()
    const cur = m.get(k) ?? { name: e.name, count: 0, compound: e.type === 'compound' }
    cur.count++
    m.set(k, cur)
  }
  return [...m.values()].sort((a, b) => b.compound - a.compound || b.count - a.count)
}

export function liftSeries(sessions, name) {
  const out = []
  for (const s of sessions) {
    const entries = s.exercises.filter((e) => e.name.toLowerCase() === name.toLowerCase())
    if (!entries.length) continue
    const sets = entries.flatMap((e) => e.sets)
    out.push({
      date: s.finishedAt,
      e1rm: Math.max(...sets.map((x) => e1rm(x.weight, x.reps))),
      volume: entries.reduce((n, e) => n + entryVolume(e), 0),
      reps: Math.max(...sets.map((x) => x.reps)),
    })
  }
  return out
}
