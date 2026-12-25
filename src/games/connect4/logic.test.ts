import { describe, expect, it } from 'vitest'
import { createRng } from '../../lib/rng'
import * as c4 from './logic'

describe('connect four', () => {
  const drop = (...columns: number[]) => {
    const board = c4.emptyBoard()
    columns.forEach((col, i) => (board[c4.landing(board, col)] = i % 2 ? 2 : 1))
    return board
  }
  it('finds lines in every direction', () => {
    expect(c4.winningLine(drop(0, 0, 1, 1, 2, 2, 3))).toHaveLength(4)
    expect(c4.winningLine(drop(0, 1, 0, 1, 0, 1, 0))).toHaveLength(4)
    expect(c4.winningLine(drop(0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3))).toHaveLength(4)
    expect(c4.winningLine(drop(0, 1, 2, 3))).toBeNull()
  })
  it('takes a win and blocks a loss', () => {
    for (const level of ['medium', 'hard'] as const) {
      expect(c4.chooseColumn(drop(0, 6, 0, 6, 0, 5), 1, level, createRng(1))).toBe(0)
      expect(c4.chooseColumn(drop(0, 6, 0, 5, 0), 2, level, createRng(1))).toBe(0)
    }
  })
  it('answers quickly on hard', () => {
    const began = performance.now()
    c4.chooseColumn(c4.emptyBoard(), 2, 'hard', createRng(1))
    expect(performance.now() - began).toBeLessThan(1000)
  })
})
