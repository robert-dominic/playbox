import { useRef, useState } from 'react'
import { directionFromKey, useKeys, useSwipe, type Direction } from '../../lib/hooks'
import { medalFor } from '../../lib/medal'
import { createRng, pick } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useBest, useGame, useOption } from '../../platform/context'
import { Button, Hud, OptionPicker, Stat } from '../../ui/controls'
import { Icon } from '../../ui/Icon'
import { Stage, StageMessage } from '../../ui/Stage'

const CELLS = 17
const SIZE = 20
const FULL = CELLS * CELLS
/** Seconds per step. */
const SPEEDS: Record<string, number> = { slow: 0.17, normal: 0.12, fast: 0.08 }
const STEP: Record<Direction, readonly [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
const FRUIT = ['#ff5f57', '#ff9d2e', '#ff6fae', '#ffd23f']

type Point = readonly [x: number, y: number]
type Phase = 'ready' | 'playing' | 'paused' | 'over'

const same = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1]

export default function Snake() {
  const { seed, finish } = useGame()
  const { value: speed } = useOption('speed', 'normal')
  const best = useBest('score', speed) ?? 0
  const [phase, setPhase] = useState<Phase>('ready')
  const [score, setScore] = useState(0)
  const [world] = useState(() => ({
    rng: createRng(seed),
    body: [[6, 8], [5, 8], [4, 8]] as Point[],
    tail: [3, 8] as Point,
    heading: 'right' as Direction,
    queue: [] as Direction[],
    fruit: [12, 8] as Point,
    progress: 0,
    eaten: 0,
    clock: 0,
  }))
  const phaseRef = useRef(phase)
  const enter = (next: Phase) => {
    phaseRef.current = next
    setPhase(next)
  }

  const steer = (direction: Direction) => {
    if (phaseRef.current === 'over') return
    if (phaseRef.current !== 'playing') enter('playing')
    const from = world.queue.at(-1) ?? world.heading
    const reversal = STEP[from][0] + STEP[direction][0] === 0 && STEP[from][1] + STEP[direction][1] === 0
    if (direction !== from && !reversal && world.queue.length < 2) world.queue.push(direction)
  }

  const togglePause = () => {
    if (phaseRef.current === 'playing') enter('paused')
    else if (phaseRef.current !== 'over') enter('playing')
  }

  const end = (filled: boolean) => {
    enter('over')
    play('boom')
    const medal = medalFor(world.eaten, [10, 20, 35])
    finish({
      outcome: medal || filled ? 'win' : 'lose', headline: filled ? 'Board cleared!' : medal ? 'Great run!' : 'Crashed', medal, perfect: filled,
      detail: medal ? undefined : 'Ten fruit earns a bronze medal.', scores: [{ board: 'score', value: world.eaten, variant: speed }],
    })
  }

  const advance = () => {
    world.heading = world.queue.shift() ?? world.heading
    const [dx, dy] = STEP[world.heading]
    const [x, y] = world.body[0]
    const head: Point = [x + dx, y + dy]
    const eats = same(head, world.fruit)
    // The tail square is about to be vacated, unless the snake is growing.
    const blocked = eats ? world.body : world.body.slice(0, -1)
    if (head[0] < 0 || head[1] < 0 || head[0] >= CELLS || head[1] >= CELLS || blocked.some((p) => same(p, head))) {
      world.progress = 1
      return end(false)
    }
    world.tail = world.body[world.body.length - 1]
    world.body = [head, ...(eats ? world.body : world.body.slice(0, -1))]
    if (!eats) return
    play('pop')
    setScore(++world.eaten)
    if (world.body.length === FULL) return end(true)
    const open: Point[] = []
    for (let i = 0; i < FULL; i++) {
      const p: Point = [i % CELLS, Math.floor(i / CELLS)]
      if (!world.body.some((b) => same(b, p))) open.push(p)
    }
    world.fruit = pick(world.rng, open)
  }

  const onFrame = (ctx: CanvasRenderingContext2D, dt: number) => {
    world.clock += dt
    if (phaseRef.current === 'playing') {
      world.progress += dt / SPEEDS[speed]
      while (world.progress >= 1 && phaseRef.current === 'playing') {
        world.progress -= 1
        advance()
      }
    }
    draw(ctx)
  }

  const draw = (ctx: CanvasRenderingContext2D) => {
    for (let y = 0; y < CELLS; y++) {
      for (let x = 0; x < CELLS; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#bfe35f' : '#b5dc50'
        ctx.fillRect(x * SIZE, y * SIZE, SIZE + 0.5, SIZE + 0.5)
      }
    }
    const centre = (n: number) => (n + 0.5) * SIZE
    const [fx, fy] = world.fruit
    ctx.fillStyle = FRUIT[world.eaten % FRUIT.length]
    ctx.beginPath()
    ctx.arc(centre(fx), centre(fy), SIZE * (0.36 + 0.03 * Math.sin(world.clock * 5)), 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#2b7a3d'
    ctx.beginPath()
    ctx.ellipse(centre(fx) + 3, centre(fy) - 8, 4.5, 2.4, -0.6, 0, Math.PI * 2)
    ctx.fill()

    // Ease the head and tail between squares so the body glides.
    const t = phaseRef.current === 'over' ? 1 : world.progress
    const [head, neck] = world.body
    const last = world.body[world.body.length - 1]
    const mix = (from: Point, to: Point): Point => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
    const lead = mix(neck, head)
    const points = [lead, ...world.body.slice(1), mix(world.tail, last)]
    ctx.strokeStyle = phaseRef.current === 'over' ? '#5d6472' : '#1f2430'
    ctx.lineWidth = SIZE * 0.74
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    points.forEach(([x, y], i) => (i ? ctx.lineTo(centre(x), centre(y)) : ctx.moveTo(centre(x), centre(y))))
    ctx.stroke()
    const [dx, dy] = STEP[world.heading]
    ctx.fillStyle = '#fffaf0'
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(centre(lead[0]) + dx * 3 - dy * side * 3.8, centre(lead[1]) + dy * 3 + dx * side * 3.8, 2, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  useKeys((key, event) => {
    const direction = directionFromKey(key)
    if (direction) {
      event.preventDefault()
      steer(direction)
    } else if (key === 'p' || (key === ' ' && !(event.target instanceof HTMLButtonElement))) {
      event.preventDefault()
      togglePause()
    }
  })
  const swipe = useSwipe(steer, true)

  return (
    <div className="game">
      <div className="game__options">
        <OptionPicker name="speed" label="Speed" options={[{ value: 'slow', label: 'Slow' }, { value: 'normal', label: 'Normal' }, { value: 'fast', label: 'Fast' }]} fallback="normal" />
      </div>
      <Hud>
        <Stat label="Score" value={score} />
        <Stat label="Best" value={Math.max(best, score)} />
      </Hud>
      <Stage width={CELLS * SIZE} height={CELLS * SIZE} label="Snake board" onFrame={onFrame} onHidden={() => phaseRef.current === 'playing' && enter('paused')} handlers={swipe}>
        {phase === 'ready' && <StageMessage title="Swipe or press an arrow">Steer into the fruit</StageMessage>}
        {phase === 'paused' && <StageMessage title="Paused">Steer to carry on</StageMessage>}
      </Stage>
      <div className="dpad" role="group" aria-label="Steering">
        {(['up', 'left', 'down', 'right'] as const).map((direction) => (
          <button key={direction} type="button" className={`dpad__${direction}`} aria-label={direction}
            onPointerDown={() => steer(direction)} onClick={(event) => event.detail === 0 && steer(direction)}>
            <Icon name="play" filled />
          </button>
        ))}
      </div>
      <Button icon={phase === 'playing' ? 'pause' : 'play'} onClick={togglePause} disabled={phase === 'over'}>{phase === 'playing' ? 'Pause' : 'Play'}</Button>
    </div>
  )
}
