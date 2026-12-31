import { describe as group, expect, test } from 'vitest'
import { evaluate, targetFor, targetForSwap } from '../src/lib/progression.js'
import { parseRoutine } from '../src/lib/importer.js'
import { alternatives, describe as info, EXERCISES } from '../src/lib/exercises.js'
import { readiness } from '../src/lib/recovery.js'
import { emptyState, fromBackup, toBackup } from '../src/lib/storage.js'
import { sampleRoutines, sampleSessions } from '../src/lib/sample.js'
import { e1rm } from '../src/lib/stats.js'

const entry = (type, target, sets, effort) => ({ name: 'X', type, target, effort, sets: sets.map(([weight, reps]) => ({ weight, reps, done: true })) })
const T = { sets: 3, reps: 8, weight: 60 }

group('progression', () => {
  test('compound: all reps, manageable -> +2.5 kg', () => {
    for (const effort of ['easy', 'moderate']) expect(evaluate(entry('compound', T, [[60, 8], [60, 8], [60, 9]], effort))).toMatchObject({ weight: 62.5, reps: 8, action: 'weight' })
  })
  test('max effort or missing rating -> hold', () => {
    expect(evaluate(entry('compound', T, [[60, 8], [60, 8], [60, 8]], 'hard'))).toMatchObject({ weight: 60, action: 'hold' })
    expect(evaluate(entry('compound', T, [[60, 8], [60, 8], [60, 8]], null))).toMatchObject({ weight: 60, action: 'hold' })
  })
  test('missed reps, a skipped set or a dropped weight -> hold', () => {
    expect(evaluate(entry('compound', T, [[60, 8], [60, 8], [60, 6]], 'easy'))).toMatchObject({ weight: 60, action: 'hold' })
    expect(evaluate(entry('compound', T, [[60, 8], [60, 8]], 'easy'))).toMatchObject({ weight: 60, action: 'hold' })
    expect(evaluate(entry('compound', T, [[60, 8], [60, 8], [55, 8]], 'easy'))).toMatchObject({ weight: 60, action: 'hold' })
  })
  test('builds on the weight actually lifted', () => {
    expect(evaluate(entry('compound', T, [[65, 8], [65, 8], [65, 8]], 'moderate')).weight).toBe(67.5)
    expect(evaluate(entry('compound', T, [[50, 8], [50, 8], [50, 8]], 'moderate')).weight).toBe(52.5)
    expect(evaluate(entry('compound', T, [[70, 4], [70, 4], [70, 3]], 'hard')).weight).toBe(60)
  })
  test('isolation: +1 rep, then weight at the top of the range', () => {
    const t = { sets: 2, reps: 12, weight: 10, baseReps: 12, maxReps: 15 }
    expect(evaluate(entry('isolation', t, [[10, 12], [10, 12]], 'easy'))).toMatchObject({ weight: 10, reps: 13, action: 'reps' })
    expect(evaluate(entry('isolation', { ...t, reps: 15 }, [[10, 15], [10, 15]], 'easy'))).toMatchObject({ weight: 12.5, reps: 12, action: 'weight' })
  })
  test('bodyweight compound goes up by reps', () => {
    expect(evaluate(entry('compound', { sets: 1, reps: 8, weight: 0 }, [[0, 8]], 'easy'))).toMatchObject({ weight: 0, reps: 9, action: 'reps' })
  })
  test('history drives the target; swaps leave the original alone', () => {
    const item = { id: 'a', name: 'Bench', sets: 3, reps: 8, weight: 60, type: 'compound' }
    expect(targetFor(item, [], {})).toMatchObject({ weight: 60, action: 'start' })
    const s = { finishedAt: 1, exercises: [{ ...entry('compound', T, [[60, 8], [60, 8], [60, 8]], 'easy'), name: 'bench', itemId: 'a' }] }
    expect(targetFor(item, [s], {}).weight).toBe(62.5)
    const swapped = { finishedAt: 2, exercises: [{ ...entry('compound', T, [[30, 8], [30, 8], [30, 8]], 'easy'), name: 'DB', itemId: 'a' }] }
    expect(targetFor(item, [s, swapped], {}).weight).toBe(62.5)
    expect(targetForSwap({ name: 'DB' }, 3, 8, [s, swapped], {}).weight).toBe(32.5)
  })
})

