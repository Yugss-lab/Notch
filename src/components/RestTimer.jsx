import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store.jsx'
import { restAlert } from '../lib/alert.js'
import { clock } from '../lib/format.js'

/** Counts to a saved end time, so it stays right if the app is backgrounded or reloaded. */
export default function RestTimer() {
  const { state, extendRest, skipRest } = useStore()
  const rest = state.active?.rest
  const [now, setNow] = useState(Date.now())
  const alerted = useRef(null)

  useEffect(() => {
    if (!rest) return
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [rest])

  const left = rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : 0
  const over = rest && rest.endsAt <= now

  useEffect(() => {
    if (!over || alerted.current === rest.endsAt) return
    alerted.current = rest.endsAt
    if (Date.now() - rest.endsAt < 5000) restAlert(state.settings)
    const t = setTimeout(skipRest, 8000)
    return () => clearTimeout(t)
  }, [over]) // eslint-disable-line

  if (!rest) return null
  return (
    <section aria-label="Rest timer" className={`relative overflow-hidden ${over ? 'bg-up text-floor' : 'bg-raised'}`}>
      <div className="absolute inset-y-0 left-0 bg-line" style={{ width: over ? 0 : `${Math.min(100, ((rest.endsAt - now) / 1000 / rest.total) * 100)}%` }} />
      <div className="relative mx-auto flex max-w-lg items-center gap-2 px-4 py-2">
        <p className="num flex-1 text-4xl font-bold" role="timer">{over ? 'Next set' : clock(left)}</p>
        <button onClick={() => extendRest(15)} className="num h-13 rounded-lg bg-floor px-5 text-xl font-bold text-chalk">+15s</button>
        <button onClick={skipRest} className="num h-13 rounded-lg bg-plate px-5 text-xl font-bold text-floor">{over ? 'Close' : 'Skip'}</button>
      </div>
    </section>
  )
}
