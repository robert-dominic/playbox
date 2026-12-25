import { useEffect, useRef, useState } from 'react'
import { formatTime } from '../../lib/format'
import { useTimer } from '../../lib/hooks'
import { medalFor } from '../../lib/medal'
import { createRng } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useBest, useGame, useOption } from '../../platform/context'
import { Hud, OptionPicker, Stat } from '../../ui/controls'

const LENGTH = 30_000

interface Target {
  id: number
  x: number
  y: number
}

interface Mark extends Target {
  hit: boolean
}

export default function Aim() {
  const { seed, finish } = useGame()
  const { value: size } = useOption('size', 'normal')
  const best = useBest('score', size) ?? 0
  const rng = useRef(createRng(seed))
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready')
  const [target, setTarget] = useState<Target>({ id: 0, x: 50, y: 50 })
  const [mark, setMark] = useState<Mark | null>(null)
  const [hits, setHits] = useState(0)
  const [misses, setMisses] = useState(0)
  const timer = useTimer(phase === 'playing')
  const score = Math.max(0, hits - misses)
  const accuracy = hits + misses ? Math.round((hits / (hits + misses)) * 100) : 100

  const hit = () => {
    if (phase === 'over') return
    setPhase('playing')
    play('pop')
    if (phase === 'playing') setHits(hits + 1)
    setMark({ ...target, hit: true })
    // Keep a minimum distance so the next target always asks for a real move.
    let next = target
    while (Math.hypot(next.x - target.x, next.y - target.y) < 22) next = { id: target.id + 1, x: 10 + rng.current() * 80, y: 10 + rng.current() * 80 }
    setTarget(next)
  }

  const miss = (event: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'playing') return
    const box = event.currentTarget.getBoundingClientRect()
    setMisses(misses + 1)
    setMark({ id: -misses - 1, x: ((event.clientX - box.left) / box.width) * 100, y: ((event.clientY - box.top) / box.height) * 100, hit: false })
    play('bad')
  }

  const timeUp = phase === 'playing' && timer.ms >= LENGTH
  useEffect(() => {
    if (!timeUp) return
    setPhase('over')
    const medal = medalFor(score, [20, 32, 45])
    finish({
      outcome: medal ? 'win' : 'lose', headline: medal ? 'Good shooting!' : 'Time’s up', medal, detail: `${hits} hits at ${accuracy}% accuracy.`, perfect: medal !== null && misses === 0,
      scores: [{ board: 'score', value: score, variant: size }], delay: 400,
    })
  }, [timeUp, finish, score, hits, misses, accuracy, size])

  return (
    <div className="game">
      <div className="game__options">
        <OptionPicker name="size" label="Target size" options={[{ value: 'normal', label: 'Normal' }, { value: 'tiny', label: 'Tiny' }]} fallback="normal" />
      </div>
      <Hud>
        <Stat label="Time left" value={formatTime(LENGTH - timer.ms, true)} alert={timer.ms > LENGTH - 5000} />
        <Stat label="Score" value={score} />
        <Stat label="Accuracy" value={`${accuracy}%`} />
        <Stat label="Best" value={Math.max(best, score)} />
      </Hud>
      <div className="range" onPointerDown={miss}>
        {phase === 'ready' && <p className="range__hint">Hit the target to start the clock</p>}
        {mark && <i key={mark.id} className={mark.hit ? 'range__mark is-hit' : 'range__mark'} style={{ left: `${mark.x}%`, top: `${mark.y}%` }}>{mark.hit ? '+1' : '−1'}</i>}
        {phase !== 'over' && (
          <button key={target.id} type="button" className={`target target--${size}`} style={{ left: `${target.x}%`, top: `${target.y}%` }} aria-label="Target"
            onPointerDown={(event) => {
              event.stopPropagation()
              hit()
            }}
            onClick={(event) => event.detail === 0 && hit()} />
        )}
      </div>
    </div>
  )
}
