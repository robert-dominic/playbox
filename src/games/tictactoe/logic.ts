import { pick, type Rng } from '../../lib/rng'

export type Mark = 'X' | 'O'
export type Board = readonly (Mark | null)[]
export type Level = 'easy' | 'medium' | 'unbeatable'

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]

export const other = (mark: Mark): Mark => (mark === 'X' ? 'O' : 'X')
export const place = (board: Board, at: number, mark: Mark): Board => board.map((cell, i) => (i === at ? mark : cell))
export const empties = (board: Board) => board.flatMap((cell, i) => (cell ? [] : [i]))

export function winningLine(board: Board): number[] | null {
  return LINES.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]) ?? null
}

const known = new Map<string, number>()

/** Score from `mark`'s view with `mark` to move. Quicker wins score higher. */
function negamax(board: Board, mark: Mark): number {
  const key = board.map((cell) => cell ?? '-').join('') + mark
  let score = known.get(key)
  if (score === undefined) {
    const open = empties(board)
    if (winningLine(board)) score = -1 - open.length
    else if (!open.length) score = 0
    else score = Math.max(...open.map((at) => -negamax(place(board, at, mark), other(mark))))
    known.set(key, score)
  }
  return score
}

export function bestMoves(board: Board, mark: Mark): number[] {
  const scored = empties(board).map((at) => ({ at, score: -negamax(place(board, at, mark), other(mark)) }))
  const top = Math.max(...scored.map((s) => s.score))
  return scored.filter((s) => s.score === top).map((s) => s.at)
}

export function chooseMove(board: Board, mark: Mark, level: Level, rng: Rng): number {
  const open = empties(board)
  if (level === 'unbeatable') return pick(rng, bestMoves(board, mark))
  if (level === 'medium') {
    const completes = (who: Mark) => open.find((at) => winningLine(place(board, at, who)))
    return completes(mark) ?? completes(other(mark)) ?? pick(rng, open)
  }
  return pick(rng, open)
}
