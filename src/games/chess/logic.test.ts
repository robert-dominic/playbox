import { describe, expect, it } from 'vitest'
import * as chess from './logic'

describe('chess', () => {
  const perft = (p: chess.Position, depth: number): number => {
    const moves = chess.allMoves(p)
    return depth === 1 ? moves.length : moves.reduce((n, m) => n + perft(chess.applyMove(p, m), depth - 1), 0)
  }
  // Published node counts. They only match when every rule is right.
  it.each([
    ['start', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', 3, 8902],
    ['castling and pins', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', 2, 2039],
    ['en passant', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', 4, 43238],
    ['promotions', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -', 3, 9467],
    ['promotion checks', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -', 3, 62379],
  ])('counts legal moves: %s', (_name, fen, depth, nodes) => {
    expect(perft(chess.fromFen(fen), depth)).toBe(nodes)
  })
  const play = (p: chess.Position, from: number, to: number) => chess.applyMove(p, chess.legalMoves(p, from).find((m) => m.to === to)!)
  it('detects every ending', () => {
    expect(chess.ending(chess.fromFen('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq -'))).toBe('checkmate')
    expect(chess.ending(chess.fromFen('7k/5Q2/6K1/8/8/8/8/8 b - -'))).toBe('stalemate')
    expect(chess.ending(chess.fromFen('8/8/4k3/8/8/3BK3/8/8 w - -'))).toBe('material')
    expect(chess.ending(chess.fromFen('8/8/4k3/8/8/3RK3/8/8 w - - 100'))).toBe('fifty')
    let p = chess.start()
    for (let i = 0; i < 2; i++) for (const [from, to] of [[62, 45], [6, 21], [45, 62], [21, 6]]) p = play(p, from, to)
    expect(chess.ending(p)).toBe('repetition')
  })
})
