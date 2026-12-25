import { shuffle, type Rng } from '../../lib/rng'

export interface Size {
  cols: number
  rows: number
  mines: number
}

export const SIZES: Record<string, Size> = {
  easy: { cols: 9, rows: 9, mines: 10 },
  medium: { cols: 12, rows: 15, mines: 30 },
  hard: { cols: 14, rows: 22, mines: 62 },
}

export function neighbours({ cols, rows }: Size, at: number): number[] {
  const row = Math.floor(at / cols)
  const col = at % cols
  const out: number[] = []
  for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
    for (let c = Math.max(0, col - 1); c <= Math.min(cols - 1, col + 1); c++) {
      if (r !== row || c !== col) out.push(r * cols + c)
    }
  }
  return out
}

/** Lays mines after the first tap, leaving that square and its neighbours clear. */
export function layMines(size: Size, first: number, rng: Rng): Set<number> {
  const safe = new Set([first, ...neighbours(size, first)])
  const squares = Array.from({ length: size.cols * size.rows }, (_, i) => i).filter((i) => !safe.has(i))
  return new Set(shuffle(rng, squares).slice(0, size.mines))
}

export const countMines = (size: Size, mines: ReadonlySet<number>, at: number) =>
  neighbours(size, at).filter((n) => mines.has(n)).length

/** Opens a square and floods outward from zeros. Flagged squares stay shut. */
export function open(size: Size, mines: ReadonlySet<number>, opened: ReadonlySet<number>, flags: ReadonlySet<number>, at: number): Set<number> {
  const out = new Set(opened)
  const queue = [at]
  while (queue.length) {
    const square = queue.pop()!
    if (out.has(square) || flags.has(square)) continue
    out.add(square)
    if (!mines.has(square) && countMines(size, mines, square) === 0) queue.push(...neighbours(size, square))
  }
  return out
}
