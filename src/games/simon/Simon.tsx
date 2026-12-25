import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { useKeys, useTimeouts } from '../../lib/hooks'
import { medalFor } from '../../lib/medal'
import { createRng, randomInt } from '../../lib/rng'
import { play, playTone } from '../../lib/sound'
import { useBest, useGame } from '../../platform/context'
import { Button, Hud, Stat, Status } from '../../ui/controls'

const PADS = [
  { name: 'Green', tone: 392 },
  { name: 'Yellow', tone: 330 },
  { name: 'Red', tone: 262 },
  { name: 'Blue', tone: 196 },
]
const LONGEST = 100

export default function Simon() {
  const { seed, finish } = useGame()
  const best = useBest('level') ?? 0
  const [sequence] = useState(() => {
    const rng = createRng(seed)
    return Array.from({ length: LONGEST }, () => randomInt(rng, PADS.length))
  })
  const [level, setLevel] = useState(0)
  const [phase, setPhase] = useState<'ready' | 'watch' | 'repeat' | 'over'>('ready')
  const [step, setStep] = useState(0)
  const [lit, setLit] = useState<{ pad: number; id: number } | null>(null)
  const later = useTimeouts()

  const light = (pad: number, ms: number) => {
    const id = Math.random()
    setLit({ pad, id })
    playTone(PADS[pad].tone, ms / 1000)
    later(() => setLit((now) => (now?.id === id ? null : now)), ms)
  }

  useEffect(() => {
    if (phase !== 'watch') return
    const beat = Math.max(240, 620 - level * 28)
    const ids = sequence.slice(0, level).map((pad, i) => setTimeout(() => light(pad, beat * 0.62), 500 + i * beat))
    ids.push(setTimeout(() => setPhase('repeat'), 500 + level * beat))
    return () => ids.forEach(clearTimeout)
    // Playback belongs to the level and nothing else.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, level])

  const start = () => {
    setLevel(1)
    setStep(0)
    setPhase('watch')
  }

  const press = (pad: number) => {
    if (phase !== 'repeat') return
    light(pad, 220)
    if (pad !== sequence[step]) {
      play('bad')
      setPhase('over')
      const reached = level - 1
      const medal = medalFor(reached, [6, 10, 15])
      finish({
        outcome: medal ? 'win' : 'lose', headline: medal ? 'Sharp memory!' : 'Wrong pad', medal, detail: `It was ${PADS[sequence[step]].name.toLowerCase()}.`,
        perfect: medal === 'gold', scores: [{ board: 'level', value: reached }],
      })
      return
    }
    if (step + 1 < level) return setStep(step + 1)
    setStep(0)
    setLevel(level + 1)
    setPhase('watch')
  }

  useKeys((key) => {
    const pad = Number(key) - 1
    if (PADS[pad]) press(pad)
  })

  return (
    <div className="game">
      <Hud>
        <Stat label="Level" value={level} />
        <Stat label="Best" value={Math.max(best, level - 1)} />
      </Hud>
      <div className={clsx('simon', phase === 'repeat' && 'is-ready')}>
        {PADS.map((pad, i) => (
          <button key={pad.name} type="button" aria-label={pad.name} aria-disabled={phase !== 'repeat'} className={clsx('simon__pad', `simon__pad--${i}`, lit?.pad === i && 'is-lit')}
            onPointerDown={() => press(i)} onClick={(event) => event.detail === 0 && press(i)} />
        ))}
        <div className="simon__hub">{phase === 'ready' ? <Button variant="accent" onClick={start}>Start</Button> : <strong>{level}</strong>}</div>
      </div>
      <Status>{phase === 'ready' ? 'Ready when you are' : phase === 'watch' ? (lit ? `${PADS[lit.pad].name}` : 'Watch…') : phase === 'repeat' ? `Your turn: ${step + 1} of ${level}` : ''}</Status>
    </div>
  )
}
