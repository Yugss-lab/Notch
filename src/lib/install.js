// Android/desktop Chrome fires this once, early, so catch it before React mounts.
let prompt = null
const listeners = new Set()
const emit = () => listeners.forEach((f) => f())
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; emit() })
addEventListener('appinstalled', () => { prompt = null; emit() })

export const subscribeInstall = (f) => { listeners.add(f); return () => listeners.delete(f) }
export const getInstallPrompt = () => prompt
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
