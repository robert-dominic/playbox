import type { Save } from '../lib/store'
import { longestStreak } from './daily'
import { GAMES } from './games'
import type { Category, Feat } from './types'

export interface Achievement {
  id: string
  title: string
  description: string
  /** Hue of the badge. */
  color: string
  glyph: string
  progress: (save: Save) => readonly [current: number, target: number]
}

const sum = (save: Save, field: 'plays' | 'wins') =>
  Object.values(save.stats).reduce((total, stats) => total + stats[field], 0)

const bestRun = (save: Save) => Math.max(0, ...Object.values(save.stats).map((stats) => stats.bestStreak))

const played = (category?: Category) => {
  const games = category ? GAMES.filter((game) => game.categories.includes(category)) : GAMES
  return (save: Save) => [games.filter((game) => save.stats[game.id]?.plays).length, games.length] as const
}

const reach = (value: (save: Save) => number, target: number) => (save: Save) => [value(save), target] as const
const feat = (name: Feat) => reach((save) => Number(save.feats.includes(name)), 1)

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first-win', title: 'Off the mark', description: 'Win your first game', color: '#ffcb2e', glyph: '1', progress: reach((s) => sum(s, 'wins'), 1) },
  { id: 'wins-10', title: 'Getting good', description: 'Win 10 games', color: '#ff9d2e', glyph: '10', progress: reach((s) => sum(s, 'wins'), 10) },
  { id: 'wins-50', title: 'House champion', description: 'Win 50 games', color: '#ff6a4d', glyph: '50', progress: reach((s) => sum(s, 'wins'), 50) },
  { id: 'streak-3', title: 'Hat trick', description: 'Win 3 in a row in one game', color: '#35c46f', glyph: '×3', progress: reach(bestRun, 3) },
  { id: 'streak-5', title: 'On fire', description: 'Win 5 in a row in one game', color: '#19b8a6', glyph: '×5', progress: reach(bestRun, 5) },
  { id: 'streak-10', title: 'Untouchable', description: 'Win 10 in a row in one game', color: '#1cb9dd', glyph: '×10', progress: reach(bestRun, 10) },
  { id: 'perfect-1', title: 'Flawless', description: 'Finish a perfect game', color: '#ff6fae', glyph: '★', progress: reach((s) => s.perfects, 1) },
  { id: 'perfect-10', title: 'Perfectionist', description: 'Finish 10 perfect games', color: '#b07bff', glyph: '★★', progress: reach((s) => s.perfects, 10) },
  { id: 'daily-1', title: 'Daily dose', description: 'Complete a daily challenge', color: '#4aa8ff', glyph: 'D1', progress: reach((s) => Object.keys(s.daily).length, 1) },
  { id: 'daily-3', title: 'Habit forming', description: 'Complete the daily 3 days running', color: '#7ea2ff', glyph: 'D3', progress: reach((s) => longestStreak(s.daily), 3) },
  { id: 'daily-7', title: 'Full week', description: 'Complete the daily 7 days running', color: '#9a8bff', glyph: 'D7', progress: reach((s) => longestStreak(s.daily), 7) },
  { id: 'explorer', title: 'Explorer', description: 'Play every game in the box', color: '#a6d63a', glyph: '26', progress: played() },
  { id: 'wordsmith', title: 'Wordsmith', description: 'Play every word game', color: '#ffd95c', glyph: 'Aa', progress: played('word') },
  { id: 'party', title: 'Life of the party', description: 'Play every multiplayer game', color: '#ffb020', glyph: '2P', progress: played('multiplayer') },
  { id: 'maker', title: 'Maker', description: 'Save a meme and a drawing', color: '#ff7bd0', glyph: '✎', progress: played('creative') },
  { id: 'plays-100', title: 'Regular', description: 'Play 100 rounds', color: '#d3a676', glyph: '100', progress: reach((s) => sum(s, 'plays'), 100) },
  { id: 'tile-2048', title: 'Double trouble', description: 'Make the 2048 tile', color: '#ff9d2e', glyph: '2K', progress: feat('tile-2048') },
  { id: 'unbeaten', title: 'Immovable', description: 'Draw with the unbeatable Tic Tac Toe', color: '#ff8d76', glyph: 'XO', progress: feat('unbeaten') },
  { id: 'quick-draw', title: 'Quick draw', description: 'Average under 250 ms in Reaction Time', color: '#ff5f57', glyph: 'ms', progress: feat('quick-draw') },
  { id: 'minesweeper-hard', title: 'Bomb disposal', description: 'Clear a hard Minesweeper field', color: '#93a9c6', glyph: '!', progress: feat('minesweeper-hard') },
  { id: 'sudoku-hard', title: 'Nine lives', description: 'Solve a hard Sudoku', color: '#4ed6b0', glyph: '9', progress: feat('sudoku-hard') },
  { id: 'checkmate', title: 'Checkmate', description: 'Finish a chess game with mate', color: '#a3bf6b', glyph: '#', progress: feat('checkmate') },
]

export const newlyEarned = (save: Save) =>
  ACHIEVEMENTS.filter((achievement) => {
    if (save.achievements[achievement.id]) return false
    const [current, target] = achievement.progress(save)
    return current >= target
  })
