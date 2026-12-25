import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { useKeys } from '../../lib/hooks'
import { createRng } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useGame, useOpponent, useSession } from '../../platform/context'
import { LEVELS } from '../../platform/games'
import { OpponentPicker, Status, Versus } from '../../ui/controls'
import { Grid } from '../../ui/Grid'
import { chooseColumn, COLS, emptyBoard, landing, opponent, ROWS, winningLine, type Board, type Level, type Player } from './logic'

const COLORS: [string, string] = ['#ffd23f', '#ff5f57']

/** Both modes: against the computer, or two people on one device. */
export default function Connect4() {
  const { seed, finish } = useGame()
  const { computer, level } = useOpponent()
  const [round, setRound] = useSession(`round-${computer}`, 0)
  const [scores, setScores] = useSession<[number, number]>(`scores-${computer}`, [0, 0])
  const [opener] = useState<Player>(() => (round % 2 ? 2 : 1))
  const [board, setBoard] = useState<Board>(emptyBoard)
  const [last, setLast] = useState(-1)
  const [hover, setHover] = useState(-1)
  const rng = useRef(createRng(seed))
  const count = board.filter(Boolean).length
  const turn = count % 2 ? opponent(opener) : opener
  const line = winningLine(board)
  const over = line !== null || count === ROWS * COLS
  const thinking = computer && turn === 2 && !over
  const names: [string, string] = computer ? ['You', 'Computer'] : ['Player 1', 'Player 2']

  const drop = (col: number) => {
    const at = landing(board, col)
    if (over || at < 0) return
    const next = [...board]
    next[at] = turn
    setBoard(next)
    setLast(at)
    play('place')
    const won = winningLine(next) !== null
    if (!won && count + 1 < ROWS * COLS) return

    setRound(round + 1)
    if (!won) {
      finish({ outcome: 'draw', headline: 'It’s a draw', detail: 'The rack is full.', delay: 1000 })
      return
    }
    const side = turn - 1
    const moves = Math.ceil((count + 1) / 2)
    setScores(side ? [scores[0], scores[1] + 1] : [scores[0] + 1, scores[1]])
    if (!computer) finish({ outcome: 'done', headline: `${names[side]} wins!`, detail: `Four in a row after ${moves} discs.`, scores: [{ board: 'moves', value: moves, who: names[side] }], delay: 1200 })
    else if (side === 0) finish({ outcome: 'win', headline: 'You win!', detail: `Four in a row after ${moves} discs.`, perfect: moves <= 7, scores: [{ board: 'moves', value: moves, variant: level }], delay: 1200 })
    else finish({ outcome: 'lose', headline: 'Computer wins', detail: 'It connected four first.', delay: 1200 })
  }

  useEffect(() => {
    if (!thinking) return
    const id = setTimeout(() => drop(chooseColumn(board, 2, level as Level, rng.current)), 650)
    return () => clearTimeout(id)
    // `drop` only depends on the board, which is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thinking, board, level])

  useKeys((key) => {
    const col = Number(key) - 1
    if (!thinking && col >= 0 && col < COLS) drop(col)
  })

  return (
    <div className="game">
      <div className="game__options"><OpponentPicker levels={LEVELS} /></div>
      <Versus names={names} scores={scores} active={over ? null : turn === 1 ? 0 : 1} colors={COLORS} />
      <Grid label="Columns" cols={COLS} className="c4" style={{ '--turn': COLORS[turn - 1] } as React.CSSProperties}>
        {Array.from({ length: COLS }, (_, col) => {
          const cells = Array.from({ length: ROWS }, (_, row) => board[row * COLS + col])
          const target = landing(board, col)
          const contents = cells.flatMap((cell) => (cell ? [names[cell - 1]] : [])).join(', ') || 'empty'
          return (
            <button key={col} type="button" data-cell className="c4__col" aria-disabled={over || thinking || target < 0}
              aria-label={`Column ${col + 1}, from the top: ${contents}`} onClick={() => !thinking && drop(col)}
              onPointerEnter={(event) => event.pointerType === 'mouse' && setHover(col)} onPointerLeave={() => setHover(-1)}>
              {cells.map((cell, row) => {
                const at = row * COLS + col
                return (
                  <span key={row} className={clsx('c4__hole', hover === col && at === target && !over && !thinking && 'is-target')}>
                    {cell !== 0 && (
                      <i className={clsx('c4__disc', at === last && 'is-dropping', line?.includes(at) && 'is-line', line && !line.includes(at) && 'is-faded')}
                        style={{ '--disc': COLORS[cell - 1], '--row': row + 1 } as React.CSSProperties} />
                    )}
                  </span>
                )
              })}
            </button>
          )
        })}
      </Grid>
      <Status>{over ? '' : thinking ? 'Computer is thinking…' : computer ? 'Your move' : `${names[turn - 1]} to drop`}</Status>
    </div>
  )
}
