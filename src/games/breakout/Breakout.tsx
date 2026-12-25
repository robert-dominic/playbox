import { useRef, useState } from 'react'
import { useKeyRelease, useKeys } from '../../lib/hooks'
import { medalFor } from '../../lib/medal'
import { createRng } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useBest, useGame } from '../../platform/context'
import { Button, Hud, Stat } from '../../ui/controls'
import { Stage, StageMessage } from '../../ui/Stage'

const W = 360
const H = 440
const BRICK = { w: 40, h: 17, gap: 4, top: 46, left: 6 }
const PADDLE = { y: H - 34, h: 12, normal: 72, wide: 112 }
const RADIUS = 7
const WIDE_SECONDS = 12
const LIVES = 3
const COLORS = ['', '#ffd23f', '#ff9d2e', '#ff5f57']

/** Each digit is how many hits that brick takes. */
const LEVELS = [
  ['11111111', '11111111', '11111111'],
  ['10111101', '12222221', '11111111', '01100110'],
  ['21212121', '12121212', '21212121', '12121212'],
  ['33000033', '23222232', '12333321', '01222210', '00111100'],
]

interface Brick {
  x: number
  y: number
  hits: number
}

type Phase = 'ready' | 'playing' | 'paused' | 'over'

const layout = (level: number): Brick[] =>
  LEVELS[level].flatMap((row, r) =>
    [...row].flatMap((digit, c) => (digit === '0' ? [] : [{ x: BRICK.left + c * (BRICK.w + BRICK.gap), y: BRICK.top + r * (BRICK.h + BRICK.gap), hits: Number(digit) }])),
  )

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))

