import { dayKey, dayNumber } from '../lib/date'
import { hashString } from '../lib/rng'
import { GAMES } from './games'
import type { GameDef, GameId, GameResult } from './types'

export interface Challenge {
  game: GameId
  goal: string
  /** Choices fixed for the day, e.g. difficulty. */
  options?: Record<string, string>
  /** Score to reach. Without one, the challenge is simply to win. */
  target?: { board: string; atLeast?: number; atMost?: number }
}

const CHALLENGES: readonly Challenge[] = [
  { game: 'wordbox', goal: 'Solve the word in six guesses', options: { mode: 'free' } },
  { game: 'minesweeper', goal: 'Clear the easy field', options: { difficulty: 'easy' } },
  { game: 'snake', goal: 'Score 15 on normal speed', options: { speed: 'normal' }, target: { board: 'score', atLeast: 15 } },
  { game: 'assembly', goal: 'Save the languages on medium', options: { difficulty: 'medium' } },
  { game: 'memory', goal: 'Clear the medium table in 20 moves', options: { difficulty: 'medium' }, target: { board: 'moves', atMost: 20 } },
  { game: 'flappy', goal: 'Fly through 8 gaps', target: { board: 'score', atLeast: 8 } },
  { game: 'sudoku', goal: 'Solve the easy puzzle', options: { difficulty: 'easy' } },
  { game: 'quiz', goal: 'Get six mixed questions right', options: { category: 'mixed' } },
  { game: 'aim', goal: 'Score 25 on normal targets', options: { size: 'normal' }, target: { board: 'score', atLeast: 25 } },
  { game: 'hangman', goal: 'Solve the animal', options: { category: 'animals' } },
  { game: '2048', goal: 'Score 3,000 points', target: { board: 'score', atLeast: 3000 } },
  { game: 'simon', goal: 'Reach level 8', target: { board: 'level', atLeast: 8 } },
  { game: 'breakout', goal: 'Score 600 points', target: { board: 'score', atLeast: 600 } },
  { game: 'tenzies', goal: 'Match all ten dice in blitz', options: { mode: 'blitz' } },
]

/** Strides are coprime with the list lengths, so every game appears before any repeats. */
export const challengeFor = (key: string): Challenge => CHALLENGES[(dayNumber(key) * 5) % CHALLENGES.length]
export const featuredFor = (key: string): GameDef => GAMES[(dayNumber(key) * 7 + 3) % GAMES.length]

export const challengeSeed = (key: string, attempt: number) => hashString(`${key}/${challengeFor(key).game}/${attempt}`)

export function meetsChallenge({ target }: Challenge, result: GameResult): boolean {
  if (!target) return result.outcome === 'win'
  const score = result.scores?.find((s) => s.board === target.board)
  if (!score) return false
  return score.value >= (target.atLeast ?? -Infinity) && score.value <= (target.atMost ?? Infinity)
}

/** Consecutive days ending today, or yesterday if today is still open. */
export function currentStreak(done: Record<string, unknown>, today = dayKey()): number {
  const days = new Set(Object.keys(done).map(dayNumber))
  let day = dayNumber(today)
  if (!days.has(day)) day--
  let streak = 0
  while (days.has(day - streak)) streak++
  return streak
}

export function longestStreak(done: Record<string, unknown>): number {
  let longest = 0
  let run = 0
  let previous = -Infinity
  for (const day of Object.keys(done).map(dayNumber).sort((a, b) => a - b)) {
    run = day === previous + 1 ? run + 1 : 1
    longest = Math.max(longest, run)
    previous = day
  }
  return longest
}
