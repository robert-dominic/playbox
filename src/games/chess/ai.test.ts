import { describe, expect, it } from 'vitest'
import { createRng, pick } from '../../lib/rng'
import { chooseMove, type Level } from './ai'
import { allMoves, applyMove, ending, fromFen, squareName, start } from './logic'

const answer = (fen: string, level: Level) => {
  const { from, to } = chooseMove(fromFen(fen), level, createRng(1))
  return squareName(from) + squareName(to)
}

describe('chess computer', () => {
  it.each(['medium', 'hard'] as const)('%s takes mate in one and free pieces', (level) => {
    expect(answer('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - -', level)).toBe('d1d8')
    expect(answer('4k3/8/8/3q4/8/2N5/8/4K3 w - -', level)).toBe('c3d5')
    // The pawn is guarded, so taking it would lose the queen.
    expect(answer('4k3/8/2p5/3p4/8/8/3Q4/4K3 w - -', level)).not.toBe('d2d5')
  })
  it('hard finds a mate in two', () => {
    let position = fromFen('7k/8/8/8/8/8/R7/1R4K1 w - -')
    for (let i = 0; i < 3; i++) position = applyMove(position, chooseMove(position, 'hard', createRng(i), 100))
    expect(ending(position)).toBe('checkmate')
  })
  it('mates a player who moves at random', () => {
    for (const [level, seed] of [['medium', 1], ['medium', 2], ['hard', 3]] as const) {
      const rng = createRng(seed)
      let position = start()
      for (let ply = 0; ply < 300 && !ending(position); ply++) {
        const move = position.turn === 'b' ? chooseMove(position, level, rng, 40) : pick(rng, allMoves(position))
        position = applyMove(position, move)
      }
      expect(ending(position)).toBe('checkmate')
      expect(position.turn).toBe('w')
    }
  }, 60_000)
})
