import type { Direction } from '../../lib/hooks'
import { pick, type Rng } from '../../lib/rng'

export const SIZE = 4

export interface Tile {
  id: number
  value: number
  row: number
  col: number
  state?: 'new' | 'merged' | 'gone'
}

export interface Slide {
  tiles: Tile[]
  gained: number
  moved: boolean
}

export const live = (tiles: readonly Tile[]) => tiles.filter((tile) => tile.state !== 'gone')

export function spawn(tiles: readonly Tile[], id: number, rng: Rng): Tile[] {
  const taken = new Set(live(tiles).map((t) => t.row * SIZE + t.col))
  const open = Array.from({ length: SIZE * SIZE }, (_, i) => i).filter((i) => !taken.has(i))
  if (!open.length) return [...tiles]
  const at = pick(rng, open)
  return [...tiles, { id, value: rng() < 0.9 ? 2 : 4, row: Math.floor(at / SIZE), col: at % SIZE, state: 'new' }]
}

/**
 * Slides every tile. Merged pairs keep both originals for one turn, marked
 * `gone` and moved to the merge square, so they can be seen travelling there.
 */
export function slide(tiles: readonly Tile[], direction: Direction, nextId: () => number): Slide {
  const vertical = direction === 'up' || direction === 'down'
  const reverse = direction === 'down' || direction === 'right'
  const out: Tile[] = []
  let gained = 0
  let moved = false

  for (let lane = 0; lane < SIZE; lane++) {
    const inLane = live(tiles)
      .filter((t) => (vertical ? t.col : t.row) === lane)
      .sort((a, b) => (vertical ? a.row - b.row : a.col - b.col))
    if (reverse) inLane.reverse()

    let slot = 0
    for (let i = 0; i < inLane.length; i++, slot++) {
      const position = reverse ? SIZE - 1 - slot : slot
      const at = vertical ? { row: position, col: lane } : { row: lane, col: position }
      const tile = inLane[i]
      const partner = inLane[i + 1]
      if (tile.row !== at.row || tile.col !== at.col) moved = true
      if (partner?.value === tile.value) {
        moved = true
        gained += tile.value * 2
        out.push({ ...tile, ...at, state: 'gone' }, { ...partner, ...at, state: 'gone' })
        out.push({ id: nextId(), value: tile.value * 2, ...at, state: 'merged' })
        i++
      } else {
        out.push({ id: tile.id, value: tile.value, ...at })
      }
    }
  }
  return { tiles: out, gained, moved }
}

export const canMove = (tiles: readonly Tile[]) =>
  live(tiles).length < SIZE * SIZE || (['up', 'left'] as const).some((d) => slide(tiles, d, () => 0).moved)
