import { describe, expect, it } from 'vitest'
import { createRng } from '../../lib/rng'
import * as ship from './logic'

describe('battleship', () => {
  it('places legal random fleets', () => {
    for (let seed = 0; seed < 100; seed++) {
      const fleet = ship.randomFleet(createRng(seed))
      expect(new Set(fleet.flat()).size).toBe(17)
    }
    expect(ship.squaresFor(6, 3, false)).toBeNull()
  })
  it('hunts without repeating a shot, and better at each level', () => {
    const average = (level: ship.Level) => {
      let total = 0
      for (let seed = 0; seed < 60; seed++) {
        const rng = createRng(seed)
        const fleet = ship.randomFleet(rng)
        const shots = new Set<number>()
        while (!ship.allSunk(fleet, shots)) {
          const at = ship.chooseShot(fleet, shots, level, rng)
          expect(shots.has(at)).toBe(false)
          shots.add(at)
        }
        total += shots.size
      }
      return total / 60
    }
    const [easy, medium, hard] = [average('easy'), average('medium'), average('hard')]
    expect(hard).toBeLessThan(medium - 3)
    expect(medium).toBeLessThan(easy - 3)
  })
})
