import { shuffle, type Rng } from '../../lib/rng'

export const CLUES: Record<string, number> = { easy: 40, medium: 32, hard: 27 }

const box = (i: number) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3)
export const sameUnit = (a: number, b: number) =>
  Math.floor(a / 9) === Math.floor(b / 9) || a % 9 === b % 9 || box(a) === box(b)

export const PEERS: readonly (readonly number[])[] = Array.from({ length: 81 }, (_, i) =>
  Array.from({ length: 81 }, (_, j) => j).filter((j) => j !== i && sameUnit(i, j)),
)

function candidates(grid: readonly number[], at: number): number[] {
  const used = new Set(PEERS[at].map((peer) => grid[peer]))
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !used.has(n))
}

/** Fills `grid` in place, always branching on the tightest square. Counts solutions up to `limit`. */
function solve(grid: number[], limit: number, order: (options: number[]) => number[], onSolved?: () => void): number {
  let tightest = -1
  let options: number[] = []
  for (let i = 0; i < 81; i++) {
    if (grid[i]) continue
    const found = candidates(grid, i)
    if (tightest < 0 || found.length < options.length) {
      tightest = i
      options = found
    }
    if (options.length < 2) break
  }
  if (tightest < 0) {
    onSolved?.()
    return 1
  }
  let count = 0
  for (const n of order(options)) {
    grid[tightest] = n
    count += solve(grid, limit - count, order, onSolved)
    if (count >= limit) break
  }
  grid[tightest] = 0
  return count
}

export const countSolutions = (grid: readonly number[], limit = 2) => solve([...grid], limit, (o) => o)

export function generate(clues: number, rng: Rng): { puzzle: number[]; solution: number[] } {
  const grid = Array<number>(81).fill(0)
  let solution: number[] = []
  solve(grid, 1, (options) => shuffle(rng, options), () => {
    solution = [...grid]
  })

  const puzzle = [...solution]
  let left = 81
  for (const at of shuffle(rng, puzzle.map((_, i) => i))) {
    if (left <= clues) break
    const value = puzzle[at]
    puzzle[at] = 0
    if (countSolutions(puzzle) === 1) left--
    else puzzle[at] = value
  }
  return { puzzle, solution }
}
