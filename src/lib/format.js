export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
export const HOUR = 3600e3
export const DAY = 24 * HOUR
export const num = (n) => String(Math.round(n * 100) / 100)
export const load = (w, equipment) => (w > 0 ? `${num(w)} kg` : equipment === 'bodyweight' ? 'Bodyweight' : '0 kg')
export const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
export const shortDate = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
export const longDate = (t) => new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })

export function ago(t, now = Date.now()) {
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / DAY)
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : days < 14 ? `${days} days ago` : shortDate(t)
}

export function whenReady(t, now = Date.now()) {
  const days = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / DAY)
  const time = new Date(t).toLocaleTimeString(undefined, { hour: 'numeric' })
  const day = days <= 0 ? 'today' : days === 1 ? 'tomorrow' : new Date(t).toLocaleDateString(undefined, { weekday: 'long' })
  return `${day}, ${time}`
}
