import { useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'

interface GridProps {
  label: string
  cols: number
  className?: string
  style?: CSSProperties
  children: ReactNode
}

const STEPS: Record<string, (cols: number) => number> = {
  ArrowLeft: () => -1,
  ArrowRight: () => 1,
  ArrowUp: (cols) => -cols,
  ArrowDown: (cols) => cols,
}

/**
 * A board of buttons that behaves as one tab stop, with arrow keys moving
 * between squares. Mark each square with `data-cell`.
 */
export function Grid({ label, cols, className = '', style, children }: GridProps) {
  const ref = useRef<HTMLDivElement>(null)
  const cells = () => [...(ref.current?.querySelectorAll<HTMLElement>('[data-cell]') ?? [])]

  const makeTabStop = (target: HTMLElement) => cells().forEach((cell) => (cell.tabIndex = cell === target ? 0 : -1))

  useLayoutEffect(() => {
    const all = cells()
    const stops = all.filter((cell) => cell.tabIndex === 0)
    if (all.length && stops.length !== 1) makeTabStop(all[0])
  })

  const onKeyDown = (event: KeyboardEvent) => {
    const step = STEPS[event.key]?.(cols)
    if (!step) return
    event.preventDefault()
    const all = cells()
    const from = all.indexOf(document.activeElement as HTMLElement)
    const to = from + step
    if (from < 0 || to < 0 || to >= all.length) return
    if (Math.abs(step) === 1 && Math.floor(from / cols) !== Math.floor(to / cols)) return
    all[to].focus()
  }

  return (
    <div ref={ref} role="group" aria-label={label} className={className} onKeyDown={onKeyDown}
      onFocus={(event) => {
        const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-cell]')
        if (cell) makeTabStop(cell)
      }}
      style={{ '--cols': cols, ...style } as CSSProperties}>
      {children}
    </div>
  )
}