export default function Breakout() {
  const { seed, finish } = useGame()
  const best = useBest('score') ?? 0
  const [hud, setHud] = useState({ score: 0, lives: LIVES, level: 1 })
  const [phase, setPhase] = useState<Phase>('ready')
  const phaseRef = useRef(phase)
  const [world] = useState(() => ({
    rng: createRng(seed),
    bricks: layout(0),
    ball: { x: W / 2, y: PADDLE.y - RADIUS, vx: 0, vy: 0 },
    paddle: W / 2,
    wide: 0,
    capsules: [] as { x: number; y: number }[],
    sparks: [] as { x: number; y: number; vx: number; vy: number; life: number; color: string }[],
    keys: { left: false, right: false },
    score: 0,
    lives: LIVES,
    level: 0,
  }))

  const enter = (next: Phase) => {
    phaseRef.current = next
    setPhase(next)
  }
  const sync = () => setHud({ score: world.score, lives: world.lives, level: world.level + 1 })
  const speed = () => 265 + world.level * 25
  const paddleWidth = () => (world.wide > 0 ? PADDLE.wide : PADDLE.normal)

  const launch = () => {
    if (phaseRef.current === 'paused') return enter('playing')
    if (phaseRef.current !== 'ready') return
    const angle = -Math.PI / 2 + (world.rng() - 0.5) * 0.7
    world.ball.vx = Math.cos(angle) * speed()
    world.ball.vy = Math.sin(angle) * speed()
    enter('playing')
  }

  const end = (cleared: boolean) => {
    enter('over')
    const medal = cleared ? 'gold' : medalFor(world.score, [600, 1200, Infinity])
    finish({
      outcome: cleared ? 'win' : 'lose', headline: cleared ? 'Every brick, broken!' : 'Out of lives', medal, perfect: cleared && world.lives === LIVES,
      detail: cleared ? `${world.lives} ${world.lives === 1 ? 'life' : 'lives'} to spare.` : `You reached level ${world.level + 1} of ${LEVELS.length}.`, scores: [{ board: 'score', value: world.score }],
    })
  }

  const hitBrick = (brick: Brick) => {
    brick.hits--
    world.score += 10
    play('pop')
    for (let i = 0; i < 6; i++) {
      world.sparks.push({ x: brick.x + BRICK.w / 2, y: brick.y + BRICK.h / 2, vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220, life: 0.45, color: COLORS[brick.hits + 1] })
    }
    if (!brick.hits) {
      world.bricks = world.bricks.filter((b) => b !== brick)
      if (world.rng() < 0.1) world.capsules.push({ x: brick.x + BRICK.w / 2, y: brick.y })
    }
    if (!world.bricks.length) {
      world.score += 100 + world.lives * 50
      world.capsules = []
      if (world.level === LEVELS.length - 1) end(true)
      else {
        world.level++
        world.bricks = layout(world.level)
        play('win')
        enter('ready')
      }
    }
    sync()
  }

  const moveBall = (dt: number) => {
    const { ball } = world
    ball.x += ball.vx * dt
    ball.y += ball.vy * dt
    if (ball.x < RADIUS || ball.x > W - RADIUS) {
      ball.x = clamp(ball.x, RADIUS, W - RADIUS)
      ball.vx = -ball.vx
      play('tap')
    }
    if (ball.y < RADIUS) {
      ball.y = RADIUS
      ball.vy = Math.abs(ball.vy)
      play('tap')
    }
    const half = paddleWidth() / 2
    if (ball.vy > 0 && ball.y + RADIUS >= PADDLE.y && ball.y < PADDLE.y + PADDLE.h && Math.abs(ball.x - world.paddle) <= half + RADIUS) {
      const angle = -Math.PI / 2 + clamp((ball.x - world.paddle) / half, -1, 1) * 1.05
      ball.vx = Math.cos(angle) * speed()
      ball.vy = Math.sin(angle) * speed()
      ball.y = PADDLE.y - RADIUS
      play('place')
    }
    for (const brick of world.bricks) {
      const dx = ball.x - clamp(ball.x, brick.x, brick.x + BRICK.w)
      const dy = ball.y - clamp(ball.y, brick.y, brick.y + BRICK.h)
      if (dx * dx + dy * dy > RADIUS * RADIUS) continue
      // Bounce off whichever face the ball has sunk into least.
      const depthX = BRICK.w / 2 + RADIUS - Math.abs(ball.x - (brick.x + BRICK.w / 2))
      const depthY = BRICK.h / 2 + RADIUS - Math.abs(ball.y - (brick.y + BRICK.h / 2))
      if (depthX < depthY) ball.vx = Math.abs(ball.vx) * Math.sign(ball.x - (brick.x + BRICK.w / 2))
      else ball.vy = Math.abs(ball.vy) * Math.sign(ball.y - (brick.y + BRICK.h / 2))
      hitBrick(brick)
      return
    }
    if (ball.y > H + RADIUS * 2) {
      world.lives--
      world.wide = 0
      world.capsules = []
      play('boom')
      sync()
      if (world.lives) enter('ready')
      else end(false)
    }
  }

  const onFrame = (ctx: CanvasRenderingContext2D, dt: number) => {
    if (phaseRef.current === 'ready' || phaseRef.current === 'playing') {
      world.paddle += (Number(world.keys.right) - Number(world.keys.left)) * 430 * dt
      world.paddle = clamp(world.paddle, paddleWidth() / 2, W - paddleWidth() / 2)
    }
    if (phaseRef.current === 'ready') Object.assign(world.ball, { x: world.paddle, y: PADDLE.y - RADIUS })
    if (phaseRef.current === 'playing') {
      world.wide = Math.max(0, world.wide - dt)
      // Small steps keep a fast ball from skipping over a brick.
      for (let i = 0; i < 4 && phaseRef.current === 'playing'; i++) moveBall(dt / 4)
      world.capsules = world.capsules.filter((capsule) => {
        capsule.y += 110 * dt
        if (capsule.y > PADDLE.y - 6 && capsule.y < PADDLE.y + 16 && Math.abs(capsule.x - world.paddle) < paddleWidth() / 2 + 10) {
          world.wide = WIDE_SECONDS
          play('good')
          return false
        }
        return capsule.y < H
      })
    }
    world.sparks = world.sparks.filter((spark) => {
      spark.x += spark.vx * dt
      spark.y += spark.vy * dt
      spark.life -= dt
      return spark.life > 0
    })
    draw(ctx)
  }

  const block = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }

  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#152433'
    ctx.fillRect(0, 0, W, H)
    for (const brick of world.bricks) {
      block(ctx, brick.x, brick.y + 3, BRICK.w, BRICK.h, 4, 'rgba(0,0,0,.35)')
      block(ctx, brick.x, brick.y, BRICK.w, BRICK.h, 4, COLORS[brick.hits])
    }
    for (const capsule of world.capsules) {
      block(ctx, capsule.x - 14, capsule.y - 6, 28, 12, 6, '#35c46f')
      ctx.fillStyle = '#152433'
      ctx.fillRect(capsule.x - 7, capsule.y - 1.5, 14, 3)
    }
    for (const spark of world.sparks) {
      ctx.globalAlpha = spark.life / 0.45
      ctx.fillStyle = spark.color
      ctx.fillRect(spark.x - 2.5, spark.y - 2.5, 5, 5)
    }
    ctx.globalAlpha = 1
    const width = paddleWidth()
    block(ctx, world.paddle - width / 2, PADDLE.y, width, PADDLE.h, 6, world.wide > 0 ? '#35c46f' : '#1cb9dd')
    ctx.fillStyle = '#fffaf0'
    ctx.beginPath()
    ctx.arc(world.ball.x, world.ball.y, RADIUS, 0, Math.PI * 2)
    ctx.fill()
  }

  useKeys((key, event) => {
    if (key === 'ArrowLeft' || key === 'a') world.keys.left = true
    else if (key === 'ArrowRight' || key === 'd') world.keys.right = true
    else if (key === 'p') enter(phaseRef.current === 'playing' ? 'paused' : phaseRef.current === 'paused' ? 'playing' : phaseRef.current)
    else if (key === ' ' && !(event.target instanceof HTMLButtonElement)) launch()
    else return
    event.preventDefault()
  })
  useKeyRelease((key) => {
    if (key === 'ArrowLeft' || key === 'a') world.keys.left = false
    if (key === 'ArrowRight' || key === 'd') world.keys.right = false
  })

  const follow = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    if (phaseRef.current !== 'paused') world.paddle = ((event.clientX - box.left) / box.width) * W
  }

  return (
    <div className="game">
      <Hud>
        <Stat label="Score" value={hud.score} />
        <Stat label="Lives" value={hud.lives} alert={hud.lives === 1} />
        <Stat label="Level" value={`${hud.level} / ${LEVELS.length}`} />
        <Stat label="Best" value={Math.max(best, hud.score)} />
      </Hud>
      <Stage width={W} height={H} label="Brick Breaker board" onFrame={onFrame} onHidden={() => phaseRef.current === 'playing' && enter('paused')}
        handlers={{
          onPointerDown: (event) => {
            if (event.pointerType !== 'mouse') event.currentTarget.setPointerCapture(event.pointerId)
            follow(event)
          },
          onPointerMove: follow,
          onPointerUp: launch,
        }}>
        {phase === 'ready' && <StageMessage title={`Level ${hud.level}`}>Drag to aim, let go to launch</StageMessage>}
        {phase === 'paused' && <StageMessage title="Paused">Tap to carry on</StageMessage>}
      </Stage>
      <Button icon={phase === 'playing' ? 'pause' : 'play'} disabled={phase === 'over'} onClick={() => (phase === 'playing' ? enter('paused') : launch())}>{phase === 'playing' ? 'Pause' : 'Play'}</Button>
    </div>
  )
}
