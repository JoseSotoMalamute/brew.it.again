export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

interface InstallState { prompt: InstallPromptEvent | null; installed: boolean }

let initialized = false
let state: InstallState = { prompt: null, installed: false }
const listeners = new Set<() => void>()

function emit(next: InstallState) {
  state = next
  listeners.forEach((listener) => listener())
}

function standalone() {
  const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia('(display-mode: standalone)').matches || navigatorWithStandalone.standalone === true
}

export function initializePwaInstall() {
  if (initialized) return
  initialized = true
  state = { ...state, installed: standalone() }
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    emit({ ...state, prompt: event as InstallPromptEvent })
  })
  window.addEventListener('appinstalled', () => emit({ prompt: null, installed: true }))
}

export const subscribeToPwaInstall = (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener) }
export const getPwaInstallState = () => state

export async function requestPwaInstall() {
  const prompt = state.prompt
  if (!prompt) return 'unavailable' as const
  await prompt.prompt()
  const { outcome } = await prompt.userChoice
  emit({ prompt: null, installed: outcome === 'accepted' || state.installed })
  return outcome
}
