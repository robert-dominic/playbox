import { describe, expect, it } from 'vitest'
import { createRng } from '../../lib/rng'
import * as mines from './logic'

describe('minesweeper', () => {
  it('keeps the first tap and its neighbours clear', () => {
    for (const size of Object.values(mines.SIZES)) {
      for (let seed = 0; seed < 50; seed++) {
        const first = (seed * 37) % (size.cols * size.rows)
        const laid = mines.layMines(size, first, createRng(seed))
        expect(laid.size).toBe(size.mines)
        expect(mines.countMines(size, laid, first)).toBe(0)
        const opened = mines.open(size, laid, new Set(), new Set(), first)
        expect(opened.size).toBeGreaterThan(3)
        expect([...opened].some((at) => laid.has(at))).toBe(false)
      }
    }
  })
})
