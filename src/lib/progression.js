/*
 * PROGRESSION ENGINE: the file to edit when you want to change how targets move.
 *
 * For each exercise, look at the last time it was done and ask two questions:
 *   1. Did every planned set reach the target reps at the working weight?
 *   2. Was the effort manageable (Easy or Moderate, RPE 8 or below)?
 *
 * Yes to both   compound  -> add DEFAULTS.compoundIncrement to the weight
 *               isolation -> add 1 rep; once past the top of the rep range,
 *                            add isolationIncrement and drop back to the starting reps
 * Otherwise     repeat the same weight and reps next time
 *
 * Targets are always recalculated from history, so a change here applies immediately.
 */
export const DEFAULTS = {
  compoundIncrement: 2.5, // kg
  isolationIncrement: 2.5, // kg, applied when reps reach the top of the range
  repStep: 1,
  repRange: 4, // isolation: starting reps + this = top of the range (unless the import gave one, e.g. 8-12)
}

export const EFFORT = {
  easy: { label: 'Easy', rpe: 7, hint: '3+ reps left' },
  moderate: { label: 'Moderate', rpe: 8, hint: 'About 2 left' },
  hard: { label: 'Hard / failure', rpe: 9.5, hint: '0 to 1 left' },
}
export const MAX_RPE_TO_PROGRESS = 8

const round = (n) => Math.round(n * 100) / 100

/** Most common weight across completed sets; ties go to the lighter one. */
export function workingWeight(sets) {
  const counts = new Map()
  for (const s of sets) counts.set(s.weight, (counts.get(s.weight) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0
}

/** Turn one completed exercise into the next target. */
export function evaluate(entry, settings = {}) {
  const cfg = { ...DEFAULTS, ...settings }
  const { target } = entry
  const done = entry.sets.filter((s) => s.done)
  const weight = workingWeight(done)
  const good = done.filter((s) => s.weight >= weight && s.reps >= target.reps)
  const hitAll = done.length > 0 && good.length >= target.sets
  const manageable = entry.effort != null && EFFORT[entry.effort].rpe <= MAX_RPE_TO_PROGRESS
  const next = { sets: target.sets, reps: target.reps, weight }

  if (!hitAll) {
    // Missed: never suggest more than was planned, even if a heavier weight was attempted.
    const hold = target.weight > 0 ? Math.min(target.weight, weight) : weight
    const reason = done.length < target.sets ? 'Not every set was done last time, so repeat this' : 'Missed some reps last time, so repeat this'
    return { ...next, weight: hold, action: 'hold', reason }
  }
  if (!manageable) {
    const reason = entry.effort ? 'Last time was a max effort, so repeat this' : 'No effort rating last time, so repeat this'
    return { ...next, action: 'hold', reason }
  }

  if (entry.type === 'compound' && weight > 0) {
    return { ...next, weight: round(weight + cfg.compoundIncrement), action: 'weight', reason: `All reps hit, so add ${cfg.compoundIncrement} kg` }
  }

  // Isolation and unweighted bodyweight work progress by reps.
  const base = target.baseReps ?? target.reps
  const top = target.maxReps ?? base + cfg.repRange
  const reps = Math.min(...good.map((s) => s.reps)) + cfg.repStep
  if (weight > 0 && reps > top) {
    return { ...next, reps: base, weight: round(weight + cfg.isolationIncrement), action: 'weight', reason: `Topped out at ${top} reps, so add ${cfg.isolationIncrement} kg and restart at ${base}` }
  }
  return { ...next, reps, action: 'reps', reason: `All reps hit, so aim for ${reps}` }
}

const sameName = (a, b) => a.toLowerCase() === b.toLowerCase()

/** Latest completed entry for an exercise, optionally limited to one routine slot. */
export function lastEntry(sessions, name, itemId) {
  for (let i = sessions.length - 1; i >= 0; i--) {
    const hit = sessions[i].exercises.find((e) => sameName(e.name, name) && (!itemId || e.itemId === itemId))
    if (hit) return { ...hit, date: sessions[i].finishedAt }
  }
  return null
}

/** Today's target for a routine exercise. */
export function targetFor(item, sessions, settings) {
  const fixed = { sets: item.sets, baseReps: item.reps, maxReps: item.maxReps ?? null }
  const last = lastEntry(sessions, item.name, item.id)
  if (last) return { ...evaluate(last, settings), ...fixed }
  return { reps: item.reps, weight: item.weight, action: 'start', reason: 'Starting point from your routine', ...fixed }
}

/** Target for a swapped-in exercise: its own history if there is any, else pick a weight. */
export function targetForSwap(ex, sets, reps, sessions, settings) {
  const last = lastEntry(sessions, ex.name)
  if (last) return { baseReps: last.target.baseReps ?? last.target.reps, maxReps: last.target.maxReps ?? null, ...evaluate(last, settings), sets }
  const reason = ex.equipment === 'bodyweight' ? 'First time doing this one' : 'First time: pick a weight that leaves about 2 reps spare'
  return { sets, reps, weight: 0, baseReps: reps, maxReps: null, action: 'start', reason }
}
