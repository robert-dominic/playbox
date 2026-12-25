import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { formatTime } from '../../lib/format'
import { createRng } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useGame, useOpponent, useOption } from '../../platform/context'
import { LEVELS } from '../../platform/games'
import type { GameResult } from '../../platform/types'
import { Button, OpponentPicker, OptionPicker, Segmented, Status } from '../../ui/controls'
import { Dialog } from '../../ui/Dialog'
import { Grid } from '../../ui/Grid'
import { chooseMove, type Level } from './ai'
import { applyMove, colorOf, ending, enemy, inCheck, kindOf, legalMoves, squareName, start, type Color, type Ending, type Kind, type Move, type Position } from './logic'
import { PieceIcon } from './PieceIcon'

const NAMES: Record<Color, string> = { w: 'White', b: 'Black' }
const PIECES: Record<Kind, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }
const CLOCKS = [{ value: '0', label: 'No clock' }, { value: '3+2', label: '3 min +2' }, { value: '5+0', label: '5 min' }, { value: '10+0', label: '10 min' }]
const COLORS = [{ value: 'w', label: 'Play white' }, { value: 'b', label: 'Play black' }]
const DRAWS: Record<Exclude<Ending, 'checkmate'>, string> = {
  stalemate: 'Stalemate: no legal moves.',
  repetition: 'The same position came up three times.',
  fifty: 'Fifty moves without a capture or pawn move.',
  material: 'Neither side has enough left to mate.',
}
const WORTH: Record<Kind, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const FULL_SET: Record<Kind, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 }

type Clocks = Readonly<Record<Color, number>>

const material = (position: Position, color: Color) => position.board.reduce((n, piece) => n + (piece && colorOf(piece) === color ? WORTH[kindOf(piece)] : 0), 0)

const captured = (position: Position, color: Color): Kind[] =>
  (['q', 'r', 'b', 'n', 'p'] as const).flatMap((kind) => {
    const left = position.board.filter((piece) => piece === `${color}${kind}`).length
    return Array<Kind>(Math.max(0, FULL_SET[kind] - left)).fill(kind)
  })

