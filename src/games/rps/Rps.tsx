import clsx from 'clsx'
import { useRef, useState } from 'react'
import { useKeys, useTimeouts } from '../../lib/hooks'
import { createRng, pick } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useGame } from '../../platform/context'
import { OpponentPicker, Status, Versus } from '../../ui/controls'
import { HandIcon } from './HandIcon'
import { describe, HANDS, winner, type Hand } from './logic'

const TARGET = 5
const SUSPENSE = 650

export default function Rps() {
  const { seed, finish } = useGame()
  const rng = useRef(createRng(seed))
  const [scores, setScores] = useState<[number, number]>([0, 0])
  const [hands, setHands] = useState<[Hand, Hand] | null>(null)
  const [revealed, setRevealed] = useState(true)
  const later = useTimeouts()
  const over = Math.max(...scores) >= TARGET
  const result = hands && revealed ? winner(...hands) : null

  const throwHand = (mine: Hand) => {
    if (!revealed || over) return
    const theirs = pick(rng.current, HANDS)
    setHands([mine, theirs])
    setRevealed(false)
    play('tap')
    later(() => {
      setRevealed(true)
      const won = winner(mine, theirs)
      play(won === 0 ? 'good' : won === 1 ? 'bad' : 'flip')
      if (won === null) return
      const next: [number, number] = won ? [scores[0], scores[1] + 1] : [scores[0] + 1, scores[1]]
      setScores(next)
      if (Math.max(...next) < TARGET) return
      finish(
        won === 0
          ? { outcome: 'win', headline: 'Match won!', detail: `${next[0]} to ${next[1]}.`, perfect: next[1] === 0, scores: [{ board: 'margin', value: next[0] - next[1], variant: 'computer' }], delay: 1000 }
          : { outcome: 'lose', headline: 'Match lost', detail: `${next[0]} to ${next[1]}.`, delay: 1000 },
      )
    }, SUSPENSE)
  }

  useKeys((key) => {
    const hand = HANDS.find((h) => h[0] === key)
    if (hand) throwHand(hand)
  })

  return (
    <div className="game">
      <div className="game__options"><OpponentPicker /></div>
      <Versus names={['You', 'Computer']} scores={scores} active={null} colors={['var(--accent)', 'var(--ink)']} />
      <div className={clsx('arena', hands && !revealed && 'is-shaking')}>
        {[0, 1].map((side) => (
          <div key={side} className={clsx('arena__hand', result === side && 'is-winner', result !== null && result !== side && 'is-loser')}>
            <HandIcon hand={hands && revealed ? hands[side] : hands ? 'rock' : null} />
          </div>
        ))}
      </div>
      <Status>{!hands ? 'Pick your throw. First to five.' : !revealed ? 'Rock, paper, scissors…' : `${describe(...hands)}. ${result === null ? 'Throw again.' : result === 0 ? 'Your point!' : 'Their point.'}`}</Status>
      <div className="throws">
        {HANDS.map((hand) => (
          <button key={hand} type="button" className="throw" disabled={!revealed || over} onClick={() => throwHand(hand)}>
            <HandIcon hand={hand} />
            {hand}
          </button>
        ))}
      </div>
    </div>
  )
}
