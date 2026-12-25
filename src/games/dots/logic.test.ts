import { describe, expect, it } from 'vitest'
import { createRng } from '../../lib/rng'
import { chooseLine, closedBy, createLayout, type Drawn, type Level, type Side } from './logic'

/** Plays a full game and returns each side's boxes. */
function playOut(size: number, levels: [Level, Level], seed: number): [number, number] {
  const layout = createLayout(size)
  const rng = createRng(seed)
  const drawn: Record<string, Side> = {}
  const boxes: [number, number] = [0, 0]
  let turn: Side = seed % 2 ? 1 : 0
  for (let i = 0; i < layout.lines.length; i++) {
    const id = chooseLine(layout, drawn as Drawn, levels[turn], rng)
    expect(drawn).not.toHaveProperty(id)
    const gained = closedBy(layout, drawn, id).length
    drawn[id] = turn
    boxes[turn] += gained
    if (!gained) turn = turn ? 0 : 1
  }
  return boxes
}

describe('dots and boxes', () => {
  it('closes one or two boxes with the last line', () => {
    const layout = createLayout(2)
    const all = Object.fromEntries(layout.lines.map((line) => [line.id, 0 as Side]))
    const without = (id: string) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id))
    expect(closedBy(layout, without('v0-1'), 'v0-1')).toEqual([0, 1])
    expect(closedBy(layout, without('h0-0'), 'h0-0')).toEqual([0])
    expect(closedBy(layout, {}, 'h0-0')).toEqual([])
  })
  it.each([3, 4, 5])('gets harder with each level on size %i', (size) => {
    const wins = (levels: [Level, Level]) => {
      let won = 0
      for (let seed = 0; seed < 20; seed++) {
        const [a, b] = playOut(size, levels, seed)
        expect(a + b).toBe(size * size)
        won += Number(a > b)
      }
      return won
    }
    expect(wins(['medium', 'easy'])).toBeGreaterThan(13)
    expect(wins(['hard', 'medium'])).toBeGreaterThan(12)
  }, 30_000)
})
