import clsx from 'clsx'
import { useState } from 'react'
import { useKeys } from '../../lib/hooks'
import { play } from '../../lib/sound'
import { useGame, useOpponent } from '../../platform/context'
import { Button, OpponentPicker, Status, Versus } from '../../ui/controls'
import { HandIcon } from './HandIcon'
import { describe, HANDS, winner, type Hand } from './logic'
import Rps from './Rps'

const TARGET = 3
const NAMES: [string, string] = ['Player 1', 'Player 2']
const COLORS: [string, string] = ['#2f6bff', '#ff5f57']
/** Rock, paper and scissors for each side, far enough apart to share a keyboard. */
const KEYS = ['asd', 'jkl']

type Picks = readonly [Hand | null, Hand | null]

/** Both sides stay on screen and pick in either order, so there is nothing to pass back and forth. */
function SharedScreen() {
  const { finish } = useGame()
  const [picks, setPicks] = useState<Picks>([null, null])
  const [scores, setScores] = useState<[number, number]>([0, 0])
  const [first, second] = picks
  const revealed = first !== null && second !== null
  const result = revealed ? winner(first, second) : null
  const over = Math.max(...scores) >= TARGET

  const choose = (side: number, hand: Hand) => {
    if (picks[side]) return
    const next: Picks = side ? [first, hand] : [hand, second]
    setPicks(next)
    const [a, b] = next
    if (!a || !b) return play('tap')
    const won = winner(a, b)
    play(won === null ? 'flip' : 'good')
    if (won === null) return
    const points: [number, number] = won ? [scores[0], scores[1] + 1] : [scores[0] + 1, scores[1]]
    setScores(points)
    if (points[won] < TARGET) return
    finish({ outcome: 'done', headline: `${NAMES[won]} wins!`, detail: `${points[0]} to ${points[1]}.`, scores: [{ board: 'margin', value: Math.abs(points[0] - points[1]), who: NAMES[won] }], delay: 1600 })
  }

  useKeys((key) => {
    const side = KEYS.findIndex((keys) => keys.includes(key))
    if (side >= 0) choose(side, HANDS[KEYS[side].indexOf(key)])
  })

  const waitingFor = first ? NAMES[1] : second ? NAMES[0] : null

  return (
    <div className="game">
      <div className="game__options"><OpponentPicker /></div>
      <Versus names={NAMES} scores={scores} active={null} colors={COLORS} />
      <div className="duel">
        {picks.map((hand, side) => (
          <section key={side} aria-label={NAMES[side]} style={{ '--side': COLORS[side] } as React.CSSProperties}
            className={clsx('duel__side', result === side && 'is-winner', result !== null && result !== side && 'is-loser')}>
            <h2>{NAMES[side]}</h2>
            {revealed ? (
              <div className="duel__hand"><HandIcon hand={hand} /></div>
            ) : hand ? (
              <p className="duel__locked">Locked in</p>
            ) : (
              <div className="throws">
                {HANDS.map((option, i) => (
                  <button key={option} type="button" className="throw" aria-label={`${NAMES[side]}: ${option}`} onClick={() => choose(side, option)}>
                    <HandIcon hand={option} />
                    <span>{option}<kbd>{KEYS[side][i]}</kbd></span>
                  </button>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
      <Status>
        {revealed ? `${describe(first, second)}. ${result === null ? 'No point.' : `Point to ${NAMES[result]}.`}`
          : waitingFor ? `Waiting for ${waitingFor}` : 'Both players pick a hand. No peeking!'}
      </Status>
      {revealed && !over && <Button variant="accent" autoFocus onClick={() => setPicks([null, null])}>Next throw</Button>}
    </div>
  )
}

export default function RpsDuo() {
  return useOpponent().computer ? <Rps /> : <SharedScreen />
}