group('import', () => {
  const one = (t) => parseRoutine(t).routines[0]?.exercises[0]
  test.each([
    ['Bench Press 3x8 60kg', 'Bench Press', 3, 8, 60],
    ['1. Bench Press: 3 x 8 @ 62.5', 'Bench Press', 3, 8, 62.5],
    ['- Squat - 5 sets of 5 reps at 100 kg', 'Squat', 5, 5, 100],
    ['Squat 100kg 5x5', 'Squat', 5, 5, 100],
    ['Bench Press 3x5 135lb', 'Bench Press', 3, 5, 61],
    ['Pull ups 3x8 BW', 'Pull ups', 3, 8, 0],
    ['Lat Pulldown, 3, 10, 50', 'Lat Pulldown', 3, 10, 50],
    ['Lat Pulldown, 3x10, 50kg', 'Lat Pulldown', 3, 10, 50],
    ['Leg Press\t4\t12\t120', 'Leg Press', 4, 12, 120],
  ])('%s', (line, name, sets, reps, weight) => expect(one(line)).toMatchObject({ name, sets, reps, weight }))
  test('rep range', () => expect(one('Lateral Raise 3x12-15 8kg')).toMatchObject({ reps: 12, maxReps: 15 }))
  test('CSV header, reordered, quoted, grouped by day, lb', () => {
    const r = parseRoutine('Day,Weight (lbs),Exercise,Sets,Reps\nPush,100,"Press, Overhead",3,8\nLegs,,Leg Press,3,10-12').routines
    expect(r.map((x) => x.name)).toEqual(['Push', 'Legs'])
    expect(r[0].exercises[0]).toMatchObject({ name: 'Press, Overhead', weight: 45.5, muscle: 'Shoulders' })
    expect(r[1].exercises[0]).toMatchObject({ weight: 0, maxReps: 12 })
  })
  test('headings split routines and bad lines are reported', () => {
    const r = parseRoutine('Push day\nBench 3x8 60\n\nDay 2:\nSquat 3x5 100\nhello there')
    expect(r.routines.map((x) => x.name)).toEqual(['Push day', 'Day 2'])
    expect(r.skipped).toEqual(['hello there'])
  })
})

group('library', () => {
  test('classification', () => {
    expect(info('DB lateral raises').muscle).toBe('Shoulders')
    expect(info('Paused bench press')).toMatchObject({ muscle: 'Chest', type: 'compound' })
    expect(info('Nordic hamstring thing').muscle).toBe('Hamstrings')
  })
  test('every exercise has at least 3 swaps for the same muscle', () => {
    for (const e of EXERCISES) {
      const alts = alternatives(e)
      expect(alts.length, e.name).toBeGreaterThanOrEqual(3)
      expect(alts.every((a) => a.muscle === e.muscle && a.name !== e.name)).toBe(true)
    }
  })
})

group('data', () => {
  test('sample history, readiness and backup round trip', () => {
    const s = emptyState()
    s.routines = sampleRoutines()
    s.sessions = sampleSessions(s.routines, s.settings)
    expect(s.routines).toHaveLength(3)
    expect(targetFor(s.routines[0].exercises[0], s.sessions, s.settings).weight).toBeGreaterThan(60)
    const r = readiness(s.sessions)
    expect(r.Quads.ready).toBe(false)
    expect(r.Chest.last).toBeGreaterThan(0)
    expect(fromBackup(toBackup(s))).toEqual(s)
  })
  test('rejects bad backups', () => {
    expect(() => fromBackup('nope')).toThrow(/not a Notch/)
    expect(() => fromBackup('{"a":1}')).toThrow(/not a Notch/)
    expect(() => fromBackup('{"routines":[{}],"sessions":[]}')).toThrow(/damaged/)
  })
  test('Epley', () => { expect(e1rm(100, 1)).toBe(100); expect(e1rm(90, 10)).toBe(120) })
})
