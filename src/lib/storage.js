import { DEFAULTS } from './progression.js'

const KEY = 'notch:data'
export const APP = 'notch'
export const VERSION = 1

export const emptyState = () => ({
  version: VERSION,
  settings: { ...DEFAULTS, restCompound: 150, restIsolation: 75, barWeight: 20, sound: true, vibrate: true },
  routines: [],
  sessions: [],
  active: null,
  lastBackupAt: null,
})

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x)
const okSet = (s) => isObj(s) && Number.isFinite(s.weight) && Number.isFinite(s.reps)
const okItem = (e) => isObj(e) && typeof e.name === 'string' && typeof e.muscle === 'string' && Number.isFinite(e.sets) && Number.isFinite(e.reps) && Number.isFinite(e.weight)
const okEntry = (e) => isObj(e) && typeof e.name === 'string' && isObj(e.target) && Array.isArray(e.sets) && e.sets.length > 0 && e.sets.every(okSet)
const okRoutine = (r) => isObj(r) && typeof r.name === 'string' && Array.isArray(r.exercises) && r.exercises.every(okItem)
const okSession = (s) => isObj(s) && Number.isFinite(s.finishedAt) && Array.isArray(s.exercises) && s.exercises.every(okEntry)

/** Accepts saved data or a backup, fills in anything missing, throws if it isn't ours or is damaged. */
export function hydrate(raw) {
  if (!isObj(raw) || !Array.isArray(raw.routines) || !Array.isArray(raw.sessions)) throw new Error('This file is not a Notch backup.')
  if (raw.version > VERSION) throw new Error('This backup came from a newer version of the app. Update the app, then try again.')
  if (!raw.routines.every(okRoutine) || !raw.sessions.every(okSession)) throw new Error('This backup is damaged. Nothing was changed.')
  const base = emptyState()
  return {
    ...base,
    settings: { ...base.settings, ...(isObj(raw.settings) ? raw.settings : {}) },
    routines: raw.routines,
    sessions: [...raw.sessions].sort((a, b) => a.finishedAt - b.finishedAt),
    active: isObj(raw.active) && Array.isArray(raw.active.exercises) ? raw.active : null,
    lastBackupAt: raw.lastBackupAt ?? null,
  }
}

export function loadState() {
  let text = null
  try {
    text = localStorage.getItem(KEY)
    return text ? hydrate(JSON.parse(text)) : emptyState()
  } catch {
    // Keep unreadable data under another key so it can be rescued instead of overwritten.
    try { if (text) localStorage.setItem(`${KEY}:unreadable`, text) } catch { /* storage blocked */ }
    return emptyState()
  }
}

export function saveState(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true } catch { return false }
}

export const toBackup = (state) => JSON.stringify({ app: APP, exportedAt: new Date().toISOString(), ...state, active: null }, null, 2)
export const fromBackup = (text) => {
  let raw
  try { raw = JSON.parse(text) } catch { throw new Error('This file is not a Notch backup.') }
  return hydrate(raw)
}
