import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { createRng } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useGame, useOpponent, useOption } from '../../platform/context'
import { LEVELS } from '../../platform/games'
import { OpponentPicker, OptionPicker, Status, Versus } from '../../ui/controls'
import { chooseLine, closedBy, createLayout, type Drawn, type Level, type Side } from './logic'

const COLORS: [string, string] = ['#2f6bff', '#ff5f57']
const GAP = 60
const PAD = 20

export default function Dots() {
  const { seed, finish } = useGame()
  const { computer, level } = useOpponent()
  const names: [string, string] = computer ? ['You', 'Computer'] : ['Player 1', 'Player 2']
  const { value: option } = useOption('size', '4')
  const size = Number(option)
  const [layout] = useState(() => createLayout(size))
  const [drawn, setDrawn] = useState<Drawn>({})
  const [boxes, setBoxes] = useState<Readonly<Record<number, Side>>>({})
  const [turn, setTurn] = useState<Side>(0)
  const [last, setLast] = useState('')
  const rng = useRef(createRng(seed))
  const owners = Object.values(boxes)
  const scores: [number, number] = [owners.filter((o) => o === 0).length, owners.filter((o) => o === 1).length]
  const over = owners.length === size * size
  const thinking = computer && turn === 1 && !over
  const extent = size * GAP + PAD * 2

  const drawLine = (id: string) => {
    if (id in drawn) return
    const closed = closedBy(layout, drawn, id)
    const gained = closed.length
    const claimed = { ...boxes, ...Object.fromEntries(closed.map((box) => [box, turn])) }
    setDrawn({ ...drawn, [id]: turn })
    setBoxes(claimed)
    setLast(id)
    play(gained ? 'good' : 'tap')
    if (!gained) return setTurn(turn ? 0 : 1)
    if (owners.length + gained < size * size) return

    const mine = Object.values(claimed).filter((o) => o === turn).length
    const theirs = size * size - mine
    if (mine === theirs) finish({ outcome: 'draw', headline: 'It’s a draw', detail: `${mine} boxes each.` })
    else {
      const winner = mine > theirs ? turn : turn ? 0 : 1
      const most = Math.max(mine, theirs)
      const detail = `${most} boxes to ${size * size - most}.`
      const scores = [{ board: 'boxes', value: most, variant: option, who: names[winner] }]
      if (!computer) finish({ outcome: 'done', headline: `${names[winner]} wins!`, detail, scores })
      else if (winner === 0) finish({ outcome: 'win', headline: 'You win!', detail, scores })
      else finish({ outcome: 'lose', headline: 'Computer wins', detail })
    }
  }

  useEffect(() => {
    if (!thinking) return
    const id = setTimeout(() => drawLine(chooseLine(layout, drawn, level as Level, rng.current)), 520)
    return () => clearTimeout(id)
    // `drawLine` only depends on the lines drawn, which are listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thinking, drawn, level])

  return (
    <div className="game">
      <div className="game__options">
        <OpponentPicker levels={LEVELS} />
        <OptionPicker name="size" label="Board size" options={[{ value: '3', label: '3 × 3' }, { value: '4', label: '4 × 4' }, { value: '5', label: '5 × 5' }]} fallback="4" />
      </div>
      <Versus names={names} scores={scores} active={over ? null : turn} colors={COLORS} />
      <svg className={clsx('dots', thinking && 'is-waiting')} viewBox={`0 0 ${extent} ${extent}`} role="group" aria-label="Dots and Boxes board" style={{ '--turn': COLORS[turn] } as React.CSSProperties}>
        {Object.entries(boxes).map(([key, owner]) => {
          const box = Number(key)
          const x = PAD + (box % size) * GAP
          const y = PAD + Math.floor(box / size) * GAP
          return (
            <g key={key} className="dots__box">
              <rect x={x + 4} y={y + 4} width={GAP - 8} height={GAP - 8} rx="8" fill={COLORS[owner]} />
              <text x={x + GAP / 2} y={y + GAP / 2} dy=".36em" textAnchor="middle">{owner + 1}</text>
            </g>
          )
        })}
        {layout.lines.map(({ id, row, col, down }) => {
          const x = PAD + col * GAP
          const y = PAD + row * GAP
          const owner = drawn[id]
          const isDrawn = owner !== undefined
          const [cx, cy] = down ? [x, y + GAP / 2] : [x + GAP / 2, y]
          return (
            <g key={id} role="button" tabIndex={isDrawn ? -1 : 0} aria-disabled={isDrawn || thinking}
              aria-label={`${down ? 'Vertical' : 'Horizontal'} line, row ${row + 1}, column ${col + 1}${isDrawn ? `, drawn by ${names[owner]}` : ''}`}
              className={clsx('dots__line', isDrawn && 'is-drawn', id === last && 'is-last')}
              onClick={() => !thinking && drawLine(id)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                if (!thinking) drawLine(id)
              }}>
              {/* A diamond gives each line the largest touch target that never overlaps its neighbours. */}
              <path className="dots__hit" d={`M${cx} ${cy - GAP / 2}L${cx + GAP / 2} ${cy}L${cx} ${cy + GAP / 2}L${cx - GAP / 2} ${cy}z`} />
              <line x1={x} y1={y} x2={down ? x : x + GAP} y2={down ? y + GAP : y} style={isDrawn ? { stroke: COLORS[owner] } : undefined} />
            </g>
          )
        })}
        {Array.from({ length: (size + 1) ** 2 }, (_, i) => (
          <circle key={i} cx={PAD + (i % (size + 1)) * GAP} cy={PAD + Math.floor(i / (size + 1)) * GAP} r="6.5" />
        ))}
      </svg>
      <Status>{over ? '' : thinking ? 'Computer is thinking…' : computer ? 'Your turn to draw a line' : `${names[turn]} to draw a line`}</Status>
    </div>
  )
}
