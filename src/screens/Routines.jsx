import { useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ClipboardPaste, FileUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../store.jsx'
import { makeItem, parseRoutine } from '../lib/importer.js'
import { describe, EXERCISES, MUSCLES } from '../lib/exercises.js'
import { targetFor } from '../lib/progression.js'
import { load, plural, uid } from '../lib/format.js'
import { Button, ConfirmButton, Field, fieldClass, Heading, IconButton, NumberInput, Sheet, Title } from '../components/ui.jsx'

export default function Routines() {
  const { state, loadSample, notify } = useStore()
  const [editing, setEditing] = useState(null)
  const [importing, setImporting] = useState(false)

  return (
    <>
      <Title sub="Upload or paste what you already do, or build it here.">Routines</Title>
      <div className="grid gap-3">
        <Button kind="primary" icon={ClipboardPaste} onClick={() => setImporting(true)}>Paste or upload a routine</Button>
        <Button icon={Plus} onClick={() => setEditing({ id: uid(), name: '', exercises: [] })}>Build one by hand</Button>
        <Button kind="outline" onClick={() => { loadSample(false); notify('Sample routines loaded') }}>Load sample routine</Button>
      </div>

      {state.routines.length > 0 && <Heading>Your routines</Heading>}
      <ul className="grid gap-3">
        {state.routines.map((r) => (
          <li key={r.id}>
            <button onClick={() => setEditing(r)} className="flex w-full items-center gap-3 rounded-xl bg-panel p-4 text-left active:bg-raised">
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold">{r.name}</span>
                <span className="text-dust">{r.exercises.map((e) => e.name).join(', ') || 'No exercises'}</span>
              </span>
              <Pencil aria-label="Edit" className="shrink-0 text-dust" size={20} />
            </button>
          </li>
        ))}
      </ul>

      {importing && <ImportSheet onClose={() => setImporting(false)} />}
      {editing && <Editor routine={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

const EXAMPLE = 'Push day:\nBench Press 3x8 60kg\nLateral Raise 3x12-15 8kg\n\nPull day:\nBarbell Row 3x8 50kg'

function ImportSheet({ onClose }) {
  const { addRoutines, notify } = useStore()
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('My routine')
  const file = useRef()
  const { routines, skipped } = useMemo(() => parseRoutine(text, fileName), [text, fileName])

  const read = async (f) => {
    if (!f) return
    setFileName(f.name.replace(/\.[^.]+$/, ''))
    setText(await f.text())
  }

  return (
    <Sheet title="Add a routine" onClose={onClose}>
      <input ref={file} type="file" accept=".csv,.txt,.tsv,text/*" className="hidden" onChange={(e) => read(e.target.files[0])} />
      <Button icon={FileUp} className="w-full" onClick={() => file.current.click()}>Choose a CSV or text file</Button>
      <Field label="Or paste it here, one exercise per line" className="mt-4">
        <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={EXAMPLE} className={`${fieldClass} py-3`} />
      </Field>
      <p className="mt-2 text-sm text-dust">CSV columns: Exercise, Sets, Reps, Weight, and optionally Day. Weights in lb are converted to kg.</p>

      {routines.map((r) => (
        <div key={r.id} className="mt-5">
          <h3 className="mb-1 text-lg font-semibold">{r.name}</h3>
          <ul className="divide-y divide-line">
            {r.exercises.map((e) => (
              <li key={e.id} className="flex justify-between gap-3 py-2">
                <span>{e.name} <span className="text-dust">{e.muscle}</span></span>
                <span className="num shrink-0 text-lg font-semibold">{e.sets}×{e.reps}{e.maxReps ? `-${e.maxReps}` : ''}, {load(e.weight, e.equipment)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {skipped.length > 0 && (
        <div className="mt-4 text-miss">
          <p>Couldn't read {plural(skipped.length, 'line')}. Write them like "Bench Press 3x8 60kg".</p>
          <ul className="mt-1 text-dust">{skipped.map((l, i) => <li key={i} className="break-words">{l}</li>)}</ul>
        </div>
      )}
      <Button kind="primary" className="mt-5 w-full" disabled={!routines.length}
        onClick={() => { addRoutines(routines); notify(`${plural(routines.length, 'routine')} added`); onClose() }}>
        {routines.length ? `Add ${plural(routines.length, 'routine')}` : 'Add routine'}
      </Button>
    </Sheet>
  )
}

function Editor({ routine, onClose }) {
  const { state, saveRoutine, deleteRoutine, notify } = useStore()
  const isNew = !state.routines.some((r) => r.id === routine.id)
  const [name, setName] = useState(routine.name)
  // Show the weight you're on now rather than the one you started with.
  const [original] = useState(() => routine.exercises.map((e) => ({ ...e, weight: targetFor(e, state.sessions, state.settings).weight })))
  const [items, setItems] = useState(original)

  const edit = (i, patch) => setItems(items.map((e, j) => (j === i ? { ...e, ...patch } : e)))
  const rename = (i, value) => {
    const { muscle, secondary, type, equipment, known } = describe(value)
    edit(i, known ? { name: value, muscle, secondary, type, equipment } : { name: value })
  }
  const move = (i, d) => { const c = [...items]; [c[i], c[i + d]] = [c[i + d], c[i]]; setItems(c) }

  const save = () => {
    const exercises = items.filter((e) => e.name.trim()).map((e) => {
      const before = original.find((o) => o.id === e.id)
      const stored = routine.exercises.find((o) => o.id === e.id)
      const same = before && ['name', 'sets', 'reps', 'weight'].every((k) => before[k] === e[k])
      // Untouched numbers keep progressing. Changed numbers get a fresh id, which restarts progression from them.
      return same ? { ...e, weight: stored.weight } : { ...e, name: e.name.trim(), maxReps: before?.reps === e.reps ? e.maxReps : null, id: uid() }
    })
    saveRoutine({ ...routine, name: name.trim() || 'My routine', exercises })
    notify('Routine saved')
    onClose()
  }

  return (
    <Sheet title={isNew ? 'New routine' : 'Edit routine'} onClose={onClose}>
      <Field label="Routine name"><input className={fieldClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Push day" /></Field>
      <datalist id="exercise-names">{EXERCISES.map((e) => <option key={e.name} value={e.name} />)}</datalist>
      <ul className="mt-4 divide-y divide-line border-t border-line">
        {items.map((e, i) => (
          <li key={e.id} className="py-4">
            <Field label="Exercise"><input list="exercise-names" className={fieldClass} value={e.name} onChange={(ev) => rename(i, ev.target.value)} /></Field>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Field label="Sets"><NumberInput integer min={1} value={e.sets} onChange={(sets) => edit(i, { sets: Math.min(20, sets) })} /></Field>
              <Field label="Reps"><NumberInput integer min={1} value={e.reps} onChange={(reps) => edit(i, { reps })} /></Field>
              <Field label="Weight, kg"><NumberInput value={e.weight} onChange={(weight) => edit(i, { weight })} /></Field>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Field label="Muscle"><select className={fieldClass} value={e.muscle} onChange={(ev) => edit(i, { muscle: ev.target.value })}>{MUSCLES.map((m) => <option key={m}>{m}</option>)}</select></Field>
              <Field label="Progress by"><select className={fieldClass} value={e.type} onChange={(ev) => edit(i, { type: ev.target.value })}><option value="compound">Weight</option><option value="isolation">Reps</option></select></Field>
            </div>
            <div className="mt-2 flex justify-end">
              <IconButton icon={ArrowUp} label="Move up" disabled={i === 0} onClick={() => move(i, -1)} />
              <IconButton icon={ArrowDown} label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)} />
              <IconButton icon={Trash2} label={`Remove ${e.name || 'exercise'}`} onClick={() => setItems(items.filter((_, j) => j !== i))} />
            </div>
          </li>
        ))}
      </ul>
      <Button icon={Plus} className="w-full" onClick={() => setItems([...items, { ...makeItem({ name: '', sets: 3, reps: 10 }) }])}>Add exercise</Button>
      <Button kind="primary" className="mt-3 w-full" disabled={!items.some((e) => e.name.trim())} onClick={save}>Save routine</Button>
      {!isNew && <ConfirmButton className="mt-3 w-full" confirmText="Tap again to delete" onConfirm={() => { deleteRoutine(routine.id); onClose() }}>Delete routine</ConfirmButton>}
      {!isNew && <p className="mt-2 text-sm text-dust">Deleting a routine keeps its workout history.</p>}
    </Sheet>
  )
}
