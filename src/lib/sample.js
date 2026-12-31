import { parseRoutine } from './importer.js'
import { targetFor } from './progression.js'
import { DAY, HOUR, uid } from './format.js'

export const SAMPLE_TEXT = `Push:
Barbell Bench Press 3x8 60kg
Overhead Press 3x8 35kg
Incline Dumbbell Press 3x10 20kg
Lateral Raise 3x12-15 8kg
Triceps Pushdown 3x12 25kg

Pull:
Barbell Row 3x8 50kg
Lat Pulldown 3x10 50kg
Face Pull 3x15 15kg
Dumbbell Curl 3x10-14 10kg

Legs:
Back Squat 3x6 80kg
Romanian Deadlift 3x8 70kg
Leg Press 3x10 120kg
Seated Leg Curl 3x12 35kg
Standing Calf Raise 4x12 50kg`

export const sampleRoutines = () => parseRoutine(SAMPLE_TEXT).routines.map((r) => ({ ...r, sample: true }))

/** Six weeks of invented sessions, run through the real engine so the charts have something to show. */
export function sampleSessions(routines, settings, now = Date.now()) {
  const sessions = []
  const count = 18
  for (let i = 0; i < count; i++) {
    const routine = routines[i % routines.length]
    const finishedAt = now - (count - 1 - i) * 2.3 * DAY - 20 * HOUR
    const exercises = routine.exercises.map((item, j) => {
      const target = targetFor(item, sessions, settings)
      const roll = (i * 7 + j * 5) % 11
      const effort = roll < 3 ? 'easy' : roll < 8 ? 'moderate' : 'hard'
      const miss = roll === 10 ? 2 : 0
      const sets = Array.from({ length: target.sets }, (_, k) => ({ weight: target.weight, reps: target.reps - (k === target.sets - 1 ? miss : 0), done: true }))
      const { id, name, muscle, secondary, type, equipment } = item
      return { id: uid(), itemId: id, name, muscle, secondary, type, equipment, target, sets, effort }
    })
    sessions.push({ id: uid(), sample: true, routineId: routine.id, routineName: routine.name, startedAt: finishedAt - 55 * 60e3, finishedAt, exercises })
  }
  return sessions
}
