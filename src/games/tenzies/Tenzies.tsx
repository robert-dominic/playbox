import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { formatTime, formatValue } from '../../lib/format'
import { useKeys, useTimer } from '../../lib/hooks'
import { createRng, randomInt } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useBest, useGame, useOption } from '../../platform/context'
import { Button, Hud, OptionPicker, Stat, Status } from '../../ui/controls'

const DICE = 10
const BLITZ = 45_000

const PIPS: Record<number, number[]> = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }

interface Die {
  value: number
  held: boolean
  rolls: number
}

export default function Tenzies() {
  const { seed, finish } = useGame()
  const { value: mode } = useOption('mode', 'classic')
  const blitz = mode === 'blitz'
  const rng = useRef(createRng(seed + 1))
  const [dice, setDice] = useState<Die[]>(() => {
    const first = createRng(seed)
    return Array.from({ length: DICE }, () => ({ value: randomInt(first, 6) + 1, held: false, rolls: 0 }))
  })
  const [rolls, setRolls] = useState(0)
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready')
  const timer = useTimer(phase === 'playing')
  const best = useBest('time')
  const target = dice.find((die) => die.held)?.value

  const hold = (index: number) => {
    if (phase === 'over') return
    const die = dice[index]
    if (!die.held && target !== undefined && die.value !== target) {
      play('bad')
      return
    }
    play('tap')
    const next = dice.map((d, i) => (i === index ? { ...d, held: !d.held } : d))
    setDice(next)
    if (next.every((d) => d.held)) {
      const time = timer.read()
      setPhase('over')
      finish({
        outcome: 'win', headline: 'Tenzies!', detail: `All ${DICE} dice in ${rolls} rolls.`, perfect: rolls <= 10,
        scores: [{ board: 'time', value: time }, { board: 'rolls', value: rolls }],
      })
    } else setPhase('playing')
  }

  const roll = () => {
    if (phase === 'over') return
    play('place')
    setPhase('playing')
    setRolls(rolls + 1)
    setDice(dice.map((die) => (die.held ? die : { value: randomInt(rng.current, 6) + 1, held: false, rolls: die.rolls + 1 })))
  }

  useKeys((key, event) => {
    if (key !== ' ') return
    event.preventDefault()
    if (!event.repeat) roll()
  })

  const outOfTime = blitz && phase === 'playing' && timer.ms >= BLITZ
  useEffect(() => {
    if (!outOfTime) return
    setPhase('over')
    finish({ outcome: 'lose', headline: 'Time’s up', detail: `You were holding ${dice.filter((d) => d.held).length} of ${DICE}.` })
  }, [outOfTime, finish, dice])

  return (
    <div className="game">
      <div className="game__options">
        <OptionPicker name="mode" label="Mode" options={[{ value: 'classic', label: 'Classic' }, { value: 'blitz', label: 'Blitz' }]} fallback="classic" />
      </div>
      <Hud>
        <Stat label={blitz ? 'Time left' : 'Time'} value={formatTime(blitz ? BLITZ - timer.ms : timer.ms, true)} alert={blitz && timer.ms > BLITZ - 10_000} />
        <Stat label="Rolls" value={rolls} />
        <Stat label="Best" value={best === undefined ? 'None yet' : formatValue(best, 'time')} />
      </Hud>
      <div className="dice" role="group" aria-label="Dice">
        {dice.map((die, i) => (
          <button key={i} type="button" className={clsx('die', die.held && 'is-held', phase === 'over' && 'is-over')} aria-pressed={die.held}
            aria-label={`Die ${i + 1}: ${die.value}`} onClick={() => hold(i)}>
            <span key={die.rolls} className="die__face" style={{ '--i': i } as React.CSSProperties}>
              {Array.from({ length: 9 }, (_, spot) => <i key={spot} className={PIPS[die.value].includes(spot + 1) ? 'pip' : undefined} />)}
            </span>
          </button>
        ))}
      </div>
      <Status>{target === undefined ? 'Pick a number and hold it' : `Collecting ${target}s: ${dice.filter((d) => d.held).length} of ${DICE}`}</Status>
      <Button variant="accent" wide onClick={roll} disabled={phase === 'over'}>Roll</Button>
    </div>
  )
}
