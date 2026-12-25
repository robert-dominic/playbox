import { useRef, useState } from 'react'
import { useKeys } from '../../lib/hooks'
import { medalFor } from '../../lib/medal'
import { createRng } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useBest, useGame } from '../../platform/context'
import { Hud, Stat } from '../../ui/controls'
import { Stage, StageMessage } from '../../ui/Stage'

const W = 340
const H = 460
const GROUND = H - 40
const BOX = { x: 92, size: 28 }
const GRAVITY = 1350
const FLAP = -385
const PILLAR = { width: 54, spacing: 200 }

interface Pillar {
  x: number
  gapY: number
  passed: boolean
}

type Phase = 'ready' | 'playing' | 'falling' | 'over'

/** The gap narrows and the pace picks up gently as the score climbs. */
const gapFor = (score: number) => Math.max(118, 160 - score * 1.6)
const speedFor = (score: number) => Math.min(205, 138 + score * 2.2)

export default function Flappy() {
  const { seed, finish } = useGame()
  const best = useBest('score') ?? 0
  const [phase, setPhase] = useState<Phase>('ready')
  const [score, setScore] = useState(0)
  const phaseRef = useRef<Phase>('ready')
  const [world] = useState(() => ({ rng: createRng(seed), y: H * 0.42, vy: 0, wing: 0, scroll: 0, clock: 0, score: 0, pillars: [] as Pillar[] }))

  const enter = (next: Phase) => {
    phaseRef.current = next
    setPhase(next)
  }

  const flap = () => {
    if (phaseRef.current === 'ready') enter('playing')
    if (phaseRef.current !== 'playing') return
    world.vy = FLAP
    world.wing = 1
    play('tap')
  }

  const crash = () => {
    enter('falling')
    world.vy = -220
    play('boom')
  }

  const land = () => {
    enter('over')
    const medal = medalFor(world.score, [5, 15, 30])
    finish({
      outcome: medal ? 'win' : 'lose', headline: medal ? 'Smooth flying!' : 'Dropped', medal, detail: medal ? undefined : 'Five gaps earns a bronze medal.',
      perfect: medal === 'gold', scores: [{ board: 'score', value: world.score }], delay: 400,
    })
  }

  const update = (dt: number) => {
    world.clock += dt
    world.wing = Math.max(0, world.wing - dt * 5)
    if (phaseRef.current === 'ready') {
      world.y = H * 0.42 + Math.sin(world.clock * 3.2) * 8
      world.scroll += 138 * dt
      return
    }
    if (phaseRef.current === 'over') return
    world.vy += GRAVITY * dt
    world.y += world.vy * dt
    if (world.y > GROUND - BOX.size / 2) {
      world.y = GROUND - BOX.size / 2
      if (phaseRef.current === 'playing') play('boom')
      return land()
    }
    if (phaseRef.current === 'falling') return
    world.y = Math.max(BOX.size / 2, world.y)

    const dx = speedFor(world.score) * dt
    world.scroll += dx
    const last = world.pillars.at(-1)
    if (!last || last.x < W + 20 - PILLAR.spacing) world.pillars.push({ x: W + 20, gapY: 110 + world.rng() * (GROUND - 220), passed: false })
    for (const pillar of world.pillars) {
      pillar.x -= dx
      if (!pillar.passed && pillar.x + PILLAR.width < BOX.x) {
        pillar.passed = true
        setScore(++world.score)
        play('good')
      }
      // A slightly forgiving hitbox: grazing a corner shouldn't end a run.
      const reach = BOX.size / 2 - 4
      const overlaps = BOX.x + reach > pillar.x && BOX.x - reach < pillar.x + PILLAR.width
      if (overlaps && Math.abs(world.y - pillar.gapY) > gapFor(world.score) / 2 - reach) return crash()
    }
    world.pillars = world.pillars.filter((pillar) => pillar.x > -PILLAR.width)
  }

  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#8fdcff'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#c4eeff'
    for (let i = 0; i < 4; i++) {
      const x = ((((i * 130 - world.scroll * 0.2) % 520) + 520) % 520) - 90
      const y = 60 + (i % 3) * 52
      ctx.beginPath()
      ctx.roundRect(x, y, 78, 22, 11)
      ctx.roundRect(x + 18, y - 13, 38, 30, 15)
      ctx.fill()
    }
    const gap = gapFor(world.score) / 2
    for (const { x, gapY } of world.pillars) {
      for (const [y, height] of [[-10, gapY - gap + 10], [gapY + gap, GROUND - gapY - gap]]) {
        ctx.fillStyle = '#2b3245'
        ctx.beginPath()
        ctx.roundRect(x, y, PILLAR.width, height, y < 0 ? [0, 0, 8, 8] : [8, 8, 0, 0])
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,.12)'
        ctx.fillRect(x + 8, y + 10, 7, Math.max(0, height - 20))
      }
    }
    ctx.fillStyle = '#e7b877'
    ctx.fillRect(0, GROUND, W, H - GROUND)
    ctx.fillStyle = '#c99755'
    for (let x = -(world.scroll % 28); x < W; x += 28) ctx.fillRect(x, GROUND, 14, 8)

    ctx.save()
    ctx.translate(BOX.x, world.y)
    ctx.rotate(phaseRef.current === 'ready' ? 0 : Math.max(-0.4, Math.min(1.3, world.vy / 560)))
    const half = BOX.size / 2
    ctx.fillStyle = '#ffd23f'
    ctx.beginPath()
    ctx.roundRect(-half, -half, BOX.size, BOX.size, 6)
    ctx.fill()
    ctx.fillStyle = '#e0ab14'
    ctx.fillRect(-half, -half + 7, BOX.size, 3)
    ctx.fillStyle = '#15171f'
    ctx.beginPath()
    ctx.arc(half - 7, 2, 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fffaf0'
    ctx.save()
    ctx.translate(-half + 5, 2)
    ctx.rotate(-0.3 - world.wing * 0.9)
    ctx.beginPath()
    ctx.ellipse(-8, 0, 11, 6, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    ctx.restore()

    if (phaseRef.current !== 'ready') {
      ctx.fillStyle = '#15171f'
      ctx.font = '800 44px "Unbounded Variable", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(String(world.score), W / 2, 64)
    }
  }

  useKeys((key, event) => {
    if ((key !== ' ' && key !== 'ArrowUp' && key !== 'w') || event.target instanceof HTMLButtonElement) return
    event.preventDefault()
    if (!event.repeat) flap()
  })

  return (
    <div className="game">
      <Hud>
        <Stat label="Score" value={score} />
        <Stat label="Best" value={Math.max(best, score)} />
      </Hud>
      <Stage width={W} height={H} label="Flappy Box sky" handlers={{ onPointerDown: (event) => event.isPrimary && flap() }}
        onFrame={(ctx, dt) => {
          update(dt)
          draw(ctx)
        }}>
        {phase === 'ready' && <StageMessage title="Tap to flap">Slip through the gaps</StageMessage>}
      </Stage>
    </div>
  )
}
