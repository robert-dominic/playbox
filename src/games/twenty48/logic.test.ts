import { describe, expect, it } from 'vitest'
import * as t48 from './logic'

describe('2048', () => {
  const row = (...values: number[]): t48.Tile[] => values.flatMap((value, col) => (value ? [{ id: col + 1, value, row: 0, col }] : []))
  const values = (tiles: t48.Tile[]) => t48.live(tiles).sort((a, b) => a.col - b.col).map((t) => [t.col, t.value])
  let id = 100
  const slide = (tiles: t48.Tile[], d: 'left' | 'right' | 'up' | 'down') => t48.slide(tiles, d, () => id++)
  it('merges each tile once per move, from the leading edge', () => {
    expect(values(slide(row(2, 2, 2, 2), 'left').tiles)).toEqual([[0, 4], [1, 4]])
    expect(values(slide(row(2, 2, 2, 0), 'right').tiles)).toEqual([[2, 2], [3, 4]])
    expect(slide(row(4, 4, 8, 0), 'left').gained).toBe(8)
  })
  it('knows when nothing moved', () => {
    expect(slide(row(2, 4, 8, 16), 'left').moved).toBe(false)
    const stuck = Array.from({ length: 16 }, (_, i) => ({ id: i, value: (i + Math.floor(i / 4)) % 2 ? 2 : 4, row: Math.floor(i / 4), col: i % 4 }))
    expect(t48.canMove(stuck)).toBe(false)
    expect(t48.canMove(stuck.slice(1))).toBe(true)
  })
})