export default function Chess() {
  const { seed, finish } = useGame()
  const { computer, level } = useOpponent()
  const { value: playAs } = useOption('color', 'w')
  const { value: control } = useOption('clock', '0')
  const { minutes, increment } = { minutes: parseInt(control), increment: Number(control.split('+')[1] ?? 0) * 1000 }
  const [history, setHistory] = useState<readonly { position: Position; move: Move | null }[]>(() => [{ position: start(), move: null }])
  const [selected, setSelected] = useState<number | null>(null)
  const [promoting, setPromoting] = useState<readonly Move[] | null>(null)
  const [clocks, setClocks] = useState<Clocks>({ w: minutes * 60_000, b: minutes * 60_000 })
  const [turnBoard, setTurnBoard] = useState(false)
  const [over, setOver] = useState(false)
  const [asking, setAsking] = useState<'resign' | 'draw' | null>(null)
  const lastTick = useRef(0)
  const rng = useRef(createRng(seed))

  const { position, move: last } = history[history.length - 1]
  const { board, turn } = position
  const moves = selected === null ? [] : legalMoves(position, selected)
  const checked = inCheck(board, turn)
  const started = history.length > 1
  const ticking = minutes > 0 && started && !over
  /** The person's colour against the computer. Between friends it is whoever is to move. */
  const mine = computer ? (playAs as Color) : turn
  const thinking = computer && turn !== mine && !over
  const flipped = computer ? mine === 'b' : turnBoard && turn === 'b'
  /** Against the computer, undo goes back to the person's previous turn. */
  const undoTo = history.length - (computer && !thinking ? 3 : 2)
  const plies = history.length - 1
  /** Options stay open until the person moves, even if the computer opened the game. */
  const choosing = plies <= (computer && mine === 'b' ? 1 : 0) && !over

  const end = (result: GameResult) => {
    setOver(true)
    setSelected(null)
    setPromoting(null)
    setAsking(null)
    finish({ delay: 1100, ...result })
  }

  /** Ends the game for `winner`, worded for one player or two. */
  const endWon = (winner: Color, how: string, detail: string, extra?: Partial<GameResult>) => {
    if (!computer) end({ outcome: 'done', headline: `${NAMES[winner]} wins ${how}`, detail, ...extra })
    else if (winner === mine) end({ outcome: 'win', headline: `You win ${how}`, detail, ...extra })
    else end({ outcome: 'lose', headline: `Computer wins ${how}`, detail })
  }

  useEffect(() => {
    if (!ticking) return
    lastTick.current = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      const spent = now - lastTick.current
      lastTick.current = now
      setClocks((c) => ({ ...c, [turn]: Math.max(0, c[turn] - spent) }))
    }, 100)
    return () => clearInterval(id)
  }, [ticking, turn])

  const flagged = ticking && clocks[turn] === 0
  useEffect(() => {
    if (flagged) endWon(enemy(turn), 'on time', `${NAMES[turn]}’s clock ran out.`)
    // Runs once, when a flag falls.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flagged])

  const commit = (move: Move) => {
    const next = applyMove(position, move)
    setHistory([...history, { position: next, move }])
    setSelected(null)
    setPromoting(null)
    play(board[move.to] || move.passant !== undefined ? 'good' : 'place')
    if (minutes && started) setClocks((c) => ({ ...c, [turn]: c[turn] + increment }))
    const result = ending(next)
    if (!result) return
    if (result === 'checkmate') {
      const count = Math.ceil((plies + 1) / 2)
      endWon(turn, 'by checkmate', `Mate in ${count} moves.`, { feats: ['checkmate'], scores: [{ board: 'moves', value: count, variant: computer ? level : undefined, who: computer ? undefined : NAMES[turn] }] })
    } else end({ outcome: 'draw', headline: 'It’s a draw', detail: DRAWS[result] })
  }

  useEffect(() => {
    if (!thinking) return
    const id = setTimeout(() => commit(chooseMove(position, level as Level, rng.current)), 450)
    return () => clearTimeout(id)
    // `commit` only depends on the position, which is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thinking, position, level])

  const tap = (at: number) => {
    if (over || thinking) return
    const options = moves.filter((move) => move.to === at)
    if (options.length > 1) return setPromoting(options)
    if (options.length) return commit(options[0])
    const piece = board[at]
    if (piece && colorOf(piece) === turn && at !== selected) {
      play('tap')
      setSelected(at)
    } else setSelected(null)
  }

  const order = Array.from({ length: 64 }, (_, i) => (flipped ? 63 - i : i))

  const side = (color: Color) => {
    const lead = material(position, color) - material(position, enemy(color))
    return (
      <div className={clsx('seat', turn === color && !over && 'is-active')}>
        <span className="seat__name">
          {NAMES[color]}{computer && (color === mine ? ' (you)' : ' (computer)')}
          {!over && <small>{turn !== color ? 'Waiting' : thinking ? 'Thinking' : 'Your turn'}</small>}
        </span>
        <span className="seat__taken" role="img" aria-label={`Captured ${captured(position, enemy(color)).length} pieces`}>
          {captured(position, enemy(color)).map((kind, i) => <PieceIcon key={i} piece={`${enemy(color)}${kind}`} />)}
          {lead > 0 && <small>+{lead}</small>}
        </span>
        {minutes > 0 && <time className={clsx(clocks[color] < 20_000 && 'is-low')}>{formatTime(clocks[color], clocks[color] < 20_000)}</time>}
      </div>
    )
  }

  return (
    <div className="game">
      <div className="game__options">
        {choosing && <OpponentPicker levels={LEVELS} />}
        {choosing && computer && <OptionPicker name="color" label="Your colour" options={COLORS} fallback="w" />}
        {choosing && <OptionPicker name="clock" label="Clock" options={CLOCKS} fallback="0" />}
        {!computer && <Segmented label="Board direction" value={turnBoard ? 'turn' : 'fixed'} onChange={(value) => setTurnBoard(value === 'turn')} options={[{ value: 'fixed', label: 'Fixed board' }, { value: 'turn', label: 'Turn each move' }]} />}
      </div>
      {side(flipped ? 'w' : 'b')}
      <Grid label="Chess board" cols={8} className="chess">
        {order.map((at) => {
          const piece = board[at]
          const target = moves.some((move) => move.to === at)
          const isKing = piece === `${turn}k`
          return (
            <button key={at} type="button" data-cell onClick={() => tap(at)}
              aria-label={`${squareName(at)}: ${piece ? `${NAMES[colorOf(piece)].toLowerCase()} ${PIECES[kindOf(piece)]}` : 'empty'}${target ? ', can move here' : ''}`} aria-pressed={at === selected}
              className={clsx('chess__cell', (Math.floor(at / 8) + at) % 2 ? 'is-dark' : 'is-light', at === selected && 'is-selected', (at === last?.from || at === last?.to) && 'is-last', target && (piece ? 'is-capture' : 'is-target'), checked && isKing && 'is-check')}>
              {piece && <PieceIcon piece={piece} />}
            </button>
          )
        })}
      </Grid>
      {side(flipped ? 'b' : 'w')}
      <Status>{over ? '' : `${thinking ? 'Computer is thinking' : computer ? 'Your move' : `${NAMES[turn]} to move`}${checked ? '. Check!' : ''}`}</Status>
      <div className="game__row">
        {minutes === 0 && <Button icon="undo" disabled={undoTo < 0 || over} onClick={() => { setHistory(history.slice(0, undoTo + 1)); setSelected(null) }}>Undo</Button>}
        {!computer && <Button disabled={!started || over} onClick={() => setAsking('draw')}>Offer draw</Button>}
        <Button icon="flag" disabled={!started || over || thinking} onClick={() => setAsking('resign')}>Resign</Button>
      </div>
      {promoting && (
        <Dialog label="Choose a promotion" onClose={() => setPromoting(null)}>
          <h2>Promote to</h2>
          <div className="promote">
            {promoting.map((move) => (
              <button key={move.promotion} type="button" aria-label={PIECES[move.promotion!]} onClick={() => commit(move)}><PieceIcon piece={`${turn}${move.promotion!}`} /></button>
            ))}
          </div>
        </Dialog>
      )}
      {asking && (
        <Dialog label={asking === 'resign' ? 'Resign' : 'Draw offer'} onClose={() => setAsking(null)}>
          <h2>{asking === 'resign' ? `Resign as ${NAMES[turn]}?` : `${NAMES[enemy(turn)]}, accept a draw?`}</h2>
          <div className="result__actions">
            <Button variant="accent" onClick={() => (asking === 'resign' ? endWon(enemy(turn), 'by resignation', `${NAMES[turn]} resigned.`) : end({ outcome: 'draw', headline: 'It’s a draw', detail: 'Agreed by both players.' }))}>
              {asking === 'resign' ? 'Resign' : 'Accept draw'}
            </Button>
            <Button onClick={() => setAsking(null)} autoFocus>Keep playing</Button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
