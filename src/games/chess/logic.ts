export type Color = 'w' | 'b'
export type Kind = 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
export type Piece = `${Color}${Kind}`

export interface Move {
  from: number
  to: number
  promotion?: Kind
  /** Square of the captured pawn when capturing en passant. */
  passant?: number
  castle?: 'k' | 'q'
}

/** Square 0 is a8 and 63 is h1, so white moves toward lower numbers. */
export interface Position {
  board: readonly (Piece | null)[]
  turn: Color
  /** Any of K, Q, k, q. */
  castling: string
  passant: number | null
  /** Half-moves since a capture or pawn move. */
  quiet: number
  /** How often each position has appeared, for threefold repetition. */
  seen: Readonly<Record<string, number>>
}

/** What a search needs: a position without the history behind it. */
export type Snapshot = Pick<Position, 'board' | 'turn' | 'castling' | 'passant'>

export type Ending = 'checkmate' | 'stalemate' | 'repetition' | 'fifty' | 'material'

const BACK: readonly Kind[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r']
const STRAIGHT = [[0, 1], [0, -1], [1, 0], [-1, 0]]
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
const LEAPS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]
const RAYS: Partial<Record<Kind, number[][]>> = { b: DIAGONAL, r: STRAIGHT, q: [...STRAIGHT, ...DIAGONAL] }
const PROMOTIONS: readonly Kind[] = ['q', 'r', 'b', 'n']

export const enemy = (color: Color): Color => (color === 'w' ? 'b' : 'w')
export const colorOf = (piece: Piece) => piece[0] as Color
export const kindOf = (piece: Piece) => piece[1] as Kind
export const squareName = (at: number) => `${'abcdefgh'[at % 8]}${8 - Math.floor(at / 8)}`

const step = (at: number, dr: number, dc: number) => {
  const r = Math.floor(at / 8) + dr
  const c = (at % 8) + dc
  return r >= 0 && r < 8 && c >= 0 && c < 8 ? r * 8 + c : -1
}

const keyOf = (p: Snapshot) => `${p.board.map((x) => x ?? '-').join('')}${p.turn}${p.castling}${p.passant ?? ''}`

export function fromFen(fen: string): Position {
  const [rows, turn, castling, passant, quiet = '0'] = fen.split(' ')
  const board = [...rows.replaceAll('/', '')].flatMap((c): (Piece | null)[] => {
    if (/\d/.test(c)) return Array(Number(c)).fill(null)
    return [`${c === c.toUpperCase() ? 'w' : 'b'}${c.toLowerCase()}` as Piece]
  })
  const base = {
    board,
    turn: turn as Color,
    castling: castling.replace('-', ''),
    passant: passant === '-' ? null : 'abcdefgh'.indexOf(passant[0]) + (8 - Number(passant[1])) * 8,
  }
  return { ...base, quiet: Number(quiet), seen: { [keyOf(base)]: 1 } }
}

export function start(): Position {
  const board: (Piece | null)[] = Array(64).fill(null)
  BACK.forEach((kind, c) => {
    board[c] = `b${kind}`
    board[8 + c] = 'bp'
    board[48 + c] = 'wp'
    board[56 + c] = `w${kind}`
  })
  const base = { board, turn: 'w' as Color, castling: 'KQkq', passant: null }
  return { ...base, quiet: 0, seen: { [keyOf(base)]: 1 } }
}

export function isAttacked(board: Position['board'], at: number, by: Color): boolean {
  const pawnRow = by === 'w' ? 1 : -1
  for (const dc of [-1, 1]) {
    const s = step(at, pawnRow, dc)
    if (s >= 0 && board[s] === `${by}p`) return true
  }
  if (LEAPS.some(([dr, dc]) => { const s = step(at, dr, dc); return s >= 0 && board[s] === `${by}n` })) return true
  for (const [rays, kind] of [[STRAIGHT, 'r'], [DIAGONAL, 'b']] as const) {
    for (const [dr, dc] of rays) {
      let s = step(at, dr, dc)
      if (s >= 0 && board[s] === `${by}k`) return true
      while (s >= 0) {
        const piece = board[s]
        if (piece) {
          if (piece === `${by}${kind}` || piece === `${by}q`) return true
          break
        }
        s = step(s, dr, dc)
      }
    }
  }
  return false
}

export const inCheck = (board: Position['board'], color: Color) => isAttacked(board, board.indexOf(`${color}k`), enemy(color))

function movePieces(board: Position['board'], move: Move): (Piece | null)[] {
  const next = [...board]
  const piece = next[move.from]!
  next[move.from] = null
  next[move.to] = move.promotion ? `${colorOf(piece)}${move.promotion}` : piece
  if (move.passant !== undefined) next[move.passant] = null
  if (move.castle) {
    const row = move.from - 4
    const [rookFrom, rookTo] = move.castle === 'k' ? [row + 7, row + 5] : [row, row + 3]
    next[rookTo] = next[rookFrom]
    next[rookFrom] = null
  }
  return next
}

