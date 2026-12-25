import { useSyncExternalStore } from 'react'

export interface Toast {
  id: number
  title: string
  body?: string
  badge?: { glyph: string; color: string }
}

let toasts: readonly Toast[] = []
let nextId = 1
const listeners = new Set<() => void>()

function set(next: readonly Toast[]) {
  toasts = next
  listeners.forEach((listener) => listener())
}

export const dismissToast = (id: number) => set(toasts.filter((toast) => toast.id !== id))

export function showToast(toast: Omit<Toast, 'id'>, ms = 4000) {
  const id = nextId++
  set([...toasts.slice(-2), { ...toast, id }])
  setTimeout(() => dismissToast(id), ms)
}

export const useToasts = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => toasts,
  )
