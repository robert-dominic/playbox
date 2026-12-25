import { useSyncExternalStore } from 'react'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
}

let pending: InstallPromptEvent | null = null
const listeners = new Set<() => void>()

function set(event: InstallPromptEvent | null) {
  pending = event
  listeners.forEach((listener) => listener())
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  set(event as InstallPromptEvent)
})
window.addEventListener('appinstalled', () => set(null))

/** Returns a function that opens the browser's install prompt, or null when it isn't offered. */
export function useInstall(): (() => void) | null {
  const event = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => pending,
  )
  if (!event) return null
  return () => {
    void event.prompt()
    set(null)
  }
}

export const isInstalled = () => matchMedia('(display-mode: standalone)').matches