/** Moves for the piece on `from`, including ones that would leave its king in check. */
export function candidates({ board, turn, castling, passant }: Snapshot, from: number): Move[] {
  const piece = board[from]
  if (!piece || colorOf(piece) !== turn) return []
  const kind = kindOf(piece)
  const moves: Move[] = []
  const free = (s: number) => s >= 0 && !board[s]
  const hostile = (s: number) => s >= 0 && board[s] !== null && colorOf(board[s]!) !== turn

  if (kind === 'p') {
    const dir = turn === 'w' ? -1 : 1
    const row = Math.floor(from / 8)
    const add = (to: number, extra?: Partial<Move>) => {
      if (to < 8 || to >= 56) PROMOTIONS.forEach((promotion) => moves.push({ from, to, promotion }))
      else moves.push({ from, to, ...extra })
    }
    const one = step(from, dir, 0)
    if (free(one)) {
      add(one)
      const two = step(from, dir * 2, 0)
      if (row === (turn === 'w' ? 6 : 1) && free(two)) add(two)
    }
    for (const dc of [-1, 1]) {
      const to = step(from, dir, dc)
      if (hostile(to)) add(to)
      else if (to >= 0 && to === passant) add(to, { passant: to - dir * 8 })
    }
    return moves
  }

  const rays = RAYS[kind]
  if (rays) {
    for (const [dr, dc] of rays) {
      let to = step(from, dr, dc)
      while (free(to)) {
        moves.push({ from, to })
        to = step(to, dr, dc)
      }
      if (hostile(to)) moves.push({ from, to })
    }
    return moves
  }

  for (const [dr, dc] of kind === 'n' ? LEAPS : [...STRAIGHT, ...DIAGONAL]) {
    const to = step(from, dr, dc)
    if (free(to) || hostile(to)) moves.push({ from, to })
  }
  if (kind === 'k') {
    const foe = enemy(turn)
    const has = (side: 'k' | 'q') => castling.includes(turn === 'w' ? side.toUpperCase() : side)
    const safe = (...squares: number[]) => squares.every((s) => !isAttacked(board, s, foe))
    if (has('k') && !board[from + 1] && !board[from + 2] && safe(from, from + 1, from + 2)) moves.push({ from, to: from + 2, castle: 'k' })
    if (has('q') && !board[from - 1] && !board[from - 2] && !board[from - 3] && safe(from, from - 1, from - 2)) moves.push({ from, to: from - 2, castle: 'q' })
  }
  return moves
}

export const legalMoves = (position: Position, from: number) =>
  candidates(position, from).filter((move) => !inCheck(movePieces(position.board, move), position.turn))

export const allMoves = (position: Position) => position.board.flatMap((_, from) => legalMoves(position, from))

/** Moving from or capturing on one of these squares ends that castling right. */
const RIGHTS: Record<number, string> = { 0: 'q', 4: 'kq', 7: 'k', 56: 'Q', 60: 'KQ', 63: 'K' }

/** The position after a move, without the bookkeeping for draws. */
export function advance({ board, turn, castling }: Snapshot, move: Move): Snapshot {
  const lost = (RIGHTS[move.from] ?? '') + (RIGHTS[move.to] ?? '')
  const doubled = kindOf(board[move.from]!) === 'p' && Math.abs(move.to - move.from) === 16
  return {
    board: movePieces(board, move),
    turn: enemy(turn),
    castling: lost ? [...castling].filter((right) => !lost.includes(right)).join('') : castling,
    passant: doubled ? (move.from + move.to) / 2 : null,
  }
}

export function applyMove(position: Position, move: Move): Position {
  const captured = position.board[move.to] !== null || move.passant !== undefined
  const irreversible = captured || kindOf(position.board[move.from]!) === 'p'
  const next = advance(position, move)
  const seen = irreversible ? {} : position.seen
  const key = keyOf(next)
  return { ...next, quiet: irreversible ? 0 : position.quiet + 1, seen: { ...seen, [key]: (seen[key] ?? 0) + 1 } }
}

/** Neither side has enough left to force mate. */
export function hasBareMaterial(board: Position['board']): boolean {
  const rest = board.flatMap((piece, at) => (piece && kindOf(piece) !== 'k' ? [{ kind: kindOf(piece), shade: (Math.floor(at / 8) + at) % 2 }] : []))
  if (rest.length <= 1) return rest.every(({ kind }) => kind === 'b' || kind === 'n')
  return rest.every(({ kind, shade }) => kind === 'b' && shade === rest[0].shade)
}

export function ending(position: Position): Ending | null {
  if (!allMoves(position).length) return inCheck(position.board, position.turn) ? 'checkmate' : 'stalemate'
  if (hasBareMaterial(position.board)) return 'material'
  if (position.quiet >= 100) return 'fifty'
  if (Object.values(position.seen).some((count) => count >= 3)) return 'repetition'
  return null
}
