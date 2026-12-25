import clsx from 'clsx'
import { useState } from 'react'
import { formatTime } from '../../lib/format'
import { useTimeouts, useTimer } from '../../lib/hooks'
import { createRng, shuffle } from '../../lib/rng'
import { play } from '../../lib/sound'
import { Cover } from '../../platform/Cover'
import { useBest, useGame, useOption } from '../../platform/context'
import { getGame, LEVELS } from '../../platform/games'
import type { GameId } from '../../platform/types'
import { Hud, OptionPicker, Stat } from '../../ui/controls'
import { Grid } from '../../ui/Grid'

const FACES: readonly GameId[] = ['snake', 'connect4', 'aim', 'tenzies', 'simon', 'chess', 'minesweeper', 'flappy', 'hangman', 'battleship', 'tictactoe', 'quiz']
const RULES: Record<string, { pairs: number; cols: number; limit: number }> = {
  easy: { pairs: 6, cols: 4, limit: 14 },
  medium: { pairs: 8, cols: 4, limit: 22 },
  hard: { pairs: 12, cols: 4, limit: 36 },
}

export default function Memory() {
  const { seed, finish } = useGame()
  const { value: difficulty } = useOption('difficulty', 'easy')
  const { pairs, cols, limit } = RULES[difficulty]
  const [cards] = useState(() => {
    const rng = createRng(seed)
    const faces = shuffle(rng, FACES).slice(0, pairs)
    return shuffle(rng, [...faces, ...faces])
  })
  const [open, setOpen] = useState<number[]>([])
  const [matched, setMatched] = useState<ReadonlySet<GameId>>(new Set())
  const [moves, setMoves] = useState(0)
  const [started, setStarted] = useState(false)
  const later = useTimeouts()
  const best = useBest('moves', difficulty)
  const over = matched.size === pairs || (moves >= limit && open.length === 0)
  const timer = useTimer(started && !over)

  const flip = (at: number) => {
    if (over || open.length === 2 || open.includes(at) || matched.has(cards[at])) return
    setStarted(true)
    play('flip')
    if (!open.length) return setOpen([at])

    const pair = [open[0], at]
    const count = moves + 1
    const isMatch = cards[pair[0]] === cards[at]
    setOpen(pair)
    setMoves(count)
    later(() => {
      setOpen([])
      if (isMatch) {
        play('good')
        const next = new Set(matched).add(cards[at])
        setMatched(next)
        if (next.size === pairs) {
          finish({
            outcome: 'win', headline: 'All paired up!', detail: `${pairs} pairs in ${count} moves.`, perfect: count <= Math.ceil(pairs * 1.4), delay: 900,
            scores: [{ board: 'moves', value: count, variant: difficulty }, { board: 'time', value: timer.read(), variant: difficulty }],
          })
          return
        }
      }
      if (count >= limit) finish({ outcome: 'lose', headline: 'Out of moves', detail: `You found ${matched.size + Number(isMatch)} of ${pairs} pairs.` })
    }, isMatch ? 380 : 850)
  }

  return (
    <div className="game">
      <div className="game__options"><OptionPicker name="difficulty" label="Difficulty" options={LEVELS} fallback="easy" /></div>
      <Hud>
        <Stat label="Moves" value={`${moves} / ${limit}`} alert={limit - moves <= 3} />
        <Stat label="Time" value={formatTime(timer.ms)} />
        <Stat label="Best" value={best ?? 'None yet'} />
      </Hud>
      <Grid label="Cards" cols={cols} className="memory" style={{ '--rows': (pairs * 2) / cols } as React.CSSProperties}>
        {cards.map((face, at) => {
          const isMatched = matched.has(face)
          const up = isMatched || open.includes(at) || (over && matched.size < pairs)
          return (
            <button key={at} type="button" data-cell className={clsx('card', up && 'is-up', isMatched && 'is-matched')} aria-disabled={up}
              aria-label={`Card ${at + 1}: ${up ? getGame(face).title : 'face down'}`} onClick={() => flip(at)}>
              <span className="card__inner">
                <span className="card__back" />
                <span className="card__face"><Cover id={face} /></span>
              </span>
            </button>
          )
        })}
      </Grid>
    </div>
  )
}
