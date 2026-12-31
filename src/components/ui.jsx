import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

const STYLES = {
  primary: 'bg-plate text-floor',
  plain: 'bg-raised text-chalk',
  outline: 'border-2 border-line text-chalk',
  danger: 'border-2 border-miss text-miss',
}

export function Button({ kind = 'plain', className = '', icon: Icon, children, ...props }) {
  return (
    <button {...props} className={`flex min-h-13 items-center justify-center gap-2 rounded-lg px-4 py-2 text-lg font-semibold active:brightness-90 ${STYLES[kind]} ${className}`}>
      {Icon && <Icon size={21} aria-hidden className="shrink-0" />}{children}
    </button>
  )
}

export function IconButton({ icon: Icon, label, className = '', ...props }) {
  return (
    <button aria-label={label} title={label} {...props} className={`grid size-12 shrink-0 place-items-center rounded-lg text-dust active:bg-raised ${className}`}>
      <Icon size={22} aria-hidden />
    </button>
  )
}

/** First tap arms it, second tap does it. */
export function ConfirmButton({ onConfirm, confirmText, children, ...props }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(t)
  }, [armed])
  return <Button kind="danger" {...props} onClick={() => (armed ? onConfirm() : setArmed(true))}>{armed ? confirmText : children}</Button>
}

export const Title = ({ children, sub }) => (
  <header className="mb-6">
    <h1 className="num text-4xl leading-none font-bold">{children}</h1>
    {sub && <p className="mt-2 text-dust">{sub}</p>}
  </header>
)
export const Heading = ({ children }) => <h2 className="num mt-8 mb-3 text-2xl font-bold">{children}</h2>

/** Bottom sheet built on <dialog>, so focus trapping and the back/Escape key work. */
export function Sheet({ title, onClose, children }) {
  const ref = useRef()
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === ref.current) onClose() }}
      className="m-0 mx-auto mt-auto flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-2xl bg-panel p-0 text-chalk backdrop:bg-black/70">
      <div className="flex items-center justify-between gap-2 border-b border-line py-2 pr-2 pl-4">
        <h2 className="num text-2xl font-bold">{title}</h2>
        <IconButton icon={X} label="Close" onClick={onClose} />
      </div>
      <div className="overflow-y-auto p-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">{children}</div>
    </dialog>
  )
}

export const fieldClass = 'min-h-12 w-full rounded-lg border-2 border-line bg-floor px-3 text-chalk'

export const Field = ({ label, children, className = '' }) => (
  <label className={`block ${className}`}><span className="mb-1 block text-sm text-dust">{label}</span>{children}</label>
)

/** Keeps the raw text while typing ("62." or empty) and reports valid numbers only. */
export function NumberInput({ value, onChange, min = 0, integer = false, className = fieldClass, ...props }) {
  const [text, setText] = useState(null)
  return (
    <input {...props} inputMode={integer ? 'numeric' : 'decimal'} value={text ?? String(value)} className={className}
      onFocus={(e) => { setText(String(value)); const el = e.target; requestAnimationFrame(() => el.select()) }}
      onBlur={() => setText(null)}
      onChange={(e) => {
        const t = e.target.value.replace(',', '.')
        setText(t)
        const n = integer ? parseInt(t, 10) : parseFloat(t)
        if (Number.isFinite(n) && n >= min) onChange(n)
      }} />
  )
}
