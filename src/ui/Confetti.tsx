import { useEffect, useRef } from 'react'
import { isReducedMotion } from '../lib/motion'

const LIFETIME = 2200

/** One burst from below the fold, in the game's own colours. */
export function Confetti({ colors }: { colors: readonly string[] }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || isReducedMotion()) return
    canvas.showPopover()
    const width = (canvas.width = innerWidth)
    const height = (canvas.height = innerHeight)
    const pieces = Array.from({ length: 110 }, (_, i) => {
      const fromLeft = i % 2 === 0
      return {
        x: fromLeft ? 0 : width,
        y: height * 0.75,
        vx: (fromLeft ? 1 : -1) * (0.15 + Math.random() * 0.85) * Math.min(width, 900),
        vy: -(0.7 + Math.random() * 0.8) * height,
        size: 6 + Math.random() * 8,
        spin: Math.random() * 12 - 6,
        color: colors[i % colors.length],
      }
    })
    const start = performance.now()
    let frame = 0
    const draw = (now: number) => {
      const age = now - start
      const t = age / 1000
      ctx.clearRect(0, 0, width, height)
      if (age > LIFETIME) return
      ctx.globalAlpha = Math.min(1, (LIFETIME - age) / 500)
      const drag = (1 - Math.exp(-1.6 * t)) / 1.6
      for (const p of pieces) {
        ctx.save()
        ctx.translate(p.x + p.vx * drag, p.y + p.vy * drag + height * 0.42 * t * t)
        ctx.rotate(p.spin * t)
        ctx.scale(1, Math.cos(p.spin * t * 1.7))
        ctx.fillStyle = p.color
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size)
        ctx.restore()
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [colors])

  return <canvas ref={ref} popover="manual" className="confetti" aria-hidden="true" />
}
