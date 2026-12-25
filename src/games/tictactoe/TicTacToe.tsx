import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { useTimer } from '../../lib/hooks'
import { createRng } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useGame, useOpponent, useSession } from '../../platform/context'
import { TICTACTOE_LEVELS } from '../../platform/games'
import { OpponentPicker, Status, Versus } from '../../ui/controls'
import { Grid } from '../../ui/Grid'
import { chooseMove, empties, other, place, winningLine, type Board, type Level, type Mark } from './logic'

const Glyph = ({ mark }: { mark: Mark }) => (
  <svg viewBox="0 0 40 40" className={`mark mark--${mark.toLowerCase()}`} aria-hidden="true">
    {mark === 'X' ? <path pathLength={1} d="M9 9l22 22M31 9L9 31" /> : <circle pathLength={1} cx="20" cy="20" r="12" />}
  </svg>
)

/** Both modes: against the computer, or two people on one device. */
export default function TicTacToe() {
  const { seed, finish } = useGame()
  const { computer, level } = useOpponent()
  const [round, setRound] = useSession(`round-${computer}`, 0)
  const [scores, setScores] = useSession<[number, number]>(`scores-${computer}`, [0, 0])
  // X belongs to player one throughout. Who opens alternates.
  const [opener] = useState<Mark>(() => (round % 2 ? 'O' : 'X'))
  const [board, setBoard] = useState<Board>(() => Array(9).fill(null))
  const rng = useRef(createRng(seed))
  const count = 9 - empties(board).length
  const turn = count % 2 ? other(opener) : opener
  const line = winningLine(board)
  const over = line !== null || count === 9
  const thinking = computer && turn === 'O' && !over
  const timer = useTimer(count > 0 && !over)
  const names: [string, string] = computer ? ['You', 'Computer'] : ['Player 1', 'Player 2']

  const put = (at: number) => {
    if (over || board[at]) return
    const next = place(board, at, turn)
    setBoard(next)
    play('place')
    const won = winningLine(next) !== null
    if (!won && empties(next).length) return

    setRound(round + 1)
    if (!won) {
      finish({ outcome: 'draw', headline: 'It’s a draw', detail: computer && level === 'unbeatable' ? 'Nobody beats this one. A draw is the best there is.' : 'Nobody blinked.', feats: computer && level === 'unbeatable' ? ['unbeaten'] : [] })
      return
    }
    const side = turn === 'X' ? 0 : 1
    setScores(side ? [scores[0], scores[1] + 1] : [scores[0] + 1, scores[1]])
    if (!computer) finish({ outcome: 'done', headline: `${names[side]} wins!`, scores: [{ board: 'time', value: timer.read(), who: names[side] }] })
    else if (side === 0) finish({ outcome: 'win', headline: 'You win!', detail: 'Three in a row.', perfect: count + 1 <= 6, scores: [{ board: 'time', value: timer.read(), variant: level }] })
    else finish({ outcome: 'lose', headline: 'Computer wins', detail: 'It found three in a row.' })
  }

  useEffect(() => {
    if (!thinking) return
    const id = setTimeout(() => put(chooseMove(board, 'O', level as Level, rng.current)), 480)
    return () => clearTimeout(id)
    // `put` only depends on the board, which is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thinking, board, level])

  return (
    <div className="game">
      <div className="game__options"><OpponentPicker levels={TICTACTOE_LEVELS} /></div>
      <Versus names={names} scores={scores} active={over ? null : turn === 'X' ? 0 : 1} colors={['var(--accent)', 'var(--ink)']} />
      <Grid label="Board" cols={3} className="ttt">
        {board.map((mark, at) => (
          <button key={at} type="button" data-cell className={clsx('ttt__cell', line?.includes(at) && 'is-line', line && !line.includes(at) && 'is-faded')}
            aria-disabled={Boolean(mark) || over || thinking} aria-label={`Row ${Math.floor(at / 3) + 1}, column ${(at % 3) + 1}: ${mark ?? 'empty'}`}
            onClick={() => !thinking && put(at)}>
            {mark && <Glyph mark={mark} />}
          </button>
        ))}
      </Grid>
      <Status>{over ? '' : thinking ? 'Computer is thinking…' : computer ? 'Your move' : `${names[turn === 'X' ? 0 : 1]} to move (${turn})`}</Status>
    </div>
  )
}
