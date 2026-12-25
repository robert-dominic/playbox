import { describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('window', { addEventListener: () => undefined })
  vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) })
})

import { getSave } from '../lib/store'
import { ACHIEVEMENTS } from './achievements'
import { challengeFor, currentStreak, featuredFor, longestStreak, meetsChallenge } from './daily'
import { GAMES, getGame } from './games'
import { boardKey, recordResult } from './progress'
import { keyFromNumber } from '../lib/date'

const days = (n: number) => Array.from({ length: n }, (_, i) => keyFromNumber(20_000 + i))

describe('daily rotation', () => {
  it('features all 26 games before repeating', () => {
    expect(GAMES).toHaveLength(26)
    expect(new Set(days(26).map((d) => featuredFor(d).id)).size).toBe(26)
  })
  it('sets every challenge to choices its game understands', () => {
    expect(new Set(days(14).map((d) => challengeFor(d).game)).size).toBe(14)
    for (const day of days(14)) {
      const { game, target } = challengeFor(day)
      if (target) expect(getGame(game).boards.some((b) => b.id === target.board)).toBe(true)
    }
  })
  it('counts streaks', () => {
    const done = { '2026-02-27': 1, '2026-02-28': 1, '2026-03-01': 1, '2026-01-05': 1 }
    expect(currentStreak(done, '2026-03-01')).toBe(3)
    expect(currentStreak(done, '2026-03-02')).toBe(3)
    expect(currentStreak(done, '2026-03-03')).toBe(0)
    expect(longestStreak(done)).toBe(3)
  })
  it('compares targets in the right direction', () => {
    const memory = { game: 'memory', goal: '', target: { board: 'moves', atMost: 20 } } as const
    const result = (value: number) => ({ outcome: 'win' as const, headline: '', scores: [{ board: 'moves', value }] })
    expect(meetsChallenge(memory, result(20))).toBe(true)
    expect(meetsChallenge(memory, result(21))).toBe(false)
    expect(meetsChallenge(memory, { outcome: 'lose', headline: '' })).toBe(false)
  })
})

describe('progress', () => {
  it('records stats, ranked scores, streaks and achievements', () => {
    const snake = getGame('snake')
    const win = (value: number) => recordResult(snake, { outcome: 'win', headline: '', scores: [{ board: 'score', value, variant: 'fast' }] }, null)
    expect(win(12).unlocked.map((a) => a.id)).toEqual(['first-win'])
    expect(win(30).records.map((b) => b.id)).toEqual(['score'])
    expect(win(20).records).toEqual([])
    recordResult(snake, { outcome: 'lose', headline: '' }, null)
    const save = getSave()
    expect(save.stats.snake).toMatchObject({ plays: 4, wins: 3, streak: 0, bestStreak: 3 })
    expect(save.boards[boardKey('snake', 'score', 'fast')].map((e) => e.value)).toEqual([30, 20, 12])
    expect(save.boards[boardKey('snake', 'streak')].map((e) => e.value)).toEqual([3])
    expect(save.achievements).toHaveProperty('streak-3')
  })
  it('logs the daily once', () => {
    const win = () => recordResult(getGame('hangman'), { outcome: 'win', headline: '' }, '2026-03-01')
    expect(win().dailyDone).toBe(true)
    expect(win().dailyDone).toBe(false)
  })
  it('has unique achievement ids', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length)
  })
})
