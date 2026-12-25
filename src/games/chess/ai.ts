import { pick, shuffle, type Rng } from '../../lib/rng'
import { advance, allMoves, applyMove, candidates, colorOf, ending, enemy, inCheck, kindOf, type Color, type Kind, type Move, type Position, type Snapshot } from './logic'

export type Level = 'easy' | 'medium' | 'hard'

const VALUE: Record<Kind, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
const MATE = 100_000
/** Pieces and pawns left on both sides, kings aside, at which kings should come out to fight. */
const ENDGAME = 2800

/** 0 on the rim, 3 on the four middle squares. */
const centrality = (at: number) => 3.5 - Math.max(Math.abs(Math.floor(at / 8) - 3.5), Math.abs((at % 8) - 3.5))

/** What a piece gains from standing on a square, in hundredths of a pawn. */
function placement(kind: Kind, color: Color, at: number, endgame: boolean): number {
  const row = Math.floor(at / 8)
  const col = at % 8
  const advanced = color === 'w' ? 7 - row : row
  switch (kind) {
    case 'p': return (endgame ? 4 : 2) * (advanced - 1) ** 2 + (col === 3 || col === 4 ? 12 * Math.min(advanced - 1, 2) : 0)
    case 'n': return centrality(at) * 14 - 20
    case 'b': return centrality(at) * 7 - (advanced ? 0 : 12)
    case 'r': return (advanced === 6 ? 18 : 0) + (col === 3 || col === 4 ? 6 : 0)
    case 'q': return centrality(at) * 3
    case 'k': return endgame ? centrality(at) * 12 : (col === 6 || col === 2 ? 28 : 0) - advanced * 22
  }
}

/** How good a position is for the side to move. */
function evaluate({ board, turn }: Snapshot): number {
  let total = 0
  for (const piece of board) if (piece) total += VALUE[kindOf(piece)]
  const endgame = total <= ENDGAME
  const kings = { w: 0, b: 0 }
  let score = 0
  board.forEach((piece, at) => {
    if (!piece) return
    const color = colorOf(piece)
    const kind = kindOf(piece)
    if (kind === 'k') kings[color] = at
    const worth = VALUE[kind] + placement(kind, color, at, endgame)
    score += color === turn ? worth : -worth
  })
  if (endgame && Math.abs(score) > 300) {
    // With a won ending, herd the losing king to the rim and walk up to it.
    const loser = kings[score > 0 ? enemy(turn) : turn]
    const apart = Math.abs(Math.floor(kings.w / 8) - Math.floor(kings.b / 8)) + Math.abs((kings.w % 8) - (kings.b % 8))
    score += Math.sign(score) * ((3 - centrality(loser)) * 20 + (14 - apart) * 6)
  }
  return score
}

/** Captures of big pieces by small ones first, so pruning bites early. */
const urgency = ({ board }: Snapshot, move: Move) => {
  const victim = board[move.to]
  return (victim ? VALUE[kindOf(victim)] * 10 - VALUE[kindOf(board[move.from]!)] : 0) + (move.promotion ? VALUE[move.promotion] : 0)
}

const ordered = (state: Snapshot) =>
  state.board
    .flatMap((_, from) => candidates(state, from))
    .map((move) => ({ move, urgency: urgency(state, move) }))
    .sort((a, b) => b.urgency - a.urgency)

class OutOfTime extends Error {}

interface Search {
  deadline: number
  nodes: number
  /** Play captures out past the depth limit, so no exchange is judged halfway through. */
  settle: boolean
}

function settle(state: Snapshot, alpha: number, beta: number, search: Search): number {
  const still = evaluate(state)
  if (still >= beta || !search.settle) return still
  let best = still
  for (const { move, urgency } of ordered(state)) {
    if (!urgency) break
    const next = advance(state, move)
    if (inCheck(next.board, state.turn)) continue
    best = Math.max(best, -settle(next, -beta, -Math.max(alpha, best), search))
    if (best >= beta) break
  }
  return best
}

/** Negamax with alpha-beta pruning. Nearer mates score higher. */
function negamax(state: Snapshot, depth: number, alpha: number, beta: number, search: Search): number {
  if (++search.nodes % 256 === 0 && performance.now() > search.deadline) throw new OutOfTime()
  let best = -Infinity
  for (const { move } of ordered(state)) {
    const next = advance(state, move)
    if (inCheck(next.board, state.turn)) continue
    if (!depth) return settle(state, alpha, beta, search)
    best = Math.max(best, -negamax(next, depth - 1, -beta, -Math.max(alpha, best), search))
    if (best >= beta) break
  }
  if (best === -Infinity) return inCheck(state.board, state.turn) ? -MATE - depth : 0
  return best
}

function bestMove(position: Position, moves: readonly Move[], depth: number, search: Search): Move {
  let best = -Infinity
  let choice = moves[0]
  for (const move of moves) {
    const next = applyMove(position, move)
    const result = ending(next)
    const repeats = Object.values(next.seen).some((count) => count > 1)
    const score =
      result === 'checkmate' ? MATE * 2
      : result || repeats ? 0
      : -negamax(next, depth - 1, -Infinity, -best, search)
    if (score > best) {
      best = score
      choice = move
    }
  }
  return choice
}

/** Picks a legal move. Hard keeps looking deeper until `budget` milliseconds are up. */
export function chooseMove(position: Position, level: Level, rng: Rng, budget = 500): Move {
  // Shuffled so that equally good moves vary from game to game.
  let moves = shuffle(rng, allMoves(position))
  if (level === 'easy') {
    return rng() < 0.3 ? pick(rng, moves) : bestMove(position, moves, 1, { deadline: Infinity, nodes: 0, settle: false })
  }
  moves = moves.map((move) => ({ move, urgency: urgency(position, move) })).sort((a, b) => b.urgency - a.urgency).map(({ move }) => move)
  let choice = bestMove(position, moves, level === 'medium' ? 2 : 1, { deadline: Infinity, nodes: 0, settle: true })
  if (level === 'medium') return choice
  const search = { deadline: performance.now() + budget, nodes: 0, settle: true }
  try {
    for (let depth = 2; depth <= 6; depth++) {
      // Trying the last favourite first makes the deeper pass much cheaper.
      const favourite = choice
      choice = bestMove(position, [favourite, ...moves.filter((move) => move !== favourite)], depth, search)
    }
  } catch (error) {
    if (!(error instanceof OutOfTime)) throw error
  }
  return choice
}
