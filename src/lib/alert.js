let ctx = null

/** Browsers only allow sound after a tap, so call this from a tap handler first. */
export function unlockSound() {
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume() } catch { /* no audio */ }
}

export function restAlert({ sound, vibrate }) {
  if (vibrate) navigator.vibrate?.([200, 100, 200])
  if (!sound || !ctx) return
  ;[0, 0.22, 0.44].forEach((at, i) => {
    const osc = ctx.createOscillator(), gain = ctx.createGain()
    const t = ctx.currentTime + at
    osc.frequency.value = i === 2 ? 1175 : 880
    gain.gain.setValueAtTime(0.4, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t); osc.stop(t + 0.2)
  })
}
