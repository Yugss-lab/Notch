import { num } from '../lib/format.js'

// Competition plate colours, largest first: [kg, colour, height, width]
const PLATES = [
  [25, '#e5483d', 60, 13], [20, '#3f7df6', 60, 12], [15, '#ffc83d', 52, 11], [10, '#35b872', 44, 10],
  [5, '#f5f7fa', 34, 8], [2.5, '#e5483d', 26, 6], [1.25, '#a9b4c6', 20, 5],
]

export function platesPerSide(weight, bar) {
  let left = (weight - bar) / 2
  const out = []
  for (const p of PLATES) while (left >= p[0] - 0.001) { out.push(p); left -= p[0] }
  return { plates: out, short: Math.round(left * 200) / 100 }
}

/** One end of the loaded barbell, so you can load it by sight. */
export default function PlateBar({ weight, bar }) {
  if (weight < bar) return null
  const { plates, short } = platesPerSide(weight, bar)
  const text = plates.length ? `${plates.map((p) => num(p[0])).join(' + ')} each side` : 'Empty bar'
  let x = 34
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 150 64" className="h-14 w-32 shrink-0" aria-hidden>
        <rect x="0" y="30" width="28" height="4" fill="#a9b4c6" />
        <rect x="28" y="25" width="4" height="14" fill="#a9b4c6" />
        <rect x="32" y="28.5" width="116" height="7" rx="1" fill="#6b778c" />
        {plates.map(([kg, fill, h, w], i) => {
          const el = <rect key={i} x={x} y={32 - h / 2} width={w} height={h} rx="2" fill={fill} />
          x += w + 1.5
          return el
        })}
      </svg>
      <p className="text-dust">{text}{short > 0 && ` (${num(short)} kg short of target)`}</p>
    </div>
  )
}
