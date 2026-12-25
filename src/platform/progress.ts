import { getSave, updateSave, type Entry, type GameStats } from '../lib/store'
import { newlyEarned, type Achievement } from './achievements'
import type { BoardDef, GameDef, GameId, GameResult } from './types'

const TABLE_SIZE = 5

export const boardKey = (game: GameId, board: string, variant = '') => `${game}/${board}/${variant}`

const emptyStats: GameStats = { plays: 0, wins: 0, streak: 0, bestStreak: 0, streakStart: 0 }

const ranked = (entries: Entry[], board: BoardDef) =>
  [...entries].sort((a, b) => (board.better === 'high' ? b.value - a.value : a.value - b.value) || a.at - b.at)

export interface Recorded {
  /** Boards where this round took first place. */
  records: BoardDef[]
  unlocked: Achievement[]
  dailyDone: boolean
}

/** Folds one finished round into stats, leaderboards, the daily log and achievements. */
export function recordResult(game: GameDef, result: GameResult, challengeDay: string | null): Recorded {
  const now = Date.now()
  const records: BoardDef[] = []
  const alreadyDone = challengeDay !== null && challengeDay in getSave().daily

  updateSave((save) => {
    const before = save.stats[game.id] ?? emptyStats
    const won = result.outcome === 'win'
    const streak = won ? before.streak + 1 : result.outcome === 'lose' ? 0 : before.streak
    const stats: GameStats = {
      plays: before.plays + 1,
      wins: before.wins + Number(won),
      streak,
      bestStreak: Math.max(before.bestStreak, streak),
      streakStart: won && before.streak === 0 ? now : before.streakStart,
    }

    const boards = { ...save.boards }
    for (const score of result.scores ?? []) {
      const board = game.boards.find((b) => b.id === score.board)
      if (!board) continue
      const key = boardKey(game.id, board.id, board.variants ? score.variant : '')
      const entry: Entry = { value: score.value, at: now, who: score.who }
      const table = ranked([...(boards[key] ?? []), entry], board).slice(0, TABLE_SIZE)
      if (table[0] === entry) records.push(board)
      boards[key] = table
    }

    const streakBoard = game.boards.find((b) => b.id === 'streak')
    if (won && streakBoard) {
      const key = boardKey(game.id, 'streak')
      const others = (boards[key] ?? []).filter((entry) => entry.at !== stats.streakStart)
      boards[key] = ranked([...others, { value: streak, at: stats.streakStart }], streakBoard).slice(0, TABLE_SIZE)
    }

    return {
      stats: { ...save.stats, [game.id]: stats },
      boards,
      perfects: save.perfects + Number(result.perfect ?? false),
      feats: [...new Set([...save.feats, ...(result.feats ?? [])])],
      daily: challengeDay ? { ...save.daily, [challengeDay]: game.id } : save.daily,
    }
  })

  const unlocked = newlyEarned(getSave())
  if (unlocked.length) {
    updateSave((save) => ({
      achievements: { ...save.achievements, ...Object.fromEntries(unlocked.map((a) => [a.id, now])) },
    }))
  }
  return { records, unlocked, dailyDone: challengeDay !== null && !alreadyDone }
}
