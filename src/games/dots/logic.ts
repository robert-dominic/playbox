import { pick, type Rng } from '../../lib/rng'

export type Side = 0 | 1
export type Level = 'easy' | 'medium' | 'hard'
export type Drawn = Readonly<Record<string, Side>>

export interface Line {
  id: string
  row: number
  col: number
  down: boolean
}

export interface Layout {
  lines: readonly Line[]
  /** The four lines around each box, by index. */
  boxes: readonly (readonly number[])[]
  /** The one or two boxes beside each line. */
  beside: readonly (readonly number[])[]
}

const lineId = (row: number, col: number, down: boolean) => `${down ? 'v' : 'h'}${row}-${col}`

export function createLayout(size: number): Layout {
  const lines = [false, true].flatMap((down) =>
    Array.from({ length: size * (size + 1) }, (_, i) => {
      const width = down ? size + 1 : size
      const row = Math.floor(i / width)
      const col = i % width
      return { id: lineId(row, col, down), row, col, down }
    }),
  )
  const index = new Map(lines.map((line, i) => [line.id, i]))
  const boxes = Array.from({ length: size * size }, (_, box) => {
    const row = Math.floor(box / size)
    const col = box % size
    return [lineId(row, col, false), lineId(row + 1, col, false), lineId(row, col, true), lineId(row, col + 1, true)].map((id) => index.get(id)!)
  })
  return { lines, boxes, beside: lines.map((_, i) => boxes.flatMap((sides, box) => (sides.includes(i) ? [box] : []))) }
}

/** Boxes that `id` closes, given the lines already drawn. */
export const closedBy = ({ lines, boxes, beside }: Layout, drawn: Drawn, id: string) =>
  beside[lines.findIndex((line) => line.id === id)].filter((box) => boxes[box].every((i) => lines[i].id === id || lines[i].id in drawn))

/** Few enough open lines to play out every possible ending. */
const SOLVABLE = 16

/** Perfect play for the last few lines, including giving up boxes to keep control. */
function solve({ boxes, beside }: Layout, open: readonly number[]): number {
  const bit = new Map(open.map((line, i) => [line, 1 << i]))
  const needs = boxes.map((sides) => sides.reduce((mask, line) => mask | (bit.get(line) ?? 0), 0))
  const UNKNOWN = -128
  const known = new Int8Array(1 << open.length).fill(UNKNOWN)
  known[0] = 0
  /** Boxes gained minus boxes lost by the side to move, once line `i` is drawn. */
  const tryLine = (left: number, i: number): number => {
    const rest = left & ~(1 << i)
    const gained = beside[open[i]].filter((box) => !(needs[box] & rest)).length
    return gained ? gained + margin(rest) : -margin(rest)
  }
  const margin = (left: number): number => {
    if (known[left] === UNKNOWN) {
      let best = -Infinity
      for (let i = 0; i < open.length; i++) if (left & (1 << i)) best = Math.max(best, tryLine(left, i))
      known[left] = best
    }
    return known[left]
  }
  const all = known.length - 1
  const scores = open.map((_, i) => tryLine(all, i))
  return open[scores.indexOf(Math.max(...scores))]
}

export function chooseLine(layout: Layout, drawn: Drawn, level: Level, rng: Rng): string {
  const { lines, boxes, beside } = layout
  const isDrawn = lines.map((line) => line.id in drawn)
  const open = lines.flatMap((_, i) => (isDrawn[i] ? [] : [i]))
  const missing = (box: number, state: readonly boolean[]) => boxes[box].filter((i) => !state[i]).length
  const closing = (state: readonly boolean[]) => lines.findIndex((_, i) => !state[i] && beside[i].some((box) => missing(box, state) === 1))
  /** Boxes the other side could sweep up straight after line `i`. */
  const cost = (i: number) => {
    const state = [...isDrawn]
    state[i] = true
    let taken = 0
    for (let next = closing(state); next >= 0; next = closing(state)) {
      taken += beside[next].filter((box) => missing(box, state) === 1).length
      state[next] = true
    }
    return taken
  }
  const choose = (): number => {
    const scoring = open.filter((i) => beside[i].some((box) => missing(box, isDrawn) === 1))
    if (level === 'easy') return pick(rng, scoring.length && rng() < 0.6 ? scoring : open)
    if (level === 'hard' && open.length <= SOLVABLE) return solve(layout, open)
    if (scoring.length) return pick(rng, scoring)
    const safe = open.filter((i) => beside[i].every((box) => missing(box, isDrawn) !== 2))
    if (safe.length) return pick(rng, safe)
    if (level === 'medium') return pick(rng, open)
    const costs = open.map(cost)
    return open[costs.indexOf(Math.min(...costs))]
  }
  return lines[choose()].id
}
