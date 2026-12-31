import { useEffect, useId, useRef, useState } from 'react'
import { shortDate } from '../lib/format.js'

const H = 190, TOP = 14, BOTTOM = 26, LEFT = 46, RIGHT = 14

function ticks(min, max) {
  const raw = (max - min) / 3 || 1
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) * mag
  const lo = Math.floor(min / step) * step
  const out = [lo]
  while (out.at(-1) < max - 1e-9) out.push(Math.round((out.at(-1) + step) * 1000) / 1000)
  return out
}

/** Single-series chart. Drag or tap to read a value; arrow keys work too. points: [{ date, value }] */
export default function Chart({ points, kind = 'line', color, label, format }) {
  const box = useRef()
  const id = useId()
  const [width, setWidth] = useState(340)
  const [sel, setSel] = useState(null)

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  useEffect(() => setSel(null), [points])

  const values = points.map((p) => p.value)
  const t = ticks(kind === 'bar' ? 0 : Math.min(...values), Math.max(...values))
  const lo = t[0], hi = t.at(-1) === t[0] ? t[0] + 1 : t.at(-1)
  const inner = width - LEFT - RIGHT
  const slot = inner / points.length
  const t0 = points[0].date, span = points.at(-1).date - t0
  const x = (i) => (kind === 'bar' ? LEFT + slot * (i + 0.5) : span ? LEFT + ((points[i].date - t0) / span) * inner : LEFT + inner / 2)
  const y = (v) => TOP + (1 - (v - lo) / (hi - lo)) * (H - TOP - BOTTOM)
  const shown = sel ?? points.length - 1

  const pickAt = (e) => {
    const px = e.clientX - box.current.getBoundingClientRect().left
    let best = 0
    points.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i })
    setSel(best)
  }
  const onKey = (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (d) { e.preventDefault(); setSel(Math.max(0, Math.min(points.length - 1, shown + d))) }
  }
  const barW = Math.min(22, Math.max(3, slot - 2))

  return (
    <figure className="rounded-xl bg-panel p-4">
      <figcaption id={id} className="flex items-end justify-between gap-3">
        <span className="font-semibold">{label}</span>
        <span className="text-right" aria-live="polite"><b className="num text-2xl font-bold">{format(points[shown].value)}</b> <span className="text-dust">{shortDate(points[shown].date)}</span></span>
      </figcaption>
      <div ref={box} className="mt-2 min-w-0 overflow-hidden">
        <svg width={width} height={H} role="img" aria-labelledby={id} tabIndex={0} onKeyDown={onKey} onPointerDown={pickAt} onPointerMove={pickAt} className="block touch-pan-y select-none">
          {t.map((v) => (
            <g key={v}>
              <line x1={LEFT} x2={width - RIGHT} y1={y(v)} y2={y(v)} stroke="var(--color-line)" strokeWidth="1" opacity=".6" />
              <text x={LEFT - 8} y={y(v) + 4} textAnchor="end" fontSize="13" fill="var(--color-dust)">{v >= 10000 ? `${v / 1000}k` : v.toLocaleString()}</text>
            </g>
          ))}
          {kind === 'line'
            ? <path d={points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join('')} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
            : points.map((p, i) => <rect key={i} x={x(i) - barW / 2} y={y(p.value)} width={barW} height={Math.max(0, y(0) - y(p.value))} rx="2" fill={color} opacity={i === shown ? 1 : 0.55} />)}
          {kind === 'line' && <>
            <line x1={x(shown)} x2={x(shown)} y1={TOP} y2={H - BOTTOM} stroke="var(--color-dust)" strokeWidth="1" />
            <circle cx={x(shown)} cy={y(points[shown].value)} r="6" fill={color} stroke="var(--color-panel)" strokeWidth="2" />
          </>}
          <text x={LEFT} y={H - 6} fontSize="13" fill="var(--color-dust)">{shortDate(t0)}</text>
          {points.length > 1 && <text x={width - RIGHT} y={H - 6} textAnchor="end" fontSize="13" fill="var(--color-dust)">{shortDate(points.at(-1).date)}</text>}
        </svg>
      </div>
    </figure>
  )
}
