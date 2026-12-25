import { useEffect, useRef, type ReactNode } from 'react'
import { useLatest } from '../lib/hooks'

interface StageProps {
  width: number
  height: number
  label: string
  /** Called every frame with the seconds since the last one, capped so a stall can't tunnel through walls. */
  onFrame: (ctx: CanvasRenderingContext2D, dt: number) => void
  onHidden?: () => void
  children?: ReactNode
  handlers?: React.DOMAttributes<HTMLDivElement>
}

/** Canvas with fixed logical coordinates that stays crisp at any size. */
export function Stage({ width, height, label, onFrame, onHidden, children, handlers }: StageProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const frame = useLatest(onFrame)
  const hidden = useLatest(() => onHidden?.())

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const resize = () => {
      const scale = (canvas.clientWidth / width) * Math.min(devicePixelRatio, 3)
      canvas.width = Math.max(1, Math.round(width * scale))
      canvas.height = Math.max(1, Math.round(height * scale))
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    let last = performance.now()
    let id = requestAnimationFrame(function loop(now) {
      const dt = Math.min(0.034, Math.max(0, (now - last) / 1000))
      last = now
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
      frame(ctx, dt)
      id = requestAnimationFrame(loop)
    })
    const onVisibility = () => document.hidden && hidden()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelAnimationFrame(id)
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [width, height, frame, hidden])

  return (
    <div className="stage" style={{ '--ratio': width / height } as React.CSSProperties} {...handlers}>
      <canvas ref={ref} role="img" aria-label={label} />
      {children}
    </div>
  )
}

export function StageMessage({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="stage__message">
      <strong>{title}</strong>
      {children && <span>{children}</span>}
    </div>
  )
}
