import { useEffect, useState } from 'react'
import { Dumbbell, ListPlus, Settings as Gear, TrendingUp } from 'lucide-react'
import { useStore } from './store.jsx'
import RestTimer from './components/RestTimer.jsx'
import Workout from './screens/Workout.jsx'
import Routines from './screens/Routines.jsx'
import Progress from './screens/Progress.jsx'
import Settings from './screens/Settings.jsx'

const TABS = [
  { id: 'workout', label: 'Workout', icon: Dumbbell, Screen: Workout },
  { id: 'routines', label: 'Routines', icon: ListPlus, Screen: Routines },
  { id: 'progress', label: 'Progress', icon: TrendingUp, Screen: Progress },
  { id: 'settings', label: 'Settings', icon: Gear, Screen: Settings },
]

export default function App() {
  const { state, toast } = useStore()
  const [tab, setTab] = useState('workout')
  const { Screen } = TABS.find((t) => t.id === tab)
  const training = Boolean(state.active)

  useEffect(() => { scrollTo(0, 0) }, [tab])

  // Keep the screen on mid-workout so the rest timer stays visible and can beep.
  useEffect(() => {
    if (!training) return
    let lock, ended = false
    const acquire = async () => {
      if (document.visibilityState !== 'visible') return
      try { lock = await navigator.wakeLock?.request('screen'); if (ended) lock?.release() } catch { /* unsupported or low battery */ }
    }
    acquire()
    document.addEventListener('visibilitychange', acquire)
    return () => { ended = true; document.removeEventListener('visibilitychange', acquire); lock?.release() }
  }, [training])

  return (
    <div className="mx-auto min-h-dvh max-w-lg px-4 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-[calc(env(safe-area-inset-bottom)+11.5rem)]">
      <Screen go={setTab} />
      <div className="fixed inset-x-0 bottom-0 z-20">
        <div aria-live="polite">
          {toast && <p className="mx-auto mb-2 w-fit max-w-[92%] rounded-lg bg-chalk px-4 py-3 font-semibold text-floor">{toast}</p>}
        </div>
        <RestTimer />
        <nav className="border-t border-line bg-floor pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto grid max-w-lg grid-cols-4">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-sm font-semibold ${tab === id ? 'text-plate' : 'text-dust'}`}>
                <Icon size={24} aria-hidden />{label}
              </button>
            ))}
          </div>
        </nav>
      </div>
    </div>
  )
}
