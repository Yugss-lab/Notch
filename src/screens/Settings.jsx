import { useRef, useState, useSyncExternalStore } from 'react'
import { Copy, Download, Smartphone, Upload } from 'lucide-react'
import { useStore } from '../store.jsx'
import { fromBackup, toBackup } from '../lib/storage.js'
import { getInstallPrompt, isInstalled, subscribeInstall } from '../lib/install.js'
import { ago, plural } from '../lib/format.js'
import { Button, ConfirmButton, Field, fieldClass, Heading, NumberInput, Sheet, Title } from '../components/ui.jsx'

export default function Settings() {
  const { state, update, reset, removeSample, notify } = useStore()
  const { settings } = state
  const [restoring, setRestoring] = useState(false)
  const set = (key) => (value) => update((s) => { s.settings[key] = value })
  const hasSample = state.routines.some((r) => r.sample) || state.sessions.some((s) => s.sample)
  const stamp = () => update((s) => { s.lastBackupAt = Date.now() })

  const exportFile = () => {
    const url = URL.createObjectURL(new Blob([toBackup(state)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `notch-backup-${new Date().toLocaleDateString('sv')}.json` })
    document.body.append(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    stamp()
    notify('Backup exported')
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(toBackup(state)); stamp(); notify('Backup copied. Paste it somewhere safe.') }
    catch { notify("Couldn't copy. Use Export backup instead.") }
  }

  const Num = ({ k, label, ...p }) => <Field label={label}><NumberInput value={settings[k]} onChange={set(k)} {...p} /></Field>
  const Toggle = ({ k, label }) => (
    <label className="flex min-h-13 items-center justify-between gap-3 text-lg">{label}
      <input type="checkbox" checked={settings[k]} onChange={(e) => set(k)(e.target.checked)} className="size-7 accent-plate" />
    </label>
  )

  return (
    <>
      <Title>Settings</Title>
      <Install />

      <Heading>Backup</Heading>
      <p className="mb-3 text-dust">Everything is stored in this browser only. Export a backup before switching phones or clearing browser data. {state.lastBackupAt ? `Last backup: ${ago(state.lastBackupAt)}.` : 'No backup yet.'}</p>
      <div className="grid gap-3">
        <Button kind="primary" icon={Download} onClick={exportFile}>Export backup</Button>
        <div className="grid grid-cols-2 gap-3">
          <Button icon={Upload} onClick={() => setRestoring(true)}>Restore</Button>
          <Button icon={Copy} onClick={copy}>Copy text</Button>
        </div>
      </div>

      <Heading>Progression</Heading>
      <p className="mb-3 text-dust">Hit every rep at Easy or Moderate and the target goes up. Miss reps or rate it Hard and it repeats. Isolation lifts gain a rep at a time, then add weight at the top of the range.</p>
      <div className="grid grid-cols-2 gap-3">
        {Num({ k: 'compoundIncrement', label: 'Compound step, kg', min: 0.25 })}
        {Num({ k: 'isolationIncrement', label: 'Isolation step, kg', min: 0.25 })}
        {Num({ k: 'repRange', label: 'Extra reps before adding', min: 1, integer: true })}
        {Num({ k: 'barWeight', label: 'Barbell weight, kg', min: 1 })}
      </div>

      <Heading>Rest timer</Heading>
      <div className="grid grid-cols-2 gap-3">
        {Num({ k: 'restCompound', label: 'Compound, seconds', integer: true })}
        {Num({ k: 'restIsolation', label: 'Isolation, seconds', integer: true })}
      </div>
      <div className="mt-2">{Toggle({ k: 'sound', label: 'Beep when rest ends' })}{Toggle({ k: 'vibrate', label: 'Vibrate when rest ends' })}</div>

      <Heading>Data</Heading>
      <div className="grid gap-3">
        {hasSample && <ConfirmButton confirmText="Tap again to remove it" onConfirm={() => { removeSample(); notify('Sample data removed') }}>Remove sample data</ConfirmButton>}
        <ConfirmButton confirmText="Tap again to erase everything" onConfirm={() => { reset(); notify('Everything erased') }}>Erase all data</ConfirmButton>
      </div>
      {restoring && <RestoreSheet onClose={() => setRestoring(false)} />}
    </>
  )
}

function Install() {
  const prompt = useSyncExternalStore(subscribeInstall, getInstallPrompt)
  if (isInstalled()) return null
  return (
    <section className="rounded-xl bg-panel p-4">
      <h2 className="mb-1 text-lg font-semibold">Put Notch on your home screen</h2>
      {prompt
        ? <Button kind="primary" icon={Smartphone} className="mt-3 w-full" onClick={() => prompt.prompt()}>Install app</Button>
        : <p className="text-dust">Android Chrome: open the ⋮ menu and tap Add to Home screen. iPhone Safari: tap Share, then Add to Home Screen. It then opens full screen and works offline.</p>}
    </section>
  )
}

function RestoreSheet({ onClose }) {
  const { replaceAll, notify } = useStore()
  const file = useRef()
  const [found, setFound] = useState(null)
  const [error, setError] = useState(null)
  const check = (text) => {
    if (!text.trim()) { setFound(null); setError(null); return }
    try { setFound(fromBackup(text)); setError(null) } catch (e) { setFound(null); setError(e.message) }
  }
  return (
    <Sheet title="Restore a backup" onClose={onClose}>
      <input ref={file} type="file" accept=".json,application/json,text/plain" className="hidden" onChange={async (e) => { const f = e.target.files[0]; if (f) check(await f.text()); e.target.value = '' }} />
      <Button icon={Upload} className="w-full" onClick={() => file.current.click()}>Choose backup file</Button>
      <Field label="Or paste backup text" className="mt-4"><textarea rows={4} className={`${fieldClass} py-3`} onChange={(e) => check(e.target.value)} /></Field>
      {error && <p role="alert" className="mt-3 text-miss">{error}</p>}
      {found && (
        <div className="mt-4">
          <p className="mb-3">Found {plural(found.routines.length, 'routine')} and {plural(found.sessions.length, 'workout')}. Restoring replaces everything on this device.</p>
          <Button kind="primary" className="w-full" onClick={() => { replaceAll(found); notify('Backup restored'); onClose() }}>Replace with this backup</Button>
        </div>
      )}
    </Sheet>
  )
}
