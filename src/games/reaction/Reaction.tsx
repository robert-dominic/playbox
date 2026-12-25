import { useEffect, useRef, useState } from 'react'
import { useKeys, useTimeouts } from '../../lib/hooks'
import { createRng } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useBest, useGame } from '../../platform/context'
import type { Medal } from '../../platform/types'
import { Hud, Stat } from '../../ui/controls'

const TRIES = 5

const RANKS: readonly { under: number; name: string; medal: Medal | null }[] = [
  { under: 200, name: 'Lightning', medal: 'gold' },
  { under: 250, name: 'Fighter pilot', medal: 'gold' },
  { under: 300, name: 'Goalkeeper', medal: 'silver' },
  { under: 350, name: 'Quick on the draw', medal: 'bronze' },
  { under: 450, name: 'Sunday driver', medal: null },
  { under: Infinity, name: 'Half asleep', medal: null },
]

type Phase = 'idle' | 'wait' | 'go' | 'early' | 'shown' | 'over'

const COPY: Record<Phase, [title: string, hint: string]> = {
  idle: ['Tap to start', 'Then wait for green'],
  wait: ['Wait for green…', 'Not yet'],
  go: ['Tap!', ''],
  early: ['Too soon', 'Tap to try that one again'],
  shown: ['', 'Tap for the next one'],
  over: ['', 'That’s all five'],
}

export default function Reaction() {
  const { seed, finish } = useGame()
  const [phase, setPhase] = useState<Phase>('idle')
  const [times, setTimes] = useState<readonly number[]>([])
  const best = useBest('average')
  const rng = useRef(createRng(seed))
  const wentGreen = useRef(0)
  const waiting = useRef(0)
  const later = useTimeouts()

  useEffect(() => {
    // Time from the frame that actually paints green, not from when it was requested.
    if (phase === 'go') requestAnimationFrame(() => (wentGreen.current = performance.now()))
  }, [phase])

  const arm = () => {
    const attempt = ++waiting.current
    setPhase('wait')
    later(() => {
      if (waiting.current !== attempt) return
      wentGreen.current = performance.now()
      setPhase('go')
    }, 1400 + rng.current() * 2600)
  }

  const tap = () => {
    if (phase === 'over') return
    if (phase === 'wait') {
      waiting.current++
      play('bad')
      setPhase('early')
      return
    }
    if (phase !== 'go') return arm()

    play('good')
    const next = [...times, performance.now() - wentGreen.current]
    setTimes(next)
    if (next.length < TRIES) return setPhase('shown')
    setPhase('over')
    const average = next.reduce((a, b) => a + b, 0) / TRIES
    const rank = RANKS.find((r) => average < r.under)!
    finish({
      outcome: rank.medal ? 'win' : 'lose', headline: rank.name, medal: rank.medal, detail: rank.medal ? undefined : 'Average under 350 ms to earn a medal.',
      perfect: next.every((t) => t < 250), feats: average < 250 ? ['quick-draw'] : [],
      scores: [{ board: 'average', value: average }, { board: 'single', value: Math.min(...next) }],
    })
  }

  useKeys((key, event) => {
    if ((key !== ' ' && key !== 'Enter') || event.repeat) return
    if (event.target instanceof HTMLElement && event.target.closest('button, a')) return
    event.preventDefault()
    tap()
  })

  const last = times.at(-1)
  const [title, hint] = COPY[phase]
  return (
    <div className="game">
      <Hud>
        <Stat label="Try" value={`${Math.min(times.length + 1, TRIES)} / ${TRIES}`} />
        <Stat label="Average" value={times.length ? `${Math.round(times.reduce((a, b) => a + b, 0) / times.length)} ms` : 'None yet'} />
        <Stat label="Best" value={best === undefined ? 'None yet' : `${Math.round(best)} ms`} />
      </Hud>
      <button type="button" className={`reaction is-${phase}`} aria-live="assertive"
        onPointerDown={(event) => event.isPrimary && tap()}
        onClick={(event) => event.detail === 0 && tap()}>
        <strong>{title || `${Math.round(last ?? 0)} ms`}</strong>
        <span>{hint}</span>
      </button>
      <ol className="tries" aria-label="Your times">
        {Array.from({ length: TRIES }, (_, i) => <li key={i} className={times[i] ? 'is-done' : ''}>{times[i] ? Math.round(times[i]) : ''}</li>)}
      </ol>
    </div>
  )
}
