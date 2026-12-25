import { useEffect, useRef, useState } from 'react'
import { useKeys } from '../../lib/hooks'
import { useGame } from '../../platform/context'
import { Button, IconButton } from '../../ui/controls'
import { downloadCanvas } from '../../ui/share'
import { showToast } from '../../ui/toast'

const WIDTH = 1200
const HEIGHT = 900
const PAPER = '#ffffff'
const COLORS = ['#15171f', '#ff5f57', '#ff9d2e', '#ffd23f', '#35c46f', '#19b8a6', '#4aa8ff', '#6a57f5', '#ff6fae', '#a8713f']
const BRUSHES = [6, 14, 28, 56]

interface Stroke {
  color: string
  size: number
  points: [x: number, y: number][]
}

/** Curves through the midpoints, so quick strokes stay smooth. */
function paint(ctx: CanvasRenderingContext2D, { color, size, points }: Stroke) {
  const [first] = points
  ctx.strokeStyle = ctx.fillStyle = color
  ctx.lineWidth = size
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath()
  if (points.length === 1) {
    ctx.arc(first[0], first[1], size / 2, 0, Math.PI * 2)
    ctx.fill()
    return
  }
  ctx.moveTo(first[0], first[1])
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]
    const [nx, ny] = points[i + 1]
    ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2)
  }
  const end = points[points.length - 1]
  ctx.lineTo(end[0], end[1])
  ctx.stroke()
}

/** Each entry is one undoable step: a stroke, or `null` for a cleared page. */
type Step = Stroke | null

export default function Draw() {
  const { finish } = useGame()
  const ref = useRef<HTMLCanvasElement>(null)
  /** Everything but the stroke in progress, so long drawings stay quick. */
  const [settled] = useState(() => {
    const canvas = document.createElement('canvas')
    canvas.width = WIDTH
    canvas.height = HEIGHT
    return canvas
  })
  const active = useRef<{ pointer: number; stroke: Stroke } | null>(null)
  const [steps, setSteps] = useState<readonly Step[]>([])
  const [undone, setUndone] = useState<readonly Step[]>([])
  const [color, setColor] = useState(COLORS[0])
  const [size, setSize] = useState(BRUSHES[1])
  const [erasing, setErasing] = useState(false)
  const blank = steps.length === 0 || steps[steps.length - 1] === null

  const show = () => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    ctx.drawImage(settled, 0, 0)
    if (active.current) paint(ctx, active.current.stroke)
  }

  useEffect(() => {
    const ctx = settled.getContext('2d')!
    ctx.fillStyle = PAPER
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    const from = steps.lastIndexOf(null) + 1
    for (const step of steps.slice(from)) if (step) paint(ctx, step)
    show()
    // `show` only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps, settled])

  const pointOf = (event: { clientX: number; clientY: number }): [number, number] => {
    const box = ref.current!.getBoundingClientRect()
    return [((event.clientX - box.left) / box.width) * WIDTH, ((event.clientY - box.top) / box.height) * HEIGHT]
  }

  const push = (step: Step) => {
    setSteps([...steps, step])
    setUndone([])
  }
  const undo = () => {
    if (!steps.length) return
    setUndone([...undone, steps[steps.length - 1]])
    setSteps(steps.slice(0, -1))
  }
  const redo = () => {
    if (!undone.length) return
    setSteps([...steps, undone[undone.length - 1]])
    setUndone(undone.slice(0, -1))
  }
  const finishStroke = () => {
    if (!active.current) return
    const { stroke } = active.current
    active.current = null
    push(stroke)
  }

  useKeys((key) => {
    if (key === 'z') undo()
    else if (key === 'y') redo()
    else if (key === 'e') setErasing(!erasing)
  })

  return (
    <div className="game draw">
      <canvas ref={ref} width={WIDTH} height={HEIGHT} className="draw__canvas" role="img" aria-label={blank ? 'Empty drawing canvas' : 'Your drawing'}
        onPointerDown={(event) => {
          if (active.current || event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          active.current = { pointer: event.pointerId, stroke: { color: erasing ? PAPER : color, size, points: [pointOf(event)] } }
          show()
        }}
        onPointerMove={(event) => {
          if (active.current?.pointer !== event.pointerId) return
          const moves = event.nativeEvent.getCoalescedEvents?.() ?? []
          active.current.stroke.points.push(...(moves.length ? moves : [event]).map(pointOf))
          show()
        }}
        onPointerUp={finishStroke} onPointerCancel={finishStroke} />
      <div className="swatches" role="group" aria-label="Colour">
        {COLORS.map((c) => (
          <button key={c} type="button" style={{ background: c }} aria-label={c} aria-pressed={!erasing && color === c} onClick={() => { setColor(c); setErasing(false) }} />
        ))}
        <label className="swatches__custom"><span className="sr-only">Custom colour</span><input type="color" value={color} onChange={(event) => { setColor(event.target.value); setErasing(false) }} /></label>
      </div>
      <div className="game__row">
        <div className="brushes" role="group" aria-label="Brush size">
          {BRUSHES.map((brush, i) => (
            <button key={brush} type="button" aria-label={`Brush ${i + 1} of ${BRUSHES.length}`} aria-pressed={size === brush} onClick={() => setSize(brush)}><i style={{ width: 5 + i * 6, height: 5 + i * 6 }} /></button>
          ))}
        </div>
        <IconButton icon="eraser" label="Eraser" aria-pressed={erasing} onClick={() => setErasing(!erasing)} />
        <IconButton icon="undo" label="Undo" disabled={!steps.length} onClick={undo} />
        <IconButton icon="redo" label="Redo" disabled={!undone.length} onClick={redo} />
        <IconButton icon="trash" label="Clear" disabled={blank} onClick={() => push(null)} />
      </div>
      <Button variant="accent" icon="download" disabled={blank} onClick={() => {
        if (!ref.current) return
        downloadCanvas(ref.current, 'playbox-drawing.png')
        finish({ outcome: 'done', headline: 'Drawing saved', silent: true })
        showToast({ title: 'Drawing saved to your downloads' })
      }}>Download drawing</Button>
    </div>
  )
}
