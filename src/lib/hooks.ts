import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/** A stable function that always calls the latest version of `handler`. */
export function useLatest<Args extends unknown[], R>(handler: (...args: Args) => R): (...args: Args) => R {
  const ref = useRef(handler)
  useLayoutEffect(() => {
    ref.current = handler
  })
  return useCallback((...args: Args) => ref.current(...args), [])
}

const kept = new Map<string, unknown>()

/** useState that remembers its value after the page closes, until the app reloads. */
export function useKeptState<T>(key: string, initial: T) {
  const [value, setValue] = useState(() => (kept.has(key) ? (kept.get(key) as T) : initial))
  useEffect(() => {
    kept.set(key, value)
  }, [key, value])
  return [value, setValue] as const
}

/** Window-level key handling that stays out of the way of form fields and dialogs. */
export function useKeys(handler: (key: string, event: KeyboardEvent) => void) {
  const latest = useLatest(handler)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (document.querySelector('dialog[open]')) return
      if (event.target instanceof HTMLElement && event.target.closest('input:not([type=range]), textarea')) return
      latest(event.key.length === 1 ? event.key.toLowerCase() : event.key, event)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [latest])
}

/** Also fires when the window loses focus mid-press, with every held key released. */
export function useKeyRelease(handler: (key: string) => void) {
  const latest = useLatest(handler)
  useEffect(() => {
    const held = new Set<string>()
    const release = (key: string) => {
      held.delete(key)
      latest(key)
    }
    const normal = (event: KeyboardEvent) => (event.key.length === 1 ? event.key.toLowerCase() : event.key)
    const onDown = (event: KeyboardEvent) => held.add(normal(event))
    const onUp = (event: KeyboardEvent) => release(normal(event))
    const onBlur = () => held.forEach(release)
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [latest])
}

/** Stopwatch. `read` gives the exact elapsed time; `ms` re-renders ten times a second. */
export function useTimer(running: boolean) {
  const elapsed = useRef(0)
  const startedAt = useRef<number | null>(null)
  const [ms, setMs] = useState(0)

  const read = useCallback(
    () => elapsed.current + (startedAt.current === null ? 0 : performance.now() - startedAt.current),
    [],
  )

  useEffect(() => {
    if (!running) return
    startedAt.current = performance.now()
    const id = setInterval(() => setMs(read()), 100)
    return () => {
      clearInterval(id)
      elapsed.current = read()
      startedAt.current = null
      setMs(elapsed.current)
    }
  }, [running, read])

  return { ms, read }
}

/** setTimeout that cancels itself when the game unmounts or restarts. */
export function useTimeouts() {
  const ids = useRef(new Set<number>())
  useEffect(() => {
    const pending = ids.current
    return () => {
      pending.forEach((id) => clearTimeout(id))
      pending.clear()
    }
  }, [])
  return useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      ids.current.delete(id)
      fn()
    }, ms)
    ids.current.add(id)
  }, [])
}

export type Direction = 'up' | 'down' | 'left' | 'right'

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right',
}

export const directionFromKey = (key: string): Direction | undefined => KEY_DIRECTIONS[key]

/** Pointer handlers that report a direction as soon as a drag passes the threshold. */
export function useSwipe(onSwipe: (direction: Direction) => void, continuous = false) {
  const origin = useRef<{ x: number; y: number } | null>(null)
  return {
    onPointerDown: (event: React.PointerEvent) => {
      if (event.isPrimary) origin.current = { x: event.clientX, y: event.clientY }
    },
    onPointerMove: (event: React.PointerEvent) => {
      if (!origin.current || !event.isPrimary) return
      const dx = event.clientX - origin.current.x
      const dy = event.clientY - origin.current.y
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
      onSwipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up')
      origin.current = continuous ? { x: event.clientX, y: event.clientY } : null
    },
    onPointerUp: () => {
      origin.current = null
    },
    onPointerCancel: () => {
      origin.current = null
    },
  }
}
