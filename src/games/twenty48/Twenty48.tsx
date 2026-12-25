import clsx from 'clsx'
import { useRef, useState } from 'react'
import { directionFromKey, useKeys, useSwipe, type Direction } from '../../lib/hooks'
import { createRng } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useBest, useGame } from '../../platform/context'
import { Button, Hud, Stat, Status } from '../../ui/controls'
import { canMove, live, SIZE, slide, spawn, type Tile } from './logic'

const GOAL = 2048
const COLORS: Record<number, string> = {
  2: '#fff3d6', 4: '#ffe39a', 8: '#ffcb2e', 16: '#ff9d2e', 32: '#ff7a45', 64: '#ff5f57', 128: '#ff6fae', 256: '#d977f0', 512: '#9a8bff', 1024: '#4aa8ff', 2048: '#35c46f',
}

export default function Twenty48() {
  const { seed, finish } = useGame()
  const [source] = useState(() => {
    let id = 0
    return { rng: createRng(seed), nextId: () => ++id }
  })
  const [tiles, setTiles] = useState<Tile[]>(() => {
    const rng = createRng(seed ^ 0x2048)
    return spawn(spawn([], -1, rng), -2, rng)
  })
  const [score, setScore] = useState(0)
  const [gain, setGain] = useState({ amount: 0, turn: 0 })
  const [over, setOver] = useState(false)
  const bestScore = useBest('score') ?? 0
  const top = Math.max(...live(tiles).map((tile) => tile.value))
  const reached = top >= GOAL
  // Presses can land faster than React renders, so moves work from the latest board.
  const latest = useRef({ tiles, score, over })

  const end = (finalScore: number, tile: number) => {
    latest.current.over = true
    setOver(true)
    finish({
      outcome: tile >= GOAL ? 'win' : 'lose', headline: tile >= GOAL ? `You made ${tile}!` : 'No moves left', detail: tile >= GOAL ? undefined : `Best tile this run: ${tile}.`,
      feats: tile >= GOAL ? ['tile-2048'] : [], perfect: tile >= GOAL * 2, scores: [{ board: 'score', value: finalScore }, { board: 'tile', value: tile }], delay: 900,
    })
  }

  const move = (direction: Direction) => {
    const now = latest.current
    if (now.over) return
    const result = slide(now.tiles, direction, source.nextId)
    if (!result.moved) return
    const next = spawn(result.tiles, source.nextId(), source.rng)
    const total = now.score + result.gained
    latest.current = { ...now, tiles: next, score: total }
    setTiles(next)
    setScore(total)
    if (result.gained) setGain((g) => ({ amount: result.gained, turn: g.turn + 1 }))
    play(result.gained ? 'pop' : 'tap')
    if (!canMove(next)) end(total, Math.max(...live(next).map((tile) => tile.value)))
  }

  useKeys((key, event) => {
    const direction = directionFromKey(key)
    if (!direction) return
    event.preventDefault()
    move(direction)
  })
  const swipe = useSwipe(move)

  const summary = Array.from({ length: SIZE }, (_, row) => Array.from({ length: SIZE }, (_, col) => live(tiles).find((t) => t.row === row && t.col === col)?.value ?? 'empty').join(' ')).join('; ')

  return (
    <div className="game">
      <Hud>
        <Stat label="Score" value={<span className="gain">{score.toLocaleString()}{gain.turn > 0 && <i key={gain.turn}>+{gain.amount}</i>}</span>} />
        <Stat label="Best" value={Math.max(bestScore, score).toLocaleString()} />
        <Stat label="Top tile" value={top} />
      </Hud>
      <div className="t48" role="img" aria-label={`Rows: ${summary}`} {...swipe}>
        {Array.from({ length: SIZE * SIZE }, (_, i) => <span key={i} className="t48__slot" />)}
        {/* A stable order keeps DOM nodes in place, so slides animate instead of jumping. */}
        {[...tiles].sort((a, b) => a.id - b.id).map((tile) => (
          <div key={tile.id} className={clsx('t48__tile', tile.state && `is-${tile.state}`)} style={{ transform: `translate(${tile.col * 100}%, ${tile.row * 100}%)` }}>
            <span style={{ background: COLORS[tile.value] ?? '#15171f', color: tile.value > GOAL ? '#fff' : '#15171f', fontSize: `calc(var(--cell) * ${tile.value < 100 ? 0.44 : tile.value < 1000 ? 0.36 : 0.28})` }}>{tile.value}</span>
          </div>
        ))}
      </div>
      <Status>{over ? '' : reached ? 'You made 2048! Bank the win, or keep going.' : 'Swipe or use the arrow keys'}</Status>
      {reached && !over && <Button variant="accent" icon="check" onClick={() => end(score, top)}>Bank the win</Button>}
    </div>
  )
}
