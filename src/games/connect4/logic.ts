import { pick, type Rng } from '../../lib/rng'

export const COLS = 7
export const ROWS = 6
export type Player = 1 | 2
export type Cell = 0 | Player
export type Board = Cell[]
export type Level = 'easy' | 'medium' | 'hard'

const DEPTH: Record<Level, number> = { easy: 1, medium: 3, hard: 7 }
const CENTRE_FIRST = [3, 2, 4, 1, 5, 0, 6]

const LINES: number[][] = []
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const endRow = r + dr * 3
      const endCol = c + dc * 3
      if (endRow < ROWS && endCol >= 0 && endCol < COLS) LINES.push([0, 1, 2, 3].map((i) => (r + dr * i) * COLS + c + dc * i))
    }
  }
}

/** Lines through each square, so a move only checks what it could have completed. */
const LINES_AT = Array.from({ length: ROWS * COLS }, (_, at) => LINES.filter((line) => line.includes(at)))

const completes = (board: Board, at: number) => LINES_AT[at].some((line) => line.every((i) => board[i] === board[at]))

export const emptyBoard = (): Board => Array<Cell>(ROWS * COLS).fill(0)
export const opponent = (player: Player): Player => (player === 1 ? 2 : 1)

/** The square a disc would land on, or -1 when the column is full. */
export function landing(board: Board, col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) if (!board[r * COLS + col]) return r * COLS + col
  return -1
}

export const openColumns = (board: Board) => CENTRE_FIRST.filter((col) => !board[col])

export function winningLine(board: Board): number[] | null {
  return LINES.find(([a, b, c, d]) => board[a] && board[a] === board[b] && board[a] === board[c] && board[a] === board[d]) ?? null
}

const WEIGHTS = [0, 1, 6, 40]

function evaluate(board: Board, player: Player): number {
  let score = 0
  for (const line of LINES) {
    let mine = 0
    let theirs = 0
    for (const i of line) {
      if (board[i] === player) mine++
      else if (board[i]) theirs++
    }
    if (!theirs) score += WEIGHTS[mine]
    else if (!mine) score -= WEIGHTS[theirs]
  }
  return score
}

const WIN = 100_000

function winsAt(board: Board, player: Player, col: number): boolean {
  const at = landing(board, col)
  board[at] = player
  const won = completes(board, at)
  board[at] = 0
  return won
}

/** Negamax with alpha-beta pruning, searching centre columns first. */
function search(board: Board, player: Player, depth: number, alpha: number, beta: number): number {
  if (!depth) return evaluate(board, player)
  const columns = openColumns(board)
  if (!columns.length) return 0
  if (columns.some((col) => winsAt(board, player, col))) return WIN + depth
  let best = -Infinity
  for (const col of columns) {
    const score = scoreMove(board, player, col, depth, alpha, beta)
    if (score > best) best = score
    if (best > alpha) alpha = best
    if (alpha >= beta) break
  }
  return best
}

/** Tries a disc in `col`, scores the position it leads to, and takes it back. */
function scoreMove(board: Board, player: Player, col: number, depth: number, alpha: number, beta: number): number {
  const at = landing(board, col)
  board[at] = player
  const score = completes(board, at) ? WIN + depth : -search(board, opponent(player), depth - 1, -beta, -alpha)
  board[at] = 0
  return score
}

export function chooseColumn(board: Board, player: Player, level: Level, rng: Rng): number {
  if (level === 'easy' && rng() < 0.35) return pick(rng, openColumns(board))
  const work = [...board]
  const winner = level === 'easy' ? undefined : openColumns(board).find((col) => winsAt(work, player, col))
  if (winner !== undefined) return winner
  let best = -Infinity
  let columns: number[] = []
  for (const col of openColumns(board)) {
    // The window stays one point open below the best score so that ties are exact.
    const score = scoreMove(work, player, col, DEPTH[level], best - 1, Infinity)
    if (score > best) columns = []
    if (score >= best) columns.push(col)
    best = Math.max(best, score)
  }
  return pick(rng, columns)
}
