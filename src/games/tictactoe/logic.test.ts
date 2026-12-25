import { describe, expect, it } from 'vitest'
import * as ttt from './logic'

describe('tic tac toe', () => {
  it('unbeatable never loses, whatever the opponent tries', () => {
    const lost = (board: ttt.Board, turn: ttt.Mark, ai: ttt.Mark): boolean => {
      if (ttt.winningLine(board)) return turn === ai
      if (!ttt.empties(board).length) return false
      const moves = turn === ai ? [ttt.chooseMove(board, ai, 'unbeatable', () => 0)] : ttt.empties(board)
      return moves.some((at) => lost(ttt.place(board, at, turn), ttt.other(turn), ai))
    }
    const empty: ttt.Board = Array(9).fill(null)
    expect(lost(empty, 'X', 'O')).toBe(false)
    expect(lost(empty, 'X', 'X')).toBe(false)
  })
})
