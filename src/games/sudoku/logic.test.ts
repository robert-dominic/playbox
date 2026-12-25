import { describe, expect, it } from 'vitest'
import { createRng } from '../../lib/rng'
import * as sudoku from './logic'

describe('sudoku', () => {
  it.each(['easy', 'medium', 'hard'])('makes %s puzzles with one solution', (level) => {
    for (let seed = 1; seed <= 5; seed++) {
      const { puzzle, solution } = sudoku.generate(sudoku.CLUES[level], createRng(seed))
      expect(solution.every((n, i) => n > 0 && sudoku.PEERS[i].every((p) => solution[p] !== n))).toBe(true)
      expect(puzzle.every((n, i) => !n || n === solution[i])).toBe(true)
      expect(sudoku.countSolutions(puzzle)).toBe(1)
      expect(puzzle.filter(Boolean).length).toBeLessThanOrEqual(sudoku.CLUES[level] + 2)
    }
  })
})
