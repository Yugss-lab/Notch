import { describe, findExercise } from './exercises.js'
import { uid } from './format.js'

/* Reads CSV (with or without a header), tab-separated rows from a spreadsheet, or a plain list. */

const LB = 0.45359237

function parseWeight(text, unitHint) {
  const m = String(text ?? '').match(/(\d+(?:\.\d+)?)\s*(kgs?|lbs?|pounds?)?/i)
  if (!m) return null
  const n = parseFloat(m[1])
  const isLb = /^(lb|pound)/i.test(m[2] ?? unitHint ?? '')
  return isLb ? Math.round(n * LB * 2) / 2 : n
}

function splitRow(line, delim) {
  const out = []
  let cur = '', quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') { if (quoted && line[i + 1] === '"') { cur += '"'; i++ } else quoted = !quoted }
    else if (c === delim && !quoted) { out.push(cur.trim()); cur = '' }
    else cur += c
  }
  return [...out, cur.trim()]
}

const repsOf = (t) => {
  const m = String(t ?? '').match(/(\d+)(?:\s*(?:-|–|to)\s*(\d+))?/)
  return m ? { reps: +m[1], maxReps: m[2] ? +m[2] : null } : null
}

export function makeItem({ name, sets, reps, maxReps = null, weight = 0 }) {
  const { muscle, secondary, type, equipment } = describe(name)
  return { id: uid(), name: name.trim(), sets, reps, maxReps, weight: weight ?? 0, muscle, secondary, type, equipment }
}

const TEXT = /^(.+?)[\s:,–-]*\b(\d+)\s*(?:x|×|\*|sets?\s*(?:of|x|×)?)\s*(\d+)(?:\s*(?:-|–|to)\s*(\d+))?\s*(?:reps?)?(.*)$/i

function parseText(line) {
  const m = line.replace(/^(?:[-*•]|\d+[.)])\s+/, '').match(TEXT)
  if (!m) return null
  let name = m[1]
  let weight = parseWeight(m[5])
  if (weight == null) {
    const tail = name.match(/^(.*?)[\s:,@]+(\d+(?:\.\d+)?\s*(?:kgs?|lbs?))$/i)
    if (tail) { name = tail[1]; weight = parseWeight(tail[2]) }
  }
  name = name.replace(/[\s:,@–-]+$/, '')
  return /[a-z]/i.test(name) ? { name, sets: +m[2], reps: +m[3], maxReps: m[4] ? +m[4] : null, weight } : null
}

const HEADING = /^(day|week|push|pull|legs?|upper|lower|full|workout|session|mon|tue|wed|thu|fri|sat|sun|chest|back|arms?|shoulders?)\b/i
const isHeading = (l) => /^#/.test(l) || /:$/.test(l) || (HEADING.test(l) && !findExercise(l))

const valid = (r) => r && r.name && r.sets >= 1 && r.sets <= 20 && r.reps >= 1 && r.reps <= 200

/** Returns { routines: [{ name, exercises }], skipped: [line] } */
export function parseRoutine(text, fallbackName = 'My routine') {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).filter((l) => /[^\s,;]/.test(l))
  const groups = new Map()
  const skipped = []
  let current = fallbackName
  const add = (group, row) => {
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(makeItem(row))
  }

  const first = lines[0] ?? ''
  const delim = ['\t', ';', ','].find((d) => first.includes(d))
  const head = delim ? splitRow(first.toLowerCase(), delim) : []
  const col = (re) => head.findIndex((h) => re.test(h))
  const cols = { name: col(/exercise|movement|lift|^name/), sets: col(/^(#\s*)?(of\s*)?sets?/), reps: col(/rep/), weight: col(/weight|load|^kg|^lbs?/), day: col(/day|routine|workout|split/) }
  const hasHeader = cols.name >= 0 && cols.sets >= 0 && cols.reps >= 0
  const unit = /lb|pound/.test(head[cols.weight] ?? '') ? 'lb' : 'kg'

  for (const line of hasHeader ? lines.slice(1) : lines) {
    let row = null
    let group = current
    if (hasHeader) {
      const f = splitRow(line, delim)
      row = { name: f[cols.name], sets: parseInt(f[cols.sets]), ...repsOf(f[cols.reps]), weight: parseWeight(f[cols.weight], unit) }
      if (cols.day >= 0 && f[cols.day]) group = f[cols.day]
    } else {
      const d = ['\t', ';', ','].find((x) => line.includes(x))
      const f = d ? splitRow(line, d) : []
      if (f.length >= 3 && /^\d+$/.test(f[1]) && /^\d/.test(f[2])) row = { name: f[0], sets: +f[1], ...repsOf(f[2]), weight: parseWeight(f[3]) }
      else row = parseText(line)
      if (!row && isHeading(line)) { current = line.replace(/^#+\s*|[:*]+$/g, '').trim() || fallbackName; continue }
    }
    if (valid(row)) add(group, row)
    else skipped.push(line)
  }
  return { routines: [...groups].map(([name, exercises]) => ({ id: uid(), name, exercises })), skipped }
}
